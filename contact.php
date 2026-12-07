<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>お問い合わせ - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/vertical_bg.css?v=<?= time() ?>">
    <style>
        .container {
            max-width: 600px;
            margin: 120px auto 60px;
            padding: 40px;
            background: rgba(10, 16, 30, 0.8);
            border: 1px solid var(--neon-green);
            box-shadow: 0 0 20px rgba(57, 255, 20, 0.1);
            position: relative;
        }
        .form-group {
            margin-bottom: 25px;
        }
        label {
            display: block;
            margin-bottom: 10px;
            color: var(--neon-green);
            font-weight: bold;
            font-family: var(--font-display);
        }
        input, textarea {
            width: 100%;
            padding: 12px;
            background: #0f172a;
            border: 1px solid #334155;
            color: #fff;
            border-radius: 4px;
            font-size: 1rem;
            outline: none;
            transition: 0.3s;
        }
        input:focus, textarea:focus {
            border-color: var(--neon-green);
            box-shadow: 0 0 10px rgba(57, 255, 20, 0.2);
        }
        textarea {
            height: 150px;
            resize: vertical;
        }
        .submit-btn {
            width: 100%;
            padding: 15px;
            background: var(--neon-green);
            color: #000;
            border: none;
            font-family: var(--font-display);
            font-weight: 900;
            font-size: 1.2rem;
            cursor: pointer;
            transition: 0.3s;
            text-transform: uppercase;
            letter-spacing: 2px;
            clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px);
        }
        .submit-btn:hover {
            box-shadow: 0 0 20px var(--neon-green);
            transform: translateY(-2px);
        }
    </style>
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
