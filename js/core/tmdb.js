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

/** 1回の問い合わせURLの長さの目安（Apache の上限 約8000文字より余裕をもたせる） */
const MAX_QUERY_LENGTH = 6000;

/**
 * タイトルの一覧で検索して、それぞれ一番それらしい1件を返す
 * 上映中リストや興行収入ランキングなど「タイトルしか持っていないデータ」を映画情報に変えるのに使う。
 *   戻り値は titles と同じ順番・同じ数。見つからなかったところは null。
 *
 * 1件ずつ検索すると、ブラウザの「同時に6件まで」の決まりで順番待ちになり遅い。
 * そこでサーバー（api/find_movies.php）にまとめて頼み、サーバー側で同時に検索してもらう。
 * 日本語のタイトルはURLの中で長くなるので、長くなりすぎる分だけ何回かに分けて同時に送る。
 */
export async function searchMoviesByTitles(titles, language = "ja-JP") {
    const chunks = [];
    let current = new URLSearchParams({ language });
    let count = 0;
    for (const title of titles) {
        const next = new URLSearchParams(current);
        next.append("titles[]", title);
        if (count > 0 && next.toString().length > MAX_QUERY_LENGTH) {
            chunks.push(current);
            current = new URLSearchParams({ language });
            current.append("titles[]", title);
            count = 1;
        } else {
            current = next;
            count++;
        }
    }
    if (count > 0) chunks.push(current);

    const results = await Promise.all(chunks.map(async (query, index) => {
        const size = query.getAll("titles[]").length;
        try {
            const res = await fetch(`api/find_movies.php?${query}`);
            if (!res.ok) throw new Error(`find_movies: ${res.status}`);
            return (await res.json()).movies;
        } catch (e) {
            console.error(`Failed to search titles (group ${index + 1})`, e);
            return Array(size).fill(null); // このまとまりだけ「見つからなかった」扱いにする
        }
    }));
    return results.flat();
}

/**
 * 映画の番号（ID）の一覧から、それぞれの詳しい情報をまとめて取る（順番・数は ids と同じ。取れなければ null）
 * 1件ずつ取るとブラウザの「同時に6件まで」で順番待ちになるので、サーバー（api/movie_details.php）にまとめて頼む。
 */
export async function getMovieDetails(ids, language = apiLang()) {
    const query = new URLSearchParams({ language });
    ids.forEach(id => query.append("ids[]", id));
    const res = await fetch(`api/movie_details.php?${query}`);
    if (!res.ok) throw new Error(`movie_details: ${res.status}`);
    return (await res.json()).movies;
}

/** 複数タイトルをまとめて検索（見つからなかったものは除く。順番は元のまま） */
export async function findMoviesByTitles(titles, language = "ja-JP") {
    return (await searchMoviesByTitles(titles, language)).filter(Boolean);
}

/** よく使う「今の言語」のパラメータ */
export function langParam() {
    return { language: apiLang() };
}
