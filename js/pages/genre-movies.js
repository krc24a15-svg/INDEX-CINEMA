// =============================================================
// ジャンル別の映画（genre-movies.php?genreId=28&genreName=アクション）
// =============================================================
// 最大3つのジャンルを「すべて含む」映画を表示する。

import { yearOf } from "../core/utils.js";
import { tmdb } from "../core/tmdb.js";
import { getUserLists } from "../core/user-lists.js";
import { createMovieCard, metaLine, showCards, showMessage, withPoster } from "../components/movie-card.js";
import { renderPagination } from "../components/pagination.js";

const params = new URLSearchParams(location.search);
const page = Number(params.get("page")) || 1;

/** URL の genreId / genreId2 / genreId3 を集める */
const genres = [1, 2, 3]
    .map(i => ({ id: params.get(i === 1 ? "genreId" : `genreId${i}`), name: params.get(i === 1 ? "genreName" : `genreName${i}`) }))
    .filter(g => g.id && /^\d+$/.test(g.id));

if (genres.length === 0) {
    location.href = "genres.php";
} else {
    const title = document.getElementById("genreTitle");
    if (title) title.textContent = genres.map(g => `#${g.name || "不明"}`).join(" ");
    loadGenreMovies();
}

async function loadGenreMovies() {
    const container = document.getElementById("movieList");
    try {
        const data = await tmdb("/discover/movie", {
            language: "ja-JP", with_genres: genres.map(g => g.id).join(","), page,
        });
        const movies = withPoster(data.results);
        if (movies.length === 0) {
            showMessage(container, "該当する映画は見つかりませんでした。", "");
            return;
        }

        const lists = await getUserLists();
        showCards(container, movies.map(movie => createMovieCard(movie, { lists, meta: metaLine(yearOf(movie.release_date)) })));

        renderPagination(document.getElementById("pagination"), {
            current: page,
            total: data.total_pages,
            hrefFor: p => {
                const next = new URLSearchParams(location.search);
                next.set("page", p);
                return `?${next}`;
            },
        });
    } catch (e) {
        console.error("Load Error:", e);
    }
}
