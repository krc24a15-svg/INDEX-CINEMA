<?php
require_once __DIR__ . '/includes/bootstrap.php'; // t()（言語ごとの文言）を使うため先に読み込む
$pageTitle = t('user.logout');
$pageCss   = ['intro', 'logout_confirm'];
$pageJs    = ['simple-pages'];
$bodyClass = 'cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>
    <!-- 背景：映画の場面写真が3秒ごとに切り替わる（js/components/poster-background.js） -->
    <div id="poster-slideshow" class="poster-slideshow crossfade"></div>

    <div class="confirm-box">
        <h2><?= h(t('user.logout')) ?></h2>
        <p><?= h(t('account.logoutQuestion')) ?></p>
        <div class="btn-group">
            <button type="button" id="logoutBtn" class="btn btn-yes"><?= h(t('account.logoutYes')) ?></button>
            <!-- キャンセル：開く前に見ていたページへ（js/layout/header.js が行き先を入れる） -->
            <a href="index.php" class="btn btn-cancel" data-back-link><?= h(t('account.cancel')) ?></a>
        </div>
    </div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>