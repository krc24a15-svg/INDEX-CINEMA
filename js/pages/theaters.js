// =============================================================
// 映画館を探す（theaters.php）
// =============================================================
//   現在地ボタン   → Google マップで近くの映画館
//   都道府県ボタン → エリアの一覧を出し、地名から Google マップへ
//   主要映画館リンク・上映中作品の写真の帯

import { setText } from "../core/utils.js";
import { pickLang } from "../core/lang.js";
import { tmdb } from "../core/tmdb.js";
import { photoMarqueeHtml, enableMarqueeClicks } from "../components/photo-marquee.js";
import { THEATER_AREAS } from "../data/theater-areas.js";

const t = pickLang({
    ja: {
        pageTitle: "映画館を探す", desc: "現在地や都道府県からお近くの映画館を検索できます。",
        locBtn: "現在地から近くの映画館を探す", majorLinks: "主要映画館リンク集",
        theaterExp: "シアター体験・設備", close: "閉じる",
        areaTitle: pref => `${pref}のエリア選択`,
        mapsNearby: "Googleマップで近くの映画館を探す",
        locUnsupported: "お使いのブラウザは位置情報に対応していません。",
        locLoading: "位置情報を取得中...",
        locDenied: "位置情報の利用が許可されていません。ブラウザの設定で許可するか、下の都道府県から探してください。",
        locFailed: "位置情報を取得できませんでした。下の都道府県から探してください。",
    },
    en: {
        pageTitle: "Find Theaters", desc: "Search for theaters near you by current location or prefecture.",
        locBtn: "Find Near Me", majorLinks: "Major Theater Links",
        theaterExp: "Theater Experience", close: "Close",
        areaTitle: pref => `Select an area in ${pref}`,
        mapsNearby: "Find theaters near you on Google Maps",
        locUnsupported: "Your browser does not support location.",
        locLoading: "Getting your location...",
        locDenied: "Location access is blocked. Allow it in your browser settings, or choose a prefecture below.",
        locFailed: "Could not get your location. Please choose a prefecture below.",
    },
});

const THEATER_CHAINS = [
    { name: "TOHOシネマズ", url: "https://www.tohotheater.jp/" },
    { name: "イオンシネマ", url: "https://www.aeoncinema.com/" },
    { name: "ユナイテッド・シネマ", url: "https://www.unitedcinemas.jp/" },
    { name: "MOVIX (SMT)", url: "https://www.smt-cinema.com/" },
    { name: "109シネマズ", url: "https://109cinemas.net/" },
    { name: "シネマサンシャイン", url: "https://www.cinemasunshine.co.jp/" },
    { name: "KINEZO (T-JOY)", url: "https://tjoy.jp/" },
    { name: t.mapsNearby, url: "https://www.google.com/maps/search/映画館/" },
];

const mapsSearchUrl = words => `https://www.google.com/maps/search/${encodeURIComponent(words)}`;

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
                window.open(`https://www.google.com/maps/search/映画館/@${coords.latitude},${coords.longitude},13z`, "_blank", "noopener");
            },
            error => {
                // 「許可しない」を押されたときは、どうすればよいかを伝える
                status.textContent = error.code === error.PERMISSION_DENIED ? t.locDenied : t.locFailed;
            },
        );
    });
}

function initPrefButtons() {
    document.querySelectorAll(".pref-btn").forEach(btn => {
        btn.addEventListener("click", () => openAreaModal(btn));
    });
}

/** 都道府県 → 「札幌エリア」などの見出し → 五十音の行 → 地名リンク */
function openAreaModal(btn) {
    const pref = btn.dataset.pref;
    const body = document.getElementById("modalBody");
    document.getElementById("modalTitle").textContent = t.areaTitle(pref);

    body.replaceChildren(...Object.entries(THEATER_AREAS[pref] ?? {}).map(([sectionTitle, rows]) => {
        const section = document.createElement("div");
        section.className = "area-section";

        const h3 = document.createElement("h3");
        h3.className = "area-section-title";
        h3.textContent = sectionTitle;
        section.appendChild(h3);

        for (const [kana, areas] of Object.entries(rows)) {
            const row = document.createElement("div");
            row.className = "area-row";

            const label = document.createElement("div");
            label.className = "area-row-label";
            label.textContent = kana;
            row.appendChild(label);

            const content = document.createElement("div");
            content.className = "area-row-content";
            content.append(...areas.map(area => {
                const link = document.createElement("a");
                link.className = "area-link";
                link.textContent = area;
                link.href = mapsSearchUrl(`${pref} ${area} 映画館`);
                link.target = "_blank";
                link.rel = "noopener";
                return link;
            }));
            row.appendChild(content);
            section.appendChild(row);
        }
        return section;
    }));

    openedBy = btn;
    modal.hidden = false;
    overlay.hidden = false;
    modal.scrollTop = 0;
    // キーボードでもすぐ選べるよう、最初の地名にフォーカスを移す
    (modal.querySelector(".area-link") ?? document.getElementById("closeModalBtn")).focus();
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
