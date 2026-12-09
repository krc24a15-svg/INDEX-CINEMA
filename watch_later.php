<!DOCTYPE html>
<html lang="ja">

<head>
    <?php
    session_start();
    $isLoggedIn = isset($_SESSION['user']);
    ?>
    <script>
        const IS_LOGGED_IN = <?= $isLoggedIn ? 'true' : 'false' ?>;
    </script>

    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>後で見る - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css">
    <link rel="stylesheet" href="css/search.css">
    <link rel="stylesheet" href="css/watch_later.css?v=<?= filemtime(__DIR__ . '/css/watch_later.css') ?>">
    <!-- 共通: アイコン / ユーザーメニュー / ヘッダー -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="css/user_dropdown.css?v=<?= filemtime(__DIR__ . '/css/user_dropdown.css') ?>">
    <link rel="stylesheet" href="css/header.css?v=<?= filemtime(__DIR__ . '/css/header.css') ?>">
</head>

<body class="cyberpunk-bg">

    <h1 id="pageTitle"><span id="text-pageTitle">⭐ 後で見る映画</span></h1>

    <div id="loginRequiredMessage" style="display:none;">
        <p><span id="text-loginReq">後で見る機能を利用するにはログインが必要です。</span></p>
        <button onclick="location.href='login_register.php?mode=login'" class="btn">LOGIN</button>
    </div>

    <div id="movieList" class="movie-grid"></div>
    <p id="noFavMessage" style="padding-left: 20px; display:none;"><span id="text-noFav">後で見るに登録された映画はありません。</span></p>

    <script src="js/common.js"></script>
    <script src="js/watch_later.js"></script>
</body>

</html>