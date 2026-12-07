<?php
require_once '../db.php';

header('Content-Type: application/json');

if (!isset($_SESSION['user'])) {
    echo json_encode(['logged_in' => false, 'favorites' => []]);
    exit;
}

$user_id = $_SESSION['user']['user_id'];

try {
    $stmt = $pdo->prepare("SELECT movie_id FROM favorites WHERE user_id = ?");
    $stmt->execute([$user_id]);
    $favorites = $stmt->fetchAll(PDO::FETCH_COLUMN);

    echo json_encode(['logged_in' => true, 'favorites' => $favorites]);

} catch (PDOException $e) {
    echo json_encode(['logged_in' => true, 'favorites' => [], 'error' => $e->getMessage()]);
}
?>
