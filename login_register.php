<?php
require_once __DIR__ . '/includes/bootstrap.php';

const LOGIN_MAX_FAILURES   = 10;   // この回数ログインに失敗したら…
const LOGIN_LOCK_SECONDS   = 900;  // …15分間ログインできなくする（パスワード総当たり対策）
const USERNAME_PATTERN     = '/^[A-Za-z0-9_]{3,32}$/';
const PASSWORD_MIN_LENGTH  = 8;
const PASSWORD_MAX_LENGTH  = 72;   // password_hash(bcrypt) が扱える上限

$mode = ($_GET['mode'] ?? 'login') === 'register' ? 'register' : 'login';
// ログイン後の移動先。このサイト内のページだけ許可する（オープンリダイレクト対策）
$redirect = safe_redirect_target($_POST['redirect'] ?? $_GET['redirect'] ?? null);

$errors = [
    'username'  => '',
    'password'  => '',
    'password2' => '',
    'general'   => '',
];

$action = $_SERVER['REQUEST_METHOD'] === 'POST' ? ($_POST['action'] ?? '') : '';
if ($action !== '' && !csrf_is_valid($_POST['csrf_token'] ?? null)) {
    $errors['general'] = '画面の有効期限が切れました。もう一度お試しください。';
    $action = '';
}

/* ======================
   ログイン処理
====================== */
if ($action === 'login') {
    $mode = 'login';
    $username = trim($_POST['username'] ?? '');
    $password = $_POST['password'] ?? '';
    $limitKey = 'login:' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown');

    if ($username === '') {
        $errors['username'] = 'ユーザー名を入力してください。';
    }
    if ($password === '') {
        $errors['password'] = 'パスワードを入力してください。';
    }

    if (rate_limit_count($limitKey, LOGIN_LOCK_SECONDS) >= LOGIN_MAX_FAILURES) {
        $errors['general'] = 'ログインの失敗が続いたため、しばらく時間をおいてからお試しください。';
    } elseif ($errors['username'] === '' && $errors['password'] === '') {
        $stmt = $pdo->prepare('SELECT user_id, password FROM users WHERE username = ?');
        $stmt->execute([$username]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        // ユーザーが存在しない場合もダミーのハッシュで照合し、応答時間からユーザーの有無を推測されないようにする
        $hash = $user['password'] ?? '$2y$10$Oz5SiJBBS9KSYgWT2QjLTOO3QgRK8OiBg1Bg78cTaCAICRCho8zem';
        if (password_verify($password, $hash) && $user) {
            // ログイン成功: セッションIDを作り直す（セッション固定攻撃対策）
            session_regenerate_id(true);
            // セッションには必要最小限だけ保存する（パスワードのハッシュは入れない）
            $_SESSION['user'] = ['user_id' => (int) $user['user_id']];
            header('Location: ' . $redirect);
            exit;
        }
        rate_limit_hit($limitKey, LOGIN_MAX_FAILURES, LOGIN_LOCK_SECONDS);
        $errors['general'] = 'ユーザー名またはパスワードが違います。';
    }
}

/* ======================
   新規登録処理
====================== */
if ($action === 'register') {
    $mode = 'register';
    $username = trim($_POST['username'] ?? '');
    $password = $_POST['password'] ?? '';
    $password2 = $_POST['password2'] ?? '';

    if ($username === '') {
        $errors['username'] = 'ユーザー名を入力してください。';
    } elseif (!preg_match(USERNAME_PATTERN, $username)) {
        $errors['username'] = 'ユーザー名は半角英数字と _ で3〜32文字にしてください。';
    }

    if ($password === '') {
        $errors['password'] = 'パスワードを入力してください。';
    } elseif (strlen($password) < PASSWORD_MIN_LENGTH || strlen($password) > PASSWORD_MAX_LENGTH) {
        $errors['password'] = 'パスワードは' . PASSWORD_MIN_LENGTH . '〜' . PASSWORD_MAX_LENGTH . '文字で入力してください。';
    }

    if ($password2 === '') {
        $errors['password2'] = '確認パスワードを入力してください。';
    } elseif ($password !== '' && $password !== $password2) {
        $errors['password2'] = 'パスワードが一致しません。';
    }

    if ($errors['username'] === '') {
        $stmt = $pdo->prepare('SELECT COUNT(*) FROM users WHERE username = ?');
        $stmt->execute([$username]);
        if ($stmt->fetchColumn() > 0) {
            $errors['username'] = 'このユーザー名は既に使われています。';
        }
    }

    if ($errors['username'] === '' && $errors['password'] === '' && $errors['password2'] === '') {
        $stmt = $pdo->prepare('INSERT INTO users (username, password) VALUES (?, ?)');
        $stmt->execute([$username, password_hash($password, PASSWORD_DEFAULT)]);
        header('Location: login_register.php?mode=login');
        exit;
    }
}
?>

<?php
$pageTitle = 'ログイン / 新規登録';
$pageCss   = ['login', 'vertical_bg'];
$useBaseCss = false;
$useHeader = false;
require __DIR__ . '/partials/head.php';
?>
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
                <?= csrf_field() ?>
                <input type="hidden" name="redirect" value="<?= h($redirect) ?>">

                <div class="form-group">
                    <label>ユーザー名</label>
                    <input type="text" name="username" value="<?= h($_POST['username'] ?? '') ?>">
                    <?php if ($errors['username']): ?>
                        <div class="error"><?= h($errors['username']) ?></div>
                    <?php endif; ?>
                </div>

                <div class="form-group">
                    <label>パスワード</label>
                    <div class="password-wrapper">
                        <input type="password" name="password">
                        <button type="button" class="password-toggle" onclick="togglePassword(this)">👁</button>
                    </div>
                    <?php if ($errors['password']): ?>
                        <div class="error"><?= h($errors['password']) ?></div>
                    <?php endif; ?>
                </div>

                <?php if ($errors['general']): ?>
                    <div class="error"><?= h($errors['general']) ?></div>
                <?php endif; ?>

                <button type="submit">ログイン</button>
            </form>

            <!-- 新規登録フォーム -->
        <?php else: ?>
            <form method="POST">
                <input type="hidden" name="action" value="register">
                <?= csrf_field() ?>
                <input type="hidden" name="redirect" value="<?= h($redirect) ?>">

                <div class="form-group">
                    <label>ユーザー名</label>
                    <input type="text" name="username" value="<?= h($_POST['username'] ?? '') ?>">
                    <?php if ($errors['username']): ?>
                        <div class="error"><?= h($errors['username']) ?></div>
                    <?php endif; ?>
                </div>

                <div class="form-group">
                    <label>パスワード</label>
                    <div class="password-wrapper">
                        <input type="password" name="password" placeholder="8文字以上で入力">
                        <button type="button" class="password-toggle" onclick="togglePassword(this)">👁</button>
                    </div>
                    <?php if ($errors['password']): ?>
                        <div class="error"><?= h($errors['password']) ?></div>
                    <?php endif; ?>
                </div>

                <div class="form-group">
                    <label>パスワード（確認）</label>
                    <div class="password-wrapper">
                        <input type="password" name="password2" placeholder="8文字以上で入力">
                        <button type="button" class="password-toggle" onclick="togglePassword(this)">👁</button>
                    </div>
                    <?php if ($errors['password2']): ?>
                        <div class="error"><?= h($errors['password2']) ?></div>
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
    <script src="<?= h(asset('js/vertical_bg.js')) ?>"></script>

</html>