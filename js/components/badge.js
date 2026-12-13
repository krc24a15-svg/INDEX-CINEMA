// =============================================================
// 「公開中」「公開予定」バッジ
// =============================================================

import { NOW_SHOWING_TITLES } from "../data/now-showing.js";

export const NOW_SHOWING_BADGE = '<div class="now-showing-badge">公開中</div>';
export const UPCOMING_BADGE = '<div class="upcoming-badge">公開予定</div>';

/** 再上映を表す言葉（「パプリカ 4Kリマスター版」の「4Kリマスター版」の部分） */
const RE_RELEASE_WORDS = /リマスター|リバイバル|再上映|復刻|特別上映|4K|IMAX/;

/**
 * 上映中リストに載っている作品か（タイトルの部分一致）
 *   映画のタイトルが、リストのタイトルを含む → 上映中（「劇場版 チェンソーマン レゼ篇」と「チェンソーマン レゼ篇」など）
 *   リストのタイトルが、映画のタイトルを含む → 余った部分が再上映の言葉のときだけ上映中
 *     「パプリカ 4Kリマスター版」→ パプリカは上映中
 *     「ズートピア2」→ 余りは「2」なので、前作の「ズートピア」は上映中にしない
 *   ※ 文字で比べる限り取り違えは残る。管理者ページで TMDB の映画番号（ID）で登録する形にすれば解消する
 */
export function isNowShowing(movie) {
    return NOW_SHOWING_TITLES.some(title =>
        movie.title.includes(title)
        || (title.includes(movie.title) && RE_RELEASE_WORDS.test(title.replace(movie.title, ""))));
}

/**
 * 公開日が未来 → 公開予定
 * 上映中リストにある → 公開中
 * どちらでもない → バッジなし
 */
export function movieBadgeHtml(movie) {
    if (!movie.release_date) return "";

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const releaseDate = new Date(movie.release_date);
    releaseDate.setHours(0, 0, 0, 0);

    if (releaseDate > today) return UPCOMING_BADGE;
    if (isNowShowing(movie)) return NOW_SHOWING_BADGE;
    return "";
}
