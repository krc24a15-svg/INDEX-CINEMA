// =============================================================
// トップページ（index.php）
// =============================================================
// 一番上に上映中の話題作の大きなスライド（js/components/hero-carousel.js）。
// その下に「あなたへのおすすめ」「あなたのお気に入り・後で見る（ログイン時）」「上映中」「話題」
// 「定番の人気作」「INDEX CINEMA で今週人気」「公開予定」「高評価」「ニュース」を横スクロールで並べる。
// 上映中・話題・定番・公開予定・高評価は「邦画｜洋画」のタブで切り替えられる。
//
// 欄どうしで同じ作品が並ばないようにしている（以前は上映中と今話題、定番と高評価がほぼ同じだった）
//   話題   ：上映中の作品を除く
//   高評価 ：定番の人気作に出ている作品を除く

import { escapeHtml, safeUrl, setText, shuffle, toIsoDate, yearOf } from "../core/utils.js";
import { apiLang, isEnglish, pickLang } from "../core/lang.js";
import { tmdb, findMoviesByTitles, getMovieDetails, searchMoviesByTitles } from "../core/tmdb.js";
import { getJson } from "../core/api.js";
import { getUserLists } from "../core/user-lists.js";
import { getRecentViews } from "../core/view-history.js";
import { createMovieCard, metaLine, showCards, showMessage, withPoster } from "../components/movie-card.js";
import { NOW_SHOWING_BADGE, UPCOMING_BADGE } from "../components/badge.js";
import { initIntro } from "../components/poster-background.js";
import { initHeroCarousel } from "../components/hero-carousel.js";
import { initRowScrollers } from "../components/row-scroller.js";
import { getNowShowing } from "../core/now-showing.js";
import { FEATURED_NOW_SHOWING_TITLES } from "../data/featured.js";
import { JP_BOX_OFFICE } from "../data/box-office.js";
import { MOVIE_GENRE_IDS, genreDisplayName } from "../data/genres.js";

const ROW_SIZE = 20;
const POPULAR_YEARS = 2;   // 話題（邦画）：ここ何年に公開された作品から選ぶか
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
initRowScrollers();
initHeroCarousel();
loadRecommended();
loadMyList("myFavoritesSection", "myFavorites", "api/get_user_favorite_movies.php", () => homeTexts().emptyFavorites);
loadMyList("myWatchLaterSection", "myWatchLater", "api/get_user_watch_later_movies.php", () => homeTexts().emptyWatchLater);
loadNowPlaying();
loadPopular();
loadClassics();
loadSitePopular();
loadUpcoming();
loadTopRated();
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

/**
 * このサイトのデータベースから来た作品（今週人気・お気に入り・後で見る）は、題名が日本語で入っている。
 * 英語表示のときは、TMDB から英語の題名とポスターを取り直す（取れなければ元のまま）
 */
async function localizeMovies(movies) {
    if (!isEnglish() || movies.length === 0) return movies;
    const details = await getMovieDetails(movies.map(movie => movie.id), "en-US").catch(() => []);
    const byId = new Map(details.filter(Boolean).map(movie => [Number(movie.id), movie]));
    return movies.map(movie => {
        const english = byId.get(Number(movie.id));
        return english ? { ...movie, title: english.title, poster_path: english.poster_path ?? movie.poster_path } : movie;
    });
}

/** 読み込み中 → 表示 → 失敗したらメッセージ、を共通化 */
async function loadRow(containerId, load) {
    const container = document.getElementById(containerId);
    const t = homeTexts();
    if (container) showMessage(container, t.loading);
    try {
        await load();
    } catch (e) {
        console.error(`${containerId} load error:`, e);
        if (container) showMessage(container, t.loadError);
    }
}

/** 同じ作品を2回出さない（表記ゆれ・ページの境目で同じ作品が混ざることがある） */
function uniqueById(movies) {
    return [...new Map(movies.map(movie => [movie.id, movie])).values()];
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
 *   「もっと見る」があれば、行き先を選んでいるタブに合わせて変える（data-more-jp / data-more-foreign）
 * @param {string} rowId 段の id（タブは .row-tabs[data-row=rowId]、説明は #desc-rowId）
 * @param {object} options
 *   load(origin)        : 映画の配列を返す
 *   desc(origin)        : 説明文
 *   rowOptions(origin)  : showRow に渡す設定（バッジなど）
 */
function initTabbedRow(rowId, { load, desc, rowOptions = () => ({}) }) {
    const tabs = document.querySelector(`.row-tabs[data-row="${rowId}"]`);
    const more = document.querySelector(`.row-more[data-row="${rowId}"]`);
    const loaded = {};

    const show = origin => {
        tabs?.querySelectorAll("button[data-origin]").forEach(button => {
            const selected = button.dataset.origin === origin;
            button.classList.toggle("active", selected);
            button.setAttribute("aria-selected", String(selected));
        });
        if (more) more.href = origin === "jp" ? more.dataset.moreJp : more.dataset.moreForeign;
        setText(`desc-${rowId}`, desc(origin));
        return loadRow(rowId, async () => {
            // 失敗したときは覚えずに、次に押したときにもう一度読み込む
            loaded[origin] ??= load(origin).catch(e => { delete loaded[origin]; throw e; });
            const movies = await loaded[origin];
            if (!movies.length) {
                showMessage(document.getElementById(rowId), homeTexts().noMovies);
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
// 上映中 / 話題 / 定番の人気作 / 公開予定 / 高評価
// ----------------------------------------------------------------

/**
 * 上映中 ＝ 今、日本の映画館で上映中と自動判定した作品（api/now_showing.php）
 *   公開30日以内はすべて / 31〜90日は注目度の高い上位30作品
 *   手で選んだ日本のヒット作（js/data/featured.js）を先頭に出す
 *   → TMDB の注目度は世界での数字なので、日本だけで大ヒットしている作品は上に来にくい
 */
function loadNowPlaying() {
    return initTabbedRow("nowPlaying", {
        desc: origin => homeTexts().nowPlayingDesc(origin),
        load: async origin => {
            const [nowShowing, featured] = await Promise.all([
                getNowShowing(),
                findMoviesByTitles(FEATURED_NOW_SHOWING_TITLES, apiLang()).catch(() => []),
            ]);
            // 手で選んだ作品は、日本語かどうかで入るタブが決まる
            const picked = featured.filter(movie => movie && matchesOrigin(movie, origin));
            return uniqueById([...picked, ...nowShowing[origin]]);
        },
        // 上映中と判定した作品だけなので、必ず「公開中」
        rowOptions: () => ({ badge: () => NOW_SHOWING_BADGE }),
    });
}

/**
 * 話題の映画 ＝ 映画館での上映が終わった・映画館以外で見られる作品のうち、今注目されている作品
 *   以前は「日本で公開90日以内を人気順」で、上映中の欄とほぼ同じ作品が並んでいた。
 *   上映中の作品をはっきり除き、「家で見る映画を探す」ための欄にする。
 *   洋画：TMDB の「今週、世界で話題の作品」（trending）
 *   邦画：trending には邦画がほとんど入らないので、ここ2年の邦画を注目度の高い順に
 */
function loadPopular() {
    return initTabbedRow("popular", {
        desc: origin => homeTexts().popularDesc(origin),
        load: async origin => {
            const [nowShowing, classics] = await Promise.all([
                getNowShowing().catch(() => null),
                classicsMovies(origin).catch(() => []),
            ]);
            // 定番の人気作に出ている作品も除く（『国宝』のような最近の大ヒット作が両方に出ていた）
            const classicIds = new Set(withPoster(classics).slice(0, ROW_SIZE).map(movie => movie.id));
            let movies;
            if (origin === "jp") {
                const from = new Date();
                from.setFullYear(from.getFullYear() - POPULAR_YEARS);
                movies = await discoverByOrigin("jp", {
                    language: apiLang(),
                    sort_by: "popularity.desc",
                    "primary_release_date.gte": toIsoDate(from),
                    "primary_release_date.lte": toIsoDate(new Date()),
                    "vote_count.gte": 10,
                    include_adult: "false",
                });
            } else {
                const pages = await Promise.all([1, 2].map(page =>
                    tmdb("/trending/movie/week", { language: apiLang(), page })));
                movies = pages.flatMap(data => data.results || []).filter(movie => !isJapanese(movie) && !movie.adult);
            }
            return uniqueById(movies.filter(movie => !nowShowing?.ids.has(movie.id) && !classicIds.has(movie.id)));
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
    return initTabbedRow("classics", {
        desc: origin => homeTexts().classicsDesc(origin),
        load: classicsMovies,
        rowOptions: () => ({ meta: movie => metaLine(`💴 ${homeTexts().boxOffice} ${movie.box_office}`) }),
    });
}

/**
 * 定番の人気作の映画（邦画・洋画）。高評価の欄でも「定番に出ている作品を除く」のに使う。
 *   邦画・洋画の両方を、1回のまとめ検索から作る（タブを切り替えても検索し直さない）
 *   ※ 覚えておく場所は関数そのものに持たせる。ファイルの下のほうに let で置くと、
 *      ページを開いた直後（その行まで読み進む前）に呼ばれてエラーになる
 */
async function classicsMovies(origin) {
    const ranking = JP_BOX_OFFICE.slice(0, CLASSICS_TITLES);
    classicsMovies.searched ??= searchMoviesByTitles(ranking.map(item => item.title), apiLang())
        .catch(e => { classicsMovies.searched = null; throw e; });
    const found = await classicsMovies.searched;
    const seen = new Set();
    return ranking
        .map((item, i) => found[i] && { ...found[i], box_office: item.revenue })
        .filter(movie => movie && !seen.has(movie.id) && seen.add(movie.id) && matchesOrigin(movie, origin));
}

/**
 * INDEX CINEMA で今週人気 ＝ ここ7日間に、このサイトでお気に入り・後で見るに追加した人が多い順
 * （このサイトの利用者の行動から作る欄。TMDB は使わない）
 */
async function loadSitePopular() {
    const container = document.getElementById("sitePopular");
    if (!container) return;
    const t = homeTexts();
    try {
        const data = await getJson("api/get_site_popular.php");
        if (!data.movies?.length) {
            showMessage(container, t.sitePopularEmpty, "color:#aaa; padding:10px;");
            return;
        }
        await showRow("sitePopular", await localizeMovies(data.movies), {
            meta: movie => metaLine(`👥 ${t.addedBy(movie.user_count)}`),
        });
    } catch (e) {
        console.error("sitePopular load error:", e);
        showMessage(container, t.loadError);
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
 *   定番の人気作（興行収入の上位）と同じ作品が並んでいたので、定番の欄に出ている作品は除く。
 *   邦画は除くと数が減るので、TMDB から2ページ分取る
 */
function loadTopRated() {
    return initTabbedRow("topRated", {
        desc: origin => homeTexts().topRatedDesc(origin),
        load: async origin => {
            const from = new Date();
            from.setFullYear(from.getFullYear() - TOP_RATED_YEARS);
            const params = {
                language: apiLang(),
                sort_by: "vote_average.desc",
                "vote_count.gte": TOP_RATED_MIN_VOTES[origin],
                "primary_release_date.gte": toIsoDate(from),
                include_adult: "false",
            };
            const [movies, classics] = await Promise.all([
                origin === "jp"
                    ? Promise.all([1, 2].map(page => discoverByOrigin("jp", { ...params, page }))).then(pages => pages.flat())
                    : discoverByOrigin(origin, params),
                classicsMovies(origin).catch(() => []),
            ]);
            const classicIds = new Set(withPoster(classics).slice(0, ROW_SIZE).map(movie => movie.id));
            return uniqueById(movies.filter(movie => !classicIds.has(movie.id)));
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
    showMessage(container, homeTexts().loading);
    try {
        const [lists, viewed] = await Promise.all([getUserLists(), getRecentViews()]);
        const weights = signalWeights(lists, viewed);
        if (weights.size > 0) await showForYou(weights);
        else await showRandomHits();
    } catch (e) {
        console.error("Recommend load error:", e);
        showMessage(container, homeTexts().loadError);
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
        return uniqueById(pages.flatMap(data => data.results || []).filter(m => !known.has(m.id)));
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
    await showRow("recommend", uniqueById(found));
}

// ----------------------------------------------------------------
// あなたのお気に入り / あなたの後で見る
// ----------------------------------------------------------------
// ログインしているときだけ表示する（おすすめのすぐ下）。
// ログインしていない人には出さない（ヘッダーにログインボタンがあり、
// 以前のように一番下で「ログインしてください」と2回並べても、気づかれにくいだけだった）

async function loadMyList(sectionId, containerId, url, emptyText) {
    const section = document.getElementById(sectionId);
    const container = document.getElementById(containerId);
    if (!section || !container) return;

    try {
        const data = await getJson(url);
        if (!data.logged_in) return;
        section.hidden = false;

        if (!data.movies?.length) {
            showMessage(container, emptyText(), "color:#aaa; padding:10px;");
            return;
        }
        data.movies.forEach(m => { m.id = Number(m.id); });
        // 追加した新しい順のまま並べる
        await showRow(containerId, await localizeMovies(data.movies));
    } catch (e) {
        console.error(`${containerId} load error:`, e);
        section.hidden = true;
    }
}

// ----------------------------------------------------------------
// ニュース
// ----------------------------------------------------------------
// カードは本物のリンク（<a>）にする。以前は「クリックされたら開く」作りで、
// Tab キーで選べず、右クリックの「新しいタブで開く」も使えなかった。

async function loadNews() {
    const newsList = document.querySelector(".news-list");
    if (!newsList) return;
    const t = homeTexts();
    const message = text => { newsList.innerHTML = `<p style='color: #cbd5e1; text-align: center;'>${escapeHtml(text)}</p>`; };

    try {
        const data = await getJson("api/get_news.php");
        if (!data.articles?.length) return message(t.newsEmpty);

        newsList.innerHTML = data.articles.map(article => {
            const url = safeUrl(article.url);
            const img = safeUrl(article.urlToImage, "images/no-image.svg");
            const date = new Date(article.publishedAt).toLocaleDateString(pickLang({ ja: "ja-JP", en: "en-US" }));
            // タグを取り除き、長い説明は切る（レイアウト崩れ防止）
            let desc = (article.description || "").replace(/<[^>]*>?/gm, "");
            if (desc.length > 80) desc = desc.substring(0, 80) + "...";

            const body = `
                    <img src="${escapeHtml(img)}" alt="" loading="lazy" data-fallback="images/no-image.svg">
                    <div class="news-text">
                        <h3>${escapeHtml(article.title)}</h3>
                        <p>${escapeHtml(desc)}</p>
                        <div class="news-date">${escapeHtml(date)}</div>
                    </div>`;
            // URL が正しくない記事はリンクにしない（javascript: などを開かないように）
            return url
                ? `<a class="news-card" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${body}</a>`
                : `<article class="news-card">${body}</article>`;
        }).join("");
    } catch (e) {
        console.error("News Load Error:", e);
        message(t.newsError);
    }
}

// ----------------------------------------------------------------

/** ホームの見出し・説明文・メッセージ（説明文は邦画・洋画で変わるので関数にしている） */
function homeTexts() {
    return pickLang({
        ja: {
            recommend: "🍀 あなたへのおすすめ",
            nowPlaying: "🎥 上映中の映画",
            nowPlayingDesc: origin => `日本の映画館で上映中とみられる${origin === "jp" ? "邦画" : "洋画"}（公開30日以内の作品と、公開90日以内で話題の作品）`,
            popular: "🔥 話題の映画",
            popularDesc: origin => origin === "jp"
                ? `ここ${POPULAR_YEARS}年の邦画で、今注目されている作品（上映中の作品を除く。配信などで見られるものが中心）`
                : "今週、世界で話題になっている洋画（上映中の作品を除く。配信などで見られるものが中心）",
            classics: "👑 定番の人気作",
            classicsDesc: origin => `日本の歴代興行収入が多い順の${origin === "jp" ? "邦画" : "洋画"}（映画館で実際に売れた金額）`,
            boxOffice: "興収",
            sitePopular: "📈 INDEX CINEMA で今週人気",
            sitePopularDesc: "この1週間に、このサイトでお気に入り・後で見るに追加された数が多い順",
            sitePopularEmpty: "まだデータがありません。映画をお気に入りや「後で見る」に追加すると、ここに表示されます。",
            addedBy: count => `${count}人が追加`,
            upcoming: "🆕 公開予定の映画",
            upcomingDesc: origin => `これから${UPCOMING_DAYS}日以内に日本の映画館で公開される${origin === "jp" ? "邦画" : "洋画"}を、注目度の高い順に`,
            topRated: "⭐ 高評価の映画",
            topRatedDesc: origin => `ここ${TOP_RATED_YEARS}年に公開され、${TOP_RATED_MIN_VOTES[origin].toLocaleString("ja-JP")}票以上の評価が集まった${origin === "jp" ? "邦画" : "洋画"}を、点数の高い順に（定番の人気作に出ている作品を除く）`,
            favorites: "💖 あなたのお気に入り",
            watchLater: "⏳ あなたの後で見る",
            emptyFavorites: "お気に入りの映画はまだありません。気になる映画の ♡ を押すと、ここに並びます。",
            emptyWatchLater: "「後で見る」リストは空です。",
            news: "✨ 最新映画ニュース",
            newsDesc: "今週末公開の話題作や、映画祭で賞を受賞した作品など、映画界の最新トレンドをお届けします。お見逃しなく！",
            newsEmpty: "ニュース記事が見つかりませんでした。",
            newsError: "ニュースの取得に失敗しました。",
            tabJp: "邦画",
            tabForeign: "洋画",
            more: "もっと見る",
            loading: "読み込み中...",
            loadError: "読み込みエラーが発生しました。",
            noMovies: "該当する作品がありません。",
        },
        en: {
            recommend: "🍀 Recommended for You",
            nowPlaying: "🎥 Now Showing",
            nowPlayingDesc: origin => `${origin === "jp" ? "Japanese" : "Non-Japanese"} films likely showing in Japanese theaters (opened within 30 days, or popular within 90 days)`,
            popular: "🔥 Trending",
            popularDesc: origin => origin === "jp"
                ? `Japanese films from the last ${POPULAR_YEARS} years getting attention now (excluding films in theaters)`
                : "Films trending worldwide this week (excluding films in theaters)",
            classics: "👑 All-Time Favorites",
            classicsDesc: origin => `${origin === "jp" ? "Japanese" : "Non-Japanese"} films ranked by all-time box office in Japan`,
            boxOffice: "Box office",
            sitePopular: "📈 Trending on INDEX CINEMA",
            sitePopularDesc: "Most added to favorites and watch later on this site in the past 7 days",
            sitePopularEmpty: "No data yet. Add movies to your favorites or watch later and they will show up here.",
            addedBy: count => `Added by ${count}`,
            upcoming: "🆕 Upcoming",
            upcomingDesc: origin => `${origin === "jp" ? "Japanese" : "Non-Japanese"} films opening in Japanese theaters within ${UPCOMING_DAYS} days, most anticipated first`,
            topRated: "⭐ Top Rated",
            topRatedDesc: origin => `Highest rated ${origin === "jp" ? "Japanese" : "non-Japanese"} films of the last ${TOP_RATED_YEARS} years with at least ${TOP_RATED_MIN_VOTES[origin].toLocaleString("en-US")} votes (excluding all-time favorites)`,
            favorites: "💖 Your Favorites",
            watchLater: "⏳ Watch Later",
            emptyFavorites: "No favorites yet. Tap ♡ on a movie to add it here.",
            emptyWatchLater: "Your watch later list is empty.",
            news: "✨ Movie News",
            newsDesc: "Check out the latest trends in the movie world, including films releasing this weekend and award-winning works!",
            newsEmpty: "No news articles found.",
            newsError: "Failed to load the news.",
            tabJp: "Japanese",
            tabForeign: "International",
            more: "See all",
            loading: "Loading...",
            loadError: "Failed to load.",
            noMovies: "No movies found.",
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
    document.querySelectorAll(".row-more .text-more").forEach(span => { span.textContent = t.more; });
}
