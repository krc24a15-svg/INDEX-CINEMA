<?php
/**
 * DB接続とセッション開始
 * 接続情報は config.local.php の 'db' に書く
 */
require_once __DIR__ . '/includes/config.php';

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
    session_start();
}
