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

const THEATER_CHAINS = [
    { name: "TOHOシネマズ", url: "https://www.tohotheater.jp/" },
    { name: "イオンシネマ", url: "https://www.aeoncinema.com/" },
    { name: "ユナイテッド・シネマ", url: "https://www.unitedcinemas.jp/" },
    { name: "MOVIX (SMT)", url: "https://www.smt-cinema.com/" },
    { name: "109シネマズ", url: "https://109cinemas.net/" },
    { name: "シネマサンシャイン", url: "https://www.cinemasunshine.co.jp/" },
    { name: "KINEZO (T-JOY)", url: "https://tjoy.jp/" },
    { name: "Googleマップで近くの映画館を探す", url: "https://www.google.com/maps/search/映画館/" },
];

const mapsSearchUrl = words => `https://www.google.com/maps/search/${encodeURIComponent(words)}`;

initGeolocation();
initPrefButtons();
initModal();
initMarquee();
updatePageText();
renderChains();

function initGeolocation() {
    const button = document.getElementById("currentLocationBtn");
    const status = document.getElementById("locStatus");
    if (!button) return;

    button.addEventListener("click", () => {
        if (!navigator.geolocation) {
            status.textContent = "お使いのブラウザは位置情報をサポートしていません。";
            return;
        }
        status.textContent = "位置情報を取得中...";
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                status.textContent = "";
                window.open(`https://www.google.com/maps/search/映画館/@${coords.latitude},${coords.longitude},13z`, "_blank", "noopener");
            },
            error => {
                console.error(error);
                status.textContent = "位置情報の取得に失敗しました。";
            },
        );
    });
}

function initPrefButtons() {
    document.querySelectorAll(".pref-btn").forEach(btn => {
        btn.addEventListener("click", e => {
            const pref = btn.dataset.pref;
            // エリアの一覧があればそれを出す（なければ普通のリンクとして Google マップへ）
            if (THEATER_AREAS[pref]) {
                e.preventDefault();
                openAreaModal(pref, THEATER_AREAS[pref]);
            }
        });
    });
}

/** 都道府県 → 「札幌エリア」などの見出し → 五十音の行 → 地名リンク */
function openAreaModal(pref, sections) {
    const body = document.getElementById("modalBody");
    document.getElementById("modalTitle").textContent = `${pref}のエリア選択`;
    body.innerHTML = "";

    for (const [sectionTitle, rows] of Object.entries(sections)) {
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
            areas.forEach(area => {
                const link = document.createElement("a");
                link.className = "area-link";
                link.textContent = area;
                link.href = mapsSearchUrl(`${pref} ${area} 映画館`);
                link.target = "_blank";
                link.rel = "noopener";
                content.appendChild(link);
            });
            row.appendChild(content);
            section.appendChild(row);
        }
        body.appendChild(section);
    }
    document.getElementById("areaModal").classList.add("active");
}

function initModal() {
    const modal = document.getElementById("areaModal");
    const close = () => modal.classList.remove("active");
    document.getElementById("closeModalBtn")?.addEventListener("click", close);
    document.getElementById("modalOverlay")?.addEventListener("click", close);
}

/** 上映中の作品の場面写真を流す */
async function initMarquee() {
    const container = document.getElementById("theaterPhotoMarquee");
    if (!container) return;
    try {
        const data = await tmdb("/movie/now_playing", { language: "ja-JP", page: 1 });
        const paths = (data.results || []).map(m => m.backdrop_path).filter(Boolean);
        if (paths.length === 0) return;
        container.innerHTML = photoMarqueeHtml(paths, { min: 20, max: 30, thumbSize: "w780" });
        enableMarqueeClicks(container);
    } catch (e) {
        console.error("Failed to load theater marquee images", e);
    }
}

function renderChains() {
    const container = document.getElementById("theaterList");
    if (!container) return;
    THEATER_CHAINS.forEach(theater => {
        const a = document.createElement("a");
        a.href = theater.url;
        a.target = "_blank";
        a.rel = "noopener";
        a.className = "theater-card";
        a.innerHTML = '<span class="theater-name"></span><span class="theater-icon">🔗</span>';
        a.querySelector(".theater-name").textContent = theater.name;
        container.appendChild(a);
    });
}

function updatePageText() {
    const t = pickLang({
        ja: {
            pageTitle: "映画館を探す", desc: "現在地や都道府県からお近くの映画館を検索できます。",
            locBtn: "現在地から近くの映画館を探す", majorLinks: "主要映画館リンク集",
            theaterExp: "シアター体験・設備", modalTitle: "詳細エリア選択", close: "閉じる",
        },
        en: {
            pageTitle: "Find Theaters", desc: "Search for theaters near you by current location or prefecture.",
            locBtn: "Find Near Me", majorLinks: "Major Theater Links",
            theaterExp: "Theater Experience", modalTitle: "Select Area", close: "Close",
        },
    });
    setText("text-pageTitle", t.pageTitle);
    setText("text-desc", t.desc);
    setText("text-locBtn", t.locBtn);
    setText("text-majorLinks", t.majorLinks);
    setText("text-theaterExp", t.theaterExp);
    setText("text-modalTitle", t.modalTitle);
    setText("text-close", t.close);
}
