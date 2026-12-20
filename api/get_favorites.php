<?php
/** ログイン中ユーザーのお気に入りの映画ID一覧（GET） */
require_once __DIR__ . '/../includes/api.php';

$userId = current_user_id();
if ($userId === null) {
    json_response(['logged_in' => false, 'favorites' => []]);
}

try {
    $stmt = $pdo->prepare('SELECT movie_id FROM favorites WHERE user_id = ? ORDER BY added_at DESC');
    $stmt->execute([$userId]);
    json_response(['logged_in' => true, 'favorites' => array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN))]);
} catch (PDOException $e) {
    json_error(t('api.loadFailed'), 500, $e);
}
