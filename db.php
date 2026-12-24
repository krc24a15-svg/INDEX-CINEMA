<?php
/**
 * DB接続とセッション開始
 * 接続情報は config.local.php の 'db' に書く
 */
require_once __DIR__ . '/includes/config.php';

// エラーの扱い:
//  本番（config.local.php の 'debug' を false またはキー無し）では、
//  エラーの中身を画面に出さず、サーバーのログにだけ残す。
//  （エラー文にファイル名や処理の中身が出ると、攻撃の手がかりになるため）
//  開発中は config.local.php に 'debug' => true と書くと、画面にエラーが出る。
error_reporting(E_ALL);
ini_set('log_errors', '1');
ini_set('display_errors', config('debug') ? '1' : '0');

$db = config('db');
$dsn = "mysql:host={$db['host']};dbname={$db['name']};charset=utf8mb4";

try {
    $pdo = new PDO($dsn, $db['user'], $db['password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    ]);
} catch (PDOException $e) {
    // 接続情報などの詳細は画面に出さず、ログにだけ残す
    error_log('DB connection failed: ' . $e->getMessage());
    http_response_code(500);
    exit('データベースに接続できませんでした。');
}

if (session_status() === PHP_SESSION_NONE) {
    // セッションCookieの安全設定
    //  httponly: JSから読めないようにする（XSSでセッションを盗まれにくくする）
    //  samesite: 他サイトからの送信にCookieを付けない（CSRF対策の補強）
    //  secure  : HTTPSのときはHTTPSでしか送らない
    session_set_cookie_params([
        'httponly' => true,
        'samesite' => 'Lax',
        'secure'   => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    ]);
    // 知らないセッションIDを受け付けない（セッション固定攻撃対策）
    ini_set('session.use_strict_mode', '1');
    session_start();
}
