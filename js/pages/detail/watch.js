// =============================================================
// 詳細ページ：「映画を見る」→ 日本で見られる配信サービスの画面
// =============================================================
// TMDB の配信情報（watch/providers、データ元は JustWatch）の日本（JP）の分を
//   見放題・無料・広告付き無料・レンタル・購入 に分けてロゴ付きで出す。
// 各サービスを押すと、そのサービスでこの映画を検索するページを開く。
// 日本の配信情報がない映画は、主なサービスの検索リンクだけを出す（以前の画面と同じ）。

import { imageUrl } from "../../core/tmdb.js";

/** サービス名（TMDB の provider_name）→ そのサービスの検索ページ */
const SEARCH_PAGES = [
    { match: /netflix/i, name: "Netflix", url: q => `https://www.netflix.com/search?q=${q}` },
    { match: /amazon|prime video/i, name: "Prime Video", url: q => `https://www.amazon.co.jp/s?k=${q}&i=instant-video` },
    { match: /hulu/i, name: "Hulu", url: q => `https://www.hulu.jp/search?q=${q}` },
    { match: /u-?next/i, name: "U-NEXT", url: q => `https://video.unext.jp/freeword?query=${q}` },
    { match: /disney/i, name: "Disney+", url: q => `https://www.google.com/search?q=${q}+Disney%2B` },
    { match: /\bfod\b/i, name: "FOD", url: q => `https://fod.fujitv.co.jp/search/?keyword=${q}` },
    { match: /d ?anime|dアニメ/i, name: "dアニメストア", url: q => `https://animestore.docomo.ne.jp/animestore/model_search?searchKey=${q}` },
    { match: /apple/i, name: "Apple TV", url: q => `https://tv.apple.com/jp/search?term=${q}` },
];

/** 画面に出す分け方の順番（TMDB の分類名 → 文言のキー） */
const GROUPS = [["flatrate", "flatrate"], ["free", "free"], ["ads", "ads"], ["rent", "rent"], ["buy", "buy"]];

function element(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
}

function serviceLink(href, name, logoPath) {
    const a = element("a", "watch-service");
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener";
    if (logoPath) {
        const img = element("img", "watch-logo");
        img.src = imageUrl(logoPath, "w92");
        img.alt = "";
        a.appendChild(img);
    }
    a.appendChild(element("span", "", name));
    return a;
}

/**
 * @param {object} detail TMDB の映画の情報（append_to_response で watch/providers を付けたもの）
 * @param {object} t      detailTexts()
 */
export function initWatchDialog(detail, t) {
    const dialog = document.getElementById("watchDialog");
    const body = document.getElementById("watchBody");
    const q = encodeURIComponent(detail.title);
    const jp = detail["watch/providers"]?.results?.JP;

    document.getElementById("watchDialogTitle").textContent = t.watchTitle;
    const close = document.getElementById("closeWatch");
    close.setAttribute("aria-label", t.close);
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
    const opener = document.getElementById("dynamicWatchButton");
    dialog.addEventListener("close", () => opener?.focus());
    opener?.addEventListener("click", () => dialog.showModal());

    const groups = GROUPS
        .map(([key, label]) => {
            const seen = new Set();
            const links = (jp?.[key] || [])
                // 「Netflix Standard with Ads」のような同じサービスの別プランは、本体と同じページなので除く
                .filter(p => !/with ads/i.test(p.provider_name))
                .map(p => {
                    const page = SEARCH_PAGES.find(s => s.match.test(p.provider_name));
                    // 検索ページがわからないサービスは、TMDB の配信情報のページへ
                    return { href: page ? page.url(q) : jp.link, name: p.provider_name, logo: p.logo_path };
                })
                .filter(link => !seen.has(link.href) && seen.add(link.href));
            return { label: t[label], links };
        })
        .filter(group => group.links.length > 0);

    if (groups.length === 0) {
        // 日本の配信情報がない映画は、主なサービスで検索できるようにする
        body.append(element("p", "watch-empty", t.noProviders));
        const list = element("div", "watch-services");
        list.append(...SEARCH_PAGES.map(s => serviceLink(s.url(q), t.searchOn(s.name))));
        body.append(list);
        return;
    }
    for (const group of groups) {
        body.append(element("h3", "watch-group-title", group.label));
        const list = element("div", "watch-services");
        list.append(...group.links.map(link => serviceLink(link.href, link.name, link.logo)));
        body.append(list);
    }
    // データの出どころを書く（TMDB の配信情報は JustWatch の提供）
    document.getElementById("watchNote").textContent = t.providerNote;
}
