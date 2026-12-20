// =============================================================
// 映画館を探す（theaters.php）
// =============================================================
//   現在地ボタン   → Google マップで近くの映画館
//   都道府県ボタン → その都道府県の映画館をチェーンごとに出し、押すと映画館の公式ページへ
//                    （映画館の一覧はデータベースの theaters。api/theaters.php から取る）
//   theaters.php?pref=東京都 で開くと、その都道府県の一覧を開いた状態で始まる（詳細ページから来たとき）
//   主要映画館リンク・上映中作品の写真の帯

import { setText } from "../core/utils.js";
import { isEnglish, pickLang } from "../core/lang.js";
import { tmdb } from "../core/tmdb.js";
import { getJson } from "../core/api.js";
import { savePrefecture } from "../core/theater-pref.js";
import { photoMarqueeHtml, enableMarqueeClicks } from "../components/photo-marquee.js";

const t = pickLang({
    ja: {
        pageTitle: "映画館を探す", desc: "都道府県を選ぶと、主な映画館の公式ページを開けます。現在地から探すこともできます。",
        locBtn: "現在地から近くの映画館を探す", majorLinks: "主要映画館リンク集",
        theaterExp: "シアター体験・設備", close: "閉じる",
        areaTitle: (pref, n) => `${pref}の映画館${n ? `（${n}館）` : ""}`,
        loading: "読み込み中...",
        loadError: "映画館を読み込めませんでした。時間をおいてもう一度お試しください。",
        noChains: "この県には、主なチェーンの映画館がありません。",
        otherTheaters: "ここにない映画館（ミニシアターなど）は、Googleマップで探せます。",
        mapsInPref: pref => `Googleマップで${pref}の映画館を探す`,
        opensOfficial: "映画館の名前を押すと、その映画館の公式ページが開きます。",
        mapsNearby: "Googleマップで近くの映画館を探す",
        locUnsupported: "お使いのブラウザは位置情報に対応していません。",
        locLoading: "位置情報を取得中...",
        locDenied: "位置情報の利用が許可されていません。ブラウザの設定で許可するか、下の都道府県から探してください。",
        locFailed: "位置情報を取得できませんでした。下の都道府県から探してください。",
    },
    en: {
        pageTitle: "Find Theaters", desc: "Choose a prefecture to open the official pages of major theaters, or search near you.",
        locBtn: "Find Near Me", majorLinks: "Major Theater Links",
        theaterExp: "Theater Experience", close: "Close",
        areaTitle: (pref, n) => `Theaters in ${pref}${n ? ` (${n})` : ""}`,
        loading: "Loading...",
        loadError: "Could not load theaters. Please try again later.",
        noChains: "There are no major chain theaters in this prefecture.",
        otherTheaters: "For theaters not listed here (independent cinemas, etc.), search Google Maps.",
        mapsInPref: pref => `Search theaters in ${pref} on Google Maps`,
        opensOfficial: "Select a theater to open its official page.",
        mapsNearby: "Find theaters near you on Google Maps",
        locUnsupported: "Your browser does not support location.",
        locLoading: "Getting your location...",
        locDenied: "Location access is blocked. Allow it in your browser settings, or choose a prefecture below.",
        locFailed: "Could not get your location. Please choose a prefecture below.",
    },
});

/** チェーン名の英語（データベースの映画館のチェーン名は日本語で入っている） */
const CHAIN_NAMES_EN = {
    "TOHOシネマズ": "TOHO Cinemas",
    "イオンシネマ": "AEON Cinema",
    "ユナイテッド・シネマ": "United Cinemas",
    "MOVIX・ピカデリー": "MOVIX / Piccadilly",
    "T・ジョイ": "T-JOY",
    "109シネマズ": "109 Cinemas",
    "シネマサンシャイン": "Cinema Sunshine",
    "コロナシネマワールド": "Korona Cinema World",
};
const chainName = name => (isEnglish() ? CHAIN_NAMES_EN[name] ?? name : name);

/** Google マップで探す言葉（英語表示なら英語で） */
const THEATER_WORD = pickLang({ ja: "映画館", en: "movie theaters" });
const mapsSearchUrl = words => `https://www.google.com/maps/search/${encodeURIComponent(words)}`;

const THEATER_CHAINS = [
    { name: chainName("TOHOシネマズ"), url: "https://www.tohotheater.jp/" },
    { name: chainName("イオンシネマ"), url: "https://www.aeoncinema.com/" },
    { name: chainName("ユナイテッド・シネマ"), url: "https://www.unitedcinemas.jp/" },
    { name: "MOVIX (SMT)", url: "https://www.smt-cinema.com/" },
    { name: chainName("109シネマズ"), url: "https://109cinemas.net/" },
    { name: chainName("シネマサンシャイン"), url: "https://www.cinemasunshine.co.jp/" },
    { name: "KINEZO (T-JOY)", url: "https://tjoy.jp/" },
    { name: chainName("コロナシネマワールド"), url: "https://cinema.korona.co.jp/" },
    { name: t.mapsNearby, url: mapsSearchUrl(THEATER_WORD) + "/" },
];

const modal = document.getElementById("areaModal");
const overlay = document.getElementById("modalOverlay");
/** エリアの画面を開いた都道府県ボタン（閉じたらここにフォーカスを戻す） */
let openedBy = null;

updatePageText();
initGeolocation();
initPrefButtons();
initModal();
initMarquee();
renderChains();

function initGeolocation() {
    const button = document.getElementById("currentLocationBtn");
    const status = document.getElementById("locStatus");

    button.addEventListener("click", () => {
        if (!navigator.geolocation) {
            status.textContent = t.locUnsupported;
            return;
        }
        status.textContent = t.locLoading;
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                status.textContent = "";
                window.open(`${mapsSearchUrl(THEATER_WORD)}/@${coords.latitude},${coords.longitude},13z`, "_blank", "noopener");
            },
            error => {
                // 「許可しない」を押されたときは、どうすればよいかを伝える
                status.textContent = error.code === error.PERMISSION_DENIED ? t.locDenied : t.locFailed;
            },
        );
    });
}

function initPrefButtons() {
    const buttons = [...document.querySelectorAll(".pref-btn")];
    buttons.forEach(btn => btn.addEventListener("click", () => openTheaterModal(btn)));
    // theaters.php?pref=東京都 で開いたら、その都道府県の一覧を開く
    const pref = new URLSearchParams(location.search).get("pref");
    buttons.find(btn => btn.dataset.pref === pref)?.click();
}

function element(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
}

/** Google マップで、この都道府県の映画館を探すリンク（一覧にない映画館のため）。pref は画面に出す名前 */
function mapsLink(pref) {
    const link = element("a", "area-maps-link", t.mapsInPref(pref));
    link.href = mapsSearchUrl(isEnglish() ? `${THEATER_WORD} in ${pref}, Japan` : `${pref} ${THEATER_WORD}`);
    link.target = "_blank";
    link.rel = "noopener";
    return link;
}

/** 都道府県の映画館を、チェーンごとに並べる（押すと公式ページ） */
function theaterSections(theaters) {
    const byChain = new Map();
    for (const theater of theaters) {
        const chain = theater.chain ?? "";
        if (!byChain.has(chain)) byChain.set(chain, []);
        byChain.get(chain).push(theater);
    }
    return [...byChain.entries()].map(([chain, list]) => {
        const section = element("div", "area-section");
        if (chain) section.appendChild(element("h3", "area-section-title", chainName(chain)));
        const content = element("div", "area-row-content");
        content.append(...list.map(theater => {
            const link = element("a", "area-link", theater.name);
            link.href = theater.url;
            link.target = "_blank";
            link.rel = "noopener";
            return link;
        }));
        section.appendChild(content);
        return section;
    });
}

async function openTheaterModal(btn) {
    const pref = btn.dataset.pref;          // データの目印（「東京都」。api/theaters.php に送る）
    const label = btn.dataset.label || pref; // 画面に出す名前（英語表示なら「Tokyo」）
    const body = document.getElementById("modalBody");
    const title = document.getElementById("modalTitle");
    savePrefecture(pref); // 詳細ページの「近くの映画館を探す」で使う
    title.textContent = t.areaTitle(label);
    body.replaceChildren(element("p", "area-modal-note", t.loading));

    openedBy = btn;
    modal.hidden = false;
    overlay.hidden = false;
    modal.scrollTop = 0;

    try {
        const data = await getJson(`api/theaters.php?${new URLSearchParams({ prefecture: pref })}`);
        if (!Array.isArray(data.theaters)) throw new Error(data.message || "theaters");
        // 読み込み中に別の都道府県が選ばれていたら、古い結果は出さない
        if (openedBy !== btn) return;
        title.textContent = t.areaTitle(label, data.theaters.length);
        if (data.theaters.length === 0) {
            body.replaceChildren(element("p", "area-modal-note", t.noChains), mapsLink(label));
        } else {
            body.replaceChildren(
                element("p", "area-modal-note", t.opensOfficial),
                ...theaterSections(data.theaters),
                element("p", "area-modal-note", t.otherTheaters),
                mapsLink(label),
            );
        }
    } catch (e) {
        console.error(e);
        body.replaceChildren(element("p", "area-modal-note", t.loadError), mapsLink(label));
    }
    // キーボードでもすぐ選べるよう、最初の映画館にフォーカスを移す
    (modal.querySelector(".area-link, .area-maps-link") ?? document.getElementById("closeModalBtn")).focus();
}

function closeAreaModal() {
    modal.hidden = true;
    overlay.hidden = true;
    openedBy?.focus();
}

function initModal() {
    document.getElementById("closeModalBtn").addEventListener("click", closeAreaModal);
    overlay.addEventListener("click", closeAreaModal);
    document.addEventListener("keydown", e => {
        if (e.key === "Escape" && !modal.hidden) closeAreaModal();
    });
}

/** 上映中の作品の場面写真を流す */
async function initMarquee() {
    const container = document.getElementById("theaterPhotoMarquee");
    try {
        const data = await tmdb("/movie/now_playing", { language: "ja-JP", page: 1 });
        const paths = (data.results || []).map(m => m.backdrop_path).filter(Boolean);
        if (paths.length === 0) return;
        container.innerHTML = photoMarqueeHtml(paths, { min: 20, max: 30, thumbSize: "w780" });
        enableMarqueeClicks(container);
    } catch (e) {
        // 写真は飾りなので、取れなくてもページはそのまま使える
        console.error("Failed to load theater marquee images", e);
    }
}

function renderChains() {
    const container = document.getElementById("theaterList");
    container.replaceChildren(...THEATER_CHAINS.map(theater => {
        const a = document.createElement("a");
        a.href = theater.url;
        a.target = "_blank";
        a.rel = "noopener";
        a.className = "theater-card";
        const name = document.createElement("span");
        name.className = "theater-name";
        name.textContent = theater.name;
        const icon = document.createElement("span");
        icon.className = "theater-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = "🔗";
        a.append(name, icon);
        return a;
    }));
}

function updatePageText() {
    setText("text-pageTitle", t.pageTitle);
    setText("text-desc", t.desc);
    setText("text-locBtn", t.locBtn);
    setText("text-majorLinks", t.majorLinks);
    setText("text-theaterExp", t.theaterExp);
    setText("text-close", t.close);
}
