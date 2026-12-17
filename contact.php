<?php
$pageTitle = 'お問い合わせ';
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

    <h1 id="pageTitle" data-tag="CONTACT" style="text-align: center; margin-top: 10px;">お問い合わせ</h1>

    <div class="container">
        <!-- デモ用：送信はせず受付メッセージだけ出す（js/pages/simple-pages.js） -->
        <form id="contactForm">
            <div class="form-group">
                <label for="name">お名前 / NAME</label>
                <input type="text" id="name" name="name" required placeholder="山田 太郎">
            </div>
            <div class="form-group">
                <label for="email">メールアドレス / EMAIL</label>
                <input type="email" id="email" name="email" required placeholder="example@indexcinema.com">
            </div>
            <div class="form-group">
                <label for="subject">件名 / SUBJECT</label>
                <input type="text" id="subject" name="subject" required placeholder="お問い合わせ内容の概要">
            </div>
            <div class="form-group">
                <label for="message">本文 / MESSAGE</label>
                <textarea id="message" name="message" required placeholder="お問い合わせ内容をご記入ください"></textarea>
            </div>
            <button type="submit" class="submit-btn">SEND MESSAGE</button>
        </form>
    </div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>
