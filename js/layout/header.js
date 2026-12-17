// =============================================================
// 全ページ共通：ヘッダーの動き
// =============================================================
// HTML 本体は partials/header.php が出力する。ここでは動きだけを付ける。
// partials/footer.php（または partials/scripts.php）から全ページで読み込まれる。

import { escapeHtml, hiraToKata } from "../core/utils.js";
import { tmdb, imageUrl } from "../core/tmdb.js";
import { apiLang, getLang, pickLang, setLang, syncLangCookie } from "../core/lang.js";
import { readSearchHistory, removeSearchHistory, saveSearchHistory } from "../core/search-history.js";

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

    const setOpen = open => {
        menu.classList.toggle("active", open);
        overlay.classList.toggle("active", open);
        menuButton.setAttribute("aria-expanded", String(open));
    };
    // もう一度押す・外側を押す・Esc キーで閉じる（以前は外側を押す以外に閉じる方法がなかった）
    menuButton.setAttribute("aria-controls", "hamburgerMenu");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.addEventListener("click", () => setOpen(!menu.classList.contains("active")));
    overlay.addEventListener("click", () => setOpen(false));
    document.addEventListener("keydown", e => {
        if (e.key === "Escape" && menu.classList.contains("active")) {
            setOpen(false);
            menuButton.focus();
        }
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
// 検索（入力中の候補・検索履歴・よく検索されているキーワード）
// ----------------------------------------------------------------
// 検索欄を押したとき（まだ何も入れていない）：
//   「最近の検索」（この端末の履歴）と「よく検索されているキーワード」（サイト全体）を出す
// 入力中：作品と人物の候補を出す。作品を押すと詳細ページ、人物を押すと人物のページへ
// Enter・🔍：検索結果のページへ（履歴への保存は、検索結果のページを開いたときに行う）

function suggestTexts() {
    return pickLang({
        ja: {
            history: "最近の検索", ranking: "よく検索されているキーワード", movies: "作品", people: "人物",
            notFound: "見つかりませんでした", searchAll: q => `「${q}」をすべての結果から探す`,
            empty: "検索ワードを入力してください", unknownYear: "不明", remove: "履歴から消す",
        },
        en: {
            history: "Recent searches", ranking: "Popular searches", movies: "Movies", people: "People",
            notFound: "No matches", searchAll: q => `See all results for "${q}"`,
            empty: "Please enter a keyword", unknownYear: "N/A", remove: "Remove from history",
        },
    });
}

function goToSearch(query, type = "movie") {
    location.href = `search.php?${new URLSearchParams({ q: query, type })}`;
}

/** 作品と人物を一度に探す。候補が0件ならひらがなをカタカナにしてもう一度（「ととろ」→「トトロ」） */
async function searchSuggestions(query) {
    const find = async q => {
        const data = await tmdb("/search/multi", { language: apiLang(), query: q, include_adult: "false" });
        const results = (data.results || []).filter(item => !item.adult);
        // ポスター・顔写真のあるものを先に、その中では注目度の高い順に
        // （TMDB の並びのままだと、「新海」で古いマイナーな作品が新海誠より上に来た）
        const rank = (a, b) => Boolean(b.poster_path || b.profile_path) - Boolean(a.poster_path || a.profile_path)
            || (b.popularity || 0) - (a.popularity || 0);
        return {
            movies: results.filter(item => item.media_type === "movie").sort(rank).slice(0, 4),
            people: results.filter(item => item.media_type === "person").sort(rank).slice(0, 3),
        };
    };
    let found = await find(query);
    const kata = hiraToKata(query);
    if (found.movies.length + found.people.length === 0 && kata !== query) found = await find(kata);
    return found;
}

/** よく検索されているキーワード（1ページで1回だけ取りに行く） */
let rankingRequest = null;
function getSearchRanking() {
    rankingRequest ??= fetch("api/get_search_ranking.php")
        .then(res => (res.ok ? res.json() : { keywords: [] }))
        .then(data => (data.keywords || []).slice(0, 5))
        .catch(() => []);
    return rankingRequest;
}

function initSearch() {
    const input = document.getElementById("searchInput");
    const button = document.getElementById("searchBtn");
    const box = document.getElementById("suggestBox");
    if (!input || !button || !box) return;
    const t = suggestTexts();

    const show = html => {
        box.innerHTML = html;
        box.style.display = html ? "block" : "none";
    };
    const hide = () => { box.style.display = "none"; };
    const label = text => `<div class="suggest-label">${escapeHtml(text)}</div>`;

    const showStart = async () => {
        const history = readSearchHistory().slice(0, 5);
        const historyHtml = history.length ? label(t.history) + history.map(item => `
            <div class="suggest-item history-item" data-query="${escapeHtml(item)}">
                <i class="fa-solid fa-clock-rotate-left suggest-icon"></i>
                <span class="suggest-title">${escapeHtml(item)}</span>
                <button type="button" class="delete-history-btn" data-delete="${escapeHtml(item)}" aria-label="${escapeHtml(t.remove)}">×</button>
            </div>`).join("") : "";
        show(historyHtml);

        const ranking = await getSearchRanking();
        // 待っている間に文字を入れ始めていたら、候補の表示を上書きしない
        if (input.value.trim() !== "" || document.activeElement !== input) return;
        const rankingHtml = ranking.length ? label(t.ranking) + ranking.map((item, i) => `
            <div class="suggest-item history-item" data-query="${escapeHtml(item.keyword)}">
                <span class="suggest-rank">${i + 1}</span>
                <span class="suggest-title">${escapeHtml(item.keyword)}</span>
            </div>`).join("") : "";
        show(historyHtml + rankingHtml);
    };

    const showResults = (query, { movies, people }) => {
        if (movies.length + people.length === 0) {
            return show(`<div class="suggest-item suggest-empty">${escapeHtml(t.notFound)}</div>`);
        }
        const movieHtml = movies.length ? label(t.movies) + movies.map(movie => `
            <a class="suggest-item movie-suggest" href="detail.php?id=${movie.id}">
                ${movie.poster_path ? `<img src="${imageUrl(movie.poster_path, "w92")}" class="suggest-img" alt="">` : `<span class="suggest-img suggest-img-empty"><i class="fa-solid fa-film"></i></span>`}
                <div class="suggest-info">
                    <div class="suggest-title">${escapeHtml(movie.title)}</div>
                    <div class="suggest-year">${movie.release_date ? movie.release_date.split("-")[0] : t.unknownYear}</div>
                </div>
            </a>`).join("") : "";
        const peopleHtml = people.length ? label(t.people) + people.map(person => `
            <a class="suggest-item person-suggest" href="person.php?id=${person.id}">
                ${person.profile_path ? `<img src="${imageUrl(person.profile_path, "w92")}" class="suggest-img suggest-img-round" alt="">` : `<span class="suggest-img suggest-img-round suggest-img-empty"><i class="fa-solid fa-user"></i></span>`}
                <div class="suggest-info">
                    <div class="suggest-title">${escapeHtml(person.name)}</div>
                    <div class="suggest-year">${escapeHtml((person.known_for || []).map(work => work.title || work.name).filter(Boolean).slice(0, 2).join(" / "))}</div>
                </div>
            </a>`).join("") : "";
        const allHtml = `
            <div class="suggest-item suggest-all" data-query="${escapeHtml(query)}">
                <i class="fa-solid fa-magnifying-glass suggest-icon"></i>
                <span class="suggest-title">${escapeHtml(t.searchAll(query))}</span>
            </div>`;
        // 検索語が人の名前とよく合うとき（「新海」→「新海誠」）は、人物を先に出す
        const q = query.replace(/\s/g, "").toLowerCase();
        const personFirst = people.some(person => (person.name || "").replace(/\s/g, "").toLowerCase().startsWith(q));
        show(personFirst ? peopleHtml + movieHtml + allHtml : movieHtml + peopleHtml + allHtml);
    };

    // 候補・履歴のクリック（中身を何度も書き換えるので、外側の箱で1回だけ受け取る）
    // ※ 押した瞬間に検索欄からフォーカスが外れて箱が閉じないよう、mousedown の既定の動きを止める
    box.addEventListener("mousedown", e => e.preventDefault());
    box.addEventListener("click", e => {
        const deleteBtn = e.target.closest(".delete-history-btn");
        if (deleteBtn) {
            e.stopPropagation();
            removeSearchHistory(deleteBtn.dataset.delete);
            showStart();
            return;
        }
        const queryItem = e.target.closest("[data-query]");
        if (queryItem) goToSearch(queryItem.dataset.query);
    });

    const submit = () => {
        const query = input.value.trim();
        if (!query) {
            input.placeholder = t.empty;
            input.focus();
            return;
        }
        saveSearchHistory(query);
        goToSearch(query);
    };
    button.addEventListener("click", submit);
    input.addEventListener("keydown", e => {
        // 日本語を変換中の Enter（変換の確定）では検索しない
        if (e.key === "Enter" && !e.isComposing) submit();
        if (e.key === "Escape") hide();
    });

    // 入力が止まって 300ms たったら候補を探す（1文字ごとに問い合わせない）
    let timer;
    let latest = "";
    input.addEventListener("input", () => {
        const query = input.value.trim();
        clearTimeout(timer);
        latest = query;
        if (query.length === 0) return showStart();

        timer = setTimeout(async () => {
            try {
                const found = await searchSuggestions(query);
                // 古い問い合わせの答えが後から届いても、今の入力の候補を上書きしない
                if (query === latest) showResults(query, found);
            } catch (err) {
                console.error("Suggest Error:", err);
            }
        }, 300);
    });

    input.addEventListener("blur", hide);
    input.addEventListener("focus", () => {
        if (input.value.trim().length === 0) showStart();
        else if (box.innerHTML !== "") box.style.display = "block";
    });
}

/**
 * スマホの画面下のナビ（partials/header.php の #bottomNav）
 *   「探す」：ヘッダーの検索パネルを開いて、検索欄にすぐ入力できるようにする
 *   「メニュー」：ハンバーガーメニューを開く
 */
function initBottomNav() {
    document.getElementById("bottomNavSearch")?.addEventListener("click", e => {
        e.stopPropagation();
        const header = document.querySelector(".header");
        header?.classList.add("tools-open");
        document.getElementById("headerToolsToggle")?.setAttribute("aria-expanded", "true");
        document.getElementById("searchInput")?.focus();
    });
    document.getElementById("bottomNavMenu")?.addEventListener("click", () => {
        document.getElementById("menuButton")?.click();
    });
}

/**
 * アカウント関係のページの「戻る」「キャンセル」（data-back-link）の行き先
 *   アカウント以外のページを開くたびに「最後に見たページ」として覚えておき、そこへ戻す。
 *   ブラウザの「戻る」（history.back）だと、プロフィールを保存したあとに編集画面へ戻ってしまうため。
 */
// 「最後に見たページ」として覚えないページ（アカウント関係と、フッターから開くページ）。
// ここから「戻る」を押すと、この前に見ていた映画のページなどへ一度で戻る
const SIDE_PAGES = [
    "profile.php", "profile_edit.php", "account_delete.php", "logout_confirm.php", "login_register.php",
    "terms.php", "privacy.php", "legal.php", "contact.php",
];
const LAST_PAGE_KEY = "lastBrowsingPage";

function initBackLinks() {
    const page = location.pathname.split("/").pop() || "index.php";
    if (!SIDE_PAGES.includes(page)) {
        sessionStorage.setItem(LAST_PAGE_KEY, page + location.search);
        return;
    }
    const last = sessionStorage.getItem(LAST_PAGE_KEY);
    // 自分のサイトのページ名だけを使う（ほかのサイトの URL や javascript: は入れない）
    if (!last || !/^[a-z0-9_-]+\.php(\?.*)?$/i.test(last)) return;
    document.querySelectorAll("[data-back-link]").forEach(a => {
        // PHP がすでにホーム以外の行き先を入れているとき（ログイン画面の ?redirect=）は、そちらを使う
        if (a.getAttribute("href") === "index.php") a.href = last;
    });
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
initBottomNav();
initShareSite();
initBackLinks();
