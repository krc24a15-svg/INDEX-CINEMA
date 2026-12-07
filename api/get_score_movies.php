<?php
// デバッグログ出力関数
function debugLog($msg) {
    // ログファイルは同階層に作成
    file_put_contents(__DIR__ . '/debug_log.txt', date('[Y-m-d H:i:s] ') . $msg . "\n", FILE_APPEND);
}

// JSONレスポンスを保護するためにエラー出力を抑制
ini_set('display_errors', 0);
error_reporting(0);
date_default_timezone_set('Asia/Tokyo');

debugLog("Script started");

// 出力バッファリング開始（予期せぬ出力をキャッチ）
ob_start();

try {
    debugLog("Including db.php");
    // 絶対パスで指定
    $dbPath = __DIR__ . '/../db.php';
    if (!file_exists($dbPath)) {
        throw new Exception("db.php not found at $dbPath");
    }
    require_once $dbPath;
    debugLog("db.php included");

    /* ===============================
       パラメータ
    ================================ */
    $category = $_GET['category'] ?? 'now_playing';
    $page = max(1, (int) ($_GET['page'] ?? 1));
    debugLog("Params: category=$category, page=$page");

    $limit = 20;
    $offset = ($page - 1) * $limit;


    /* ===============================
       SQL (カテゴリ別)
    ================================ */
    $params = [];

    // SQL構築
    if ($category === 'now_playing') {
        // 条件を全開放（すべての映画を表示）
        $sql = "
            SELECT
                m.movie_id AS id,
                m.title,
                m.poster_path,
                m.release_date,
                m.original_language,
                pc.name AS country_name,
                COALESCE(AVG(r.rating), 0)  AS vote_average,
                COUNT(r.rating) AS vote_count
            FROM movie m
            LEFT JOIN reviews r ON m.movie_id = r.movie_id
            LEFT JOIN production_country pc ON m.country_id = pc.country_id
            GROUP BY m.movie_id
        ";
        // $params[':release_date'] = ... (不要)
    } else {
         $sql = "
            SELECT
                m.movie_id AS id,
                m.title,
                m.poster_path,
                m.release_date,
                m.original_language,
                pc.name AS country_name,
                COALESCE(AVG(r.rating), 0)  AS vote_average,
                COUNT(r.rating) AS vote_count
            FROM movie m
            LEFT JOIN reviews r ON m.movie_id = r.movie_id
            LEFT JOIN production_country pc ON m.country_id = pc.country_id
            GROUP BY m.movie_id
        ";
    }

    /* DB接続確認 */
    if (!isset($pdo)) {
        throw new Exception('$pdo not defined in db.php');
    }

    debugLog("Preparing SQL");
    $stmt = $pdo->prepare($sql);
    foreach ($params as $k => $v) {
        $stmt->bindValue($k, $v);
    }
    
    debugLog("Executing SQL");
    $stmt->execute();
    debugLog("SQL Executed Successfully");

    /* ===============================
       関数定義
    ================================ */
    if (!function_exists('wilson')) {
        function wilson($avg, $n) {
            if ($n <= 0 || $avg <= 0) return 0;
            $z = 1.96;
            $p = $avg / 5; // 5点満点と仮定? averageは10点満点なら /10
            return ($p + ($z * $z) / (2 * $n) - $z * sqrt(($p * (1 - $p) + ($z * $z) / (4 * $n)) / $n)) / (1 + ($z * $z) / $n);
        }
    }

    /* ===============================
       スコア計算ロジック
    ================================ */
    $raw_movies = [];

    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        // Wilson Score Interval
        $avg = (float) $row['vote_average'];
        $n = (int) $row['vote_count'];
        $wilsonScore = wilson($avg, $n);

        // 日本映画ブースト (original_language = 'ja')
        $isJapanese = (isset($row['original_language']) && $row['original_language'] === 'ja');
        
        if ($isJapanese) {
            $countryBoost = ($n < 50) ? 1.2 : 1.05; 
        } else {
            $countryBoost = 1.0;
        }

        // 新作ブースト
        $releaseTime = strtotime($row['release_date']);
        if (!$releaseTime) $releaseTime = time(); 
        $days = (time() - $releaseTime) / 86400;
        
        // 30日以内ならブースト
        $newReleaseBoost = ($days < 30 && $days >= 0) ? 1.1 : 1.0;

        // 最終スコア
        $row['final_score'] = $wilsonScore * $countryBoost * $newReleaseBoost * 100; // 100倍して見やすく
        
        $raw_movies[] = $row;
    }
    debugLog("Score calculated. Rows: " . count($raw_movies));

    /* ===============================
       ソート
    ================================ */
    usort($raw_movies, function($a, $b) {
        if ($a['final_score'] == $b['final_score']) return 0;
        return ($a['final_score'] < $b['final_score']) ? 1 : -1;
    });

    /* ===============================
       ページング
    ================================ */
    $total = count($raw_movies);
    $movies = array_slice($raw_movies, $offset, $limit);

    /* ===============================
       出力
    ================================ */
    debugLog("Outputting JSON");

    // バッファの内容を捨てて、クリーンなJSONを出力する
    ob_end_clean(); 
    header('Content-Type: application/json');
    
    $jsonData = json_encode([
        'movies' => $movies,
        'total_pages' => ceil($total / $limit)
    ]);

    if ($jsonData === false) {
        debugLog("JSON Encode Error: " . json_last_error_msg());
        echo json_encode(['error' => 'JSON Encode Failed: ' . json_last_error_msg()]);
    } else {
        echo $jsonData;
    }
    
    debugLog("Done");

} catch (Exception $e) {
    debugLog("Exception: " . $e->getMessage());
    ob_end_clean(); // エラー時もバッファをクリア
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode(['error' => $e->getMessage()]);
}
?>
