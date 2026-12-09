// =============================================================
// トップページ（index.php）
// =============================================================
// 上から「あなたへのおすすめ」「上映中」「人気」「公開予定」「高評価」
// 「あなたのお気に入り」「あなたの後で見る」「ニュース」を横スクロールで並べる。

import { escapeHtml, safeUrl, setText, shuffle, yearOf } from "../core/utils.js";
import { apiLang, pickLang } from "../core/lang.js";
import { tmdb, findMoviesByTitles } from "../core/tmdb.js";
import { getJson } from "../core/api.js";
import { getUserLists } from "../core/user-lists.js";
import { getViewHistory } from "../core/view-history.js";
import { createMovieCard, metaLine, showCards, showMessage, withPoster } from "../components/movie-card.js";
import { movieBadgeHtml, NOW_SHOWING_BADGE, UPCOMING_BADGE } from "../components/badge.js";
import { initIntro } from "../components/poster-background.js";
import { NOW_SHOWING_TITLES, HOME_NOW_SHOWING_COUNT } from "../data/now-showing.js";
import { JP_BOX_OFFICE, WORLD_BOX_OFFICE } from "../data/box-office.js";
import { MOVIE_GENRE_IDS } from "../data/genres.js";

const ROW_SIZE = 20;

initIntro();
updatePageText();
loadRecommended();
loadNowPlaying();
loadPopular();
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

/** 評価の高さと投票数のバランスで並べるための点数 */
function popularityScore(m) {
    let score = m.vote_average * Math.log10(m.vote_count + 1);
    if (m.vote_count >= 25000 && m.vote_average >= 8.0) score += 15;
    else if (m.vote_count >= 12000 && m.vote_average >= 7.3) score += 12;
    else if (m.vote_count >= 10000 && m.vote_average >= 7.0) score += 10;
    else if (m.vote_count >= 7500 && m.vote_average >= 7.0) score += 8;
    else if (m.vote_count >= 5000 && m.vote_average >= 8.0) score += 7;
    else if (m.vote_count >= 3000 && m.vote_average >= 8.0) score += 5;
    else score += 2;
    return score;
}

/**
 * @param {string} containerId
 * @param {object[]} movies
 * @param {object} options
 *   sort  : 人気スコア順に並べ替えるか
 *   badge : (movie) => バッジHTML
 *   meta  : (movie) => タイトル下のHTML
 */
async function showRow(containerId, movies, { sort = true, badge = movieBadgeHtml, meta = () => "" } = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const lists = await getUserLists();
    let rowMovies = [...(movies || [])];
    if (sort) rowMovies.sort((a, b) => popularityScore(b) - popularityScore(a));
    rowMovies = withPoster(rowMovies.slice(0, ROW_SIZE));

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
        await showRow("nowPlaying", movies, { sort: false, badge: () => NOW_SHOWING_BADGE });
    }, "エラーが発生しました。");
}

function loadPopular() {
    return loadRow("popular", async () => {
        const data = await tmdb("/movie/popular", { language: apiLang(), page: 1 });
        if (!data.results?.length) {
            showMessage(document.getElementById("popular"), "該当する作品がありません。");
            return;
        }
        await showRow("popular", data.results);
    });
}

function loadUpcoming() {
    return loadRow("upcoming", async () => {
        const data = await tmdb("/movie/upcoming", { language: apiLang(), region: "JP" });
        // 公開日が今日以前でも、このセクションでは「公開予定」として見せる
        await showRow("upcoming", data.results, { badge: movie => movieBadgeHtml(movie) || UPCOMING_BADGE });
    });
}

function loadTopRated() {
    return loadRow("topRated", async () => {
        const data = await tmdb("/movie/top_rated", { language: apiLang() });
        await showRow("topRated", data.results);
    });
}

// ----------------------------------------------------------------
// あなたへのおすすめ
// ----------------------------------------------------------------
// 閲覧履歴があれば、よく見ているジャンル上位2つの映画を出す。
// なければ歴代興行収入ランキングからランダムに出す。

async function loadRecommended() {
    const container = document.getElementById("recommend");
    if (!container) return;
    try {
        const history = getViewHistory();
        if (history.length > 0) await showForYou(history);
        else await showRandomHits();
    } catch (e) {
        console.error("Recommend load error:", e);
    }
}

/** 閲覧履歴の映画のジャンルを数え、多い順に2つ返す */
async function favoriteGenres(history) {
    const counts = new Map(MOVIE_GENRE_IDS.map(id => [id, 0]));

    // 同じ映画を何度も見ていたらその分だけ数える（取得は1回だけ）
    const uniqueIds = [...new Set(history)];
    const details = await Promise.all(uniqueIds.map(id => tmdb(`/movie/${id}`, { language: "ja-JP" }).catch(() => null)));
    const genresById = new Map(uniqueIds.map((id, i) => [id, details[i]?.genres || []]));

    for (const id of history) {
        for (const genre of genresById.get(id)) {
            if (counts.has(genre.id)) counts.set(genre.id, counts.get(genre.id) + 1);
        }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([id]) => id);
}

async function showForYou(history) {
    const genres = await favoriteGenres(history);
    const data = await tmdb("/discover/movie", { language: "ja-JP", with_genres: genres.join(",") });
    await showRow("recommend", data.results, { sort: false, meta: movie => metaLine(yearOf(movie.release_date, "")) });
}

async function showRandomHits() {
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
        await showRow(containerId, data.movies, { sort: false });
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
            const img = safeUrl(article.urlToImage, "https://placehold.co/300x200/222/eee?text=CINEMA+NEWS");
            const date = new Date(article.publishedAt).toLocaleDateString("ja-JP");
            // タグを取り除き、長い説明は切る（レイアウト崩れ防止）
            let desc = (article.description || "").replace(/<[^>]*>?/gm, "");
            if (desc.length > 80) desc = desc.substring(0, 80) + "...";

            return `
                <article class="news-card" data-url="${escapeHtml(safeUrl(article.url))}" style="cursor: pointer;">
                    <img src="${escapeHtml(img)}" alt="news image" data-fallback="images/no-image.png">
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
            upcoming: "🆕 公開予定映画",
            topRated: "⭐ 高評価映画",
            favorites: "💖 あなたのお気に入り",
            watchLater: "⏳ あなたの後で見る",
            news: "✨ 最新映画ニュース",
            newsDesc: "今週末公開の話題作や、映画祭で賞を受賞した作品など、映画界の最新トレンドをお届けします。お見逃しなく！",
        },
        en: {
            recommend: "🍀 Recommended for You",
            nowPlaying: "🎥 Now Showing",
            popular: "🔥 Popular Movies",
            upcoming: "🆕 Upcoming",
            topRated: "⭐ Top Rated",
            favorites: "💖 Your Favorites",
            watchLater: "⏳ Watch Later",
            news: "✨ Movie News",
            newsDesc: "Check out the latest trends in the movie world, including films releasing this weekend and award-winning works!",
        },
    });
    setText("heading-recommend", t.recommend);
    setText("heading-now-playing", t.nowPlaying);
    setText("heading-popular", t.popular);
    setText("heading-upcoming", t.upcoming);
    setText("heading-topRated", t.topRated);
    setText("heading-favorites", t.favorites);
    setText("heading-watchLater", t.watchLater);
    setText("heading-news", t.news);
    setText("heading-news-desc", t.newsDesc);
}
