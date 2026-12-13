// =============================================================
// 「公開中」「公開予定」バッジ
// =============================================================
// 公開中かどうかは、サーバーが自動で判定した上映中の映画（js/core/now-showing.js）の
// 「映画の番号（ID）」で決める。
// 以前は手作りのタイトル一覧と文字で比べていたため、
// 「ズートピア2」が上映中だと前作の「ズートピア」まで公開中になる取り違えがあった。

import { getNowShowing } from "../core/now-showing.js";
import { pickLang } from "../core/lang.js";

// 言語はページを開いている間は変わらない（切り替えると再読み込みする）ので、最初に1回だけ決める
export const NOW_SHOWING_BADGE = `<div class="now-showing-badge">${pickLang({ ja: "公開中", en: "Now Showing" })}</div>`;
export const UPCOMING_BADGE = `<div class="upcoming-badge">${pickLang({ ja: "公開予定", en: "Coming Soon" })}</div>`;

/** 上映中の映画ID（届くまでは空） */
let nowShowingIds = new Set();

// ページを開いたらすぐ読み込み始める。
// 届く前に表示されたカードには、届いた時点でバッジを付け直す。
getNowShowing()
    .then(data => {
        nowShowingIds = data.ids;
        addMissingBadges();
    })
    .catch(e => console.warn("Now showing load error", e));

/** バッジを自動で決めたカード（data-auto-badge）のうち、上映中なのにバッジがないものに付ける */
function addMissingBadges() {
    document.querySelectorAll("[data-auto-badge][data-id]").forEach(card => {
        if (card.querySelector(".now-showing-badge, .upcoming-badge")) return;
        if (nowShowingIds.has(Number(card.dataset.id))) {
            card.insertAdjacentHTML("afterbegin", NOW_SHOWING_BADGE);
        }
    });
}

/** 今、日本の映画館で上映中の作品か */
export function isNowShowing(movie) {
    return nowShowingIds.has(movie.id);
}

/**
 * 公開日が未来 → 公開予定
 * 上映中 → 公開中
 * どちらでもない → バッジなし
 */
export function movieBadgeHtml(movie) {
    if (!movie.release_date) return isNowShowing(movie) ? NOW_SHOWING_BADGE : "";

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const releaseDate = new Date(movie.release_date);
    releaseDate.setHours(0, 0, 0, 0);

    if (releaseDate > today) return UPCOMING_BADGE;
    if (isNowShowing(movie)) return NOW_SHOWING_BADGE;
    return "";
}
