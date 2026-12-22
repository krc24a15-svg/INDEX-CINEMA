// =============================================================
// 表示言語と翻訳テキスト
// =============================================================
// 言葉は言語ごとに 1 ファイル（lang/ja.json, lang/en.json …）にまとめてある。
// PHP（partials/head.php）が、今の言語の辞書のうち JS で使う言葉を
// <script type="application/json" id="i18n"> としてページに埋め込むので、ここではそれを読むだけ。
// （訳のない言葉は、PHP の側で英語 → 日本語の順に埋めてある）
//
// 使い方:
//   const t = section("search");   … 辞書の "js.search.〇〇" をまとめて取る
//   t.noResults                    … ふつうの言葉は文字のまま
//   t.title(query)                 … {0} {1} のある言葉は、差し込む値を渡す関数になる
//   t.count(5)                     … 〇〇.one / 〇〇.other のある言葉は、数で形を選ぶ（1 movie / 5 movies）
//   text("badge.upcoming")         … 1 つだけ取るとき
//
// 言語は、PHP が見るクッキー appLang と、JS が見る localStorage の両方に保存する。

const data = readData();
const LANG = data.lang || "ja";
const META = data.meta || {};
const TEXTS = data.texts || {};

function readData() {
    try {
        return JSON.parse(document.getElementById("i18n")?.textContent || "{}");
    } catch {
        return {};
    }
}

/** 今の言語のコード（ja, en …） */
export function getLang() {
    return LANG;
}

/** 日本語で表示しているか（邦題・円の書き方など、日本向けのデータを使うかどうかに使う） */
export function isJapanese() {
    return LANG === "ja";
}

/** TMDB に渡す言語コード（ja-JP, en-US …） */
export function apiLang() {
    return META.tmdb || "en-US";
}

/** 日付や数字の書き方（Intl に渡す。ja-JP, en-US …） */
export function locale() {
    return META.locale || LANG;
}

/** 選べる言語の一覧 [{ code, name }]（lang/ にあるファイル） */
export function languages() {
    return data.languages || [{ code: LANG, name: LANG }];
}

/** {0} {1} … を値に置き換える */
export function format(template, args) {
    return template.replace(/\{(\d+)\}/g, (match, i) => (i < args.length ? String(args[i]) : match));
}

const PLURAL_FORMS = ["zero", "one", "two", "few", "many", "other"];
const pluralRules = new Intl.PluralRules(locale());

/** 辞書の 1 つの言葉（なければキーをそのまま返す。抜けに気づけるように） */
export function text(key, ...args) {
    const value = TEXTS[key];
    if (typeof value !== "string") return key;
    return args.length ? format(value, args) : value;
}

/**
 * 辞書の "js.<prefix>.〇〇" をまとめてオブジェクトにする
 *   "js.genreMovies.sorts.popular" → section("genreMovies").sorts.popular
 */
export function section(prefix) {
    const result = {};
    const plurals = new Map(); // "count" → { one: "...", other: "..." }
    for (const [key, value] of Object.entries(TEXTS)) {
        if (!key.startsWith(prefix + ".")) continue;
        const parts = key.slice(prefix.length + 1).split(".");
        const last = parts[parts.length - 1];
        // 〇〇.one / 〇〇.other … 数で形が変わる言葉
        if (parts.length > 1 && PLURAL_FORMS.includes(last) && `${prefix}.${parts.slice(0, -1).join(".")}.other` in TEXTS) {
            const name = parts.slice(0, -1).join(".");
            if (!plurals.has(name)) plurals.set(name, {});
            plurals.get(name)[last] = value;
            continue;
        }
        setPath(result, parts, /\{\d+\}/.test(value) ? (...args) => format(value, args) : value);
    }
    // 数で形を選ぶ関数（同じ名前のふつうの言葉より優先する）
    for (const [name, forms] of plurals) {
        setPath(result, name.split("."), (n, ...rest) => format(forms[pluralRules.select(n)] ?? forms.other, [n, ...rest]));
    }
    return result;
}

function setPath(target, parts, value) {
    let node = target;
    for (const part of parts.slice(0, -1)) {
        if (typeof node[part] !== "object" || node[part] === null) node[part] = {};
        node = node[part];
    }
    node[parts[parts.length - 1]] = value;
}

export function setLang(lang) {
    localStorage.setItem("appLang", lang);
    document.cookie = `appLang=${lang}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
}

/**
 * 以前の版で localStorage だけに保存された設定をクッキーへ移す（1回だけ再読み込み）。
 * PHP が使っている言語（LANG）と違い、しかもその言語が選べるときだけ。
 */
export function syncLangCookie() {
    const stored = localStorage.getItem("appLang");
    const cookie = (document.cookie.match(/(?:^|; )appLang=([^;]*)/) || [])[1];
    if (stored && !cookie && stored !== LANG && languages().some(l => l.code === stored)) {
        setLang(stored);
        location.reload();
    }
}
