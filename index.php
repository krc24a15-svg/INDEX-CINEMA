<?php
$pageTitle = null;
$pageCss   = ['search', 'intro', 'home'];
$pageJs    = ['index'];
$bodyClass = 'cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>
    <!-- オープニング画面を出すかどうかを、画面を描く前に決める
         （JS の本体は後から読み込まれるので、そこで決めると2回目以降もオープニングが一瞬映ってしまう）
         intro-open : オープニングを表示中。ページのスクロールを止める（css/intro.css）
         intro-seen : この訪問ではもう見た。オープニングを最初から出さない -->
    <script nonce="<?= h(csp_nonce()) ?>">
        document.documentElement.classList.add(sessionStorage.getItem("visited") ? "intro-seen" : "intro-open");
    </script>

    <!-- オープニング画面 -->
    <div id="intro-screen">
        <div class="intro-bg-area" id="intro-bg-area">
            <!-- JSでここに画像が追加される -->
        </div>
        <div class="intro-overlay"></div>
        <div class="intro-content">
            <!-- オープニングは閉じると消えるので、ここは h1 にしない（ページの見出しは下の .visually-hidden の h1） -->
            <div class="intro-logo">
                <span class="logo-index">INDEX</span>
                <span class="logo-cinema">CINEMA</span>
            </div>
            <p class="intro-subtitle"><?= h(t('home.introLine1')) ?><br><?= h(t('home.introLine2')) ?></p>
            <button id="enterBtn" class="enter-btn">
                <span class="btn-text">ENTER</span>
                <span class="btn-glitch"></span>
            </button>
        </div>
    </div>

    <!-- ページの見出し。画面には出さず、検索エンジンや読み上げ機能に「何のページか」を伝える -->
    <h1 class="visually-hidden">INDEX CINEMA</h1>

    <!-- 一番上の大きなスライド：今、映画館で上映中の話題作を順番に見せる（js/components/hero-carousel.js） -->
    <section class="hero-carousel" id="heroCarousel" aria-roledescription="carousel" aria-label="<?= h(t('home.heroLabel')) ?>">
        <div class="hero-slides" id="heroSlides">
            <!-- 読み込むまでの仮の表示 -->
            <div class="hero-slide is-active hero-slide-placeholder">
                <div class="hero-content">
                    <p class="hero-kicker">NOW SHOWING</p>
                    <div class="hero-skeleton"></div>
                </div>
            </div>
        </div>
        <button type="button" class="hero-arrow hero-prev" id="heroPrev" aria-label="<?= h(t('home.heroPrev')) ?>" hidden><i class="fa-solid fa-chevron-left"></i></button>
        <button type="button" class="hero-arrow hero-next" id="heroNext" aria-label="<?= h(t('home.heroNext')) ?>" hidden><i class="fa-solid fa-chevron-right"></i></button>
        <div class="hero-dots" id="heroDots"></div>
    </section>

    <!-- 映画を探す入口。このサイトの一番の目的なので、スライドのすぐ下に大きく置く
         （以前はヘッダーの小さな欄だけで、スマホでは 🔍 を押さないと検索欄が見えなかった） -->
    <section class="home-search" aria-labelledby="homeSearchTitle">
        <h2 id="homeSearchTitle" class="home-search-title"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i> <?= h(t('home.searchTitle')) ?></h2>
        <form class="search-page-form home-search-form" action="search.php" method="get" role="search">
            <input type="search" name="q" class="search-page-input" placeholder="<?= h(t('search.placeholderMovie')) ?>" aria-label="<?= h(t('search.keyword')) ?>" autocomplete="off" required>
            <button type="submit" class="search-page-submit" aria-label="<?= h(t('search.submit')) ?>"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i></button>
        </form>
        <!-- 作品名が分からないときの探し方 -->
        <nav class="home-search-links" aria-label="<?= h(t('home.searchLinks')) ?>">
            <a href="genres.php"><i class="fa-solid fa-masks-theater" aria-hidden="true"></i> <?= h(t('search.category')) ?></a>
            <a href="search.php?type=person"><i class="fa-solid fa-user" aria-hidden="true"></i> <?= h(t('search.person')) ?></a>
            <a href="year.php"><i class="fa-solid fa-calendar-days" aria-hidden="true"></i> <?= h(t('menu.year')) ?></a>
            <a href="foreign.php"><i class="fa-solid fa-earth-asia" aria-hidden="true"></i> <?= h(t('title.foreign')) ?></a>
        </nav>
    </section>

    <section class="row">
        <h2 id="heading-recommend">🍀 あなたへのおすすめ</h2>
        <!-- 何をもとにおすすめしているか（js/pages/index.js が書き込む） -->
        <p class="row-desc" id="desc-recommend"></p>
        <div id="recommend" class="row-movies"></div>
    </section>

    <!-- あなたのお気に入り・後で見る（ログインしているときだけ表示）
         よく使う欄なので、おすすめのすぐ下に置く -->
    <section class="row" id="myFavoritesSection" hidden>
        <div class="row-head">
            <h2 id="heading-favorites">💖 あなたのお気に入り</h2>
            <a class="row-more" href="my-list.php?tab=favorites"><span class="text-more">もっと見る</span> <i class="fa-solid fa-angle-right"></i></a>
        </div>
        <div id="myFavorites" class="row-movies"></div>
    </section>

    <section class="row" id="myWatchLaterSection" hidden>
        <div class="row-head">
            <h2 id="heading-watchLater">⏳ あなたの後で見る</h2>
            <a class="row-more" href="my-list.php?tab=watch_later"><span class="text-more">もっと見る</span> <i class="fa-solid fa-angle-right"></i></a>
        </div>
        <div id="myWatchLater" class="row-movies"></div>
    </section>

    <!-- 上映中：TMDB の日本の劇場公開日から自動判定（api/now_showing.php）
         「もっと見る」の行き先は、選んでいるタブ（邦画・洋画）で変わる（data-more-jp / data-more-foreign） -->
    <section class="row">
        <div class="row-head">
            <h2 id="heading-now-playing">🎥 上映中の映画</h2>
            <div class="row-tabs" role="tablist" data-row="nowPlaying">
                <button type="button" role="tab" data-origin="jp" aria-selected="true" class="active">邦画</button>
                <button type="button" role="tab" data-origin="foreign" aria-selected="false">洋画</button>
            </div>
            <a class="row-more" data-row="nowPlaying" href="now_playing.php?origin=jp" data-more-jp="now_playing.php?origin=jp" data-more-foreign="now_playing.php?origin=foreign"><span class="text-more">もっと見る</span> <i class="fa-solid fa-angle-right"></i></a>
        </div>
        <p class="row-desc" id="desc-nowPlaying"></p>
        <div id="nowPlaying" class="row-movies"></div>
    </section>

    <!-- 話題の映画：上映中の作品を除いた、今注目されている作品（上映中の欄と中身が重ならないように） -->
    <section class="row">
        <div class="row-head">
            <h2 id="heading-popular">🔥 話題の映画</h2>
            <div class="row-tabs" role="tablist" data-row="popular">
                <button type="button" role="tab" data-origin="jp" aria-selected="true" class="active">邦画</button>
                <button type="button" role="tab" data-origin="foreign" aria-selected="false">洋画</button>
            </div>
        </div>
        <p class="row-desc" id="desc-popular"></p>
        <div id="popular" class="row-movies"></div>
    </section>

    <!-- 定番の人気作：日本の歴代興行収入の順（js/data/box-office.js） -->
    <section class="row">
        <div class="row-head">
            <h2 id="heading-classics">👑 定番の人気作</h2>
            <div class="row-tabs" role="tablist" data-row="classics">
                <button type="button" role="tab" data-origin="jp" aria-selected="true" class="active">邦画</button>
                <button type="button" role="tab" data-origin="foreign" aria-selected="false">洋画</button>
            </div>
            <a class="row-more" data-row="classics" href="ranking.php?type=jp_box" data-more-jp="ranking.php?type=jp_box" data-more-foreign="ranking.php?type=world_box"><span class="text-more">もっと見る</span> <i class="fa-solid fa-angle-right"></i></a>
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
            <h2 id="heading-upcoming">🆕 公開予定の映画</h2>
            <div class="row-tabs" role="tablist" data-row="upcoming">
                <button type="button" role="tab" data-origin="jp" aria-selected="true" class="active">邦画</button>
                <button type="button" role="tab" data-origin="foreign" aria-selected="false">洋画</button>
            </div>
            <a class="row-more" data-row="upcoming" href="upcoming.php?region=jp" data-more-jp="upcoming.php?region=jp" data-more-foreign="upcoming.php?region=world"><span class="text-more">もっと見る</span> <i class="fa-solid fa-angle-right"></i></a>
        </div>
        <p class="row-desc" id="desc-upcoming"></p>
        <div id="upcoming" class="row-movies"></div>
    </section>

    <section class="row">
        <div class="row-head">
            <h2 id="heading-topRated">⭐ 高評価の映画</h2>
            <div class="row-tabs" role="tablist" data-row="topRated">
                <button type="button" role="tab" data-origin="jp" aria-selected="true" class="active">邦画</button>
                <button type="button" role="tab" data-origin="foreign" aria-selected="false">洋画</button>
            </div>
            <a class="row-more" data-row="topRated" href="ranking.php?type=jp_masterpiece" data-more-jp="ranking.php?type=jp_masterpiece" data-more-foreign="ranking.php?type=world_masterpiece"><span class="text-more">もっと見る</span> <i class="fa-solid fa-angle-right"></i></a>
        </div>
        <p class="row-desc" id="desc-topRated"></p>
        <div id="topRated" class="row-movies"></div>
    </section>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>
