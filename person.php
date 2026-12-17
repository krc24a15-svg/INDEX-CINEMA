<?php
// 人物のページ（person.php?id=TMDBの人物ID）
// 俳優・監督などのプロフィールと、関わった映画の一覧。中身は js/pages/person.js が TMDB から取って書き込む。
$pageTitle = '人物';
$pageCss   = ['search', 'person'];
$pageJs    = ['person'];
$bodyClass = 'page-person cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <main class="person-page" id="personPage">
        <!-- プロフィール -->
        <section class="person-profile" id="personProfile">
            <p class="loading-text" id="personLoading">読み込み中...</p>
        </section>

        <!-- 関わった映画：出演作 / スタッフとして（監督・脚本など） -->
        <section class="person-works" id="personWorks" hidden>
            <div class="person-works-head">
                <div class="row-tabs" role="tablist" id="workTabs">
                    <button type="button" role="tab" data-work="cast" aria-selected="true" class="active"><span id="tab-cast">出演作</span> <span class="work-count" id="count-cast"></span></button>
                    <button type="button" role="tab" data-work="crew" aria-selected="false"><span id="tab-crew">スタッフとして</span> <span class="work-count" id="count-crew"></span></button>
                </div>
                <div class="row-tabs" id="sortTabs" aria-label="並べ替え">
                    <button type="button" data-sort="popular" aria-pressed="true" class="active" id="sort-popular">人気順</button>
                    <button type="button" data-sort="new" aria-pressed="false" id="sort-new">新しい順</button>
                </div>
            </div>
            <div id="workGrid" class="movie-grid"></div>
        </section>
    </main>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>
