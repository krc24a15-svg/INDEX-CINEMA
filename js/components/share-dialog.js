// =============================================================
// シェア画面（メニューの「このサイトをシェア」・詳細ページの「シェアする」で共通）
// =============================================================
//   openShareDialog({ type: "movie", title: "ダークナイト", url, image })
//
//   ・投稿する文章はテンプレート（js/data/share-templates.js）から作り、入力欄で書き換えられる
//   ・X / LINE / Facebook の投稿画面を開く・リンクをコピーする
//   ・スマホでは「その他のアプリ」で、スマホ本体の共有メニュー（Instagram など）も使える
//
// 画面の枠はブラウザに最初からある <dialog> を使う。
// Esc で閉じる・後ろのページを操作できなくする、といった動きをブラウザが正しく用意してくれる。

import { pickLang } from "../core/lang.js";
import { SHARE_TEMPLATES } from "../data/share-templates.js";

const t = pickLang({
    ja: {
        heading: "シェアする", close: "閉じる", textLabel: "投稿する文章（書き換えられます）",
        copy: "リンクをコピー", copied: "リンクをコピーしました。", copyFailed: "コピーできませんでした。選んだ状態のリンクを Ctrl+C（スマホは長押し）でコピーしてください。", urlLabel: "シェアするリンク",
        more: "その他のアプリ", facebookNote: "Facebook にはリンクだけが付きます（文章は投稿画面で入力します）。",
    },
    en: {
        heading: "Share", close: "Close", textLabel: "Message (you can edit it)",
        copy: "Copy link", copied: "Link copied.", copyFailed: "Could not copy. The link is selected: press Ctrl+C (or long-press on a phone).", urlLabel: "Link to share",
        more: "More apps", facebookNote: "Facebook only receives the link (type your message on Facebook).",
    },
});

/** 各SNSの投稿画面のURL（文章とリンクを渡す） */
const SERVICES = [
    { name: "X", icon: "fa-brands fa-x-twitter", className: "share-x",
        href: (text, url) => `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}` },
    { name: "LINE", icon: "fa-brands fa-line", className: "share-line",
        href: (text, url) => `https://line.me/R/share?text=${encodeURIComponent(`${text}\n${url}`)}` },
    // Facebook はほかのサイトから文章を渡せない（リンクだけ）
    { name: "Facebook", icon: "fa-brands fa-facebook", className: "share-facebook",
        href: (_text, url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
];

/** スマホ本体の共有メニューが使えるか（指で操作する画面で、ブラウザが対応しているとき） */
const canUseNativeShare = () => typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches;

let dialog = null;
let parts = null;
let current = null;
let opener = null;

/** テンプレートの {title} を題名に置き換える */
function fillTemplate(type, title) {
    return pickLang(SHARE_TEMPLATES[type]).replaceAll("{title}", title);
}

function element(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
}

/** 画面の部品を1回だけ作る（2回目からは中身だけ入れ替える） */
function build() {
    dialog = element("dialog", "share-dialog");
    dialog.setAttribute("aria-labelledby", "shareDialogTitle");
    const inner = element("div", "share-dialog-inner");

    const head = element("div", "share-head");
    const heading = element("h2", "", t.heading);
    heading.id = "shareDialogTitle";
    const close = element("button", "share-close");
    close.type = "button";
    close.setAttribute("aria-label", t.close);
    close.innerHTML = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';
    close.addEventListener("click", () => dialog.close());
    head.append(heading, close);

    // 何をシェアするか（ポスター・題名・リンク）
    const target = element("div", "share-target");
    const image = element("img", "share-target-image");
    image.alt = "";
    const targetText = element("div", "share-target-text");
    const title = element("p", "share-target-title");
    // リンクは読み取り専用の入力欄にする（コピーに失敗したとき、ここを選んで自分でコピーできる）
    const url = element("input", "share-target-url");
    url.type = "text";
    url.readOnly = true;
    url.setAttribute("aria-label", t.urlLabel);
    url.addEventListener("focus", () => url.select());
    targetText.append(title, url);
    target.append(image, targetText);

    const label = element("label", "share-label", t.textLabel);
    label.htmlFor = "shareText";
    const textarea = element("textarea", "share-text");
    textarea.id = "shareText";
    textarea.rows = 3;
    textarea.addEventListener("input", updateLinks);

    const buttons = element("div", "share-buttons");
    const links = SERVICES.map(service => {
        const a = element("a", `share-btn ${service.className}`);
        a.target = "_blank";
        a.rel = "noopener";
        a.innerHTML = `<i class="${service.icon}" aria-hidden="true"></i>`;
        a.append(element("span", "", service.name));
        a.addEventListener("click", () => dialog.close());
        buttons.appendChild(a);
        return a;
    });
    const copy = element("button", "share-btn share-copy");
    copy.type = "button";
    copy.innerHTML = '<i class="fa-solid fa-link" aria-hidden="true"></i>';
    copy.append(element("span", "", t.copy));
    copy.addEventListener("click", copyLink);
    const more = element("button", "share-btn share-more");
    more.type = "button";
    more.innerHTML = '<i class="fa-solid fa-share-nodes" aria-hidden="true"></i>';
    more.append(element("span", "", t.more));
    more.addEventListener("click", shareWithDevice);
    buttons.append(copy, more);

    const note = element("p", "share-note", t.facebookNote);
    // コピーできたかなどのお知らせ。role="status" で読み上げソフトにも伝わる
    const status = element("p", "share-status");
    status.setAttribute("role", "status");

    inner.append(head, target, label, textarea, buttons, note, status);
    dialog.appendChild(inner);
    // 画面の外側（暗いところ）をクリックしたら閉じる
    dialog.addEventListener("click", e => {
        if (e.target === dialog) dialog.close();
    });
    // 閉じたら、開いたボタンにフォーカスを戻す
    dialog.addEventListener("close", () => opener?.focus());
    document.body.appendChild(dialog);
    parts = { image, title, url, textarea, links, more, status };
}

/** 入力欄の文章が変わったら、各SNSのリンクも作り直す */
function updateLinks() {
    const text = parts.textarea.value;
    SERVICES.forEach((service, i) => {
        parts.links[i].href = service.href(text, current.url);
    });
}

async function copyLink() {
    try {
        await navigator.clipboard.writeText(current.url);
        parts.status.textContent = t.copied;
    } catch {
        parts.status.textContent = t.copyFailed;
        parts.url.focus(); // リンク全体を選んだ状態にする
    }
}

async function shareWithDevice() {
    try {
        await navigator.share({ title: current.title, text: parts.textarea.value, url: current.url });
        dialog.close();
    } catch (e) {
        // 共有メニューを自分で閉じたとき（AbortError）は何も言わない
        if (e.name !== "AbortError") console.error(e);
    }
}

/**
 * @param {object} options
 *   type  : "movie" | "site"（テンプレートの種類）
 *   title : 表示する題名
 *   url   : シェアするリンク
 *   image : 小さく出す画像（なければ出さない）
 */
export function openShareDialog({ type, title, url, image = "" }) {
    if (!dialog) build();
    current = { title, url };
    opener = document.activeElement;
    parts.image.hidden = !image;
    if (image) parts.image.src = image;
    parts.title.textContent = title;
    parts.url.value = url;
    parts.textarea.value = fillTemplate(type, title);
    parts.status.textContent = "";
    parts.more.hidden = !canUseNativeShare();
    updateLinks();
    dialog.showModal();
}
