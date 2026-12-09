<!DOCTYPE html>
<html lang="ja">

<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>検索結果 - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/search.css">

    <!-- 共通: アイコン / ユーザーメニュー / ヘッダー -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="css/user_dropdown.css?v=<?= filemtime(__DIR__ . '/css/user_dropdown.css') ?>">
    <link rel="stylesheet" href="css/header.css?v=<?= filemtime(__DIR__ . '/css/header.css') ?>">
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