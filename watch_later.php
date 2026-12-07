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
    <style>
        body {
            padding-top: 80px;
            background-color: #050a14;
            color: #fff;
            min-height: 100vh;
        }

        h1#pageTitle {
            text-align: center;
            margin: 40px 0;
            font-size: 2.5rem;
            color: #00f3ff;
            text-shadow: 0 0 15px rgba(0, 243, 255, 0.6);
            padding-left: 0 !important;
            letter-spacing: 2px;
        }

        #loginRequiredMessage,
        p#noFavMessage {
            text-align: center;
            margin: 50px auto;
            padding: 50px;
            background: rgba(10, 16, 30, 0.6);
            backdrop-filter: blur(10px);
            border: 1px solid rgba(0, 243, 255, 0.3);
            border-radius: 16px;
            max-width: 600px;
            box-shadow: 0 0 30px rgba(0, 0, 0, 0.5);
            font-size: 1.2rem;
            color: #cbd5e1;
        }

        .btn {
            display: inline-block;
            margin-top: 20px;
            padding: 12px 40px;
            background: transparent;
            border: 2px solid #00f3ff;
            color: #00f3ff;
            font-size: 1.1rem;
            font-weight: bold;
            cursor: pointer;
            transition: 0.3s;
            text-decoration: none;
            border-radius: 4px;
            box-shadow: 0 0 10px rgba(0, 243, 255, 0.2);
        }

        .btn:hover {
            background: #00f3ff;
            color: #000;
            box-shadow: 0 0 30px rgba(0, 243, 255, 0.8);
            transform: scale(1.05);
        }
    </style>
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