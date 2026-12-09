<?php
$pageTitle = 'ログアウト確認';
$pageCss   = ['intro', 'logout_confirm'];
$pageJs    = ['simple-pages'];
$bodyClass = 'cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>
    <!-- 背景用エリア -->
    <div id="intro-bg-area" style="position: fixed; z-index: -2;"></div>
    <div class="intro-overlay" style="position: fixed; z-index: -1;"></div>

    <div class="confirm-box">
        <h2>LOGOUT CONFIRMATION</h2>
        <p>本当にログアウトしますか？</p>
        <div class="btn-group">
            <button id="logoutBtn" class="btn btn-yes">はい、ログアウトします</button>
            <a href="javascript:history.back()" class="btn btn-cancel">キャンセル</a>
        </div>
    </div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>