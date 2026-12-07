<?php
require_once '../db.php';

header('Content-Type: application/json');

$movie_id = $_GET['movie_id'] ?? null;

if (!isset($_SESSION['user'])) {
    echo json_encode(['logged_in' => false, 'is_favorite' => false]);
    exit;
}

$user_id = $_SESSION['user']['user_id'];

if (!$movie_id) {
    echo json_encode(['logged_in' => true, 'is_favorite' => false]);
    exit;
}

try {
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM favorites WHERE user_id = ? AND movie_id = ?");
    $stmt->execute([$user_id, $movie_id]);
    $count = $stmt->fetchColumn();

    echo json_encode(['logged_in' => true, 'is_favorite' => ($count > 0)]);

} catch (PDOException $e) {
    echo json_encode(['logged_in' => true, 'is_favorite' => false, 'error' => $e->getMessage()]);
}
?>
