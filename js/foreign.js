const API_KEY = "REMOVED_API_KEY";
const BASE_URL = "https://api.themoviedb.org/3";

// 状態
let currentIso = 'US'; // 初期: アメリカ
let currentName = 'アメリカ';
let currentPage = 1;

// その他の国リスト (主要どころ)
// その他の国リスト (主要どころ)
const otherCountries = [
    { code: "IN", name: "インド", nameEn: "India" },
    { code: "ES", name: "スペイン", nameEn: "Spain" },
    { code: "CN", name: "中国", nameEn: "China" },
    { code: "HK", name: "香港", nameEn: "Hong Kong" },
    { code: "TW", name: "台湾", nameEn: "Taiwan" },
    { code: "TH", name: "タイ", nameEn: "Thailand" },
    { code: "CA", name: "カナダ", nameEn: "Canada" },
    { code: "AU", name: "オーストラリア", nameEn: "Australia" },
    { code: "MX", name: "メキシコ", nameEn: "Mexico" },
    { code: "BR", name: "ブラジル", nameEn: "Brazil" },
    { code: "SE", name: "スウェーデン", nameEn: "Sweden" },
    { code: "DK", name: "デンマーク", nameEn: "Denmark" },
    { code: "NO", name: "ノルウェー", nameEn: "Norway" },
    { code: "RU", name: "ロシア", nameEn: "Russia" },
    { code: "TR", name: "トルコ", nameEn: "Turkey" },
    { code: "ID", name: "インドネシア", nameEn: "Indonesia" },
    { code: "PH", name: "フィリピン", nameEn: "Philippines" },
    { code: "VN", name: "ベトナム", nameEn: "Vietnam" }
];
// 五十音順にソート (nameで)
otherCountries.sort((a, b) => a.name.localeCompare(b.name, 'ja'));


document.addEventListener("DOMContentLoaded", () => {
    initTabs();
    initModal();
    updatePageText();
    fetchMovies();
});

function initTabs() {
    const tabs = document.querySelectorAll('.country-btn:not(#otherCountryBtn)');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // アクティブ切り替え
            document.querySelectorAll('.country-btn').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            currentIso = tab.dataset.iso;
            currentName = tab.dataset.name;
            currentPage = 1;
            updateTitle();
            fetchMovies();
        });
    });
}

function updateTitle() {
    const el = document.getElementById('currentCountryName');
    if (el) el.innerText = currentName;
}

function initModal() {
    const btn = document.getElementById('otherCountryBtn');
    const modal = document.getElementById('countryModal');
    const closeBtn = document.getElementById('closeModalBtn');
    const overlay = document.getElementById('modalOverlay');
    const list = document.getElementById('otherCountriesList');

    // リスト生成
    list.innerHTML = "";
    const storedLang = localStorage.getItem('appLang') || 'ja';

    otherCountries.forEach(c => {
        const item = document.createElement('div');
        item.className = 'other-country-item';
        item.innerText = storedLang === 'en' ? c.nameEn : c.name;
        item.onclick = () => {
            currentIso = c.code;
            currentName = c.name;
            currentPage = 1;

            // モーダル閉じる
            modal.classList.remove('active');
            overlay.style.display = 'none';

            // ボタンアクティブ表示調整
            document.querySelectorAll('.country-btn').forEach(t => t.classList.remove('active'));
            btn.classList.add('active');

            updateTitle();
            fetchMovies();
        };
        list.appendChild(item);
    });

    if (btn) {
        btn.addEventListener('click', () => {
            modal.classList.add('active');
            overlay.style.display = 'block';
        });
    }

    const close = () => {
        modal.classList.remove('active');
        overlay.style.display = 'none';
    };

    if (closeBtn) closeBtn.addEventListener('click', close);
    if (overlay) overlay.addEventListener('click', close);
}


async function fetchMovies() {
    const container = document.getElementById("movieList");
    const loading = document.getElementById("loading");

    container.innerHTML = "";
    loading.style.display = "block";

    try {
        // discover/movie を使用
        // with_origin_country を使うと製作国でフィルタ可能
        // sort_by=popularity.desc 人気順
        const storedLang = localStorage.getItem('appLang') || 'ja';
        const apiLang = storedLang === 'en' ? 'en-US' : 'ja-JP';

        let url = `${BASE_URL}/discover/movie?api_key=${API_KEY}&language=${apiLang}&page=${currentPage}&sort_by=popularity.desc&include_adult=false`;
        url += `&with_origin_country=${currentIso}`;

        const res = await fetch(url);
        const data = await res.json();
        if (data.results) {
            data.results = data.results.filter(m => !m.adult);
        }

        loading.style.display = "none";

        if (data.results && data.results.length > 0) {
            const [favorites, watchLater] = await Promise.all([getUserFavorites(), getUserWatchLater()]);
            renderMovies(data.results, favorites, watchLater);
            renderPagination(data.total_pages);
        } else {
            container.innerHTML = '<p style="color:#fff; text-align:center; width:100%;">該当する作品が見つかりませんでした。</p>';
        }

    } catch (err) {
        console.error(err);
        loading.style.display = "none";
    }
}

function renderMovies(movies, favorites = [], watchLater = []) {
    const container = document.getElementById("movieList");
    container.innerHTML = ""; // Clear existing content
    const frag = document.createDocumentFragment();

    const storedLang = localStorage.getItem('appLang') || 'ja';
    const langCode = storedLang === 'en' ? 'en' : 'ja';
    // Use try-catch for Intl.DisplayNames as it might fail in some envs
    let languageNames;
    try {
        languageNames = new Intl.DisplayNames([langCode], { type: 'language' });
    } catch (e) {
        languageNames = null;
    }

    const startRank = (currentPage - 1) * 20 + 1;

    movies.forEach((movie, index) => {
        // if (!movie.poster_path) return;
        const card = document.createElement("div");
        card.className = "movie-card";

        const rank = startRank + index;
        const rankHtml = `<div class="rank-badge">${rank}</div>`;

        let favHtml = '';
        if (favorites.includes(movie.id)) {
            card.classList.add('is-favorite');
            // favHtml = '<div class="fav-badge">♥</div>'; // Badge removed by CSS request, usage of border instead
        }

        if (watchLater.includes(movie.id)) {
            card.classList.add('is-watch-later');
        }

        // Now Showing / Upcoming Badge
        const badgeHtml = getMovieBadgeHtml(movie);

        // Language Name
        let langName = movie.original_language;
        if (languageNames) {
            try {
                langName = languageNames.of(movie.original_language);
            } catch (e) { }
        }

        const posterSrc = movie.poster_path
            ? `https://image.tmdb.org/t/p/w300${movie.poster_path}`
            : 'https://via.placeholder.com/300x450?text=No+Image';

        // タイトルオーバーレイ
        const overlayTitleHTML = `<div class="movie-poster-title"></div>`;

        // Cyberpunk Styling Structure (New Design)${movie.title}
        card.innerHTML = `
            ${rankHtml}
            ${favHtml}
            ${badgeHtml}
            <div class="movie-poster-wrapper">
                <img src="${posterSrc}" alt="${movie.title}">
                ${overlayTitleHTML}
            </div>
            <div class="movie-info">
                <h3>${movie.title}</h3>
                <p style="font-size:0.8rem; color:#aaa; margin-bottom:5px;">${langName}</p>
                <p class="movie-score">★ ${movie.vote_average.toFixed(1)}</p>
            </div>
        `;

        card.addEventListener("click", () => {
            location.href = `detail.php?id=${movie.id}`;
        });
        frag.appendChild(card);
    });
    container.appendChild(frag);
}

function renderPagination(totalPages) {
    const pagination = document.getElementById("pagination");
    pagination.innerHTML = "";

    if (totalPages <= 1) return;

    const maxPages = Math.min(totalPages, 500);
    const start = Math.max(1, currentPage - 2);
    const end = Math.min(maxPages, currentPage + 2);

    if (currentPage > 1) {
        const prevBtn = document.createElement('a');
        prevBtn.innerText = '←';
        prevBtn.href = '#';
        prevBtn.onclick = (e) => { e.preventDefault(); currentPage--; fetchMovies(); window.scrollTo(0, 0); };
        pagination.appendChild(prevBtn);
    }

    for (let i = start; i <= end; i++) {
        const pageBtn = document.createElement('a');
        pageBtn.innerText = i;
        if (i === currentPage) pageBtn.classList.add('active');

        pageBtn.href = '#';
        pageBtn.onclick = (e) => { e.preventDefault(); currentPage = i; fetchMovies(); window.scrollTo(0, 0); };
        pagination.appendChild(pageBtn);
    }

    if (currentPage < maxPages) {
        const nextBtn = document.createElement('a');
        nextBtn.innerText = '→';
        nextBtn.href = '#';
        nextBtn.onclick = (e) => { e.preventDefault(); currentPage++; fetchMovies(); window.scrollTo(0, 0); };
        pagination.appendChild(nextBtn);
    }
}

function updatePageText() {
    const storedLang = localStorage.getItem('appLang') || 'ja';
    const texts = {
        ja: {
            pageTitle: "世界の映画を探す",
            countryUS: "アメリカ",
            countryUK: "イギリス",
            countryFR: "フランス",
            countryDE: "ドイツ",
            countryIT: "イタリア",
            countryKR: "韓国",
            countryOther: "その他",
            labelCurrent: "現在表示中:",
            modalTitle: "その他の国から選ぶ",
            close: "閉じる",
        },
        en: {
            pageTitle: "Explore World Cinema",
            countryUS: "USA",
            countryUK: "UK",
            countryFR: "France",
            countryDE: "Germany",
            countryIT: "Italy",
            countryKR: "Korea",
            countryOther: "Other",
            labelCurrent: "Current:",
            modalTitle: "Select Other Country",
            close: "Close",
        }
    };
    const t = texts[storedLang];

    const setText = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    };

    setText('text-pageTitle', t.pageTitle);
    setText('country-US', t.countryUS);
    setText('country-GB', t.countryUK);
    setText('country-FR', t.countryFR);
    setText('country-DE', t.countryDE);
    setText('country-IT', t.countryIT);
    setText('country-KR', t.countryKR);
    setText('country-other', t.countryOther);
    setText('label-current', t.labelCurrent);
    setText('text-modalTitle', t.modalTitle);
    setText('text-close', t.close);
}
