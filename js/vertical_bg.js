const BG_API_KEY = "REMOVED_API_KEY";
const BG_BASE_URL = "https://api.themoviedb.org/3";

document.addEventListener("DOMContentLoaded", () => {
    initVerticalBg();
});

async function initVerticalBg() {
    const bgGrid = document.getElementById("vertical-bg-grid");
    if (!bgGrid) return;

    try {
        // 人気映画を取得 (Introと同じジャンル指定で世界観統一: アニメ, ファンタジー, アドベンチャー)
        // ページ数を増やしてたくさんの画像を取得する
        const fetchPromises = [
            fetch(`${BG_BASE_URL}/discover/movie?api_key=${BG_API_KEY}&language=ja-JP&sort_by=popularity.desc&include_adult=false&page=1&with_genres=16|14|12`),
            fetch(`${BG_BASE_URL}/discover/movie?api_key=${BG_API_KEY}&language=ja-JP&sort_by=popularity.desc&include_adult=false&page=2&with_genres=16|14|12`)
        ];

        const responses = await Promise.all(fetchPromises);
        let allMovies = [];

        for (const res of responses) {
            const data = await res.json();
            if (data.results) {
                allMovies = allMovies.concat(data.results);
            }
        }

        if (allMovies.length === 0) return;

        // シャッフル
        const shuffled = allMovies.sort(() => 0.5 - Math.random());

        // ポスターがあるものだけ
        const movies = shuffled.filter(m => m.poster_path);

        // 画面を埋めるのに必要な枚数を概算 (列数 x 行数)
        // ここでは多めに50枚くらい表示しておく
        const displayMovies = movies.slice(0, 50);

        displayMovies.forEach((movie, index) => {
            const img = document.createElement("img");
            img.src = `https://image.tmdb.org/t/p/w300${movie.poster_path}`; // 背景なので画質はw300で十分
            img.className = "vertical-bg-image";

            img.onload = () => {
                // ランダムなタイミングでふわっと表示
                setTimeout(() => {
                    img.classList.add("loaded");
                }, Math.random() * 1500);
            };

            bgGrid.appendChild(img);
        });

    } catch (e) {
        console.error("Vertical BG Error:", e);
    }
}
