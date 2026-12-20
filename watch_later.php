<?php
require_once __DIR__ . '/includes/bootstrap.php'; // t()（言語ごとの文言）を使うため先に読み込む
$pageTitle = t('menu.watchLater');
$pageCss   = ['search', 'my-list'];
$pageJs    = ['my-list'];
$bodyData  = ['list' => 'watch_later'];
$bodyClass = 'page-watch-later cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" data-tag="WATCH LATER"><span class="page-title-icon" aria-hidden="true">⭐</span> <span id="text-pageTitle">後で見る映画</span></h1>

    <!-- 下の3つは js/pages/my-list.js が、ログインしているか・登録があるかで1つだけ表示する -->
    <div id="loginRequiredMessage" class="list-message" hidden>
        <p><span id="text-loginReq">後で見る機能を利用するにはログインが必要です。</span></p>
        <!-- ログインしたら、このページに戻ってくる -->
        <a href="login_register.php?mode=login&amp;redirect=watch_later.php" class="btn" id="text-loginBtn">ログイン</a>
    </div>

    <p id="noFavMessage" class="list-message" hidden><span id="text-noFav">後で見るに登録された映画はありません。</span></p>

    <p id="listCount" class="list-count" hidden></p>
    <div id="movieList" class="movie-grid" hidden></div>
    <p id="failedMessage" class="list-note" hidden></p>
    <!-- 登録が多い人でも一度に読み込みすぎないよう、40本ずつ表示する -->
    <div class="load-more-area">
        <button type="button" id="loadMoreBtn" class="btn" hidden>もっと見る</button>
    </div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>

</html>
