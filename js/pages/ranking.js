// =============================================================
// ランキングページ（ranking.php）
// =============================================================
// タブ：国内人気 / 海外人気 / 歴代日本興収 / 歴代世界興収 / 視聴数順
// 1ページ目だけ、上位3作品を大きく表示する。

import { setText } from "../core/utils.js";
import { apiLang, pickLang } from "../core/lang.js";
import { tmdb, searchMoviesByTitles, getMovieDetails, withoutAdult } from "../core/tmdb.js";
import { getUserLists } from "../core/user-lists.js";
import { createMovieCard, scoreLine, showCards, showMessage, withPoster } from "../components/movie-card.js";
import { movieBadgeHtml } from "../components/badge.js";
import { getNowShowing } from "../core/now-showing.js";
import { renderPagination } from "../components/pagination.js";
import { JP_BOX_OFFICE } from "../data/box-office.js";

const PER_PAGE = 20;

/** TMDB で並べ替えるタブの条件 */
const DISCOVER_QUERIES = {
    jp_pop: { with_original_language: "ja", sort_by: "popularity.desc", "vote_count.gte": 200 },
    world_pop: { without_original_language: "ja", sort_by: "popularity.desc" },
    view_count: { sort_by: "vote_count.desc" },
};

/**
 * 自前のリストで並べるタブ
 *   日本の興行収入は TMDB にない（TMDB が持っているのは世界の合計だけ）ので、手で管理する
 */
const BOX_OFFICE_LISTS = {
    jp_box: JP_BOX_OFFICE,
};

/** 歴代世界興収は TMDB の興行収入の順で自動。上位何ページ（1ページ20作品）まで見せるか */
const WORLD_BOX_MAX_PAGES = 10;

let currentType = "jp_pop";
let currentPage = 1;

const el = {
    loading: document.getElementById("loading"),
    top3: document.getElementById("top3Area"),
    grid: document.getElementById("rankingGrid"),
    pagination: document.getElementById("pagination"),
};

initTabs();
updatePageText();
loadRanking();

function initTabs() {
    const tabs = document.querySelectorAll(".ranking-tab");
    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            tabs.forEach(t => t.classList.remove("active"));
            tab.classList.add("active");
            currentType = tab.dataset.type;
            currentPage = 1;
            loadRanking();
        });
    });
}

/**
 * 「国内人気」の並べ替え用の点数（IMDb の加重平均 + 投票数のボーナス）
 * 票が少ない作品は、評価が高くても全体の平均に引き寄せられる。
 */
function rankingScore(m) {
    const votes = m.vote_count;
    if (votes < 50) return -100;
    const minVotes = 500;
    const average = 6.0;
    const weighted = (votes / (votes + minVotes)) * m.vote_average + (minVotes / (votes + minVotes)) * average;
    return weighted + Math.log10(votes) * 1.5;
}

/** 興行収入リストのタイトルを TMDB の映画情報に変える（見つからなくても順位は残す） */
async function loadBoxOffice(list) {
    const pageItems = list.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);
    const found = await searchMoviesByTitles(pageItems.map(item => item.title));
    const movies = pageItems.map((item, i) => ({
        ...(found[i] ?? { id: null, title: item.title, poster_path: null, vote_average: "-" }),
        custom_revenue: item.revenue,
    }));
    return { movies, totalPages: Math.ceil(list.length / PER_PAGE) };
}

/**
 * 歴代世界興収 ＝ TMDB の世界の興行収入が多い順（自動）
 *   以前は手で書いたリストだったが、新しい大ヒット作が入らず古くなっていた
 *   （2026年の『スパイダーマン：ブランド・ニュー・デイ』が載っていなかった）。
 *   並べ替えの結果には金額が入っていないので、金額は各作品の詳細からまとめて取る（サーバーが1日保存する）
 */
async function loadWorldBoxOffice() {
    const data = await tmdb("/discover/movie", {
        language: apiLang(), include_adult: "false", page: currentPage, sort_by: "revenue.desc",
    });
    const details = await getMovieDetails(withoutAdult(data.results).map(movie => movie.id));
    const movies = details.filter(movie => movie?.revenue > 0).map(movie => ({
        ...movie,
        custom_revenue: pickLang({
            ja: `${(movie.revenue / 1e8).toFixed(2)}億ドル`,
            en: `${Math.round(movie.revenue / 1e6).toLocaleString("en-US")}M`,
        }),
    }));
    return { movies, totalPages: Math.min(data.total_pages, WORLD_BOX_MAX_PAGES) };
}

async function loadDiscover(type) {
    const data = await tmdb("/discover/movie", {
        language: apiLang(), include_adult: "false", page: currentPage, ...DISCOVER_QUERIES[type],
    });
    const movies = withoutAdult(data.results);
    if (type === "jp_pop") movies.sort((a, b) => rankingScore(b) - rankingScore(a));
    return { movies, totalPages: data.total_pages };
}

async function loadRanking() {
    el.loading.style.display = "block";
    el.top3.innerHTML = "";
    el.top3.style.display = "none";
    el.grid.innerHTML = "";
    el.pagination.innerHTML = "";

    try {
        const { movies, totalPages } = currentType === "world_box"
            ? await loadWorldBoxOffice()
            : BOX_OFFICE_LISTS[currentType]
                ? await loadBoxOffice(BOX_OFFICE_LISTS[currentType])
                : await loadDiscover(currentType);
        el.loading.style.display = "none";

        if (movies.length === 0) {
            showMessage(el.grid, "データが見つかりませんでした。");
            return;
        }

        // 上位3作品はカード部品を使わずに作るので、「公開中」を正しく付けられるよう
        // 上映中のデータ（自動判定）が届いてから表示する。失敗してもランキングは出す
        const [lists] = await Promise.all([getUserLists(), getNowShowing().catch(() => null)]);
        if (currentPage === 1) {
            showTop3(movies.slice(0, 3), lists);
            showGrid(movies.slice(3), 4, lists);
        } else {
            showGrid(movies, (currentPage - 1) * PER_PAGE + 1, lists);
        }

        renderPagination(el.pagination, {
            current: currentPage,
            total: totalPages,
            onSelect: page => {
                currentPage = page;
                loadRanking();
                window.scrollTo(0, 0);
            },
        });
    } catch (err) {
        console.error(err);
        el.loading.style.display = "none";
        showMessage(el.grid, "エラーが発生しました。", "color:#fff;");
    }
}

/** 興行収入のときは金額、それ以外は評価 */
function scoreHtml(movie) {
    return movie.custom_revenue
        ? scoreLine(`💰 ${movie.custom_revenue}`, "div")
        : scoreLine(`⭐ ${movie.vote_average}`, "div");
}

/** 公開中・公開予定は自動判定（以前は興行収入リストに手で「公開中」と書いていた） */
function badgeHtml(movie) {
    return movieBadgeHtml(movie);
}

function showTop3(movies, lists) {
    el.top3.style.display = "flex";
    showCards(el.top3, movies.map((movie, index) => {
        const rank = index + 1;
        return createMovieCard(movie, {
            lists,
            rank,
            badge: badgeHtml(movie),
            meta: movie.custom_revenue || movie.vote_average ? scoreHtml(movie) : "",
            posterSize: "w500",
            className: `top-card-wrapper rank-${rank}`,
            rankClass: "rank-badge-large",
            before: rank === 1 ? '<div class="crown-icon">👑</div>' : "",
        });
    }));
}

function showGrid(movies, startRank, lists) {
    // 順位がずれないよう、先に順位を決めてから画像のない作品を除く
    const ranked = movies.map((movie, index) => ({ movie, rank: startRank + index }));
    showCards(el.grid, ranked
        .filter(({ movie }) => withPoster([movie]).length > 0)
        .map(({ movie, rank }) => createMovieCard(movie, { lists, rank, badge: badgeHtml(movie), meta: scoreHtml(movie) })));
}

function updatePageText() {
    const t = pickLang({
        ja: {
            pageTitle: "映画ランキング", tabJpPop: "国内人気", tabWorldPop: "海外人気", tabJpBox: "歴代日本興収",
            tabWorldBox: "歴代世界興収", tabViewCount: "視聴数順", loading: "読み込み中...",
        },
        en: {
            pageTitle: "Movie Ranking", tabJpPop: "Popular in Japan", tabWorldPop: "Global Popular", tabJpBox: "JP Box Office",
            tabWorldBox: "World Box Office", tabViewCount: "Most Viewed", loading: "Loading...",
        },
    });
    setText("text-pageTitle", t.pageTitle);
    setText("tab-jp-pop", t.tabJpPop);
    setText("tab-world-pop", t.tabWorldPop);
    setText("tab-jp-box", t.tabJpBox);
    setText("tab-world-box", t.tabWorldBox);
    setText("tab-view-count", t.tabViewCount);
    setText("text-loading", t.loading);
}
