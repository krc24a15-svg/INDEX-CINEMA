// =============================================================
// ジャンルから探す（genres.php）
// =============================================================
// ジャンルを最大3つまで選んで「検索」→ genre-movies.php?genreId=28&genreId2=878 へ。
// genres.php?genreId=28 のように開くと、そのジャンルを選んだ状態で始まる（一覧の「選び直す」から戻ったとき）。

import { setText } from "../core/utils.js";
import { pickLang } from "../core/lang.js";
import { fetchMovieGenres } from "../data/genres.js";
import { genreIdsFromUrl, genreMoviesUrl } from "./genre-url.js";

const MAX_GENRES = 3;

const t = pickLang({
    ja: {
        note: `最大${MAX_GENRES}つまで選べます`, search: "検索", choose: "ジャンルを選んでください",
        selected: names => `${names} で探します`,
        limit: `選べるのは${MAX_GENRES}つまでです。ほかを選ぶには、どれかを外してください。`,
        loadError: "ジャンルを読み込めませんでした。ページを再読み込みしてください。",
    },
    en: {
        note: `Choose up to ${MAX_GENRES} genres`, search: "Search", choose: "Choose genres",
        selected: names => `Search: ${names}`,
        limit: `You can choose up to ${MAX_GENRES}. Unselect one to choose another.`,
        loadError: "Could not load genres. Please reload the page.",
    },
});

/** 選んだジャンル [{ id, name }]（選んだ順） */
const selected = [];

const list = document.getElementById("genreList");
const status = document.getElementById("genreStatus");
const searchButton = document.getElementById("genreSearchBtn");

setText("genreNote", t.note);
searchButton.textContent = t.search;
list.addEventListener("click", e => {
    const btn = e.target.closest(".genre-but");
    if (btn) toggleGenre(Number(btn.dataset.id), btn.textContent);
});
searchButton.addEventListener("click", () => {
    location.href = genreMoviesUrl(selected.map(g => g.id));
});
loadGenres();

async function loadGenres() {
    try {
        const genres = await fetchMovieGenres();
        list.replaceChildren(...genres.map(g => {
            const li = document.createElement("li");
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "genre-but";
            btn.dataset.id = g.id;
            btn.textContent = g.name;
            li.appendChild(btn);
            return li;
        }));
        // URL で渡されたジャンルを、最初から選んだ状態にする
        for (const id of genreIdsFromUrl(new URLSearchParams(location.search)).slice(0, MAX_GENRES)) {
            const g = genres.find(genre => genre.id === id);
            if (g) selected.push(g);
        }
        update();
    } catch (e) {
        console.error("Genre load error:", e);
        status.textContent = t.loadError;
    }
}

function toggleGenre(id, name) {
    const index = selected.findIndex(g => g.id === id);
    if (index !== -1) {
        selected.splice(index, 1);
    } else if (selected.length >= MAX_GENRES) {
        status.textContent = t.limit; // 選べないことを、画面の中で伝える
        return;
    } else {
        selected.push({ id, name });
    }
    update();
}

/** ボタンの選択中の見た目・お知らせ・検索ボタンを、選んでいるジャンルに合わせる */
function update() {
    list.querySelectorAll(".genre-but").forEach(btn => {
        const isSelected = selected.some(g => g.id === Number(btn.dataset.id));
        btn.classList.toggle("active", isSelected);
        btn.setAttribute("aria-pressed", String(isSelected)); // 読み上げソフトにも選択状態を伝える
    });
    status.textContent = selected.length ? t.selected(selected.map(g => g.name).join(" ・ ")) : t.choose;
    searchButton.disabled = selected.length === 0;
}
