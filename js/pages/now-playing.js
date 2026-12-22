// =============================================================
// 上映中の映画（now_playing.php）
// =============================================================
// サーバーが自動で判定した上映中の映画（api/now_showing.php）を、
// 「邦画｜洋画」のタブで切り替えて20件ずつ表示する。
//   上映中の決め方：日本で劇場公開されてから30日以内はすべて／31〜90日は注目度の高い上位30作品

import { setText, formatSlashDate } from "../core/utils.js";
import { section } from "../core/lang.js";
import { getNowShowing } from "../core/now-showing.js";
import { getUserLists } from "../core/user-lists.js";
import { createMovieCard, metaLine, showCards, showMessage } from "../components/movie-card.js";
import { NOW_SHOWING_BADGE } from "../components/badge.js";
import { renderPagination } from "../components/pagination.js";

const PER_PAGE = 20;
const container = document.getElementById("movieList");
const loading = document.getElementById("loading");
const tabs = document.getElementById("originTabs");
// ホームの「もっと見る」から来たときは、選んでいたタブ（?origin=foreign）で開く
let origin = new URLSearchParams(location.search).get("origin") === "foreign" ? "foreign" : "jp";
let currentPage = 1;

const t = section("nowPlaying");

updatePageText();
tabs?.addEventListener("click", e => {
    const button = e.target.closest("button[data-origin]");
    if (!button || button.dataset.origin === origin) return;
    origin = button.dataset.origin;
    currentPage = 1;
    showPage();
});
showPage();

async function showPage() {
    container.innerHTML = "";
    loading.hidden = false;
    const errorStyle = "color:#fff; text-align:center; width:100%; margin-top:30px;";
    tabs?.querySelectorAll("button[data-origin]").forEach(button => {
        const selected = button.dataset.origin === origin;
        button.classList.toggle("active", selected);
        button.setAttribute("aria-selected", String(selected));
    });

    try {
        const data = await getNowShowing();
        const movies = data[origin];
        loading.hidden = true;
        setText("nowPlayingDesc", t.desc(origin === "jp" ? t.tabJp : t.tabForeign, data.rules.all_days, data.rules.popular_days, data.rules.popular_top));

        if (movies.length === 0) {
            showMessage(container, t.empty, errorStyle);
            document.getElementById("pagination").innerHTML = "";
            return;
        }

        const lists = await getUserLists();
        const start = (currentPage - 1) * PER_PAGE;
        showCards(container, movies.slice(start, start + PER_PAGE).map((movie, index) =>
            createMovieCard(movie, {
                lists,
                rank: start + index + 1,
                badge: NOW_SHOWING_BADGE,
                // 再上映の作品もあるので、元の公開日ではなく日本で上映が始まった日を出す
                meta: metaLine(`📅 ${formatSlashDate(movie.jp_release_date || movie.release_date)} ${t.released}`),
            })));

        renderPagination(document.getElementById("pagination"), {
            current: currentPage,
            total: Math.ceil(movies.length / PER_PAGE),
            onSelect: page => {
                currentPage = page;
                showPage();
                window.scrollTo(0, 0);
            },
        });
    } catch (err) {
        console.error(err);
        loading.hidden = true;
        showMessage(container, `${t.error}: ${err.message}`, errorStyle);
    }
}

function updatePageText() {
    setText("text-pageTitle", t.pageTitle);
    setText("text-loading", t.loading);
    tabs?.querySelector('[data-origin="jp"]')?.replaceChildren(t.tabJp);
    tabs?.querySelector('[data-origin="foreign"]')?.replaceChildren(t.tabForeign);
}
