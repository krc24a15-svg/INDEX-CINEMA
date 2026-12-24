<?php
/**
 * マイリスト：お気に入り と 後で見る を1ページにまとめ、タブで切り替える。
 * ?tab=favorites（既定）/ ?tab=watch_later で、どちらを表示するか決める。
 * 中身は js/pages/my-list.js が <body data-list="..."> を見て動かす（favorites.php 時代から共通）。
 */
require_once __DIR__ . '/includes/bootstrap.php';

$tab = ($_GET['tab'] ?? '') === 'watch_later' ? 'watch_later' : 'favorites';

$pageTitle = t('menu.myList');
$pageCss   = ['search', 'my-list'];
$pageJs    = ['my-list'];
$bodyData  = ['list' => $tab];
$bodyClass = 'page-my-list cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';

$isWatch = $tab === 'watch_later';
$tag  = $isWatch ? 'WATCH LATER' : 'FAVORITES';
$icon = $isWatch ? '⭐' : '❤️';
$activeQuery = 'my-list.php?tab=' . $tab; // ログイン後に戻ってくる先
?>

    <h1 id="pageTitle" data-tag="<?= $tag ?>"><span class="page-title-icon" aria-hidden="true"><?= $icon ?></span> <span id="text-pageTitle"><?= h($isWatch ? t('menu.watchLater') : t('menu.favorites')) ?></span></h1>

    <!-- お気に入り / 後で見る のタブ（見た目は検索ページのタブと同じ .search-type-tabs を流用） -->
    <nav class="search-type-tabs" aria-label="<?= h(t('menu.myList')) ?>">
        <a href="my-list.php?tab=favorites" class="<?= $tab === 'favorites' ? 'active' : '' ?>"<?= $tab === 'favorites' ? ' aria-current="page"' : '' ?>>❤️ <?= h(t('menu.favorites')) ?></a>
        <a href="my-list.php?tab=watch_later" class="<?= $isWatch ? 'active' : '' ?>"<?= $isWatch ? ' aria-current="page"' : '' ?>>⭐ <?= h(t('menu.watchLater')) ?></a>
    </nav>

    <!-- 下の3つは js/pages/my-list.js が、ログインしているか・登録があるかで1つだけ表示する -->
    <div id="loginRequiredMessage" class="list-message" hidden>
        <p><span id="text-loginReq"></span></p>
        <!-- ログインしたら、今見ていたタブに戻ってくる -->
        <a href="login_register.php?mode=login&amp;redirect=<?= h($activeQuery) ?>" class="btn" id="text-loginBtn">ログイン</a>
    </div>

    <p id="noFavMessage" class="list-message" hidden><span id="text-noFav"></span></p>

    <p id="listCount" class="list-count" hidden></p>
    <div id="movieList" class="movie-grid" hidden></div>
    <p id="failedMessage" class="list-note" hidden></p>
    <!-- 登録が多い人でも一度に読み込みすぎないよう、40本ずつ表示する -->
    <div class="load-more-area">
        <button type="button" id="loadMoreBtn" class="btn" hidden></button>
    </div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>

</html>
