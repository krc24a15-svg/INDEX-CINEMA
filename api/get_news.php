<?php
header("Content-Type: application/json; charset=utf-8");

// エラーを画面に出力しない
ini_set('display_errors', 0);
error_reporting(0);

// NewsAPIキー（config.local.php で設定）
require_once __DIR__ . '/../includes/config.php';
$apiKey = config('news_api_key');

// 検索キーワード
// NewsAPIの仕様に合わせてエンコード
// タイトルに含まれてほしいキーワードを指定
$query = urlencode("映画 OR 劇場版 OR シネマ OR 新作映画");

// 日付指定（直近1週間まで）
// 期間を広げることで、重複排除しても十分な記事数を確保できるようにする
$from = date('Y-m-d', strtotime('-7 days'));

// NewsAPIのEverythingエンドポイントを使用
// qInTitle: タイトルにキーワードが含まれる記事のみを検索（関連度向上）
// language=jp: 日本語記事
// sortBy=publishedAt: 新しい順
// pageSize=60: 重複排除を行うため多めに取得
// from: 直近の記事に限定
$url = "https://newsapi.org/v2/everything?qInTitle={$query}&language=jp&from={$from}&sortBy=publishedAt&pageSize=60&apiKey={$apiKey}";

// APIリクエスト設定 (User-Agentなど)
$opts = [
    'http' => [
        'method' => 'GET',
        'header' => "User-Agent: MovieNewsApp/1.0\r\n"
    ]
];
$context = stream_context_create($opts);

// データ取得
$json = @file_get_contents($url, false, $context);

if ($json === false) {
    // 取得失敗時はエラーJSONを返す
    echo json_encode(["status" => "error", "message" => "Failed to fetch from NewsAPI"]);
    exit;
}

$data = json_decode($json, true);

if (!isset($data['status']) || $data['status'] !== 'ok') {
    // API側等のエラー
    echo json_encode(["status" => "error", "message" => "NewsAPI Error: " . ($data['message'] ?? 'Unknown error')]);
    exit;
}

// 必要な形に整形して出力（重複排除ロジック改善）
$articles = [];
$targetCount = 10; // 最終的に欲しい件数

if (isset($data['articles'])) {
    foreach ($data['articles'] as $item) {
        if (count($articles) >= $targetCount) break;

        $title = $item['title'];
        $descraw = $item['description'] ?? '';
        $isDuplicate = false;

        // 既存の記事リストと比較
        // 既存の記事リストと比較
        foreach ($articles as $existing) {
            // URLが同じなら確実に重複
            if ($item['url'] === $existing['url']) {
                $isDuplicate = true;
                break;
            }

            // 1. タイトルの類似度チェック (30%以上似ていれば重複とみなす - 極めて厳しく)
            similar_text($title, $existing['title'], $percentTitle);
            if ($percentTitle > 30) {
                $isDuplicate = true;
                break;
            }

            // 2. 説明文の類似度チェック (30%以上)
            if (!empty($descraw) && !empty($existing['description'])) {
                 similar_text($descraw, $existing['description'], $percentDesc);
                 if ($percentDesc > 30) {
                     $isDuplicate = true;
                     break;
                 }
            }
            
            // 3. タイトルの先頭8文字が完全一致する場合も重複とみなす
            $startCurrent = mb_substr($title, 0, 8);
            $startExisting = mb_substr($existing['title'], 0, 8);
            if ($startCurrent === $startExisting) {
                $isDuplicate = true;
                break;
            }

            // 4. 文字列の編集距離（Levenshtein距離）もチェック
            // タイトルが非常に短い場合、similar_textでは判定しにくいことがあるため補助的に使用
            $len = max(mb_strlen($title), mb_strlen($existing['title']));
            if ($len > 0) {
                $lev = levenshtein($title, $existing['title']);
                // 変更操作が全体の7割未満で済むなら似ているとみなす
                if ($lev / $len < 0.7) { 
                    $isDuplicate = true;
                    break;
                }
            }
        }

        if (!$isDuplicate) {
            $articles[] = [
                "source" => $item['source'],
                "title" => $item['title'],
                "description" => $descraw,
                "url" => $item['url'],
                "urlToImage" => $item['urlToImage'], // NewsAPIの画像フィールド
                "publishedAt" => $item['publishedAt']
            ];
        }
    }
}

echo json_encode([
    "status" => "ok",
    "totalResults" => count($articles),
    "articles" => $articles
]);
?>
