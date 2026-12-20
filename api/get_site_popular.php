<?php
/**
 * INDEX CINEMA で今週人気の映画（GET）
 *
 * ここ7日間に「お気に入り」か「後で見る」に追加した人の数が多い順。
 * TMDB ではなく、このサイトの利用者の行動から作る「このサイトにしかないランキング」。
 * 同じ人がお気に入りと後で見るの両方に入れても 1 人として数える。
 * ログインしていなくても見られる（誰が追加したかは返さない。人数だけ）。
 */
require_once __DIR__ . '/../includes/api.php';

const SITE_POPULAR_DAYS  = 7;
const SITE_POPULAR_LIMIT = 20;

try {
    $stmt = $pdo->prepare("
        SELECT a.movie_id AS id,
               COALESCE(m.title, 'タイトル不明') AS title,
               COALESCE(m.poster_path, '') AS poster_path,
               m.release_date,
               COUNT(DISTINCT a.user_id) AS user_count
        FROM (
            SELECT movie_id, user_id, added_at FROM favorites
            UNION ALL
            SELECT movie_id, user_id, added_at FROM watch_later
        ) a
        LEFT JOIN movie m ON a.movie_id = m.movie_id
        WHERE a.added_at >= NOW() - INTERVAL " . SITE_POPULAR_DAYS . " DAY
        GROUP BY a.movie_id, m.title, m.poster_path, m.release_date
        ORDER BY user_count DESC, MAX(a.added_at) DESC
        LIMIT " . SITE_POPULAR_LIMIT
    );
    $stmt->execute();
    $movies = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($movies as &$movie) {
        $movie['id'] = (int)$movie['id'];
        $movie['user_count'] = (int)$movie['user_count'];
    }
    unset($movie);
    json_response(['days' => SITE_POPULAR_DAYS, 'movies' => $movies]);
} catch (PDOException $e) {
    json_error(t('api.loadFailed'), 500, $e);
}
