<?php
require_once __DIR__ . '/includes/bootstrap.php'; // 下の t()（言語ごとの文言）を使うため先に読み込む
// 人物のページ（person.php?id=TMDBの人物ID）
// 俳優・監督などのプロフィールと、関わった映画の一覧。中身は js/pages/person.js が TMDB から取って書き込む。
$pageTitle = t('person.title'); // 人物の情報を読み込んだら js/pages/person.js が名前に変える
$pageCss   = ['search', 'person'];
$pageJs    = ['person'];
$bodyClass = 'page-person cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <main class="person-page" id="personPage">
        <!-- プロフィール -->
        <section class="person-profile" id="personProfile">
            <p class="loading-text" id="personLoading"><?= h(t('loading')) ?></p>
        </section>

        <!-- 関わった映画：出演作 / スタッフとして（監督・脚本など） -->
        <section class="person-works" id="personWorks" hidden>
            <div class="person-works-head">
                <div class="row-tabs" role="tablist" id="workTabs">
                    <button type="button" role="tab" data-work="cast" aria-selected="true" class="active"><span id="tab-cast"><?= h(t('person.cast')) ?></span> <span class="work-count" id="count-cast"></span></button>
                    <button type="button" role="tab" data-work="crew" aria-selected="false"><span id="tab-crew"><?= h(t('person.crew')) ?></span> <span class="work-count" id="count-crew"></span></button>
                </div>
                <div class="row-tabs" id="sortTabs" aria-label="<?= h(t('person.sort')) ?>">
                    <button type="button" data-sort="popular" aria-pressed="true" class="active" id="sort-popular"><?= h(t('person.popular')) ?></button>
                    <button type="button" data-sort="new" aria-pressed="false" id="sort-new"><?= h(t('person.newest')) ?></button>
                </div>
            </div>
            <div id="workGrid" class="movie-grid"></div>
        </section>
    </main>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>
