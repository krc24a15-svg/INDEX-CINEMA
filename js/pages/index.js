// =============================================================
// トップページ（index.php）
// =============================================================
// 上から「あなたへのおすすめ」「上映中」「人気」「公開予定」「高評価」
// 「あなたのお気に入り」「あなたの後で見る」「ニュース」を横スクロールで並べる。

import { escapeHtml, safeUrl, setText, shuffle, toIsoDate, yearOf } from "../core/utils.js";
import { apiLang, pickLang } from "../core/lang.js";
import { tmdb, findMoviesByTitles } from "../core/tmdb.js";
import { getJson } from "../core/api.js";
import { getUserLists } from "../core/user-lists.js";
import { getRecentViews } from "../core/view-history.js";
import { createMovieCard, metaLine, showCards, showMessage, withPoster } from "../components/movie-card.js";
import { movieBadgeHtml, NOW_SHOWING_BADGE, UPCOMING_BADGE } from "../components/badge.js";
import { initIntro } from "../components/poster-background.js";
import { NOW_SHOWING_TITLES, HOME_NOW_SHOWING_COUNT } from "../data/now-showing.js";
import { FEATURED_POPULAR_TITLES } from "../data/featured.js";
import { JP_BOX_OFFICE, WORLD_BOX_OFFICE } from "../data/box-office.js";
import { MOVIE_GENRE_IDS, genreDisplayName } from "../data/genres.js";

const ROW_SIZE = 20;
const POPULAR_DAYS = 90; // 人気映画：日本で劇場公開されて何日以内の作品を対象にするか
const TOP_RATED_MIN_VOTES = 5000; // 高評価：この票数以上の作品だけを対象にする

initIntro();
updatePageText();
loadRecommended();
loadNowPlaying();
loadPopular();
loadSitePopular();
loadUpcoming();
loadTopRated();
loadMyList("myFavoritesSection", "myFavorites", "api/get_user_favorite_movies.php", {
    empty: "お気に入りの映画はまだありません。",
    guest: "ログインするとお気に入りの映画を保存できます。",
    color: "#ff4081",
});
loadMyList("myWatchLaterSection", "myWatchLater", "api/get_user_watch_later_movies.php", {
    empty: "「後で見る」リストは空です。",
    guest: "ログインすると「後で見る」リストを活用できます。",
    color: "#00f3ff",
});
loadNews();

// ----------------------------------------------------------------
// 横一列の表示
// ----------------------------------------------------------------

/**
 * 映画を横一列に並べる（渡された順番のまま。並べ方はそれぞれの欄で決める）
 * @param {string} containerId
 * @param {object[]} movies
 * @param {object} options
 *   badge : (movie) => バッジHTML
 *   meta  : (movie) => タイトル下のHTML
 */
async function showRow(containerId, movies, { badge = movieBadgeHtml, meta = () => "" } = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const lists = await getUserLists();
    const rowMovies = withPoster((movies || []).slice(0, ROW_SIZE));

    showCards(container, rowMovies.map(movie =>
        createMovieCard(movie, { lists, badge: badge(movie), meta: meta(movie) })));
}

/** 読み込み中 → 表示 → 失敗したらメッセージ、を共通化 */
async function loadRow(containerId, load, errorText = "読み込みエラーが発生しました。") {
    const container = document.getElementById(containerId);
    if (container) showMessage(container, "読み込み中...");
    try {
        await load();
    } catch (e) {
        console.error(`${containerId} load error:`, e);
        if (container) showMessage(container, errorText);
    }
}

// ----------------------------------------------------------------
// 各セクション
// ----------------------------------------------------------------

function loadNowPlaying() {
    return loadRow("nowPlaying", async () => {
        const movies = await findMoviesByTitles(NOW_SHOWING_TITLES.slice(0, HOME_NOW_SHOWING_COUNT));
        // 上映中リストから選んだ作品だけなので、必ず「公開中」
        await showRow("nowPlaying", movies, { badge: () => NOW_SHOWING_BADGE });
    }, "エラーが発生しました。");
}

/**
 * 人気映画 ＝「今、日本の映画館で話題の作品」
 *   1. 手で選んだ作品（js/data/featured.js）を先頭に出す
 *      → TMDB の人気は世界での注目度なので、日本だけのヒット作はここで補う
 *   2. 残りは「日本で劇場公開されて90日以内」の作品を TMDB の人気順で
 *      → 公開日で絞るので、昔の名作や日本で公開されていない作品は出てこない
 */
function loadPopular() {
    return loadRow("popular", async () => {
        const today = new Date();
        const from = new Date(today.getTime() - POPULAR_DAYS * 24 * 60 * 60 * 1000);
        const [featured, data] = await Promise.all([
            findMoviesByTitles(FEATURED_POPULAR_TITLES, apiLang()),
            tmdb("/discover/movie", {
                language: apiLang(),
                region: "JP",
                with_release_type: "2|3",          // 劇場公開（限定公開を含む）
                "release_date.gte": toIsoDate(from),
                "release_date.lte": toIsoDate(today),
                sort_by: "popularity.desc",
                include_adult: "false",
            }),
        ]);
        // 手で選んだ作品と重なったものは、2回出さない
        const featuredIds = new Set(featured.map(m => m.id));
        const movies = [...featured, ...(data.results || []).filter(m => !featuredIds.has(m.id))];
        if (!movies.length) {
            showMessage(document.getElementById("popular"), "該当する作品がありません。");
            return;
        }
        await showRow("popular", movies);
    });
}

/**
 * INDEX CINEMA で今週人気 ＝ ここ7日間に、このサイトでお気に入り・後で見るに追加した人が多い順
 * （このサイトの利用者の行動から作る欄。TMDB は使わない）
 */
async function loadSitePopular() {
    const container = document.getElementById("sitePopular");
    if (!container) return;
    try {
        const data = await getJson("api/get_site_popular.php");
        if (!data.movies?.length) {
            showMessage(container, "まだデータがありません。映画をお気に入りや「後で見る」に追加すると、ここに表示されます。", "color:#aaa; padding:10px;");
            return;
        }
        await showRow("sitePopular", data.movies, {
            meta: movie => metaLine(`👥 ${movie.user_count}人が追加`),
        });
    } catch (e) {
        console.error("sitePopular load error:", e);
        showMessage(container, "読み込みエラーが発生しました。");
    }
}

function loadUpcoming() {
    return loadRow("upcoming", async () => {
        const data = await tmdb("/movie/upcoming", { language: apiLang(), region: "JP" });
        // 公開日が今日以前でも、このセクションでは「公開予定」として見せる
        await showRow("upcoming", data.results, { badge: movie => movieBadgeHtml(movie) || UPCOMING_BADGE });
    });
}

/**
 * 高評価 ＝「たくさんの人が評価した中で、点数が高い作品」
 * 投票が少ない作品は数人の高評価だけで上位に来てしまうので、5,000票以上の作品に限る
 */
function loadTopRated() {
    return loadRow("topRated", async () => {
        const data = await tmdb("/discover/movie", {
            language: apiLang(),
            sort_by: "vote_average.desc",
            "vote_count.gte": TOP_RATED_MIN_VOTES,
            include_adult: "false",
        });
        await showRow("topRated", data.results);
    });
}

// ----------------------------------------------------------------
// あなたへのおすすめ
// ----------------------------------------------------------------
// 「好み」の手がかりを3つ合わせて、好きなジャンルを決める。
//   お気に入り = 3点 / 後で見る = 2点 / 最近チェックした映画（詳細ページを開いた記録） = 1点
//   （同じ映画が複数に入っていたら、一番高い点だけを使う。同じ映画を何度見ても1回分）
// 点数を足して多いジャンル（最大2つ）を両方持つ映画を、人気順に出す。
// チェックした映画・お気に入り・後で見るに入っている映画は「もう知っている」ので出さない。
// 手がかりが何もなければ、歴代興行収入ランキングから選ぶ（見出しも変える）。

const SIGNAL_WEIGHTS = { favorite: 3, watchLater: 2, viewed: 1 };
const SIGNAL_LIMIT = 15;          // それぞれ新しい順に何本まで使うか（TMDBへの問い合わせを増やしすぎない）
const RECOMMEND_MIN_VOTES = 100;  // 評価が100件未満の、あまり知られていない作品は出さない

function recommendTexts() {
    return pickLang({
        ja: {
            forYou: "🍀 あなたへのおすすめ",
            forYouDesc: genres => `お気に入り・後で見る・最近チェックした映画に多いジャンル ${genres} から`,
            hits: "🎬 まずは定番の大ヒット作から",
            hitsDesc: "映画をチェックしたりお気に入りに入れたりすると、あなたの好みに合わせたおすすめに変わります（今は日本と世界の歴代興行収入ランキングから）",
        },
        en: {
            forYou: "🍀 Recommended for You",
            forYouDesc: genres => `From ${genres}, the genres most common in your favorites, watch later and recently checked films`,
            hits: "🎬 Start with the all-time hits",
            hitsDesc: "View movies or add favorites, and this turns into recommendations based on your taste (for now: all-time box office hits in Japan and worldwide)",
        },
    });
}

async function loadRecommended() {
    const container = document.getElementById("recommend");
    if (!container) return;
    try {
        const [lists, viewed] = await Promise.all([getUserLists(), getRecentViews()]);
        const weights = signalWeights(lists, viewed);
        if (weights.size > 0) await showForYou(weights);
        else await showRandomHits();
    } catch (e) {
        console.error("Recommend load error:", e);
        showMessage(container, "読み込みエラーが発生しました。");
    }
}

/** 映画ID → 点数 */
function signalWeights(lists, viewed) {
    const weights = new Map();
    const add = (ids, weight) => ids.slice(0, SIGNAL_LIMIT).forEach(id => {
        weights.set(id, Math.max(weights.get(id) || 0, weight));
    });
    add(lists.favorites, SIGNAL_WEIGHTS.favorite);
    add(lists.watchLater, SIGNAL_WEIGHTS.watchLater);
    add(viewed, SIGNAL_WEIGHTS.viewed);
    return weights;
}

/** ジャンルごとに点数を足して、多い順に最大2つ返す [{ id, name, score }] */
async function favoriteGenres(weights) {
    const ids = [...weights.keys()];
    const details = await Promise.all(ids.map(id => tmdb(`/movie/${id}`, { language: apiLang() }).catch(() => null)));
    const scores = new Map();
    details.forEach((movie, i) => {
        for (const genre of movie?.genres || []) {
            if (!MOVIE_GENRE_IDS.includes(genre.id)) continue;
            const entry = scores.get(genre.id) || { id: genre.id, name: genre.name, score: 0 };
            entry.score += weights.get(ids[i]);
            scores.set(genre.id, entry);
        }
    });
    // 点数のあるジャンルしか入らないので、1つしかなければ1つだけになる（関係ないジャンルが混ざらない）
    return [...scores.values()].sort((a, b) => b.score - a.score).slice(0, 2);
}

async function showForYou(weights) {
    const genres = await favoriteGenres(weights);
    if (!genres.length) return showRandomHits();

    const known = new Set(weights.keys());
    const search = async genreIds => {
        const pages = await Promise.all([1, 2].map(page => tmdb("/discover/movie", {
            language: apiLang(),
            with_genres: genreIds.join(","),   // カンマ区切り ＝ すべてのジャンルを持つ映画
            sort_by: "popularity.desc",
            "vote_count.gte": RECOMMEND_MIN_VOTES,
            include_adult: "false",
            page,
        })));
        const movies = pages.flatMap(data => data.results || []).filter(m => !known.has(m.id));
        return [...new Map(movies.map(m => [m.id, m])).values()];
    };

    let used = genres;
    let movies = await search(genres.map(g => g.id));
    // 2つのジャンルを両方持つ映画が少なすぎるときは、一番好きなジャンル1つだけで探し直す
    if (movies.length < 10 && genres.length > 1) {
        used = genres.slice(0, 1);
        movies = await search([used[0].id]);
    }

    const t = recommendTexts();
    setText("heading-recommend", t.forYou);
    setText("desc-recommend", t.forYouDesc(used.map(g => `「${genreDisplayName(g.name)}」`).join("")));
    await showRow("recommend", movies, { meta: movie => metaLine(yearOf(movie.release_date, "")) });
}

async function showRandomHits() {
    const t = recommendTexts();
    setText("heading-recommend", t.hits);
    setText("desc-recommend", t.hitsDesc);
    const titles = [...new Set([...JP_BOX_OFFICE, ...WORLD_BOX_OFFICE].map(m => m.title))];
    const found = await findMoviesByTitles(shuffle(titles).slice(0, 15), apiLang());
    // 表記ゆれで同じ映画が2回出ないように
    const unique = [...new Map(found.map(m => [m.id, m])).values()];
    await showRow("recommend", unique);
}

// ----------------------------------------------------------------
// あなたのお気に入り / あなたの後で見る
// ----------------------------------------------------------------

async function loadMyList(sectionId, containerId, url, { empty, guest, color }) {
    const section = document.getElementById(sectionId);
    const container = document.getElementById(containerId);
    if (!section || !container) return;

    try {
        const data = await getJson(url);
        section.style.display = "block";

        if (!data.logged_in) {
            container.innerHTML = `
                <div style="text-align:center; padding:20px; color:#cbd5e1;">
                    <p>${escapeHtml(guest)}</p>
                    <a href="login_register.php?mode=login" class="btn-login-prompt" style="display:inline-block; margin-top:10px; padding:8px 20px; background:transparent; border:1px solid ${color}; color:${color}; border-radius:4px; text-decoration:none;">ログインして機能を使う</a>
                </div>`;
            return;
        }
        if (!data.movies?.length) {
            showMessage(container, empty, "color:#aaa; padding:10px;");
            return;
        }
        data.movies.forEach(m => { m.id = Number(m.id); });
        // 追加した新しい順のまま並べる
        await showRow(containerId, data.movies);
    } catch (e) {
        console.error(`${containerId} load error:`, e);
        section.style.display = "none";
    }
}

// ----------------------------------------------------------------
// ニュース
// ----------------------------------------------------------------

async function loadNews() {
    const newsList = document.querySelector(".news-list");
    if (!newsList) return;
    const message = text => { newsList.innerHTML = `<p style='color: #cbd5e1; text-align: center;'>${text}</p>`; };

    try {
        const data = await getJson("api/get_news.php");
        if (!data.articles?.length) return message("ニュース記事が見つかりませんでした。");

        newsList.innerHTML = data.articles.map(article => {
            const img = safeUrl(article.urlToImage, "images/no-image.svg");
            const date = new Date(article.publishedAt).toLocaleDateString("ja-JP");
            // タグを取り除き、長い説明は切る（レイアウト崩れ防止）
            let desc = (article.description || "").replace(/<[^>]*>?/gm, "");
            if (desc.length > 80) desc = desc.substring(0, 80) + "...";

            return `
                <article class="news-card" data-url="${escapeHtml(safeUrl(article.url))}" style="cursor: pointer;">
                    <img src="${escapeHtml(img)}" alt="news image" data-fallback="images/no-image.svg">
                    <div class="news-text">
                        <h3>${escapeHtml(article.title)}</h3>
                        <p>${escapeHtml(desc)}</p>
                        <div class="news-date">${date}</div>
                    </div>
                </article>`;
        }).join("");

        newsList.addEventListener("click", e => {
            const card = e.target.closest(".news-card[data-url]");
            if (card?.dataset.url) window.open(card.dataset.url, "_blank", "noopener");
        });
    } catch (e) {
        console.error("News Load Error:", e);
        message("ニュースの取得に失敗しました。");
    }
}

// ----------------------------------------------------------------

function updatePageText() {
    const t = pickLang({
        ja: {
            recommend: "🍀 あなたへのおすすめ",
            nowPlaying: "🎥 上映中映画",
            popular: "🔥 人気映画",
            popularDesc: "日本の映画館で公開中・公開から90日以内の話題作",
            sitePopular: "📈 INDEX CINEMA で今週人気",
            sitePopularDesc: "この1週間に、このサイトでお気に入り・後で見るに追加された数が多い順",
            upcoming: "🆕 公開予定映画",
            topRated: "⭐ 高評価映画",
            topRatedDesc: "5,000票以上の評価が集まった作品を、点数の高い順に",
            favorites: "💖 あなたのお気に入り",
            watchLater: "⏳ あなたの後で見る",
            news: "✨ 最新映画ニュース",
            newsDesc: "今週末公開の話題作や、映画祭で賞を受賞した作品など、映画界の最新トレンドをお届けします。お見逃しなく！",
        },
        en: {
            recommend: "🍀 Recommended for You",
            nowPlaying: "🎥 Now Showing",
            popular: "🔥 Popular Movies",
            popularDesc: "Trending films released in Japanese theaters within the last 90 days",
            sitePopular: "📈 Trending on INDEX CINEMA",
            sitePopularDesc: "Most added to favorites and watch later on this site in the past 7 days",
            upcoming: "🆕 Upcoming",
            topRated: "⭐ Top Rated",
            topRatedDesc: "Highest rated films with at least 5,000 votes",
            favorites: "💖 Your Favorites",
            watchLater: "⏳ Watch Later",
            news: "✨ Movie News",
            newsDesc: "Check out the latest trends in the movie world, including films releasing this weekend and award-winning works!",
        },
    });
    setText("heading-recommend", t.recommend);
    setText("heading-now-playing", t.nowPlaying);
    setText("heading-popular", t.popular);
    setText("desc-popular", t.popularDesc);
    setText("heading-site-popular", t.sitePopular);
    setText("desc-site-popular", t.sitePopularDesc);
    setText("heading-upcoming", t.upcoming);
    setText("heading-topRated", t.topRated);
    setText("desc-topRated", t.topRatedDesc);
    setText("heading-favorites", t.favorites);
    setText("heading-watchLater", t.watchLater);
    setText("heading-news", t.news);
    setText("heading-news-desc", t.newsDesc);
}
