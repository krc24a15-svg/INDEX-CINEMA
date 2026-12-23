<?php
require_once __DIR__ . '/includes/bootstrap.php';
require_once __DIR__ . '/includes/search_log.php';

// 検索語と、探すもの（作品 / 人物）
$query = clean_search_query((string) ($_GET['q'] ?? ''));
$type  = ($_GET['type'] ?? '') === 'person' ? 'person' : 'movie';

// 「よく検索されているキーワード」のために記録する（1ページ目を開いたときだけ）
if ($query !== '' && (int) ($_GET['page'] ?? 1) <= 1) {
    record_search_keyword($pdo, $query);
}

$pageTitle = $query !== '' ? t('search.title', $query) : t('search.titleEmpty');
$pageCss   = ['search'];
$pageJs    = ['search'];
$bodyClass = 'page-search cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" data-tag="SEARCH" class="neon-title page-title-center"><?= h($pageTitle) ?></h1>

    <!-- ページの中の検索欄。ヘッダーの検索欄はスマホでは 🔍 を押さないと出てこないので、ここでも探せるようにする -->
    <form class="search-page-form" action="search.php" method="get" role="search">
        <input type="hidden" name="type" value="<?= h($type) ?>">
        <input type="search" name="q" value="<?= h($query) ?>" id="searchPageInput" class="search-page-input"
               placeholder="<?= h(t($type === 'person' ? 'search.placeholderPerson' : 'search.placeholderMovie')) ?>" autocomplete="off" aria-label="<?= h(t('search.keyword')) ?>">
        <button type="submit" class="search-page-submit" aria-label="<?= h(t('search.submit')) ?>"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i></button>
    </form>

    <!-- 探すもの：作品 / 人物（リンクなので、戻るボタンで前のタブに戻れる） -->
    <nav class="search-type-tabs row-tabs" aria-label="<?= h(t('search.types')) ?>">
        <a href="search.php?<?= h(http_build_query(['q' => $query, 'type' => 'movie'])) ?>" class="<?= $type === 'movie' ? 'active' : '' ?>" <?= $type === 'movie' ? 'aria-current="page"' : '' ?>>
            <i class="fa-solid fa-film"></i> <span id="tab-movie"><?= h(t('search.tabMovie')) ?></span>
        </a>
        <a href="search.php?<?= h(http_build_query(['q' => $query, 'type' => 'person'])) ?>" class="<?= $type === 'person' ? 'active' : '' ?>" <?= $type === 'person' ? 'aria-current="page"' : '' ?>>
            <i class="fa-solid fa-user"></i> <span id="tab-person"><?= h(t('search.tabPerson')) ?></span>
        </a>
    </nav>

    <!-- よく検索されているキーワード（api/get_search_ranking.php）。押すとそのキーワードで検索する -->
    <section class="search-ranking" id="searchRanking" hidden>
        <h2 class="search-ranking-title"><i class="fa-solid fa-fire"></i> <span id="text-ranking"><?= h(t('search.ranking')) ?></span><small id="text-ranking-period"><?= h(t('search.period', 7)) ?></small></h2>
        <ol class="search-ranking-list" id="searchRankingList"></ol>
    </section>

    <!-- 名前が合った人物（作品の検索のとき、1ページ目の上に出す）。押すと人物のページへ -->
    <section class="search-people" id="searchPeople" hidden>
        <h2 class="search-people-title"><i class="fa-solid fa-user"></i> <span id="text-people"><?= h(t('search.people')) ?></span></h2>
        <div class="search-people-list" id="searchPeopleList"></div>
    </section>

    <!-- 見つかった数（作品は作品名で見つかった数。人物の代表作を混ぜた分は数えない） -->
    <p id="searchCount" class="search-count" hidden></p>

    <!-- 検索結果一覧 -->
    <div id="searchResults" class="movie-grid" data-query="<?= h($query) ?>" data-type="<?= h($type) ?>"></div>

    <div id="pagination" class="pagination"></div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>

</html>
