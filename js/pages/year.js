// =============================================================
// 公開年別の映画（year.php?year=2024）
// =============================================================

import { setText, formatSlashDate } from "../core/utils.js";
import { apiLang, pickLang } from "../core/lang.js";
import { tmdb, withoutAdult } from "../core/tmdb.js";
import { getUserLists } from "../core/user-lists.js";
import { createMovieCard, metaLine, showCards, showMessage } from "../components/movie-card.js";
import { renderPagination } from "../components/pagination.js";

const FIRST_YEAR = 1950;
const THIS_YEAR = new Date().getFullYear();

/** 映画以外（ライブ映像・記念作品など）や成人向けが混ざるのを防ぐ言葉 */
const NG_WORDS = [
    "エロ", "官能", "濡れ", "人妻", "巨乳", "痴漢", "性", "陵辱", "SM", "MARIGOLD",
    "Document", "ドキュメント", "Produce", "Produced", "Anniversary", "記念",
    "Final", "Tour", "ツアー", "NJPW", "IWGP", "Perfume",
];

const container = document.getElementById("movieList");
const yearParam = Number(new URLSearchParams(location.search).get("year"));
let currentYear = yearParam >= FIRST_YEAR && yearParam <= THIS_YEAR + 5 ? yearParam : THIS_YEAR;
let currentRegion = "jp";
let currentPage = 1;

initYearSelect();
initRegionSwitch();
updatePageText();
loadMovies();

function initYearSelect() {
    const select = document.getElementById("yearSelect");
    for (let y = THIS_YEAR; y >= FIRST_YEAR; y--) {
        select.add(new Option(`${y}年`, y));
    }
    select.value = currentYear;
    select.addEventListener("change", () => {
        currentYear = Number(select.value);
        currentPage = 1;
        loadMovies();
    });
}

function initRegionSwitch() {
    const btns = document.querySelectorAll(".sub-tab-btn");
    btns.forEach(btn => {
        btn.classList.toggle("active", btn.dataset.region === currentRegion);
        btn.addEventListener("click", () => {
            btns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            currentRegion = btn.dataset.region;
            currentPage = 1;
            loadMovies();
        });
    });
}

function yearQuery() {
    // 今年以降は「公開日の範囲」で探した方が多く見つかる
    if (currentYear >= THIS_YEAR) {
        return { "primary_release_date.gte": `${currentYear}-01-01`, "primary_release_date.lte": `${currentYear}-12-31` };
    }
    return { primary_release_year: currentYear, "vote_count.gte": 5, "with_runtime.gte": 45 };
}

function regionQuery() {
    return currentRegion === "jp"
        ? { region: "JP", with_original_language: "ja" }
        : { without_original_language: "ja" };
}

/** 評価と投票数で並べ替える点数 */
function yearScore(m) {
    let score = m.vote_average * Math.log10(m.vote_count + 1);
    if (m.vote_count >= 20000 && m.vote_average >= 7.5) score += 15;
    else if (m.vote_count >= 10000 && m.vote_average >= 7) score += 12;
    else if (m.vote_count >= 5000 && m.vote_average >= 8) score += 10;
    else if (m.vote_count >= 7500 && m.vote_average >= 7) score += 8;
    else if (m.vote_count >= 3000 && m.vote_average >= 8) score += 7;
    else if (m.vote_count >= 1000 && m.vote_average >= 7.5) score += 5;
    else if (m.vote_count >= 500 && m.vote_average >= 7) score += 3;
    else if (m.vote_average >= 8) score += 2;
    else if (m.vote_average < 5) score -= 3;
    else score += Math.log10(m.vote_count + 1);
    return score;
}

async function loadMovies() {
    showMessage(container, "読み込み中...", "color:#fff; padding:20px;");

    try {
        const data = await tmdb("/discover/movie", {
            language: apiLang(), sort_by: "popularity.desc", page: currentPage, include_adult: "false",
            ...yearQuery(), ...regionQuery(),
        });
        const movies = withoutAdult(data.results)
            .filter(m => !NG_WORDS.some(w => m.title?.includes(w) || m.overview?.includes(w)))
            .sort((a, b) => yearScore(b) - yearScore(a));

        if (movies.length === 0) {
            showMessage(container, "該当する映画がありません。", "padding:20px;");
        } else {
            const lists = await getUserLists();
            const startRank = (currentPage - 1) * 20 + 1;
            showCards(container, movies.map((movie, index) => createMovieCard(movie, {
                lists,
                rank: startRank + index,
                meta: metaLine(`📅 ${formatSlashDate(movie.release_date)}`),
            })));
        }

        renderPagination(document.getElementById("pagination"), {
            current: currentPage,
            total: data.total_pages,
            onSelect: page => {
                currentPage = page;
                loadMovies();
                window.scrollTo(0, 0);
            },
        });
    } catch (error) {
        console.error(error);
        showMessage(container, "読み込みに失敗しました。", "");
    }
}

function updatePageText() {
    const t = pickLang({
        ja: { pageTitle: "公開年別映画", labelYearSelect: "年を選択:", tabJP: "日本 (JP)", tabWorld: "海外 (World)" },
        en: { pageTitle: "Movies by Year", labelYearSelect: "Select Year:", tabJP: "Japan (JP)", tabWorld: "International" },
    });
    setText("text-pageTitle", t.pageTitle);
    setText("label-yearSelect", t.labelYearSelect);
    setText("tab-jp", t.tabJP);
    setText("tab-world", t.tabWorld);
}
