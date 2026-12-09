<?php
$pageTitle = '検索結果';
$pageCss   = ['search'];
$bodyClass = 'cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" style="margin-top: 80px; padding-left: 20px;">検索結果</h1>

    <!-- 検索結果一覧 -->
    <div id="searchResults" class="movie-grid"></div>

    <!-- ページネーション（必要なら実装） -->
    <div id="pagination" class="pagination"></div>

    <!-- ハンバーガーメニュー -->


<?php require __DIR__ . '/partials/footer.php'; ?>
    <script src="<?= h(asset('js/search.js')) ?>"></script>
</body>

</html>