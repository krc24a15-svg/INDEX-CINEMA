<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>プライバシーポリシー - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/vertical_bg.css?v=<?= time() ?>">
    <style>
        .container {
            max-width: 800px;
            margin: 120px auto 60px;
            padding: 40px;
            background: rgba(10, 16, 30, 0.8);
            border: 1px solid var(--neon-pink);
            box-shadow: 0 0 20px rgba(255, 0, 255, 0.1);
            color: #e2e8f0;
            line-height: 1.8;
            position: relative;
        }
        .container::before {
            content: "";
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 2px;
            background: linear-gradient(90deg, transparent, var(--neon-pink), transparent);
        }
        h2 {
            font-family: var(--font-display);
            color: var(--neon-pink);
            border-bottom: 1px solid rgba(255, 0, 255, 0.3);
            padding-bottom: 10px;
            margin-top: 30px;
            margin-bottom: 20px;
            text-shadow: 0 0 5px var(--neon-pink);
        }
        h2:first-of-type {
            margin-top: 0;
        }
        p {
            margin-bottom: 20px;
        }
    </style>
</head>
<body>
    <div id="vertical-movie-bg">
        <div class="vertical-bg-overlay"></div>
        <div id="vertical-bg-grid"></div>
    </div>

    <h1 id="pageTitle" style="text-align: center; margin-top: 100px; --neon-curr: var(--neon-pink);">プライバシーポリシー</h1>

    <div class="container">
        <h2>1. 個人情報の収集について</h2>
        <p>当サイトは、ユーザーが利用登録をする際に氏名、メールアドレスなどの個人情報をお尋ねすることがあります。また、ユーザーと提携先などとの間でなされたユーザーの個人情報を含む取引記録や決済に関する情報を、当サイトの提携先などから収集することがあります。</p>

        <h2>2. 個人情報の利用目的</h2>
        <p>当サイトが個人情報を収集・利用する目的は、以下のとおりです。</p>
        <ul>
            <li>当サイトサービスの提供・運営のため</li>
            <li>ユーザーからのお問い合わせに回答するため（本人確認を行うことを含む）</li>
            <li>メンテナンス、重要なお知らせなど必要に応じたご連絡のため</li>
            <li>利用規約に違反したユーザーや、不正・不当な目的でサービスを利用しようとするユーザーの特定をし、ご利用をお断りするため</li>
        </ul>

        <h2>3. 個人情報の第三者提供</h2>
        <p>当サイトは、次に掲げる場合を除いて、あらかじめユーザーの同意を得ることなく、第三者に個人情報を提供することはありません。ただし、個人情報保護法その他の法令で認められる場合を除きます。</p>

        <h2>4. Cookie（クッキー）について</h2>
        <p>当サイトでは、Google Analytics等のアクセス解析ツールや広告配信サービスを利用しており、トラフィックデータの収集のためにCookieを使用しています。このトラフィックデータは匿名で収集されており、個人を特定するものではありません。</p>

        <h2>5. お問い合わせ窓口</h2>
        <p>本ポリシーに関するお問い合わせは、お問い合わせページよりお願いいたします。</p>

        <p style="margin-top: 40px; text-align: right; color: #64748b;">2026年1月16日 制定</p>
    </div>

    <script src="js/common.js"></script>
    <script src="js/vertical_bg.js"></script>
    <script>
        // タイトル色をピンクにするハック
        document.getElementById('pageTitle').style.color = 'var(--neon-pink)';
        document.getElementById('pageTitle').style.textShadow = '0 0 15px var(--neon-pink)';
    </script>
</body>
</html>
