<?php
$pageTitle = '上映中の映画';
$pageCss   = ['search', 'watch_guide'];
$pageJs    = ['now-playing'];
$bodyClass = 'page-now-playing cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" class="neon-title" style="margin-top: 100px; text-align: center; padding-left: 0; display:block;">🎬 <span id="text-pageTitle">上映中の映画</span></h1>

    <!-- 邦画・洋画の切り替えと、上映中の決め方の説明（js/pages/now-playing.js） -->
    <div class="now-playing-controls">
        <div class="row-tabs" role="tablist" id="originTabs">
            <button type="button" role="tab" data-origin="jp" aria-selected="true" class="active">邦画</button>
            <button type="button" role="tab" data-origin="foreign" aria-selected="false">洋画</button>
        </div>
        <p class="row-desc" id="nowPlayingDesc"></p>
    </div>

    <div id="loading" style="display:none; text-align:center;">
        <span id="text-loading">読み込み中...</span>
    </div>

    <div id="movieList" class="movie-grid"></div>
    <div id="pagination" class="pagination"></div>

    <div class="info-text" style="color:#666; text-align:center; margin-top: 20px; font-size:0.8rem;">
        Powered by TMDB & JustWatch
    </div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>