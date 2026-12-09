<?php
$pageTitle = 'ランキング';
$pageCss   = ['search', 'ranking'];
$bodyClass = 'page-ranking cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" class="neon-title" style="text-align:center; padding-left:0; display:block;">🏆 <span id="text-pageTitle">映画ランキング</span></h1>

    <div class="ranking-tabs">
        <button class="ranking-tab active" data-type="jp_pop">🇯🇵 <span id="tab-jp-pop">国内人気</span></button>
        <button class="ranking-tab" data-type="world_pop">🌎 <span id="tab-world-pop">海外人気</span></button>
        <button class="ranking-tab" data-type="jp_box">💰 <span id="tab-jp-box">歴代日本興収</span></button>
        <button class="ranking-tab" data-type="world_box">💰 <span id="tab-world-box">歴代世界興収</span></button>
        <button class="ranking-tab" data-type="view_count">👁️ <span id="tab-view-count">視聴数順</span></button>

    </div>

    <!-- ジャンル選択時などに表示する地域切り替え -->
    <div id="genreRegionSwitch" class="ranking-sub-tabs" style="display:none; margin-top:20px; text-align:center; gap:15px; justify-content:center;">
        <button class="sub-tab-btn active" data-region="jp" style="padding:8px 20px; margin:0 5px;">🇯🇵 <span id="sub-tab-jp">日本</span></button>
        <button class="sub-tab-btn" data-region="world" style="padding:8px 20px; margin:0 5px;">🌎 <span id="sub-tab-world">海外</span></button>
    </div>

    <div id="loading" style="display:none; text-align:center; color:#fff; margin-top:50px;"><span id="text-loading">読み込み中...</span></div>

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
    <script src="<?= h(asset('js/ranking.js')) ?>"></script>
</body>
</html>