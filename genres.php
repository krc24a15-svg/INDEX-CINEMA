<?php
require_once __DIR__ . '/includes/bootstrap.php'; // t()（言語ごとの文言）を使うため先に読み込む
$pageTitle = t('title.genres');
$pageCss   = ['search', 'genres'];
$pageJs    = ['genres'];
$bodyClass = 'page-genres cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" data-tag="GENRES" class="page-title-center"><?= h(t('title.genres')) ?></h1>
    <p id="genreNote" class="genre-note">最大3つまで選べます</p>

    <!-- ジャンルのボタン（js/pages/genres.js が TMDB のジャンル一覧から作る。あいうえお順） -->
    <ul id="genreList" class="genre-list"></ul>

    <!-- 選んでいるジャンル・「3つまでです」などのお知らせ。role="status" で読み上げソフトにも伝わる -->
    <p id="genreStatus" class="genre-status" role="status"></p>

    <div class="genre-search-area">
        <button type="button" id="genreSearchBtn" class="open-button" disabled>検索</button>
    </div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>

</html>
