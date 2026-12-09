<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>海外映画 - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/search.css">
    <link rel="stylesheet" href="css/foreign.css?v=<?= time() ?>">
    <!-- 共通: アイコン / ユーザーメニュー / ヘッダー -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="css/user_dropdown.css?v=<?= filemtime(__DIR__ . '/css/user_dropdown.css') ?>">
    <link rel="stylesheet" href="css/header.css?v=<?= filemtime(__DIR__ . '/css/header.css') ?>">
</head>
<body class="page-foreign cyberpunk-bg">

    <h1 id="pageTitle" class="neon-title" style="margin-top: 80px; text-align: center; padding-left: 0; display:block;">🌍 <span id="text-pageTitle">世界の映画を探す</span></h1>

    <!-- 1段目：主要国ボタン -->
    <div class="country-tabs">
        <button class="country-btn active" data-iso="US" data-name="アメリカ">🇺🇸 <span id="country-US">アメリカ</span></button>
        <button class="country-btn" data-iso="GB" data-name="イギリス">🇬🇧 <span id="country-GB">イギリス</span></button>
        <button class="country-btn" data-iso="FR" data-name="フランス">🇫🇷 <span id="country-FR">フランス</span></button>
        <button class="country-btn" data-iso="DE" data-name="ドイツ">🇩🇪 <span id="country-DE">ドイツ</span></button>
        <button class="country-btn" data-iso="IT" data-name="イタリア">🇮🇹 <span id="country-IT">イタリア</span></button>
        <button class="country-btn" data-iso="KR" data-name="韓国">🇰🇷 <span id="country-KR">韓国</span></button>
        <button class="country-btn" id="otherCountryBtn">🌐 <span id="country-other">その他</span></button>
    </div>

    <div style="text-align:center; color:#fff; margin-bottom: 20px;">
        <span id="label-current">現在表示中:</span> <span id="currentCountryName" style="color:#0ff; font-weight:bold; font-size:1.2rem;">アメリカ</span>
    </div>

    <div id="loading" style="display:none; text-align:center; color:#fff; margin-top:50px;">読み込み中...</div>
    <div id="movieList" class="movie-grid"></div>
    <div id="pagination" class="pagination"></div>

    <!-- その他の国モーダル -->
    <div id="countryModal" class="country-modal">
        <div class="modal-header">
            <h2 class="modal-title"><span id="text-modalTitle">その他の国から選ぶ</span></h2>
            <button id="closeModalBtn" class="close-modal-btn"><span id="text-close">閉じる</span></button>
        </div>
        <div id="otherCountriesList" class="other-countries-grid"></div>
    </div>
    <div id="modalOverlay" class="modal-overlay" style="position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.7); z-index:1999; display:none;"></div>

    <script src="js/common.js"></script>
    <script src="js/foreign.js?v=<?= time() ?>"></script>
</body>
</html>