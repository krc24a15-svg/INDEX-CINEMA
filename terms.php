<?php
require_once __DIR__ . '/includes/bootstrap.php'; // 下の t()（言語ごとの文言）を使うため先に読み込む
$pageTitle = t('footer.terms');
$pageCss   = ['vertical_bg', 'document'];
$bodyClass = 'doc-terms';
$pageJs    = ['simple-pages'];
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>
    <div id="vertical-movie-bg">
        <div class="vertical-bg-overlay"></div>
        <div id="vertical-bg-grid"></div>
    </div>

    <?php require __DIR__ . '/partials/back-link.php'; ?>

    <h1 id="pageTitle" data-tag="TERMS" style="text-align: center; margin-top: 10px;"><?= h(t('footer.terms')) ?></h1>

    <div class="container">
        <?php /* 日本語以外は英語版を出す */ if ($lang !== 'ja'): ?>
        <!-- 英語版（内容は下の日本語版と同じ。日本語版を正とする） -->
        <h2>Article 1 (Scope)</h2>
        <p>These Terms apply to all matters between users and INDEX CINEMA (the "Site") concerning the use of the Site.</p>

        <h2>Article 2 (Prohibited Conduct)</h2>
        <p>When using the service, users must not:</p>
        <ul>
            <li>Violate laws, regulations or public order and morals</li>
            <li>Engage in conduct related to criminal activity</li>
            <li>Destroy or interfere with the functions of the Site's servers or network</li>
            <li>Engage in conduct that may interfere with the operation of the Site</li>
            <li>Collect or store personal information about other users</li>
        </ul>

        <h2>Article 3 (Suspension of Service)</h2>
        <p>The Site may suspend or stop all or part of the service without prior notice to users, for reasons such as maintenance.</p>

        <h2>Article 4 (Disclaimer)</h2>
        <p>The Site is not responsible for any damage users suffer in connection with the service. The Site makes every effort to keep movie information accurate, but does not guarantee that it is complete.</p>

        <h2>Article 5 (Governing Law and Jurisdiction)</h2>
        <p>These Terms are governed by the laws of Japan. Any dispute concerning the service is subject to the exclusive jurisdiction of the court that has jurisdiction over the Site's principal place of business.</p>

        <p style="margin-top: 40px; text-align: right; color: #64748b;">Established January 16, 2026</p>
        <?php else: ?>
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
        <?php endif; ?>
    </div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>
