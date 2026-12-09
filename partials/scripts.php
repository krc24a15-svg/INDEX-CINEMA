<?php
/**
 * 共通スクリプト + ページ固有スクリプト
 *
 * どれも type="module"（ES Modules）。必要なファイルは各スクリプトが import で読み込む。
 *   js/layout/header.js : 全ページ共通（ヘッダーの検索・メニュー・言語切替）
 *   js/pages/〇〇.js     : $pageJs で指定したページ固有の処理
 */
?>
<script type="module" src="<?= h(asset('js/layout/header.js')) ?>"></script>
<?php foreach ($pageJs ?? [] as $js): ?>
<script type="module" src="<?= h(asset("js/pages/{$js}.js")) ?>"></script>
<?php endforeach; ?>
