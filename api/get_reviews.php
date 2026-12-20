<?php
/** 映画のレビュー一覧（GET ?movie_id=）。Good/Bad数と自分の投票も付ける */
require_once __DIR__ . '/../includes/api.php';

$movieId = positive_int($_GET['movie_id'] ?? null) ?? json_error(t('api.movieIdRequired'));
$userId = current_user_id() ?? 0;

try {
    $stmt = $pdo->prepare("
        SELECT r.review_id, r.user_id, r.movie_id, r.rating, r.content, r.created_at, r.updated_at,
               u.nickname, u.username, u.avatar_path,
               (SELECT COUNT(*) FROM review_votes v WHERE v.review_id = r.review_id AND v.vote_type = 'good') AS good_count,
               (SELECT COUNT(*) FROM review_votes v WHERE v.review_id = r.review_id AND v.vote_type = 'bad')  AS bad_count,
               (SELECT vote_type FROM review_votes v WHERE v.review_id = r.review_id AND v.user_id = ?)        AS my_vote
        FROM reviews r
        LEFT JOIN users u ON r.user_id = u.user_id
        WHERE r.movie_id = ?
        ORDER BY r.created_at DESC
    ");
    $stmt->execute([$userId, $movieId]);
    $reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);
    // 表示するアイコン（未設定ならロボット）と、読み込めなかったときの代わりを付ける
    foreach ($reviews as &$review) {
        $uid = $review['user_id'] !== null ? (int)$review['user_id'] : null;
        $review['avatar_url'] = avatar_url($review['avatar_path'], $uid);
        $review['default_avatar'] = default_avatar($uid);
    }
    unset($review);
    json_response(['success' => true, 'reviews' => $reviews, 'current_user_id' => $userId]);
} catch (PDOException $e) {
    json_error(t('api.reviewsFailed'), 500, $e);
}
