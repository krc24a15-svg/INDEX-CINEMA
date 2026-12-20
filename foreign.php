<?php
require_once __DIR__ . '/includes/bootstrap.php'; // t()（言語ごとの文言）を使うため先に読み込む
$pageTitle = t('title.foreign');
$pageCss   = ['search', 'foreign'];
$pageJs    = ['foreign'];
$bodyClass = 'page-foreign cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" data-tag="WORLD CINEMA" class="neon-title page-title-center"><span class="page-title-icon" aria-hidden="true">🌍</span> <span id="text-pageTitle"><?= h(t('title.foreign')) ?></span></h1>

    <!-- 国のボタン（js/pages/foreign.js が作る）。見た目は公開予定の月ボタンと同じ .chip-tab で、洋画の赤 -->
    <div class="page-controls">
        <div class="country-tabs" id="countryTabs"></div>
    </div>

    <div id="loading" class="loading-text" hidden>
        <span id="text-loading"><?= h(t('loading')) ?></span>
    </div>

    <div id="movieList" class="movie-grid"></div>
    <div id="pagination" class="pagination"></div>

    <!-- 「その他」の国を選ぶ画面 -->
    <div id="modalOverlay" class="modal-overlay" hidden></div>
    <div id="countryModal" class="country-modal" role="dialog" aria-modal="true" aria-labelledby="text-modalTitle" hidden>
        <div class="modal-header">
            <h2 class="modal-title" id="text-modalTitle">その他の国から選ぶ</h2>
            <button type="button" id="closeModalBtn" class="close-modal-btn"><span id="text-close">閉じる</span></button>
        </div>
        <div id="otherCountriesList" class="other-countries-grid"></div>
    </div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>
