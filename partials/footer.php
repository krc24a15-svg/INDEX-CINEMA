<?php
/**
 * 共通フッター + スクリプト（partials/scripts.php）
 * このあとに </body></html> を書く
 *
 * 並び（パソコンは3列、スマホはロゴの下に2列）
 *   ロゴとひとこと紹介 ／ 探す（主なページ） ／ サイトについて（規約類）
 *   いちばん下：TMDB のクレジット・コピーライト・ページの上へ
 * ※ ログアウト確認の画面など、アイコンのフォント（Font Awesome）を読み込まないページでも使うので、
 *    アイコンは使わず文字（↑）にしている
 */
?>
<footer class="footer">
    <div class="footer-inner">
        <div class="footer-brand">
            <a class="footer-logo" href="index.php">INDEXCINEMA</a>
            <p class="footer-tagline"><?= h(t('footer.tagline')) ?></p>
        </div>

        <nav class="footer-col" aria-labelledby="footerExplore">
            <h2 class="footer-heading" id="footerExplore"><?= h(t('footer.explore')) ?></h2>
            <ul class="footer-links">
                <li><a href="now_playing.php"><?= h(t('menu.nowPlaying')) ?></a></li>
                <li><a href="ranking.php"><?= h(t('menu.ranking')) ?></a></li>
                <li><a href="upcoming.php"><?= h(t('menu.upcoming')) ?></a></li>
                <li><a href="genres.php"><?= h(t('search.category')) ?></a></li>
                <li><a href="search.php?type=person"><?= h(t('search.person')) ?></a></li>
            </ul>
        </nav>

        <nav class="footer-col" aria-labelledby="footerAbout">
            <h2 class="footer-heading" id="footerAbout"><?= h(t('footer.about')) ?></h2>
            <ul class="footer-links">
                <li><a href="terms.php"><?= h(t('footer.terms')) ?></a></li>
                <li><a href="privacy.php"><?= h(t('footer.privacy')) ?></a></li>
                <li><a href="legal.php"><?= h(t('footer.legal')) ?></a></li>
                <li><a href="contact.php"><?= h(t('footer.contact')) ?></a></li>
            </ul>
        </nav>
    </div>

    <div class="footer-bottom">
        <!-- TMDB の利用規約で求められているクレジット表記（英語の決まった文と、TMDB へのリンク） -->
        <p class="tmdb-credit">
            <a href="https://www.themoviedb.org/" target="_blank" rel="noopener">TMDB</a>
            — This product uses the TMDB API but is not endorsed or certified by TMDB.
            <span class="tmdb-credit-note"><?= h(t('footer.tmdb')) ?></span>
        </p>
        <!-- 年は今年を自動で入れる（年が変わっても書き換えなくてよいように） -->
        <p class="copyright">© <?= date('Y') ?> INDEX CINEMA. All Rights Reserved.</p>
        <button type="button" class="to-top" id="toTop"><span aria-hidden="true">↑</span> <?= h(t('footer.toTop')) ?></button>
    </div>
</footer>

<?php require __DIR__ . '/scripts.php'; ?>
