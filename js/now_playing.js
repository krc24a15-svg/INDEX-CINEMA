const API_KEY = "REMOVED_API_KEY";
const BASE_URL = "https://api.themoviedb.org/3";

// 状態管理
let currentCategory = 'now_playing'; // now_playing, flatrate, rent
let currentRegion = 'jp'; // jp, world
let currentPage = 1;

// 以前のタブ切り替え系は不要になったため、CSSで非表示にし、ロジックも削除
// initTabs(); 
// initRegionButtons();
updatePageText();

// ボタン・タブをすべて非表示にするCSS
const style = document.createElement('style');
style.innerHTML = `
    .now-tabs,
    .sub-tabs-container,
    .now-tab, 
    .sub-tab-btn {
        display: none !important;
    }
`;
document.head.appendChild(style);

fetchMovies();


// 関数削除（または空にする）
function initTabs() { }
function initRegionButtons() { }

async function fetchMovies() {
    const container = document.getElementById('movieList');
    const loading = document.getElementById('loading');

    container.innerHTML = '';
    loading.style.display = 'block';

    try {
        const storedLang = localStorage.getItem('appLang') || 'ja';
        const apiLang = storedLang === 'en' ? 'en-US' : 'ja-JP';

        // sort_byはAPI仕様上そのまま(popularity.desc)で良いが、languageを変える
        let url = `${BASE_URL}/discover/movie?api_key=${API_KEY}&language=${apiLang}&page=${currentPage}&sort_by=popularity.desc&include_adult=false`;

        // データを格納するオブジェクト
        let data = { results: [], total_pages: 1 };


        const today = new Date();
        const formatDate = (date) => {
            const y = date.getFullYear();
            const m = ('0' + (date.getMonth() + 1)).slice(-2);
            const d = ('0' + date.getDate()).slice(-2);
            return `${y}-${m}-${d}`;
        };

        // ▼ 言語フィルタ (共通)
        if (currentRegion === 'jp') {
            url += '&with_original_language=ja';
        } else {
            url += '&without_original_language=ja';
        }

        // ▼ カテゴリ別ロジック
        if (currentCategory === 'now_playing') {
            // 指定リストの映画を表示
            // 指定リストの映画を表示
            // 指定リストの映画を表示
            const customTitles = [
                // --- S-Tier: 超話題作・アニメ・ブロックバスター ---
                "機動戦士ガンダム 閃光のハサウェイ",
                "劇場版「鬼滅の刃」無限城編 第一章 猗窩座再来",
                "進撃の巨人 THE LAST ATTACK",
                "ズートピア2",
                "アバター：ファイヤー・アンド・アッシュ",
                "映画ヒプノシスマイク",
                "チェンソーマン レゼ篇",

                // --- A-Tier: 邦画実写・ドラマ劇場版・話題作 ---
                "映画ラストマン FIRST LOVE",
                "劇場版「緊急取調室 THE FINAL」",
                "有吉の壁 劇場版アドリブ大河 ～面白城の18人～",
                "国宝",
                "新解釈・幕末伝",
                "爆弾",

                "クスノキの番人",
                "ほどなく、お別れです",

                // --- B-Tier: アニメ・アイドル・音楽・舞台 ---
                "劇場版『涼宮ハルヒの消失』リバイバル上映",
                "パプリカ 4Kリマスター版",
                "ガールズ＆パンツァー もっとらぶらぶ作戦です！ 第2幕",
                "JO1DER SHOW 2025",
                "FUKUYAMA MASAHARU LIVE FILM",
                "GRIT バレーボール男子日本代表",
                "シネマ歌舞伎 朧の森に棲む鬼",
                "白蛇：浮生 ～巡りめぐる運命の赤い糸～",
                "パンダのすごい世界",
                "パンダプラン",

                // --- C-Tier: 洋画アクション・サスペンス・ホラー ---
                "ファイブ・ナイツ・アット・フレディーズ2",
                "28年後... 白骨の神殿",
                "トワイライト・ウォリアーズ 決戦！九龍城砦",
                "MERCY マーシー AI裁判",
                "ダウントン・アビー グランドフィナーレ",
                "グディエーターII 英雄を呼ぶ声", // リストになかったが文脈的にありそうだが、指定リストのみにするなら削除。指定リスト優先。
                "カリギュラ 究極版",
                "ウォーフェア 戦地最前線",
                "シャドウズ・エッジ",

                // --- D-Tier: その他・ヒューマン・ミニシアター・クラシック ---

                "2001年宇宙の旅",
                "サムシング・エクストラ！",
                "ワーキングマン",
                "キルケーの魔女",
                "銀河特急 ミルキー☆サブウェイ 各駅停車劇場行き",
                "射鵰英雄伝",
                "恋愛裁判",
                "ヒグマ！！",
                "モディリアーニ！",
                "五十年目の俺たちの旅",
                "楓",
                "栄光のバックホーム",
                "TOKYOタクシー",
                "旅と日々",
                "トゥギャザー",
                "ランニング・マン",
                "HELP/復讐島",
                "禍禍女",
                "クリーム フェアウェル・コンサート1968",
                "project y",
                "果てしなきスカーレット",
                "安楽死特区",
                "確かにあった幻",
                "それいけ！アンパンマン　いのちの星のドーリィ",
                "メラニア"
            ];

            // 検索で見つかった映画を格納する配列
            let foundMovies = [];

            // 全タイトルを並列検索 (レートリミット考慮しつつ)
            const searchPromises = customTitles.map(async (title) => {
                try {
                    const searchUrl = `${BASE_URL}/search/movie?api_key=${API_KEY}&language=ja-JP&query=${encodeURIComponent(title)}&page=1`;
                    const res = await fetch(searchUrl);
                    const data = await res.json();
                    // 最も関連性の高い(先頭の)結果を採用
                    if (data.results && data.results.length > 0) {
                        return data.results[0];
                    }
                } catch (e) {
                    console.error(`Failed to fetch ${title}`, e);
                }
                return null;
            });

            const results = await Promise.all(searchPromises);

            // nullを除外
            let allResults = results.filter(m => m !== null);

            // ページネーション処理 (Client-side)
            const itemsPerPage = 20;
            const totalResults = allResults.length;
            const totalPages = Math.ceil(totalResults / itemsPerPage);

            const startIndex = (currentPage - 1) * itemsPerPage;
            const slicedResults = allResults.slice(startIndex, startIndex + itemsPerPage);

            data.results = slicedResults;
            data.total_pages = totalPages;

        } else if (currentCategory === 'flatrate') {
            // ② ネット配信 (定額見放題)
            url += `&watch_region=JP&with_watch_monetization_types=flatrate`;

        } else if (currentCategory === 'rent') {
            // ③ レンタルのみ (レンタル可)
            url += `&watch_region=JP&with_watch_monetization_types=rent`;
        }

        console.log("Fetching URL (if applicable):", url); // Debug

        // カテゴリが now_playing 以外の場合のみ通常の discover fetch を行う
        if (currentCategory !== 'now_playing') {
            const res = await fetch(url);
            if (!res.ok) throw new Error(`API Error: ${res.status}`);
            const fetchedData = await res.json();
            data.results = fetchedData.results || [];
            data.total_pages = fetchedData.total_pages || 1;
        }

        // now_playingの場合は上で fetch 済みなので何もしない (data.results に入っている)

        // 共通処理: adult フィルタなど
        if (data.results) {
            data.results = data.results.filter(movie => !movie.adult);
        }

        loading.style.display = 'none';

        if (data.results && data.results.length > 0) {
            const [favorites, watchLater] = await Promise.all([getUserFavorites(), getUserWatchLater()]);
            await renderMovies(data.results, favorites, watchLater);
            renderPagination(data.total_pages);
        } else {
            container.innerHTML = '<p style="color:#fff; text-align:center; width:100%; margin-top:30px;">該当する作品が見つかりませんでした。</p>';
        }

    } catch (err) {
        console.error(err);
        loading.style.display = 'none';
        container.innerHTML = `<p style="color:#fff; text-align:center; width:100%; margin-top:30px;">エラーが発生しました: ${err.message}</p>`;
    }
}

async function renderMovies(movies, favorites = [], watchLater = []) {
    const container = document.getElementById("movieList");
    const fragments = document.createDocumentFragment();

    // CSS注入削除済み
    // タブ非表示はCSSまたは初期化時に処理すべきだが、今はそのままにするか、style.cssで対応推奨
    // ここでは何もしない

    const startRank = (currentPage - 1) * 20 + 1;

    movies.forEach((movie, index) => {
        const card = document.createElement("div");
        card.className = "movie-card";
        const providerContainerId = `provider-${movie.id}`;

        const posterSrc = movie.poster_path
            ? `https://image.tmdb.org/t/p/w300${movie.poster_path}`
            : 'https://via.placeholder.com/300x450?text=No+Image';

        const rank = startRank + index;
        const rankHtml = `<div class="rank-badge">${rank}</div>`;

        // 公開中バッジ判定
        let badgeHtml = '';
        if (currentCategory === 'now_playing') {
            badgeHtml = '<div class="now-showing-badge">公開中</div>';
        } else {
            const release = movie.primary_release_date || movie.release_date;
            if (release) {
                const diffDays = (new Date() - new Date(release)) / 86400000;
                if (diffDays >= 0 && diffDays <= 90) {
                    badgeHtml = '<div class="now-showing-badge">公開中</div>';
                }
            }
        }

        let providerArea = '';
        if (currentCategory !== 'now_playing') {
            providerArea = `<div id="${providerContainerId}" class="provider-list-mini"></div>`;
        }

        if (favorites.includes(movie.id)) {
            card.classList.add('is-favorite');
        }

        if (watchLater.includes(movie.id)) {
            card.classList.add('is-watch-later');
        }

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
                ${providerArea}
            </div>
        `;

        card.addEventListener('click', () => {
            location.href = `detail.php?id=${movie.id}`;
        });

        fragments.appendChild(card);

        if (currentCategory !== 'now_playing') {
            fetchAndShowProviders(movie.id, providerContainerId, movie.title);
        }
    });

    container.appendChild(fragments);
}

// JustWatchプロバイダ取得
async function fetchAndShowProviders(movieId, containerId, movieTitle) {
    try {
        const res = await fetch(`${BASE_URL}/movie/${movieId}/watch/providers?api_key=${API_KEY}`);
        const data = await res.json();

        if (data.results && data.results.JP) {
            const jpData = data.results.JP;
            let providers = [];

            if (currentCategory === 'flatrate' && jpData.flatrate) {
                providers = jpData.flatrate;
            } else if (currentCategory === 'rent' && jpData.rent) {
                providers = jpData.rent;
            }

            // 正規化して重複排除
            const seen = new Set();
            const normalizeName = (name) => {
                let n = name.toLowerCase();
                if (n.includes('amazon')) return 'amazon';
                if (n.includes('netflix')) return 'netflix';
                if (n.includes('disney')) return 'disney';
                if (n.includes('hulu')) return 'hulu';
                if (n.includes('youtube')) return 'youtube';
                if (n.includes('apple')) return 'apple';
                return n;
            };

            providers = providers.filter(p => {
                const standardized = normalizeName(p.provider_name);
                if (seen.has(standardized)) return false;
                seen.add(standardized);
                return true;
            });

            // APIからは直接の作品ページURLが取得できないため、
            // 各配信サイトの「サイト内検索」へのリンクを生成する（可能な限り直接飛ばす）
            const getProviderLink = (pName, title) => {
                const n = pName.toLowerCase();
                const t = encodeURIComponent(title);

                if (n.includes('netflix')) return `https://www.netflix.com/search?q=${t}`;
                if (n.includes('amazon')) return `https://www.amazon.co.jp/s?k=${t}&i=instant-video`;
                if (n.includes('u-next')) return `https://video.unext.jp/freeword?query=${t}`;
                if (n.includes('disney')) return `https://www.disneyplus.com/search?q=${t}`;
                if (n.includes('hulu')) return `https://www.hulu.jp/search?q=${t}`;
                if (n.includes('abema')) return `https://abema.tv/search?q=${t}`;
                if (n.includes('dmm')) return `https://tv.dmm.com/vod/search/?keyword=${t}`;
                if (n.includes('youtube')) return `https://www.youtube.com/results?search_query=${t}`;
                if (n.includes('google')) return `https://play.google.com/store/search?c=movies&q=${t}`;
                if (n.includes('apple')) return `https://tv.apple.com/jp/search?term=${t}`;
                if (n.includes('rakuten')) return `https://tv.rakuten.co.jp/search/?cw=${t}`;
                if (n.includes('dアニメ')) return `https://animestore.docomo.ne.jp/animestore/mo_se?word=${t}`;
                if (n.includes('fod')) return `https://fod.fujitv.co.jp/s/search?keyword=${t}`;
                if (n.includes('telasa')) return `https://www.telasa.jp/search?q=${t}`;

                // その他はGoogle検索
                return `https://www.google.com/search?q=${encodeURIComponent(title + ' ' + pName)}`;
            };

            const container = document.getElementById(containerId);
            if (container && providers.length > 0) {
                // 優先度の高い順（表示順）に4つまで
                const html = providers.slice(0, 4).map(p => {
                    const linkUrl = getProviderLink(p.provider_name, movieTitle);
                    return `<a href="${linkUrl}" target="_blank" rel="noopener noreferrer" title="${p.provider_name}で観る" onclick="event.stopPropagation()">
                        <img src="https://image.tmdb.org/t/p/original${p.logo_path}" class="provider-icon-mini">
                    </a>`;
                }).join('');
                container.innerHTML = html;
            }
        }
    } catch (e) {
        // ignore
    }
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
            pageTitle: "上映中の映画",
            tabCinema: "劇場版上映中",
            tabStreaming: "ネット配信",
            tabRent: "レンタルのみ",
            tabJP: "日本 (JP)",
            tabWorld: "海外 (World)",
            loading: "読み込み中...",
            nowShowing: "公開中"
        },
        en: {
            pageTitle: "Now Playing",
            tabCinema: "In Theaters",
            tabStreaming: "Streaming",
            tabRent: "Rent",
            tabJP: "Japan (JP)",
            tabWorld: "International",
            loading: "Loading...",
            nowShowing: "Now Showing"
        }
    };
    const t = texts[storedLang];

    const setText = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    };

    setText('text-pageTitle', t.pageTitle);
    setText('tab-cinema', t.tabCinema);
    setText('tab-streaming', t.tabStreaming);
    setText('tab-rent', t.tabRent);
    setText('tab-jp', t.tabJP);
    setText('tab-world', t.tabWorld);
    setText('text-loading', t.loading);
}
