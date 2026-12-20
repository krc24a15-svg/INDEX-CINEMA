<?php
/** 自分のレビューを削除する（POST, ログイン必須） body: {review_id} */
require_once __DIR__ . '/../includes/api.php';
require_once __DIR__ . '/../includes/reviews.php';

require_post();
$userId = require_login();
$reviewId = positive_int(json_input()['review_id'] ?? null) ?? json_error(t('api.reviewIdRequired'));

try {
    require_own_review($pdo, $reviewId, $userId);
    // 投票(review_votes)は外部キーの ON DELETE CASCADE で一緒に消える
    $stmt = $pdo->prepare('DELETE FROM reviews WHERE review_id = ?');
    $stmt->execute([$reviewId]);
    json_response(['success' => true, 'message' => 'Review deleted successfully']);
} catch (PDOException $e) {
    json_error(t('api.deleteFailed'), 500, $e);
}
