<?php include 'db.php'; ?>
<!DOCTYPE html>
<html lang="ja">

<head>
    <?php
    // db.php starts session
    $isLoggedIn = isset($_SESSION['user']);
    ?>
    <script>
        const IS_LOGGED_IN = <?= $isLoggedIn ? 'true' : 'false' ?>;
    </script>

    <?php include 'title.php'; ?>

    <?php
    $is_logged_in = isset($_SESSION['user']);
    $favorites = [];

    if ($is_logged_in) {
        $user_id = $_SESSION['user']['user_id'];
        $stmt = $pdo->prepare("
            SELECT movie.*
            FROM favorites
            JOIN movie ON favorites.movie_id = movie.movie_id
            WHERE favorites.user_id = ?
        ");
        $stmt->execute([$user_id]);
        $favorites = $stmt->fetchAll();
    }
    ?>

    <h2>お気に入り一覧</h2>

    <?php if (!$is_logged_in): ?>
        <p>お気に入り機能を利用するにはログインが必要です。</p>
        <a href="login.php">ログインはこちら</a>
    <?php elseif (empty($favorites)): ?>
        <p>お気に入りに登録された映画はありません。</p>
    <?php else: ?>
        <?php foreach ($favorites as $m): ?>
            <div>
                <img src="<?= $m['poster'] ?>" width="120"><br>
                <strong><?= htmlspecialchars($m['title']) ?></strong><br>

                <form action="remove_favorite.php" method="POST">
                    <input type="hidden" name="movie_id" value="<?= $m['movieID'] ?>">
                    <button type="submit">削除</button>
                </form>
            </div>
            <hr>
        <?php endforeach; ?>
    <?php endif; ?>

    </body>

</html>