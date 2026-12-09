<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>映画検索</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/search.css">
    <link rel="stylesheet" href="css/intro.css">
    <!-- 共通: アイコン / ユーザーメニュー / ヘッダー -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="css/user_dropdown.css?v=<?= filemtime(__DIR__ . '/css/user_dropdown.css') ?>">
    <link rel="stylesheet" href="css/header.css?v=<?= filemtime(__DIR__ . '/css/header.css') ?>">
</head>
<body class="cyberpunk-bg">
    <!-- オープニング画面 -->
    <div id="intro-screen">
        <div class="intro-bg-area" id="intro-bg-area">
            <!-- JSでここに画像が追加される -->
        </div>
        <div class="intro-overlay"></div>
        <div class="intro-content">
            <h1 class="intro-logo">
                <span class="logo-index">INDEX</span>
                <span class="logo-cinema">CINEMA</span>
            </h1>
            <p class="intro-subtitle">映画の世界へようこそ。<br>最新の上映作品から、不朽の名作まで。</p>
            <button id="enterBtn" class="enter-btn">
                <span class="btn-text">ENTER</span>
                <span class="btn-glitch"></span>
            </button>
        </div>
    </div>




    <!-- Welcome Hero Section -->
    <div class="welcome-hero-section">
        <div class="welcome-bg-overlay"></div>
        <div class="welcome-content">
            <h1 class="welcome-title">Welcome to <span class="neon-text">INDEX CINEMA</span></h1>
            <p class="welcome-subtitle">数百万もの映画、アニメやドラマ、人物を発見しましょう。
            
        </div>
    </div>

    <section class="row">
        <h2 id="heading-recommend">あなたへのおすすめ</h2>
        <div id="recommend" class="row-movies"></div>
        
    </section>

    <section class="row">
        <h2 id="heading-now-playing">🎥 上映中映画</h2>
        <div id="nowPlaying" class="row-movies"></div>
    </section>

    <section class="row">
        <h2 id="heading-popular">🔥 人気映画</h2>
        <div id="popular" class="row-movies"></div>
    </section>

    <section class="row">
        <h2 id="heading-upcoming">🆕 公開予定</h2>
        <div id="upcoming" class="row-movies"></div>
    </section>


    <section class="row">
        <h2 id="heading-topRated">⭐ 高評価</h2>
        <div id="topRated" class="row-movies"></div>
    </section>

    <!-- あなたのお気に入り (ログイン時のみ表示) -->
    <section class="row" id="myFavoritesSection" style="display: none;">
        <h2 id="heading-favorites">💖 あなたのお気に入り</h2>
        <div id="myFavorites" class="row-movies"></div>
    </section>

    <!-- あなたの後で見る (ログイン時のみ表示) -->
    <section class="row" id="myWatchLaterSection" style="display: none;">
        <h2 id="heading-watchLater">⏳ あなたの後で見る</h2>
        <div id="myWatchLater" class="row-movies"></div>
    </section>

    <!-- ニュース / ヒーローセクション -->
    <section class="hero-news">
        <h2 id="heading-news">✨ 最新映画ニュース</h2>
        <p id="heading-news-desc">今週末公開の話題作や、映画祭で賞を受賞した作品など、映画界の最新トレンドをお届けします。お見逃しなく！</p>
        <div id="news-list" class="news-list-container news-list"></div>
    </section>


    <!-- ▼▼▼ 映画詳細モーダル ▼▼▼ -->
    <div id="movie-modal" class="modal" style="display:none;">
        <div class="modal-content">
            <span id="close-modal" class="close">&times;</span>
            <div id="movie-modal-body"></div>
        </div>
    </div>
    <!-- ▲▲▲ 映画詳細モーダル ▲▲▲ -->

    <script src="js/intro.js"></script>
    <script src="js/common.js"></script>
    <script src="js/recommendations_data.js"></script>
    <script type="module" src="js/app.js?v=<?= time() ?>"></script>
</body>
</html>