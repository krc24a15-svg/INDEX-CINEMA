<?php
/** 後で見るから削除する（POST, ログイン必須） body: {movie_id} */
require_once __DIR__ . '/../includes/api.php';

require_post();
$userId = require_login();
$movieId = positive_int(json_input()['movie_id'] ?? null) ?? json_error(t('api.movieIdRequired'));

try {
    $stmt = $pdo->prepare('DELETE FROM watch_later WHERE user_id = ? AND movie_id = ?');
    $stmt->execute([$userId, $movieId]);
    json_response(['success' => true]);
} catch (PDOException $e) {
    json_error(t('api.deleteFailed'), 500, $e);
}
