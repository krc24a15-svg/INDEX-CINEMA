<?php
require_once '../db.php';

header('Content-Type: application/json');

$movie_id = $_GET['movie_id'] ?? null;

if (!isset($_SESSION['user'])) {
    echo json_encode(['logged_in' => false, 'review' => null]);
    exit;
}

$user_id = $_SESSION['user']['user_id'];

if (!$movie_id) {
    echo json_encode(['logged_in' => true, 'review' => null]);
    exit;
}

try {
    $stmt = $pdo->prepare("SELECT * FROM reviews WHERE user_id = ? AND movie_id = ?");
    $stmt->execute([$user_id, $movie_id]);
    $review = $stmt->fetch(PDO::FETCH_ASSOC);

    echo json_encode(['logged_in' => true, 'review' => $review]);

} catch (PDOException $e) {
    echo json_encode(['logged_in' => true, 'review' => null, 'error' => $e->getMessage()]);
}
?>
