<?php
/** 後で見るに追加する（POST, ログイン必須） body: {movie_id} */
require_once __DIR__ . '/../includes/api.php';
require_once __DIR__ . '/../includes/movies.php';

require_post();
$userId = require_login();
$movieId = positive_int(json_input()['movie_id'] ?? null) ?? json_error(t('api.movieIdRequired'));

try {
    if (!ensure_movie_saved($pdo, $movieId)) {
        json_error(t('api.movieNotFound'), 404);
    }
    $stmt = $pdo->prepare('INSERT IGNORE INTO watch_later (user_id, movie_id) VALUES (?, ?)');
    $stmt->execute([$userId, $movieId]);
    json_response($stmt->rowCount() > 0 ? ['success' => true] : ['success' => true, 'message' => t('api.alreadyAdded')]);
} catch (PDOException $e) {
    json_error(t('api.saveFailed'), 500, $e);
}
