<?php
require_once __DIR__ . '/includes/bootstrap.php'; // t()（言語ごとの文言）を使うため先に読み込む
$pageTitle = t('title.genres');
$pageCss   = ['search', 'genres'];
$pageJs    = ['genres'];
$bodyClass = 'page-genres cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <!-- 条件で探す：ジャンル・テーマ・配信サービスを組み合わせて選び、genre-movies.php で一覧を出す（js/pages/genres.js） -->
    <h1 id="pageTitle" data-tag="FILTERS" class="page-title-center"><?= h(t('title.genres')) ?></h1>
    <p id="genreNote" class="genre-note"></p>

    <section class="condition-section" aria-labelledby="genreHeading">
        <h2 id="genreHeading" class="condition-title"><span id="text-genreHeading"></span><small id="text-genreLimit"></small></h2>
        <!-- ジャンルのボタン（TMDB のジャンル一覧から作る。あいうえお順） -->
        <ul id="genreList" class="genre-list"></ul>
    </section>

    <section class="condition-section" aria-labelledby="themeHeading">
        <h2 id="themeHeading" class="condition-title"><span id="text-themeHeading"></span><small id="text-themeLimit"></small></h2>
        <!-- テーマのボタン（js/data/themes.js。グループごと） -->
        <div id="themeGroups" class="theme-groups"></div>
    </section>

    <section class="condition-section" aria-labelledby="providerHeading">
        <h2 id="providerHeading" class="condition-title"><span id="text-providerHeading"></span><small id="text-providerLimit"></small></h2>
        <ul id="providerList" class="chip-list"></ul>
        <p id="providerNote" class="condition-note"></p>
    </section>

    <!-- 選んでいる条件・「3つまでです」などのお知らせ。role="status" で読み上げソフトにも伝わる -->
    <p id="genreStatus" class="genre-status" role="status"></p>

    <div class="genre-search-area">
        <button type="button" id="genreSearchBtn" class="open-button"></button>
    </div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>

</html>
