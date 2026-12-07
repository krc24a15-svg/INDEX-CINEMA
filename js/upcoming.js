const API_KEY = "REMOVED_API_KEY";
const BASE_URL = "https://api.themoviedb.org/3";

document.addEventListener("DOMContentLoaded", () => {
    initMenu();
    initSearch();

    const params = new URLSearchParams(window.location.search);
    const pageParam = Number(params.get("page")) || 1;
    const regionParam = params.get("region") || "jp";

    initRegionSwitch();
    updatePageText();
    loadUpcoming(pageParam, regionParam);
});

function initRegionSwitch() {
    const btns = document.querySelectorAll('.sub-tab-btn');
    const params = new URLSearchParams(window.location.search);
    const regionParam = params.get("region") || "jp";

    // 初期状態セット
    btns.forEach(btn => {
        if (btn.dataset.region === regionParam) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }

        btn.addEventListener('click', () => {
            // ページリロードで遷移
            location.href = `?region=${btn.dataset.region}&page=1`;
        });
    });
}

async function loadUpcoming(displayPage, region) {
    const container = document.getElementById("movieList");
    container.innerHTML = '<p style="color:#fff; padding:20px;">読み込み中...</p>';

    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + 1);
    futureDate.setHours(0, 0, 0, 0);

    const formatDate = (date) => {
        const y = date.getFullYear();
        const m = ("0" + (date.getMonth() + 1)).slice(-2);
        const d = ("0" + date.getDate()).slice(-2);
        return `${y}-${m}-${d}`;
    };

    const dateGte = formatDate(futureDate);

    // リバイバル除外用：2年前の日付（これより後に制作された映画のみ）
    const twoYearsAgo = new Date();
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
    const datePrimaryGte = formatDate(twoYearsAgo);

    const perPage = 20;
    const targetCount = displayPage * perPage;

    let collectedMovies = [];
    let apiPage = 1;
    let maxApiPage = 20;

    let totalApiPages = 1;

    try {
        while (apiPage <= maxApiPage) {
            // 人気順
            // primary_release_date.gte を追加して、製作自体が古い映画（リバイバル）を除外
            const storedLang = localStorage.getItem('appLang') || 'ja';
            const apiLang = storedLang === 'en' ? 'en-US' : 'ja-JP';

            let url = `${BASE_URL}/discover/movie?api_key=${API_KEY}&language=${apiLang}&region=JP&sort_by=popularity.desc&include_adult=false&page=${apiPage}`;
            url += `&release_date.gte=${dateGte}&with_release_type=3|2`;
            url += `&primary_release_date.gte=${datePrimaryGte}`;

            if (region === "jp") {
                url += `&with_original_language=ja`;
            }

            const res = await fetch(url);
            const data = await res.json();
            totalApiPages = data.total_pages;

            let results = data.results || [];
            results = results.filter(m => !m.adult);

            // 言語フィルタ
            if (region === "jp") {
                results = results.filter(movie => movie.original_language === "ja");
            } else {
                results = results.filter(movie => movie.original_language !== "ja");
            }

            // JS側でも念のためフィルタリング（明日以降の公開か）
            results = results.filter(movie => {
                if (!movie.release_date) return false;
                const rDate = new Date(movie.release_date);
                if (rDate < futureDate) return false;
                return true;
            });

            collectedMovies = [...collectedMovies, ...results];

            if (collectedMovies.length >= targetCount + 1) {
                break;
            }

            if (apiPage >= data.total_pages) break;
            apiPage++;
        }

        const startIndex = (displayPage - 1) * perPage;
        const moviesToShow = collectedMovies.slice(startIndex, startIndex + perPage);

        if (moviesToShow.length === 0) {
            container.innerHTML = '<p style="padding:20px;">公開予定の映画は見つかりませんでした。</p>';
            renderPagination(0, displayPage, region);
            return;
        }

        const [favorites, watchLater] = await Promise.all([getUserFavorites(), getUserWatchLater()]);
        const startRank = (displayPage - 1) * perPage + 1;
        renderMovies(moviesToShow, favorites, watchLater, startRank);
        renderPagination(totalApiPages, displayPage, region);

    } catch (error) {
        console.error(error);
        container.innerHTML = '<p>読み込みに失敗しました。</p>';
    }
}

function renderMovies(movies, favorites = [], watchLater = [], startRank = 1) {
    const container = document.getElementById("movieList");
    container.innerHTML = "";

    movies.forEach((movie, index) => {
        const card = document.createElement("div");
        card.className = "movie-card";

        const rank = startRank + index; // use passed startRank for pagination
        const rankHtml = `<div class="rank-badge">${rank}</div>`;

        const date = new Date(movie.release_date);
        const dateStr = `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;

        // 公開中バッジ判定
        let badgeHtml = '';
        if (movie.release_date) {
            const today = new Date();
            const releaseDate = new Date(movie.release_date);
            const diffTime = today - releaseDate;
            const diffDays = diffTime / (1000 * 60 * 60 * 24);

            if (diffDays >= 0 && diffDays <= 45) {
                const storedLang = localStorage.getItem('appLang') || 'ja';
                const nowShowingText = storedLang === 'en' ? 'Now Showing' : '公開中';
                badgeHtml = `<div class="now-showing-badge">${nowShowingText}</div>`;
            } else if (diffDays < 0) {
                // Future Release
                const storedLang = localStorage.getItem('appLang') || 'ja';
                const upcomingText = storedLang === 'en' ? 'Coming Soon' : '公開予定';
                badgeHtml = `<div class="upcoming-badge">${upcomingText}</div>`;
            }
        }

        if (favorites.includes(movie.id)) {
            card.classList.add('is-favorite');
        }

        if (watchLater.includes(movie.id)) {
            card.classList.add('is-watch-later');
        }

        const posterSrc = movie.poster_path
            ? `https://image.tmdb.org/t/p/w300${movie.poster_path}`
            : 'https://via.placeholder.com/300x450?text=No+Image';

        // タイトルオーバーレイ
        const overlayTitleHTML = `<div class="movie-poster-title"></div>`;

        // Cyberpunk Styling Structure (New Design)${movie.title}
        card.innerHTML = `
            ${rankHtml}
            ${badgeHtml}
            <div class="movie-poster-wrapper">
                <img src="${posterSrc}" alt="${movie.title}">
                ${overlayTitleHTML}
            </div>
            <div class="movie-info">
                 <h3>${movie.title}</h3>
                <p style="color:#00ff80; font-weight:700; font-size:0.9rem; margin:0;">📅 ${dateStr}</p>
            </div>
        `;

        card.addEventListener("click", () => {
            location.href = `detail.php?id=${movie.id}`;
        });
        container.appendChild(card);
    });
}

function renderPagination(totalPages, page, region) {
    const pagination = document.getElementById("pagination");
    pagination.innerHTML = "";

    const maxPages = Math.min(totalPages, 500);
    const start = Math.max(1, page - 2);
    const end = Math.min(maxPages, page + 2);

    if (page > 1) {
        pagination.innerHTML += `<a href="?region=${region}&page=${page - 1}">←</a>`;
    }

    if (start > 1) {
        pagination.innerHTML += `<a href="?region=${region}&page=1">1</a>`;
        if (start > 2) pagination.innerHTML += `<span>...</span>`;
    }

    for (let i = start; i <= end; i++) {
        pagination.innerHTML += `<a href="?region=${region}&page=${i}" class="${i === page ? "active" : ""}">${i}</a>`;
    }

    if (end < maxPages) {
        if (end < maxPages - 1) pagination.innerHTML += `<span>...</span>`;
    }

    if (page < maxPages) {
        pagination.innerHTML += `<a href="?region=${region}&page=${page + 1}">→</a>`;
    }
}

function initMenu() {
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
}

function initSearch() {
    const searchBtn = document.getElementById("searchBtn");
    const searchInput = document.getElementById("searchInput");
    if (searchBtn && searchInput) {
        searchBtn.addEventListener("click", () => {
            const query = searchInput.value;
            if (!query) return alert("検索ワードを入力してね");
            location.href = `search.php?q=${encodeURIComponent(query)}`;
        });
    }
}

function updatePageText() {
    const storedLang = localStorage.getItem('appLang') || 'ja';
    const texts = {
        ja: {
            pageTitle: "公開予定の映画",
            tabJP: "日本 (JP)",
            tabWorld: "海外 (World)"
        },
        en: {
            pageTitle: "Upcoming Movies",
            tabJP: "Japan (JP)",
            tabWorld: "International"
        }
    };
    const t = texts[storedLang];

    const setText = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    };

    setText('text-pageTitle', t.pageTitle);
    setText('tab-jp', t.tabJP);
    setText('tab-world', t.tabWorld);
}
