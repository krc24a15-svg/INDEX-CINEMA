// =============================================================
// 条件に合う映画（genre-movies.php?genreId=28&theme=10854&provider=8&sort=popular&page=1 など）
// =============================================================
// 条件で探すページ（genres.php）で選んだものを「すべて満たす」、公開済みの映画を表示する。
//   ジャンル（最大3つ）・テーマ（最大3つ）… すべて含む映画
//   配信サービス                         … どれかで見放題の映画（日本での配信。データ元は JustWatch）
// このページでは、並べ方（人気順・評価の高い順・新しい順）と、
// 邦画・洋画／年代／上映時間／評価 の絞り込みを変えられる。
// 何も選んでいなければ、すべての映画が対象（絞り込みだけで探せる）。
// 公開予定の映画は出さない（公開予定のページで見られるため）。
// URL の形は js/pages/genre-url.js。

import { setText, toIsoDate, yearOf } from "../core/utils.js";
import { apiLang, locale, section, getLang } from "../core/lang.js";
import { tmdb } from "../core/tmdb.js";
import { getUserLists } from "../core/user-lists.js";
import { fetchMovieGenres } from "../data/genres.js";
import { THEME_KEYS } from "../data/themes.js";
import { PROVIDER_NAMES, providerSearchIds, providersForRegion, watchRegion } from "../data/providers.js";
import { createMovieCard, metaLine, scoreLine, showCards, showMessage, withPoster } from "../components/movie-card.js";
import { renderPagination } from "../components/pagination.js";
import { conditionQuery, conditionsFromUrl } from "./genre-url.js";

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

/** 上映時間（短編が混ざらないよう、「〇分以内」は60分以上の映画だけにする） */
const RUNTIMES = {
    u90: { "with_runtime.gte": 60, "with_runtime.lte": 90 },
    u120: { "with_runtime.gte": 60, "with_runtime.lte": 120 },
    o150: { "with_runtime.gte": 150 },
};

/**
 * いつも除くテーマ（成人向けの作品）。TMDB の「成人向け」の印が付いていない作品もあり、
 * テーマで絞ると（「ゾンビ×邦画」など）上位に出てくることがあったため。
 * softcore / pink film / erotic movie / sexploitation / erotica / pinku eiga / roman porno
 * （「erotic thriller」は一般の作品にも付くので除かない）
 */
const EXCLUDED_KEYWORDS = [155477, 159551, 190370, 10053, 325693, 381597, 348517];

/** TMDB が数えるのはここまで（これより多いと、いつも「20,001件」と返ってくる） */
const MAX_COUNT = 20000;

/** 評価（★〇以上）。評価の数が少ないと点数があてにならないので、50件以上の映画だけにする */
const RATINGS = [8, 7, 6];
const RATING_MIN_VOTES = 50;

const t = section("genreMovies");
const themeNames = section("theme");

const params = new URLSearchParams(location.search);
const conditions = conditionsFromUrl(params);
const sort = SORTS[params.get("sort")] ? params.get("sort") : "popular";
const origin = ORIGINS[params.get("origin")] ? params.get("origin") : "all";
const decade = DECADES.includes(Number(params.get("decade"))) ? Number(params.get("decade")) : null;
const runtime = RUNTIMES[params.get("runtime")] ? params.get("runtime") : null;
const rating = RATINGS.includes(Number(params.get("rating"))) ? Number(params.get("rating")) : null;
const page = Math.min(Math.max(Number(params.get("page")) || 1, 1), MAX_PAGES);

/** 並べ方・絞り込み・ページを変えた URL（選んだ条件はそのまま。絞り込みを変えたら1ページ目から） */
function pageUrl(changes = {}) {
    const next = { sort, origin, decade, runtime, rating, page: 1, ...changes };
    const query = conditionQuery(conditions);
    query.set("sort", next.sort);
    if (next.origin !== "all") query.set("origin", next.origin);
    if (next.decade) query.set("decade", next.decade);
    if (next.runtime) query.set("runtime", next.runtime);
    if (next.rating) query.set("rating", next.rating);
    query.set("page", next.page);
    return `?${query}`;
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

/** TMDB の discover に渡す条件 */
function discoverParams() {
    const query = {
        ...SORTS[sort],
        language: apiLang(),
        include_adult: "false",
        without_keywords: EXCLUDED_KEYWORDS.join("|"),
        page,
        ...ORIGINS[origin],
        ...releaseRange(),
        ...(runtime ? RUNTIMES[runtime] : {}),
    };
    // 「,」はすべて含む、「|」はどれか1つ
    if (conditions.genreIds.length) query.with_genres = conditions.genreIds.join(",");
    if (conditions.themeIds.length) query.with_keywords = conditions.themeIds.join(",");
    // 配信サービスは国ごとに違うので、表示言語に合わせた地域で見放題を調べる。
    // その地域にないサービス（例：海外表示での U-NEXT）が URL に残っていても無視する。
    const region = watchRegion(getLang());
    const regionProviderIds = providersForRegion(region).map(p => p.id);
    const providerIds = conditions.providerIds.filter(id => regionProviderIds.includes(id));
    if (providerIds.length) {
        query.watch_region = region;
        query.with_watch_providers = providerSearchIds(providerIds).join("|");
        query.with_watch_monetization_types = "flatrate"; // 見放題（レンタル・購入は入れない）
    }
    if (rating) {
        query["vote_average.gte"] = rating;
        query["vote_count.gte"] = Math.max(query["vote_count.gte"] || 0, RATING_MIN_VOTES);
    }
    return query;
}

setText("text-change", t.change);
// 「条件を変える」は、今の条件を選んだ状態で条件選びのページを開く（並べ方・絞り込みも持ち回る）
document.getElementById("changeGenres").href = `genres.php?${conditionQuery(conditions, params)}`;
showSortTabs();
showFilters();
showTitle();
// URL のページ番号が範囲の外（page=999 など）だったときは、表示しているページに URL を合わせる
if (params.get("page") !== String(page)) history.replaceState(null, "", pageUrl({ page }));
loadMovies();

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

/** 選ぶ欄（<select>）を作り、変えたらそのページへ */
function filterSelect(id, label, options, current, change) {
    const select = document.getElementById(id);
    select.setAttribute("aria-label", label);
    select.replaceChildren(...options.map(([value, text]) => {
        const option = new Option(text, value);
        option.selected = String(current ?? "") === value;
        return option;
    }));
    // 絞り込んでいる欄は色を変えて、何で絞っているか分かるようにする（css/genre-movies.css）
    select.classList.toggle("is-set", current != null);
    select.addEventListener("change", () => {
        location.href = pageUrl(change(select.value || null));
    });
}

/** 邦画・洋画のタブと、年代・上映時間・評価の選択 */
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

    filterSelect("decadeSelect", t.decadeLabel, [
        ["", t.decadeAll],
        ...DECADES.map(d => [String(d), d === OLDEST_DECADE ? t.decadeOlder(d) : t.decadeOf(d)]),
    ], decade, value => ({ decade: Number(value) || null }));

    filterSelect("runtimeSelect", t.runtimeLabel, [
        ["", t.runtimes.all],
        ...Object.keys(RUNTIMES).map(key => [key, t.runtimes[key]]),
    ], runtime, value => ({ runtime: value }));

    filterSelect("ratingSelect", t.ratingLabel, [
        ["", t.ratingAll],
        ...RATINGS.map(r => [String(r), t.ratingAtLeast(r)]),
    ], rating, value => ({ rating: Number(value) || null }));
}

/** 見出しを「#アクション #タイムループ」に、その下に配信サービスを出す（ジャンルの名前は番号から TMDB の今の言語の名前を引く） */
async function showTitle() {
    // 実際に絞り込みに使う（その地域にある）サービスだけ名前を出す
    const regionIds = providersForRegion(watchRegion(getLang())).map(p => p.id);
    const providers = conditions.providerIds.filter(id => regionIds.includes(id)).map(id => PROVIDER_NAMES.get(id));
    const providerLine = document.getElementById("providerLine");
    providerLine.textContent = providers.length ? t.onProviders(providers.join(" / ")) : "";
    providerLine.hidden = providers.length === 0;

    const themes = conditions.themeIds.map(id => themeNames[THEME_KEYS.get(id)]);
    let genres = [];
    if (conditions.genreIds.length) {
        try {
            const all = await fetchMovieGenres();
            genres = conditions.genreIds.map(id => all.find(g => g.id === id)?.name).filter(Boolean);
        } catch (e) {
            console.error("Genre names load error:", e); // 名前が出なくても一覧は使える
        }
    }
    const names = [...genres, ...themes];
    const title = names.length ? names.map(name => `#${name}`).join(" ") : t.allMovies;
    setText("genreTitle", title);
    document.title = `${title} | INDEX CINEMA`;
}

async function loadMovies() {
    const container = document.getElementById("movieList");
    const loading = document.getElementById("loading");
    loading.textContent = t.loading;
    try {
        const data = await tmdb("/discover/movie", discoverParams());
        const totalPages = Math.min(data.total_pages, MAX_PAGES);
        // URL のページ番号が大きすぎるときは、最後のページを開き直す
        if (totalPages > 0 && page > totalPages) {
            location.replace(pageUrl({ page: totalPages }));
            return;
        }
        const total = data.total_results || 0;
        loading.textContent = total > MAX_COUNT ? t.countOver(MAX_COUNT.toLocaleString(locale()))
            : total ? t.count(total, total.toLocaleString(locale())) : "";

        const movies = withPoster(data.results);
        if (movies.length === 0) {
            showMessage(container, t.empty);
            return;
        }
        const lists = await getUserLists();
        const showScore = sort === "rating" || rating;
        showCards(container, movies.map(movie => createMovieCard(movie, {
            lists,
            meta: metaLine(yearOf(movie.release_date))
                + (showScore ? scoreLine(`★ ${movie.vote_average.toFixed(1)}${t.votes(movie.vote_count.toLocaleString(locale()))}`) : ""),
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
