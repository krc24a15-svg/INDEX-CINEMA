// =============================================================
// 世界の映画（foreign.php?country=US&page=1）
// =============================================================
// 国のボタン（アメリカ・イギリス…）か「その他」から国を選び、その国で作られた映画を人気順に表示する。

import { escapeHtml, setText } from "../core/utils.js";
import { apiLang, getLang, pickLang } from "../core/lang.js";
import { tmdb, withoutAdult } from "../core/tmdb.js";
import { getUserLists } from "../core/user-lists.js";
import { createMovieCard, scoreLine, showCards, showMessage } from "../components/movie-card.js";
import { renderPagination } from "../components/pagination.js";

/** 人気順で見せるのは何ページ（1ページ20作品）までか（ほかのページと同じく上位200作品） */
const MAX_PAGES = 10;
const PAGE_SIZE = 20;
/** 国ごとに取ってきた映画（国コード → 映画の一覧）。ページを移るたびに取り直さない */
const countryCache = new Map();

/**
 * ボタンで並べる国。国名は言語に合わせてブラウザの機能（Intl.DisplayNames）で出す。
 * 以前は 🇺🇸 などの国旗を付けていたが、Windows は国旗の絵文字に対応しておらず「US」と文字で出ていた
 */
const MAIN_COUNTRIES = ["US", "GB", "FR", "DE", "IT", "KR"];
/** 「その他」から選べる国 */
const OTHER_COUNTRIES = ["IN", "ES", "CN", "HK", "TW", "TH", "CA", "AU", "MX", "BR", "SE", "DK", "NO", "RU", "TR", "ID", "PH", "VN"];
const ALL_COUNTRIES = [...MAIN_COUNTRIES, ...OTHER_COUNTRIES];

const params = new URLSearchParams(location.search);
let currentIso = ALL_COUNTRIES.includes(params.get("country")) ? params.get("country") : "US";
let currentPage = Math.max(1, Number(params.get("page")) || 1);

const container = document.getElementById("movieList");
const loading = document.getElementById("loading");
const countryTabs = document.getElementById("countryTabs");
const modal = document.getElementById("countryModal");
const overlay = document.getElementById("modalOverlay");

const t = pickLang({
    ja: {
        pageTitle: "世界の映画を探す", other: "その他", otherWith: name => `その他：${name}`,
        modalTitle: "その他の国から選ぶ", close: "閉じる", loading: "読み込み中...",
        empty: "該当する作品が見つかりませんでした。", error: "読み込みに失敗しました。",
    },
    en: {
        pageTitle: "Explore World Cinema", other: "Other", otherWith: name => `Other: ${name}`,
        modalTitle: "Select Other Country", close: "Close", loading: "Loading...",
        empty: "No movies found.", error: "Failed to load.",
    },
});

/** "US" → "アメリカ合衆国" ではなく短い名前にしたい国だけ、ここで決める */
const SHORT_NAMES = {
    ja: { US: "アメリカ", GB: "イギリス", KR: "韓国", CN: "中国", HK: "香港", TW: "台湾", RU: "ロシア" },
    en: { US: "USA", GB: "UK", KR: "Korea" },
};
const regionNames = new Intl.DisplayNames([getLang()], { type: "region" });
function countryName(code) {
    return SHORT_NAMES[getLang()][code] ?? regionNames.of(code);
}

initCountryTabs();
initOtherCountries();
updatePageText();
loadMovies();

/** 国のボタンを作る。「その他」の国を選んでいるときは「その他：インド」と出す */
function initCountryTabs() {
    const button = (label, onClick) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "chip-tab";
        b.textContent = label;
        b.addEventListener("click", onClick);
        return b;
    };
    const buttons = MAIN_COUNTRIES.map(code => {
        const b = button(countryName(code), () => selectCountry(code));
        b.dataset.iso = code;
        return b;
    });
    const otherButton = button(t.other, openModal);
    otherButton.id = "otherCountryBtn";
    otherButton.setAttribute("aria-haspopup", "dialog");
    countryTabs.replaceChildren(...buttons, otherButton);
    showSelectedCountry();
}

function showSelectedCountry() {
    const isOther = OTHER_COUNTRIES.includes(currentIso);
    countryTabs.querySelectorAll("button[data-iso]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.iso === currentIso)));
    const otherButton = document.getElementById("otherCountryBtn");
    otherButton.setAttribute("aria-pressed", String(isOther));
    otherButton.textContent = isOther ? t.otherWith(countryName(currentIso)) : t.other;
}

function selectCountry(code) {
    if (code === currentIso) return;
    currentIso = code;
    currentPage = 1;
    showSelectedCountry();
    loadMovies();
}

// ---------------- 「その他」の国を選ぶ画面 ----------------
function openModal() {
    modal.hidden = false;
    overlay.hidden = false;
    // キーボードでもすぐ選べるよう、今の国（なければ最初の国）にフォーカスを移す
    (modal.querySelector('[aria-pressed="true"]') ?? modal.querySelector(".chip-tab"))?.focus();
}

function closeModal() {
    modal.hidden = true;
    overlay.hidden = true;
    document.getElementById("otherCountryBtn")?.focus();
}

function initOtherCountries() {
    const list = document.getElementById("otherCountriesList");
    const sorted = [...OTHER_COUNTRIES].sort((a, b) => countryName(a).localeCompare(countryName(b), getLang()));
    list.replaceChildren(...sorted.map(code => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "chip-tab";
        b.textContent = countryName(code);
        b.setAttribute("aria-pressed", String(code === currentIso));
        b.addEventListener("click", () => {
            list.querySelectorAll(".chip-tab").forEach(other => other.setAttribute("aria-pressed", String(other === b)));
            closeModal();
            selectCountry(code);
        });
        return b;
    }));
    document.getElementById("closeModalBtn").addEventListener("click", closeModal);
    overlay.addEventListener("click", closeModal);
    document.addEventListener("keydown", e => {
        if (e.key === "Escape" && !modal.hidden) closeModal();
    });
}

/** "en" → "英語" のように言語名にする */
function languageName(code) {
    try {
        return new Intl.DisplayNames([getLang()], { type: "language" }).of(code);
    } catch {
        return code;
    }
}

/** 選んでいる国・ページを URL に残す（再読み込みや URL の共有で同じ画面になる） */
function saveStateToUrl() {
    history.replaceState(null, "", `?${new URLSearchParams({ country: currentIso, page: currentPage })}`);
}

/**
 * その国の映画を人気順でまとめて取ってくる（国ごとに1回だけ）。
 * 人気の順位は少しずつ動き続けるので、ページを押すたびに1ページずつ取ると、
 * 境目の映画が次のページにもう一度出てしまう。全ページを同時に取り、同じ映画は1本にしてから手元で分ける。
 */
function fetchCountry(iso) {
    if (!countryCache.has(iso)) {
        const params = {
            language: apiLang(), sort_by: "popularity.desc", include_adult: "false",
            with_origin_country: iso,
        };
        const request = (async () => {
            // 1ページ目でページ数を知ってから、残りを同時に取る
            const first = await tmdb("/discover/movie", { ...params, page: 1 });
            const lastPage = Math.min(first.total_pages, MAX_PAGES);
            const rest = await Promise.all(
                Array.from({ length: lastPage - 1 }, (_, i) => tmdb("/discover/movie", { ...params, page: i + 2 }))
            );
            const seen = new Set();
            return withoutAdult([first, ...rest].flatMap(data => data.results))
                .filter(movie => !seen.has(movie.id) && seen.add(movie.id));
        })();
        // 失敗したときは覚えておかない（次に選んだときにもう一度取りにいく）
        request.catch(() => countryCache.delete(iso));
        countryCache.set(iso, request);
    }
    return countryCache.get(iso);
}

async function loadMovies() {
    container.innerHTML = "";
    document.getElementById("pagination").innerHTML = "";
    loading.hidden = false;
    const iso = currentIso;

    try {
        const all = await fetchCountry(iso);
        // 読み込み中に別の国が選ばれたら、古い結果は表示しない
        if (iso !== currentIso) return;
        loading.hidden = true;

        const totalPages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
        currentPage = Math.min(currentPage, totalPages); // URL のページ番号が大きすぎるときは最後のページにする
        const page = currentPage;
        saveStateToUrl();

        const movies = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
        if (movies.length === 0) {
            showMessage(container, t.empty, "color:#fff; text-align:center; width:100%;");
            return;
        }

        const lists = await getUserLists();
        if (iso !== currentIso || page !== currentPage) return;
        const startRank = (page - 1) * PAGE_SIZE + 1;
        showCards(container, movies.map((movie, index) => createMovieCard(movie, {
            lists,
            rank: startRank + index,
            meta: `<p class="movie-lang">${escapeHtml(languageName(movie.original_language))}</p>`
                + scoreLine(`★ ${Number(movie.vote_average || 0).toFixed(1)}`),
        })));

        renderPagination(document.getElementById("pagination"), {
            current: page,
            total: totalPages,
            onSelect: next => {
                currentPage = next;
                loadMovies();
                window.scrollTo(0, 0);
            },
        });
    } catch (err) {
        console.error(err);
        loading.hidden = true;
        showMessage(container, t.error, "color:#fff; text-align:center; width:100%;");
    }
}

function updatePageText() {
    setText("text-pageTitle", t.pageTitle);
    setText("text-modalTitle", t.modalTitle);
    setText("text-close", t.close);
    setText("text-loading", t.loading);
}
