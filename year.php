<?php
require_once __DIR__ . '/includes/bootstrap.php'; // t()（言語ごとの文言）を使うため先に読み込む
$pageTitle = t('title.year');
$pageCss   = ['search', 'watch_guide', 'year'];
$pageJs    = ['year'];
$bodyClass = 'page-year cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" data-tag="BY YEAR" class="neon-title page-title-center"><span class="page-title-icon" aria-hidden="true">📅</span> <span id="text-pageTitle"><?= h(t('title.year')) ?></span></h1>

    <!-- 年の選択と「邦画｜洋画」のタブ（タブの形と色はホーム・上映中などと同じ。js/pages/year.js） -->
    <div class="page-controls year-controls">
        <div id="yearSelectContainer">
            <label for="yearSelect"><span id="label-yearSelect">年を選択:</span></label>
            <select id="yearSelect" class="year-select"></select>
        </div>
        <div class="row-tabs" role="tablist" id="regionTabs">
            <button type="button" role="tab" aria-selected="true" class="active" data-region="jp"><span id="tab-jp">邦画</span></button>
            <button type="button" role="tab" aria-selected="false" data-region="world"><span id="tab-world">洋画</span></button>
        </div>
    </div>

    <div id="loading" class="loading-text" hidden>
        <span id="text-loading"><?= h(t('loading')) ?></span>
    </div>

    <div id="movieList" class="movie-grid"></div>
    <div id="pagination" class="pagination"></div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>

</html>
