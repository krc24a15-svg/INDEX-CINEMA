<?php
require_once __DIR__ . '/includes/bootstrap.php'; // t()（言語ごとの文言）を使うため先に読み込む
$pageTitle = t('menu.ranking');
$pageCss   = ['search', 'ranking'];
$pageJs    = ['ranking'];
$bodyClass = 'page-ranking cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" data-tag="RANKING" class="neon-title page-title-center">🏆 <span id="text-pageTitle"><?= h(t('menu.ranking')) ?></span></h1>

    <div class="ranking-tabs">
        <button type="button" class="ranking-tab active" data-type="jp_masterpiece">🗾 <span id="tab-jp-masterpiece">邦画の名作</span></button>
        <button type="button" class="ranking-tab" data-type="world_masterpiece">🌎 <span id="tab-world-masterpiece">洋画の名作</span></button>
        <button type="button" class="ranking-tab" data-type="jp_box">💰 <span id="tab-jp-box">歴代日本興収</span></button>
        <button type="button" class="ranking-tab" data-type="world_box">💰 <span id="tab-world-box">歴代世界興収</span></button>
    </div>

    <div id="loading" class="loading-text" hidden><span id="text-loading"><?= h(t('loading')) ?></span></div>

    <!-- トップ3エリア -->
    <div id="top3Area" class="top3-container">
        <!-- JSで描画 -->
    </div>

    <!-- 4位〜グリッド -->
    <div id="rankingGrid" class="ranking-grid">
        <!-- JSで描画 -->
    </div>

    <div id="pagination" class="pagination"></div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>