// =============================================================
// 表示言語（日本語 / English）
// =============================================================
// PHP はクッキー、JS は localStorage を見ているので、変えるときは両方そろえる。

export function getLang() {
    return localStorage.getItem("appLang") === "en" ? "en" : "ja";
}

export function isEnglish() {
    return getLang() === "en";
}

/** TMDB に渡す言語コード */
export function apiLang() {
    return isEnglish() ? "en-US" : "ja-JP";
}

/** { ja: {...}, en: {...} } から今の言語の方を選ぶ */
export function pickLang(texts) {
    return texts[getLang()];
}

export function setLang(lang) {
    localStorage.setItem("appLang", lang);
    document.cookie = `appLang=${lang}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
}

/** 以前の版で localStorage だけに保存された設定をクッキーへ移す（1回だけ再読み込み） */
export function syncLangCookie() {
    const stored = localStorage.getItem("appLang");
    const cookie = (document.cookie.match(/(?:^|; )appLang=([^;]*)/) || [])[1];
    if (stored && stored !== (cookie || "ja")) {
        setLang(stored);
        location.reload();
    }
}
