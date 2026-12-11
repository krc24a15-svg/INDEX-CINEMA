<?php
/**
 * サーバー側から TMDB API を呼ぶ共通関数
 * （APIキーはサーバーの外に出さない）
 */
require_once __DIR__ . '/config.php';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_CACHE_DIR = __DIR__ . '/../storage/cache/tmdb';

/** TMDB への接続1本分を用意する（キーはここで付ける） */
function tmdb_curl_handle(string $path, array $params, string $apiKey): CurlHandle
{
    $ch = curl_init(TMDB_BASE_URL . $path . '?' . http_build_query($params + ['api_key' => $apiKey]));
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 10,
        CURLOPT_FOLLOWLOCATION => false,
    ]);
    return $ch;
}

/** 終わった接続から結果を取り出す */
function tmdb_curl_result(CurlHandle $ch, string|false|null $body): array
{
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    return [
        'status' => $status,
        'body'   => $status === 0 ? false : ($body ?? false),
        'error'  => curl_error($ch),
    ];
}

/**
 * TMDB に GET リクエストを送る
 * @return array{status:int, body:string|false, error:string}
 */
function tmdb_request(string $path, array $params = []): array
{
    $apiKey = config('tmdb_api_key');
    if (!$apiKey) {
        return ['status' => 500, 'body' => false, 'error' => 'TMDB API key is not configured'];
    }
    $ch = tmdb_curl_handle($path, $params, $apiKey);
    return tmdb_curl_result($ch, curl_exec($ch));
}

/**
 * TMDB に複数のリクエストを「同時に」送る
 *   1件ずつ順番に送ると 件数 × 約0.8秒 かかるが、同時なら一番遅い1件分で終わる。
 * @param array<string|int, array{0:string, 1:array}> $requests  キー => [path, params]
 * @return array 同じキー => tmdb_request() と同じ形の結果
 */
function tmdb_request_many(array $requests): array
{
    $apiKey = config('tmdb_api_key');
    if (!$apiKey) {
        return array_map(
            fn() => ['status' => 500, 'body' => false, 'error' => 'TMDB API key is not configured'],
            $requests
        );
    }

    $multi = curl_multi_init();
    $handles = [];
    foreach ($requests as $key => [$path, $params]) {
        $handles[$key] = tmdb_curl_handle($path, $params, $apiKey);
        curl_multi_add_handle($multi, $handles[$key]);
    }

    // 全部終わるまで待つ（select で「何か届くまで」休むので、CPUを無駄に使わない）
    do {
        $status = curl_multi_exec($multi, $running);
        if ($running) {
            curl_multi_select($multi, 1.0);
        }
    } while ($running && $status === CURLM_OK);

    $results = [];
    foreach ($handles as $key => $ch) {
        $results[$key] = tmdb_curl_result($ch, curl_multi_getcontent($ch));
        curl_multi_remove_handle($multi, $ch);
    }
    curl_multi_close($multi);
    return $results;
}

/* ============================================================
 * キャッシュ（TMDB の結果をファイルに一時保存する）
 * ------------------------------------------------------------
 * 同じ問い合わせには保存した結果を返し、TMDB へ何度も聞かないようにする。
 * api/tmdb.php と api/find_movies.php で同じ保存場所・同じ名前の付け方を使うので、
 * どちらかで調べた結果をもう一方も使える。
 * ============================================================ */

/** 問い合わせ内容から、保存するファイル名を決める */
function tmdb_cache_file(string $path, array $params): string
{
    ksort($params);
    return TMDB_CACHE_DIR . '/' . sha1($path . '?' . http_build_query($params)) . '.json';
}

/** 期限内の保存結果があれば返す（なければ null） */
function tmdb_cache_get(string $file, int $ttlSeconds): ?string
{
    if (!is_file($file) || filemtime($file) <= time() - $ttlSeconds) {
        return null;
    }
    $body = file_get_contents($file);
    return $body === false ? null : $body;
}

/** 結果を保存する */
function tmdb_cache_put(string $file, string $body): void
{
    if (!is_dir(TMDB_CACHE_DIR)) {
        mkdir(TMDB_CACHE_DIR, 0775, true);
    }
    file_put_contents($file, $body, LOCK_EX);
}

/** 映画の基本情報を取得する（見つからなければ null） */
function tmdb_movie(int $movieId): ?array
{
    $res = tmdb_request("/movie/{$movieId}", ['language' => 'ja-JP']);
    if ($res['status'] !== 200 || $res['body'] === false) {
        return null;
    }
    return json_decode($res['body'], true) ?: null;
}
