<?php
/**
 * 設定値の読み込み
 * 使い方: config('tmdb_api_key') / config('db')['host']
 *
 * 読み込む場所:
 *   - 環境変数 CONFIG_PATH があればそのファイル（本番で公開フォルダ外に置く場合）
 *   - なければプロジェクト直下の config.local.php
 */
function config(string $key)
{
    static $config = null;
    if ($config === null) {
        $path = getenv('CONFIG_PATH') ?: __DIR__ . '/../config.local.php';
        if (!is_file($path)) {
            http_response_code(500);
            exit('config.local.php がありません。config.example.php をコピーして作成してください。');
        }
        $config = require $path;
    }
    return $config[$key] ?? null;
}
