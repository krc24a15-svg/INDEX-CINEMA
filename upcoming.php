<?php
$pageTitle = '公開予定映画';
$pageCss   = ['search', 'watch_guide'];
$bodyClass = 'cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" class="neon-title" style="margin-top: 100px; text-align: center; padding-left: 0; display:block;">🆕 <span id="text-pageTitle">公開予定の映画</span></h1>
    <!-- 地域切り替えボタン -->
    <div class="sub-tabs-container">
       <button class="sub-tab-btn active" data-region="jp">🗾 <span id="tab-jp">日本 (JP)</span></button>
        <button class="sub-tab-btn" data-region="world">🌍 <span id="tab-world">海外 (World)</span></button>
    </div>
    <div id="movieList"></div>
    <div id="pagination" class="pagination"></div>

<?php require __DIR__ . '/partials/footer.php'; ?>
    <script src="<?= h(asset('js/upcoming.js')) ?>"></script>
</body>

</html>