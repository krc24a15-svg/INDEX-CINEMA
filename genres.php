<?php
$pageTitle = 'ジャンルから探す';
$pageCss   = ['search', 'genres'];
$pageJs    = ['genres'];
$bodyClass = 'cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>
<!-- 追加＆変更　-->
<h1 id="pageTitle" data-tag="GENRES">ジャンルから探す</h1>
  <h3>※最大三個まで選べます</h3>
  <div id="searchResults" class="movie-grid" style="display: none;"></div>

  <!-- ★ここにあいうえお順で表示 -->
  <ul id="genreList" class="genre-list"></ul>

  <p id="kensaku1" ></p>
  <div id="mix"></div>

<ul id="genremix" class="genre-button">
    
      <a>
        <button type="button" id="genreSearchBtn" class="open-button">検索</button>
      </a>
    
  </ul>

<!-- 追加＆変更　-->

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>

</html>