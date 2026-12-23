<?php
require_once __DIR__ . '/includes/bootstrap.php'; // t()（言語ごとの文言）を使うため先に読み込む
$pageTitle = t('title.genreMovies');
$pageCss   = ['search', 'genre-movies'];
$pageJs    = ['genre-movies'];
$bodyClass = 'page-genre-movies cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <!-- 見出しは選んだ条件（「#アクション #タイムループ」）。js/pages/genre-movies.js が入れる -->
    <h1 id="pageTitle" data-tag="FILTERS" class="page-title-center"><span id="genreTitle"><?= h(t('title.genreMovies')) ?></span></h1>
    <!-- 選んだ配信サービス（「Netflix / U-NEXT で見放題」） -->
    <p id="providerLine" class="provider-line" hidden></p>

    <div class="page-controls">
        <a href="genres.php" id="changeGenres" class="back-link">← <span id="text-change"></span></a>
        <!-- 並べ方（人気順・評価の高い順・新しい順）。形と色はほかのページのタブと同じ -->
        <div class="row-tabs" role="tablist" id="sortTabs"></div>
        <!-- 絞り込み：邦画・洋画・年代・上映時間・評価（「90年代の邦画で、2時間以内」のように探せる） -->
        <div class="genre-filters">
            <div class="row-tabs" role="group" id="originTabs"></div>
            <select id="decadeSelect" class="filter-select"></select>
            <select id="runtimeSelect" class="filter-select"></select>
            <select id="ratingSelect" class="filter-select"></select>
        </div>
    </div>

    <!-- 「読み込み中...」→ 読み込んだら「〇件見つかりました」 -->
    <p id="loading" class="loading-text" role="status"></p>
    <div id="movieList" class="movie-grid"></div>
    <div id="pagination" class="pagination"></div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>

</html>
