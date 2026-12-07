<!DOCTYPE html>
<html lang="ja">

<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>配信・上映情報 - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/search.css">
    <link rel="stylesheet" href="css/watch_guide.css?v=<?= time() ?>">
</head>

<body>

    <!-- ページタイトル -->
    <h1 id="pageTitle" class="neon-title">📺 視聴ガイド</h1>

    <!-- メインカテゴリ切り替え (上映中 / デジタル配信 / レンタル) -->
    <div class="main-tabs-container">
        <button class="main-tab active" data-category="now_playing">
            <span class="icon">🎬</span> 上映中映画
        </button>
        <button class="main-tab" data-category="flatrate">
            <span class="icon">📶</span> デジタル配信
        </button>
        <button class="main-tab" data-category="rent">
            <span class="icon">📀</span> レンタル
        </button>
    </div>

    <!-- プロバイダフィルタ (デジタル配信選択時のみ表示) -->
    <div id="providerFilter" class="provider-filter-container">
        <button class="provider-btn active" data-provider="all">すべて</button>
        <button class="provider-btn" data-provider="8">Netflix</button>
        <button class="provider-btn" data-provider="9">Amazon Prime</button>
        <button class="provider-btn" data-provider="15">Hulu</button>
        <button class="provider-btn" data-provider="84">U-NEXT</button>
        <button class="provider-btn" data-provider="337">Disney+</button>
        <button class="provider-btn" data-provider="265">dアニメストア</button>
        <button class="provider-btn" data-provider="88">FOD</button>
    </div>

    <!-- 地域切り替え (国内 / 海外) -->
    <!-- 地域切り替え (国内 / 海外) -->
    <div class="sub-tabs-container">
       <button class="sub-tab-btn active" data-region="jp">🗾 日本 (JP)</button>
        <button class="sub-tab-btn" data-region="world">🌍 海外 (World)</button>
    </div>

    <!-- 映画リスト -->
    <div id="loading" style="display:none;">読み込み中...</div>
    <div id="movieList" class="movie-grid"></div>
    <div id="pagination" class="pagination"></div>

    <!-- 共通スクリプト -->
    <script src="js/common.js"></script>
    <script src="js/watch_guide.js?v=<?= time() ?>"></script>
</body>

</html>
