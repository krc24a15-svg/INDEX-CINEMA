// score.js
document.addEventListener("DOMContentLoaded", () => {
    fetchScoreMovies();
});

const SCORE_BASE_URL = "https://api.themoviedb.org/3";


async function fetchScoreMovies(page = 1) {
    const container = document.getElementById("score");
    if (!container) return;

    container.innerHTML = '<p style="color:#fff; text-align:center;">読み込み中...</p>';

    try {
        // 1️⃣ 自サイトスコア取得
        const scoreRes = await fetch(`api/get_score_movies.php?page=${page}&category=now_playing`);
        const scoreData = await scoreRes.json();
        const scoreMovies = scoreData.movies; // final_score順にソート済み

        if (!scoreMovies || scoreMovies.length === 0) {
            container.innerHTML = '<p style="color:#fff; text-align:center;">該当する作品がありません。</p>';
            return;
        }

        // 2️⃣ TMDB情報取得（1件ずつ）
        const tmdbPromises = scoreMovies.map(m =>
            fetch(`${BASE_URL}/movie/${m.id}?api_key=${window.API_KEY}&language=ja-JP`).then(r => r.json())
        );
        const tmdbMovies = await Promise.all(tmdbPromises);

        // 3️⃣ TMDB情報とスコア情報をマージ
        const mergedMovies = scoreMovies.map(m => {
            const tmdb = tmdbMovies.find(t => t.id === m.id) || {};
            return { ...tmdb, ...m };
        });

        // 4️⃣ 描画
        renderMovies(mergedMovies, container);

    } catch (e) {
        console.error(e);
        container.innerHTML = `<p style="color:#fff; text-align:center;">エラーが発生しました: ${e.message}</p>`;
    }
}

function renderMovies(movies, container) {
    container.innerHTML = '';
    const fragment = document.createDocumentFragment();

    for (const movie of movies) {
        if (!movie.poster_path) continue;

        const card = document.createElement("div");
        card.className = "movie-card";

        card.innerHTML = `
            <img src="https://image.tmdb.org/t/p/w300${movie.poster_path}" alt="${movie.title}" class="movie-poster">
            <h3>${movie.title}</h3>
            <p style="color:#fff; font-size:0.8em;">スコア: ${movie.final_score.toFixed(2)}</p>
        `;

        card.addEventListener('click', () => {
            location.href = `detail.php?id=${movie.id}`;
        });

        fragment.appendChild(card);
    }

    container.appendChild(fragment);
}
