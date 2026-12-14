<?php
/**
 * 集めた映画館の一覧（tools/theaters-data.json）をデータベースの theaters テーブルに入れる道具
 *
 * 使い方（コマンドで動かす。ブラウザからは動かない）:
 *   php tools/import-theaters.php
 *
 * ・同じ URL の映画館は上書きする（名前・都道府県が変わっていれば直す）
 * ・前は一覧にあったのに今回なくなった映画館（閉館など）は、消さずに is_active = 0（表示しない）にする
 * ・管理者画面で手で足した映画館（source = 'manual'）には触らない
 */
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/../db.php';

$data = json_decode(file_get_contents(__DIR__ . '/theaters-data.json'), true);
if (!is_array($data['theaters'] ?? null)) {
    fwrite(STDERR, "theaters-data.json を読めませんでした\n");
    exit(1);
}

$upsert = $pdo->prepare("
    INSERT INTO theaters (name, chain, prefecture, url, source, is_active)
    VALUES (?, ?, ?, ?, 'collected', 1)
    ON DUPLICATE KEY UPDATE name = VALUES(name), chain = VALUES(chain), prefecture = VALUES(prefecture), is_active = 1
");

$pdo->beginTransaction();
try {
    $urls = [];
    foreach ($data['theaters'] as $t) {
        $upsert->execute([$t['name'], $t['chain'], $t['prefecture'], $t['url']]);
        $urls[] = $t['url'];
    }
    // 今回の一覧にない「集めた映画館」は表示しない（閉館・名前の変更で URL が変わったなど）
    $placeholders = implode(',', array_fill(0, count($urls), '?'));
    $hide = $pdo->prepare("UPDATE theaters SET is_active = 0 WHERE source = 'collected' AND is_active = 1 AND url NOT IN ($placeholders)");
    $hide->execute($urls);
    $pdo->commit();
} catch (Throwable $e) {
    $pdo->rollBack();
    fwrite(STDERR, '入れられませんでした: ' . $e->getMessage() . "\n");
    exit(1);
}

$active = (int) $pdo->query("SELECT COUNT(*) FROM theaters WHERE is_active = 1")->fetchColumn();
echo count($urls) . "館を入れました（表示しなくした映画館: {$hide->rowCount()}館 / 表示中: {$active}館）\n";
