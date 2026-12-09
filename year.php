<?php
$pageTitle = '公開年別映画';
$pageCss   = ['search', 'watch_guide', 'year'];
$bodyClass = 'cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" class="neon-title" style="text-align:center; padding-left:0; display:block;">📅 <span id="text-pageTitle">公開年別映画</span></h1>

    <!-- フィルタコントロール -->
    <div class="filter-container">
        <!-- 年選択 -->
        <div id="yearSelectContainer">
            <label for="yearSelect"><span id="label-yearSelect">年を選択:</span></label>
            <select id="yearSelect" class="year-select"></select>
        </div>

        <!-- 地域切り替え (共通) -->
        <div class="sub-tabs-container" style="margin-bottom:0;">
            <button class="sub-tab-btn active" data-region="jp">🗾 <span id="tab-jp">日本 (JP)</span></button>
        <button class="sub-tab-btn" data-region="world">🌍 <span id="tab-world">海外 (World)</span></button>
        </div>
    </div>

    <div id="movieList" class="movie-grid"></div>
    <div id="pagination" class="pagination"></div>

<?php require __DIR__ . '/partials/footer.php'; ?>
    <script src="<?= h(asset('js/year.js')) ?>"></script>
</body>

</html>