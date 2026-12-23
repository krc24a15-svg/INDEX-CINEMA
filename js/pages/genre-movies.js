// =============================================================
// ジャンル別の映画（genre-movies.php?genreId=28&genreId2=878&sort=popular&origin=jp&decade=1990&page=1）
// =============================================================
// 最大3つのジャンルを「すべて含む」、公開済みの映画を表示する。
// 並べ方は 人気順・評価の高い順・新しい順 から選べる。
// 「邦画・洋画」と「年代」で絞り込める（作品名を知らない映画を、条件から探せるように）。
// 公開予定の映画は出さない（公開予定のページで見られるため）。

import { setText, toIsoDate, yearOf } from "../core/utils.js";
import { apiLang, locale, section } from "../core/lang.js";
import { tmdb } from "../core/tmdb.js";
import { getUserLists } from "../core/user-lists.js";
import { fetchMovieGenres } from "../data/genres.js";
import { createMovieCard, metaLine, scoreLine, showCards, showMessage, withPoster } from "../components/movie-card.js";
import { renderPagination } from "../components/pagination.js";
import { genreIdsFromUrl, genreQuery } from "./genre-url.js";

/** ページ送りは 10ページ（200作品）まで（ほかのページと同じ） */
const MAX_PAGES = 10;

/** 並べ方ごとの TMDB への頼み方 */
const SORTS = {
    popular: { sort_by: "popularity.desc" },
    // 評価の数が少ない映画は、点数が極端になりやすいので外す
    rating: { sort_by: "vote_average.desc", "vote_count.gte": 300 },
    // 評価が1件もない映画（ファンが作った作品など）が上に並ばないよう、評価10件以上にする
    new: { sort_by: "primary_release_date.desc", "vote_count.gte": 10 },
};

/** 邦画・洋画（元の言語が日本語かどうか。ホームの「邦画｜洋画」タブと同じ分け方） */
const ORIGINS = {
    all: {},
    jp: { with_original_language: "ja" },
    world: { without_original_language: "ja" },
};

/** 年代：選べるのは今の年代から OLDEST_DECADE まで。OLDEST_DECADE は「それより前」も含む */
const OLDEST_DECADE = 1970;
const CURRENT_DECADE = Math.floor(new Date().getFullYear() / 10) * 10;
const DECADES = [];
for (let d = CURRENT_DECADE; d >= OLDEST_DECADE; d -= 10) DECADES.push(d);

const t = section("genreMovies");

const params = new URLSearchParams(location.search);
const genreIds = genreIdsFromUrl(params);
const sort = SORTS[params.get("sort")] ? params.get("sort") : "popular";
const origin = ORIGINS[params.get("origin")] ? params.get("origin") : "all";
const decade = DECADES.includes(Number(params.get("decade"))) ? Number(params.get("decade")) : null;
const page = Math.min(Math.max(Number(params.get("page")) || 1, 1), MAX_PAGES);

/** 並べ方・絞り込み・ページを変えた URL（ジャンルはそのまま。絞り込みを変えたら1ページ目から） */
function pageUrl({ sort: nextSort = sort, origin: nextOrigin = origin, decade: nextDecade = decade, page: nextPage = 1 } = {}) {
    const next = genreQuery(genreIds);
    next.set("sort", nextSort);
    if (nextOrigin !== "all") next.set("origin", nextOrigin);
    if (nextDecade) next.set("decade", nextDecade);
    next.set("page", nextPage);
    return `?${next}`;
}

/** 年代 → TMDB に渡す公開日の範囲（公開済みの映画だけなので、終わりは今日より後にしない） */
function releaseRange() {
    const today = toIsoDate(new Date());
    if (!decade) return { "primary_release_date.lte": today };
    const end = `${decade + 9}-12-31`;
    return {
        // 一番古い年代は「それより前」も含める
        ...(decade === OLDEST_DECADE ? {} : { "primary_release_date.gte": `${decade}-01-01` }),
        "primary_release_date.lte": end < today ? end : today,
    };
}

if (genreIds.length === 0) {
    location.replace("genres.php");
} else {
    setText("text-change", t.change);
    // 「選び直す」は、今のジャンルを選んだ状態でジャンル選びのページを開く
    document.getElementById("changeGenres").href = `genres.php?${genreQuery(genreIds)}`;
    showSortTabs();
    showFilters();
    showGenreNames();
    // URL のページ番号が範囲の外（page=999 など）だったときは、表示しているページに URL を合わせる
    if (params.get("page") !== String(page)) history.replaceState(null, "", pageUrl({ page }));
    loadMovies();
}

function showSortTabs() {
    const tabs = document.getElementById("sortTabs");
    tabs.replaceChildren(...Object.keys(SORTS).map(key => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", String(key === sort));
        btn.classList.toggle("active", key === sort);
        btn.textContent = t.sorts[key];
        btn.addEventListener("click", () => {
            if (key !== sort) location.href = pageUrl({ sort: key });
        });
        return btn;
    }));
}

/** 邦画・洋画のタブと、年代の選択 */
function showFilters() {
    const tabs = document.getElementById("originTabs");
    tabs.setAttribute("aria-label", t.originLabel);
    tabs.replaceChildren(...Object.keys(ORIGINS).map(key => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("aria-pressed", String(key === origin));
        btn.classList.toggle("active", key === origin);
        btn.textContent = t.origins[key];
        btn.addEventListener("click", () => {
            if (key !== origin) location.href = pageUrl({ origin: key });
        });
        return btn;
    }));

    setText("text-decade", t.decadeLabel);
    const select = document.getElementById("decadeSelect");
    const option = (value, label) => {
        const el = new Option(label, value);
        el.selected = String(decade ?? "") === value;
        return el;
    };
    select.replaceChildren(
        option("", t.decadeAll),
        ...DECADES.map(d => option(String(d), d === OLDEST_DECADE ? t.decadeOlder(d) : t.decadeOf(d))),
    );
    select.addEventListener("change", () => {
        location.href = pageUrl({ decade: Number(select.value) || null });
    });
}

/** 見出しとタブの題名を「#アクション #SF」にする（名前は番号から TMDB の今の言語の名前を引く） */
async function showGenreNames() {
    try {
        const genres = await fetchMovieGenres();
        const names = genreIds.map(id => genres.find(g => g.id === id)?.name).filter(Boolean);
        if (names.length === 0) return;
        const title = names.map(name => `#${name}`).join(" ");
        setText("genreTitle", title);
        document.title = `${title} | INDEX CINEMA`;
    } catch (e) {
        console.error("Genre names load error:", e); // 名前が出なくても一覧は使える
    }
}

async function loadMovies() {
    const container = document.getElementById("movieList");
    const loading = document.getElementById("loading");
    loading.textContent = t.loading;
    try {
        const data = await tmdb("/discover/movie", {
            ...SORTS[sort],
            language: apiLang(),
            with_genres: genreIds.join(","), // 「,」はすべて含む（「|」だとどれか1つ）
            ...ORIGINS[origin],
            ...releaseRange(), // 公開済みの映画だけ（年代を選んでいれば、その10年間）
            include_adult: "false",
            page,
        });
        const totalPages = Math.min(data.total_pages, MAX_PAGES);
        // URL のページ番号が大きすぎるときは、最後のページを開き直す
        if (totalPages > 0 && page > totalPages) {
            location.replace(pageUrl({ page: totalPages }));
            return;
        }
        loading.textContent = "";

        const movies = withPoster(data.results);
        if (movies.length === 0) {
            showMessage(container, t.empty);
            return;
        }
        const lists = await getUserLists();
        showCards(container, movies.map(movie => createMovieCard(movie, {
            lists,
            meta: metaLine(yearOf(movie.release_date))
                + (sort === "rating" ? scoreLine(`★ ${movie.vote_average.toFixed(1)}${t.votes(movie.vote_count.toLocaleString(locale()))}`) : ""),
        })));

        renderPagination(document.getElementById("pagination"), {
            current: page,
            total: totalPages,
            hrefFor: p => pageUrl({ page: p }),
        });
    } catch (e) {
        console.error("Load Error:", e);
        loading.textContent = "";
        showMessage(container, t.error);
    }
}
