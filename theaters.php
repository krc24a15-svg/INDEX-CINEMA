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
        <span class="page-title-icon" aria-hidden="true">🏢</span> <span id="text-pageTitle"><?= h(t('title.theaters')) ?></span>
    </h1>

    <p class="page-desc"><span id="text-desc">都道府県を選ぶと、主な映画館の公式ページを開けます。現在地から探すこともできます。</span></p>

    <!-- 現在地から探す -->
    <div class="location-search-area">
        <button type="button" id="currentLocationBtn" class="current-location-btn">
            📍 <span id="text-locBtn">現在地から近くの映画館を探す</span>
        </button>
        <!-- 「位置情報を取得中...」などのお知らせ。role="status" で読み上げソフトにも伝わる -->
        <p id="locStatus" class="loc-status" role="status"></p>
    </div>

    <!-- 都道府県から探す（ボタンを押すと、その都道府県の映画館の一覧が開く。js/pages/theaters.js） -->
    <div class="region-container">
        <?php
        // 地方 => [地方の名前（辞書の region.〇〇）, [データの目印（api/theaters.php に送る正式な名前） => 都道府県の名前（辞書の pref.〇〇）]]
        // 目印はどの言語でも日本語のまま（データベースの映画館は日本語の都道府県名で入っている）
        $regions = [
            ['Hokkaido', ['北海道' => 'Hokkaido']],
            ['Tohoku', ['青森県' => 'Aomori', '岩手県' => 'Iwate', '宮城県' => 'Miyagi', '秋田県' => 'Akita', '山形県' => 'Yamagata', '福島県' => 'Fukushima']],
            ['Kanto', ['東京都' => 'Tokyo', '神奈川県' => 'Kanagawa', '埼玉県' => 'Saitama', '千葉県' => 'Chiba', '茨城県' => 'Ibaraki', '栃木県' => 'Tochigi', '群馬県' => 'Gunma']],
            ['Koshinetsu & Hokuriku', ['新潟県' => 'Niigata', '長野県' => 'Nagano', '山梨県' => 'Yamanashi', '富山県' => 'Toyama', '石川県' => 'Ishikawa', '福井県' => 'Fukui']],
            ['Tokai', ['愛知県' => 'Aichi', '岐阜県' => 'Gifu', '三重県' => 'Mie', '静岡県' => 'Shizuoka']],
            ['Kinki', ['大阪府' => 'Osaka', '兵庫県' => 'Hyogo', '京都府' => 'Kyoto', '滋賀県' => 'Shiga', '奈良県' => 'Nara', '和歌山県' => 'Wakayama']],
            ['Chugoku & Shikoku', ['広島県' => 'Hiroshima', '岡山県' => 'Okayama', '鳥取県' => 'Tottori', '島根県' => 'Shimane', '山口県' => 'Yamaguchi', '香川県' => 'Kagawa', '徳島県' => 'Tokushima', '愛媛県' => 'Ehime', '高知県' => 'Kochi']],
            ['Kyushu & Okinawa', ['福岡県' => 'Fukuoka', '佐賀県' => 'Saga', '長崎県' => 'Nagasaki', '熊本県' => 'Kumamoto', '大分県' => 'Oita', '宮崎県' => 'Miyazaki', '鹿児島県' => 'Kagoshima', '沖縄県' => 'Okinawa']],
        ];
        // 設備の名前：日本語はカタカナ、ほかの言語は英語の正式名
        $isEn = $lang !== 'ja';
        foreach ($regions as [$regionId, $prefs]):
        ?>
        <div class="region-group">
            <h2 class="region-title"><?= h(t("region.$regionId")) ?></h2>
            <div class="pref-list">
                <?php foreach ($prefs as $pref => $prefId): ?>
                    <!-- data-label：一覧の見出しなどに出す名前（日本語は「東京都」のような正式な名前、ほかの言語は辞書の名前） -->
                    <button type="button" class="pref-btn" data-pref="<?= h($pref) ?>" data-label="<?= h($lang === 'ja' ? $pref : t("pref.$prefId")) ?>"><?= h(t("pref.$prefId")) ?></button>
                <?php endforeach; ?>
            </div>
        </div>
        <?php endforeach; ?>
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
            <a href="https://www.smt-cinema.com/dolby/" target="_blank" rel="noopener" class="chain-link"><?= $isEn ? 'Dolby Cinema' : 'ドルビーシネマ' ?></a>
            <a href="https://www.unitedcinemas.jp/screenx/" target="_blank" rel="noopener" class="chain-link"><?= $isEn ? 'ScreenX' : 'スクリーンX' ?></a>
            <a href="https://www.tohotheater.jp/service/mx4d/" target="_blank" rel="noopener" class="chain-link">MX4D</a>
            <a href="https://www.tohotheater.jp/service/tcx_dolbyatmos/" target="_blank" rel="noopener" class="chain-link">TCX</a>
            <a href="https://www.aeoncinema.com/facility/ultira/" target="_blank" rel="noopener" class="chain-link"><?= $isEn ? 'ULTIRA' : 'ウルティラ' ?></a>
            <a href="https://www.cinemasunshine.co.jp/pages/bestia/" target="_blank" rel="noopener" class="chain-link"><?= $isEn ? 'BESTIA' : 'ベスティア' ?></a>
        </div>
    </div>

    <!-- 都道府県を押すと開く、映画館の一覧の画面（Esc か外側のクリックで閉じる） -->
    <div id="areaModal" class="area-modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle" hidden>
        <div class="area-modal-header">
            <h2 id="modalTitle" class="area-modal-title"><span id="text-modalTitle"><?= h(t('theaters.areaSelect')) ?></span></h2>
            <button type="button" id="closeModalBtn" class="close-modal-btn"><span id="text-close">閉じる</span></button>
        </div>
        <div id="modalBody"></div>
    </div>
    <div id="modalOverlay" class="modal-overlay" hidden></div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>