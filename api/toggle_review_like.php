<?php
require_once '../db.php';
header('Content-Type: application/json');

if (!isset($_SESSION['user'])) {
    echo json_encode(['success' => false, 'message' => 'ログインが必要です']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
$review_id = $input['review_id'] ?? null;
$user_id = $_SESSION['user']['user_id'];

if (!$review_id) {
    echo json_encode(['success' => false, 'message' => 'Review ID required']);
    exit;
}

try {
    // Check if liked
    $stmt = $pdo->prepare("SELECT like_id FROM review_likes WHERE review_id = ? AND user_id = ?");
    $stmt->execute([$review_id, $user_id]);
    $existing = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($existing) {
        // Unlike
        $del = $pdo->prepare("DELETE FROM review_likes WHERE like_id = ?");
        $del->execute([$existing['like_id']]);
        $liked = false;
    } else {
        // Like
        $ins = $pdo->prepare("INSERT INTO review_likes (review_id, user_id) VALUES (?, ?)");
        $ins->execute([$review_id, $user_id]);
        $liked = true;
    }

    // Get new count
    $countStmt = $pdo->prepare("SELECT COUNT(*) as cx FROM review_likes WHERE review_id = ?");
    $countStmt->execute([$review_id]);
    $newCount = $countStmt->fetch(PDO::FETCH_ASSOC)['cx'];

    echo json_encode(['success' => true, 'liked' => $liked, 'count' => $newCount]);

} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>
