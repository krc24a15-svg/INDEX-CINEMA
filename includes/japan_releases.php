<?php
/**
 * 「日本の映画館」に関する一覧（上映中など）を作る共通処理
 *
 * TMDB の公開日について（実際に調べて分かったこと）:
 *   ・作品本体（/movie/{id}）の release_date は「世界で最初に公開された日」
 *   ・region=JP を付けた検索（/discover/movie）の release_date は「日本で最初に公開された日」
 *   ・再上映（リバイバル）のように日本で2回以上公開された作品の「最近の公開日」は、
 *     どちらにも出てこないので、作品ごとの /movie/{id}/release_dates の
 *     「JP」の劇場公開（type 2:限定 / 3:通常）から調べる（japan_theatrical_dates）
 *
 * 使っている場所:
 *   api/now_showing.php : 今、日本の映画館で上映中の作品
 *   （管理者ページなど、日本の映画館に関する一覧を増やすときもここを使う）
 */
require_once __DIR__ . '/tmdb.php';
require_once __DIR__ . '/security.php';
require_once __DIR__ . '/lang.php';

const JAPAN_LIST_CACHE_TTL = 6 * 3600;   // 一覧の結果を「新しい」とみなす時間
const JAPAN_LIST_STALE_MAX = 7 * 86400;  // 期限切れでも、これより新しければすぐ返して裏で作り直す
const JAPAN_RELEASE_DATES_TTL = 86400;   // 作品ごとの公開日を保存しておく時間
const JAPAN_PARALLEL = 20;               // TMDB へ同時に送る数（多すぎると TMDB の回数制限にかかる）

/** エラーをJSONで返して終了 */
function japan_fail(int $status, string $message): never
{
    http_response_code($status);
    echo json_encode(['status_message' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * 一覧を返す API の共通の流れ
 *   1. GET だけ・自分のサイトからだけ・対応している言語だけ
 *   2. 保存した結果が6時間以内ならそれを返す
 *   3. 6時間を過ぎていても7日以内なら、それをすぐ返し、返し終わってから裏で作り直す
 *      （作り直しには5〜12秒かかる。以前は期限切れ後の最初の人がその間待たされていた）
 *   4. 保存した結果がまったくなければ、回数制限に数えてから $build(言語) で作り、保存して返す
 */
function japan_list_endpoint(string $name, callable $build): never
{
    header('Content-Type: application/json; charset=utf-8');
    send_security_headers();

    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        japan_fail(405, 'GET only');
    }
    if (!is_same_origin_request()) {
        japan_fail(403, 'Forbidden');
    }
    $language = $_GET['language'] ?? 'ja-JP';
    // 受け付ける言語は lang/ の辞書ファイルの言語だけ（でたらめな値で保存データを増やされないように）
    if (!in_array($language, tmdb_languages(), true)) {
        japan_fail(400, 'Unsupported language');
    }

    $cacheFile = TMDB_CACHE_DIR . "/{$name}_{$language}.json";
    $cached = tmdb_cache_get($cacheFile, JAPAN_LIST_CACHE_TTL);
    if ($cached !== null) {
        header('X-Cache: HIT');
        echo $cached;
        exit;
    }

    $stale = tmdb_cache_get($cacheFile, JAPAN_LIST_STALE_MAX);
    if ($stale !== null) {
        japan_respond_and_continue($stale);
        japan_rebuild_in_background($cacheFile, $build, $language);
        exit;
    }

    // 作り直すときは TMDB に何十回も問い合わせるので、回数制限に数える
    $limit = (int) (config('tmdb_rate_limit_per_minute') ?? 300);
    if (!rate_limit_hit('tmdb:' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown'), $limit, 60)) {
        header('Retry-After: 60');
        japan_fail(429, 'Too many requests');
    }

    $result = $build($language);
    if ($result === null) {
        japan_fail(502, 'Failed to reach TMDB');
    }
    $body = json_encode(['updated_at' => date('c')] + $result, JSON_UNESCAPED_UNICODE);
    tmdb_cache_put($cacheFile, $body);
    header('X-Cache: MISS');
    echo $body;
    exit;
}

/**
 * 結果を送り終えて、ブラウザとの接続を閉じる（このあとも PHP の処理は続けられる）
 *   Content-Length と Connection: close で「中身はこれで全部」と伝え、出力を送り切る
 */
function japan_respond_and_continue(string $body): void
{
    ignore_user_abort(true); // ブラウザが接続を閉じても、作り直しを最後まで続ける
    set_time_limit(120);
    header('X-Cache: STALE');
    header('Content-Length: ' . strlen($body));
    header('Connection: close');
    echo $body;
    while (ob_get_level() > 0) {
        ob_end_flush();
    }
    flush();
    if (function_exists('fastcgi_finish_request')) {
        fastcgi_finish_request(); // PHP-FPM で動かすとき
    }
}

/**
 * 裏で一覧を作り直す
 *   同時にたくさんの人が開いても作り直しは1つだけ（ロックが取れなければ何もしない）
 */
function japan_rebuild_in_background(string $cacheFile, callable $build, string $language): void
{
    $lock = fopen($cacheFile . '.lock', 'c');
    if ($lock === false || !flock($lock, LOCK_EX | LOCK_NB)) {
        return; // ほかの誰かが作り直している
    }
    try {
        $result = $build($language);
        if ($result !== null) {
            tmdb_cache_put($cacheFile, json_encode(['updated_at' => date('c')] + $result, JSON_UNESCAPED_UNICODE));
        } else {
            error_log("japan_rebuild: build failed for {$cacheFile}");
        }
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

/** 複数のリクエストを JAPAN_PARALLEL 件ずつ同時に送り、JSON を配列にして返す（失敗は null） */
function japan_fetch_all(array $requests): array
{
    $results = [];
    foreach (array_chunk($requests, JAPAN_PARALLEL, true) as $chunk) {
        foreach (tmdb_request_many($chunk) as $key => $res) {
            $results[$key] = ($res['status'] === 200 && $res['body'] !== false)
                ? json_decode($res['body'], true)
                : null;
        }
    }
    return $results;
}

/**
 * 日本で劇場公開される（された）作品の検索条件
 * region=JP を付けると、release_date の範囲は「日本での公開日」で絞り込まれる
 */
function japan_discover_params(string $language, string $from, string $to, int $page): array
{
    return [
        'language'          => $language,
        'region'            => 'JP',
        'with_release_type' => '2|3', // 劇場公開（限定公開を含む）
        'release_date.gte'  => $from,
        'release_date.lte'  => $to,
        'sort_by'           => 'popularity.desc',
        'include_adult'     => 'false',
        'page'              => (string) $page,
    ];
}

/**
 * 条件に合う作品を、最大 $maxPages ページ分まとめて取る（ID => 映画）
 * @return array|null 1ページ目が取れなければ null
 */
function japan_discover(string $language, string $from, string $to, int $maxPages): ?array
{
    $first = japan_fetch_all(['p1' => ['/discover/movie', japan_discover_params($language, $from, $to, 1)]])['p1'];
    if ($first === null) {
        error_log("japan_discover: TMDB discover failed ({$from} - {$to})");
        return null;
    }
    $requests = [];
    $pages = min((int) ($first['total_pages'] ?? 1), $maxPages);
    for ($page = 2; $page <= $pages; $page++) {
        $requests["p{$page}"] = ['/discover/movie', japan_discover_params($language, $from, $to, $page)];
    }
    $movies = [];
    foreach (['p1' => $first] + japan_fetch_all($requests) as $data) {
        foreach ($data['results'] ?? [] as $movie) {
            if (empty($movie['adult'])) {
                $movies[$movie['id']] = $movie;
            }
        }
    }
    return $movies;
}

/**
 * 作品ごとの日本での劇場公開日の一覧（ID => 日付の配列。古い順）
 * 作品ごとの公開日の情報は1日保存して使い回す
 */
function japan_theatrical_dates(array $ids): array
{
    $data = [];
    $requests = [];
    foreach ($ids as $id) {
        $path = "/movie/{$id}/release_dates";
        $body = tmdb_cache_get(tmdb_cache_file($path, []), JAPAN_RELEASE_DATES_TTL);
        if ($body !== null) {
            $data[$id] = json_decode($body, true);
        } else {
            $requests[$id] = [$path, []];
        }
    }
    foreach (japan_fetch_all($requests) as $id => $json) {
        if ($json !== null) {
            tmdb_cache_put(tmdb_cache_file("/movie/{$id}/release_dates", []), json_encode($json));
            $data[$id] = $json;
        }
    }

    $dates = [];
    foreach ($ids as $id) {
        $list = [];
        foreach ($data[$id]['results'] ?? [] as $country) {
            if (($country['iso_3166_1'] ?? '') !== 'JP') {
                continue;
            }
            foreach ($country['release_dates'] ?? [] as $release) {
                $date = substr($release['release_date'] ?? '', 0, 10);
                if (in_array($release['type'] ?? 0, [2, 3], true) && $date !== '') {
                    $list[] = $date;
                }
            }
        }
        sort($list);
        $dates[$id] = array_values(array_unique($list));
    }
    return $dates;
}

/** 画面に必要な項目だけにする（$extra で項目を足す） */
function japan_movie_item(array $movie, array $extra = []): array
{
    return [
        'id'                => $movie['id'],
        'title'             => $movie['title'],
        'poster_path'       => $movie['poster_path'] ?? null,
        // ホームの一番上のスライド（js/components/hero-carousel.js）で使う、横長の場面写真とあらすじ
        'backdrop_path'     => $movie['backdrop_path'] ?? null,
        'overview'          => $movie['overview'] ?? '',
        'release_date'      => $movie['release_date'] ?? '',
        'original_language' => $movie['original_language'] ?? '',
        'popularity'        => $movie['popularity'] ?? 0,
        'vote_average'      => $movie['vote_average'] ?? 0,
    ] + $extra;
}

/** 邦画（元の言語が日本語）と洋画に分けて、それぞれ注目度の高い順にする */
function japan_split_by_origin(array $items): array
{
    $jp = [];
    $foreign = [];
    foreach ($items as $item) {
        if ($item['original_language'] === 'ja') {
            $jp[] = $item;
        } else {
            $foreign[] = $item;
        }
    }
    $byPopularity = fn($a, $b) => $b['popularity'] <=> $a['popularity'];
    usort($jp, $byPopularity);
    usort($foreign, $byPopularity);
    return ['jp' => $jp, 'foreign' => $foreign];
}
