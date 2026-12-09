<?php
/** レビューを投稿する（POST, ログイン必須） body: {movie_id, rating, content} */
require_once __DIR__ . '/../includes/api.php';
require_once __DIR__ . '/../includes/reviews.php';

require_post();
$userId = require_login();
$input = json_input();
$movieId = positive_int($input['movie_id'] ?? null) ?? json_error('映画IDが必要です');
[$rating, $content] = validate_review_input($input);

try {
    $stmt = $pdo->prepare('INSERT INTO reviews (user_id, movie_id, rating, content) VALUES (?, ?, ?, ?)');
    $stmt->execute([$userId, $movieId, $rating, $content]);
    json_response(['success' => true, 'message' => 'Review submitted successfully']);
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        json_error('この映画には既にレビューを投稿しています', 409);
    }
    json_error('投稿に失敗しました', 500, $e);
}
