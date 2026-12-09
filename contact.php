<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>お問い合わせ - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/vertical_bg.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/contact.css?v=<?= filemtime(__DIR__ . '/css/contact.css') ?>">
    <!-- 共通: アイコン / ユーザーメニュー / ヘッダー -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="css/user_dropdown.css?v=<?= filemtime(__DIR__ . '/css/user_dropdown.css') ?>">
    <link rel="stylesheet" href="css/header.css?v=<?= filemtime(__DIR__ . '/css/header.css') ?>">
</head>
<body>
    <div id="vertical-movie-bg">
        <div class="vertical-bg-overlay"></div>
        <div id="vertical-bg-grid"></div>
    </div>

    <h1 id="pageTitle" style="text-align: center; margin-top: 100px;">お問い合わせ</h1>

    <div class="container">
        <form onsubmit="event.preventDefault(); alert('お問い合わせを受け付けました。\n（※実際には送信されません）'); window.location.href='index.php';">
            <div class="form-group">
                <label for="name">お名前 / NAME</label>
                <input type="text" id="name" name="name" required placeholder="山田 太郎">
            </div>
            <div class="form-group">
                <label for="email">メールアドレス / EMAIL</label>
                <input type="email" id="email" name="email" required placeholder="example@indexcinema.com">
            </div>
            <div class="form-group">
                <label for="subject">件名 / SUBJECT</label>
                <input type="text" id="subject" name="subject" required placeholder="お問い合わせ内容の概要">
            </div>
            <div class="form-group">
                <label for="message">本文 / MESSAGE</label>
                <textarea id="message" name="message" required placeholder="お問い合わせ内容をご記入ください"></textarea>
            </div>
            <button type="submit" class="submit-btn">SEND MESSAGE</button>
        </form>
    </div>

    <script src="js/common.js"></script>
    <script src="js/vertical_bg.js"></script>
    <script>
        document.getElementById('pageTitle').style.color = 'var(--neon-green)';
        document.getElementById('pageTitle').style.textShadow = '0 0 15px var(--neon-green)';
    </script>
</body>
</html>
