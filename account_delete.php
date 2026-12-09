<?php
require_once __DIR__ . '/includes/bootstrap.php';

if (!isset($_SESSION['user'])) {
    header('Location: login_register.php');
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['confirm_delete'])) {
    try {
        // 画像ファイルの削除（必要であれば）
        // $stmt = $pdo->prepare("SELECT avatar_path FROM users WHERE id = ?");
        // ... (省略: 画像があれば unlink するのが理想)

        $stmt = $pdo->prepare("DELETE FROM users WHERE user_id = ?");
        $uid = $_SESSION['user']['user_id'] ?? $_SESSION['user']['id'];
        $stmt->execute([$uid]);
        
        session_destroy();
        header('Location: index.php');
        exit;
    } catch (PDOException $e) {
        $error = "削除に失敗しました: " . $e->getMessage();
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
            <p style="color: red;"><?= htmlspecialchars($error) ?></p>
        <?php endif; ?>

        <form method="POST">
            <input type="hidden" name="confirm_delete" value="1">
            <button type="submit" class="btn-confirm">YES, DELETE IT</button>
        </form>
        <br>
        <a href="profile.php" class="btn-cancel">Cancel & Return</a>
    </div>

</body>
</html>
