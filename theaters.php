<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>映画館検索 - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/search.css">
    <link rel="stylesheet" href="css/theaters.css?v=<?= time() ?>">
    <!-- 共通: アイコン / ユーザーメニュー / ヘッダー -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="css/user_dropdown.css?v=<?= filemtime(__DIR__ . '/css/user_dropdown.css') ?>">
    <link rel="stylesheet" href="css/header.css?v=<?= filemtime(__DIR__ . '/css/header.css') ?>">
</head>
<body class="page-theaters cyberpunk-bg">

    <h1 id="pageTitle" class="neon-title" style="margin-top: 100px; padding-left: 20px;">
        <span class="page-title-icon">🏢</span> <span id="text-pageTitle">映画館を探す</span>
    </h1>

    <p style="padding-left: 20px; margin-bottom: 20px; color:#aaa; font-size:0.9rem;">
        <span id="text-desc">現在地や都道府県からお近くの映画館を検索できます。</span>
    </p>

    <!-- 現在地から探す -->
    <div class="location-search-area">
        <button id="currentLocationBtn" class="current-location-btn">
            📍 <span id="text-locBtn">現在地から近くの映画館を探す</span>
        </button>
        <p id="locStatus" style="margin-top:10px; color:#ccc; font-size:0.8rem; min-height:1.2em;"></p>
    </div>

    <!-- 都道府県から探す -->
    <div class="region-container">
        <!-- 北海道 -->
        <div class="region-group">
            <h2 class="region-title">北海道</h2>
            <div class="pref-list">
                <a href="#" class="pref-btn" data-pref="北海道">北海道</a>
            </div>
        </div>
        <!-- 東北 -->
        <div class="region-group">
            <h2 class="region-title">東北</h2>
            <div class="pref-list">
                <a href="#" class="pref-btn" data-pref="青森">青森</a>
                <a href="#" class="pref-btn" data-pref="岩手">岩手</a>
                <a href="#" class="pref-btn" data-pref="宮城">宮城</a>
                <a href="#" class="pref-btn" data-pref="秋田">秋田</a>
                <a href="#" class="pref-btn" data-pref="山形">山形</a>
                <a href="#" class="pref-btn" data-pref="福島">福島</a>
            </div>
        </div>
        <!-- 関東 -->
        <div class="region-group">
            <h2 class="region-title">関東</h2>
            <div class="pref-list">
                <a href="#" class="pref-btn" data-pref="東京">東京</a>
                <a href="#" class="pref-btn" data-pref="神奈川">神奈川</a>
                <a href="#" class="pref-btn" data-pref="埼玉">埼玉</a>
                <a href="#" class="pref-btn" data-pref="千葉">千葉</a>
                <a href="#" class="pref-btn" data-pref="茨城">茨城</a>
                <a href="#" class="pref-btn" data-pref="栃木">栃木</a>
                <a href="#" class="pref-btn" data-pref="群馬">群馬</a>
            </div>
        </div>
        <!-- 甲信越・北陸 -->
        <div class="region-group">
            <h2 class="region-title">甲信越・北陸</h2>
            <div class="pref-list">
                <a href="#" class="pref-btn" data-pref="新潟">新潟</a>
                <a href="#" class="pref-btn" data-pref="長野">長野</a>
                <a href="#" class="pref-btn" data-pref="山梨">山梨</a>
                <a href="#" class="pref-btn" data-pref="富山">富山</a>
                <a href="#" class="pref-btn" data-pref="石川">石川</a>
                <a href="#" class="pref-btn" data-pref="福井">福井</a>
            </div>
        </div>
        <!-- 東海 -->
        <div class="region-group">
            <h2 class="region-title">東海</h2>
            <div class="pref-list">
                <a href="#" class="pref-btn" data-pref="愛知">愛知</a>
                <a href="#" class="pref-btn" data-pref="岐阜">岐阜</a>
                <a href="#" class="pref-btn" data-pref="三重">三重</a>
                <a href="#" class="pref-btn" data-pref="静岡">静岡</a>
            </div>
        </div>
        <!-- 近畿 -->
        <div class="region-group">
            <h2 class="region-title">近畿</h2>
            <div class="pref-list">
                <a href="#" class="pref-btn" data-pref="大阪">大阪</a>
                <a href="#" class="pref-btn" data-pref="兵庫">兵庫</a>
                <a href="#" class="pref-btn" data-pref="京都">京都</a>
                <a href="#" class="pref-btn" data-pref="滋賀">滋賀</a>
                <a href="#" class="pref-btn" data-pref="奈良">奈良</a>
                <a href="#" class="pref-btn" data-pref="和歌山">和歌山</a>
            </div>
        </div>
        <!-- 中・四国 -->
        <div class="region-group">
            <h2 class="region-title">中国・四国</h2>
            <div class="pref-list">
                <a href="#" class="pref-btn" data-pref="広島">広島</a>
                <a href="#" class="pref-btn" data-pref="岡山">岡山</a>
                <a href="#" class="pref-btn" data-pref="鳥取">鳥取</a>
                <a href="#" class="pref-btn" data-pref="島根">島根</a>
                <a href="#" class="pref-btn" data-pref="山口">山口</a>
                <a href="#" class="pref-btn" data-pref="香川">香川</a>
                <a href="#" class="pref-btn" data-pref="徳島">徳島</a>
                <a href="#" class="pref-btn" data-pref="愛媛">愛媛</a>
                <a href="#" class="pref-btn" data-pref="高知">高知</a>
            </div>
        </div>
        <!-- 九州・沖縄 -->
        <div class="region-group">
            <h2 class="region-title">九州・沖縄</h2>
            <div class="pref-list">
                <a href="#" class="pref-btn" data-pref="福岡">福岡</a>
                <a href="#" class="pref-btn" data-pref="佐賀">佐賀</a>
                <a href="#" class="pref-btn" data-pref="長崎">長崎</a>
                <a href="#" class="pref-btn" data-pref="熊本">熊本</a>
                <a href="#" class="pref-btn" data-pref="大分">大分</a>
                <a href="#" class="pref-btn" data-pref="宮崎">宮崎</a>
                <a href="#" class="pref-btn" data-pref="鹿児島">鹿児島</a>
                <a href="#" class="pref-btn" data-pref="沖縄">沖縄</a>
            </div>
        </div>
    </div>

    <!-- 主要映画館リンク -->
    <h2 class="section-title-neon" style="text-align:center; margin-bottom:30px;"><span id="text-majorLinks">主要映画館リンク集</span></h2>
    <div id="theaterList" class="major-theaters-grid"></div>

    <!-- 写真自動スライダー -->
    <div id="theaterPhotoMarquee"></div>

    <div class="chains-container">
        <h3 class="section-title-neon"><span id="text-theaterExp">シアター体験・設備</span></h3>
        <div class="chains-grid horizontal-scroll">
            <a href="https://109cinemas.net/imax/" target="_blank" class="chain-link type-imax"><span class="chain-text">IMAX</span></a>
            <a href="https://www.unitedcinemas.jp/4dx/" target="_blank" class="chain-link type-4dx"><span class="chain-text">4DX</span></a>
            <a href="https://www.smt-cinema.com/dolby/" target="_blank" class="chain-link type-dolby"><span class="chain-text">ドルビーシネマ</span></a>
            <a href="https://www.unitedcinemas.jp/screenx/" target="_blank" class="chain-link type-screenx"><span class="chain-text">スクリーンX</span></a>
            <a href="https://www.tohotheater.jp/service/mx4d/" target="_blank" class="chain-link type-mx4d"><span class="chain-text">MX4D</span></a>
            <a href="https://www.tohotheater.jp/service/tcx/" target="_blank" class="chain-link type-tcx"><span class="chain-text">TCX</span></a>
            <a href="https://www.aeoncinema.com/ultira/" target="_blank" class="chain-link type-ultira"><span class="chain-text">ウルティラ</span></a>
            <a href="https://www.cinemasunshine.co.jp/bestia/" target="_blank" class="chain-link type-bestia"><span class="chain-text">ベスティア</span></a>
        </div>
    </div>

    <!-- 詳細エリア選択モーダル -->
    <div id="areaModal" class="area-modal">
        <div class="area-modal-header">
            <h2 id="modalTitle" class="area-modal-title"><span id="text-modalTitle">詳細エリア選択</span></h2>
            <button id="closeModalBtn" class="close-modal-btn"><span id="text-close">閉じる</span></button>
        </div>
        <div id="modalBody"></div>
    </div>
    <div id="modalOverlay" class="modal-overlay"></div>

    <script src="js/common.js"></script>
    <script src="js/theaters.js?v=<?= time() ?>"></script>
</body>
</html>