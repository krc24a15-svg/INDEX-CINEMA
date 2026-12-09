<?php
$pageTitle = 'ジャンル映画一覧';
$pageCss   = ['search', 'genre-movies'];
$bodyClass = 'cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>



  <h1 id="genreTitle"></h1>
  <div id="movieList" class="movie-grid"></div>
  <div id="pagination" class="pagination"></div>


<?php require __DIR__ . '/partials/footer.php'; ?>
    <script src="<?= h(asset('js/genre-movies.js')) ?>"></script>
</body>

</html>