<?php
/**
 * タイトルの一覧 → 映画情報の一覧（まとめて検索）
 *
 * 上映中リストや興行収入ランキングなど「タイトルしか持っていないデータ」を、
 * 1回の呼び出しで映画情報に変える。
 *
 * なぜ必要か:
 *   ブラウザは同じサイトへ同時に6件ほどしか問い合わせを送れない。
 *   ホームでタイトルを1件ずつ検索すると 36件が順番待ちになり、表示まで10秒以上かかっていた。
 *   ここではサーバーが TMDB へ「同時に」検索するので、一番遅い1件分の時間で終わる。
 *
 * 使い方（JS側）:
 *   fetch('api/find_movies.php?language=ja-JP&titles[]=国宝&titles[]=ズートピア2')
 *   → {"movies":[{...国宝...}, {...ズートピア2...}]}   見つからなかったタイトルは null
 *
 * 他人に悪用されないための対策（api/tmdb.php と同じ考え方）:
 *   1. 取得(GET)だけ・自分のサイトのページからの呼び出しだけ
 *   2. 一度に送れるタイトルの数と長さに上限
 *   3. TMDB に実際に問い合わせた件数を、api/tmdb.php と同じ回数制限に数える
 *   4. 結果をキャッシュする（api/tmdb.php の検索と同じ保存場所を共有）
 */
require_once __DIR__ . '/../includes/tmdb.php';
require_once __DIR__ . '/../includes/security.php';
require_once __DIR__ . '/../includes/lang.php';

const MAX_TITLES = 80;        // 上映中ページで全作品を一度に調べられる数
const MAX_TITLE_LENGTH = 100;
const SEARCH_CACHE_TTL = 86400; // タイトル → 映画 の対応はめったに変わらないので1日

header('Content-Type: application/json; charset=utf-8');
send_security_headers();

function fail(int $status, string $message): never
{
    http_response_code($status);
    echo json_encode(['status_message' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

/* ---------- 1. GETだけ・自分のサイトからだけ ---------- */
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    fail(405, 'GET only');
}
if (!is_same_origin_request()) {
    fail(403, 'Forbidden');
}

/* ---------- 2. 入力の確認 ---------- */
$language = $_GET['language'] ?? 'ja-JP';
// 受け付ける言語は lang/ の辞書ファイルの言語だけ（でたらめな値で保存データを増やされないように）
if (!in_array($language, tmdb_languages(), true)) {
    fail(400, 'Unsupported language');
}
$titles = $_GET['titles'] ?? null;
if (!is_array($titles) || count($titles) === 0 || count($titles) > MAX_TITLES) {
    fail(400, 'titles must be a list of 1-' . MAX_TITLES . ' items');
}
foreach ($titles as $title) {
    // 文字化けした文字列（UTF-8 でない）は TMDB に送らずここで断る
    if (!is_string($title) || !mb_check_encoding($title, 'UTF-8')
        || trim($title) === '' || mb_strlen($title, 'UTF-8') > MAX_TITLE_LENGTH) {
        fail(400, 'Invalid title');
    }
}
$titles = array_values($titles);

/* ---------- 3. キャッシュにあるものはそれを使う ---------- */
// api/tmdb.php で /search/movie を呼んだときと同じ条件にして、キャッシュを共有する
$paramsFor = fn(string $title) => ['language' => $language, 'page' => '1', 'query' => $title];

$bodies = [];   // 何番目のタイトル => 検索結果のJSON文字列
$toFetch = [];  // まだ調べていない 何番目 => [path, params]
foreach ($titles as $i => $title) {
    $cached = tmdb_cache_get(tmdb_cache_file('/search/movie', $paramsFor($title)), SEARCH_CACHE_TTL);
    if ($cached !== null) {
        $bodies[$i] = $cached;
    } else {
        $toFetch[$i] = ['/search/movie', $paramsFor($title)];
    }
}

/* ---------- 4. 残りは TMDB へ同時に問い合わせる（1件ごとに回数制限に数える） ---------- */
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
            error_log("TMDB search failed for title #{$i}: HTTP {$res['status']} {$res['error']}");
        }
    }
}

/* ---------- 5. 一番それらしい1件（検索結果の先頭）だけを、元の順番で返す ---------- */
$movies = [];
foreach ($titles as $i => $_) {
    $data = isset($bodies[$i]) ? json_decode($bodies[$i], true) : null;
    $movies[] = $data['results'][0] ?? null;
}

header('Cache-Control: private, max-age=300');
echo json_encode(['movies' => $movies], JSON_UNESCAPED_UNICODE);
