<?php
require_once '../db.php';

header('Content-Type: application/json');

if (!isset($_SESSION['user'])) {
    echo json_encode(['logged_in' => false, 'movies' => []]);
    exit;
}

$user_id = $_SESSION['user']['user_id'];

try {
    // watch_laterテーブルとmovieテーブルをLEFT JOINして、映画情報が消えていてもIDだけは拾う
    $stmt = $pdo->prepare("
        SELECT f.movie_id as id, 
               COALESCE(m.title, 'タイトル不明') as title, 
               COALESCE(m.poster_path, '') as poster_path, 
               m.release_date
        FROM watch_later f
        LEFT JOIN movie m ON f.movie_id = m.movie_id
        WHERE f.user_id = ?
        ORDER BY f.watch_later_id DESC
    ");
    $stmt->execute([$user_id]);
    $movies = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode(['logged_in' => true, 'movies' => $movies]);

} catch (PDOException $e) {
    echo json_encode(['logged_in' => true, 'movies' => [], 'error' => $e->getMessage()]);
}
?>
