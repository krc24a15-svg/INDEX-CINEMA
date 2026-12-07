<!DOCTYPE html>
<html lang="ja">

<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>検索結果 - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/search.css">

</head>

<body class="cyberpunk-bg">

    <h1 id="pageTitle" style="margin-top: 80px; padding-left: 20px;">検索結果</h1>

    <!-- 検索結果一覧 -->
    <div id="searchResults" class="movie-grid"></div>

    <!-- ページネーション（必要なら実装） -->
    <div id="pagination" class="pagination"></div>

    <!-- ハンバーガーメニュー -->


    <script src="js/common.js"></script>
    <script src="js/search.js"></script>
</body>

</html>