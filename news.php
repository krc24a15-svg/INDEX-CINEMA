<?php
require_once __DIR__ . '/includes/bootstrap.php'; // t()（言語ごとの文言）を使うため先に読み込む
// 映画ニュース。以前はトップページの一番下にあったが、トップは「映画を探す」ことに集中させたいので、
// 別のページに分けた（記事は api/get_news.php が NewsAPI から取ってくる。js/pages/news.js）
$pageTitle = t('title.news');
$pageCss   = ['news'];
$pageJs    = ['news'];
$bodyClass = 'page-news cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" data-tag="NEWS" class="neon-title page-title-center"><span class="page-title-icon" aria-hidden="true">📰</span> <?= h(t('title.news')) ?></h1>
    <p class="page-desc"><?= h(t('news.desc')) ?></p>

    <div id="newsStatus" class="loading-text" role="status"><?= h(t('loading')) ?></div>
    <div id="newsList" class="news-list"></div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>
