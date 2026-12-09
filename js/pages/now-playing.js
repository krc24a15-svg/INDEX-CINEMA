// =============================================================
// 上映中の映画（now_playing.php）
// =============================================================
// data/now-showing.js のタイトルを TMDB で探して、20件ずつ表示する。

import { setText, formatSlashDate } from "../core/utils.js";
import { pickLang } from "../core/lang.js";
import { findMoviesByTitles, withoutAdult } from "../core/tmdb.js";
import { getUserLists } from "../core/user-lists.js";
import { createMovieCard, metaLine, showCards, showMessage } from "../components/movie-card.js";
import { NOW_SHOWING_BADGE } from "../components/badge.js";
import { renderPagination } from "../components/pagination.js";
import { NOW_SHOWING_TITLES } from "../data/now-showing.js";

const PER_PAGE = 20;
const container = document.getElementById("movieList");
const loading = document.getElementById("loading");
let currentPage = 1;
/** 全タイトルの検索結果（ページを切り替えても検索し直さない） */
let allMovies = null;

updatePageText();
showPage();

async function showPage() {
    container.innerHTML = "";
    loading.style.display = "block";
    const errorStyle = "color:#fff; text-align:center; width:100%; margin-top:30px;";

    try {
        allMovies ??= withoutAdult(await findMoviesByTitles(NOW_SHOWING_TITLES));
        loading.style.display = "none";

        if (allMovies.length === 0) {
            showMessage(container, "該当する作品が見つかりませんでした。", errorStyle);
            return;
        }

        const lists = await getUserLists();
        const start = (currentPage - 1) * PER_PAGE;
        showCards(container, allMovies.slice(start, start + PER_PAGE).map((movie, index) =>
            createMovieCard(movie, {
                lists,
                rank: start + index + 1,
                badge: NOW_SHOWING_BADGE,
                meta: metaLine(`📅 ${formatSlashDate(movie.release_date)}`),
            })));

        renderPagination(document.getElementById("pagination"), {
            current: currentPage,
            total: Math.ceil(allMovies.length / PER_PAGE),
            onSelect: page => {
                currentPage = page;
                showPage();
                window.scrollTo(0, 0);
            },
        });
    } catch (err) {
        console.error(err);
        loading.style.display = "none";
        showMessage(container, `エラーが発生しました: ${err.message}`, errorStyle);
    }
}

function updatePageText() {
    const t = pickLang({
        ja: { pageTitle: "上映中の映画", loading: "読み込み中..." },
        en: { pageTitle: "Now Playing", loading: "Loading..." },
    });
    setText("text-pageTitle", t.pageTitle);
    setText("text-loading", t.loading);
}
