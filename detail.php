<!DOCTYPE html>
<html lang="ja">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>映画詳細</title>
  <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
  <link rel="stylesheet" href="css/detail.css?v=<?= time() ?>">
    <!-- 共通: アイコン / ユーザーメニュー / ヘッダー -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="css/user_dropdown.css?v=<?= filemtime(__DIR__ . '/css/user_dropdown.css') ?>">
    <link rel="stylesheet" href="css/header.css?v=<?= filemtime(__DIR__ . '/css/header.css') ?>">
</head>

<body>

  <div id="movie-detail" class="movie-detail-container"></div>

  <!-- ▶ 映画を見るボタン -->
  <button id="watchButton" class="btn"><span id="text-watchBtn">映画を見る</span></button>

  <!-- ▼ ポップアップ（最初は非表示） -->
  <div id="watchPopup" class="popup">
    <h2><span id="text-searchStream">配信サイトで検索</span></h2>
    <ul class="stream-list">
      <li><a id="netflixLink" target="_blank"><span id="text-netflix">Netflixで探す</span></a></li>
      <li><a id="primeLink" target="_blank"><span id="text-amazon">Prime Videoで探す</span></a></li>
      <li><a id="huluLink" target="_blank"><span id="text-hulu">Huluで探す</span></a></li>
      <li><a id="unextLink" target="_blank"><span id="text-unext">U-NEXTで探す</span></a></li>
      <li><a id="disneyLink" target="_blank"><span id="text-disney">Disney+で探す</span></a></li>
      <li><a id="fodLink" target="_blank"><span id="text-fod">FODプレミアムで探す</span></a></li>
      <li><a id="dAnimeLink" target="_blank"><span id="text-danime">dアニメストアで探す</span></a></li>
    </ul>
    <button id="closePopup"><span id="text-closePopup">閉じる</span></button>
  </div>

  <!-- フッター -->


  <script src="js/common.js"></script>
  <script type="module" src="js/detail.js?v=<?= time() ?>"></script>
</body>

</html>