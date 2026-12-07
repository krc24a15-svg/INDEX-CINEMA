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
$movie_id = $input['movie_id'] ?? null;
$rating = $input['rating'] ?? 0;
$content = $input['content'] ?? '';

if (!$movie_id || !$content) {
    echo json_encode(['success' => false, 'message' => 'Missing required fields']);
    exit;
}

// 評価は0-5または0-10の範囲など、バリデーションが必要なら追加
// ここでは簡易的に実装

try {
    // 既存のレビューがあるか確認（更新するか、エラーにするか）
    // 今回は複数投稿可能にするため、単純INSERT
    $stmt = $pdo->prepare("INSERT INTO reviews (user_id, movie_id, rating, content, created_at) VALUES (?, ?, ?, ?, NOW())");
    $stmt->execute([$user_id, $movie_id, $rating, $content]);

    echo json_encode(['success' => true, 'message' => 'Review submitted successfully']);
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'Database error: ' . $e->getMessage()]);
}
?>
