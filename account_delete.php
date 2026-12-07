<?php
include 'db.php';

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
<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>アカウント削除 - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <style>
        .delete-container {
            max-width: 500px;
            margin: 150px auto;
            text-align: center;
            padding: 40px;
            background: rgba(10, 16, 30, 0.9);
            border: 1px solid var(--neon-red);
            clip-path: polygon(20px 0, 100% 0, 100% calc(100% - 20px), calc(100% - 20px) 100%, 0 100%, 0 20px);
            box-shadow: 0 0 30px rgba(255, 0, 60, 0.2);
        }

        .warning-icon {
            font-size: 4rem;
            color: var(--neon-red);
            margin-bottom: 20px;
            text-shadow: 0 0 10px var(--neon-red);
        }

        h2 {
            color: #fff;
            margin-bottom: 20px;
            font-family: var(--font-display);
        }

        p {
            color: #cbd5e1;
            margin-bottom: 30px;
            line-height: 1.6;
        }

        .btn-confirm {
            background: var(--neon-red);
            color: #fff;
            border: none;
            padding: 12px 30px;
            font-size: 1rem;
            font-weight: bold;
            cursor: pointer;
            text-transform: uppercase;
            letter-spacing: 1px;
            transition: 0.3s;
            box-shadow: 0 0 10px var(--neon-red);
        }

        .btn-confirm:hover {
            background: #fff;
            color: var(--neon-red);
            box-shadow: 0 0 20px var(--neon-red), 0 0 40px var(--neon-red);
        }

        .btn-cancel {
            display: inline-block;
            margin-top: 20px;
            color: #94a3b8;
            font-size: 0.9rem;
            text-decoration: underline;
        }
    </style>
</head>
<body class="page-account-delete">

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
