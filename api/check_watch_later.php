<?php
/** その映画が後で見るに入っているか（GET ?movie_id=） */
require_once __DIR__ . '/../includes/api.php';

$userId = current_user_id();
if ($userId === null) {
    json_response(['logged_in' => false, 'is_watch_later' => false]);
}
$movieId = positive_int($_GET['movie_id'] ?? null);
if ($movieId === null) {
    json_response(['logged_in' => true, 'is_watch_later' => false]);
}

try {
    $stmt = $pdo->prepare('SELECT COUNT(*) FROM watch_later WHERE user_id = ? AND movie_id = ?');
    $stmt->execute([$userId, $movieId]);
    json_response(['logged_in' => true, 'is_watch_later' => $stmt->fetchColumn() > 0]);
} catch (PDOException $e) {
    json_error(t('api.loadFailed'), 500, $e);
}
