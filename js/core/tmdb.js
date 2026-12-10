// =============================================================
// TMDB（映画データベース）の呼び出し
// =============================================================
// APIキーはブラウザに置かず、必ず自分のサーバー（api/tmdb.php）を中継する。
// 中継側で「使ってよいAPIの一覧」「回数制限」「キャッシュ」をかけている。

import { apiLang } from "./lang.js";

const IMAGE_BASE = "https://image.tmdb.org/t/p";
// ポスターがないときの画像。外部サービスに頼らず自分のサイトに置く（tools/generate-images.js で作成）
export const NO_POSTER = "images/no-poster.svg";

/**
 * TMDB のデータを取ってくる
 *   await tmdb("/movie/550", { language: "ja-JP" })
 * 失敗したとき（回数制限・通信エラーなど）は例外を投げるので、呼ぶ側で try/catch する。
 */
export async function tmdb(path, params = {}) {
    const query = new URLSearchParams({ path });
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) query.set(key, value);
    }
    const res = await fetch(`api/tmdb.php?${query}`);
    if (!res.ok) throw new Error(`TMDB ${path}: ${res.status}`);
    return res.json();
}

/** 画像のURL（path がなければ fallback） */
export function imageUrl(path, size = "w300", fallback = NO_POSTER) {
    return path ? `${IMAGE_BASE}/${size}${path}` : fallback;
}

/** 成人向けを除く */
export function withoutAdult(movies) {
    return (movies || []).filter(m => !m.adult);
}

/**
 * タイトルで検索して、一番それらしい1件を返す（見つからなければ null）
 * 上映中リストや興行収入ランキングなど「タイトルしか持っていないデータ」を映画情報に変えるのに使う。
 */
export async function findMovieByTitle(title, language = "ja-JP") {
    try {
        const data = await tmdb("/search/movie", { language, query: title, page: 1 });
        return data.results?.[0] ?? null;
    } catch (e) {
        console.error(`Failed to fetch ${title}`, e);
        return null;
    }
}

/** 複数タイトルをまとめて検索（見つからなかったものは除く。順番は元のまま） */
export async function findMoviesByTitles(titles, language = "ja-JP") {
    const results = await Promise.all(titles.map(title => findMovieByTitle(title, language)));
    return results.filter(Boolean);
}

/** よく使う「今の言語」のパラメータ */
export function langParam() {
    return { language: apiLang() };
}
