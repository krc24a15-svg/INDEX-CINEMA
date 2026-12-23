<?php
/**
 * 映画ニュースのページ（news.php）の記事（NewsAPI を中継する）
 *
 * - APIキーはブラウザに出さない（このサーバーから NewsAPI に問い合わせる）
 * - キーは URL ではなくヘッダーで送る（URL はサーバーのログなどに残りやすいため）
 * - 結果を言語ごとに 60 分保存しておく（無料プランは 1日100回まで。アクセスのたびに問い合わせると、すぐ上限になる。
 *   日本語と英語の2つなので、60 分なら多くても 1日 48 回）
 * - 日本語表示なら日本の映画ニュースサイト、英語表示なら英語の映画ニュースサイトの記事を出す
 * - 似た記事（同じニュースを別のサイトが書いたもの）はまとめて 1 件にする
 */
require_once __DIR__ . '/../includes/api.php';
require_once __DIR__ . '/../includes/config.php';

const NEWS_CACHE_SECONDS = 60 * 60;
// 日本語は日本の映画ニュース、ほかの言語は英語の映画ニュース（NewsAPI が日本語・英語以外の映画サイトをほとんど持たないため）
$newsLang = $lang === 'ja' ? 'ja' : 'en'; // $lang は includes/api.php が決める
$newsCacheFile = __DIR__ . '/../storage/cache/news_' . $newsLang . '.json';
const NEWS_COUNT         = 20; // 画面に出す件数（専用のページになったので、トップにあったころの10件から増やした）

// 保存してある結果がまだ新しければ、それを返す
if (is_file($newsCacheFile) && filemtime($newsCacheFile) > time() - NEWS_CACHE_SECONDS) {
    header('X-Cache: HIT');
    readfile($newsCacheFile);
    exit;
}

$apiKey = config('news_api_key');
if (!$apiKey) {
    json_error(t('api.newsFailed'), 500);
}

// タイトルにこの言葉が入っている記事だけを探す
// さらに、記事を出すサイトを映画・エンタメのニュースサイトに限る（まとめブログなどを出さないため）
if ($newsLang === 'en') {
    $params = [
        'qInTitle' => 'movie OR film OR "box office" OR trailer',
        'language' => 'en',
        'domains'  => implode(',', [
            'variety.com', 'hollywoodreporter.com', 'deadline.com', 'indiewire.com',
            'empireonline.com', 'screendaily.com', 'collider.com', 'slashfilm.com',
        ]),
    ];
} else {
    // 日本語の言葉で探すので、日本語の記事だけが見つかる
    // ※ 以前は language=jp を付けていたが、jp は「日本（国）」のコードで、言語のコードではない。
    //    そのせいで記事が 0 件になっていた。
    $params = [
        'qInTitle' => '映画 OR 劇場版 OR シネマ OR 新作映画',
        'domains'  => implode(',', [
            'eiga.com', 'cinematoday.jp', 'natalie.mu', 'cinemacafe.net', 'crank-in.net',
            'moviewalker.jp', 'oricon.co.jp', 'animeanime.jp', 'screenonline.jp',
            'thetv.jp', 'mantan-web.jp', 'realsound.jp',
        ]),
    ];
}
$params += [
    'from'     => date('Y-m-d', strtotime('-7 days')),
    'sortBy'   => 'publishedAt',
    'pageSize' => 60, // 似た記事をまとめると減るので、多めに取る
];

$ch = curl_init('https://newsapi.org/v2/everything?' . http_build_query($params));
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT        => 10,
    CURLOPT_HTTPHEADER     => ['X-Api-Key: ' . $apiKey, 'User-Agent: IndexCinema/1.0'],
]);
$body = curl_exec($ch);
$data = $body !== false ? json_decode($body, true) : null;

if (($data['status'] ?? '') !== 'ok') {
    // 詳しい理由はログにだけ残す（画面には出さない）
    error_log('NewsAPI error: ' . ($data['message'] ?? curl_error($ch) ?: 'unknown'));
    json_error(t('api.newsFailed'), 502);
}

/** 2つの記事が「同じニュース」っぽいか */
function is_similar_article(array $a, array $b): bool
{
    global $newsLang;
    if ($a['url'] === $b['url']) {
        return true;
    }
    // タイトルの書き出しが同じ（英語は1文字の情報が少ないので長めに比べる。8文字だと「Box Offi」で別の記事までまとまる）
    $head = $newsLang === 'en' ? 20 : 8;
    if (mb_substr($a['title'], 0, $head) === mb_substr($b['title'], 0, $head)) {
        return true;
    }
    // タイトル・説明文が 3 割以上似ている
    similar_text($a['title'], $b['title'], $titlePercent);
    if ($titlePercent > 30) {
        return true;
    }
    if ($a['description'] !== '' && $b['description'] !== '') {
        similar_text($a['description'], $b['description'], $descPercent);
        if ($descPercent > 30) {
            return true;
        }
    }
    return false;
}

$articles = [];
foreach ($data['articles'] ?? [] as $item) {
    if (count($articles) >= NEWS_COUNT) {
        break;
    }
    $article = [
        'source'      => ['name' => (string)($item['source']['name'] ?? '')],
        'title'       => (string)($item['title'] ?? ''),
        'description' => (string)($item['description'] ?? ''),
        'url'         => (string)($item['url'] ?? ''),
        'urlToImage'  => $item['urlToImage'] ?? null,
        'publishedAt' => (string)($item['publishedAt'] ?? ''),
    ];
    // リンク先が http(s) でない記事は使わない
    if ($article['title'] === '' || !preg_match('#^https?://#i', $article['url'])) {
        continue;
    }
    // 「〇〇[評価3.0] - …」は映画.com の一般ユーザーのレビューで、ニュースではないので外す
    if (preg_match('/\[評価[0-9.]+\]/u', $article['title'])) {
        continue;
    }
    foreach ($articles as $existing) {
        if (is_similar_article($article, $existing)) {
            continue 2;
        }
    }
    $articles[] = $article;
}

$json = json_encode(['status' => 'ok', 'totalResults' => count($articles), 'articles' => $articles], JSON_UNESCAPED_UNICODE);

// 記事が取れたときだけ保存する
if ($articles) {
    if (!is_dir(dirname($newsCacheFile))) {
        mkdir(dirname($newsCacheFile), 0775, true);
    }
    file_put_contents($newsCacheFile, $json, LOCK_EX);
}

header('X-Cache: MISS');
echo $json;
