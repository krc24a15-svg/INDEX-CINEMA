// =============================================================
// 見た映画の記録（「あなたへのおすすめ」に使う）
// =============================================================
// 詳細ページで見た映画を記録しておく。
//   ログイン中     → アカウント（DB）に記録する。別のパソコンやスマホでも同じ履歴になり、
//                    共用のパソコンで他の人の履歴が混ざることもない（api/record_view.php）
//   ログインなし   → このブラウザのクッキーに3日間だけ記録する

import { getJson, postJson } from "./api.js";

const COOKIE_NAME = "history";
const KEEP_DAYS = 3;
/** 古いものから捨てる（クッキーが大きくなりすぎないように） */
const MAX_ITEMS = 15; // api/record_view.php の VIEW_HISTORY_KEEP と同じ（おすすめが使う数）

/** クッキーの記録（古い順） */
function readCookie() {
    const match = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_NAME}=([^;]*)`));
    if (!match) return [];
    return decodeURIComponent(match[1]).split(",").filter(id => /^\d+$/.test(id));
}

function writeCookie(movieId) {
    // 同じ映画は1回だけ（もう一度見たら一番新しい位置に移す）
    const history = [...readCookie().filter(id => id !== movieId), movieId].slice(-MAX_ITEMS);
    const expires = new Date(Date.now() + KEEP_DAYS * 24 * 60 * 60 * 1000).toUTCString();
    document.cookie = `${COOKIE_NAME}=${encodeURIComponent(history.join(","))}; expires=${expires}; path=/; SameSite=Lax`;
}

/** 詳細ページを開いたときに呼ぶ */
export async function recordView(movieId) {
    const id = String(movieId);
    if (!/^\d+$/.test(id)) return;
    try {
        const res = await postJson("api/record_view.php", { movie_id: Number(id) });
        if (res.logged_in) return; // アカウントに記録できた
    } catch (e) {
        console.error("recordView:", e);
    }
    writeCookie(id);
}

/** 最近見た映画のID（新しい順・重なりなし） */
export async function getRecentViews() {
    try {
        const data = await getJson("api/get_view_history.php");
        if (data.logged_in) return data.history.map(Number);
    } catch (e) {
        console.error("getRecentViews:", e);
    }
    return [...new Set(readCookie().reverse())].map(Number);
}
