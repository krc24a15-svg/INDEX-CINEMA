<!DOCTYPE html>
<html lang="ja">

<head>
  <meta charset="UTF-8" />
  <title>ジャンルから探す</title>
  <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
  <link rel="stylesheet" href="css/search.css">
  <link rel="stylesheet" href="css/genres.css?v=<?= time() ?>">
</head>

<body class="cyberpunk-bg">
<!-- 追加＆変更　-->
<h1 id="pageTitle">ジャンルから探す</h1>
  <h3>※最大三個まで選べます</h3>
  <div id="searchResults" class="movie-grid" style="display: none;"></div>

  <!-- ★ここにあいうえお順で表示 -->
  <ul id="genreList" class="genre-list"></ul>

  <p id="kensaku1" ></p>
  <div id="mix"></div>

<ul id="genremix" class="genre-button">
    
      <a>
        <button class="open-button" onclick="mixsearch()" value="">検索</button>
      </a>
    
  </ul>

<!-- 追加＆変更　-->

    <script src="js/common.js"></script>
    <script src="js/genres.js"></script>
</body>

</html>