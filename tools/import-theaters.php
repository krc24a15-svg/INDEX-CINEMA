<?php
/**
 * 映画館の一覧をデータベースの theaters テーブルに入れる道具
 *
 * 使い方（コマンドで動かす。ブラウザからは動かない）:
 *   php tools/import-theaters.php
 *
 * 読むファイルは2つ
 *   tools/theaters-data.json   … tools/collect-theaters.js が公式サイトから集めた映画館（source = 'collected'）
 *   tools/theaters-manual.json … 自動では集められない映画館を手で書いたもの（source = 'manual'）
 *                                 （サイトの作りの都合で集められないチェーン、ミニシアターなど）
 *
 * ・同じ URL の映画館は上書きする（名前・都道府県が変わっていれば直す）
 * ・前は一覧にあったのに今回なくなった映画館（閉館など）は、消さずに is_active = 0（表示しない）にする
 *   （ファイルごとに見るので、集めた一覧に手で書いた映画館がなくても、表示しなくなることはない）
 */
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/../db.php';

const THEATER_FILES = [
    'collected' => __DIR__ . '/theaters-data.json',
    'manual'    => __DIR__ . '/theaters-manual.json',
];
const PREFECTURES = [
    '北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県',
    '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県',
    '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県',
    '三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県',
    '鳥取県', '島根県', '岡山県', '広島県', '山口県', '徳島県', '香川県', '愛媛県', '高知県',
    '福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県',
];

/** ファイルを読み、書き間違い（都道府県の名前・URL の形）がないか確かめる */
function read_theaters(string $file): array
{
    $data = json_decode((string) @file_get_contents($file), true);
    if (!is_array($data['theaters'] ?? null)) {
        throw new RuntimeException(basename($file) . ' を読めませんでした');
    }
    foreach ($data['theaters'] as $i => $t) {
        $where = basename($file) . ' の ' . ($i + 1) . ' 件目（' . ($t['name'] ?? '名前なし') . '）';
        if (trim((string) ($t['name'] ?? '')) === '') {
            throw new RuntimeException("$where: name がありません");
        }
        if (!in_array($t['prefecture'] ?? null, PREFECTURES, true)) {
            throw new RuntimeException("$where: prefecture は「東京都」のような正式な名前で書いてください");
        }
        if (!preg_match('#^https?://#', (string) ($t['url'] ?? ''))) {
            throw new RuntimeException("$where: url は https:// か http:// で始めてください");
        }
    }
    return $data['theaters'];
}

$upsert = $pdo->prepare("
    INSERT INTO theaters (name, chain, prefecture, url, source, is_active)
    VALUES (?, ?, ?, ?, ?, 1)
    ON DUPLICATE KEY UPDATE name = VALUES(name), chain = VALUES(chain), prefecture = VALUES(prefecture),
                            source = VALUES(source), is_active = 1
");

$pdo->beginTransaction();
try {
    $report = [];
    foreach (THEATER_FILES as $source => $file) {
        $theaters = read_theaters($file);
        $urls = [];
        foreach ($theaters as $t) {
            $upsert->execute([trim($t['name']), $t['chain'] ?? null, $t['prefecture'], $t['url'], $source]);
            $urls[] = $t['url'];
        }
        // このファイルにない映画館（同じ source のもの）は表示しない（閉館・名前の変更で URL が変わったなど）
        $hidden = 0;
        if ($urls) {
            $placeholders = implode(',', array_fill(0, count($urls), '?'));
            $hide = $pdo->prepare("UPDATE theaters SET is_active = 0 WHERE source = ? AND is_active = 1 AND url NOT IN ($placeholders)");
            $hide->execute([$source, ...$urls]);
            $hidden = $hide->rowCount();
        }
        $report[] = basename($file) . ': ' . count($urls) . "館（表示しなくした映画館: {$hidden}館）";
    }
    $pdo->commit();
} catch (Throwable $e) {
    $pdo->rollBack();
    fwrite(STDERR, '入れられませんでした: ' . $e->getMessage() . "\n");
    exit(1);
}

$active = (int) $pdo->query("SELECT COUNT(*) FROM theaters WHERE is_active = 1")->fetchColumn();
echo implode("\n", $report) . "\n表示中: {$active}館\n";
