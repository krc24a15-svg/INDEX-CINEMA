// =============================================================
// 全ページ共通：ヘッダーの動き
// =============================================================
// HTML 本体は partials/header.php が出力する。ここでは動きだけを付ける。
// partials/footer.php（または partials/scripts.php）から全ページで読み込まれる。

import { escapeHtml, hiraToKata } from "../core/utils.js";
import { tmdb, imageUrl, withoutAdult } from "../core/tmdb.js";
import { apiLang, getLang, setLang, syncLangCookie } from "../core/lang.js";

/** data-href を持つ要素をクリックしたらそのページへ（ロゴ・ボタンなど） */
function initLinks() {
    document.addEventListener("click", e => {
        const el = e.target.closest("[data-href]");
        if (el) location.href = el.dataset.href;
    });
}

/** 画像が読めなかったら data-fallback の画像に差し替える */
function initImageFallbacks() {
    const useFallback = img => {
        if (img.dataset.fallback && img.getAttribute("src") !== img.dataset.fallback) {
            img.src = img.dataset.fallback;
        }
    };
    // これから読み込みに失敗する画像
    document.addEventListener("error", e => {
        if (e.target.tagName === "IMG") useFallback(e.target);
    }, true);
    // このプログラムが動く前に、もう失敗していた画像（読み込み完了なのに幅が0）
    document.querySelectorAll("img[data-fallback]").forEach(img => {
        if (img.complete && img.naturalWidth === 0) useFallback(img);
    });
}

function initLangSwitch() {
    const current = getLang();
    for (const lang of ["ja", "en"]) {
        document.getElementById(`lang-${lang}`)?.addEventListener("click", () => {
            if (current !== lang) {
                setLang(lang);
                location.reload();
            }
        });
    }
}

function initMenu() {
    const menuButton = document.getElementById("menuButton");
    const menu = document.getElementById("hamburgerMenu");
    const overlay = document.getElementById("menuOverlay");
    if (!menuButton || !menu || !overlay) return;

    menuButton.addEventListener("click", () => {
        menu.classList.add("active");
        overlay.classList.add("active");
    });
    overlay.addEventListener("click", () => {
        menu.classList.remove("active");
        overlay.classList.remove("active");
    });
}

/**
 * スマホのとき、🔍 ボタンで「検索・カテゴリ・言語」のパネルを開け閉めする
 * （パソコンでは 🔍 ボタンは表示されず、パネルの中身がヘッダーに並んでいる。css/header.css）
 */
function initHeaderTools() {
    const header = document.querySelector(".header");
    const toggle = document.getElementById("headerToolsToggle");
    if (!header || !toggle) return;

    const setOpen = open => {
        header.classList.toggle("tools-open", open);
        toggle.setAttribute("aria-expanded", String(open));
        if (open) document.getElementById("searchInput")?.focus();
    };
    toggle.addEventListener("click", e => {
        e.stopPropagation();
        setOpen(!header.classList.contains("tools-open"));
    });
    // パネルの外を押す・Esc キーで閉じる
    document.addEventListener("click", e => {
        if (!e.target.closest("#headerTools")) setOpen(false);
    });
    document.addEventListener("keydown", e => {
        if (e.key === "Escape" && header.classList.contains("tools-open")) {
            setOpen(false);
            toggle.focus();
        }
    });
}

function initUserMenu() {
    const container = document.getElementById("userMenuContainer");
    if (!container) return;

    container.querySelector(".user-menu-btn")?.addEventListener("click", e => {
        e.stopPropagation();
        container.classList.toggle("active");
    });
    // メニューの外をクリックしたら閉じる
    document.addEventListener("click", () => container.classList.remove("active"));
}

// ----------------------------------------------------------------
// 検索（検索履歴・入力中の候補）
// ----------------------------------------------------------------

const HISTORY_KEY = "searchHistory";
const HISTORY_MAX = 10;

function readHistory() {
    try {
        return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
    } catch {
        return [];
    }
}

function writeHistory(history) {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function saveSearchHistory(query) {
    const history = readHistory().filter(item => item !== query);
    history.unshift(query);
    writeHistory(history.slice(0, HISTORY_MAX));
}

function goToSearch(query) {
    location.href = `search.php?q=${encodeURIComponent(query)}`;
}

/** 候補が0件ならひらがなをカタカナにしてもう一度探す（「ととろ」→「トトロ」） */
async function searchSuggestions(query) {
    const find = async q => withoutAdult((await tmdb("/search/movie", {
        language: apiLang(), query: q, include_adult: "false",
    })).results);

    let results = await find(query);
    const kata = hiraToKata(query);
    if (results.length === 0 && kata !== query) results = await find(kata);
    return results;
}

function initSearch() {
    const input = document.getElementById("searchInput");
    const button = document.getElementById("searchBtn");
    const box = document.getElementById("suggestBox");
    if (!input || !button || !box) return;

    const show = html => {
        box.innerHTML = html;
        box.style.display = "block";
    };
    const hide = () => { box.style.display = "none"; };

    const showHistory = () => {
        const history = readHistory();
        if (history.length === 0) return hide();
        show(history.map(item => `
            <div class="suggest-item history-item" data-query="${escapeHtml(item)}">
                <i class="fa-solid fa-clock-rotate-left" style="margin-right:10px; color:#888;"></i>
                <span class="suggest-title">${escapeHtml(item)}</span>
                <button class="delete-history-btn" data-delete="${escapeHtml(item)}" style="margin-left:auto; background:none; border:none; color:#666; cursor:pointer;">×</button>
            </div>`).join(""));
    };

    const showMovies = movies => {
        if (movies.length === 0) return show("<div class='suggest-item'>見つかりませんでした</div>");
        show(movies.slice(0, 5).map(movie => `
            <div class="suggest-item movie-suggest" data-id="${movie.id}">
                ${movie.poster_path ? `<img src="${imageUrl(movie.poster_path, "w92")}" class="suggest-img" alt="">` : ""}
                <div class="suggest-info">
                    <div class="suggest-title">${escapeHtml(movie.title)}</div>
                    <div class="suggest-year">${movie.release_date ? movie.release_date.split("-")[0] : "不明"}</div>
                </div>
            </div>`).join(""));
    };

    // 候補・履歴のクリック（中身を何度も書き換えるので、外側の箱で1回だけ受け取る）
    box.addEventListener("click", e => {
        const deleteBtn = e.target.closest(".delete-history-btn");
        if (deleteBtn) {
            e.stopPropagation();
            writeHistory(readHistory().filter(item => item !== deleteBtn.dataset.delete));
            showHistory();
            input.focus();
            return;
        }
        const historyItem = e.target.closest(".history-item");
        if (historyItem) return goToSearch(historyItem.dataset.query);

        const movieItem = e.target.closest(".movie-suggest");
        if (movieItem) location.href = `detail.php?id=${movieItem.dataset.id}`;
    });

    button.addEventListener("click", () => {
        const query = input.value;
        if (!query) return alert("検索ワードを入力してね");
        saveSearchHistory(query);
        goToSearch(query);
    });
    input.addEventListener("keypress", e => {
        if (e.key === "Enter") button.click();
    });

    // 入力が止まって 300ms たったら候補を探す（1文字ごとに問い合わせない）
    let timer;
    input.addEventListener("input", () => {
        const query = input.value.trim();
        clearTimeout(timer);
        if (query.length === 0) return showHistory();

        timer = setTimeout(async () => {
            try {
                showMovies(await searchSuggestions(query));
            } catch (err) {
                console.error("Suggest Error:", err);
            }
        }, 300);
    });

    // 候補をクリックできるように、少し待ってから閉じる
    input.addEventListener("blur", () => setTimeout(hide, 200));
    input.addEventListener("focus", () => {
        if (input.value.trim().length === 0) showHistory();
        else if (box.innerHTML !== "") box.style.display = "block";
    });
}

/**
 * アカウント関係のページの「戻る」「キャンセル」（data-back-link）の行き先
 *   アカウント以外のページを開くたびに「最後に見たページ」として覚えておき、そこへ戻す。
 *   ブラウザの「戻る」（history.back）だと、プロフィールを保存したあとに編集画面へ戻ってしまうため。
 */
const ACCOUNT_PAGES = ["profile.php", "profile_edit.php", "account_delete.php", "logout_confirm.php", "login_register.php"];
const LAST_PAGE_KEY = "lastBrowsingPage";

function initBackLinks() {
    const page = location.pathname.split("/").pop() || "index.php";
    if (!ACCOUNT_PAGES.includes(page)) {
        sessionStorage.setItem(LAST_PAGE_KEY, page + location.search);
        return;
    }
    const last = sessionStorage.getItem(LAST_PAGE_KEY);
    // 自分のサイトのページ名だけを使う（ほかのサイトの URL や javascript: は入れない）
    if (!last || !/^[a-z0-9_-]+\.php(\?.*)?$/i.test(last)) return;
    document.querySelectorAll("[data-back-link]").forEach(a => { a.href = last; });
}

/** メニューの「このサイトをシェア」。シェア画面の部品は、押されたときに初めて読み込む（ふだんのページを軽くする） */
function initShareSite() {
    document.getElementById("shareSiteBtn")?.addEventListener("click", async () => {
        const { openShareDialog } = await import("../components/share-dialog.js");
        openShareDialog({ type: "site", title: "INDEX CINEMA", url: new URL("index.php", location.href).href });
    });
}

// ----------------------------------------------------------------
// 起動
// ----------------------------------------------------------------

syncLangCookie();
initLinks();
initImageFallbacks();
initLangSwitch();
initMenu();
initHeaderTools();
initUserMenu();
initSearch();
initShareSite();
initBackLinks();
