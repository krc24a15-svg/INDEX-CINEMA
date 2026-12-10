<?php
/**
 * 全ページ共通の初期化
 * - DB接続・セッション開始
 * - 表示言語の決定
 * - ログイン中ユーザーの取得
 * - よく使うヘルパー関数
 *
 * 各ページの先頭で require_once してから HTML を出力すること。
 */

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/lang.php';
require_once __DIR__ . '/security.php';
require_once __DIR__ . '/avatar.php';

send_security_headers();

/** HTMLエスケープ */
function h(mixed $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

/** 静的ファイルのURL（更新時だけキャッシュが切り替わるよう更新日時を付与） */
function asset(string $path): string
{
    $file = __DIR__ . '/../' . $path;
    $version = is_file($file) ? filemtime($file) : 0;
    return $path . '?v=' . $version;
}

/**
 * JS の import map（<script type="importmap"> の中身）
 *
 * JS ファイル同士は import './core/utils.js' のように読み合うが、
 * そのままだとファイルを直してもブラウザが古いキャッシュを使うことがある。
 * 「この URL は ?v=更新日時 付きで読む」という対応表を出しておくと、
 * どのファイルを直しても必ず新しいものが読み込まれる。
 */
function js_import_map(): string
{
    $root = realpath(__DIR__ . '/..');
    $imports = [];
    $files = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root . '/js', FilesystemIterator::SKIP_DOTS));
    foreach ($files as $file) {
        if ($file->getExtension() !== 'js') {
            continue;
        }
        $path = str_replace('\\', '/', substr($file->getPathname(), strlen($root) + 1));
        $imports['./' . $path] = './' . $path . '?v=' . $file->getMTime();
    }
    ksort($imports);
    return json_encode(['imports' => $imports], JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_PRETTY_PRINT);
}

/* ---------- 表示言語 ---------- */
// JS側の言語切替がクッキー appLang に保存する（ja / en）
$lang = (($_COOKIE['appLang'] ?? 'ja') === 'en') ? 'en' : 'ja';

/* ---------- ログイン中ユーザー ---------- */
// セッションの情報は古い可能性があるので、DBから最新を取り直す
/** ログイン中ユーザーをDBから取得する（未ログインなら null） */
function load_current_user(PDO $pdo): ?array
{
    if (!isset($_SESSION['user']['user_id'])) {
        return null;
    }
    $stmt = $pdo->prepare('SELECT user_id, username, nickname, avatar_path, bio, created_at FROM users WHERE user_id = ?');
    $stmt->execute([$_SESSION['user']['user_id']]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC) ?: null;

    if ($user === null) {
        // 削除済みユーザーのセッションが残っている
        $_SESSION = [];
        session_destroy();
    }
    return $user;
}

$currentUser = load_current_user($pdo);

// ニックネーム未設定のユーザーはプロフィール設定へ誘導する
if ($currentUser && empty($currentUser['nickname'])
    && !in_array(basename($_SERVER['SCRIPT_NAME']), ['profile_edit.php', 'logout_confirm.php', 'account_delete.php'], true)) {
    header('Location: profile_edit.php');
    exit;
}
