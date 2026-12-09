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
require_once __DIR__ . '/../includes/config.php';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const STORAGE_DIR   = __DIR__ . '/../storage';

/** 中継を許可するAPI（正規表現）と、結果をキャッシュする秒数 */
const ALLOWED_PATHS = [
    '#^/discover/movie$#'                                  => 3600,
    '#^/search/(movie|multi)$#'                            => 3600,
    '#^/movie/(popular|top_rated|upcoming|now_playing)$#'  => 3600,
    '#^/movie/\d+$#'                                       => 86400,
    '#^/movie/\d+/(credits|videos|images|watch/providers)$#' => 86400,
    '#^/person/\d+/movie_credits$#'                        => 86400,
    '#^/genre/movie/list$#'                                => 86400,
];

header('Content-Type: application/json; charset=utf-8');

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

/* ---------- 3. 自分のサイトからの呼び出しか ---------- */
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
if (!is_same_origin_request()) {
    fail(403, 'Forbidden');
}

/* ---------- 4. 回数制限 ---------- */
function within_rate_limit(string $ip, int $limitPerMinute): bool
{
    $dir = STORAGE_DIR . '/ratelimit';
    if (!is_dir($dir)) {
        mkdir($dir, 0775, true);
    }
    $minute = (int) floor(time() / 60);
    $file = $dir . '/' . md5($ip) . '_' . $minute;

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
            if (filemtime($old) < time() - 120) {
                @unlink($old);
            }
        }
    }
    return $count <= $limitPerMinute;
}
$limit = (int) (config('tmdb_rate_limit_per_minute') ?? 300);
if (!within_rate_limit($_SERVER['REMOTE_ADDR'] ?? 'unknown', $limit)) {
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
ksort($params);

/* ---------- 5. キャッシュ ---------- */
$cacheDir = STORAGE_DIR . '/cache/tmdb';
$cacheFile = $cacheDir . '/' . sha1($path . '?' . http_build_query($params)) . '.json';

if (is_file($cacheFile) && filemtime($cacheFile) > time() - $cacheTtl) {
    header('X-Cache: HIT');
    readfile($cacheFile);
    exit;
}

/* ---------- TMDB へ問い合わせ ---------- */
$apiKey = config('tmdb_api_key');
if (!$apiKey) {
    fail(500, 'TMDB API key is not configured');
}
$url = TMDB_BASE_URL . $path . '?' . http_build_query($params + ['api_key' => $apiKey]);

$ch = curl_init($url);
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT        => 10,
    CURLOPT_FOLLOWLOCATION => false,
]);
$body = curl_exec($ch);
$status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
$error = curl_error($ch);

if ($body === false) {
    error_log('TMDB request failed: ' . $error);
    fail(502, 'Failed to reach TMDB');
}

// 成功した結果だけキャッシュする
if ($status === 200) {
    if (!is_dir($cacheDir)) {
        mkdir($cacheDir, 0775, true);
    }
    file_put_contents($cacheFile, $body, LOCK_EX);
}

http_response_code($status ?: 502);
header('X-Cache: MISS');
echo $body;
