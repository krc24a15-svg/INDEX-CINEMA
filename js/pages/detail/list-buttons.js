// =============================================================
// 詳細ページ：「お気に入り」「後で見る」ボタン
// =============================================================
// 2つのボタンは「確認するAPI」「追加するAPI」「外すAPI」と見た目が違うだけなので、
// 設定（LIST_BUTTONS）を変えて同じ仕組みで動かす。

import { getJson, postJson } from "../../core/api.js";
import { goToLogin } from "../../core/utils.js";

const HEART = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" class="fav-icon"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
const BOOKMARK_FILLED = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z"/></svg>';
const BOOKMARK_OUTLINE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2zm0 15l-5-2.18L7 18V5h10v13z"/></svg>';

const LIST_BUTTONS = {
    favorite: {
        buttonId: "favoriteBtn",
        check: "api/check_favorite.php",
        statusKey: "is_favorite",
        add: "api/add_favorite.php",
        remove: "api/remove_favorite.php",
        guestHtml: t => t.loginToFav,
        html: (on, t) => `${HEART} ${on ? t.favorited : t.addToFav}`,
    },
    watchLater: {
        buttonId: "watchLaterBtn",
        check: "api/check_watch_later.php",
        statusKey: "is_watch_later",
        add: "api/add_watch_later.php",
        remove: "api/remove_watch_later.php",
        guestHtml: t => `⏳ ${t.loginToWatchLater}`,
        html: (on, t) => `<span class="watchlater-icon">${on ? BOOKMARK_FILLED : BOOKMARK_OUTLINE}</span> ${on ? t.added : t.watchLater}`,
    },
};

/**
 * @param {"favorite"|"watchLater"} type
 * @param {number} movieId
 * @param {object} t detailTexts()
 */
export async function initListButton(type, movieId, t) {
    const config = LIST_BUTTONS[type];
    const btn = document.getElementById(config.buttonId);
    if (!btn) return;

    const show = on => {
        btn.classList.toggle("active", on);
        btn.innerHTML = config.html(on, t);
    };

    let status;
    try {
        const data = await getJson(`${config.check}?movie_id=${movieId}`);
        if (!data.logged_in) {
            btn.innerHTML = config.guestHtml(t);
            btn.classList.add("guest-notify");
            btn.addEventListener("click", goToLogin);
            return;
        }
        status = Boolean(data[config.statusKey]);
    } catch (e) {
        console.error(`${type} check error:`, e);
        return;
    }

    show(status);
    let busy = false;
    btn.addEventListener("click", async () => {
        if (busy) return;
        busy = true;
        const next = !status;
        show(next); // 先に見た目を変えて、失敗したら戻す
        try {
            const data = await postJson(status ? config.remove : config.add, { movie_id: movieId });
            if (data.success) {
                status = next;
            } else {
                show(status);
                alert(`${t.error}: ${data.message}`);
            }
        } catch (e) {
            show(status);
            alert(t.commError);
        } finally {
            busy = false;
        }
    });
}
