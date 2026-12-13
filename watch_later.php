<?php
$pageTitle = '後で見る';
$pageCss   = ['search', 'my-list'];
$pageJs    = ['my-list'];
$bodyData  = ['list' => 'watch_later'];
$bodyClass = 'cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" data-tag="WATCH LATER"><span id="text-pageTitle">⭐ 後で見る映画</span></h1>

    <div id="loginRequiredMessage" style="display:none;">
        <p><span id="text-loginReq">後で見る機能を利用するにはログインが必要です。</span></p>
        <button data-href="login_register.php?mode=login" class="btn">LOGIN</button>
    </div>

    <div id="movieList" class="movie-grid"></div>
    <p id="noFavMessage" style="padding-left: 20px; display:none;"><span id="text-noFav">後で見るに登録された映画はありません。</span></p>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>

</html>