const API_KEY = "REMOVED_API_KEY";
const BASE_URL = "https://api.themoviedb.org/3";

const params = new URLSearchParams(window.location.search);
const page = Number(params.get("page")) || 1;

// ジャンルIDと名前を収集 (最大3つ)
const selectedGenres = [];
for (let i = 1; i <= 3; i++) {
  const idKey = i === 1 ? 'genreId' : `genreId${i}`;
  const nameKey = i === 1 ? 'genreName' : `genreName${i}`;
  const id = params.get(idKey);
  const name = params.get(nameKey);

  if (id) {
    selectedGenres.push({ id, name });
  }
}

// ジャンル指定がない場合は一覧へ戻す
if (selectedGenres.length === 0) {
  window.location.href = "genres.php";
}

// タイトル設定
const titleElement = document.getElementById("genreTitle");
if (titleElement) {
  titleElement.textContent = selectedGenres.map(g => `#${g.name || '不明'}`).join(' ');
  // タイトルが #undefined になる場合のガード
  if (titleElement.textContent.includes("undefined")) {
    window.location.href = "genres.php";
  }
}

async function loadGenreMovies() {
  // 選択されたジャンルIDをカンマ区切りで結合 (AND検索)
  const genreIdsParam = selectedGenres.map(g => g.id).join(',');

  try {
    const res = await fetch(
      `${BASE_URL}/discover/movie?api_key=${API_KEY}&language=ja-JP&with_genres=${genreIdsParam}&page=${page}`
    );
    const data = await res.json();
    const [favorites, watchLater] = await Promise.all([getUserFavorites(), getUserWatchLater()]);
    const container = document.getElementById("movieList");
    container.innerHTML = "";

    if (data.results && data.results.length > 0) {
      data.results.forEach(movie => {
        if (!movie.poster_path) return;

        const card = document.createElement("div");
        card.className = "movie-card";
        if (favorites.includes(movie.id)) {
          card.classList.add('is-favorite');
        }

        if (watchLater.includes(movie.id)) {
          card.classList.add('is-watch-later');
        }

        // Now Showing / Upcoming Badge
        const badgeHtml = getMovieBadgeHtml(movie);
        const releaseYear = movie.release_date ? movie.release_date.split("-")[0] : "不明";

        card.innerHTML = `
          ${badgeHtml}
          <div class="movie-poster-wrapper">
            <img src="https://image.tmdb.org/t/p/w300${movie.poster_path}" alt="${movie.title}">
          </div>
          <div class="movie-info">
            <h3>${movie.title}</h3>
            <p style="color:#00ff80; font-weight:700; font-size:0.9rem; margin:0;">${releaseYear}</p>
          </div>
        `;

        card.addEventListener("click", () => {
          location.href = `detail.php?id=${movie.id}`;
        });

        container.appendChild(card);
      });
      renderPagination(data.total_pages);
    } else {
      container.innerHTML = "<p>該当する映画は見つかりませんでした。</p>";
    }
  } catch (e) {
    console.error("Load Error:", e);
  }
}

function renderPagination(totalPages) {
  const pagination = document.getElementById("pagination");
  pagination.innerHTML = "";

  // 最大500ページ制限（TMDB仕様）
  const maxPages = Math.min(totalPages, 500);
  const start = Math.max(1, page - 2);
  const end = Math.min(maxPages, page + 2);

  // 現在のクエリパラメータを保持したままページ遷移させるためのベースURL生成
  const createPageUrl = (targetPage) => {
    const newParams = new URLSearchParams(window.location.search);
    newParams.set('page', targetPage);
    return `?${newParams.toString()}`;
  };

  // 前へ
  if (page > 1) {
    pagination.innerHTML += `
      <a href="${createPageUrl(page - 1)}">←</a>
    `;
  }

  // 数字
  for (let i = start; i <= end; i++) {
    pagination.innerHTML += `
      <a href="${createPageUrl(i)}" class="${i === page ? "active" : ""}">
        ${i}
      </a>
    `;
  }

  // 次へ
  if (page < maxPages) {
    pagination.innerHTML += `
      <a href="${createPageUrl(page + 1)}">→</a>
    `;
  }
}

loadGenreMovies();

// ==============================
// ハンバーガーメニュー
// ==============================
const menuButton = document.getElementById("menuButton");
const hamburgerMenu = document.getElementById("hamburgerMenu");
const menuOverlay = document.getElementById("menuOverlay");

if (menuButton && hamburgerMenu && menuOverlay) {
  menuButton.addEventListener("click", () => {
    hamburgerMenu.classList.add("active");
    menuOverlay.classList.add("active");
  });

  menuOverlay.addEventListener("click", () => {
    hamburgerMenu.classList.remove("active");
    menuOverlay.classList.remove("active");
  });
}

// ==============================
// 検索機能
// ==============================
const searchBtn = document.getElementById("searchBtn");
const searchInput = document.getElementById("searchInput");

if (searchBtn && searchInput) {
  searchBtn.addEventListener("click", () => {
    const query = searchInput.value;
    if (!query) return alert("検索ワードを入力してね");
    location.href = `search.php?q=${encodeURIComponent(query)}`;
  });
}

