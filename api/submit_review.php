<?php
/** レビューを投稿する（POST, ログイン必須） body: {movie_id, rating, content} */
require_once __DIR__ . '/../includes/api.php';
require_once __DIR__ . '/../includes/reviews.php';

require_post();
$userId = require_login();
$input = json_input();
$movieId = positive_int($input['movie_id'] ?? null) ?? json_error(t('api.movieIdRequired'));
[$rating, $content] = validate_review_input($input);

try {
    $stmt = $pdo->prepare('INSERT INTO reviews (user_id, movie_id, rating, content) VALUES (?, ?, ?, ?)');
    $stmt->execute([$userId, $movieId, $rating, $content]);
    json_response(['success' => true, 'message' => 'Review submitted successfully']);
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        json_error(t('api.alreadyReviewed'), 409);
    }
    json_error(t('api.postFailed'), 500, $e);
}
