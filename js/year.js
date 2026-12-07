const API_KEY = "REMOVED_API_KEY";
const BASE_URL = "https://api.themoviedb.org/3";

// JS State
// JS State
let currentYear = new Date().getFullYear();
let currentRegion = 'jp';
let currentPage = 1;

document.addEventListener("DOMContentLoaded", () => {
    initMenu();
    initSearch();
    initYearSelect();
    initRegionSwitch();
    updatePageText();

    // URLパラメータ処理
    const params = new URLSearchParams(window.location.search);
    const yearParam = params.get("year");

    if (yearParam) {
        currentYear = yearParam;
        document.getElementById("yearSelect").value = currentYear;
    }

    loadMovies();
});

function initYearSelect() {
    const select = document.getElementById("yearSelect");
    const thisYear = new Date().getFullYear();

    // 1950年まで選択可能にする
    for (let y = thisYear; y >= 1950; y--) {
        const option = document.createElement("option");
        option.value = y;
        option.textContent = `${y}年`;
        select.appendChild(option);
    }

    select.value = currentYear; // 初期値

    select.addEventListener("change", (e) => {
        currentYear = e.target.value;
        currentPage = 1;
        loadMovies();
    });
}

function initRegionSwitch() {
    const btns = document.querySelectorAll('.sub-tab-btn');

    // 初期状態セット
    btns.forEach(btn => {
        if (btn.dataset.region === currentRegion) {
            btn.classList.add('active');
        }

        btn.addEventListener('click', () => {
            btns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentRegion = btn.dataset.region;
            currentPage = 1;
            loadMovies();
        });
    });
}

async function loadMovies() {
    const container = document.getElementById("movieList");
    container.innerHTML = '<p style="color:#fff; padding:20px;">読み込み中...</p>';

    const thisYear = new Date().getFullYear();

    const storedLang = localStorage.getItem('appLang') || 'ja';
    const apiLang = storedLang === 'en' ? 'en-US' : 'ja-JP';

    let url = `${BASE_URL}/discover/movie
?api_key=${API_KEY}
&language=${apiLang}
&sort_by=popularity.desc
&page=${currentPage}
&include_adult=false`;

    // 🎯 年指定（future対応）
    if (currentYear >= thisYear) {
        // 未来年 → year指定より date range の方が拾える
        url += `&primary_release_date.gte=${currentYear}-01-01`;
        url += `&primary_release_date.lte=${currentYear}-12-31`;
    } else {
        // 過去年
        url += `&primary_release_year=${currentYear}`;
        url += `&vote_count.gte=5`;
        url += `&with_runtime.gte=45`;
    }

    // 🌏 地域分岐
    if (currentRegion === "jp") {
        url += "&region=JP";
        url += "&with_original_language=ja";
    } else {
        url += "&without_original_language=ja";
    }

    try {
        const res = await fetch(url);
        const data = await res.json();

        if (data.results) {
            // 🔞 adultフラグ除外
            data.results = data.results.filter(m => !m.adult);

            // 🚫 AV・成人向けワード除外
            const NG_WORDS = [
                "エロ", "官能", "濡れ", "人妻", "巨乳",
                "痴漢", "性", "陵辱", "SM", "MARIGOLD",
                "Document", "ドキュメント",
                "Produce", "Produced",
                "Anniversary", "記念",
                "Final",
                "Tour", "ツアー",
                "NJPW", "IWGP",
                "Perfume"
            ];

            data.results = data.results.filter(m =>
                !NG_WORDS.some(w =>
                    m.title?.includes(w) ||
                    m.overview?.includes(w)
                )
            );
        }

        const [favorites, watchLater] = await Promise.all([getUserFavorites(), getUserWatchLater()]);
        renderMovies(data.results, favorites, watchLater);
        renderPagination(data.total_pages);

    } catch (error) {
        console.error(error);
        container.innerHTML = '<p>読み込みに失敗しました。</p>';
    }
}


function renderMovies(movies, favorites = [], watchLater = []) {
    const container = document.getElementById("movieList");
    container.innerHTML = "";

    if (!movies || movies.length === 0) {
        container.innerHTML = '<p style="padding:20px;">該当する映画がありません。</p>';
        return;
    }

    // ⭐ 人気スコア計算 (そのまま)
    function calcScore(m) {
        let score = m.vote_average * Math.log10(m.vote_count + 1);

        if (m.vote_count >= 20000 && m.vote_average >= 7.5) score += 15;
        else if (m.vote_count >= 10000 && m.vote_average >= 7) score += 12;
        else if (m.vote_count >= 5000 && m.vote_average >= 8) score += 10;
        else if (m.vote_count >= 7500 && m.vote_average >= 7) score += 8;
        else if (m.vote_count >= 3000 && m.vote_average >= 8) score += 7;
        else if (m.vote_count >= 1000 && m.vote_average >= 7.5) score += 5;
        else if (m.vote_count >= 500 && m.vote_average >= 7) score += 3;
        else if (m.vote_average >= 8) score += 2;
        else if (m.vote_average < 5) score -= 3;
        else score += Math.log10(m.vote_count + 1);

        return score;
    }

    // 🔥 ここで並び替える（超重要）
    movies.sort((a, b) => calcScore(b) - calcScore(a));

    const startRank = (currentPage - 1) * 20 + 1;

    // 🎬 表示
    movies.forEach((movie, index) => {
        const card = document.createElement("div");
        card.className = "movie-card";

        const rank = startRank + index;
        const rankHtml = `<div class="rank-badge">${rank}</div>`;

        // Now Showing / Upcoming Badge
        const badgeHtml = getMovieBadgeHtml(movie);

        if (favorites.includes(movie.id)) {
            card.classList.add('is-favorite');
        }

        if (watchLater.includes(movie.id)) {
            card.classList.add('is-watch-later');
        }

        const posterSrc = movie.poster_path
            ? `https://image.tmdb.org/t/p/w300${movie.poster_path}`
            : 'https://via.placeholder.com/300x450?text=No+Image';

        const overlayTitleHTML = `<div class="movie-poster-title"></div>`;

        // Date formatting
        let dateStr = '不明';
        if (movie.release_date) {
            const d = new Date(movie.release_date);
            dateStr = `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
        }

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

// ページネーション更新
function renderPagination(totalPages) {
    const pagination = document.getElementById("pagination");
    pagination.innerHTML = "";

    // 最大ページ数制限 (API制限)
    totalPages = Math.min(totalPages, 500);

    if (totalPages <= 1) return;

    const maxDisplay = 5;
    const start = Math.max(1, currentPage - 2);
    const end = Math.min(totalPages, currentPage + 2);

    // 前へ
    if (currentPage > 1) {
        const prevBtn = document.createElement("a");
        prevBtn.href = "#";
        prevBtn.textContent = "←";
        prevBtn.onclick = (e) => {
            e.preventDefault();
            currentPage--;
            loadMovies();
            window.scrollTo(0, 0);
        };
        pagination.appendChild(prevBtn);
    }

    // ページ番号
    for (let i = start; i <= end; i++) {
        const pageBtn = document.createElement("a");
        pageBtn.href = "#";
        pageBtn.textContent = i;
        if (i === currentPage) {
            pageBtn.classList.add("active");
        }
        pageBtn.onclick = (e) => {
            e.preventDefault();
            currentPage = i;
            loadMovies();
            window.scrollTo(0, 0);
        };
        pagination.appendChild(pageBtn);
    }

    // 次へ
    if (currentPage < totalPages) {
        const nextBtn = document.createElement("a");
        nextBtn.href = "#";
        nextBtn.textContent = "→";
        nextBtn.onclick = (e) => {
            e.preventDefault();
            currentPage++;
            loadMovies();
            window.scrollTo(0, 0);
        };
        pagination.appendChild(nextBtn);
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
            pageTitle: "公開年別映画",
            labelYearSelect: "年を選択:",
            tabJP: "日本 (JP)",
            tabWorld: "海外 (World)"
        },
        en: {
            pageTitle: "Movies by Year",
            labelYearSelect: "Select Year:",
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
    setText('label-yearSelect', t.labelYearSelect);
    setText('tab-jp', t.tabJP);
    setText('tab-world', t.tabWorld);
}
