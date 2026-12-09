<!DOCTYPE html>
<html lang="ja">

<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>公開予定映画 - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/search.css">
    <link rel="stylesheet" href="css/watch_guide.css?v=<?= time() ?>">
    <!-- 共通: アイコン / ユーザーメニュー / ヘッダー -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="css/user_dropdown.css?v=<?= filemtime(__DIR__ . '/css/user_dropdown.css') ?>">
    <link rel="stylesheet" href="css/header.css?v=<?= filemtime(__DIR__ . '/css/header.css') ?>">
</head>

<body class="cyberpunk-bg">

    <h1 id="pageTitle" class="neon-title" style="margin-top: 100px; text-align: center; padding-left: 0; display:block;">🆕 <span id="text-pageTitle">公開予定の映画</span></h1>
    <!-- 地域切り替えボタン -->
    <div class="sub-tabs-container">
       <button class="sub-tab-btn active" data-region="jp">🗾 <span id="tab-jp">日本 (JP)</span></button>
        <button class="sub-tab-btn" data-region="world">🌍 <span id="tab-world">海外 (World)</span></button>
    </div>
    <div id="movieList"></div>
    <div id="pagination" class="pagination"></div>

    <script src="js/common.js"></script>
    <script src="js/upcoming.js?v=<?= time() ?>"></script>
</body>

</html>