<?php
/**
 * セキュリティ関連の共通処理
 * - CSRF対策トークン
 * - 安全なリダイレクト先の判定（オープンリダイレクト対策）
 * - セキュリティ用HTTPヘッダー
 */

/* ============================================================
 * CSRF（クロスサイト・リクエスト・フォージェリ）対策
 * ------------------------------------------------------------
 * 他人のサイトに仕込まれたフォームから、ログイン中のユーザーになりすまして
 * 「アカウント削除」などを送信される攻撃を防ぐ。
 * セッションごとに推測できないトークンを発行し、送信時に一致するか確認する。
 * ============================================================ */

/** このセッションのCSRFトークン（なければ作る） */
function csrf_token(): string
{
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

/** フォームに埋め込む hidden input */
function csrf_field(): string
{
    return '<input type="hidden" name="csrf_token" value="' . htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') . '">';
}

/** 送られてきたトークンが正しいか（タイミング攻撃対策に hash_equals で比較） */
function csrf_is_valid(?string $token): bool
{
    return is_string($token) && !empty($_SESSION['csrf_token']) && hash_equals($_SESSION['csrf_token'], $token);
}

/* ============================================================
 * オープンリダイレクト対策
 * ------------------------------------------------------------
 * login_register.php?redirect=https://evil.example.com のように、
 * ログイン後に外部の偽サイトへ飛ばされるのを防ぐ。
 * 「このサイト内の .php ページ」だけを許可し、相対パスにして返す。
 * ============================================================ */
function safe_redirect_target(?string $url, string $default = 'index.php'): string
{
    if (!is_string($url) || $url === '') {
        return $default;
    }
    $parts = parse_url($url);
    if ($parts === false) {
        return $default;
    }
    // 絶対URLなら自分のホストの場合だけ許可
    if (isset($parts['host'])) {
        $host = $parts['host'] . (isset($parts['port']) ? ':' . $parts['port'] : '');
        $scheme = strtolower($parts['scheme'] ?? '');
        if ($host !== ($_SERVER['HTTP_HOST'] ?? '') || !in_array($scheme, ['http', 'https'], true)) {
            return $default;
        }
    } elseif (isset($parts['scheme'])) {
        return $default; // javascript: など
    }
    // ページ名だけを取り出し、英数字・_・- の .php だけ許可
    $page = basename($parts['path'] ?? '');
    if (!preg_match('/^[a-z0-9_-]+\.php$/i', $page) || $page === 'login_register.php') {
        return $default;
    }
    return $page . (isset($parts['query']) ? '?' . $parts['query'] : '');
}

/* ============================================================
 * セキュリティ用HTTPヘッダー
 * ============================================================ */
/**
 * このリクエスト用の CSP nonce（1回限りの合言葉）
 * インラインの <script>（importmap やオープニング用）に付ける。
 * これが付いていないスクリプトは、ブラウザが実行しない。
 */
function csp_nonce(): string
{
    static $nonce = null;
    if ($nonce === null) {
        $nonce = base64_encode(random_bytes(16));
    }
    return $nonce;
}

function send_security_headers(): void
{
    if (headers_sent()) {
        return;
    }
    // 他サイトの <iframe> に埋め込ませない（クリックジャッキング対策）
    header('X-Frame-Options: DENY');
    // ファイルの種類をブラウザに推測させない
    header('X-Content-Type-Options: nosniff');
    // 外部サイトへ移動するときにURLの詳細を渡さない
    header('Referrer-Policy: strict-origin-when-cross-origin');

    // Content-Security-Policy:
    //  読み込める場所を限定し、XSS（スクリプト埋め込み）への多層防御にする。
    //  インラインの <script> は、下の nonce を付けたものだけ実行を許可する。
    $nonce = csp_nonce();
    $csp = [
        "default-src 'self'",
        "script-src 'self' 'nonce-$nonce'",
        // インラインスタイルと、Google Fonts / Font Awesome の CSS を許可
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com",
        "font-src 'self' https://fonts.gstatic.com https://cdnjs.cloudflare.com",
        // ポスターは TMDB、ニュースの画像は各ニュースサイトから来る
        "img-src 'self' data: https:",
        "connect-src 'self'",
        // 予告編（YouTube）の埋め込み
        "frame-src https://www.youtube.com",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
    ];
    header('Content-Security-Policy: ' . implode('; ', $csp));
}

/**
 * 自分のサイトのページからの呼び出しか
 * （他のサイトに TMDB 中継などを勝手に使われないようにする）
 */
function is_same_origin_request(): bool
{
    // 最近のブラウザは fetch 時に Sec-Fetch-Site を必ず付ける
    $site = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? null;
    if ($site !== null) {
        return $site === 'same-origin';
    }
    // 古いブラウザ向け: 呼び出し元ページ(Referer)のホストを確認
    $referer = parse_url($_SERVER['HTTP_REFERER'] ?? '');
    if (!isset($referer['host'])) {
        return false;
    }
    $refererHost = $referer['host'] . (isset($referer['port']) ? ':' . $referer['port'] : '');
    return $refererHost === ($_SERVER['HTTP_HOST'] ?? '');
}

/* ============================================================
 * 回数制限（ファイルにカウントを保存する簡易版）
 * ------------------------------------------------------------
 * $key ごとに、$windowSeconds 秒の間に $limit 回まで許可する。
 * 例: TMDB中継の連打、ログインのパスワード総当たり
 * ============================================================ */
function rate_limit_hit(string $key, int $limit, int $windowSeconds): bool
{
    $dir = __DIR__ . '/../storage/ratelimit';
    if (!is_dir($dir)) {
        mkdir($dir, 0775, true);
    }
    $window = (int) floor(time() / $windowSeconds);
    $file = $dir . '/' . sha1($key) . '_' . $windowSeconds . '_' . $window;

    $fp = fopen($file, 'c+');
    flock($fp, LOCK_EX);
    $count = (int) stream_get_contents($fp) + 1;
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, (string) $count);
    flock($fp, LOCK_UN);
    fclose($fp);

    // 古いカウンタファイルをときどき掃除する
    if (mt_rand(1, 100) === 1) {
        foreach (glob($dir . '/*') as $old) {
            if (filemtime($old) < time() - 86400) {
                @unlink($old);
            }
        }
    }
    return $count <= $limit;
}

/** 現在の回数だけ確認する（カウントは増やさない） */
function rate_limit_count(string $key, int $windowSeconds): int
{
    $window = (int) floor(time() / $windowSeconds);
    $file = __DIR__ . '/../storage/ratelimit/' . sha1($key) . '_' . $windowSeconds . '_' . $window;
    return is_file($file) ? (int) file_get_contents($file) : 0;
}
