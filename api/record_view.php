<?php
/**
 * 映画の詳細ページを見たことを記録する（POST） body: {movie_id}
 *
 * 「あなたへのおすすめ」に使う。ログイン中のときだけ DB に記録する。
 * ログインしていないときは何もせず logged_in: false を返す（ブラウザ側でクッキーに記録する）。
 * 個人の行動の記録なので、1人あたり新しい順に VIEW_HISTORY_KEEP 件だけ残し、それより古いものは消す。
 */
require_once __DIR__ . '/../includes/api.php';

// 「あなたへのおすすめ」が使うのは新しい15件だけ（js/pages/index.js の SIGNAL_LIMIT）。
// 使わない個人の記録は持たない（データの最小化）ので、保存する数もそれにそろえる。
const VIEW_HISTORY_KEEP = 15;

require_post();
$userId = current_user_id();
if ($userId === null) {
    json_response(['logged_in' => false]);
}
$movieId = positive_int(json_input()['movie_id'] ?? null) ?? json_error(t('api.movieIdRequired'));

try {
    // 同じ映画は1行だけ。もう一度見たら日時を新しくする
    $stmt = $pdo->prepare('
        INSERT INTO view_history (user_id, movie_id) VALUES (?, ?)
        ON DUPLICATE KEY UPDATE viewed_at = CURRENT_TIMESTAMP
    ');
    $stmt->execute([$userId, $movieId]);

    // 新しい順に VIEW_HISTORY_KEEP 件より後ろの古い記録を消す
    $stmt = $pdo->prepare('
        DELETE FROM view_history
        WHERE user_id = ? AND movie_id NOT IN (
            SELECT movie_id FROM (
                SELECT movie_id FROM view_history WHERE user_id = ?
                ORDER BY viewed_at DESC LIMIT ' . VIEW_HISTORY_KEEP . '
            ) newest
        )
    ');
    $stmt->execute([$userId, $userId]);

    json_response(['logged_in' => true, 'success' => true]);
} catch (PDOException $e) {
    json_error(t('api.recordFailed'), 500, $e);
}
