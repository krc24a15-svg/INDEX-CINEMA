<?php
require_once '../db.php';
header('Content-Type: application/json');

if (isset($_SESSION['user'])) {
    echo json_encode(['logged_in' => true, 'user_id' => $_SESSION['user']['user_id']]);
} else {
    echo json_encode(['logged_in' => false]);
}
?>
