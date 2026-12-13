<?php
$pageTitle = 'お気に入り';
$pageCss   = ['search', 'my-list'];
$pageJs    = ['my-list'];
$bodyData  = ['list' => 'favorites'];
$bodyClass = 'page-favorites cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" data-tag="FAVORITES"><span id="text-pageTitle">❤️ お気に入り映画</span></h1>

    <div id="loginRequiredMessage" style="display:none;">
        <p><span id="text-loginReq">お気に入り機能を利用するにはログインが必要です。</span></p>
        <button data-href="login_register.php?mode=login" class="btn">LOGIN</button>
    </div>

    <div id="movieList" class="movie-grid"></div>
    <p id="noFavMessage" style="padding-left: 20px; display:none;"><span id="text-noFav">お気に入りに登録された映画はありません。</span></p>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>

</html>