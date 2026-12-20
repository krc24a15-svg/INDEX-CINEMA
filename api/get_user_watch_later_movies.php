<?php
/** ログイン中ユーザーの後で見るの映画（タイトル・ポスター付き、新しい順）（GET） */
require_once __DIR__ . '/../includes/api.php';

$userId = current_user_id();
if ($userId === null) {
    json_response(['logged_in' => false, 'movies' => []]);
}

try {
    // movie テーブルに無くても ID だけは返す
    $stmt = $pdo->prepare("
        SELECT l.movie_id AS id,
               COALESCE(m.title, 'タイトル不明') AS title,
               COALESCE(m.poster_path, '') AS poster_path,
               m.release_date
        FROM watch_later l
        LEFT JOIN movie m ON l.movie_id = m.movie_id
        WHERE l.user_id = ?
        ORDER BY l.added_at DESC
    ");
    $stmt->execute([$userId]);
    json_response(['logged_in' => true, 'movies' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
} catch (PDOException $e) {
    json_error(t('api.loadFailed'), 500, $e);
}
