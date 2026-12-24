<?php
/**
 * 設定ファイルのひな形
 *
 * 使い方:
 *   1. このファイルをコピーして config.local.php という名前で保存する
 *   2. 各値を自分の環境に合わせて書き換える
 *
 * config.local.php は秘密情報を含むため git には含めない（.gitignore 済み）。
 * 本番サーバーでは公開フォルダの外に置き、CONFIG_PATH で場所を指定するのが望ましい。
 */
return [
    // 開発中だけ true にする。true だとエラーの中身が画面に出る。
    // 本番サーバーでは必ず false（または消す）にして、エラーをログにだけ残す。
    'debug' => false,

    // データベース
    'db' => [
        'host'     => 'localhost',
        'name'     => 'sinkyu',
        'user'     => 'root',
        'password' => '',
    ],

    // TMDB API キー（https://www.themoviedb.org/settings/api で取得）
    'tmdb_api_key' => 'ここにTMDBのAPIキー',

    // NewsAPI キー（https://newsapi.org で取得）
    'news_api_key' => 'ここにNewsAPIのキー',

    // TMDB中継(api/tmdb.php)の回数制限: 1つのIPアドレスから1分間に受け付ける回数
    'tmdb_rate_limit_per_minute' => 300,
];
