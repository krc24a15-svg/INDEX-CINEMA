// =============================================================
// 条件で探すページの URL（genres.php と genre-movies.php で共通）
// =============================================================
//   genre-movies.php?genreId=28&genreId2=878&theme=10854,12377&provider=8,9
//                   &origin=jp&decade=1990&runtime=u120&rating=7&sort=popular&page=1
//
// 選ぶページ（genres.php）で選ぶもの … ジャンル（最大3つ）・テーマ（最大3つ）・配信サービス（いくつでも）
// 結果のページで変えるもの         … 並べ方・邦画洋画・年代・上映時間・評価・ページ
//
// ジャンル名は URL に入れない（番号から毎回 TMDB の名前を引く）。
// 名前を入れると、英語表示でも日本語の名前が出たり、URL を書き換えて好きな文字を見出しに出せたりするため。
// テーマ・配信サービスも、一覧（js/data/themes.js・providers.js）にある番号だけを受け付ける。

import { THEME_KEYS } from "../data/themes.js";
import { PROVIDER_NAMES } from "../data/providers.js";

const GENRE_KEYS = ["genreId", "genreId2", "genreId3"];
export const MAX_GENRES = GENRE_KEYS.length;
export const MAX_THEMES = 3;

/** 結果のページで変えるもの（選ぶページでは触らず、そのまま持ち回る） */
const RESULT_KEYS = ["sort", "origin", "decade", "runtime", "rating"];

/** 「1,2,3」→ 一覧にある番号だけ [1, 2, 3] */
function idList(value, allowed, max = Infinity) {
    return [...new Set((value || "").split(",").map(Number))].filter(id => allowed.has(id)).slice(0, max);
}

/** URL から、選んだ条件を取り出す（形の正しくないものは無視する） */
export function conditionsFromUrl(params) {
    return {
        genreIds: GENRE_KEYS
            .map(key => params.get(key))
            .filter(id => id && /^\d{1,9}$/.test(id))
            .map(Number),
        themeIds: idList(params.get("theme"), THEME_KEYS, MAX_THEMES),
        providerIds: idList(params.get("provider"), PROVIDER_NAMES),
    };
}

/** 選んだ条件 → URL の「?」以降。extra は結果のページの並べ方・絞り込み */
export function conditionQuery({ genreIds = [], themeIds = [], providerIds = [] }, extra = new URLSearchParams()) {
    const params = new URLSearchParams();
    genreIds.slice(0, MAX_GENRES).forEach((id, i) => params.set(GENRE_KEYS[i], id));
    if (themeIds.length) params.set("theme", themeIds.join(","));
    if (providerIds.length) params.set("provider", providerIds.join(","));
    for (const key of RESULT_KEYS) {
        if (extra.get(key)) params.set(key, extra.get(key));
    }
    return params;
}

/** 条件に合う映画の一覧のページ（current は今の URL。並べ方・絞り込みを引き継ぐ） */
export function resultsUrl(conditions, current = new URLSearchParams()) {
    return `genre-movies.php?${conditionQuery(conditions, current)}`;
}
