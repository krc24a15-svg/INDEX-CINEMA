<!DOCTYPE html>
<html lang="ja">

<head>
  <meta charset="UTF-8" />
  <title>ジャンル映画一覧</title>
  <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
  <link rel="stylesheet" href="css/search.css">
  <link rel="stylesheet" href="css/genre-movies.css">
    <!-- 共通: アイコン / ユーザーメニュー / ヘッダー -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="css/user_dropdown.css?v=<?= filemtime(__DIR__ . '/css/user_dropdown.css') ?>">
    <link rel="stylesheet" href="css/header.css?v=<?= filemtime(__DIR__ . '/css/header.css') ?>">
</head>

<body class="cyberpunk-bg">



  <h1 id="genreTitle"></h1>
  <div id="movieList" class="movie-grid"></div>
  <div id="pagination" class="pagination"></div>


    <script src="js/common.js"></script>
    <script src="js/genre-movies.js"></script>
</body>

</html>