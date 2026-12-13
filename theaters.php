<?php
require_once __DIR__ . '/includes/bootstrap.php'; // t()（言語ごとの文言）を使うため先に読み込む
$pageTitle = t('title.theaters');
$pageCss   = ['search', 'theaters'];
$pageJs    = ['theaters'];
$bodyClass = 'page-theaters cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <h1 id="pageTitle" data-tag="THEATERS" class="neon-title page-title-center">
        <span class="page-title-icon">🏢</span> <span id="text-pageTitle"><?= h(t('title.theaters')) ?></span>
    </h1>

    <p class="page-desc"><span id="text-desc">現在地や都道府県からお近くの映画館を検索できます。</span></p>

    <!-- 現在地から探す -->
    <div class="location-search-area">
        <button type="button" id="currentLocationBtn" class="current-location-btn">
            📍 <span id="text-locBtn">現在地から近くの映画館を探す</span>
        </button>
        <!-- 「位置情報を取得中...」などのお知らせ。role="status" で読み上げソフトにも伝わる -->
        <p id="locStatus" class="loc-status" role="status"></p>
    </div>

    <!-- 都道府県から探す（ボタンを押すとエリアの一覧が開く。js/pages/theaters.js） -->
    <div class="region-container">
        <!-- 北海道 -->
        <div class="region-group">
            <h2 class="region-title">北海道</h2>
            <div class="pref-list">
                <button type="button" class="pref-btn" data-pref="北海道">北海道</button>
            </div>
        </div>
        <!-- 東北 -->
        <div class="region-group">
            <h2 class="region-title">東北</h2>
            <div class="pref-list">
                <button type="button" class="pref-btn" data-pref="青森">青森</button>
                <button type="button" class="pref-btn" data-pref="岩手">岩手</button>
                <button type="button" class="pref-btn" data-pref="宮城">宮城</button>
                <button type="button" class="pref-btn" data-pref="秋田">秋田</button>
                <button type="button" class="pref-btn" data-pref="山形">山形</button>
                <button type="button" class="pref-btn" data-pref="福島">福島</button>
            </div>
        </div>
        <!-- 関東 -->
        <div class="region-group">
            <h2 class="region-title">関東</h2>
            <div class="pref-list">
                <button type="button" class="pref-btn" data-pref="東京">東京</button>
                <button type="button" class="pref-btn" data-pref="神奈川">神奈川</button>
                <button type="button" class="pref-btn" data-pref="埼玉">埼玉</button>
                <button type="button" class="pref-btn" data-pref="千葉">千葉</button>
                <button type="button" class="pref-btn" data-pref="茨城">茨城</button>
                <button type="button" class="pref-btn" data-pref="栃木">栃木</button>
                <button type="button" class="pref-btn" data-pref="群馬">群馬</button>
            </div>
        </div>
        <!-- 甲信越・北陸 -->
        <div class="region-group">
            <h2 class="region-title">甲信越・北陸</h2>
            <div class="pref-list">
                <button type="button" class="pref-btn" data-pref="新潟">新潟</button>
                <button type="button" class="pref-btn" data-pref="長野">長野</button>
                <button type="button" class="pref-btn" data-pref="山梨">山梨</button>
                <button type="button" class="pref-btn" data-pref="富山">富山</button>
                <button type="button" class="pref-btn" data-pref="石川">石川</button>
                <button type="button" class="pref-btn" data-pref="福井">福井</button>
            </div>
        </div>
        <!-- 東海 -->
        <div class="region-group">
            <h2 class="region-title">東海</h2>
            <div class="pref-list">
                <button type="button" class="pref-btn" data-pref="愛知">愛知</button>
                <button type="button" class="pref-btn" data-pref="岐阜">岐阜</button>
                <button type="button" class="pref-btn" data-pref="三重">三重</button>
                <button type="button" class="pref-btn" data-pref="静岡">静岡</button>
            </div>
        </div>
        <!-- 近畿 -->
        <div class="region-group">
            <h2 class="region-title">近畿</h2>
            <div class="pref-list">
                <button type="button" class="pref-btn" data-pref="大阪">大阪</button>
                <button type="button" class="pref-btn" data-pref="兵庫">兵庫</button>
                <button type="button" class="pref-btn" data-pref="京都">京都</button>
                <button type="button" class="pref-btn" data-pref="滋賀">滋賀</button>
                <button type="button" class="pref-btn" data-pref="奈良">奈良</button>
                <button type="button" class="pref-btn" data-pref="和歌山">和歌山</button>
            </div>
        </div>
        <!-- 中・四国 -->
        <div class="region-group">
            <h2 class="region-title">中国・四国</h2>
            <div class="pref-list">
                <button type="button" class="pref-btn" data-pref="広島">広島</button>
                <button type="button" class="pref-btn" data-pref="岡山">岡山</button>
                <button type="button" class="pref-btn" data-pref="鳥取">鳥取</button>
                <button type="button" class="pref-btn" data-pref="島根">島根</button>
                <button type="button" class="pref-btn" data-pref="山口">山口</button>
                <button type="button" class="pref-btn" data-pref="香川">香川</button>
                <button type="button" class="pref-btn" data-pref="徳島">徳島</button>
                <button type="button" class="pref-btn" data-pref="愛媛">愛媛</button>
                <button type="button" class="pref-btn" data-pref="高知">高知</button>
            </div>
        </div>
        <!-- 九州・沖縄 -->
        <div class="region-group">
            <h2 class="region-title">九州・沖縄</h2>
            <div class="pref-list">
                <button type="button" class="pref-btn" data-pref="福岡">福岡</button>
                <button type="button" class="pref-btn" data-pref="佐賀">佐賀</button>
                <button type="button" class="pref-btn" data-pref="長崎">長崎</button>
                <button type="button" class="pref-btn" data-pref="熊本">熊本</button>
                <button type="button" class="pref-btn" data-pref="大分">大分</button>
                <button type="button" class="pref-btn" data-pref="宮崎">宮崎</button>
                <button type="button" class="pref-btn" data-pref="鹿児島">鹿児島</button>
                <button type="button" class="pref-btn" data-pref="沖縄">沖縄</button>
            </div>
        </div>
    </div>

    <!-- 主要映画館リンク -->
    <h2 class="section-title-neon major-links-title"><span id="text-majorLinks">主要映画館リンク集</span></h2>
    <div id="theaterList" class="major-theaters-grid"></div>

    <!-- 写真自動スライダー -->
    <div id="theaterPhotoMarquee"></div>

    <div class="chains-container">
        <h3 class="section-title-neon"><span id="text-theaterExp">シアター体験・設備</span></h3>
        <div class="chains-grid">
            <a href="https://109cinemas.net/imax/" target="_blank" rel="noopener" class="chain-link">IMAX</a>
            <a href="https://www.unitedcinemas.jp/4dx/" target="_blank" rel="noopener" class="chain-link">4DX</a>
            <a href="https://www.smt-cinema.com/dolby/" target="_blank" rel="noopener" class="chain-link">ドルビーシネマ</a>
            <a href="https://www.unitedcinemas.jp/screenx/" target="_blank" rel="noopener" class="chain-link">スクリーンX</a>
            <a href="https://www.tohotheater.jp/service/mx4d/" target="_blank" rel="noopener" class="chain-link">MX4D</a>
            <a href="https://www.tohotheater.jp/service/tcx_dolbyatmos/" target="_blank" rel="noopener" class="chain-link">TCX</a>
            <a href="https://www.aeoncinema.com/facility/ultira/" target="_blank" rel="noopener" class="chain-link">ウルティラ</a>
            <a href="https://www.cinemasunshine.co.jp/pages/bestia/" target="_blank" rel="noopener" class="chain-link">ベスティア</a>
        </div>
    </div>

    <!-- 都道府県を押すと開く、エリアを選ぶ画面（Esc か外側のクリックで閉じる） -->
    <div id="areaModal" class="area-modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle" hidden>
        <div class="area-modal-header">
            <h2 id="modalTitle" class="area-modal-title"><span id="text-modalTitle">詳細エリア選択</span></h2>
            <button type="button" id="closeModalBtn" class="close-modal-btn"><span id="text-close">閉じる</span></button>
        </div>
        <div id="modalBody"></div>
    </div>
    <div id="modalOverlay" class="modal-overlay" hidden></div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>