<?php
/**
 * 共通フッター + 共通スクリプト(common.js)
 * ページ固有の <script> はこの後に書く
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

<script src="<?= h(asset('js/common.js')) ?>"></script>
