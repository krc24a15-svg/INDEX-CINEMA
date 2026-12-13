<?php
$pageTitle = null;
$pageCss   = ['search', 'intro'];
$pageJs    = ['index'];
$bodyClass = 'cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>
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
        <!-- 何をもとにおすすめしているか（js/pages/index.js が書き込む） -->
        <p class="row-desc" id="desc-recommend"></p>
        <div id="recommend" class="row-movies"></div>
        
    </section>

    <!-- 上映中：TMDB の日本の劇場公開日から自動判定（api/now_showing.php） -->
    <section class="row">
        <div class="row-head">
            <h2 id="heading-now-playing">🎥 上映中映画</h2>
            <div class="row-tabs" role="tablist" data-row="nowPlaying">
                <button type="button" role="tab" data-origin="jp" aria-selected="true" class="active">邦画</button>
                <button type="button" role="tab" data-origin="foreign" aria-selected="false" class="is-foreign">洋画</button>
            </div>
        </div>
        <p class="row-desc" id="desc-nowPlaying"></p>
        <div id="nowPlaying" class="row-movies"></div>
    </section>

    <section class="row">
        <div class="row-head">
            <h2 id="heading-popular">🔥 今話題の映画</h2>
            <!-- 邦画・洋画の切り替え（js/pages/index.js の initTabbedRow） -->
            <div class="row-tabs" role="tablist" data-row="popular">
                <button type="button" role="tab" data-origin="jp" aria-selected="true" class="active">邦画</button>
                <button type="button" role="tab" data-origin="foreign" aria-selected="false" class="is-foreign">洋画</button>
            </div>
        </div>
        <p class="row-desc" id="desc-popular"></p>
        <div id="popular" class="row-movies"></div>
    </section>

    <!-- 定番の人気作：日本の歴代興行収入の順（js/data/box-office.js） -->
    <section class="row">
        <div class="row-head">
            <h2 id="heading-classics">👑 定番の人気作</h2>
            <!-- 邦画・洋画の切り替え（js/pages/index.js の initTabbedRow） -->
            <div class="row-tabs" role="tablist" data-row="classics">
                <button type="button" role="tab" data-origin="jp" aria-selected="true" class="active">邦画</button>
                <button type="button" role="tab" data-origin="foreign" aria-selected="false" class="is-foreign">洋画</button>
            </div>
        </div>
        <p class="row-desc" id="desc-classics"></p>
        <div id="classics" class="row-movies"></div>
    </section>

    <!-- このサイトの利用者の行動から作るランキング（api/get_site_popular.php） -->
    <section class="row">
        <h2 id="heading-site-popular">📈 INDEX CINEMA で今週人気</h2>
        <p class="row-desc" id="desc-site-popular">この1週間に、このサイトでお気に入り・後で見るに追加された数が多い順</p>
        <div id="sitePopular" class="row-movies"></div>
    </section>

    <section class="row">
        <div class="row-head">
            <h2 id="heading-upcoming">🆕 公開予定</h2>
            <!-- 邦画・洋画の切り替え（js/pages/index.js の initTabbedRow） -->
            <div class="row-tabs" role="tablist" data-row="upcoming">
                <button type="button" role="tab" data-origin="jp" aria-selected="true" class="active">邦画</button>
                <button type="button" role="tab" data-origin="foreign" aria-selected="false" class="is-foreign">洋画</button>
            </div>
        </div>
        <p class="row-desc" id="desc-upcoming"></p>
        <div id="upcoming" class="row-movies"></div>
    </section>


    <section class="row">
        <div class="row-head">
            <h2 id="heading-topRated">⭐ 高評価</h2>
            <!-- 邦画・洋画の切り替え（js/pages/index.js の initTabbedRow） -->
            <div class="row-tabs" role="tablist" data-row="topRated">
                <button type="button" role="tab" data-origin="jp" aria-selected="true" class="active">邦画</button>
                <button type="button" role="tab" data-origin="foreign" aria-selected="false" class="is-foreign">洋画</button>
            </div>
        </div>
        <p class="row-desc" id="desc-topRated"></p>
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


<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>