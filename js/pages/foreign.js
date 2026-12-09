// =============================================================
// 世界の映画（foreign.php）
// =============================================================
// 国のボタン（アメリカ・イギリス…）か「その他」から国を選び、その国で作られた人気作を表示する。

import { escapeHtml, setText } from "../core/utils.js";
import { apiLang, getLang, isEnglish, pickLang } from "../core/lang.js";
import { tmdb, withoutAdult } from "../core/tmdb.js";
import { getUserLists } from "../core/user-lists.js";
import { createMovieCard, scoreLine, showCards, showMessage } from "../components/movie-card.js";
import { renderPagination } from "../components/pagination.js";

/** 「その他」から選べる国（五十音順に並べて表示） */
const OTHER_COUNTRIES = [
    { code: "IN", name: "インド", nameEn: "India" },
    { code: "ES", name: "スペイン", nameEn: "Spain" },
    { code: "CN", name: "中国", nameEn: "China" },
    { code: "HK", name: "香港", nameEn: "Hong Kong" },
    { code: "TW", name: "台湾", nameEn: "Taiwan" },
    { code: "TH", name: "タイ", nameEn: "Thailand" },
    { code: "CA", name: "カナダ", nameEn: "Canada" },
    { code: "AU", name: "オーストラリア", nameEn: "Australia" },
    { code: "MX", name: "メキシコ", nameEn: "Mexico" },
    { code: "BR", name: "ブラジル", nameEn: "Brazil" },
    { code: "SE", name: "スウェーデン", nameEn: "Sweden" },
    { code: "DK", name: "デンマーク", nameEn: "Denmark" },
    { code: "NO", name: "ノルウェー", nameEn: "Norway" },
    { code: "RU", name: "ロシア", nameEn: "Russia" },
    { code: "TR", name: "トルコ", nameEn: "Turkey" },
    { code: "ID", name: "インドネシア", nameEn: "Indonesia" },
    { code: "PH", name: "フィリピン", nameEn: "Philippines" },
    { code: "VN", name: "ベトナム", nameEn: "Vietnam" },
].sort((a, b) => a.name.localeCompare(b.name, "ja"));

let currentIso = "US";
let currentName = "アメリカ";
let currentPage = 1;

const container = document.getElementById("movieList");
const loading = document.getElementById("loading");

initCountryButtons();
initOtherCountries();
updatePageText();
loadMovies();

function selectCountry(code, name, activeButton) {
    currentIso = code;
    currentName = name;
    currentPage = 1;
    document.querySelectorAll(".country-btn").forEach(b => b.classList.remove("active"));
    activeButton?.classList.add("active");
    setText("currentCountryName", currentName);
    loadMovies();
}

function initCountryButtons() {
    document.querySelectorAll(".country-btn:not(#otherCountryBtn)").forEach(btn => {
        btn.addEventListener("click", () => selectCountry(btn.dataset.iso, btn.dataset.name, btn));
    });
}

function initOtherCountries() {
    const otherBtn = document.getElementById("otherCountryBtn");
    const modal = document.getElementById("countryModal");
    const overlay = document.getElementById("modalOverlay");
    const list = document.getElementById("otherCountriesList");

    const open = () => { modal.classList.add("active"); overlay.style.display = "block"; };
    const close = () => { modal.classList.remove("active"); overlay.style.display = "none"; };

    list.innerHTML = "";
    OTHER_COUNTRIES.forEach(country => {
        const item = document.createElement("div");
        item.className = "other-country-item";
        item.textContent = isEnglish() ? country.nameEn : country.name;
        item.addEventListener("click", () => {
            close();
            selectCountry(country.code, country.name, otherBtn);
        });
        list.appendChild(item);
    });

    otherBtn?.addEventListener("click", open);
    document.getElementById("closeModalBtn")?.addEventListener("click", close);
    overlay?.addEventListener("click", close);
}

/** "en" → "英語" のように言語名にする */
function languageName(code) {
    try {
        return new Intl.DisplayNames([getLang()], { type: "language" }).of(code);
    } catch {
        return code;
    }
}

async function loadMovies() {
    container.innerHTML = "";
    loading.style.display = "block";

    try {
        const data = await tmdb("/discover/movie", {
            language: apiLang(), page: currentPage, sort_by: "popularity.desc", include_adult: "false",
            with_origin_country: currentIso,
        });
        const movies = withoutAdult(data.results);
        loading.style.display = "none";

        if (movies.length === 0) {
            showMessage(container, "該当する作品が見つかりませんでした。", "color:#fff; text-align:center; width:100%;");
            return;
        }

        const lists = await getUserLists();
        const startRank = (currentPage - 1) * 20 + 1;
        showCards(container, movies.map((movie, index) => createMovieCard(movie, {
            lists,
            rank: startRank + index,
            meta: `<p style="font-size:0.8rem; color:#aaa; margin-bottom:5px;">${escapeHtml(languageName(movie.original_language))}</p>`
                + scoreLine(`★ ${Number(movie.vote_average || 0).toFixed(1)}`),
        })));

        renderPagination(document.getElementById("pagination"), {
            current: currentPage,
            total: data.total_pages,
            onSelect: page => {
                currentPage = page;
                loadMovies();
                window.scrollTo(0, 0);
            },
        });
    } catch (err) {
        console.error(err);
        loading.style.display = "none";
    }
}

function updatePageText() {
    const t = pickLang({
        ja: {
            pageTitle: "世界の映画を探す", countryUS: "アメリカ", countryUK: "イギリス", countryFR: "フランス",
            countryDE: "ドイツ", countryIT: "イタリア", countryKR: "韓国", countryOther: "その他",
            labelCurrent: "現在表示中:", modalTitle: "その他の国から選ぶ", close: "閉じる",
        },
        en: {
            pageTitle: "Explore World Cinema", countryUS: "USA", countryUK: "UK", countryFR: "France",
            countryDE: "Germany", countryIT: "Italy", countryKR: "Korea", countryOther: "Other",
            labelCurrent: "Current:", modalTitle: "Select Other Country", close: "Close",
        },
    });
    setText("text-pageTitle", t.pageTitle);
    setText("country-US", t.countryUS);
    setText("country-GB", t.countryUK);
    setText("country-FR", t.countryFR);
    setText("country-DE", t.countryDE);
    setText("country-IT", t.countryIT);
    setText("country-KR", t.countryKR);
    setText("country-other", t.countryOther);
    setText("label-current", t.labelCurrent);
    setText("text-modalTitle", t.modalTitle);
    setText("text-close", t.close);
}
