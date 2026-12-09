// =============================================================
// 閲覧履歴（「あなたへのおすすめ」に使う）
// =============================================================
// 詳細ページで見た映画のIDをクッキーに3日間ためておく。

const COOKIE_NAME = "history";
const KEEP_DAYS = 3;
/** 古いものから捨てる（クッキーが大きくなりすぎないように） */
const MAX_ITEMS = 30;

export function getViewHistory() {
    const match = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_NAME}=([^;]*)`));
    if (!match) return [];
    return decodeURIComponent(match[1]).split(",").filter(id => /^\d+$/.test(id));
}

export function recordView(movieId) {
    if (!/^\d+$/.test(String(movieId))) return;
    const history = [...getViewHistory(), String(movieId)].slice(-MAX_ITEMS);
    const expires = new Date(Date.now() + KEEP_DAYS * 24 * 60 * 60 * 1000).toUTCString();
    document.cookie = `${COOKIE_NAME}=${encodeURIComponent(history.join(","))}; expires=${expires}; path=/; SameSite=Lax`;
}
