// =============================================================
// ジャンルから探す（genres.php）
// =============================================================
// ジャンルを最大3つまで選んで「検索」→ genre-movies.php へ。

import { escapeHtml } from "../core/utils.js";
import { tmdb } from "../core/tmdb.js";
import { genreDisplayName } from "../data/genres.js";

const MAX_GENRES = 3;
/** 選んだジャンル [{ id, name }] */
const selected = [];

const list = document.getElementById("genreList");
const message = document.getElementById("kensaku1");

loadGenres();
list?.addEventListener("click", e => {
    const btn = e.target.closest(".genre-but");
    if (btn) toggleGenre(btn.dataset.id, btn.dataset.name);
});
document.getElementById("genreSearchBtn")?.addEventListener("click", searchByGenres);

async function loadGenres() {
    if (!list) return;
    try {
        const data = await tmdb("/genre/movie/list", { language: "ja-JP" });
        const genres = data.genres
            .map(g => ({ id: String(g.id), name: genreDisplayName(g.name) }))
            .sort((a, b) => a.name.localeCompare(b.name, "ja")); // あいうえお順

        list.innerHTML = genres.map(g => `
            <li><p><button type="button" class="genre-but" aria-pressed="false" data-id="${g.id}" data-name="${escapeHtml(g.name)}">${escapeHtml(g.name)}</button></p></li>`).join("");
    } catch (e) {
        console.error("Genre load error:", e);
    }
}

function toggleGenre(id, name) {
    const index = selected.findIndex(g => g.id === id);
    if (index !== -1) {
        selected.splice(index, 1);
    } else if (selected.length >= MAX_GENRES) {
        alert(`ジャンルは最大${MAX_GENRES}つまで選択できます`);
        return;
    } else {
        selected.push({ id, name });
    }

    document.querySelectorAll(".genre-but").forEach(btn => {
        const isSelected = selected.some(g => g.id === btn.dataset.id);
        btn.classList.toggle("active", isSelected);
        btn.setAttribute("aria-pressed", String(isSelected)); // 読み上げソフトにも選択状態を伝える
    });
    if (message) message.textContent = selected.length ? `${selected.map(g => g.name).join(" ・ ")} で検索します` : "";
}

/** genre-movies.php?genreId=..&genreName=..&genreId2=..&genreName2=.. */
function searchByGenres() {
    if (selected.length === 0) {
        alert("ジャンルが一つも選択されていません");
        return;
    }
    const params = new URLSearchParams();
    selected.forEach((g, index) => {
        const suffix = index === 0 ? "" : index + 1;
        params.set(`genreId${suffix}`, g.id);
        params.set(`genreName${suffix}`, g.name);
    });
    location.href = `genre-movies.php?${params}`;
}
