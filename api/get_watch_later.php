<?php
/** ログイン中ユーザーの後で見るの映画ID一覧（GET） */
require_once __DIR__ . '/../includes/api.php';

$userId = current_user_id();
if ($userId === null) {
    json_response(['logged_in' => false, 'watch_later' => []]);
}

try {
    $stmt = $pdo->prepare('SELECT movie_id FROM watch_later WHERE user_id = ? ORDER BY added_at DESC');
    $stmt->execute([$userId]);
    json_response(['logged_in' => true, 'watch_later' => array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN))]);
} catch (PDOException $e) {
    json_error(t('api.loadFailed'), 500, $e);
}
