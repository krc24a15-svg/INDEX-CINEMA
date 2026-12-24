<?php
/**
 * 共通ヘッダー・ハンバーガーメニュー
 * partials/head.php の後に require すること（$lang / $currentUser を使う）
 */
?>
<!-- キーボードやスクリーンリーダーの人が、メニューを飛ばして本文へ行けるリンク（ふだんは見えず、Tabで選ぶと出る） -->
<a class="skip-link" href="#main-content"><?= h(t('nav.skipToContent')) ?></a>
<header class="header">
    <div class="header-left">
        <button id="menuButton" class="menu-button">☰</button>
    </div>
    <!-- ロゴはトップへのリンク（h1 は各ページの見出しに使うので、ここでは使わない） -->
    <a class="logo" href="index.php">INDEXCINEMA</a>

    <!-- 検索・カテゴリ・言語。スマホでは隠しておき、🔍 ボタンで開く（css/header.css） -->
    <div class="header-center" id="headerTools">
        <!-- 検索 -->
        <div class="search-container">
            <input type="text" id="searchInput" placeholder="<?= h(t('search.placeholder')) ?>" class="search-input" autocomplete="off">
            <button type="button" id="searchBtn" class="search-btn" aria-label="<?= h(t('search.submit')) ?>"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i></button>
            <div id="suggestBox" class="suggest-box"></div>
        </div>

        <!-- ジャンルから探す（以前は「カテゴリから検索」という名前のボタンで、何ができるか分かりにくかった） -->
        <a class="category-btn" href="genres.php"><i class="fa-solid fa-masks-theater" aria-hidden="true"></i> <?= h(t('search.category')) ?></a>

        <!-- 言語の選択。lang/ にある辞書ファイルの言語が並ぶ（言語の名前は、その言語の書き方で）。
             選ぶと js/layout/header.js が保存して読み込み直す -->
        <label class="lang-select">
            <i class="fa-solid fa-globe" aria-hidden="true"></i>
            <span class="visually-hidden"><?= h(t('lang.label')) ?></span>
            <select id="langSelect">
<?php foreach (available_langs() as $code => $meta): ?>
                <option value="<?= h($code) ?>" lang="<?= h($code) ?>"<?= $code === $lang ? ' selected' : '' ?>><?= h($meta['name'] ?? $code) ?></option>
<?php endforeach; ?>
            </select>
        </label>
    </div>

    <div class="header-right">
        <button type="button" id="headerToolsToggle" class="header-tools-toggle" aria-controls="headerTools" aria-expanded="false" aria-label="<?= h(t('search.toolsToggle')) ?>"><i class="fa-solid fa-magnifying-glass"></i></button>
<?php if ($currentUser): ?>
<?php
    $displayName = $currentUser['nickname'] ?: $currentUser['username'];
    $avatar = avatar_url($currentUser['avatar_path'], $currentUser['user_id']);
?>
        <div class="user-menu-container" id="userMenuContainer">
            <button class="user-menu-btn" aria-label="<?= h($displayName) ?>">
                <img src="<?= h($avatar) ?>" class="header-avatar" alt="" data-fallback="<?= h(default_avatar($currentUser['user_id'])) ?>">
                <span class="header-username"><?= h($displayName) ?></span>
            </button>
            <div class="user-dropdown" id="userDropdown">
                <a href="profile.php">👤 <?= h(t('user.profile')) ?></a>
                <a href="profile_edit.php">🔧 <?= h(t('user.edit')) ?></a>
                <a href="account_delete.php">🗑 <?= h(t('user.delete')) ?></a>
                <hr>
                <a href="logout_confirm.php">🚪 <?= h(t('user.logout')) ?></a>
            </div>
        </div>
<?php else: ?>
        <a href="login_register.php" class="login-btn" aria-label="<?= h(t('login')) ?>"><span class="user-icon">👤</span><span class="login-text"><?= h(t('login')) ?></span></a>
<?php endif; ?>
    </div>
</header>

<nav id="hamburgerMenu" class="hamburger-menu">
    <ul>
        <li><a href="index.php"><?= h(t('menu.home')) ?></a></li>
        <li><a href="genres.php"><?= h(t('search.category')) ?></a></li>
        <li><a href="search.php?type=person"><?= h(t('search.person')) ?></a></li>
        <li><a href="now_playing.php"><?= h(t('menu.nowPlaying')) ?></a></li>
        <li><a href="ranking.php"><?= h(t('menu.ranking')) ?></a></li>
        <li><a href="upcoming.php"><?= h(t('menu.upcoming')) ?></a></li>
        <li><a href="year.php"><?= h(t('menu.year')) ?></a></li>
        <li><a href="foreign.php"><?= h(t('menu.foreign')) ?></a></li>
        <li><a href="theaters.php"><?= h(t('menu.theaters')) ?></a></li>
        <li><a href="news.php"><?= h(t('menu.news')) ?></a></li>
        <li><a href="favorites.php"><?= h(t('menu.favorites')) ?></a></li>
        <li><a href="watch_later.php"><?= h(t('menu.watchLater')) ?></a></li>
    </ul>
    <!-- 押すとシェア画面が開く（js/layout/header.js → js/components/share-dialog.js） -->
    <div class="menu-share">
        <button type="button" id="shareSiteBtn" class="menu-share-btn">
            <i class="fa-solid fa-arrow-up-from-bracket" aria-hidden="true"></i> <?= h(t('menu.share')) ?>
        </button>
    </div>
</nav>
<div id="menuOverlay" class="menu-overlay"></div>

<?php
// スマホの画面下のナビ（css/header.css で 768px 以下のときだけ表示）
// よく使う「探す」「ジャンル」を、ハンバーガーメニューや 🔍 を開かなくても1回で押せるようにする
$navPage = basename($_SERVER['SCRIPT_NAME']);
$navCurrent = fn(array $pages) => in_array($navPage, $pages, true) ? ' aria-current="page"' : '';
?>
<nav class="bottom-nav" id="bottomNav" aria-label="<?= h(t('nav.label')) ?>">
    <a href="index.php"<?= $navCurrent(['index.php']) ?>><i class="fa-solid fa-house" aria-hidden="true"></i><span><?= h(t('nav.home')) ?></span></a>
    <button type="button" id="bottomNavSearch"<?= $navCurrent(['search.php', 'person.php']) ?>><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><span><?= h(t('nav.search')) ?></span></button>
    <a href="genres.php"<?= $navCurrent(['genres.php', 'genre-movies.php']) ?>><i class="fa-solid fa-masks-theater" aria-hidden="true"></i><span><?= h(t('nav.genres')) ?></span></a>
    <a href="favorites.php"<?= $navCurrent(['favorites.php', 'watch_later.php']) ?>><i class="fa-solid fa-heart" aria-hidden="true"></i><span><?= h(t('nav.myList')) ?></span></a>
    <button type="button" id="bottomNavMenu"><i class="fa-solid fa-bars" aria-hidden="true"></i><span><?= h(t('nav.menu')) ?></span></button>
</nav>
<!-- スキップリンクの飛び先。ここから下が各ページの本文 -->
<span id="main-content" tabindex="-1"></span>
