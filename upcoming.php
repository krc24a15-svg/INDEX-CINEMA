<?php
require_once __DIR__ . '/includes/bootstrap.php'; // t()（言語ごとの文言）を使うため先に読み込む
$pageTitle = t('title.upcoming');
$pageCss   = ['search', 'watch_guide', 'upcoming'];
$pageJs    = ['upcoming'];
$bodyClass = 'page-upcoming cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" data-tag="COMING SOON" class="neon-title page-title-center"><span class="page-title-icon" aria-hidden="true">🆕</span> <span id="text-pageTitle"><?= h(t('title.upcoming')) ?></span></h1>
    <!-- 邦画（元の言語が日本語）・洋画の切り替え。ホームの「邦画｜洋画」タブと同じ分け方 -->
    <div class="page-controls">
        <div class="row-tabs" role="tablist" id="regionTabs">
            <button type="button" role="tab" aria-selected="true" class="active" data-region="jp"><span id="tab-jp">邦画</span></button>
            <button type="button" role="tab" aria-selected="false" data-region="world"><span id="tab-world">洋画</span></button>
        </div>
        <!-- 公開月で絞り込むボタン（作品がある月だけ。js/pages/upcoming.js が作る） -->
        <nav class="month-tabs" id="monthTabs" hidden></nav>
    </div>

    <div id="loading" class="loading-text" hidden>
        <span id="text-loading"><?= h(t('loading')) ?></span>
    </div>

    <div id="movieList"></div>
    <div id="pagination" class="pagination"></div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>

</html>