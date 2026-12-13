// =============================================================
// お気に入り（favorites.php）/ 後で見る（watch_later.php）
// =============================================================
// 2つのページは「どのAPIを使うか」と「文言」が違うだけなので、1つのファイルで動かす。
// どちらのページかは <body data-list="favorites"> のように PHP 側で指定する。
//
//   ・映画の情報は 40本ずつまとめて取る（api/movie_details.php）。
//     1本ずつ取ると、登録が何百本もある人は回数制限（1分300回）に引っかかるため。
//   ・カードの「✕ 外す」でリストから外せる。押し間違えても「元に戻す」でその場で戻せる。

import { setText } from "../core/utils.js";
import { pickLang } from "../core/lang.js";
import { getMovieDetails } from "../core/tmdb.js";
import { getJson, postJson } from "../core/api.js";
import { getUserLists } from "../core/user-lists.js";
import { createMovieCard, metaLine } from "../components/movie-card.js";

/** 一度に表示する本数（api/movie_details.php が一度に受け付ける上限と同じ） */
const PAGE_SIZE = 40;

const PAGES = {
    favorites: {
        api: "api/get_favorites.php",
        add: "api/add_favorite.php",
        remove: "api/remove_favorite.php",
        key: "favorites",
        mark: "is-favorite", // カードの♡の印
        texts: {
            ja: {
                pageTitle: "❤️ お気に入り映画", loginReq: "お気に入り機能を利用するにはログインが必要です。",
                empty: "お気に入りに登録された映画はありません。", removeLabel: title => `「${title}」をお気に入りから外す`,
            },
            en: {
                pageTitle: "❤️ Your Favorites", loginReq: "Login is required to use the favorite function.",
                empty: "No favorite movies found.", removeLabel: title => `Remove "${title}" from Favorites`,
            },
        },
    },
    watch_later: {
        api: "api/get_watch_later.php",
        add: "api/add_watch_later.php",
        remove: "api/remove_watch_later.php",
        key: "watch_later",
        mark: "is-watch-later", // カードのしおりの印
        texts: {
            ja: {
                pageTitle: "⭐ 後で見る映画", loginReq: "後で見る機能を利用するにはログインが必要です。",
                empty: "後で見るに登録された映画はありません。", removeLabel: title => `「${title}」を後で見るから外す`,
            },
            en: {
                pageTitle: "⭐ Watch Later", loginReq: "Login is required to use Watch Later.",
                empty: "No movies added to Watch Later.", removeLabel: title => `Remove "${title}" from Watch Later`,
            },
        },
    },
};

const COMMON_TEXTS = {
    ja: {
        login: "ログイン", loading: "読み込み中...", more: "もっと見る", releaseDate: "公開日", noDate: "未定",
        count: n => `全${n}本`,
        readError: "読み込みエラーが発生しました。",
        moreError: "読み込めませんでした。もう一度「もっと見る」を押してください。",
        failed: n => `${n}本の映画は、情報を読み込めなかったため表示していません。`,
        remove: "✕ 外す", removed: "外しました", undo: "元に戻す",
        actionError: "うまくいきませんでした。時間をおいてもう一度お試しください。",
    },
    en: {
        login: "Login", loading: "Loading...", more: "Show more", releaseDate: "Release Date", noDate: "TBA",
        count: n => `${n} movie${n === 1 ? "" : "s"}`,
        readError: "Failed to load movies.",
        moreError: "Could not load. Please press \"Show more\" again.",
        failed: n => `${n} movie(s) could not be loaded and are not shown.`,
        remove: "✕ Remove", removed: "Removed", undo: "Undo",
        actionError: "Something went wrong. Please try again later.",
    },
};

const page = PAGES[document.body.dataset.list];
const container = document.getElementById("movieList");
const emptyMessage = document.getElementById("noFavMessage");
const loginMessage = document.getElementById("loginRequiredMessage");
const failedMessage = document.getElementById("failedMessage");
const countText = document.getElementById("listCount");
const moreButton = document.getElementById("loadMoreBtn");

const t = { ...pickLang(COMMON_TEXTS), ...pickLang(page?.texts ?? {}) };

/** 登録している映画のID（新しく登録した順）・何本目まで表示したか・読み込めなかった本数 */
let ids = [];
let shown = 0;
let failed = 0;
/** 今リストに入っている本数（外す・戻すで変わる） */
let total = 0;
let lists;

if (page && container) {
    setText("text-pageTitle", t.pageTitle);
    setText("text-loginReq", t.loginReq);
    setText("text-loginBtn", t.login);
    setText("text-noFav", t.empty);
    moreButton.textContent = t.more;
    moreButton.addEventListener("click", showMore);
    init();
}

async function init() {
    try {
        const data = await getJson(page.api);
        if (!data.logged_in) {
            loginMessage.hidden = false;
            return;
        }
        ids = data[page.key].map(Number);
        if (ids.length === 0) {
            emptyMessage.hidden = false;
            return;
        }
        total = ids.length;
        countText.textContent = t.count(total);
        countText.hidden = false;
        container.hidden = false;
        lists = await getUserLists();
        await showMore();
    } catch (error) {
        console.error(error);
        failedMessage.textContent = t.readError;
        failedMessage.hidden = false;
    }
}

/** 次の 40本を読み込んで、一覧の下に足す */
async function showMore() {
    const nextIds = ids.slice(shown, shown + PAGE_SIZE);
    if (nextIds.length === 0) return;
    moreButton.disabled = true;
    moreButton.textContent = t.loading;
    try {
        // 読み込めなかった映画は null で返ってくる（TMDB から消された映画など）
        const details = await getMovieDetails(nextIds);
        const movies = details.filter(m => m?.id);
        failed += nextIds.length - movies.length;
        shown += nextIds.length;
        // 自分で登録した映画なので、ポスターがなくても出す（画像は「ポスターなし」の絵になる）
        container.append(...movies.map(createListCard));
        if (failed > 0) {
            failedMessage.textContent = t.failed(failed);
            failedMessage.hidden = false;
        }
        moreButton.textContent = t.more;
    } catch (error) {
        console.error(error);
        moreButton.textContent = t.moreError;
    }
    moreButton.disabled = false;
    moreButton.hidden = shown >= ids.length;
}

/** 映画カードに「✕ 外す」ボタンを付ける */
function createListCard(movie) {
    const card = createMovieCard(movie, {
        lists,
        meta: metaLine(`${t.releaseDate}: ${movie.release_date || t.noDate}`),
    });
    const button = document.createElement("button");
    button.type = "button";
    button.className = "list-remove-btn";
    button.textContent = t.remove;
    button.setAttribute("aria-label", t.removeLabel(movie.title));
    button.addEventListener("click", e => {
        e.stopPropagation(); // カードを押したときの「詳細ページへ移動」を起こさない
        removeFromList(card, movie, button);
    });
    card.appendChild(button);
    return card;
}

async function removeFromList(card, movie, button) {
    button.disabled = true;
    if (!(await send(page.remove, movie.id))) {
        button.disabled = false;
        return;
    }
    // すぐには消さず、カードを暗くして「元に戻す」を出す（ページを開き直すと一覧からなくなる）
    const cover = document.createElement("div");
    cover.className = "list-removed-cover";
    const text = document.createElement("p");
    text.textContent = t.removed;
    const undo = document.createElement("button");
    undo.type = "button";
    undo.className = "list-undo-btn";
    undo.textContent = t.undo;
    cover.append(text, undo);
    // 暗くしたカードを押しても、詳細ページへは移動しない
    cover.addEventListener("click", e => e.stopPropagation());
    undo.addEventListener("click", async () => {
        undo.disabled = true;
        if (await send(page.add, movie.id)) {
            cover.remove();
            card.classList.remove("is-removed");
            card.classList.add(page.mark);
            button.disabled = false;
            button.focus();
            updateCount(+1);
        } else {
            undo.disabled = false;
        }
    });
    card.classList.add("is-removed");
    card.classList.remove(page.mark); // もうリストに入っていないので、♡などの印も外す
    card.appendChild(cover);
    undo.focus(); // キーボードの人も、すぐ「元に戻す」を押せるように
    updateCount(-1);
}

/** 外す・戻すの API を呼ぶ（うまくいけば true） */
async function send(url, movieId) {
    try {
        const data = await postJson(url, { movie_id: movieId });
        if (data.success) return true;
        alert(data.message || t.actionError);
    } catch (error) {
        console.error(error);
        alert(t.actionError);
    }
    return false;
}

/** 上の「全○本」を増やす・減らす（読み込みの位置 shown は変えない。外したカードも画面には残っているため） */
function updateCount(diff) {
    total += diff;
    countText.textContent = t.count(total);
}
