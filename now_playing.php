<?php
require_once __DIR__ . '/includes/bootstrap.php'; // t()（言語ごとの文言）を使うため先に読み込む
$pageTitle = t('title.nowPlaying');
$pageCss   = ['search', 'watch_guide'];
$pageJs    = ['now-playing'];
$bodyClass = 'page-now-playing cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" data-tag="NOW SHOWING" class="neon-title page-title-center"><span class="page-title-icon" aria-hidden="true">🎬</span> <span id="text-pageTitle"><?= h(t('title.nowPlaying')) ?></span></h1>

    <!-- 邦画・洋画の切り替えと、上映中の決め方の説明（js/pages/now-playing.js） -->
    <div class="page-controls">
        <div class="row-tabs" role="tablist" id="originTabs">
            <button type="button" role="tab" data-origin="jp" aria-selected="true" class="active">邦画</button>
            <button type="button" role="tab" data-origin="foreign" aria-selected="false">洋画</button>
        </div>
        <p class="row-desc" id="nowPlayingDesc"></p>
    </div>

    <div id="loading" class="loading-text" hidden>
        <span id="text-loading"><?= h(t('loading')) ?></span>
    </div>

    <div id="movieList" class="movie-grid"></div>
    <div id="pagination" class="pagination"></div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>