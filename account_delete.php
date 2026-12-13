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
$pageTitle = t('user.delete');
$pageCss   = ['account_delete'];
$bodyClass = 'page-account-delete';
$useHeader = false;
require __DIR__ . '/partials/head.php';
?>

    <div class="delete-container">
        <div class="warning-icon">⚠</div>
        <h2><?= h(t('user.delete')) ?></h2>
        <p class="delete-question"><?= h(t('account.deleteQuestion')) ?></p>
        <p><?= h(t('account.deleteWarning')) ?></p>

        <?php if (isset($error)): ?>
            <p class="delete-error"><?= h($error) ?></p>
        <?php endif; ?>

        <!-- 間違えて押さないよう、キャンセルを先（左）に、同じ大きさで置く -->
        <form method="POST" class="delete-buttons">
            <?= csrf_field() ?>
            <input type="hidden" name="confirm_delete" value="1">
            <a href="profile.php" class="btn-cancel"><?= h(t('account.cancel')) ?></a>
            <button type="submit" class="btn-confirm"><?= h(t('account.deleteYes')) ?></button>
        </form>
    </div>

</body>
</html>
