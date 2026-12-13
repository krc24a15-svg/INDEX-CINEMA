<?php
/**
 * ヘッダー・フッターなど共通部分の翻訳テキスト
 * 使い方: t('menu.home')
 */

const TEXTS = [
    'ja' => [
        'search.placeholder' => '映画タイトルを検索…',
        'search.category'    => 'カテゴリから検索',
        'search.toolsToggle' => '検索・カテゴリ・言語切り替えを開く',
        'login'              => 'ログイン',
        'menu.home'          => 'ホーム',
        'menu.nowPlaying'    => '上映中映画',
        'menu.ranking'       => '映画ランキング',
        'menu.upcoming'      => '公開予定映画',
        'menu.year'          => '公開年別映画',
        'menu.foreign'       => '海外映画',
        'menu.theaters'      => '映画館一覧',
        'menu.favorites'     => 'お気に入り',
        'menu.watchLater'    => '後で見る',
        'menu.share'         => 'このサイトをシェア',
        'user.profile'       => 'アカウント情報',
        'user.edit'          => 'アカウント編集',
        'user.delete'        => 'アカウント削除',
        'user.logout'        => 'ログアウト',
        'footer.terms'       => '利用規約',
        'footer.privacy'     => 'プライバシーポリシー',
        'footer.legal'       => '特定商取引法に基づく表記',
        'footer.contact'     => 'お問い合わせ',
        'footer.tmdb'        => '映画の情報と画像は TMDB から提供されています。',
        'title.nowPlaying'   => '上映中の映画',
        'title.upcoming'     => '公開予定の映画',
        'title.year'         => '公開年別映画',
        'title.foreign'      => '世界の映画を探す',
        'title.theaters'     => '映画館を探す',
        'loading'            => '読み込み中...',
    ],
    'en' => [
        'search.placeholder' => 'Search movies...',
        'search.category'    => 'Categories',
        'search.toolsToggle' => 'Open search, categories and language',
        'login'              => 'Login',
        'menu.home'          => 'Home',
        'menu.nowPlaying'    => 'Now Playing',
        'menu.ranking'       => 'Ranking',
        'menu.upcoming'      => 'Upcoming',
        'menu.year'          => 'By Year',
        'menu.foreign'       => 'International',
        'menu.theaters'      => 'Theaters',
        'menu.favorites'     => 'Favorites',
        'menu.watchLater'    => 'Watch Later',
        'menu.share'         => 'Share this site',
        'user.profile'       => 'Profile',
        'user.edit'          => 'Edit Profile',
        'user.delete'        => 'Delete Account',
        'user.logout'        => 'Logout',
        'footer.terms'       => 'Terms of Service',
        'footer.privacy'     => 'Privacy Policy',
        'footer.legal'       => 'Legal Notice',
        'footer.contact'     => 'Contact Us',
        'footer.tmdb'        => 'Movie data and images are provided by TMDB.',
        'title.nowPlaying'   => 'Now Playing',
        'title.upcoming'     => 'Upcoming Movies',
        'title.year'         => 'Movies by Year',
        'title.foreign'      => 'Explore World Cinema',
        'title.theaters'     => 'Find Theaters',
        'loading'            => 'Loading...',
    ],
];

/** 現在の言語のテキストを返す（エスケープはしないので h() と組み合わせる） */
function t(string $key): string
{
    global $lang;
    return TEXTS[$lang][$key] ?? TEXTS['ja'][$key] ?? $key;
}
