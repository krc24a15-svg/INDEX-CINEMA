const API_KEY = "REMOVED_API_KEY";
const BASE_URL = "https://api.themoviedb.org/3";

const texts = {
    ja: {
        pageTitle: "⭐ 後で見る映画",
        loginReq: "後で見る機能を利用するにはログインが必要です。",
        noMovies: "後で見るに登録された映画はありません。",
        loading: "読み込み中...",
        releaseDate: "公開日",
        readError: "読み込みエラーが発生しました。"
    },
    en: {
        pageTitle: "⭐ Watch Later",
        loginReq: "Login is required to use Watch Later.",
        noMovies: "No movies added to Watch Later.",
        loading: "Loading...",
        releaseDate: "Release Date",
        readError: "Failed to load movies."
    }
};

document.addEventListener("DOMContentLoaded", () => {
    updatePageText();
    loadFavorites();
});

function updatePageText() {
    const lang = localStorage.getItem('appLang') || 'ja';
    const t = texts[lang];

    const elTitle = document.getElementById('text-pageTitle');
    const elLogin = document.getElementById('text-loginReq');
    const elNoFav = document.getElementById('text-noFav');

    if (elTitle) elTitle.textContent = t.pageTitle;
    if (elLogin) elLogin.textContent = t.loginReq;
    if (elNoFav) elNoFav.textContent = t.noMovies;
}

async function loadFavorites() {
    const container = document.getElementById("movieList");
    const noFavMsg = document.getElementById("noFavMessage");
    const loginMsg = document.getElementById("loginRequiredMessage");

    const lang = localStorage.getItem('appLang') || 'ja';
    const t = texts[lang];
    const apiLang = lang === 'en' ? 'en-US' : 'ja-JP';

    // 初期化
    if (container) container.innerHTML = '';
    if (noFavMsg) noFavMsg.style.display = 'none';
    if (loginMsg) loginMsg.style.display = 'none';

    try {
        const res = await fetch('api/get_watch_later.php');
        const data = await res.json();

        // ログインしていない場合
        if (!data.logged_in) {
            if (loginMsg) loginMsg.style.display = 'block';
            return;
        }

        const watch_later = data.watch_later; // IDの配列

        if (watch_later.length === 0) {
            if (noFavMsg) noFavMsg.style.display = "block";
            return;
        }

        container.innerHTML = `<p style="color:#fff;">${t.loading}</p>`;

        const promises = watch_later.map(id =>
            fetch(`${BASE_URL}/movie/${id}?api_key=${API_KEY}&language=${apiLang}`)
                .then(res => res.json())
                .catch(e => null)
        );

        const movies = await Promise.all(promises);
        const validMovies = movies.filter(m => m && m.id);
        const favorites = await getUserFavorites(); // common.js function

        renderMovies(validMovies, t, favorites);

    } catch (error) {
        console.error(error);
        if (container) container.innerHTML = `<p>${t.readError}</p>`;
    }
}

function renderMovies(movies, t, favorites = []) {
    const container = document.getElementById("movieList");
    container.innerHTML = "";

    // tが渡されてない場合のフォールバック
    if (!t) {
        const lang = localStorage.getItem('appLang') || 'ja';
        t = texts[lang];
    }

    if (movies.length === 0) {
        document.getElementById("noFavMessage").style.display = "block";
        return;
    }

    movies.forEach(movie => {
        if (!movie.poster_path) return;
        const card = document.createElement("div");
        card.className = "movie-card";

        if (favorites.includes(movie.id)) {
            card.classList.add('is-favorite');
        }

        // Always watch later on this page
        card.classList.add('is-watch-later');

        // Now Showing / Upcoming Badge
        const badgeHtml = getMovieBadgeHtml(movie);

        card.innerHTML = `
      ${badgeHtml}
      <div class="movie-poster-wrapper">
        <img src="https://image.tmdb.org/t/p/w300${movie.poster_path}">
      </div>
      <div class="movie-info">
        <h3>${movie.title}</h3>
        <p style="color:#00ff80; font-weight:700; font-size:0.9rem; margin:0;">${t.releaseDate}: ${movie.release_date}</p>
      </div>
    `;
        card.addEventListener("click", () => {
            location.href = `detail.php?id=${movie.id}`;
        });
        container.appendChild(card);
    });
}


