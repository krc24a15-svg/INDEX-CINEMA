import { API_KEY, BASE_URL } from './config.js';


function getCookie(name) {
    const cookies = document.cookie.split("; ");
    for (let cookie of cookies) {
        const [key, val] = cookie.split("=");
        if (key === name) {
            return decodeURIComponent(val).split(",");
        }
    }
    return [];
}

function setCookie(name, value, days) {
    const date = new Date();
    date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
    const expires = date.toUTCString();
    document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/`;
}

let Id = 0;

export async function tamesi() {

    const params = new URLSearchParams(location.search);
    Id = params.get("id");
    if (Id && Id !== "undefined" && Id !== "null") {
        const currentHistory = getCookie("history");
        currentHistory.push(Id);
        setCookie("history", currentHistory.join(","), 3);
    }


    console.log(list);
    const history = getCookie("history").filter(Boolean);
    const movieId = parseInt(history[history.length - 1], 10);

    if (Number.isNaN(movieId)) {
        console.error("movieId が不正", history);
        return;
    }
    //${history[0]}
    // const url = await fetch(`${BASE_URL}/movie/${movieId}?api_key=${API_KEY}&language=ja-JP`);
    // const data = await url.json();
    // const object = data.genres;
    //if (!Array.isArray(object)) return;

    // const genre = object.map(g => g.id);
    // Id = data.id;

    //const object = lobject.map(g => g.id);
    //var result = str.split( '-' );
    //parseInt(hi[0]);
    //const c = document.getElementById("historyList");
    //c.innerHTML = "";
    //const li = document.createElement("li");
    //li.textContent = object;
    //fetch(`${BASE_URL}/movie/${hi[0]}?api_key=${API_KEY}&language=ja-JP`);
    //c.appendChild(li);

    for (let id of history) {

        const url = await fetch(`${BASE_URL}/movie/${id}?api_key=${API_KEY}&language=ja-JP`);
        const data = await url.json();

        count(data.genres);
    }

    //count(object);
    const sear = re();
    console.log(sear);
    name(sear);
}

async function name(sear) {
    //const genre = object.map(g => g.id);
    const genreId = categoryId[sear[0]];
    const genreId2 = categoryId[sear[1]];


    const res = await fetch(
        `${BASE_URL}/discover/movie?api_key=${API_KEY}&language=ja-JP&with_genres=${genreId},${genreId2}`
    );
    //&page=${page}

    const data = await res.json();
    const movie = data.results;
    //const GE = object.map(g => g.id);
    //const GEId = GE[0];
    const pagination = document.getElementById("recommend");
    pagination.innerHTML = "";


    // Fetch favorites and watchLater for checks
    let favorites = [];
    let watchLater = [];
    if (typeof window.getUserFavorites === 'function' && typeof window.getUserWatchLater === 'function') {
        [favorites, watchLater] = await Promise.all([window.getUserFavorites(), window.getUserWatchLater()]);
    }

    data.results.forEach(movie => {
        ///////////////////追加＆変更///////////////////////


        if (!movie.poster_path) return;

        //変更
        const retu = movie.genre_ids;
        retu.forEach((re) => {
            if (re == genreId) {
                const card = document.createElement("div");
                card.className = "movie-card";
                card.dataset.id = movie.id;

                // Favorite check
                if (favorites.includes(movie.id)) {
                    card.classList.add('is-favorite');
                }

                // Watch Later check
                if (watchLater.includes(movie.id)) {
                    card.classList.add('is-watch-later');
                }

                // Update: Use shared badge logic (explicit window reference)
                let badgeHtml = '';
                if (typeof window.getMovieBadgeHtml === 'function') {
                    badgeHtml = window.getMovieBadgeHtml(movie);
                }

                // Extra info (Score or Date)
                const releaseYear = movie.release_date ? movie.release_date.split('-')[0] : '';
                const scoreHtml = releaseYear
                    ? `<p style="color:#00ff80; font-weight:700; font-size:0.9rem; margin:0;">${releaseYear}</p>`
                    : '';

                card.innerHTML =
                    `${badgeHtml}
                    <div class="movie-poster-wrapper">
      <img src="https://image.tmdb.org/t/p/w300${movie.poster_path}">
    </div>
    <div class="movie-info">
      <h3>${movie.title}</h3>
      ${scoreHtml}
    </div>`;

                card.addEventListener("click", () => {
                    location.href = `detail.php?id=${movie.id}`;
                });

                pagination.appendChild(card);
            }
        }); // Closing forEach(re)
    }); // Closing forEach(movie)

    //Pagination(name, GEId);
}

function Pagination(name, genreId) {
    const pagination = document.getElementById("foryou");
    pagination.innerHTML = "";

    let page = 1;
    const start = Math.max(1, page - 2);
    const end = 10;
    for (let i = start; i <= end; i++) {
        const li = document.createElement("li");
        li.textContent = `
      <a href="?genreId=${genreId}&genreName=${name}&page=${i}"
         class="${i === page ? "active" : ""}">
        ${i}
      </a>
    `;
        pagination.appendChild(li);
    }

}

let list = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const categoryId = [28, 12, 16, 35, 878, 53, 10770, 99,
    188, 10751, 14, 27, 10749, 10402,
    37, 10752, 964, 80, 36
];

function count(object) {
    const ids = object.map(g => g.id);
    console.log("genre ids:", ids);

    ids.forEach(id => {
        const index = idsearch(id);
        console.log("id:", id, "→ index:", index);

        if (index !== "") {
            list[index]++;
        }
    });

    console.log("list:", list);
}

function idsearch(int) {

    let i = 0;
    // let ids = 0;
    while (1) {
        if (int === categoryId[i]) {
            // q
            return i;
        } else if (i > 20) {
            break;
        }
        i++;
    }
    return "";

}

function re() {
    let maxIndex = 0;
    let secondIndex = 0;

    for (let i = 0; i < list.length; i++) {

        if (list[i] > list[maxIndex]) {
            secondIndex = maxIndex;
            maxIndex = i;
        } else if (list[i] > list[secondIndex] && i !== maxIndex) {
            secondIndex = i;
        }
    }

    return [maxIndex, secondIndex];
}