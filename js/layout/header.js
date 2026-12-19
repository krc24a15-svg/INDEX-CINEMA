// =============================================================
// 全ページ共通：ヘッダーの動き
// =============================================================
// HTML 本体は partials/header.php が出力する。ここでは動きだけを付ける。
// partials/footer.php（または partials/scripts.php）から全ページで読み込まれる。

import { escapeHtml, hiraToKata } from "../core/utils.js";
import { tmdb, imageUrl } from "../core/tmdb.js";
import { apiLang, getLang, pickLang, setLang, syncLangCookie } from "../core/lang.js";
import { readSearchHistory, removeSearchHistory, saveSearchHistory } from "../core/search-history.js";
import { isSearchablePerson } from "../data/crew-jobs.js";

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
        // 人物は俳優と監督だけ（data/crew-jobs.js）
        const results = (data.results || [])
            .filter(item => !item.adult && (item.media_type !== "person" || isSearchablePerson(item)));
        // ポスター・顔写真のあるものを先に、その中では注目度の高い順に
        // （TMDB の並びのままだと、「新海」で古いマイナーな作品が新海誠より上に来た）
        const rank = (a, b) => Boolean(b.poster_path || b.profile_path) - Boolean(a.poster_path || a.profile_path)
            || (b.popularity || 0) - (a.popularity || 0);
        return {
            movies: results.filter(item => item.media_type === "movie").sort(rank).slice(0, 4),
            people: results.filter(item => item.media_type === "person").sort(rank).slice(0, 3),
            // 言葉の候補の材料：作品と人物を、注目度の高い順に（写真の有無は問わない）
            pool: results.filter(item => item.media_type === "movie" || item.media_type === "person")
                .sort((a, b) => (b.popularity || 0) - (a.popularity || 0)),
        };
    };
    let found = await find(query);
    const kata = hiraToKata(query);
    if (found.movies.length + found.people.length === 0 && kata !== query) found = await find(kata);
    return found;
}

/**
 * 比べるための形にそろえる：全角/半角・大文字/小文字・ひらがな/カタカナ・空白や記号の違いを無視する
 * （「すぱいだー まん」でも「スパイダーマン」と同じ言葉として扱う）
 */
function normalizeWord(text) {
    return hiraToKata(String(text ?? "").normalize("NFKC").toLowerCase())
        .replace(/[\s・:：\-‐－―~〜!?！？。、,.'"「」『』（）()]/g, "");
}

const WORD_LIMIT = 6;
const WORD_HISTORY_LIMIT = 2;

/**
 * 入力中の言葉の候補（Google の検索欄のような、文字だけの候補）
 *   材料：自分の検索履歴 → 作品名・人名（TMDB） → みんなのキーワードランキング
 *   打った言葉を含むものだけ。注目度が高く、打った言葉で始まるものを先に。同じ言葉は1回だけ
 */
function buildWordSuggestions(query, pool, ranking) {
    const q = normalizeWord(query);
    if (!q) return [];
    const seen = new Set([q]);
    // prefix：打った言葉で始まるものだけにする（作品名で使う）
    const pick = (texts, extra, prefix = false) => {
        for (const text of texts) {
            const key = normalizeWord(text);
            if (!key || !(prefix ? key.startsWith(q) : key.includes(q))) continue;
            if (seen.has(key)) return null;
            seen.add(key);
            return { text, starts: key.startsWith(q), ...extra };
        }
        return null;
    };

    const history = readSearchHistory()
        .map(text => pick([text], { source: "history", type: "movie" }))
        .filter(Boolean)
        .slice(0, WORD_HISTORY_LIMIT);

    // 日本語の題名・名前が打った言葉を含まなければ、元の言語の題名・名前で比べる（「spider」→「Spider-Man」）
    // 並びは「注目度 × 打った言葉で始まるなら1.5倍」の点数順
    // （始まるものをいつも先にすると、「すず」で無名の「すずき○○」が広瀬すずより上に来た）
    const score = word => word.popularity * (word.starts ? 1.5 : 1);
    // 人の名前を打ち終えたとき（「宮崎駿」）は、作品名の候補を出さない
    // （その名前で始まるドキュメンタリー番組ばかりが並んでしまうため。本人は下の人物カードに出る）
    const typedPersonName = pool.some(item => item.media_type === "person" && normalizeWord(item.name) === q);
    const names = pool
        .filter(item => !(typedPersonName && item.media_type === "movie"))
        .map(item => (item.media_type === "person"
        ? pick([item.name, item.original_name], { source: "person", type: "person", popularity: item.popularity || 0 })
        // 作品名は「打った言葉で始まる」ものだけ（「宮崎駿」で『終わらない人 宮崎駿』などの番組が並ばないように）
        : pick([item.title, item.original_title], { source: "movie", type: "movie", popularity: item.popularity || 0 }, true)))
        .filter(Boolean)
        .sort((a, b) => score(b) - score(a));

    const popular = ranking
        .map(item => pick([item.keyword], { source: "ranking", type: "movie" }))
        .filter(Boolean);

    return [...history, ...names, ...popular].slice(0, WORD_LIMIT);
}

/** よく検索されているキーワード（1ページで1回だけ取りに行く） */
let rankingRequest = null;
function getSearchRanking() {
    rankingRequest ??= fetch("api/get_search_ranking.php")
        .then(res => (res.ok ? res.json() : { keywords: [] }))
        .then(data => data.keywords || [])
        .catch(() => []);
    return rankingRequest;
}

function initSearch() {
    const input = document.getElementById("searchInput");
    const button = document.getElementById("searchBtn");
    const box = document.getElementById("suggestBox");
    if (!input || !button || !box) return;
    const t = suggestTexts();
    let activeIndex = -1; // キーボードで選んでいる候補（-1 は検索欄）

    const show = html => {
        box.innerHTML = html;
        box.style.display = html ? "block" : "none";
        activeIndex = -1;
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

        const ranking = (await getSearchRanking()).slice(0, 5);
        // 待っている間に文字を入れ始めていたら、候補の表示を上書きしない
        if (input.value.trim() !== "" || document.activeElement !== input) return;
        const rankingHtml = ranking.length ? label(t.ranking) + ranking.map((item, i) => `
            <div class="suggest-item history-item" data-query="${escapeHtml(item.keyword)}">
                <span class="suggest-rank">${i + 1}</span>
                <span class="suggest-title">${escapeHtml(item.keyword)}</span>
            </div>`).join("") : "";
        show(historyHtml + rankingHtml);
    };

    const WORD_ICONS = {
        history: "fa-clock-rotate-left",
        movie: "fa-magnifying-glass",
        person: "fa-user",
        ranking: "fa-arrow-trend-up",
    };
    /** 打った部分を太字にする（大文字・小文字の違いは無視。見つからなければそのまま） */
    const highlight = (text, query) => {
        const at = text.toLowerCase().indexOf(query.toLowerCase());
        if (!query || at < 0) return escapeHtml(text);
        return escapeHtml(text.slice(0, at))
            + `<span class="suggest-match">${escapeHtml(text.slice(at, at + query.length))}</span>`
            + escapeHtml(text.slice(at + query.length));
    };

    const showResults = (query, { movies, people }, words) => {
        const wordHtml = words.map(word => `
            <div class="suggest-item word-suggest" data-query="${escapeHtml(word.text)}" data-type="${word.type}">
                <i class="fa-solid ${WORD_ICONS[word.source]} suggest-icon"></i>
                <span class="suggest-word">${highlight(word.text, query)}</span>
            </div>`).join("");
        if (movies.length + people.length === 0 && words.length === 0) {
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
        show(wordHtml + (personFirst ? peopleHtml + movieHtml : movieHtml + peopleHtml) + allHtml);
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
        if (queryItem) goToSearch(queryItem.dataset.query, queryItem.dataset.type || "movie");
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

    // ↑↓ キーで候補を選ぶ（選んでいる候補は is-active で光らせる）
    const choices = () => [...box.querySelectorAll("a.suggest-item, .suggest-item[data-query]")];
    const moveActive = step => {
        const items = choices();
        if (box.style.display === "none" || items.length === 0) return;
        items[activeIndex]?.classList.remove("is-active");
        // 端まで行ったら、検索欄（-1）を挟んで反対の端へ
        activeIndex = activeIndex + step;
        if (activeIndex >= items.length) activeIndex = -1;
        if (activeIndex < -1) activeIndex = items.length - 1;
        const item = items[activeIndex];
        if (!item) return;
        item.classList.add("is-active");
        item.scrollIntoView({ block: "nearest" });
    };

    input.addEventListener("keydown", e => {
        if (e.isComposing) return; // 日本語を変換中のキー操作（Enter での確定など）は候補の操作にしない
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault(); // カーソルが文字の先頭・末尾へ飛ばないように
            moveActive(e.key === "ArrowDown" ? 1 : -1);
        } else if (e.key === "Enter") {
            const item = choices()[activeIndex];
            if (item) item.click();
            else submit();
        } else if (e.key === "Escape") {
            hide();
        }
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
                const [found, ranking] = await Promise.all([searchSuggestions(query), getSearchRanking()]);
                // 古い問い合わせの答えが後から届いても、今の入力の候補を上書きしない
                if (query === latest) showResults(query, found, buildWordSuggestions(query, found.pool, ranking));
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
/**
 * フッターの「ページの上へ」（partials/footer.php の #toTop）
 * 「動きを減らす」設定の人には、すっと動かさずに一度で上へ
 */
function initToTop() {
    const button = document.getElementById("toTop");
    if (!button) return;
    button.addEventListener("click", () => {
        const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        // キーボードで押した人が、続けてページの先頭から操作できるように
        document.querySelector(".logo")?.focus({ preventScroll: true });
    });
}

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
initToTop();
