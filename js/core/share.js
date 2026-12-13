// =============================================================
// シェアの共通部品
// =============================================================
// メニューのシェア画面（js/components/share-dialog.js）と、
// 詳細ページのシェアボタン（js/pages/detail/）の両方で使う。

import { pickLang } from "./lang.js";
import { SHARE_TEMPLATES } from "../data/share-templates.js";

/** 各SNSの投稿画面のURL（文章とリンクを渡す） */
export const SHARE_SERVICES = [
    { name: "X", icon: "fa-brands fa-x-twitter", className: "share-x",
        href: (text, url) => `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}` },
    // Facebook はほかのサイトから文章を渡せない（リンクだけ）
    { name: "Facebook", icon: "fa-brands fa-facebook", className: "share-facebook",
        href: (_text, url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
    { name: "LINE", icon: "fa-brands fa-line", className: "share-line",
        href: (text, url) => `https://line.me/R/share?text=${encodeURIComponent(`${text}\n${url}`)}` },
];

/** テンプレート（js/data/share-templates.js）の {title} を題名に置き換えた文章 */
export function shareText(type, title) {
    return pickLang(SHARE_TEMPLATES[type]).replaceAll("{title}", title);
}

/** スマホ本体の共有メニューが使えるか（指で操作する画面で、ブラウザが対応しているとき） */
export function canUseNativeShare() {
    return typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches;
}

/** スマホ本体の共有メニューを開く（自分で閉じたときは何もしない）。共有できたら true */
export async function shareWithDevice({ title, text, url }) {
    try {
        await navigator.share({ title, text, url });
        return true;
    } catch (e) {
        if (e.name !== "AbortError") console.error(e);
        return false;
    }
}

/** 文字をコピーする。できたら true */
export async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        return false;
    }
}
