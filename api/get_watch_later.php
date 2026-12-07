<?php
require_once '../db.php';

header('Content-Type: application/json');

if (!isset($_SESSION['user'])) {
    echo json_encode(['logged_in' => false, 'watch_later' => []]);
    exit;
}

$user_id = $_SESSION['user']['user_id'];

try {
    $stmt = $pdo->prepare("SELECT movie_id FROM watch_later WHERE user_id = ?");
    $stmt->execute([$user_id]);
    $watch_later = $stmt->fetchAll(PDO::FETCH_COLUMN);

    echo json_encode(['logged_in' => true, 'watch_later' => $watch_later]);

} catch (PDOException $e) {
    echo json_encode(['logged_in' => true, 'watch_later' => [], 'error' => $e->getMessage()]);
}
?>