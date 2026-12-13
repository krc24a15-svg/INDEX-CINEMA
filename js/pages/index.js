// =============================================================
// トップページ（index.php）
// =============================================================
// 上から「あなたへのおすすめ」「上映中」「今話題」「定番の人気作」「INDEX CINEMA で今週人気」
// 「公開予定」「高評価」「あなたのお気に入り」「あなたの後で見る」「ニュース」を横スクロールで並べる。
// 上映中・今話題・定番・公開予定・高評価は「邦画｜洋画」のタブで切り替えられる。

import { escapeHtml, safeUrl, setText, shuffle, toIsoDate, yearOf } from "../core/utils.js";
import { apiLang, pickLang } from "../core/lang.js";
import { tmdb, findMoviesByTitles, searchMoviesByTitles } from "../core/tmdb.js";
import { getJson } from "../core/api.js";
import { getUserLists } from "../core/user-lists.js";
import { getRecentViews } from "../core/view-history.js";
import { createMovieCard, metaLine, showCards, showMessage, withPoster } from "../components/movie-card.js";
import { NOW_SHOWING_BADGE, UPCOMING_BADGE } from "../components/badge.js";
import { initIntro } from "../components/poster-background.js";
import { getNowShowing } from "../core/now-showing.js";
import { FEATURED_POPULAR_TITLES } from "../data/featured.js";
import { JP_BOX_OFFICE } from "../data/box-office.js";
import { MOVIE_GENRE_IDS, genreDisplayName } from "../data/genres.js";

const ROW_SIZE = 20;
const POPULAR_DAYS = 90;   // 今話題：日本で劇場公開されて何日以内の作品を対象にするか
const UPCOMING_DAYS = 60;  // 公開予定：今日から何日先までに公開される作品を対象にするか
const CLASSICS_TITLES = 100; // 定番：日本の歴代興行収入の上位何本から選ぶか（邦画・洋画それぞれ20本そろうように多めに）
// 高評価：公開から何年以内の作品を対象にするか
// （10年だとジブリなどの名作が外れ、制限なしだと1950〜90年代前半の作品ばかりになるので30年）
const TOP_RATED_YEARS = 30;
// 高評価：この票数以上の作品だけを対象にする（数人の高評価だけで上位に来ないように）。
// TMDB は海外のサイトで日本人の利用者が少なく、邦画は票が集まりにくいので、邦画は少なめにする
const TOP_RATED_MIN_VOTES = { jp: 1000, foreign: 5000 };

initIntro();
updatePageText();
loadRecommended();
loadNowPlaying();
loadPopular();
loadClassics();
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
async function showRow(containerId, movies, { badge, meta = () => "" } = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const lists = await getUserLists();
    const rowMovies = withPoster((movies || []).slice(0, ROW_SIZE));

    showCards(container, rowMovies.map(movie =>
        // badge を指定しなければ、カードが自動で決める（上映中のデータが後から届いても付け直せる）
        createMovieCard(movie, { lists, badge: badge ? badge(movie) : undefined, meta: meta(movie) })));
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

/**
 * 上映中 ＝ 今、日本の映画館で上映中と自動判定した作品（api/now_showing.php）
 *   公開30日以内はすべて / 31〜90日は注目度の高い上位30作品
 */
function loadNowPlaying() {
    return initTabbedRow("nowPlaying", {
        desc: origin => homeTexts().nowPlayingDesc(origin),
        load: async origin => (await getNowShowing())[origin],
        // 上映中と判定した作品だけなので、必ず「公開中」
        rowOptions: () => ({ badge: () => NOW_SHOWING_BADGE }),
    });
}

// ----------------------------------------------------------------
// 邦画・洋画タブ
// ----------------------------------------------------------------
// 「邦画」＝元の言語が日本語の作品、「洋画」＝それ以外。
// TMDB の「日本以外の国」の絞り込み（without_origin_country）は効かず、
// 洋画にゴジラが混ざったので、確実に分けられる「元の言語」で判断する。

/** @typedef {"jp" | "foreign"} Origin */
const isJapanese = movie => movie.original_language === "ja";
const matchesOrigin = (movie, origin) => (origin === "jp") === isJapanese(movie);

/**
 * TMDB の絞り込み検索を、邦画・洋画に分けて行う
 *   邦画：TMDB 側で日本語の作品に絞る（with_original_language=ja）
 *   洋画：TMDB に「日本語以外」という指定がないので、2ページ分取ってから日本語の作品を除く
 */
async function discoverByOrigin(origin, params) {
    if (origin === "jp") {
        const data = await tmdb("/discover/movie", { ...params, with_original_language: "ja" });
        return data.results || [];
    }
    const pages = await Promise.all([1, 2].map(page => tmdb("/discover/movie", { ...params, page })));
    return pages.flatMap(data => data.results || []).filter(movie => !isJapanese(movie));
}

/**
 * 邦画・洋画タブ付きの段を動かす
 *   最初は邦画を出す。洋画はタブを押したときに初めて読み込む（ホームを開いたときに重くしない）
 *   一度読み込んだタブは覚えておき、切り替えても読み込み直さない
 * @param {string} rowId 段の id（タブは .row-tabs[data-row=rowId]、説明は #desc-rowId）
 * @param {object} options
 *   load(origin)        : 映画の配列を返す
 *   desc(origin)        : 説明文
 *   rowOptions(origin)  : showRow に渡す設定（バッジなど）
 */
function initTabbedRow(rowId, { load, desc, rowOptions = () => ({}) }) {
    const tabs = document.querySelector(`.row-tabs[data-row="${rowId}"]`);
    const loaded = {};

    const show = origin => {
        tabs?.querySelectorAll("button[data-origin]").forEach(button => {
            const selected = button.dataset.origin === origin;
            button.classList.toggle("active", selected);
            button.setAttribute("aria-selected", String(selected));
        });
        setText(`desc-${rowId}`, desc(origin));
        return loadRow(rowId, async () => {
            // 失敗したときは覚えずに、次に押したときにもう一度読み込む
            loaded[origin] ??= load(origin).catch(e => { delete loaded[origin]; throw e; });
            const movies = await loaded[origin];
            if (!movies.length) {
                showMessage(document.getElementById(rowId), "該当する作品がありません。");
                return;
            }
            await showRow(rowId, movies, rowOptions(origin));
        });
    };

    tabs?.addEventListener("click", e => {
        const button = e.target.closest("button[data-origin]");
        if (button && button.getAttribute("aria-selected") !== "true") show(button.dataset.origin);
    });
    return show("jp");
}

// ----------------------------------------------------------------
// 今話題 / 定番の人気作 / 公開予定 / 高評価
// ----------------------------------------------------------------

/**
 * 今話題の映画 ＝「今、日本の映画館で話題の作品」
 *   1. 手で選んだ作品（js/data/featured.js）を先頭に出す
 *      → TMDB の人気は世界での注目度なので、日本だけのヒット作はここで補う
 *   2. 残りは「日本で劇場公開されて90日以内」の作品を TMDB の人気順で
 *      → 公開日で絞るので、昔の名作は出てこない（それは「定番の人気作」の段で出す）
 */
function loadPopular() {
    return initTabbedRow("popular", {
        desc: origin => homeTexts().popularDesc(origin),
        load: async origin => {
            const today = new Date();
            const from = new Date(today.getTime() - POPULAR_DAYS * 24 * 60 * 60 * 1000);
            const [featured, recent] = await Promise.all([
                findMoviesByTitles(FEATURED_POPULAR_TITLES, apiLang()),
                discoverByOrigin(origin, {
                    language: apiLang(),
                    region: "JP",
                    with_release_type: "2|3",          // 劇場公開（限定公開を含む）
                    "release_date.gte": toIsoDate(from),
                    "release_date.lte": toIsoDate(today),
                    sort_by: "popularity.desc",
                    include_adult: "false",
                }),
            ]);
            // 手で選んだ作品は、日本語かどうかで入るタブが決まる。重なったものは2回出さない
            const picked = featured.filter(movie => matchesOrigin(movie, origin));
            const pickedIds = new Set(picked.map(movie => movie.id));
            return [...picked, ...recent.filter(movie => !pickedIds.has(movie.id))];
        },
    });
}

/**
 * 定番の人気作 ＝ 日本の歴代興行収入の順
 *   アナ雪や鬼滅のように、公開から時間がたっても愛されている作品の段。
 *   TMDB は日本人の利用者が少なく、TMDB の数字では「日本での人気」を測れない
 *   （鬼滅は日本で歴代1位なのに、TMDB の票はアナ雪より少ない）。
 *   そこで「日本で実際に映画館にいくら払われたか」＝ 興行収入を使う。
 */
function loadClassics() {
    const ranking = JP_BOX_OFFICE.slice(0, CLASSICS_TITLES);
    // 邦画・洋画の両方を、1回のまとめ検索から作る（タブを切り替えても検索し直さない）
    // ※ 覚えておく変数は関数の中に置く。ファイルの下のほうに let で置くと、
    //    ページを開いた直後（その行まで読み進む前）に呼ばれてエラーになる
    let searched = null;
    const searchAll = () => searched ??= searchMoviesByTitles(ranking.map(item => item.title), apiLang())
        .catch(e => { searched = null; throw e; });

    return initTabbedRow("classics", {
        desc: origin => homeTexts().classicsDesc(origin),
        load: async origin => {
            const found = await searchAll();
            const seen = new Set();
            return ranking
                .map((item, i) => found[i] && { ...found[i], box_office: item.revenue })
                .filter(movie => movie && !seen.has(movie.id) && seen.add(movie.id) && matchesOrigin(movie, origin));
        },
        rowOptions: () => ({ meta: movie => metaLine(`💴 興収 ${movie.box_office}`) }),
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

/**
 * 公開予定 ＝ 今日から60日以内に、日本の映画館で公開される作品（人気順）
 *   すでに上映中の作品でも、TMDB に「これからの日本公開日」（拡大公開など）が別に登録されていると
 *   条件に当てはまってしまう（ゴジラ-0.0 が公開予定と公開中の両方に出ていた）。
 *   そこで、上映中と判定した作品（api/now_showing.php）は除く。
 */
function loadUpcoming() {
    return initTabbedRow("upcoming", {
        desc: origin => homeTexts().upcomingDesc(origin),
        load: async origin => {
            const today = new Date();
            const until = new Date(today.getTime() + UPCOMING_DAYS * 24 * 60 * 60 * 1000);
            const [movies, nowShowing] = await Promise.all([
                discoverByOrigin(origin, {
                    language: apiLang(),
                    region: "JP",
                    with_release_type: "2|3",
                    "release_date.gte": toIsoDate(today),
                    "release_date.lte": toIsoDate(until),
                    sort_by: "popularity.desc",
                    include_adult: "false",
                }),
                getNowShowing().catch(() => null), // 取れなくても公開予定は出す
            ]);
            return nowShowing ? movies.filter(movie => !nowShowing.ids.has(movie.id)) : movies;
        },
        // 上映中の作品は除いてあるので、すべて「公開予定」
        rowOptions: () => ({ badge: () => UPCOMING_BADGE }),
    });
}

/**
 * 高評価 ＝「ここ30年の作品で、たくさんの人が評価した中で、点数が高い作品」
 *   期間を区切らないと1950〜90年代前半の作品ばかりになり、10年だとジブリなどが外れるので30年。
 *   投票が少ない作品は数人の高評価だけで上位に来てしまうので、票数で足切りする
 *   （邦画は TMDB で票が集まりにくいので 1,000票、洋画は 5,000票）
 */
function loadTopRated() {
    return initTabbedRow("topRated", {
        desc: origin => homeTexts().topRatedDesc(origin),
        load: origin => {
            const from = new Date();
            from.setFullYear(from.getFullYear() - TOP_RATED_YEARS);
            return discoverByOrigin(origin, {
                language: apiLang(),
                sort_by: "vote_average.desc",
                "vote_count.gte": TOP_RATED_MIN_VOTES[origin],
                "primary_release_date.gte": toIsoDate(from),
                include_adult: "false",
            });
        },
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
            hitsDesc: "映画をチェックしたりお気に入りに入れたりすると、あなたの好みに合わせたおすすめに変わります（今は日本の歴代興行収入ランキングから）",
        },
        en: {
            forYou: "🍀 Recommended for You",
            forYouDesc: genres => `From ${genres}, the genres most common in your favorites, watch later and recently checked films`,
            hits: "🎬 Start with the all-time hits",
            hitsDesc: "View movies or add favorites, and this turns into recommendations based on your taste (for now: all-time box office hits in Japan)",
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
    const titles = [...new Set(JP_BOX_OFFICE.map(m => m.title))];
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

/** ホームの見出し・説明文（説明文は邦画・洋画で変わるので関数にしている） */
function homeTexts() {
    return pickLang({
        ja: {
            recommend: "🍀 あなたへのおすすめ",
            nowPlaying: "🎥 上映中映画",
            nowPlayingDesc: origin => `日本の映画館で上映中とみられる${origin === "jp" ? "邦画" : "洋画"}（公開30日以内の作品と、公開90日以内で話題の作品）`,
            popular: "🔥 今話題の映画",
            popularDesc: origin => `日本の映画館で公開から${POPULAR_DAYS}日以内の${origin === "jp" ? "邦画" : "洋画"}を、話題の大きい順に`,
            classics: "👑 定番の人気作",
            classicsDesc: origin => `日本の歴代興行収入が多い順の${origin === "jp" ? "邦画" : "洋画"}（映画館で実際に売れた金額）`,
            sitePopular: "📈 INDEX CINEMA で今週人気",
            sitePopularDesc: "この1週間に、このサイトでお気に入り・後で見るに追加された数が多い順",
            upcoming: "🆕 公開予定映画",
            upcomingDesc: origin => `これから${UPCOMING_DAYS}日以内に日本の映画館で公開される${origin === "jp" ? "邦画" : "洋画"}を、注目度の高い順に`,
            topRated: "⭐ 高評価映画",
            topRatedDesc: origin => `ここ${TOP_RATED_YEARS}年に公開され、${TOP_RATED_MIN_VOTES[origin].toLocaleString("ja-JP")}票以上の評価が集まった${origin === "jp" ? "邦画" : "洋画"}を、点数の高い順に`,
            favorites: "💖 あなたのお気に入り",
            watchLater: "⏳ あなたの後で見る",
            news: "✨ 最新映画ニュース",
            newsDesc: "今週末公開の話題作や、映画祭で賞を受賞した作品など、映画界の最新トレンドをお届けします。お見逃しなく！",
            tabJp: "邦画",
            tabForeign: "洋画",
        },
        en: {
            recommend: "🍀 Recommended for You",
            nowPlaying: "🎥 Now Showing",
            nowPlayingDesc: origin => `${origin === "jp" ? "Japanese" : "Non-Japanese"} films likely showing in Japanese theaters (opened within 30 days, or popular within 90 days)`,
            popular: "🔥 Trending Now",
            popularDesc: origin => `${origin === "jp" ? "Japanese" : "Non-Japanese"} films released in Japanese theaters within the last ${POPULAR_DAYS} days, most talked-about first`,
            classics: "👑 All-Time Favorites",
            classicsDesc: origin => `${origin === "jp" ? "Japanese" : "Non-Japanese"} films ranked by all-time box office in Japan`,
            sitePopular: "📈 Trending on INDEX CINEMA",
            sitePopularDesc: "Most added to favorites and watch later on this site in the past 7 days",
            upcoming: "🆕 Upcoming",
            upcomingDesc: origin => `${origin === "jp" ? "Japanese" : "Non-Japanese"} films opening in Japanese theaters within ${UPCOMING_DAYS} days, most anticipated first`,
            topRated: "⭐ Top Rated",
            topRatedDesc: origin => `Highest rated ${origin === "jp" ? "Japanese" : "non-Japanese"} films of the last ${TOP_RATED_YEARS} years with at least ${TOP_RATED_MIN_VOTES[origin].toLocaleString("en-US")} votes`,
            favorites: "💖 Your Favorites",
            watchLater: "⏳ Watch Later",
            news: "✨ Movie News",
            newsDesc: "Check out the latest trends in the movie world, including films releasing this weekend and award-winning works!",
            tabJp: "Japanese",
            tabForeign: "International",
        },
    });
}

function updatePageText() {
    const t = homeTexts();
    setText("heading-recommend", t.recommend);
    setText("heading-now-playing", t.nowPlaying);
    setText("heading-popular", t.popular);
    setText("heading-classics", t.classics);
    setText("heading-site-popular", t.sitePopular);
    setText("desc-site-popular", t.sitePopularDesc);
    setText("heading-upcoming", t.upcoming);
    setText("heading-topRated", t.topRated);
    setText("heading-favorites", t.favorites);
    setText("heading-watchLater", t.watchLater);
    setText("heading-news", t.news);
    setText("heading-news-desc", t.newsDesc);
    document.querySelectorAll('.row-tabs button[data-origin="jp"]').forEach(b => { b.textContent = t.tabJp; });
    document.querySelectorAll('.row-tabs button[data-origin="foreign"]').forEach(b => { b.textContent = t.tabForeign; });
}
