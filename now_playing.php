<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>上映中・配信・レンタル情報 - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/search.css">
    <link rel="stylesheet" href="css/watch_guide.css?v=<?= time() ?>">
    <!-- 共通: アイコン / ユーザーメニュー / ヘッダー -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="css/user_dropdown.css?v=<?= filemtime(__DIR__ . '/css/user_dropdown.css') ?>">
    <link rel="stylesheet" href="css/header.css?v=<?= filemtime(__DIR__ . '/css/header.css') ?>">
</head>
<body class="page-now-playing cyberpunk-bg">

    <h1 id="pageTitle" class="neon-title" style="margin-top: 100px; text-align: center; padding-left: 0; display:block;">🎬 <span id="text-pageTitle">上映中の映画</span></h1>

    <div id="loading" style="display:none; text-align:center;">
        <span id="text-loading">読み込み中...</span>
    </div>

    <div id="movieList" class="movie-grid"></div>
    <div id="pagination" class="pagination"></div>

    <div class="info-text" style="color:#666; text-align:center; margin-top: 20px; font-size:0.8rem;">
        Powered by TMDB & JustWatch
    </div>

    <script src="js/common.js"></script>
    <script src="js/now_playing.js?v=<?= time() ?>"></script>
</body>
</html>