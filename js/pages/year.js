// =============================================================
// 公開年別の映画（year.php?year=2016&region=jp&page=1）
// =============================================================
// 選んだ年に公開された映画を、評価の数と点数を合わせた点数の高い順に表示する（その年の名作順）。
//   以前の問題と直し方
//   ・TMDB から20作品ずつ取り、その中だけを独自の点数で並べていたので、
//     ページをまたぐと順位が逆転していた（20位より21位の点数が高い）
//     → その年の評価の数が多い上位200作品をまとめて取ってから、全体を並べる
//   ・映画以外を除くための言葉に「性」が入っていて、あらすじに「女性」「性格」がある
//     シン・ゴジラ や 陰陽師 まで消えていた → 言葉で消すのをやめる
//     （成人向けは TMDB の include_adult=false で除く。ライブ映像などは評価が少なく下の方に並ぶ）

import { setText, formatSlashDate } from "../core/utils.js";
import { apiLang, pickLang } from "../core/lang.js";
import { tmdb, withoutAdult } from "../core/tmdb.js";
import { getUserLists } from "../core/user-lists.js";
import { sortByWeightedScore } from "../core/rating.js";
import { createMovieCard, metaLine, showCards, showMessage } from "../components/movie-card.js";
import { renderPagination } from "../components/pagination.js";

const FIRST_YEAR = 1950;
const THIS_YEAR = new Date().getFullYear();
const PER_PAGE = 20;
/** TMDB から取るのは何ページ分（1ページ20作品）までか（＝その年の上位200作品） */
const MAX_API_PAGES = 10;

const params = new URLSearchParams(location.search);
const yearParam = Number(params.get("year"));
let currentYear = yearParam >= FIRST_YEAR && yearParam <= THIS_YEAR ? yearParam : THIS_YEAR;
let currentRegion = params.get("region") === "world" ? "world" : "jp";
let currentPage = Math.max(1, Number(params.get("page")) || 1);

const container = document.getElementById("movieList");
const loading = document.getElementById("loading");
const regionTabs = document.getElementById("regionTabs");

/** 並べ替え済みの作品（年・邦画洋画・言語ごとに1回だけ作る） */
const cache = new Map();

const t = pickLang({
    ja: {
        pageTitle: "公開年別映画", labelYearSelect: "年を選択:", year: y => `${y}年`,
        tabJP: "邦画", tabWorld: "洋画", loading: "読み込み中...",
        empty: "該当する映画がありません。", error: "読み込みに失敗しました。",
    },
    en: {
        pageTitle: "Movies by Year", labelYearSelect: "Select Year:", year: y => String(y),
        tabJP: "Japanese", tabWorld: "International", loading: "Loading...",
        empty: "No movies found.", error: "Failed to load.",
    },
});

initYearSelect();
initRegionTabs();
updatePageText();
loadMovies();

function initYearSelect() {
    const select = document.getElementById("yearSelect");
    for (let y = THIS_YEAR; y >= FIRST_YEAR; y--) {
        select.add(new Option(t.year(y), y));
    }
    select.value = currentYear;
    select.addEventListener("change", () => {
        currentYear = Number(select.value);
        currentPage = 1;
        loadMovies();
    });
}

function initRegionTabs() {
    const buttons = regionTabs.querySelectorAll("button[data-region]");
    const showSelected = () => buttons.forEach(button => {
        const selected = button.dataset.region === currentRegion;
        button.classList.toggle("active", selected);
        button.setAttribute("aria-selected", String(selected));
    });
    showSelected();
    buttons.forEach(button => button.addEventListener("click", () => {
        if (button.dataset.region === currentRegion) return;
        currentRegion = button.dataset.region;
        currentPage = 1;
        showSelected();
        loadMovies();
    }));
}

/** 選んでいる年・邦画洋画・ページを URL に残す（再読み込みや URL の共有で同じ画面になる） */
function saveStateToUrl() {
    const query = new URLSearchParams({ year: currentYear, region: currentRegion, page: currentPage });
    history.replaceState(null, "", `?${query}`);
}

/**
 * その年に公開された作品のうち、評価の数が多い上位200作品を取り、
 * 評価の数と点数を合わせた点数の高い順に並べる
 */
async function fetchYear(year, region) {
    const key = `${year}:${region}:${apiLang()}`;
    if (cache.has(key)) return cache.get(key);

    const query = page => tmdb("/discover/movie", {
        language: apiLang(),
        include_adult: "false",
        sort_by: "vote_count.desc",
        page,
        primary_release_year: year,
        // 短編（45分未満）は除く
        "with_runtime.gte": 45,
        // 邦画＝元の言語が日本語、洋画＝それ以外（ホームの「邦画｜洋画」タブと同じ分け方）
        ...(region === "jp" ? { with_original_language: "ja" } : { without_original_language: "ja" }),
    });
    const first = await query(1);
    const lastPage = Math.min(first.total_pages, MAX_API_PAGES);
    const rest = await Promise.all(Array.from({ length: lastPage - 1 }, (_, i) => query(i + 2)));

    // ページの境目で同じ作品が2回出ることがあるので ID で重複を除く。
    // TMDB の言語の指定をすり抜ける作品があるので、元の言語もここで確かめる
    const byId = new Map();
    for (const movie of withoutAdult([first, ...rest].flatMap(data => data.results))) {
        if ((movie.original_language === "ja") === (region === "jp")) byId.set(movie.id, movie);
    }
    // 年ごとの候補には評価が数件しかない作品も多いので、評価の少ない作品を強めに割り引く（js/core/rating.js）
    const sorted = sortByWeightedScore([...byId.values()], { votesPercentile: 0.9 });
    cache.set(key, sorted);
    return sorted;
}

async function loadMovies() {
    saveStateToUrl();
    container.innerHTML = "";
    document.getElementById("pagination").innerHTML = "";
    loading.hidden = false;
    const year = currentYear, region = currentRegion;

    try {
        const all = await fetchYear(year, region);
        // 読み込み中に別の年・タブが選ばれたら、古い結果は表示しない
        if (year !== currentYear || region !== currentRegion) return;
        loading.hidden = true;

        const totalPages = Math.ceil(all.length / PER_PAGE);
        if (currentPage > totalPages) currentPage = Math.max(1, totalPages);
        const start = (currentPage - 1) * PER_PAGE;
        const movies = all.slice(start, start + PER_PAGE);
        if (movies.length === 0) {
            showMessage(container, t.empty, "padding:20px;");
            return;
        }

        const lists = await getUserLists();
        showCards(container, movies.map((movie, index) => createMovieCard(movie, {
            lists,
            rank: start + index + 1,
            meta: metaLine(`📅 ${formatSlashDate(movie.release_date)}　⭐ ${Number(movie.vote_average || 0).toFixed(1)}`),
        })));

        renderPagination(document.getElementById("pagination"), {
            current: currentPage,
            total: totalPages,
            onSelect: page => {
                currentPage = page;
                loadMovies();
                window.scrollTo(0, 0);
            },
        });
    } catch (error) {
        console.error(error);
        loading.hidden = true;
        showMessage(container, t.error, "");
    }
}

function updatePageText() {
    setText("text-pageTitle", t.pageTitle);
    setText("label-yearSelect", t.labelYearSelect);
    setText("tab-jp", t.tabJP);
    setText("tab-world", t.tabWorld);
    setText("text-loading", t.loading);
}
