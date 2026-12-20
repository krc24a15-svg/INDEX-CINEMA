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
    $errors['general'] = t('form.expired');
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
        $errors['username'] = t('login.errUsername');
    }
    if ($password === '') {
        $errors['password'] = t('login.errPassword');
    }

    if (rate_limit_count($limitKey, LOGIN_LOCK_SECONDS) >= LOGIN_MAX_FAILURES) {
        $errors['general'] = t('login.errLocked');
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
        $errors['general'] = t('login.errWrong');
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
        $errors['username'] = t('login.errUsername');
    } elseif (!preg_match(USERNAME_PATTERN, $username)) {
        $errors['username'] = t('login.errUsernameFormat');
    }

    if ($password === '') {
        $errors['password'] = t('login.errPassword');
    } elseif (strlen($password) < PASSWORD_MIN_LENGTH || strlen($password) > PASSWORD_MAX_LENGTH) {
        $errors['password'] = sprintf(t('login.errPasswordLength'), PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH);
    }

    if ($password2 === '') {
        $errors['password2'] = t('login.errPassword2');
    } elseif ($password !== '' && $password !== $password2) {
        $errors['password2'] = t('login.errMismatch');
    }

    if ($errors['username'] === '') {
        $stmt = $pdo->prepare('SELECT COUNT(*) FROM users WHERE username = ?');
        $stmt->execute([$username]);
        if ($stmt->fetchColumn() > 0) {
            $errors['username'] = t('login.errTaken');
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
$pageTitle = t('login.title');
$pageCss   = ['login', 'vertical_bg'];
$pageJs    = ['simple-pages'];
$useBaseCss = false;
$useHeader = false;
require __DIR__ . '/partials/head.php';
?>
    <div id="vertical-movie-bg">
        <div class="vertical-bg-overlay"></div>
        <div id="vertical-bg-grid"></div>
    </div>

    <div class="container">
        <?php
        // ログイン前に見ていたページから来たとき（?redirect=）は、そこを戻り先の初期値にする
        $backHref = $redirect;
        require __DIR__ . '/partials/back-link.php';
        ?>
        <h1 class="visually-hidden"><?= h(t($mode === 'register' ? 'login.tabRegister' : 'login.tabLogin')) ?></h1>
        <div class="logo-area">
            <a href="index.php" class="logo-link">INDEX CINEMA</a>
        </div>

        <!-- タブ -->
        <div class="tabs">
            <?php 
                $redirectParam = ($redirect !== 'index.php') ? '&redirect=' . urlencode($redirect) : '';
            ?>
            <a href="?mode=login<?= $redirectParam ?>" class="<?= $mode === 'login' ? 'active' : '' ?>"><?= h(t('login.tabLogin')) ?></a>
            <a href="?mode=register<?= $redirectParam ?>" class="<?= $mode === 'register' ? 'active' : '' ?>"><?= h(t('login.tabRegister')) ?></a>
        </div>

        <!-- ログインフォーム -->
        <?php if ($mode === 'login'): ?>
            <form method="POST">
                <input type="hidden" name="action" value="login">
                <?= csrf_field() ?>
                <input type="hidden" name="redirect" value="<?= h($redirect) ?>">

                <div class="form-group">
                    <label for="loginUsername"><?= h(t('login.username')) ?></label>
                    <input type="text" id="loginUsername" name="username" autocomplete="username" value="<?= h($_POST['username'] ?? '') ?>">
                    <?php if ($errors['username']): ?>
                        <div class="error"><?= h($errors['username']) ?></div>
                    <?php endif; ?>
                </div>

                <div class="form-group">
                    <label for="loginPassword"><?= h(t('login.password')) ?></label>
                    <div class="password-wrapper">
                        <input type="password" id="loginPassword" name="password" autocomplete="current-password">
                        <button type="button" class="password-toggle" aria-label="<?= h(t('login.showPassword')) ?>" aria-pressed="false">👁</button>
                    </div>
                    <?php if ($errors['password']): ?>
                        <div class="error"><?= h($errors['password']) ?></div>
                    <?php endif; ?>
                </div>

                <?php if ($errors['general']): ?>
                    <div class="error"><?= h($errors['general']) ?></div>
                <?php endif; ?>

                <button type="submit"><?= h(t('login.submit')) ?></button>
            </form>

            <!-- 新規登録フォーム -->
        <?php else: ?>
            <form method="POST">
                <input type="hidden" name="action" value="register">
                <?= csrf_field() ?>
                <input type="hidden" name="redirect" value="<?= h($redirect) ?>">

                <div class="form-group">
                    <label for="registerUsername"><?= h(t('login.username')) ?></label>
                    <input type="text" id="registerUsername" name="username" autocomplete="username" value="<?= h($_POST['username'] ?? '') ?>">
                    <?php if ($errors['username']): ?>
                        <div class="error"><?= h($errors['username']) ?></div>
                    <?php endif; ?>
                </div>

                <div class="form-group">
                    <label for="registerPassword"><?= h(t('login.password')) ?></label>
                    <div class="password-wrapper">
                        <input type="password" id="registerPassword" name="password" autocomplete="new-password" placeholder="<?= h(sprintf(t('login.passwordHint'), PASSWORD_MIN_LENGTH)) ?>">
                        <button type="button" class="password-toggle" aria-label="<?= h(t('login.showPassword')) ?>" aria-pressed="false">👁</button>
                    </div>
                    <?php if ($errors['password']): ?>
                        <div class="error"><?= h($errors['password']) ?></div>
                    <?php endif; ?>
                </div>

                <div class="form-group">
                    <label for="registerPassword2"><?= h(t('login.password2')) ?></label>
                    <div class="password-wrapper">
                        <input type="password" id="registerPassword2" name="password2" autocomplete="new-password" placeholder="<?= h(sprintf(t('login.passwordHint'), PASSWORD_MIN_LENGTH)) ?>">
                        <button type="button" class="password-toggle" aria-label="<?= h(t('login.showPassword')) ?>" aria-pressed="false">👁</button>
                    </div>
                    <?php if ($errors['password2']): ?>
                        <div class="error"><?= h($errors['password2']) ?></div>
                    <?php endif; ?>
                </div>

                <button type="submit"><?= h(t('login.registerSubmit')) ?></button>
            </form>
        <?php endif; ?>

    </div>

<?php require __DIR__ . '/partials/scripts.php'; ?>
</body>

</html>