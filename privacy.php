<?php
require_once __DIR__ . '/includes/bootstrap.php'; // 下の t()（言語ごとの文言）を使うため先に読み込む
$pageTitle = t('footer.privacy');
$pageCss   = ['vertical_bg', 'document'];
$bodyClass = 'doc-privacy';
$pageJs    = ['simple-pages'];
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>
    <div id="vertical-movie-bg">
        <div class="vertical-bg-overlay"></div>
        <div id="vertical-bg-grid"></div>
    </div>

    <?php require __DIR__ . '/partials/back-link.php'; ?>

    <h1 id="pageTitle" data-tag="PRIVACY" style="text-align: center; margin-top: 10px; --neon-curr: var(--neon-pink);"><?= h(t('footer.privacy')) ?></h1>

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

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>
