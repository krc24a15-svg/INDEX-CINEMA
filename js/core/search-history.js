// =============================================================
// 検索履歴（この端末のブラウザにだけ保存する。サーバーには送らない）
// =============================================================
// ヘッダーの検索欄（js/layout/header.js）で表示し、
// 検索結果のページ（js/pages/search.js）を開いたときに保存する。
// どこから検索しても（ヘッダー・ページの中の検索欄・キーワードランキング）履歴に残るよう、
// 保存は検索結果のページを開いたときにまとめて行う。

const HISTORY_KEY = "searchHistory";
const HISTORY_MAX = 10;

export function readSearchHistory() {
    try {
        const history = JSON.parse(localStorage.getItem(HISTORY_KEY));
        return Array.isArray(history) ? history.filter(item => typeof item === "string") : [];
    } catch {
        return [];
    }
}

function writeSearchHistory(history) {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, HISTORY_MAX)));
}

/** いちばん新しい検索として先頭に入れる（同じ言葉が前にあれば消してから） */
export function saveSearchHistory(query) {
    if (!query) return;
    writeSearchHistory([query, ...readSearchHistory().filter(item => item !== query)]);
}

export function removeSearchHistory(query) {
    writeSearchHistory(readSearchHistory().filter(item => item !== query));
}
