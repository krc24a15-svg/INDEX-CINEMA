// =============================================================
// どのページでも使う小さな道具
// =============================================================

/**
 * HTMLエスケープ（XSS対策）
 * innerHTML に外部のデータ（映画タイトル・ユーザー名・検索語など）を入れるときは必ず通す。
 * < > & " ' を文字として表示される形に変換し、HTMLやスクリプトとして解釈されないようにする。
 */
export function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    })[ch]);
}

import { pickLang } from "./lang.js";

/** 日付などがわからないときの言葉 */
function unknownText() {
    return pickLang({ ja: "不明", en: "Unknown" });
}

/** http/https のURLだけ通す（javascript: などを防ぐ） */
export function safeUrl(url, fallback = "") {
    return /^https?:\/\//i.test(String(url ?? "")) ? url : fallback;
}

/** ひらがな → カタカナ（「ととろ」で「トトロ」を探せるようにする） */
export function hiraToKata(str) {
    return str.replace(/[ぁ-ゖ]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 0x60));
}

/** "2024-07-19" → "2024/7/19"（日付がなければ「不明」/ Unknown） */
export function formatSlashDate(dateText) {
    if (!dateText) return unknownText();
    const d = new Date(dateText);
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}

/** "2024-07-19" → "2024"（日付がなければ fallback。省略すると「不明」/ Unknown） */
export function yearOf(dateText, fallback = unknownText()) {
    return dateText ? dateText.split("-")[0] : fallback;
}

/** Date → "2024-07-19"（TMDBの日付指定用） */
export function toIsoDate(date) {
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${m}-${d}`;
}

/** 配列をランダムに並べ替えた新しい配列を返す（Fisher-Yates） */
export function shuffle(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

/** id の要素があれば文字を入れる（なければ何もしない） */
export function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}

/** 戻ってこられるように、今のページを redirect に付けてログイン画面へ */
export function goToLogin() {
    location.href = `login_register.php?redirect=${encodeURIComponent(location.href)}`;
}
