<?php
/** ログイン中ユーザーがその映画に書いたレビュー（GET ?movie_id=） */
require_once __DIR__ . '/../includes/api.php';

$userId = current_user_id();
if ($userId === null) {
    json_response(['logged_in' => false, 'review' => null]);
}
$movieId = positive_int($_GET['movie_id'] ?? null);
if ($movieId === null) {
    json_response(['logged_in' => true, 'review' => null]);
}

try {
    $stmt = $pdo->prepare('SELECT review_id, user_id, movie_id, rating, content, created_at, updated_at FROM reviews WHERE user_id = ? AND movie_id = ?');
    $stmt->execute([$userId, $movieId]);
    json_response(['logged_in' => true, 'review' => $stmt->fetch(PDO::FETCH_ASSOC) ?: null]);
} catch (PDOException $e) {
    json_error(t('api.loadFailed'), 500, $e);
}
