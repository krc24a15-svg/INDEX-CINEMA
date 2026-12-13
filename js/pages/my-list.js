// =============================================================
// お気に入り（favorites.php）/ 後で見る（watch_later.php）
// =============================================================
// 2つのページは「どのAPIを見るか」と「文言」が違うだけなので、1つのファイルで動かす。
// どちらのページかは <body data-list="favorites"> のように PHP 側で指定する。

import { setText } from "../core/utils.js";
import { apiLang, pickLang } from "../core/lang.js";
import { tmdb } from "../core/tmdb.js";
import { getJson } from "../core/api.js";
import { getUserLists } from "../core/user-lists.js";
import { createMovieCard, metaLine, showCards, showMessage } from "../components/movie-card.js";

const PAGES = {
    favorites: {
        api: "api/get_favorites.php",
        key: "favorites",
        texts: {
            ja: { pageTitle: "❤️ お気に入り映画", loginReq: "お気に入り機能を利用するにはログインが必要です。", empty: "お気に入りに登録された映画はありません。" },
            en: { pageTitle: "❤️ Your Favorites", loginReq: "Login is required to use the favorite function.", empty: "No favorite movies found." },
        },
    },
    watch_later: {
        api: "api/get_watch_later.php",
        key: "watch_later",
        texts: {
            ja: { pageTitle: "⭐ 後で見る映画", loginReq: "後で見る機能を利用するにはログインが必要です。", empty: "後で見るに登録された映画はありません。" },
            en: { pageTitle: "⭐ Watch Later", loginReq: "Login is required to use Watch Later.", empty: "No movies added to Watch Later." },
        },
    },
};

const COMMON_TEXTS = {
    ja: {
        login: "ログイン", loading: "読み込み中...", releaseDate: "公開日", noDate: "未定",
        readError: "読み込みエラーが発生しました。",
        failed: count => `${count}本の映画は、情報を読み込めなかったため表示していません。`,
    },
    en: {
        login: "Login", loading: "Loading...", releaseDate: "Release Date", noDate: "TBA",
        readError: "Failed to load movies.",
        failed: count => `${count} movie(s) could not be loaded and are not shown.`,
    },
};

const page = PAGES[document.body.dataset.list];
const container = document.getElementById("movieList");
const emptyMessage = document.getElementById("noFavMessage");
const loginMessage = document.getElementById("loginRequiredMessage");
const failedMessage = document.getElementById("failedMessage");

if (page && container) {
    const t = { ...pickLang(COMMON_TEXTS), ...pickLang(page.texts) };
    setText("text-pageTitle", t.pageTitle);
    setText("text-loginReq", t.loginReq);
    setText("text-loginBtn", t.login);
    setText("text-noFav", t.empty);
    loadList(t);
}

async function loadList(t) {
    try {
        const data = await getJson(page.api);
        if (!data.logged_in) {
            loginMessage.hidden = false;
            return;
        }

        const ids = data[page.key].map(Number);
        if (ids.length === 0) {
            emptyMessage.hidden = false;
            return;
        }

        container.hidden = false;
        showMessage(container, t.loading, "color:#fff;");
        const [details, lists] = await Promise.all([
            // 1本読み込めなくても、ほかの映画は表示する（読み込めなかった映画は null になる）
            Promise.all(ids.map(id => tmdb(`/movie/${id}`, { language: apiLang() }).catch(() => null))),
            getUserLists(),
        ]);
        // 自分で登録した映画なので、ポスターがなくても出す（画像は「ポスターなし」の絵になる）
        const movies = details.filter(m => m?.id);
        const failed = ids.length - movies.length;
        if (failed > 0) {
            failedMessage.textContent = t.failed(failed);
            failedMessage.hidden = false;
        }
        // 全部読み込めなかったときは、上のお知らせだけを出す（登録はあるので「ありません」とは言わない）
        if (movies.length === 0) {
            container.hidden = true;
            return;
        }

        showCards(container, movies.map(movie => createMovieCard(movie, {
            lists,
            meta: metaLine(`${t.releaseDate}: ${movie.release_date || t.noDate}`),
        })));
    } catch (error) {
        console.error(error);
        container.hidden = false;
        showMessage(container, t.readError, "color:#fff;");
    }
}
