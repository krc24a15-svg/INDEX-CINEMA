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
    <p class="copyright">© 2026 INDEX CINEMA. All Rights Reserved.</p>
</footer>

<?php require __DIR__ . '/scripts.php'; ?>
