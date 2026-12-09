<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>特定商取引法に基づく表記 - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/vertical_bg.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/legal.css?v=<?= filemtime(__DIR__ . '/css/legal.css') ?>">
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

    <h1 id="pageTitle" style="text-align: center; margin-top: 100px;">特定商取引法に基づく表記</h1>

    <div class="container">
        <table>
            <tr>
                <th>販売業者</th>
                <td>INDEXCINEMA 株式会社</td>
            </tr>
            <tr>
                <th>運営統括責任者</th>
                <td>小林朋拓</td>
            </tr>
            <tr>
                <th>所在地</th>
                <td>〒100-0001 東京都千代田区千代田1-1 <br>サイバーパンクタワー 2077F</td>
            </tr>
            <tr>
                <th>電話番号</th>
                <td>03-1234-5678</td>
            </tr>
            <tr>
                <th>メールアドレス</th>
                <td>support@indexcinema.example.com</td>
            </tr>
            <tr>
                <th>販売価格</th>
                <td>各商品ページに記載</td>
            </tr>
            <tr>
                <th>代金の支払時期および方法</th>
                <td>クレジットカード決済、電子マネー決済</td>
            </tr>
        </table>
    </div>

    <script src="js/common.js"></script>
    <script src="js/vertical_bg.js"></script>
    <script>
        document.getElementById('pageTitle').style.color = 'var(--neon-purple)';
        document.getElementById('pageTitle').style.textShadow = '0 0 15px var(--neon-purple)';
    </script>
</body>
</html>
