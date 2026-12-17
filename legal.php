<?php
$pageTitle = '特定商取引法に基づく表記';
$pageCss   = ['vertical_bg', 'document'];
$bodyClass = 'doc-legal';
$pageJs    = ['simple-pages'];
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>
    <div id="vertical-movie-bg">
        <div class="vertical-bg-overlay"></div>
        <div id="vertical-bg-grid"></div>
    </div>

    <?php require __DIR__ . '/partials/back-link.php'; ?>

    <h1 id="pageTitle" data-tag="LEGAL NOTICE" style="text-align: center; margin-top: 10px;">特定商取引法に基づく表記</h1>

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

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>
