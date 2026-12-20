// =============================================================
// ランキングページ（ranking.php）
// =============================================================
// タブ：邦画の名作 / 洋画の名作 / 歴代日本興収 / 歴代世界興収
// 1ページ目だけ、上位3作品を大きく表示する。

import { setText } from "../core/utils.js";
import { apiLang, isEnglish, pickLang } from "../core/lang.js";
import { tmdb, searchMoviesByTitles, getMovieDetails, withoutAdult } from "../core/tmdb.js";
import { getUserLists } from "../core/user-lists.js";
import { createMovieCard, scoreLine, showCards, showMessage, withPoster } from "../components/movie-card.js";
import { movieBadgeHtml } from "../components/badge.js";
import { getNowShowing } from "../core/now-showing.js";
import { renderPagination } from "../components/pagination.js";
import { JP_BOX_OFFICE } from "../data/box-office.js";
import { sortByWeightedScore } from "../core/rating.js";

const PER_PAGE = 20;
/** TMDB から取るのは、TMDB の何ページ分（1ページ20作品）までか（＝上位200作品） */
const MAX_PAGES = 10;
const TMDB_PAGE_SIZE = 20;

/**
 * 1ページ目だけは 23 作品にする
 *   1ページ目は上位3作品を表彰台に出すので、下のカードが 17 枚だと
 *   5列の画面で最後の段が 2 枚だけになり、並びが中途半端に見えていた。
 *   3 ＋ 20 にすると下のカードが 5列×4段・2列×10段にそろう
 */
const TOP3 = 3;

/** 読み込みのお知らせ（ページの見出しなどの文言は updatePageText） */
const messages = pickLang({
    ja: { noData: "データが見つかりませんでした。", error: "エラーが発生しました。" },
    en: { noData: "No data found.", error: "Something went wrong." },
});

/**
 * 興行収入の金額（data/box-office.js は「407.5億円」の形）
 * 英語表示では「¥40.75B」（B = 10億）にする
 */
function formatYen(revenue) {
    if (!isEnglish()) return revenue;
    const oku = parseFloat(revenue); // 「億」の単位の数
    return Number.isFinite(oku) ? `¥${(oku / 10).toFixed(2)}B` : revenue;
}
const FIRST_PAGE_SIZE = TOP3 + PER_PAGE;

/** そのページに出すのは、全体の何番目から何番目までか（start は含み、end は含まない） */
function pageRange(page) {
    if (page === 1) return { start: 0, end: FIRST_PAGE_SIZE };
    const start = FIRST_PAGE_SIZE + (page - 2) * PER_PAGE;
    return { start, end: start + PER_PAGE };
}

/** 全部で何作品あるとき、何ページになるか */
function pageCount(total) {
    return total <= FIRST_PAGE_SIZE ? 1 : 1 + Math.ceil((total - FIRST_PAGE_SIZE) / PER_PAGE);
}

/**
 * 名作タブの条件
 *   邦画の名作・洋画の名作 ＝ 元の言語が日本語か／それ以外かで分ける。
 *   並べ方は「評価の数」と「点数」の両方を使う（js/core/rating.js の sortByWeightedScore）。
 *   TMDB はどちらか一方の順にしか並べられないので、評価の数が多い上位 MAX_PAGES ページ分を
 *   まとめて取ってから、ここで全体を並べ替えてページに分ける
 *   （20作品ずつ取ってその中だけ並べ替えると、ページをまたいで順位が逆転するため）。
 *   対象は MASTERPIECE_FROM_YEAR 年以降に公開された作品だけ。条件がないと七人の侍・生きるなど
 *   昔の名作が多く並び、今の人が観たい作品のランキングになりにくかった。
 *   （歴代日本興収・歴代世界興収は「歴代」の記録なので、年の条件は付けない）
 */
const MASTERPIECE_FROM_YEAR = 1995;
const MASTERPIECE_BASE = { "primary_release_date.gte": `${MASTERPIECE_FROM_YEAR}-01-01`, sort_by: "vote_count.desc" };
const MASTERPIECE_QUERIES = {
    jp_masterpiece: { ...MASTERPIECE_BASE, with_original_language: "ja" },
    world_masterpiece: { ...MASTERPIECE_BASE, without_original_language: "ja" },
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

// ホームの「もっと見る」から来たときは、そのタブ（?type=jp_box など）で開く
const TAB_TYPES = ["jp_masterpiece", "world_masterpiece", "jp_box", "world_box"];
const typeFromUrl = new URLSearchParams(location.search).get("type");
let currentType = TAB_TYPES.includes(typeFromUrl) ? typeFromUrl : "jp_masterpiece";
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
    const tabs = document.querySelectorAll("#rankingTabs button[data-type]");
    const select = tab => tabs.forEach(other => {
        other.classList.toggle("active", other === tab);
        other.setAttribute("aria-selected", String(other === tab));
    });
    select([...tabs].find(tab => tab.dataset.type === currentType));
    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            select(tab);
            currentType = tab.dataset.type;
            currentPage = 1;
            loadRanking();
        });
    });
}

/** 興行収入リストのタイトルを TMDB の映画情報に変える（見つからなくても順位は残す） */
async function loadBoxOffice(list) {
    const { start, end } = pageRange(currentPage);
    const pageItems = list.slice(start, end);
    // 一覧は日本語の題名なので、探すのは日本語で。英語表示のときは、見つかった作品の英語の題名などを取り直す
    const found = await searchMoviesByTitles(pageItems.map(item => item.title));
    const english = new Map();
    if (isEnglish()) {
        const ids = found.filter(Boolean).map(movie => movie.id);
        const details = await getMovieDetails(ids, "en-US").catch(() => []);
        details.filter(Boolean).forEach(movie => english.set(movie.id, movie));
    }
    const movies = pageItems.map((item, i) => ({
        ...(found[i] ? (english.get(found[i].id) ?? found[i]) : { id: null, title: item.title, poster_path: null, vote_average: "-" }),
        custom_revenue: formatYen(item.revenue),
    }));
    return { movies, totalPages: pageCount(list.length) };
}

/**
 * 歴代世界興収 ＝ TMDB の世界の興行収入が多い順（自動）
 *   以前は手で書いたリストだったが、新しい大ヒット作が入らず古くなっていた
 *   （2026年の『スパイダーマン：ブランド・ニュー・デイ』が載っていなかった）。
 *   並べ替えの結果には金額が入っていないので、金額は各作品の詳細からまとめて取る（サーバーが1日保存する）
 *   TMDB は20作品ずつ返すが、このページの区切り（1ページ目は23作品）とずれるので、
 *   必要な範囲にかかる TMDB のページ（多くて2ページ）を取ってから切り出す
 */
async function loadWorldBoxOffice() {
    // ほかのタブと同じく上位200作品（TMDB の MAX_PAGES ページ分）までにする
    const limit = MAX_PAGES * TMDB_PAGE_SIZE;
    const range = pageRange(currentPage);
    const start = range.start;
    const end = Math.min(range.end, limit);
    const firstTmdbPage = Math.floor(start / TMDB_PAGE_SIZE) + 1;
    const lastTmdbPage = Math.floor((end - 1) / TMDB_PAGE_SIZE) + 1;
    const pages = await Promise.all(
        Array.from({ length: lastTmdbPage - firstTmdbPage + 1 }, (_, i) => tmdb("/discover/movie", {
            language: apiLang(), include_adult: "false", page: firstTmdbPage + i, sort_by: "revenue.desc",
        })),
    );
    const offset = (firstTmdbPage - 1) * TMDB_PAGE_SIZE;
    const pageItems = pages.flatMap(page => page.results).slice(start - offset, end - offset);
    const details = await getMovieDetails(withoutAdult(pageItems).map(movie => movie.id));
    const movies = details.filter(movie => movie?.revenue > 0).map(movie => ({
        ...movie,
        custom_revenue: pickLang({
            ja: `${(movie.revenue / 1e8).toFixed(2)}億ドル`,
            en: `${Math.round(movie.revenue / 1e6).toLocaleString("en-US")}M`,
        }),
    }));
    const total = Math.min(pages[0].total_results, limit);
    return { movies, totalPages: pageCount(total) };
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
        masterpieceCache.set(key, sortByWeightedScore([...byId.values()]));
    }
    const sorted = masterpieceCache.get(key);
    const { start, end } = pageRange(currentPage);
    return { movies: sorted.slice(start, end), totalPages: pageCount(sorted.length) };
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
            showMessage(el.grid, messages.noData);
            return;
        }

        // 上位3作品はカード部品を使わずに作るので、「公開中」を正しく付けられるよう
        // 上映中のデータ（自動判定）が届いてから表示する。失敗してもランキングは出す
        const [lists] = await Promise.all([getUserLists(), getNowShowing().catch(() => null)]);
        if (currentPage === 1) {
            showTop3(movies.slice(0, TOP3), lists);
            showGrid(movies.slice(TOP3), TOP3 + 1, lists);
        } else {
            showGrid(movies, pageRange(currentPage).start + 1, lists);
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
        showMessage(el.grid, messages.error, "color:#fff;");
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
