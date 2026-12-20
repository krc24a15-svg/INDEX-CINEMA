// =============================================================
// 詳細ページ：「映画を見る」→ この映画を見る方法の画面
// =============================================================
// 映画の状態によって、出すものを変える。
//   公開予定 : 「2026年12月18日 公開予定」と映画館のページへのボタンだけ（まだ配信では見られないため）
//   上映中   : 一番上に「映画館で上映中」と「近くの映画館を探す」。配信もある映画（再上映など）はその下に配信
//   それ以外 : 日本で見られる配信サービス（見放題・無料・広告付き無料・レンタル・購入）
//              日本の配信情報がない映画は、主なサービスの検索リンクを出す
//
// 配信の情報は TMDB の watch/providers（データ元は JustWatch）の日本（JP）の分。
// 上映中かどうかは、ほかのページの「公開中」バッジと同じ判定（js/core/now-showing.js）。

import { imageUrl } from "../../core/tmdb.js";
import { pickLang } from "../../core/lang.js";
import { toIsoDate } from "../../core/utils.js";
import { getNowShowing } from "../../core/now-showing.js";
import { formatDate, japanReleaseDate } from "./view.js";
import { savedPrefecture, theatersUrl } from "../../core/theater-pref.js";

/** サービス名（TMDB の provider_name）→ そのサービスの検索ページ（上から順に調べる） */
const SEARCH_PAGES = [
    { match: /netflix/i, name: "Netflix", url: q => `https://www.netflix.com/search?q=${q}` },
    { match: /amazon|prime video/i, name: "Prime Video", url: q => `https://www.amazon.co.jp/s?k=${q}&i=instant-video` },
    { match: /hulu/i, name: "Hulu", url: q => `https://www.hulu.jp/search?q=${q}` },
    { match: /u-?next/i, name: "U-NEXT", url: q => `https://video.unext.jp/freeword?query=${q}` },
    { match: /disney/i, name: "Disney+", url: q => `https://www.google.com/search?q=${q}+Disney%2B` },
    { match: /\bfod\b/i, name: "FOD", url: q => `https://fod.fujitv.co.jp/search/?keyword=${q}` },
    { match: /d ?anime|dアニメ/i, name: pickLang({ ja: "dアニメストア", en: "d Anime Store" }), url: q => `https://animestore.docomo.ne.jp/animestore/model_search?searchKey=${q}` },
    { match: /apple/i, name: "Apple TV", url: q => `https://tv.apple.com/jp/search?term=${q}` },
];

/**
 * TMDB のサービス名 → 日本での呼び方
 *   TMDB は同じアプリでも払い方ごとに別のサービスにしている（Amazon Prime Video＝Prime 会員の見放題、
 *   Amazon Video＝1本ずつ払うレンタル・購入）。並べるとわかりにくいので、日本で通じる名前にそろえる。
 */
const DISPLAY_NAMES = pickLang({
    ja: {
        "Amazon Prime Video": "Prime Video（見放題）",
        "Amazon Video": "Prime Video（レンタル・購入）",
        "Apple TV Store": "Apple TV（レンタル・購入）",
        "Apple TV Plus": "Apple TV+",
        "Disney Plus": "Disney+",
        "dAnime Amazon Channel": "dアニメストア for Prime Video",
    },
    en: {
        "Amazon Prime Video": "Prime Video (with Prime)",
        "Amazon Video": "Prime Video (rent or buy)",
        "Apple TV Store": "Apple TV (rent or buy)",
        "Apple TV Plus": "Apple TV+",
        "Disney Plus": "Disney+",
        "dAnime Amazon Channel": "d Anime Store for Prime Video",
    },
});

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
 * 映画館のページへのボタン
 *   前に映画館のページで都道府県を選んでいれば、その都道府県の映画館の一覧を開いた状態で開く
 */
function theaterButton(t, label) {
    const pref = savedPrefecture();
    const a = element("a", "watch-theater-btn");
    a.href = theatersUrl(pref);
    if (pref) label = t.theatersIn(pref);
    a.innerHTML = '<i class="fa-solid fa-location-dot" aria-hidden="true"></i> ';
    a.append(label);
    return a;
}

/** 日本で見られる配信サービスを、見放題・レンタルなどに分ける（同じページに行くものは1つにする） */
function providerGroups(detail, q, t) {
    const jp = detail["watch/providers"]?.results?.JP;
    return GROUPS
        .map(([key, label]) => {
            const seen = new Set();
            const links = (jp?.[key] || [])
                // 「Netflix Standard with Ads」のような同じサービスの別プランは、本体と同じページなので除く
                .filter(p => !/with ads/i.test(p.provider_name))
                .map(p => {
                    const page = SEARCH_PAGES.find(s => s.match.test(p.provider_name));
                    // 検索ページがわからないサービスは、TMDB の配信情報のページへ
                    return {
                        href: page ? page.url(q) : jp.link,
                        name: DISPLAY_NAMES[p.provider_name] ?? p.provider_name,
                        logo: p.logo_path,
                    };
                })
                .filter(link => !seen.has(link.href) && seen.add(link.href));
            return { label: t[label], links };
        })
        .filter(group => group.links.length > 0);
}

function appendGroups(body, groups) {
    for (const group of groups) {
        body.append(element("h3", "watch-group-title", group.label));
        const list = element("div", "watch-services");
        list.append(...group.links.map(link => serviceLink(link.href, link.name, link.logo)));
        body.append(list);
    }
}

/** 上映中か（判定できなかったときは「上映中ではない」として配信の案内を出す） */
async function isInTheaters(movieId) {
    try {
        return (await getNowShowing()).ids.has(movieId);
    } catch {
        return false;
    }
}

/**
 * @param {object} detail TMDB の映画の情報（append_to_response で watch/providers・release_dates を付けたもの）
 * @param {object} t      detailTexts()
 */
export async function initWatchDialog(detail, t) {
    const dialog = document.getElementById("watchDialog");
    const body = document.getElementById("watchBody");
    const note = document.getElementById("watchNote");
    const q = encodeURIComponent(detail.title);

    document.getElementById("watchDialogTitle").textContent = t.watchTitle;
    const close = document.getElementById("closeWatch");
    close.setAttribute("aria-label", t.close);
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
    const opener = document.getElementById("dynamicWatchButton");
    dialog.addEventListener("close", () => opener?.focus());
    opener?.addEventListener("click", () => dialog.showModal());

    // 公開予定：日本の公開日（なければ世界の公開日）が明日以降
    const releaseDate = japanReleaseDate(detail) || detail.release_date;
    if (releaseDate && releaseDate > toIsoDate(new Date())) {
        body.append(element("p", "watch-status", t.comingSoon(formatDate(releaseDate))));
        body.append(element("p", "watch-empty", t.comingSoonNote));
        body.append(theaterButton(t, t.theaterPage));
        return;
    }

    const groups = providerGroups(detail, q, t);
    const credit = () => { note.textContent = t.providerNote; }; // データの出どころ（JustWatch）

    // 上映中：映画館を一番上に。配信もある映画（再上映など）はその下に
    if (await isInTheaters(detail.id)) {
        body.append(element("p", "watch-status", t.inTheaters));
        body.append(theaterButton(t, t.findTheater));
        if (groups.length > 0) {
            body.append(element("h3", "watch-section-title", t.streamingToo));
            appendGroups(body, groups);
            credit();
        }
        return;
    }

    if (groups.length === 0) {
        // 日本の配信情報がない映画は、主なサービスで検索できるようにする
        body.append(element("p", "watch-empty", t.noProviders));
        const list = element("div", "watch-services");
        list.append(...SEARCH_PAGES.map(s => serviceLink(s.url(q), t.searchOn(s.name))));
        body.append(list);
        return;
    }
    appendGroups(body, groups);
    credit();
}
