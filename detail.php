<?php
require_once __DIR__ . '/includes/bootstrap.php'; // 下の t()（言語ごとの文言）を使うため先に読み込む
$pageTitle = t('detail.title'); // 映画の情報を読み込んだら、js/pages/detail/main.js が映画の題名に変える
$pageCss   = ['detail'];
$pageJs    = ['detail/main'];
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

  <div id="movie-detail" class="movie-detail-container"></div>

  <!-- 「映画を見る」を押すと開く画面：日本で見られる配信サービス（js/pages/detail/watch.js が中身を入れる）
       枠の見た目はシェア画面（.share-dialog、css/style.css）と同じ -->
  <dialog id="watchDialog" class="share-dialog watch-dialog" aria-labelledby="watchDialogTitle">
    <div class="share-dialog-inner">
      <div class="share-head">
        <h2 id="watchDialogTitle"></h2>
        <button type="button" id="closeWatch" class="share-close"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
      </div>
      <div id="watchBody"></div>
      <p id="watchNote" class="share-note"></p>
    </div>
  </dialog>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>

</html>