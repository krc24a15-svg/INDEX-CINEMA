<?php
/**
 * 映画の番号（ID）の一覧 → それぞれの詳しい情報（まとめて取得）
 *
 * なぜ必要か:
 *   ブラウザは同じサイトへ同時に6件ほどしか問い合わせを送れないので、
 *   20作品の詳細を1件ずつ取ると順番待ちになる（ランキングの世界興収で約8秒かかっていた）。
 *   ここではサーバーが TMDB へ「同時に」問い合わせ、1回で返す。
 *
 * 使い方（JS側）:
 *   fetch('api/movie_details.php?language=ja-JP&ids[]=550&ids[]=27205')
 *   → {"movies":[{...550...}, {...27205...}]}   取れなかったものは null
 *
 * 他人に悪用されないための対策（api/tmdb.php・api/find_movies.php と同じ考え方）:
 *   取得(GET)だけ・自分のサイトからだけ／一度に40件まで・数字だけ／
 *   実際に TMDB に問い合わせた件数を回数制限に数える／結果は api/tmdb.php の /movie/{id} と同じ場所に1日保存
 */
require_once __DIR__ . '/../includes/tmdb.php';
require_once __DIR__ . '/../includes/security.php';
require_once __DIR__ . '/../includes/lang.php';

const MAX_IDS = 40;
const DETAIL_CACHE_TTL = 86400;

header('Content-Type: application/json; charset=utf-8');
send_security_headers();

function fail(int $status, string $message): never
{
    http_response_code($status);
    echo json_encode(['status_message' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    fail(405, 'GET only');
}
if (!is_same_origin_request()) {
    fail(403, 'Forbidden');
}
$language = $_GET['language'] ?? 'ja-JP';
// 受け付ける言語は lang/ の辞書ファイルの言語だけ（でたらめな値で保存データを増やされないように）
if (!in_array($language, tmdb_languages(), true)) {
    fail(400, 'Unsupported language');
}
$ids = $_GET['ids'] ?? null;
if (!is_array($ids) || count($ids) === 0 || count($ids) > MAX_IDS) {
    fail(400, 'ids must be a list of 1-' . MAX_IDS . ' items');
}
foreach ($ids as $id) {
    if (!is_string($id) || !preg_match('/^[1-9][0-9]{0,9}$/', $id)) {
        fail(400, 'Invalid id');
    }
}
$ids = array_values($ids);

/* ---------- 保存してあるものはそれを使い、残りは TMDB へ同時に ---------- */
// api/tmdb.php で /movie/{id}?language=.. を呼んだときと同じ条件にして、保存場所を共有する
$bodies = [];
$toFetch = [];
foreach ($ids as $i => $id) {
    $path = "/movie/{$id}";
    $cached = tmdb_cache_get(tmdb_cache_file($path, ['language' => $language]), DETAIL_CACHE_TTL);
    if ($cached !== null) {
        $bodies[$i] = $cached;
    } else {
        $toFetch[$i] = [$path, ['language' => $language]];
    }
}

if ($toFetch) {
    $limit = (int) (config('tmdb_rate_limit_per_minute') ?? 300);
    $ipKey = 'tmdb:' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    foreach ($toFetch as $_) {
        if (!rate_limit_hit($ipKey, $limit, 60)) {
            header('Retry-After: 60');
            fail(429, 'Too many requests');
        }
    }
    foreach (tmdb_request_many($toFetch) as $i => $res) {
        if ($res['status'] === 200 && $res['body'] !== false) {
            tmdb_cache_put(tmdb_cache_file(...$toFetch[$i]), $res['body']);
            $bodies[$i] = $res['body'];
        } else {
            error_log("TMDB movie detail failed for #{$i}: HTTP {$res['status']} {$res['error']}");
        }
    }
}

$movies = [];
foreach ($ids as $i => $_) {
    $movies[] = isset($bodies[$i]) ? json_decode($bodies[$i], true) : null;
}

header('Cache-Control: private, max-age=300');
echo json_encode(['movies' => $movies], JSON_UNESCAPED_UNICODE);
