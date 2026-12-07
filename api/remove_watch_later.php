<?php
require_once '../db.php';

header('Content-Type: application/json');

if (!isset($_SESSION['user'])) {
    echo json_encode(['success' => false, 'message' => 'ログインが必要です']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
$movie_id = $input['movie_id'] ?? null;
$user_id = $_SESSION['user']['user_id'];

if (!$movie_id) {
    echo json_encode(['success' => false, 'message' => '映画IDが必要です']);
    exit;
}

try {
    $stmt = $pdo->prepare("DELETE FROM watch_later WHERE user_id = ? AND movie_id = ?");
    $stmt->execute([$user_id, $movie_id]);
    
    echo json_encode(['success' => true]);

} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'DBエラー: ' . $e->getMessage()]);
}
?>
