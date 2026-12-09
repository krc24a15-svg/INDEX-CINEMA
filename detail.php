<?php
$pageTitle = '映画詳細';
$pageCss   = ['detail'];
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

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


<?php require __DIR__ . '/partials/footer.php'; ?>
  <script type="module" src="<?= h(asset('js/detail.js')) ?>"></script>
</body>

</html>