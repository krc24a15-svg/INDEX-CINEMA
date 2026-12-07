<?php include 'db.php'; ?>
<?php

$mode = $_GET['mode'] ?? 'login';  // デフォルトはログイン
$redirect = $_GET['redirect'] ?? $_POST['redirect'] ?? 'index.php'; // リダイレクト先

$errors = [
    'username' => '',
    'password' => '',
    'password2' => '',
    'general' => ''
];

/* ======================
   ログイン処理
====================== */
if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['action'] ?? '') === 'login') {

    $mode = 'login';  // ログインフォームに切り替え

    $username = trim($_POST['username'] ?? '');
    $password = $_POST['password'] ?? '';

    // 空白チェック
    if ($username === '')
        $errors['username'] = 'ユーザー名を入力してください。';
    if ($password === '')
        $errors['password'] = 'パスワードを入力してください。';

    if (empty($errors['username']) && empty($errors['password'])) {
        $stmt = $pdo->prepare("SELECT * FROM users WHERE username = ?");
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password'])) {
            $errors['general'] = 'ユーザー名またはパスワードが違います。';
        } else {
            $_SESSION['user'] = $user;
            header('Location: ' . $redirect);
            exit;
        }
    }
}

/* ======================
   新規登録処理
====================== */
if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['action'] ?? '') === 'register') {

    $mode = 'register';  // 新規登録フォームに切り替え

    $username = trim($_POST['username'] ?? '');
    $password = $_POST['password'] ?? '';
    $password2 = $_POST['password2'] ?? '';

    // 空白チェック
    if ($username === '')
        $errors['username'] = 'ユーザー名を入力してください。';
    if ($password === '')
        $errors['password'] = 'パスワードを入力してください。';
    if ($password2 === '')
        $errors['password2'] = '確認パスワードを入力してください。';

    // パスワード長チェック
    if ($password !== '' && (strlen($password) < 6 || strlen($password) > 20)) {
        $errors['password'] = 'パスワードは6文字以上20文字以下で入力してください。';
    }

    // パスワード一致チェック
    if ($password !== '' && $password2 !== '' && $password !== $password2) {
        $errors['password2'] = 'パスワードが一致しません。';
    }

    // ユーザー名重複チェック
    if ($username !== '') {
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM users WHERE username = ?");
        $stmt->execute([$username]);
        if ($stmt->fetchColumn() > 0) {
            $errors['username'] = 'このユーザー名は既に使われています。';
        }
    }

    // エラーがなければ登録
    if (empty($errors['username']) && empty($errors['password']) && empty($errors['password2'])) {
        $hash = password_hash($password, PASSWORD_DEFAULT);
        $stmt = $pdo->prepare("INSERT INTO users (username, password) VALUES (?, ?)");
        $stmt->execute([$username, $hash]);

        // 登録完了後はログイン画面へ
        header('Location: login_register.php?mode=login');
        exit;
    }
}
?>

<!DOCTYPE html>
<html lang="ja">

<head>
    <meta charset="UTF-8">
    <title>ログイン / 新規登録</title>
    <link rel="stylesheet" href="css/login.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/vertical_bg.css?v=<?= time() ?>">
</head>

<body>
    <div id="vertical-movie-bg">
        <div class="vertical-bg-overlay"></div>
        <div id="vertical-bg-grid"></div>
    </div>

    <div class="container">
        <div class="logo-area">
            <a href="index.php" class="logo-link">INDEX CINEMA</a>
        </div>

        <!-- タブ -->
        <div class="tabs">
            <?php 
                $redirectParam = ($redirect !== 'index.php') ? '&redirect=' . urlencode($redirect) : '';
            ?>
            <a href="?mode=login<?= $redirectParam ?>" class="<?= $mode === 'login' ? 'active' : '' ?>">ログイン</a>
            <a href="?mode=register<?= $redirectParam ?>" class="<?= $mode === 'register' ? 'active' : '' ?>">新規登録</a>
        </div>

        <!-- ログインフォーム -->
        <?php if ($mode === 'login'): ?>
            <form method="POST">
                <input type="hidden" name="action" value="login">
                <input type="hidden" name="redirect" value="<?= htmlspecialchars($redirect) ?>">

                <div class="form-group">
                    <label>ユーザー名</label>
                    <input type="text" name="username" value="<?= htmlspecialchars($_POST['username'] ?? '') ?>">
                    <?php if ($errors['username']): ?>
                        <div class="error"><?= htmlspecialchars($errors['username']) ?></div>
                    <?php endif; ?>
                </div>

                <div class="form-group">
                    <label>パスワード</label>
                    <div class="password-wrapper">
                        <input type="password" name="password">
                        <button type="button" class="password-toggle" onclick="togglePassword(this)">👁</button>
                    </div>
                    <?php if ($errors['password']): ?>
                        <div class="error"><?= htmlspecialchars($errors['password']) ?></div>
                    <?php endif; ?>
                </div>

                <?php if ($errors['general']): ?>
                    <div class="error"><?= htmlspecialchars($errors['general']) ?></div>
                <?php endif; ?>

                <button type="submit">ログイン</button>
            </form>

            <!-- 新規登録フォーム -->
        <?php else: ?>
            <form method="POST">
                <input type="hidden" name="action" value="register">
                <input type="hidden" name="redirect" value="<?= htmlspecialchars($redirect) ?>">

                <div class="form-group">
                    <label>ユーザー名</label>
                    <input type="text" name="username" value="<?= htmlspecialchars($_POST['username'] ?? '') ?>">
                    <?php if ($errors['username']): ?>
                        <div class="error"><?= htmlspecialchars($errors['username']) ?></div>
                    <?php endif; ?>
                </div>

                <div class="form-group">
                    <label>パスワード</label>
                    <div class="password-wrapper">
                        <input type="password" name="password" placeholder="6〜20文字で入力">
                        <button type="button" class="password-toggle" onclick="togglePassword(this)">👁</button>
                    </div>
                    <?php if ($errors['password']): ?>
                        <div class="error"><?= htmlspecialchars($errors['password']) ?></div>
                    <?php endif; ?>
                </div>

                <div class="form-group">
                    <label>パスワード（確認）</label>
                    <div class="password-wrapper">
                        <input type="password" name="password2" placeholder="6〜20文字で入力">
                        <button type="button" class="password-toggle" onclick="togglePassword(this)">👁</button>
                    </div>
                    <?php if ($errors['password2']): ?>
                        <div class="error"><?= htmlspecialchars($errors['password2']) ?></div>
                    <?php endif; ?>
                </div>

                <button type="submit">登録</button>
            </form>
        <?php endif; ?>

    </div>

    <script>
        function togglePassword(btn) {
            const wrapper = btn.closest('.password-wrapper');
            const input = wrapper.querySelector('input');
            if (input.type === 'password') {
                input.type = 'text';
                btn.textContent = '🔒'; // 非表示アイコン（閉じるイメージ）
            } else {
                input.type = 'password';
                btn.textContent = '👁'; // 表示アイコン
            }
        }
    </script>
</body>
    <script src="js/vertical_bg.js"></script>

</html>