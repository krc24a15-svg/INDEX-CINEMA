<?php
require_once '../db.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Invalid request method']);
    exit;
}

if (!isset($_SESSION['user'])) {
    echo json_encode(['success' => false, 'message' => 'Not logged in']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);

$user_id = $_SESSION['user']['user_id'];
$review_id = $input['review_id'] ?? null;
$rating = $input['rating'] ?? 0;
$content = $input['content'] ?? '';

if (!$review_id || !$content) {
    echo json_encode(['success' => false, 'message' => 'Missing required fields']);
    exit;
}

try {
    // 自分のレビューか確認
    $checkStmt = $pdo->prepare("SELECT user_id FROM reviews WHERE review_id = ?");
    $checkStmt->execute([$review_id]);
    $review = $checkStmt->fetch(PDO::FETCH_ASSOC);

    if (!$review) {
        echo json_encode(['success' => false, 'message' => 'Review not found']);
        exit;
    }

    if ($review['user_id'] != $user_id) {
        echo json_encode(['success' => false, 'message' => 'Unauthorized']);
        exit;
    }

    // 更新実行
    $stmt = $pdo->prepare("UPDATE reviews SET rating = ?, content = ?, updated_at = NOW() WHERE review_id = ?");
    $stmt->execute([$rating, $content, $review_id]);

    echo json_encode(['success' => true, 'message' => 'Review updated successfully']);
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'Database error: ' . $e->getMessage()]);
}
?>
