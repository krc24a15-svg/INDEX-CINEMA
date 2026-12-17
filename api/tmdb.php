<?php
/**
 * TMDB API 中継（プロキシ）
 *
 * ブラウザから TMDB を直接呼ぶと API キーが丸見えになるため、
 * このPHPがキーを付けて代わりに TMDB へ問い合わせ、結果だけを返す。
 *
 * 使い方（JS側）:
 *   fetch('api/tmdb.php?path=/movie/550&language=ja-JP')
 *   → https://api.themoviedb.org/3/movie/550?language=ja-JP&api_key=*** の結果が返る
 *
 * 他人に悪用されないための対策:
 *   1. 中継先は TMDB だけ・取得(GET)だけ
 *   2. 中継するAPIの種類をこのサイトで使うものに限定 (ALLOWED_PATHS)
 *   3. 自分のサイトのページからの呼び出しだけ受け付ける
 *   4. 同じIPアドレスからの回数を制限する
 *   5. 結果をキャッシュして TMDB への問い合わせを減らす
 */
require_once __DIR__ . '/../includes/tmdb.php';
require_once __DIR__ . '/../includes/security.php';

/** 中継を許可するAPI（正規表現）と、結果をキャッシュする秒数 */
const ALLOWED_PATHS = [
    '#^/discover/movie$#'                                  => 3600,
    '#^/search/(movie|multi|person)$#'                     => 3600,
    '#^/trending/movie/(day|week)$#'                       => 3600,
    '#^/person/\d+$#'                                      => 86400,
    '#^/movie/(popular|top_rated|upcoming|now_playing)$#'  => 3600,
    '#^/movie/\d+$#'                                       => 86400,
    '#^/movie/\d+/(credits|videos|images|watch/providers)$#' => 86400,
    '#^/person/\d+/movie_credits$#'                        => 86400,
    '#^/genre/movie/list$#'                                => 86400,
];

header('Content-Type: application/json; charset=utf-8');
send_security_headers();

/** エラーをJSONで返して終了 */
function fail(int $status, string $message): void
{
    http_response_code($status);
    echo json_encode(['status_message' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

/* ---------- 1. GETだけ ---------- */
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    fail(405, 'GET only');
}

/* ---------- 2. 許可されたAPIか ---------- */
$path = $_GET['path'] ?? '';
$cacheTtl = null;
foreach (ALLOWED_PATHS as $pattern => $ttl) {
    if (preg_match($pattern, $path)) {
        $cacheTtl = $ttl;
        break;
    }
}
if ($cacheTtl === null) {
    fail(403, 'This API path is not allowed');
}

/* ---------- 3. 自分のサイトからの呼び出しか（includes/security.php） ---------- */
if (!is_same_origin_request()) {
    fail(403, 'Forbidden');
}

/* ---------- 4. 回数制限 ---------- */
$limit = (int) (config('tmdb_rate_limit_per_minute') ?? 300);
if (!rate_limit_hit('tmdb:' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown'), $limit, 60)) {
    header('Retry-After: 60');
    fail(429, 'Too many requests');
}

/* ---------- TMDB へ渡すパラメータ ---------- */
// path と api_key 以外のパラメータをそのまま渡す（名前は英数字・記号の一部だけ許可）
// ※ $_GET は使わない: PHPは名前の「.」を「_」に変えてしまい、
//    TMDBの release_date.gte などが正しく渡らなくなるため、URLを自分で分解する
$params = [];
foreach (explode('&', $_SERVER['QUERY_STRING'] ?? '') as $pair) {
    if ($pair === '') {
        continue;
    }
    [$name, $value] = array_map('urldecode', explode('=', $pair, 2) + [1 => '']);
    if ($name === 'path' || $name === 'api_key' || !preg_match('/^[a-z0-9_.]+$/i', $name)) {
        continue;
    }
    $params[$name] = $value;
}
/* ---------- 5. キャッシュ（includes/tmdb.php） ---------- */
$cacheFile = tmdb_cache_file($path, $params);
$cached = tmdb_cache_get($cacheFile, $cacheTtl);
if ($cached !== null) {
    header('X-Cache: HIT');
    echo $cached;
    exit;
}

/* ---------- TMDB へ問い合わせ ---------- */
$res = tmdb_request($path, $params);
$status = $res['status'];
$body = $res['body'];

if ($body === false) {
    error_log('TMDB request failed: ' . $res['error']);
    fail(502, 'Failed to reach TMDB');
}

// 成功した結果だけキャッシュする
if ($status === 200) {
    tmdb_cache_put($cacheFile, $body);
}

http_response_code($status ?: 502);
header('X-Cache: MISS');
echo $body;
