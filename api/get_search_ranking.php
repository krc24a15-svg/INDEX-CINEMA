<?php
/**
 * よく検索されているキーワード（GET）
 *
 * ここ7日間に、このサイトで検索した人の数が多い順に10件。
 * 同じ人が何回検索しても1人として数える（includes/search_log.php が残したハッシュで見分ける）。
 * ログインしていなくても見られる（誰が検索したかは返さない。人数だけ）。
 *
 *   → {"days": 7, "keywords": [{"keyword": "ジブリ", "count": 12}, ...]}
 */
require_once __DIR__ . '/../includes/api.php';

const SEARCH_RANKING_DAYS  = 7;
const SEARCH_RANKING_LIMIT = 10;

try {
    // 大文字・小文字の違いはまとめる（照合順序が utf8mb4_general_ci なので GROUP BY で同じになる）
    $stmt = $pdo->prepare("
        SELECT MIN(keyword) AS keyword, COUNT(DISTINCT visitor_hash) AS people
        FROM search_logs
        WHERE searched_at >= NOW() - INTERVAL " . SEARCH_RANKING_DAYS . " DAY
        GROUP BY keyword
        ORDER BY people DESC, MAX(searched_at) DESC
        LIMIT " . SEARCH_RANKING_LIMIT
    );
    $stmt->execute();
    $keywords = array_map(
        fn($row) => ['keyword' => $row['keyword'], 'count' => (int) $row['people']],
        $stmt->fetchAll(PDO::FETCH_ASSOC)
    );
    json_response(['days' => SEARCH_RANKING_DAYS, 'keywords' => $keywords]);
} catch (PDOException $e) {
    json_error(t('api.loadFailed'), 500, $e);
}
