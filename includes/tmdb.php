<?php
/**
 * サーバー側から TMDB API を呼ぶ共通関数
 * （APIキーはサーバーの外に出さない）
 */
require_once __DIR__ . '/config.php';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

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
    $url = TMDB_BASE_URL . $path . '?' . http_build_query($params + ['api_key' => $apiKey]);

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 10,
        CURLOPT_FOLLOWLOCATION => false,
    ]);
    $body = curl_exec($ch);
    return [
        'status' => (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE),
        'body'   => $body,
        'error'  => curl_error($ch),
    ];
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
