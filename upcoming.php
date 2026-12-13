<?php
$pageTitle = '公開予定映画';
$pageCss   = ['search', 'watch_guide'];
$pageJs    = ['upcoming'];
$bodyClass = 'page-upcoming cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" class="neon-title" style="margin-top: 100px; text-align: center; padding-left: 0; display:block;">🆕 <span id="text-pageTitle">公開予定の映画</span></h1>
    <!-- 邦画（元の言語が日本語）・洋画の切り替え。ホームの「邦画｜洋画」タブと同じ分け方 -->
    <div class="sub-tabs-container">
       <button class="sub-tab-btn active" data-region="jp">🗾 <span id="tab-jp">邦画</span></button>
        <button class="sub-tab-btn" data-region="world">🌍 <span id="tab-world">洋画</span></button>
    </div>
    <div id="movieList"></div>
    <div id="pagination" class="pagination"></div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>

</html>