<?php
/**
 * 共通フッター + スクリプト（partials/scripts.php）
 * このあとに </body></html> を書く
 */
?>
<footer class="footer">
    <div class="footer-links">
        <a href="terms.php"><?= h(t('footer.terms')) ?></a>
        <a href="privacy.php"><?= h(t('footer.privacy')) ?></a>
        <a href="legal.php"><?= h(t('footer.legal')) ?></a>
        <a href="contact.php"><?= h(t('footer.contact')) ?></a>
    </div>
    <!-- TMDB の利用規約で求められているクレジット表記（英語の決まった文と、TMDB へのリンク） -->
    <p class="tmdb-credit">
        <a href="https://www.themoviedb.org/" target="_blank" rel="noopener">TMDB</a>
        — This product uses the TMDB API but is not endorsed or certified by TMDB.
        <span class="tmdb-credit-note"><?= h(t('footer.tmdb')) ?></span>
    </p>
    <p class="copyright">© 2026 INDEX CINEMA. All Rights Reserved.</p>
</footer>

<?php require __DIR__ . '/scripts.php'; ?>
