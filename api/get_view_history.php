<?php
/**
 * ログイン中ユーザーの「見た映画」の映画ID一覧（新しい順）（GET）
 * 「あなたへのおすすめ」に使う。ログインしていなければ logged_in: false（ブラウザのクッキーを使う）。
 */
require_once __DIR__ . '/../includes/api.php';

$userId = current_user_id();
if ($userId === null) {
    json_response(['logged_in' => false, 'history' => []]);
}

try {
    $stmt = $pdo->prepare('SELECT movie_id FROM view_history WHERE user_id = ? ORDER BY viewed_at DESC');
    $stmt->execute([$userId]);
    json_response(['logged_in' => true, 'history' => array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN))]);
} catch (PDOException $e) {
    json_error(t('api.loadFailed'), 500, $e);
}
