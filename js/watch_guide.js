const API_KEY = "REMOVED_API_KEY";
const BASE_URL = "https://api.themoviedb.org/3";

// 状態管理
let currentCategory = 'now_playing'; // now_playing, flatrate, rent
let currentRegion = 'jp'; // jp, world
let currentProvider = 'all';
let currentPage = 1;

document.addEventListener("DOMContentLoaded", () => {
    initTabs();
    initRegionSwitch();
    initProviderButtons();
    fetchMovies();
});

function initTabs() {
    const tabs = document.querySelectorAll('.main-tab');
    const providerFilter = document.getElementById('providerFilter');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // アクティブクラスの切り替え
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            // カテゴリ更新
            currentCategory = tab.dataset.category;
            currentPage = 1;

            // プロバイダフィルタの表示制御
            if (currentCategory === 'flatrate') {
                providerFilter.style.display = 'flex';
            } else {
                providerFilter.style.display = 'none';
                currentProvider = 'all'; // リセット
                updateProviderButtonState();
            }

            fetchMovies();
        });
    });
}

function initRegionSwitch() {
    const btns = document.querySelectorAll('.sub-tab-btn');
    btns.forEach(btn => {
        btn.addEventListener('click', () => {
            btns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentRegion = btn.dataset.region;
            currentPage = 1;
            fetchMovies();
        });
    });
}

function initProviderButtons() {
    const btns = document.querySelectorAll('.provider-btn');
    btns.forEach(btn => {
        btn.addEventListener('click', () => {
            btns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentProvider = btn.dataset.provider;
            currentPage = 1;
            fetchMovies();
        });
    });
}

function updateProviderButtonState() {
    const btns = document.querySelectorAll('.provider-btn');
    btns.forEach(btn => {
        if (btn.dataset.provider === currentProvider) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}

async function fetchMovies() {
    const container = document.getElementById('movieList');
    const loading = document.getElementById('loading');

    container.innerHTML = '';
    loading.style.display = 'block';

    try {
        let url = `${BASE_URL}/discover/movie?api_key=${API_KEY}&language=ja-JP&page=${currentPage}&sort_by=popularity.desc`;

        // 共通フィルタ: アダルト除外
        url += '&include_adult=false';

        // 言語フィルタ (日本 or 海外)
        if (currentRegion === 'jp') {
            url += '&with_original_language=ja';
        } else {
            url += '&without_original_language=ja';
        }

        // カテゴリ別フィルタ
        if (currentCategory === 'now_playing') {
            // 上映中 (現在〜未来少々)
            const today = new Date();
            const pastDate = new Date();
            pastDate.setDate(today.getDate() - 45);
            const futureDate = new Date();
            futureDate.setDate(today.getDate() + 14);

            const minDate = formatDate(pastDate);
            const maxDate = formatDate(futureDate);

            url += `&region=JP&with_release_type=3|2`;
            url += `&release_date.gte=${minDate}&release_date.lte=${maxDate}`;

        } else if (currentCategory === 'flatrate') {
            // デジタル配信 (見放題)
            url += `&watch_region=JP&with_watch_monetization_types=flatrate`;

            // プロバイダフィルタ
            if (currentProvider !== 'all') {
                url += `&with_watch_providers=${currentProvider}`;
            }

        } else if (currentCategory === 'rent') {
            // レンタル
            url += `&watch_region=JP&with_watch_monetization_types=rent`;
        }

        const res = await fetch(url);
        const data = await res.json();

        loading.style.display = 'none';

        if (data.results && data.results.length > 0) {
            const favorites = await getUserFavorites();
            renderMovies(data.results, favorites);
            renderPagination(data.total_pages);
        } else {
            container.innerHTML = '<p style="color:#fff; text-align:center; width:100%; margin-top:30px;">該当する作品が見つかりませんでした。</p>';
        }

    } catch (err) {
        console.error(err);
        loading.style.display = 'none';
        container.innerHTML = '<p style="color:#fff; text-align:center; width:100%; margin-top:30px;">エラーが発生しました。</p>';
    }
}

function renderMovies(movies, favorites = []) {
    const container = document.getElementById("movieList");

    movies.forEach(movie => {
        // if (!movie.poster_path) return; // Show all

        const card = document.createElement("div");
        card.classList.add("movie-card");

        const posterSrc = movie.poster_path
            ? `https://image.tmdb.org/t/p/w300${movie.poster_path}`
            : 'https://via.placeholder.com/300x450?text=No+Image';

        card.innerHTML = `
            <div class="movie-card-inner">
                <img src="${posterSrc}" alt="${movie.title}">
                <h3>${movie.title}</h3>
            </div>
        `;

        card.addEventListener('click', () => {
            openGuideModal(movie);
        });

        container.appendChild(card);
    });
}

function openGuideModal(movie) {
    let modal = document.getElementById("guideModal");

    // モーダルがなければ作成
    if (!modal) {
        document.body.insertAdjacentHTML('beforeend', `
            <div id="guideModal">
                <div class="guide-modal-content">
                    <button class="btn-close" id="closeGuide">&times;</button>
                    <img src="" class="guide-poster" id="guidePoster">
                    <div class="guide-info">
                        <h2 class="guide-title" id="guideTitle"></h2>
                        <div class="guide-year" id="guideYear"></div>
                        <p class="guide-desc" id="guideDesc"></p>
                        <div class="guide-actions">
                            <a href="#" class="btn-detail" id="guideDetailLink">詳細 & レビュー</a>
                        </div>
                    </div>
                </div>
            </div>
        `);
        modal = document.getElementById("guideModal");

        // 閉じるイベント
        document.getElementById("closeGuide").onclick = () => modal.classList.remove("active");
        modal.onclick = (e) => {
            if (e.target === modal) modal.classList.remove("active");
        };
    }

    // データ注入
    document.getElementById("guidePoster").src = `https://image.tmdb.org/t/p/w500${movie.poster_path}`;
    document.getElementById("guideTitle").innerText = movie.title;
    document.getElementById("guideYear").innerText = movie.release_date ? movie.release_date.split("-")[0] : "";
    document.getElementById("guideDesc").innerText = movie.overview || "あらすじ情報はありません。";
    document.getElementById("guideDetailLink").href = `detail.php?id=${movie.id}`;

    // 表示
    modal.classList.add("active");
}

function renderPagination(totalPages) {
    const pagination = document.getElementById("pagination");
    pagination.innerHTML = "";

    if (totalPages <= 1) return;

    const maxPages = Math.min(totalPages, 500); // API limit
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
        pageBtn.classList.add(i === currentPage ? 'active' : 'inactive'); // class追加
        if (i === currentPage) pageBtn.style.backgroundColor = '#0ff'; // 簡易スタイル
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

function formatDate(date) {
    const y = date.getFullYear();
    const m = ('0' + (date.getMonth() + 1)).slice(-2);
    const d = ('0' + date.getDate()).slice(-2);
    return `${y}-${m}-${d}`;
}
