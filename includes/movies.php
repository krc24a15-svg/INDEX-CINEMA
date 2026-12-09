<?php
/**
 * movie テーブル関連
 */
require_once __DIR__ . '/tmdb.php';

/**
 * 映画が movie テーブルになければ TMDB から取得して保存する。
 * ブラウザから送られたタイトル等は信用せず、必ずサーバー側で TMDB から取り直す
 * （送られた値をそのまま保存すると、他のユーザーの画面で悪意あるHTMLが表示される恐れがあるため）。
 *
 * @return bool 保存済み、または保存できたら true（TMDBに存在しない映画なら false）
 */
function ensure_movie_saved(PDO $pdo, int $movieId): bool
{
    $stmt = $pdo->prepare('SELECT 1 FROM movie WHERE movie_id = ?');
    $stmt->execute([$movieId]);
    if ($stmt->fetchColumn()) {
        return true;
    }

    $movie = tmdb_movie($movieId);
    if ($movie === null || empty($movie['title'])) {
        return false;
    }

    $insert = $pdo->prepare(
        'INSERT IGNORE INTO movie (movie_id, title, poster_path, release_date, screeningtime, overview)
         VALUES (?, ?, ?, ?, ?, ?)'
    );
    $insert->execute([
        $movieId,
        mb_substr($movie['title'], 0, 255),
        $movie['poster_path'] ?? null,
        !empty($movie['release_date']) ? $movie['release_date'] : null,
        (int) ($movie['runtime'] ?? 0),
        $movie['overview'] ?? null,
    ]);
    return true;
}
