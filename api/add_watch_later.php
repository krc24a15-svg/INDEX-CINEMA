<?php
/** 後で見るに追加する（POST, ログイン必須） body: {movie_id} */
require_once __DIR__ . '/../includes/api.php';
require_once __DIR__ . '/../includes/movies.php';

require_post();
$userId = require_login();
$movieId = positive_int(json_input()['movie_id'] ?? null) ?? json_error('映画IDが必要です');

try {
    if (!ensure_movie_saved($pdo, $movieId)) {
        json_error('映画が見つかりません', 404);
    }
    $stmt = $pdo->prepare('INSERT IGNORE INTO watch_later (user_id, movie_id) VALUES (?, ?)');
    $stmt->execute([$userId, $movieId]);
    json_response($stmt->rowCount() > 0 ? ['success' => true] : ['success' => true, 'message' => '既に登録済みです']);
} catch (PDOException $e) {
    json_error('登録に失敗しました', 500, $e);
}
