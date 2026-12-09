// =============================================================
// 「公開中」「公開予定」バッジ
// =============================================================

import { NOW_SHOWING_TITLES } from "../data/now-showing.js";

export const NOW_SHOWING_BADGE = '<div class="now-showing-badge">公開中</div>';
export const UPCOMING_BADGE = '<div class="upcoming-badge">公開予定</div>';

/** 上映中リストに載っている作品か（「〜 4Kリマスター版」などもあるので部分一致） */
export function isNowShowing(movie) {
    return NOW_SHOWING_TITLES.some(title => movie.title.includes(title) || title.includes(movie.title));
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
