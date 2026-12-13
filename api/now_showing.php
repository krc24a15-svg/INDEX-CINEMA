<?php
/**
 * 今、日本の映画館で上映中の映画（自動判定）
 *
 * 以前は上映中の作品を手でリストにしていたが（js/data/now-showing.js、今は削除済み）、
 * 更新しないとすぐ古くなる（1年前の作品が「上映中」のまま残っていた）。
 * そこで TMDB の「日本での劇場公開日」から自動で判定する。
 *
 * 判定のしかた（映画館は人気のある作品ほど長く上映する、という考え方に近づける）:
 *   ・日本で劇場公開されてから 30日以内        → すべて上映中
 *   ・31〜90日                                 → 注目度（TMDB の popularity）の高い上位30作品だけ上映中
 *   ・91日以上                                 → 自動では上映中にしない
 *   ※ あくまで推測。本当の上映スケジュールは映画館にしか分からない。
 *     ロングランや再上映の例外は、管理者ページで直せるようにする予定。
 *
 * 使い方（JS側）:
 *   fetch('api/now_showing.php?language=ja-JP')
 *   → {"updated_at": "...", "rules": {...}, "jp": [映画...], "foreign": [映画...]}
 *     jp = 邦画（元の言語が日本語）、foreign = 洋画。どちらも注目度の高い順。
 *     映画には jp_release_date（日本で最後に劇場公開された日。再上映ならその日）が付く。
 *
 * 計算に TMDB への問い合わせが数十回かかるので、結果を6時間ファイルに保存して使い回す。
 */
require_once __DIR__ . '/../includes/tmdb.php';
require_once __DIR__ . '/../includes/security.php';

const ALL_DAYS = 30;          // この日数以内はすべて上映中
const POPULAR_DAYS = 90;      // この日数以内は、注目度の高い作品だけ上映中
const POPULAR_TOP = 30;       // 31〜90日のうち、上映中にする作品の数
const MAX_PAGES = 10;         // 30日以内の作品を何ページ（1ページ20作品）まで調べるか
const RESULT_CACHE_TTL = 6 * 3600;
const RELEASE_DATES_TTL = 86400;
const PARALLEL = 20;          // TMDB へ同時に送る数（多すぎると TMDB の回数制限にかかる）
const LANGUAGES = ['ja-JP', 'en-US'];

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
if (!in_array($language, LANGUAGES, true)) {
    fail(400, 'Unsupported language');
}

/* ---------- 保存してある結果があれば、それを返す ---------- */
$cacheFile = TMDB_CACHE_DIR . '/now_showing_' . $language . '.json';
$cached = tmdb_cache_get($cacheFile, RESULT_CACHE_TTL);
if ($cached !== null) {
    header('X-Cache: HIT');
    echo $cached;
    exit;
}

// 計算し直すときは TMDB に何十回も問い合わせるので、回数制限に数える
$limit = (int) (config('tmdb_rate_limit_per_minute') ?? 300);
if (!rate_limit_hit('tmdb:' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown'), $limit, 60)) {
    header('Retry-After: 60');
    fail(429, 'Too many requests');
}

/** 複数のリクエストを、PARALLEL 件ずつ同時に送る（JSON にして返す。失敗は null） */
function fetch_all(array $requests): array
{
    $results = [];
    foreach (array_chunk($requests, PARALLEL, true) as $chunk) {
        foreach (tmdb_request_many($chunk) as $key => $res) {
            $results[$key] = ($res['status'] === 200 && $res['body'] !== false)
                ? json_decode($res['body'], true)
                : null;
        }
    }
    return $results;
}

/** 日本で劇場公開された作品の検索条件（$fromDays 日前〜$toDays 日前） */
function discover_params(string $language, int $fromDays, int $toDays, int $page): array
{
    return [
        'language'             => $language,
        'region'               => 'JP',
        'with_release_type'    => '2|3', // 劇場公開（限定公開を含む）
        'release_date.gte'     => date('Y-m-d', strtotime("-{$fromDays} days")),
        'release_date.lte'     => date('Y-m-d', strtotime("-{$toDays} days")),
        'sort_by'              => 'popularity.desc',
        'include_adult'        => 'false',
        'page'                 => (string) $page,
    ];
}

/* ---------- 1. 公開30日以内：全部 ---------- */
$first = fetch_all(['p1' => ['/discover/movie', discover_params($language, ALL_DAYS, 0, 1)]])['p1'];
if ($first === null) {
    error_log('now_showing: TMDB discover failed');
    fail(502, 'Failed to reach TMDB');
}
$pages = min((int) ($first['total_pages'] ?? 1), MAX_PAGES);
$requests = [];
for ($page = 2; $page <= $pages; $page++) {
    $requests["p{$page}"] = ['/discover/movie', discover_params($language, ALL_DAYS, 0, $page)];
}
/* ---------- 2. 公開31〜90日：注目度の上位だけ ---------- */
$requests['older1'] = ['/discover/movie', discover_params($language, POPULAR_DAYS, ALL_DAYS + 1, 1)];
$requests['older2'] = ['/discover/movie', discover_params($language, POPULAR_DAYS, ALL_DAYS + 1, 2)];
$pagesData = ['p1' => $first] + fetch_all($requests);

$movies = [];
foreach ($pagesData as $key => $data) {
    $results = $data['results'] ?? [];
    if (str_starts_with($key, 'older')) {
        continue;
    }
    foreach ($results as $movie) {
        $movies[$movie['id']] = $movie;
    }
}
$older = array_merge($pagesData['older1']['results'] ?? [], $pagesData['older2']['results'] ?? []);
foreach (array_slice($older, 0, POPULAR_TOP) as $movie) {
    $movies[$movie['id']] ??= $movie;
}

/* ---------- 3. それぞれの日本での劇場公開日（1日保存） ---------- */
$releaseRequests = [];
$releaseDates = [];
foreach (array_keys($movies) as $id) {
    $path = "/movie/{$id}/release_dates";
    $body = tmdb_cache_get(tmdb_cache_file($path, []), RELEASE_DATES_TTL);
    if ($body !== null) {
        $releaseDates[$id] = json_decode($body, true);
    } else {
        $releaseRequests[$id] = [$path, []];
    }
}
foreach (fetch_all($releaseRequests) as $id => $data) {
    if ($data !== null) {
        tmdb_cache_put(tmdb_cache_file("/movie/{$id}/release_dates", []), json_encode($data));
        $releaseDates[$id] = $data;
    }
}

/** 日本で、今日までに劇場公開（type 2/3）された日のうち一番新しい日（再上映ならその日） */
function latest_jp_theatrical_date(?array $releaseDates): ?string
{
    $today = date('Y-m-d');
    $latest = null;
    foreach ($releaseDates['results'] ?? [] as $country) {
        if (($country['iso_3166_1'] ?? '') !== 'JP') {
            continue;
        }
        foreach ($country['release_dates'] ?? [] as $release) {
            $date = substr($release['release_date'] ?? '', 0, 10);
            if (in_array($release['type'] ?? 0, [2, 3], true) && $date !== '' && $date <= $today) {
                $latest = max($latest ?? $date, $date);
            }
        }
    }
    return $latest;
}

/* ---------- 4. 邦画・洋画に分けて、注目度の高い順に ---------- */
$jp = [];
$foreign = [];
foreach ($movies as $id => $movie) {
    if (!empty($movie['adult'])) {
        continue;
    }
    $item = [
        'id'                => $movie['id'],
        'title'             => $movie['title'],
        'poster_path'       => $movie['poster_path'] ?? null,
        'release_date'      => $movie['release_date'] ?? '',
        'jp_release_date'   => latest_jp_theatrical_date($releaseDates[$id] ?? null),
        'original_language' => $movie['original_language'] ?? '',
        'popularity'        => $movie['popularity'] ?? 0,
        'vote_average'      => $movie['vote_average'] ?? 0,
    ];
    if ($item['original_language'] === 'ja') {
        $jp[] = $item;
    } else {
        $foreign[] = $item;
    }
}
$byPopularity = fn($a, $b) => $b['popularity'] <=> $a['popularity'];
usort($jp, $byPopularity);
usort($foreign, $byPopularity);

$body = json_encode([
    'updated_at' => date('c'),
    'rules'      => ['all_days' => ALL_DAYS, 'popular_days' => POPULAR_DAYS, 'popular_top' => POPULAR_TOP],
    'jp'         => $jp,
    'foreign'    => $foreign,
], JSON_UNESCAPED_UNICODE);

tmdb_cache_put($cacheFile, $body);
header('X-Cache: MISS');
echo $body;
