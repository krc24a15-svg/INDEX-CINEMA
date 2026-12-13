// =============================================================
// ランキングページ（ranking.php）
// =============================================================
// タブ：邦画の名作 / 洋画の名作 / 歴代日本興収 / 歴代世界興収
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
/** TMDB から取るタブで、何ページ（1ページ20作品）まで見せるか */
const MAX_PAGES = 10;

/**
 * 名作タブの条件
 *   邦画の名作・洋画の名作 ＝ 元の言語が日本語か／それ以外かで分ける。
 *   並べ方は「評価の数」と「点数」の両方を使う（weightedScore）。
 *   TMDB はどちらか一方の順にしか並べられないので、評価の数が多い上位 MAX_PAGES ページ分を
 *   まとめて取ってから、ここで全体を並べ替えてページに分ける
 *   （20作品ずつ取ってその中だけ並べ替えると、ページをまたいで順位が逆転するため）。
 */
const MASTERPIECE_QUERIES = {
    jp_masterpiece: { with_original_language: "ja", sort_by: "vote_count.desc" },
    world_masterpiece: { without_original_language: "ja", sort_by: "vote_count.desc" },
};

/** 並べ替え済みの名作リスト（タブ・言語ごとに1回だけ作る） */
const masterpieceCache = new Map();

/**
 * 自前のリストで並べるタブ
 *   日本の興行収入は TMDB にない（TMDB が持っているのは世界の合計だけ）ので、手で管理する
 */
const BOX_OFFICE_LISTS = {
    jp_box: JP_BOX_OFFICE,
};

let currentType = "jp_masterpiece";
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
    return { movies, totalPages: Math.min(data.total_pages, MAX_PAGES) };
}

/**
 * 評価の数と点数を合わせた点数（ベイズ平均。IMDb のトップ250と同じ考え方）
 *   点数 ＝ (v ÷ (v + m)) × R ＋ (m ÷ (v + m)) × C
 *     R ＝ その作品の点数、v ＝ その作品の評価の数
 *     C ＝ 候補全体の平均点、m ＝ 候補の評価の数の真ん中の値（中央値）
 *   評価が少ない作品ほど点数が全体の平均点 C に引き寄せられる。
 *   「1人だけが10点を付けた作品」が上に来ず、点数が高くて評価も多い作品が上に来る。
 */
function weightedScore(movie, average, minVotes) {
    const v = movie.vote_count, r = movie.vote_average;
    return (v / (v + minVotes)) * r + (minVotes / (v + minVotes)) * average;
}

function median(numbers) {
    const sorted = [...numbers].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

async function loadMasterpieces(type) {
    const key = `${type}:${apiLang()}`;
    if (!masterpieceCache.has(key)) {
        const pages = await Promise.all(Array.from({ length: MAX_PAGES }, (_, i) => tmdb("/discover/movie", {
            language: apiLang(), include_adult: "false", page: i + 1, ...MASTERPIECE_QUERIES[type],
        })));
        // 同じ作品がページの境目で2回出ることがあるので、IDで重複を除く。
        // TMDB の「日本語以外」の指定をすり抜けて『千と千尋の神隠し』が洋画に混ざったので、
        // 元の言語をここでも確かめる
        const wantJapanese = type === "jp_masterpiece";
        const byId = new Map();
        for (const movie of withoutAdult(pages.flatMap(page => page.results))) {
            if ((movie.original_language === "ja") === wantJapanese) byId.set(movie.id, movie);
        }
        const pool = [...byId.values()];

        const average = pool.reduce((sum, movie) => sum + movie.vote_average, 0) / pool.length;
        const minVotes = median(pool.map(movie => movie.vote_count));
        masterpieceCache.set(key, pool
            .map(movie => ({ movie, score: weightedScore(movie, average, minVotes) }))
            .sort((a, b) => b.score - a.score)
            .map(({ movie }) => movie));
    }
    const sorted = masterpieceCache.get(key);
    return {
        movies: sorted.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE),
        totalPages: Math.ceil(sorted.length / PER_PAGE),
    };
}

async function loadRanking() {
    el.loading.hidden = false;
    el.top3.innerHTML = "";
    el.top3.style.display = "none";
    el.grid.innerHTML = "";
    el.pagination.innerHTML = "";

    try {
        const { movies, totalPages } = currentType === "world_box"
            ? await loadWorldBoxOffice()
            : BOX_OFFICE_LISTS[currentType]
                ? await loadBoxOffice(BOX_OFFICE_LISTS[currentType])
                : await loadMasterpieces(currentType);
        el.loading.hidden = true;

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
        el.loading.hidden = true;
        showMessage(el.grid, "エラーが発生しました。", "color:#fff;");
    }
}

/** 興行収入のときは金額、それ以外は評価 */
function scoreHtml(movie) {
    return movie.custom_revenue
        ? scoreLine(`💰 ${movie.custom_revenue}`, "div")
        : scoreLine(`⭐ ${Number(movie.vote_average || 0).toFixed(1)}${voteCountText(movie)}`, "div");
}

/** 名作タブは評価の数も順位に使うので、点数の横に件数も出す */
function voteCountText(movie) {
    if (!MASTERPIECE_QUERIES[currentType] || !movie.vote_count) return "";
    return pickLang({
        ja: `（${movie.vote_count.toLocaleString("ja-JP")}件）`,
        en: ` (${movie.vote_count.toLocaleString("en-US")})`,
    });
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
            pageTitle: "映画ランキング", tabJpMasterpiece: "邦画の名作", tabWorldMasterpiece: "洋画の名作", tabJpBox: "歴代日本興収",
            tabWorldBox: "歴代世界興収", loading: "読み込み中...",
        },
        en: {
            pageTitle: "Movie Ranking", tabJpMasterpiece: "Japanese Masterpieces", tabWorldMasterpiece: "International Masterpieces", tabJpBox: "JP Box Office",
            tabWorldBox: "World Box Office", loading: "Loading...",
        },
    });
    setText("text-pageTitle", t.pageTitle);
    setText("tab-jp-masterpiece", t.tabJpMasterpiece);
    setText("tab-world-masterpiece", t.tabWorldMasterpiece);
    setText("tab-jp-box", t.tabJpBox);
    setText("tab-world-box", t.tabWorldBox);
    setText("text-loading", t.loading);
}
