<?php
/**
 * 都道府県の映画館の一覧（GET）
 *   api/theaters.php?prefecture=東京都
 *   → {"prefecture":"東京都","theaters":[{"name":"TOHOシネマズ 日比谷","chain":"TOHOシネマズ","url":"https://..."}, ...]}
 *
 * 映画館のページで都道府県を選んだとき・詳細ページの「近くの映画館を探す」で使う。
 * 表示中（is_active = 1）の映画館だけを、チェーンごと・名前の順に返す。
 * 誰でも見られる情報なので、ログインはいらない。
 */
require_once __DIR__ . '/../includes/api.php';

const PREFECTURES = [
    '北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県',
    '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県',
    '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県',
    '三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県',
    '鳥取県', '島根県', '岡山県', '広島県', '山口県', '徳島県', '香川県', '愛媛県', '高知県',
    '福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県',
];

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_error('GET only', 405);
}

// 決まった47個の名前だけを受け付ける（それ以外の文字はデータベースに渡さない）
$prefecture = $_GET['prefecture'] ?? '';
if (!in_array($prefecture, PREFECTURES, true)) {
    json_error(t('api.badPrefecture'));
}

try {
    // チェーンは映画館の多い順に並べ、下の一覧にないチェーンはその後ろ、
    // ミニシアターなど chain のない映画館は最後に並べる
    $stmt = $pdo->prepare("
        SELECT name, chain, url FROM theaters
        WHERE prefecture = ? AND is_active = 1
        ORDER BY chain IS NULL,
                 FIELD(chain, 'イオンシネマ', 'TOHOシネマズ', 'ユナイテッド・シネマ', 'MOVIX・ピカデリー', 'T・ジョイ', '109シネマズ', 'シネマサンシャイン') = 0,
                 FIELD(chain, 'イオンシネマ', 'TOHOシネマズ', 'ユナイテッド・シネマ', 'MOVIX・ピカデリー', 'T・ジョイ', '109シネマズ', 'シネマサンシャイン'),
                 chain, name
    ");
    $stmt->execute([$prefecture]);
    header('Cache-Control: public, max-age=3600');
    json_response(['prefecture' => $prefecture, 'theaters' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
} catch (PDOException $e) {
    json_error(t('api.theatersFailed'), 500, $e);
}
