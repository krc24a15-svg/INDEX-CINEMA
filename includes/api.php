<?php
/**
 * api/ 配下のJSON API用の共通処理
 *
 * 使い方:
 *   require_once __DIR__ . '/../includes/api.php';
 *   require_post();              // 状態を変えるAPIは POST + CSRFトークン必須
 *   $userId = require_login();   // ログイン必須
 *   $input  = json_input();
 *   json_response(['success' => true]);
 */
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/security.php';
require_once __DIR__ . '/avatar.php';

header('Content-Type: application/json; charset=utf-8');
send_security_headers();

/** JSONを返して終了 */
function json_response(array $data, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

/** エラーを返して終了（内部の詳細はログにだけ残し、利用者には見せない） */
function json_error(string $message, int $status = 400, ?Throwable $e = null): never
{
    if ($e !== null) {
        error_log('[' . basename($_SERVER['SCRIPT_NAME']) . '] ' . $e->getMessage());
    }
    json_response(['success' => false, 'message' => $message], $status);
}

/** ログイン中ならユーザーIDを返す。未ログインならエラーで終了 */
function require_login(): int
{
    if (!isset($_SESSION['user']['user_id'])) {
        // detail.js がこの文言でログイン画面へ誘導するので変えないこと
        json_error('ログインが必要です', 401);
    }
    return (int) $_SESSION['user']['user_id'];
}

/** ログイン中ならユーザーID、未ログインなら null */
function current_user_id(): ?int
{
    return isset($_SESSION['user']['user_id']) ? (int) $_SESSION['user']['user_id'] : null;
}

/**
 * 状態を変えるAPI用: POST であること + CSRFトークン(X-CSRF-Token ヘッダー)が正しいこと
 */
function require_post(): void
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        json_error('POST only', 405);
    }
    if (!csrf_is_valid($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null)) {
        json_error('不正なリクエストです。ページを再読み込みしてください。', 403);
    }
}

/** リクエスト本文のJSONを配列で返す */
function json_input(): array
{
    $data = json_decode(file_get_contents('php://input'), true);
    return is_array($data) ? $data : [];
}

/** 正の整数のIDを取り出す（不正なら null） */
function positive_int($value): ?int
{
    $id = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    return $id === false ? null : $id;
}
