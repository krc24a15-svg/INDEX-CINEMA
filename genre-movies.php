<?php
require_once __DIR__ . '/includes/bootstrap.php'; // t()（言語ごとの文言）を使うため先に読み込む
$pageTitle = t('title.genreMovies');
$pageCss   = ['search', 'genre-movies'];
$pageJs    = ['genre-movies'];
$bodyClass = 'page-genre-movies cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <!-- 見出しは選んだジャンル（「#アクション #SF」）。js/pages/genre-movies.js が入れる -->
    <h1 id="pageTitle" data-tag="GENRES" class="page-title-center"><span id="genreTitle"><?= h(t('title.genreMovies')) ?></span></h1>

    <div class="page-controls">
        <a href="genres.php" id="changeGenres" class="back-link">← <span id="text-change">ジャンルを選び直す</span></a>
        <!-- 並べ方（人気順・評価の高い順・新しい順）。形と色はほかのページのタブと同じ -->
        <div class="row-tabs" role="tablist" id="sortTabs"></div>
    </div>

    <p id="loading" class="loading-text"></p>
    <div id="movieList" class="movie-grid"></div>
    <div id="pagination" class="pagination"></div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>

</html>
