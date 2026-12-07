<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>利用規約 - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/vertical_bg.css?v=<?= time() ?>">
    <style>
        .container {
            max-width: 800px;
            margin: 120px auto 60px;
            padding: 40px;
            background: rgba(10, 16, 30, 0.8);
            border: 1px solid var(--neon-blue);
            box-shadow: 0 0 20px rgba(0, 243, 255, 0.1);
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
            background: linear-gradient(90deg, transparent, var(--neon-blue), transparent);
        }
        h2 {
            font-family: var(--font-display);
            color: var(--neon-blue);
            border-bottom: 1px solid rgba(0, 243, 255, 0.3);
            padding-bottom: 10px;
            margin-top: 30px;
            margin-bottom: 20px;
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

    <h1 id="pageTitle" style="text-align: center; margin-top: 100px;">利用規約</h1>

    <div class="container">
        <h2>第1条（適用）</h2>
        <p>本規約は、ユーザーとINDEXCINEMA（以下、「当サイト」といいます。）との間の、当サイトの利用に関わる一切の関係に適用されるものとします。</p>

        <h2>第2条（禁止事項）</h2>
        <p>ユーザーは、本サービスの利用にあたり、以下の行為をしてはなりません。</p>
        <ul>
            <li>法令または公序良俗に違反する行為</li>
            <li>犯罪行為に関連する行為</li>
            <li>当サイトのサーバーまたはネットワークの機能を破壊したり、妨害したりする行為</li>
            <li>当サイトのサービスの運営を妨害するおそれのある行為</li>
            <li>他のユーザーに関する個人情報等を収集または蓄積する行為</li>
        </ul>

        <h2>第3条（本サービスの提供の停止等）</h2>
        <p>当サイトは、メンテナンス等の理由により、ユーザーに事前に通知することなく本サービスの全部または一部の提供を停止または中断することができるものとします。</p>

        <h2>第4条（免責事項）</h2>
        <p>当サイトは、本サービスに関してユーザーに生じたあらゆる損害について、一切の責任を負いません。当サイトは、映画情報の正確性について最大限努力しますが、その完全性を保証するものではありません。</p>

        <h2>第5条（準拠法・裁判管轄）</h2>
        <p>本規約の解釈にあたっては、日本法を準拠法とします。本サービスに関して紛争が生じた場合には、当サイトの本店所在地を管轄する裁判所を専属的合意管轄とします。</p>

        <p style="margin-top: 40px; text-align: right; color: #64748b;">2026年1月16日 制定</p>
    </div>

    <script src="js/common.js"></script>
    <script src="js/vertical_bg.js"></script>
</body>
</html>
