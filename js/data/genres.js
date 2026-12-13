// =============================================================
// ジャンル
// =============================================================

import { tmdb } from "../core/tmdb.js";
import { apiLang, getLang } from "../core/lang.js";

/** TMDB の日本語ジャンル名のうち、不自然な訳を直す */
const GENRE_NAME_FIXES = {
    "サイエンスフィクション": "SF",
    "西洋": "西部劇",
    "履歴": "歴史",
    "謎": "ミステリー",
    "冒険": "アドベンチャー",
    "空想": "ファンタジー",
};

export function genreDisplayName(name) {
    return GENRE_NAME_FIXES[name] || name;
}

/**
 * 映画のジャンル一覧（今の言語の名前で、あいうえお順・ABC順）
 * @returns {Promise<{ id: number, name: string }[]>}
 */
export async function fetchMovieGenres() {
    const data = await tmdb("/genre/movie/list", { language: apiLang() });
    return data.genres
        .map(g => ({ id: g.id, name: genreDisplayName(g.name) }))
        .sort((a, b) => a.name.localeCompare(b.name, getLang()));
}

/** TMDB の映画ジャンルID（「あなたへのおすすめ」で好みのジャンルを数えるのに使う） */
export const MOVIE_GENRE_IDS = [
    28,    // アクション
    12,    // アドベンチャー
    16,    // アニメーション
    35,    // コメディ
    878,   // SF
    53,    // スリラー
    10770, // テレビ映画
    99,    // ドキュメンタリー
    18,    // ドラマ
    10751, // ファミリー
    14,    // ファンタジー
    27,    // ホラー
    10749, // ロマンス
    10402, // 音楽
    37,    // 西部劇
    10752, // 戦争
    9648,  // ミステリー
    80,    // 犯罪
    36,    // 歴史
];
