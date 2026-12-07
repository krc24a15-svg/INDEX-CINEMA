<?php
include 'db.php';

if (!isset($_SESSION['user'])) {
    header("Location: login.php");
    exit;
}

$movie_id = $_POST['movie_id'];
$user_id = $_SESSION['user']['userID'];

$stmt = $pdo->prepare("DELETE FROM favorites WHERE user_id = ? AND movie_id = ?");
$stmt->execute([$user_id, $movie_id]);

header("Location: favorite.php");
exit;
?>