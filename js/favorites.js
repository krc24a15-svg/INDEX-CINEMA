const API_KEY = "REMOVED_API_KEY";
const BASE_URL = "https://api.themoviedb.org/3";

document.addEventListener("DOMContentLoaded", () => {
    updatePageText();
    loadFavorites();
});

async function loadFavorites() {
    const container = document.getElementById("movieList");
    const noFavMsg = document.getElementById("noFavMessage");
    const loginMsg = document.getElementById("loginRequiredMessage");
    const title = document.getElementById("pageTitle");

    // 初期化
    if (container) container.innerHTML = '';
    if (noFavMsg) noFavMsg.style.display = 'none';
    if (loginMsg) loginMsg.style.display = 'none';

    try {
        const res = await fetch('api/get_favorites.php');
        const data = await res.json();

        // ログインしていない場合
        if (!data.logged_in) {
            if (loginMsg) loginMsg.style.display = 'block';
            // if (title) title.style.display = 'none'; // タイトルは表示したままにする
            return;
        }

        const favorites = data.favorites.map(id => parseInt(id)); // IDの配列

        if (favorites.length === 0) {
            if (noFavMsg) noFavMsg.style.display = "block";
            return;
        }

        container.innerHTML = '<p style="color:#fff;">読み込み中...</p>';

        const storedLang = localStorage.getItem('appLang') || 'ja';
        const apiLang = storedLang === 'en' ? 'en-US' : 'ja-JP';

        const promises = favorites.map(id =>
            fetch(`${BASE_URL}/movie/${id}?api_key=${API_KEY}&language=${apiLang}`)
                .then(res => res.json())
                .catch(e => null)
        );

        const [validMovies, watchLater] = await Promise.all([
            Promise.all(promises).then(movies => movies.filter(m => m && m.id)),
            getUserWatchLater()
        ]);

        renderMovies(validMovies, favorites, watchLater);

    } catch (error) {
        console.error(error);
        if (container) container.innerHTML = '<p>読み込みエラーが発生しました。</p>';
    }
}

function renderMovies(movies, favorites = [], watchLater = []) {
    const container = document.getElementById("movieList");
    container.innerHTML = "";

    if (movies.length === 0) {
        document.getElementById("noFavMessage").style.display = "block";
        return;
    }

    movies.forEach(movie => {
        if (!movie.poster_path) return;
        const card = document.createElement("div");
        card.className = "movie-card is-favorite"; // Favorites page, so always favorite

        if (watchLater.includes(movie.id)) {
            card.classList.add('is-watch-later');
        }

        // Now Showing / Upcoming Badge
        const badgeHtml = getMovieBadgeHtml(movie);

        card.innerHTML = `
      ${badgeHtml}
      <div class="movie-poster-wrapper">
        <img src="https://image.tmdb.org/t/p/w300${movie.poster_path}">
      </div>
      <div class="movie-info">
        <h3>${movie.title}</h3>
        <p style="color:#00ff80; font-weight:700; font-size:0.9rem; margin:0;">公開日: ${movie.release_date}</p>
      </div>
    `;
        card.addEventListener("click", () => {
            location.href = `detail.php?id=${movie.id}`;
        });
        container.appendChild(card);
    });
}




function updatePageText() {
    const storedLang = localStorage.getItem('appLang') || 'ja';
    const texts = {
        ja: {
            pageTitle: "❤️ お気に入り映画",
            loginReq: "お気に入り機能を利用するにはログインが必要です。",
            noFav: "お気に入りに登録された映画はありません。"
        },
        en: {
            pageTitle: "❤️ Your Favorites",
            loginReq: "Login is required to use the favorite function.",
            noFav: "No favorite movies found."
        }
    };
    const t = texts[storedLang];

    const setText = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    };

    setText('text-pageTitle', t.pageTitle);
    setText('text-loginReq', t.loginReq);
    setText('text-noFav', t.noFav);

    // Login Message is inside a div, careful not to overwrite button.
    // The button has its own text.
    // Let's use specific spans in HTML first.
}
