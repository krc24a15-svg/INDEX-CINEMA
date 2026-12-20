<?php
/** 自分のレビューを編集する（POST, ログイン必須） body: {review_id, rating, content} */
require_once __DIR__ . '/../includes/api.php';
require_once __DIR__ . '/../includes/reviews.php';

require_post();
$userId = require_login();
$input = json_input();
$reviewId = positive_int($input['review_id'] ?? null) ?? json_error(t('api.reviewIdRequired'));
[$rating, $content] = validate_review_input($input);

try {
    require_own_review($pdo, $reviewId, $userId);
    $stmt = $pdo->prepare('UPDATE reviews SET rating = ?, content = ? WHERE review_id = ?');
    $stmt->execute([$rating, $content, $reviewId]);
    json_response(['success' => true, 'message' => 'Review updated successfully']);
} catch (PDOException $e) {
    json_error(t('api.updateFailed'), 500, $e);
}
