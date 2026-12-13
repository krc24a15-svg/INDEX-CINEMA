<?php
/**
 * 共通ヘッダー・ハンバーガーメニュー
 * partials/head.php の後に require すること（$lang / $currentUser を使う）
 */
$isEn = $lang === 'en';
?>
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
            <button id="searchBtn" class="search-btn"><i class="fa-solid fa-magnifying-glass"></i></button>
            <div id="suggestBox" class="suggest-box"></div>
        </div>

        <button class="category-btn" data-href="genres.php"><?= h(t('search.category')) ?></button>

        <!-- 言語切り替え -->
        <div class="lang-switch">
            <button class="lang-btn<?= $isEn ? '' : ' active' ?>" id="lang-ja">日本語</button>
            <button class="lang-btn<?= $isEn ? ' active' : '' ?>" id="lang-en">English</button>
        </div>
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
        <li><a href="now_playing.php"><?= h(t('menu.nowPlaying')) ?></a></li>
        <li><a href="ranking.php"><?= h(t('menu.ranking')) ?></a></li>
        <li><a href="upcoming.php"><?= h(t('menu.upcoming')) ?></a></li>
        <li><a href="year.php"><?= h(t('menu.year')) ?></a></li>
        <li><a href="foreign.php"><?= h(t('menu.foreign')) ?></a></li>
        <li><a href="theaters.php"><?= h(t('menu.theaters')) ?></a></li>
        <li><a href="favorites.php"><?= h(t('menu.favorites')) ?></a></li>
        <li><a href="watch_later.php"><?= h(t('menu.watchLater')) ?></a></li>
    </ul>
    <div class="sns-links-container">
        <a href="#" class="sns-link"><i class="fa-brands fa-x-twitter"></i></a>
        <a href="#" class="sns-link"><i class="fa-brands fa-instagram"></i></a>
        <a href="#" class="sns-link"><i class="fa-brands fa-facebook"></i></a>
        <a href="#" class="sns-link"><i class="fa-brands fa-line"></i></a>
    </div>
</nav>
<div id="menuOverlay" class="menu-overlay"></div>
