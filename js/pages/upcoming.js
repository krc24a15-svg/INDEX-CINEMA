// =============================================================
// 公開予定の映画（upcoming.php?region=jp&page=1）
// =============================================================
// 明日以降に日本で公開される映画を人気順に表示する。
// 古い映画のリバイバル上映は除く（2年以内に作られたものだけ）。

import { setText, formatSlashDate, toIsoDate } from "../core/utils.js";
import { apiLang, isEnglish, pickLang } from "../core/lang.js";
import { tmdb, withoutAdult } from "../core/tmdb.js";
import { getUserLists } from "../core/user-lists.js";
import { createMovieCard, metaLine, showCards, showMessage } from "../components/movie-card.js";
import { renderPagination } from "../components/pagination.js";

const PER_PAGE = 20;
/** TMDB に問い合わせるページ数の上限（絞り込みで減るので何ページか続けて取る） */
const MAX_API_PAGES = 20;

const params = new URLSearchParams(location.search);
const page = Number(params.get("page")) || 1;
const region = params.get("region") || "jp";
const container = document.getElementById("movieList");

initRegionSwitch();
updatePageText();
loadUpcoming();

function initRegionSwitch() {
    document.querySelectorAll(".sub-tab-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.region === region);
        btn.addEventListener("click", () => {
            location.href = `?region=${btn.dataset.region}&page=1`;
        });
    });
}

/** 公開日に合わせたバッジ（45日以内なら公開中、未来なら公開予定） */
function releaseBadge(movie) {
    if (!movie.release_date) return "";
    const diffDays = (new Date() - new Date(movie.release_date)) / (1000 * 60 * 60 * 24);
    if (diffDays >= 0 && diffDays <= 45) return `<div class="now-showing-badge">${isEnglish() ? "Now Showing" : "公開中"}</div>`;
    if (diffDays < 0) return `<div class="upcoming-badge">${isEnglish() ? "Coming Soon" : "公開予定"}</div>`;
    return "";
}

async function loadUpcoming() {
    showMessage(container, "読み込み中...", "color:#fff; padding:20px;");

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    const twoYearsAgo = new Date();
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);

    const needed = page * PER_PAGE + 1;
    let collected = [];
    let totalApiPages = 1;

    try {
        for (let apiPage = 1; apiPage <= MAX_API_PAGES; apiPage++) {
            const data = await tmdb("/discover/movie", {
                language: apiLang(),
                region: "JP",
                sort_by: "popularity.desc",
                include_adult: "false",
                page: apiPage,
                "release_date.gte": toIsoDate(tomorrow),
                with_release_type: "3|2",
                "primary_release_date.gte": toIsoDate(twoYearsAgo),
                with_original_language: region === "jp" ? "ja" : undefined,
            });
            totalApiPages = data.total_pages;

            const results = withoutAdult(data.results).filter(movie =>
                (region === "jp" ? movie.original_language === "ja" : movie.original_language !== "ja")
                && movie.release_date && new Date(movie.release_date) >= tomorrow);
            collected = collected.concat(results);

            if (collected.length >= needed || apiPage >= data.total_pages) break;
        }

        const start = (page - 1) * PER_PAGE;
        const movies = collected.slice(start, start + PER_PAGE);
        if (movies.length === 0) {
            showMessage(container, "公開予定の映画は見つかりませんでした。", "padding:20px;");
            return;
        }

        const lists = await getUserLists();
        showCards(container, movies.map((movie, index) => createMovieCard(movie, {
            lists,
            rank: start + index + 1,
            badge: releaseBadge(movie),
            meta: metaLine(`📅 ${formatSlashDate(movie.release_date)}`),
        })));

        renderPagination(document.getElementById("pagination"), {
            current: page,
            total: totalApiPages,
            hrefFor: p => `?region=${region}&page=${p}`,
            edges: true,
        });
    } catch (error) {
        console.error(error);
        showMessage(container, "読み込みに失敗しました。", "");
    }
}

function updatePageText() {
    const t = pickLang({
        ja: { pageTitle: "公開予定の映画", tabJP: "日本 (JP)", tabWorld: "海外 (World)" },
        en: { pageTitle: "Upcoming Movies", tabJP: "Japan (JP)", tabWorld: "International" },
    });
    setText("text-pageTitle", t.pageTitle);
    setText("tab-jp", t.tabJP);
    setText("tab-world", t.tabWorld);
}
