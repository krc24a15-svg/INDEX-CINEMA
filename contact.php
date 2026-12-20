<?php
require_once __DIR__ . '/includes/bootstrap.php'; // 下の t()（言語ごとの文言）を使うため先に読み込む
$pageTitle = t('footer.contact');
$pageCss   = ['vertical_bg', 'contact'];
$pageJs    = ['simple-pages'];
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>
    <div id="vertical-movie-bg">
        <div class="vertical-bg-overlay"></div>
        <div id="vertical-bg-grid"></div>
    </div>

    <?php require __DIR__ . '/partials/back-link.php'; ?>

    <h1 id="pageTitle" data-tag="CONTACT" style="text-align: center; margin-top: 10px;"><?= h(t('footer.contact')) ?></h1>

    <div class="container">
        <!-- デモ用：送信はせず受付メッセージだけ出す（js/pages/simple-pages.js） -->
        <form id="contactForm">
            <div class="form-group">
                <label for="name"><?= h(t('contact.name')) ?></label>
                <input type="text" id="name" name="name" required placeholder="<?= h(t('contact.namePlaceholder')) ?>">
            </div>
            <div class="form-group">
                <label for="email"><?= h(t('contact.email')) ?></label>
                <input type="email" id="email" name="email" required placeholder="example@indexcinema.com">
            </div>
            <div class="form-group">
                <label for="subject"><?= h(t('contact.subject')) ?></label>
                <input type="text" id="subject" name="subject" required placeholder="<?= h(t('contact.subjectPlaceholder')) ?>">
            </div>
            <div class="form-group">
                <label for="message"><?= h(t('contact.message')) ?></label>
                <textarea id="message" name="message" required placeholder="<?= h(t('contact.messagePlaceholder')) ?>"></textarea>
            </div>
            <button type="submit" class="submit-btn">SEND MESSAGE</button>
        </form>
    </div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>
