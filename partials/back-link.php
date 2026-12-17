<?php
/**
 * 「← 戻る」リンク（フッターのページ・ログイン画面など、メニューから外れた場所にあるページ用）
 *
 * 行き先は「最後に見ていたふつうのページ」。js/layout/header.js の initBackLinks が
 * data-back-link の付いたリンクの行き先を書き換える。
 *   ・ブラウザの「戻る」（1つ前）にしないのは、利用規約 → プライバシーポリシーと続けて開いたときに、
 *     元の映画のページまで一度で戻れるようにするため
 *   ・記録がないとき（URL を直接開いた・JS が動かない）は、書いてある行き先（$backHref、なければホーム）へ
 *
 * 使い方: $backHref = 'detail.php?id=1'; require __DIR__ . '/partials/back-link.php';
 */
$backHref = $backHref ?? 'index.php';
?>
<nav class="page-back" aria-label="<?= h(t('account.back')) ?>">
    <a href="<?= h($backHref) ?>" class="back-link" data-back-link><span aria-hidden="true">←</span> <?= h(t('account.back')) ?></a>
</nav>
