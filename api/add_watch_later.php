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
    // 0. Ensure watch_later table exists
    $pdo->exec("CREATE TABLE IF NOT EXISTS watch_later (
        user_id INT NOT NULL,
        movie_id INT NOT NULL,
        added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, movie_id),
        FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE CASCADE,
        FOREIGN KEY (movie_id) REFERENCES movie(movie_id) ON DELETE CASCADE
    )");

    // 1. Check if movie exists
    $checkMovie = $pdo->prepare("SELECT movie_id FROM movie WHERE movie_id = ?");
    $checkMovie->execute([$movie_id]);

    if ($checkMovie->rowCount() === 0) {
        // Movie doesn't exist, need to insert it
        $title = $input['title'] ?? 'Unknown Title';
        $poster_path = $input['poster_path'] ?? '';
        $release_date = !empty($input['release_date']) ? $input['release_date'] : null;

        // Ensure country exists (using JP as default/fallback)
        $country_id = 392; // JP code usually
        // Verify 392 exists or insert it
        $checkCountry = $pdo->prepare("SELECT country_id FROM production_country WHERE country_id = ?");
        $checkCountry->execute([$country_id]);
        if ($checkCountry->rowCount() === 0) {
            // Insert dummy JP country if missing to satisfy FK
            $insCountry = $pdo->prepare("INSERT INTO production_country (country_id, name) VALUES (?, 'Japan')");
            $insCountry->execute([$country_id]);
        }

        // Insert movie
        // Assuming columns: movie_id, title, poster, release_date, country_id, runtime(0), overview('')
        $stmtMove = $pdo->prepare("
            INSERT INTO movie (movie_id, title, poster_path, release_date, country_id, screeningtime, overview)
            VALUES (?, ?, ?, ?, ?, 0, '')
        ");
        $stmtMove->execute([$movie_id, $title, $poster_path, $release_date, $country_id]);
    }

    // 2. Check if validation already exists
    $check = $pdo->prepare("SELECT * FROM watch_later WHERE user_id = ? AND movie_id = ?");
    $check->execute([$user_id, $movie_id]);

    if ($check->rowCount() > 0) {
        echo json_encode(['success' => true, 'message' => '既に登録済みです']);
        exit;
    }

    // 3. Insert watch_later
    $stmt = $pdo->prepare("INSERT INTO watch_later (user_id, movie_id) VALUES (?, ?)");
    $stmt->execute([$user_id, $movie_id]);

    echo json_encode(['success' => true]);

} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'DBエラー: ' . $e->getMessage()]);
}
?>