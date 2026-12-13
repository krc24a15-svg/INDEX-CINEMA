<?php
require_once __DIR__ . '/includes/bootstrap.php';

if (!isset($_SESSION['user'])) {
    header('Location: login_register.php');
    exit;
}

// 最新情報を取得
$uid = $_SESSION['user']['user_id'] ?? $_SESSION['user']['id'];
$stmt = $pdo->prepare("SELECT * FROM users WHERE user_id = ?");
$stmt->execute([$uid]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$user) {
    session_destroy();
    header('Location: login_register.php');
    exit;
}
?>
<?php
$pageTitle = t('user.profile');
// 自己紹介が空のときは「ヨロシクネ！」を出す（保存はしないので、あとで書けばそちらが出る）
$bio = trim($user['bio'] ?? '');
$bioText = $bio !== '' ? $bio : t('account.bioDefault');
$joined = $user['created_at'] ? date('Y/m/d', strtotime($user['created_at'])) : '-';
$pageCss   = ['intro', 'profile'];
$pageJs    = ['simple-pages'];
$bodyClass = 'page-profile cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>
    <!-- 背景：映画の場面写真が3秒ごとに切り替わる（js/components/poster-background.js） -->
    <div id="poster-slideshow" class="poster-slideshow crossfade"></div>

    <h1 id="pageTitle" data-tag="ACCOUNT" class="neon-title account-title"><?= h(t('user.profile')) ?></h1>

    <div class="profile-container">
        <!-- 戻る：プロフィールを開く前に見ていたページへ（js/layout/header.js が行き先を入れる） -->
        <a href="index.php" class="back-link" data-back-link>← <?= h(t('account.back')) ?></a>
        <div class="profile-header">
            <?php
            // アバター未設定・読み込み失敗のときは、ユーザー番号で決まるロボットを出す（data-fallback は js/layout/header.js が処理）
            $fallbackAvatar = default_avatar($user['user_id']);
            $avatar = avatar_url($user['avatar_path'], $user['user_id']);
            ?>
            <img src="<?= h($avatar) ?>" alt="Avatar" class="profile-avatar-large" data-fallback="<?= h($fallbackAvatar) ?>">
            
            <div class="profile-names">
                <h2><?= h($user['nickname'] ?? $user['username']) ?></h2>
                <p>@<?= h($user['username']) ?></p>
            </div>
        </div>

        <div class="profile-section">
            <div class="profile-label"><?= h(t('account.bio')) ?></div>
            <!-- 改行は CSS（white-space: pre-wrap）でそのまま見せる（nl2br も使うと改行が2倍になっていた） -->
            <div class="profile-value<?= $bio === '' ? ' is-default' : '' ?>"><?= h($bioText) ?></div>
        </div>

        <div class="profile-section">
            <div class="profile-label"><?= h(t('account.joined')) ?></div>
            <div class="profile-value"><?= h($joined) ?></div>
        </div>

        <div class="action-buttons">
            <a href="profile_edit.php" class="btn-edit"><?= h(t('account.edit')) ?></a>
            <a href="account_delete.php" class="btn-delete"><?= h(t('account.delete')) ?></a>
        </div>
    </div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>
