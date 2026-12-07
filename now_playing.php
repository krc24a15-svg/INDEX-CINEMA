<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>上映中・配信・レンタル情報 - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/search.css">
    <link rel="stylesheet" href="css/watch_guide.css?v=<?= time() ?>">
</head>
<body class="page-now-playing cyberpunk-bg">

    <h1 id="pageTitle" class="neon-title" style="margin-top: 100px; text-align: center; padding-left: 0; display:block;">🎬 <span id="text-pageTitle">上映中の映画</span></h1>

    <div class="now-tabs">
        <button class="now-tab active" data-category="now_playing">
            <span class="icon">🎟️</span> <span id="tab-cinema">劇場版上映中</span>
        </button>
        <button class="now-tab" data-category="flatrate">
            <span class="icon">📶</span> <span id="tab-streaming">ネット配信</span>
        </button>
        <button class="now-tab" data-category="rent">
            <span class="icon">📀</span> <span id="tab-rent">レンタルのみ</span>
        </button>
    </div>

    <div class="sub-tabs-container">
        <button class="sub-tab-btn active" data-region="jp">🗾 <span id="tab-jp">日本 (JP)</span></button>
        <button class="sub-tab-btn" data-region="world">🌍 <span id="tab-world">海外 (World)</span></button>
    </div>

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