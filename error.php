<?php
/**
 * サイトの見た目に合わせたエラーページ（404 / 403 / 500）
 * Apache の ErrorDocument（.htaccess）から呼ばれる。
 * 元のステータスを引き継ぐ（直接開いたときは「ページが見つかりません」にする）。
 */
require_once __DIR__ . '/includes/bootstrap.php';

$status = (int) ($_SERVER['REDIRECT_STATUS'] ?? 404);
$names  = [403 => 'forbidden', 404 => 'notFound', 500 => 'server'];
if (!isset($names[$status])) {
    $status = 404;
}
$name = $names[$status];
http_response_code($status);

$pageTitle = t("error.$name.title");
$pageCss   = ['error'];
$bodyClass = 'page-error cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>

    <div class="error-page">
        <p class="error-code" aria-hidden="true"><?= h((string) $status) ?></p>
        <h1 class="error-title"><?= h(t("error.$name.title")) ?></h1>
        <p class="error-desc"><?= h(t("error.$name.desc")) ?></p>
        <a href="index.php" class="btn"><?= h(t('error.home')) ?></a>
    </div>

<?php require __DIR__ . '/partials/footer.php'; ?>
</body>

</html>
