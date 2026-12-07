<?php
require_once '../db.php';
header('Content-Type: application/json');

$movie_id = $_GET['movie_id'] ?? null;

if (!$movie_id) {
    echo json_encode(['success' => false, 'message' => 'No movie ID']);
    exit;
}

try {
    $current_user_id = isset($_SESSION['user']['user_id']) ? $_SESSION['user']['user_id'] : 0;

    // ユーザー情報結合 + Good/Bad数 + 自分の投票
    $sql = "
        SELECT r.*, u.nickname, u.username, u.avatar_path,
        (SELECT COUNT(*) FROM review_votes rv WHERE rv.review_id = r.review_id AND rv.vote_type = 'good') as good_count,
        (SELECT COUNT(*) FROM review_votes rv WHERE rv.review_id = r.review_id AND rv.vote_type = 'bad') as bad_count,
        (SELECT vote_type FROM review_votes rv WHERE rv.review_id = r.review_id AND rv.user_id = ?) as my_vote
        FROM reviews r 
        LEFT JOIN users u ON r.user_id = u.user_id 
        WHERE r.movie_id = ? 
        ORDER BY r.created_at DESC
    ";
    
    $stmt = $pdo->prepare($sql);
    $stmt->execute([$current_user_id, $movie_id]);
    $reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode(['success' => true, 'reviews' => $reviews, 'current_user_id' => $current_user_id]);
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>
