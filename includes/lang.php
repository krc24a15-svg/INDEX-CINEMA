<?php
/**
 * 表示言語と翻訳テキスト
 *
 * 言葉は言語ごとに 1 ファイル（lang/ja.json, lang/en.json …）にまとめてある。
 *   - "_meta"        : その言語の名前・TMDB に渡す言語コード・日付や数字の書き方（locale）
 *   - "menu.home" など : PHP で使う言葉（t('menu.home')）
 *   - "js.〇〇.〇〇"    : JavaScript で使う言葉（head.php がページに埋め込み、js/core/lang.js が読む）
 *   - {0} {1} …       : 数や名前を差し込む場所（t('search.title', $query)）
 *   - 〇〇.one / 〇〇.other : 数で形が変わる言葉（英語の 1 movie / 2 movies など。JS の Intl.PluralRules で選ぶ）。
 *                         数を数える言葉は、どの言語でも 〇〇.other を書く（形が変わらない日本語は .other だけ）
 *
 * 新しい言語を足すときは、lang/ にファイルを 1 つ置くだけでよい（ヘッダーの言語メニューにも自動で並ぶ）。
 * 訳がない言葉は、英語 → 日本語の順で代わりを探して出す（空欄にならないように）。
 */

const DEFAULT_LANG = 'ja';
/** 訳がないときに代わりに使う言語（この順に探す） */
const FALLBACK_LANGS = ['en', 'ja'];

/** lang/ にある言語の一覧 [コード => _meta]（日本語・英語を先頭に、あとはファイル名の順） */
function available_langs(): array
{
    static $langs = null;
    if ($langs === null) {
        $langs = [];
        $files = glob(__DIR__ . '/../lang/*.json') ?: [];
        usort($files, function ($a, $b) {
            $order = fn($f) => array_search(basename($f, '.json'), ['ja', 'en'], true);
            $oa = $order($a);
            $ob = $order($b);
            if ($oa !== false || $ob !== false) {
                return ($oa === false ? 99 : $oa) <=> ($ob === false ? 99 : $ob);
            }
            return strcmp($a, $b);
        });
        foreach ($files as $file) {
            $code = basename($file, '.json');
            // ファイル名は「ja」「en」「zh-TW」のような形だけ（クッキーの値でほかのファイルを読ませないため）
            if (!preg_match('/^[a-z]{2}(-[A-Z]{2})?$/', $code)) {
                continue;
            }
            $langs[$code] = lang_file($code)['_meta'] ?? ['name' => $code];
        }
    }
    return $langs;
}

/** 1 つの言語の辞書（読めなければ空） */
function lang_file(string $code): array
{
    static $cache = [];
    if (!isset($cache[$code])) {
        $json = @file_get_contents(__DIR__ . "/../lang/{$code}.json");
        $cache[$code] = is_string($json) ? (json_decode($json, true) ?: []) : [];
    }
    return $cache[$code];
}

/** 今の言語の辞書。訳のない言葉は FALLBACK_LANGS の言語で埋めてある */
function lang_texts(string $code): array
{
    static $merged = [];
    if (!isset($merged[$code])) {
        $texts = lang_file($code);
        foreach (FALLBACK_LANGS as $fallback) {
            foreach (lang_file($fallback) as $key => $value) {
                if (isset($texts[$key])) {
                    continue;
                }
                // 数で形が変わる言葉（〇〇.one / 〇〇.other）は、この言語に 〇〇.other があれば、
                // ほかの言語の 〇〇.one などを混ぜない（日本語の画面に英語の「1 movie」が出ないように）
                if (preg_match('/^(.+)\.(zero|one|two|few|many)$/', $key, $m) && isset($texts[$m[1] . '.other'])) {
                    continue;
                }
                $texts[$key] = $value;
            }
        }
        $merged[$code] = $texts;
    }
    return $merged[$code];
}

/** TMDB に渡してよい言語コードの一覧（ja-JP, en-US …）。API が受け付ける言語をこれに限る */
function tmdb_languages(): array
{
    return array_values(array_filter(array_column(available_langs(), 'tmdb')));
}

/** 表示する言語（JS の言語メニューがクッキー appLang に保存する。lang/ にない言語なら日本語） */
function current_lang(): string
{
    $code = $_COOKIE['appLang'] ?? DEFAULT_LANG;
    return is_string($code) && isset(available_langs()[$code]) ? $code : DEFAULT_LANG;
}

/**
 * 今の言語のテキスト（エスケープはしないので h() と組み合わせる）
 *   t('search.title', $query) … {0} に $query が入る
 */
function t(string $key, string|int|float ...$args): string
{
    global $lang;
    $text = lang_texts($lang ?? current_lang())[$key] ?? $key;
    if (!is_string($text)) {
        return $key;
    }
    foreach ($args as $i => $arg) {
        $text = str_replace('{' . $i . '}', (string) $arg, $text);
    }
    return $text;
}

/**
 * JavaScript に渡すもの（head.php が <script type="application/json" id="i18n"> に入れる）
 * PHP だけで使う言葉は送らず、"js." で始まる言葉と、言語の情報だけにする
 */
function i18n_for_js(string $code): array
{
    $texts = [];
    foreach (lang_texts($code) as $key => $value) {
        if (str_starts_with($key, 'js.')) {
            $texts[substr($key, 3)] = $value;
        }
    }
    $languages = [];
    foreach (available_langs() as $c => $meta) {
        $languages[] = ['code' => $c, 'name' => $meta['name'] ?? $c];
    }
    return [
        'lang'      => $code,
        'meta'      => lang_texts($code)['_meta'] ?? [],
        'languages' => $languages,
        'texts'     => $texts,
    ];
}
