<!DOCTYPE html>
<html lang="ja">

<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>公開年別映画 - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/search.css">
    <link rel="stylesheet" href="css/watch_guide.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/year.css?v=<?= filemtime(__DIR__ . '/css/year.css') ?>">
    <!-- 共通: アイコン / ユーザーメニュー / ヘッダー -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="css/user_dropdown.css?v=<?= filemtime(__DIR__ . '/css/user_dropdown.css') ?>">
    <link rel="stylesheet" href="css/header.css?v=<?= filemtime(__DIR__ . '/css/header.css') ?>">
</head>

<body class="cyberpunk-bg">

    <h1 id="pageTitle" class="neon-title" style="text-align:center; padding-left:0; display:block;">📅 <span id="text-pageTitle">公開年別映画</span></h1>

    <!-- フィルタコントロール -->
    <div class="filter-container">
        <!-- 年選択 -->
        <div id="yearSelectContainer">
            <label for="yearSelect"><span id="label-yearSelect">年を選択:</span></label>
            <select id="yearSelect" class="year-select"></select>
        </div>

        <!-- 地域切り替え (共通) -->
        <div class="sub-tabs-container" style="margin-bottom:0;">
            <button class="sub-tab-btn active" data-region="jp">🗾 <span id="tab-jp">日本 (JP)</span></button>
        <button class="sub-tab-btn" data-region="world">🌍 <span id="tab-world">海外 (World)</span></button>
        </div>
    </div>

    <div id="movieList" class="movie-grid"></div>
    <div id="pagination" class="pagination"></div>

    <script src="js/common.js"></script>
    <script src="js/year.js?v=<?= time() ?>"></script>
</body>

</html>