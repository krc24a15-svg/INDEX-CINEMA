// =============================================================
// 公開予定の映画（upcoming.php?region=jp&page=1）
// =============================================================
// 明日以降に日本で公開される映画を人気順に表示する。
// 古い映画のリバイバル上映は除く（2年以内に作られたものだけ）。

import { setText, formatSlashDate, toIsoDate } from "../core/utils.js";
import { apiLang, pickLang } from "../core/lang.js";
import { tmdb, withoutAdult } from "../core/tmdb.js";
import { getUserLists } from "../core/user-lists.js";
import { createMovieCard, metaLine, showCards, showMessage } from "../components/movie-card.js";
import { UPCOMING_BADGE } from "../components/badge.js";
import { renderPagination } from "../components/pagination.js";

const PER_PAGE = 20;
/** TMDB に問い合わせるページ数の上限（公開予定は多くても100作品ほどなので、普段は5ページ前後で終わる） */
const MAX_API_PAGES = 20;

const params = new URLSearchParams(location.search);
const page = Math.max(1, Number(params.get("page")) || 1);
const region = params.get("region") === "world" ? "world" : "jp";
const container = document.getElementById("movieList");
const loading = document.getElementById("loading");

const t = pickLang({
    ja: { pageTitle: "公開予定の映画", loading: "読み込み中...", tabJP: "邦画", tabWorld: "洋画", empty: "公開予定の映画は見つかりませんでした。", error: "読み込みに失敗しました。" },
    en: { pageTitle: "Upcoming Movies", loading: "Loading...", tabJP: "Japanese", tabWorld: "International", empty: "No upcoming movies found.", error: "Failed to load." },
});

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

/**
 * 明日以降に日本で公開される映画を、人気順にすべて集める
 *   以前は TMDB のページを1つずつ順番に取り、ページ数も TMDB が返す数をそのまま使っていた。
 *   ここで公開日などをさらに絞り込むので、実際の作品数は TMDB の数より少なく、
 *   ページ送りに中身のないページが出ていた（押すと「見つかりませんでした」になり戻れない）。
 *   今は最初の1ページで全体のページ数を知り、残りを同時に取ってから、本当の件数でページを分ける。
 */
async function fetchUpcoming() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    const twoYearsAgo = new Date();
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);

    const query = apiPage => tmdb("/discover/movie", {
        language: apiLang(),
        region: "JP",
        sort_by: "popularity.desc",
        include_adult: "false",
        page: apiPage,
        "release_date.gte": toIsoDate(tomorrow),
        with_release_type: "3|2",
        "primary_release_date.gte": toIsoDate(twoYearsAgo),
        // 邦画＝元の言語が日本語、洋画＝それ以外（ホームの「邦画｜洋画」タブと同じ分け方）
        ...(region === "jp" ? { with_original_language: "ja" } : { without_original_language: "ja" }),
    });

    const first = await query(1);
    const lastPage = Math.min(first.total_pages, MAX_API_PAGES);
    const rest = await Promise.all(Array.from({ length: lastPage - 1 }, (_, i) => query(i + 2)));

    // TMDB の言語の指定をすり抜ける作品があるので、ここでも確かめる。
    // 日本で一度公開済みの作品が、再上映の日付で入ってくることがあるので、日本の公開日が明日以降のものだけにする
    const seen = new Set();
    return withoutAdult([first, ...rest].flatMap(data => data.results)).filter(movie => {
        if (seen.has(movie.id)) return false;
        seen.add(movie.id);
        return (movie.original_language === "ja") === (region === "jp")
            && movie.release_date && new Date(movie.release_date) >= tomorrow;
    });
}

async function loadUpcoming() {
    loading.hidden = false;
    try {
        const all = await fetchUpcoming();
        const totalPages = Math.ceil(all.length / PER_PAGE);
        // URL に存在しないページ番号が書かれていたら、最後のページを開き直す
        if (page > totalPages && totalPages > 0) {
            location.replace(`?region=${region}&page=${totalPages}`);
            return;
        }
        const start = (page - 1) * PER_PAGE;
        const movies = all.slice(start, start + PER_PAGE);
        loading.hidden = true;

        if (movies.length === 0) {
            showMessage(container, t.empty, "padding:20px;");
            return;
        }

        const lists = await getUserLists();
        showCards(container, movies.map((movie, index) => createMovieCard(movie, {
            lists,
            rank: start + index + 1,
            badge: UPCOMING_BADGE,
            meta: metaLine(`📅 ${formatSlashDate(movie.release_date)}`),
        })));
        showPagination(totalPages);
    } catch (error) {
        console.error(error);
        loading.hidden = true;
        showMessage(container, t.error, "");
    }
}

function showPagination(totalPages) {
    renderPagination(document.getElementById("pagination"), {
        current: page,
        total: totalPages,
        hrefFor: p => `?region=${region}&page=${p}`,
        edges: true,
    });
}

function updatePageText() {
    setText("text-pageTitle", t.pageTitle);
    setText("text-loading", t.loading);
    setText("tab-jp", t.tabJP);
    setText("tab-world", t.tabWorld);
}
