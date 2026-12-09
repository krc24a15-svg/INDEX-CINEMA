// =============================================================
// ログイン中のユーザーの「お気に入り」「後で見る」
// =============================================================
// 映画カードにハートや印を付けるために、映画IDの一覧を取ってくる。
// 1ページの中で何度も呼ばれるので、最初の1回の結果を使い回す。

import { getJson } from "./api.js";

let cache = null;

async function fetchIds(url, key) {
    try {
        const data = await getJson(url);
        return data.logged_in && data[key] ? data[key].map(Number) : [];
    } catch (e) {
        console.error(`Failed to fetch ${key}:`, e);
        return [];
    }
}

/** { favorites: [映画ID...], watchLater: [映画ID...] }（未ログインなら空） */
export function getUserLists() {
    if (!cache) {
        cache = Promise.all([
            fetchIds("api/get_favorites.php", "favorites"),
            fetchIds("api/get_watch_later.php", "watch_later"),
        ]).then(([favorites, watchLater]) => ({ favorites, watchLater }));
    }
    return cache;
}
