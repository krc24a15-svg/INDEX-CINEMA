<?php
/**
 * <!DOCTYPE> 〜 <body> 開始タグまでを出力する
 *
 * ページ側で事前に設定できる変数:
 *   $pageTitle   string|null  タブに表示するタイトル（null なら「INDEX CINEMA」のみ）
 *   $pageCss     string[]     このページで読み込むCSS（css/ からの名前、拡張子なし）
 *   $pageJs      string[]     このページで読み込むJS（js/pages/ からの名前、拡張子なし）
 *   $bodyClass   string       <body> の class
 *   $bodyData    array        <body> の data-* 属性（['list' => 'favorites'] → data-list="favorites"）
 *   $useBaseCss  bool         css/style.css を読み込むか（既定: true）
 *   $useHeader   bool         共通ヘッダー用CSSを読み込むか（既定: true）
 */
require_once __DIR__ . '/../includes/bootstrap.php';

$pageTitle  = $pageTitle  ?? null;
$pageCss    = $pageCss    ?? [];
$pageJs     = $pageJs     ?? [];
$bodyClass  = $bodyClass  ?? '';
$bodyData   = $bodyData   ?? [];
$useBaseCss = $useBaseCss ?? true;
$useHeader  = $useHeader  ?? true;
?>
<!DOCTYPE html>
<html lang="<?= h($lang) ?>">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <!-- JSからデータを変更するAPIを呼ぶときに送るCSRFトークン -->
    <meta name="csrf-token" content="<?= h(csrf_token()) ?>">
    <!-- 今の言語の辞書（lang/〇〇.json のうち JS で使う言葉）。js/core/lang.js が読む -->
    <script type="application/json" id="i18n"><?= json_encode(i18n_for_js($lang), JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
    <title><?= $pageTitle ? h($pageTitle) . ' | ' : '' ?>INDEX CINEMA</title>
    <link rel="stylesheet" href="<?= h(asset('css/scrollbar.css')) ?>">
<?php if ($useBaseCss): ?>
    <link rel="stylesheet" href="<?= h(asset('css/style.css')) ?>">
<?php endif; ?>
<?php foreach ($pageCss as $css): ?>
    <link rel="stylesheet" href="<?= h(asset("css/{$css}.css")) ?>">
<?php endforeach; ?>
<?php if ($useHeader): ?>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="<?= h(asset('css/user_dropdown.css')) ?>">
    <link rel="stylesheet" href="<?= h(asset('css/header.css')) ?>">
    <link rel="stylesheet" href="<?= h(asset('css/footer.css')) ?>">
<?php endif; ?>
    <!-- JS どうしの import を、更新日時付きの URL で読むための対応表（includes/bootstrap.php） -->
    <script type="importmap" nonce="<?= h(csp_nonce()) ?>"><?= js_import_map() ?></script>
</head>
<body<?= $bodyClass ? ' class="' . h($bodyClass) . '"' : '' ?><?php foreach ($bodyData as $name => $value): ?> data-<?= h($name) ?>="<?= h($value) ?>"<?php endforeach; ?>>
