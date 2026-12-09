<?php
require_once __DIR__ . '/includes/bootstrap.php';
require_once __DIR__ . '/includes/avatar.php';

if (!$currentUser) {
    header('Location: login_register.php');
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['confirm_delete'])) {
    if (!csrf_is_valid($_POST['csrf_token'] ?? null)) {
        $error = '画面の有効期限が切れました。もう一度お試しください。';
    } else {
        try {
            // お気に入り・後で見る・レビュー・投票は外部キーの ON DELETE CASCADE で一緒に消える
            $stmt = $pdo->prepare('DELETE FROM users WHERE user_id = ?');
            $stmt->execute([$currentUser['user_id']]);
            delete_avatar_file($currentUser['avatar_path']);

            $_SESSION = [];
            session_destroy();
            header('Location: index.php');
            exit;
        } catch (PDOException $e) {
            error_log('account delete failed: ' . $e->getMessage());
            $error = 'アカウントの削除に失敗しました。';
        }
    }
}
?>
<?php
$pageTitle = 'アカウント削除';
$pageCss   = ['account_delete'];
$bodyClass = 'page-account-delete';
$useHeader = false;
require __DIR__ . '/partials/head.php';
?>

    <div class="delete-container">
        <div class="warning-icon">⚠</div>
        <h2>DELETE ACCOUNT</h2>
        <p>
            本当にアカウントを削除しますか？<br>
            この操作は取り消せません。<br>
            ユーザー情報、お気に入り、レビュー履歴など全てのデータが削除されます。
        </p>

        <?php if (isset($error)): ?>
            <p style="color: red;"><?= h($error) ?></p>
        <?php endif; ?>

        <form method="POST">
            <?= csrf_field() ?>
            <input type="hidden" name="confirm_delete" value="1">
            <button type="submit" class="btn-confirm">YES, DELETE IT</button>
        </form>
        <br>
        <a href="profile.php" class="btn-cancel">Cancel & Return</a>
    </div>

</body>
</html>
