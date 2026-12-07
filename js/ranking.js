const API_KEY = "REMOVED_API_KEY";
const BASE_URL = "https://api.themoviedb.org/3";

let currentType = 'jp_pop';
let currentRegion = 'jp'; // for genre rankings
let currentPage = 1;

document.addEventListener("DOMContentLoaded", () => {
    initTabs();
    initRegionSwitch();
    updatePageText();
    fetchRanking();
});

function initTabs() {
    const tabs = document.querySelectorAll('.ranking-tab');
    const regionSwitch = document.getElementById('genreRegionSwitch');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentType = tab.dataset.type;
            currentPage = 1;

            // Show region switch for genres
            regionSwitch.style.display = 'none';

            fetchRanking();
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
            fetchRanking();
        });
    });
}

async function fetchRanking() {
    const loading = document.getElementById('loading');
    const top3Area = document.getElementById('top3Area');
    const rankingGrid = document.getElementById('rankingGrid');
    const pagination = document.getElementById('pagination');

    loading.style.display = 'block';
    top3Area.innerHTML = '';
    rankingGrid.innerHTML = '';
    pagination.innerHTML = '';
    top3Area.style.display = 'none';

    try {
        const storedLang = localStorage.getItem('appLang') || 'ja';
        const apiLang = storedLang === 'en' ? 'en-US' : 'ja-JP';

        let movies = [];
        let totalPages = 0;

        // 🔥 歴代日本興収 or 歴代世界興収 (Custom List)
        if (currentType === 'jp_box' || currentType === 'world_box') {
            const fullList = (currentType === 'jp_box') ? getJpBoxRanking() : getWorldBoxRanking();
            totalPages = Math.ceil(fullList.length / 20);

            // Slice for current page
            const startIndex = (currentPage - 1) * 20;
            const targetList = fullList.slice(startIndex, startIndex + 20);

            // Fetch details for these items
            const promises = targetList.map(async (item) => {
                try {
                    // Search TMDb by title to get image/ID
                    const res = await fetch(`${BASE_URL}/search/movie?api_key=${API_KEY}&language=ja-JP&query=${encodeURIComponent(item.title)}`);
                    const data = await res.json();
                    let movieData = null;
                    if (data.results && data.results.length > 0) {
                        movieData = data.results[0]; // Use first match
                    } else {
                        // Fallback: search English title if provided or just fail
                        // Simplified: just fallback
                    }

                    if (movieData) {
                        return {
                            ...movieData,
                            custom_revenue: item.revenue,
                            custom_rank: item.rank,
                            badge_text: item.badge
                        };
                    } else {
                        // Not found on TMDb (e.g. future/fictional movies in list)
                        return {
                            id: null,
                            title: item.title,
                            poster_path: null,
                            vote_average: '-',
                            custom_revenue: item.revenue,
                            custom_rank: item.rank,
                            badge_text: item.badge
                        };
                    }
                } catch (e) {
                    console.error("Error fetching detail for " + item.title, e);
                    return {
                        id: null,
                        title: item.title,
                        poster_path: null,
                        custom_revenue: item.revenue,
                        custom_rank: item.rank,
                        badge_text: item.badge
                    };
                }
            });

            movies = await Promise.all(promises);

        } else {
            // Standard Logic
            let url = `${BASE_URL}/discover/movie?api_key=${API_KEY}&language=${apiLang}&include_adult=false&page=${currentPage}`;

            if (currentType === 'jp_pop') {
                url += `&with_original_language=ja&sort_by=popularity.desc&vote_count.gte=200`;
            } else if (currentType === 'world_pop') {
                url += `&without_original_language=ja&sort_by=popularity.desc`;
            } else if (currentType === 'world_box') {
                url += `&sort_by=revenue.desc`;
            } else if (currentType === 'view_count') {
                url += `&sort_by=vote_count.desc`;
            }

            const res = await fetch(url);
            const data = await res.json();
            movies = data.results || [];
            movies = movies.filter(m => !m.adult);
            totalPages = data.total_pages;

            if (currentType === 'jp_pop') {
                movies.sort((a, b) => calcScore(b) - calcScore(a));
            }
        }

        loading.style.display = 'none';

        if (movies.length === 0) {
            rankingGrid.innerHTML = '<p style="color:#fff; text-align:center;">データが見つかりませんでした。</p>';
            return;
        }

        const [favorites, watchLater] = await Promise.all([getUserFavorites(), getUserWatchLater()]);

        // 日本興収の場合は、配列の順番ではなく `custom_rank` を使う
        // 他のランキングはページ内オフセットを使う
        // renderTop3/renderGrid 側で調整が必要だが、
        // ここでは movies の順番＝表示順 なので、Top3だけ特別扱いするロジックは共通化できる。
        // ただし jp_box はrankを固定で持っている。

        if (currentPage === 1) {
            const top3 = movies.slice(0, 3);
            const others = movies.slice(3);
            renderTop3(top3, favorites, watchLater);
            const startRank = (currentType === 'jp_box') ? 4 : 4;
            renderGrid(others, startRank, favorites, watchLater);
        } else {
            const startRank = (currentPage - 1) * 20 + 1;
            renderGrid(movies, startRank, favorites, watchLater);
        }

        renderPagination(totalPages);

    } catch (err) {
        console.error(err);
        loading.style.display = 'none';
        rankingGrid.innerHTML = '<p style="color:#fff;">エラーが発生しました。</p>';
    }
}

// getBadgeHtml removed - using shared logic from common.js

function renderTop3(movies, favorites = [], watchLater = []) {
    const top3Area = document.getElementById('top3Area');
    top3Area.style.display = 'flex';

    movies.forEach((movie, index) => {
        if (!movie) return;
        const rank = index + 1;

        const wrapper = document.createElement('div');
        wrapper.className = `top-card-wrapper rank-${rank}`;
        // title-in クラス付与ロジックを削除してデザインを統一

        let crownHtml = '';
        if (rank === 1) {
            crownHtml = '<div class="crown-icon">👑</div>';
        }

        const posterSrc = movie.poster_path
            ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
            : 'https://via.placeholder.com/300x450?text=No+Image';

        let infoHtml = '';
        if (movie.custom_revenue) {
            infoHtml = `<div class="movie-score">💰 ${movie.custom_revenue}</div>`;
        } else if (movie.vote_average) {
            infoHtml = `<div class="movie-score">⭐ ${movie.vote_average}</div>`;
        }

        if (favorites.includes(movie.id)) {
            wrapper.classList.add('is-favorite');
        }

        if (watchLater.includes(movie.id)) {
            wrapper.classList.add('is-watch-later');
        }

        const badgeHtml = movie.badge_text ? `<div class="now-showing-badge">${movie.badge_text}</div>` : getMovieBadgeHtml(movie);

        wrapper.innerHTML = `
            ${crownHtml}
            ${badgeHtml}
            <div class="rank-badge-large">${rank}</div>
            <div class="movie-poster-wrapper">
                <img src="${posterSrc}" alt="${movie.title}">
            </div>
            <div class="movie-info">
                <h3>${movie.title}</h3>
                ${infoHtml}
            </div>
        `;

        wrapper.addEventListener('click', () => {
            if (movie.id) location.href = `detail.php?id=${movie.id}`;
        });

        top3Area.appendChild(wrapper);
    });
}

function renderGrid(movies, startRank, favorites = [], watchLater = []) {
    const grid = document.getElementById('rankingGrid');

    movies.forEach((movie, index) => {
        if (!movie.poster_path) return;

        const rank = startRank + index;
        const card = document.createElement('div');
        card.className = 'movie-card';
        // title-in クラス付与ロジックを削除してデザインを統一

        const badgeHtml = movie.badge_text ? `<div class="now-showing-badge">${movie.badge_text}</div>` : getMovieBadgeHtml(movie);

        // Revenue or Rating display
        let infoHtml = `<div class="movie-score">⭐ ${movie.vote_average}</div>`;
        if (movie.custom_revenue) {
            infoHtml = `<div class="movie-score">💰 ${movie.custom_revenue}</div>`;
        }

        if (favorites.includes(movie.id)) {
            card.classList.add('is-favorite');
        }

        if (watchLater.includes(movie.id)) {
            card.classList.add('is-watch-later');
        }

        // Standard Structure
        card.innerHTML = `
            ${badgeHtml}
            <div class="rank-badge">${rank}</div>
            <div class="movie-poster-wrapper">
                <img src="https://image.tmdb.org/t/p/w300${movie.poster_path}" alt="${movie.title}">
            </div>
            <div class="movie-info">
                <h3>${movie.title}</h3>
                ${infoHtml}
            </div>
        `;

        card.addEventListener('click', () => {
            if (movie.id) location.href = `detail.php?id=${movie.id}`;
        });

        grid.appendChild(card);
    });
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
        prevBtn.onclick = (e) => { e.preventDefault(); currentPage--; fetchRanking(); window.scrollTo(0, 0); };
        pagination.appendChild(prevBtn);
    }

    for (let i = start; i <= end; i++) {
        const pageBtn = document.createElement('a');
        pageBtn.innerText = i;
        pageBtn.setAttribute('data-page', i);
        if (i === currentPage) pageBtn.classList.add('active');

        pageBtn.href = '#';
        pageBtn.onclick = (e) => { e.preventDefault(); currentPage = i; fetchRanking(); window.scrollTo(0, 0); };
        pagination.appendChild(pageBtn);
    }

    if (currentPage < maxPages) {
        const nextBtn = document.createElement('a');
        nextBtn.innerText = '→';
        nextBtn.href = '#';
        nextBtn.onclick = (e) => { e.preventDefault(); currentPage++; fetchRanking(); window.scrollTo(0, 0); };
        pagination.appendChild(nextBtn);
    }
}

function calcScore(m) {
    // 厳格なスコアリング (Weighted Rating + Logarithmic Popularity)
    const v = m.vote_count;
    const R = m.vote_average;

    // 足切りライン (これ以下の票数はランキング上位にふさわしくない)
    const m_threshold = 500;
    // 全体の平均スコア (TMDbの平均的な値として約6.0〜6.4あたりを設定)
    const C = 6.0;

    // 1. まずは足切り: 極端に少ないものはスコアを大幅減点
    if (v < 50) return -100;

    // 2. 加重平均 (IMDb formula)
    // 票数が少ない作品は、個別の評価が高くても「全体の平均(C)」に引っ張られる
    let weightedRating = (v / (v + m_threshold)) * R + (m_threshold / (v + m_threshold)) * C;

    // 3. 視聴数ボーナス (人気投票としての側面を入れる)
    // 対数で加算することで、票数が多いこと自体を評価するが、桁違いの票数だけで勝たないように調整
    // 係数 1.2 程度で調整
    let popularityBonus = Math.log10(v) * 1.5;

    // ドル箱ボーナス（もしあれば）は今回は無しで、純粋な評価と人気で勝負

    return weightedRating + popularityBonus;
}

function updatePageText() {
    const storedLang = localStorage.getItem('appLang') || 'ja';
    const texts = {
        ja: {
            pageTitle: "映画ランキング",
            tabJpPop: "国内人気",
            tabWorldPop: "海外人気",
            tabJpBox: "歴代日本興収",
            tabWorldBox: "歴代世界興収",
            tabViewCount: "視聴数順",
            subTabJp: "日本",
            subTabWorld: "海外",
            loading: "読み込み中..."
        },
        en: {
            pageTitle: "Movie Ranking",
            tabJpPop: "Popular in Japan",
            tabWorldPop: "Global Popular",
            tabJpBox: "JP Box Office",
            tabWorldBox: "World Box Office",
            tabViewCount: "Most Viewed",
            subTabJp: "Japan",
            subTabWorld: "Global",
            loading: "Loading..."
        }
    };
    const t = texts[storedLang];

    const setText = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    };

    setText('text-pageTitle', t.pageTitle);
    setText('tab-jp-pop', t.tabJpPop);
    setText('tab-world-pop', t.tabWorldPop);
    setText('tab-jp-box', t.tabJpBox);
    setText('tab-world-box', t.tabWorldBox);
    setText('tab-view-count', t.tabViewCount);
    setText('sub-tab-jp', t.subTabJp);
    setText('sub-tab-world', t.subTabWorld);
    setText('text-loading', t.loading);
}

function getJpBoxRanking() {
    return [
        { rank: 1, title: "劇場版「鬼滅の刃」無限列車編", revenue: "407.5億円" },
        { rank: 2, title: "劇場版「鬼滅の刃」無限城編 第一章 猗窩座再来", revenue: "391.9億円" },
        { rank: 3, title: "千と千尋の神隠し", revenue: "316.8億円" },
        { rank: 4, title: "タイタニック", revenue: "277.7億円" },
        { rank: 5, title: "アナと雪の女王", revenue: "255.0億円" },
        { rank: 6, title: "君の名は。", revenue: "251.7億円" },
        { rank: 7, title: "もののけ姫", revenue: "214.6億円" },
        { rank: 8, title: "ONE PIECE FILM RED", revenue: "203.4億円" },
        { rank: 9, title: "ハリー・ポッターと賢者の石", revenue: "203.0億円" },
        { rank: 10, title: "国宝", revenue: "197.6億円", badge: "公開中" },
        { rank: 11, title: "ハウルの動く城", revenue: "196.0億円" },
        { rank: 12, title: "踊る大捜査線 THE MOVIE 2 レインボーブリッジを封鎖せよ！", revenue: "173.5億円" },
        { rank: 13, title: "ハリー・ポッターと秘密の部屋", revenue: "173.0億円" },
        { rank: 14, title: "THE FIRST SLAM DUNK", revenue: "166.7億円" },
        { rank: 15, title: "アバター", revenue: "159.0億円" },
        { rank: 16, title: "名探偵コナン 100万ドルの五稜星", revenue: "158.0億円" },
        { rank: 17, title: "崖の上のポニョ", revenue: "155.0億円" },
        { rank: 18, title: "すずめの戸締まり", revenue: "149.4億円" },
        { rank: 19, title: "名探偵コナン 隻眼の残像", revenue: "147.4億円" },
        { rank: 20, title: "天気の子", revenue: "142.3億円" },
        { rank: 21, title: "ズートピア2", revenue: "140.8億円", badge: "公開中" },
        { rank: 22, title: "ザ・スーパーマリオブラザーズ・ムービー", revenue: "140.2億円" },
        { rank: 23, title: "劇場版 呪術廻戦 0", revenue: "138.9億円" },
        { rank: 24, title: "名探偵コナン 黒鉄の魚影", revenue: "138.8億円" },
        { rank: 25, title: "トップガン マーヴェリック", revenue: "138.1億円" },
        { rank: 26, title: "ラスト サムライ", revenue: "137.0億円" },
        { rank: 27, title: "ボヘミアン・ラプソディ", revenue: "135.1億円" },
        { rank: 28, title: "E.T.", revenue: "135.0億円" },
        { rank: 29, title: "アルマゲドン", revenue: "135.0億円" },
        { rank: 30, title: "ハリー・ポッターとアズカバンの囚人", revenue: "135.0億円" },
        { rank: 31, title: "アナと雪の女王2", revenue: "133.7億円" },
        { rank: 32, title: "ジュラシック・パーク", revenue: "128.5億円" },
        { rank: 33, title: "スター・ウォーズ エピソード1/ファントム・メナス", revenue: "127.1億円" },
        { rank: 34, title: "美女と野獣", revenue: "124.0億円" },
        { rank: 35, title: "アラジン", revenue: "121.6億円" },
        { rank: 36, title: "風立ちぬ", revenue: "120.2億円" },
        { rank: 37, title: "アリス・イン・ワンダーランド", revenue: "118.0億円" },
        { rank: 38, title: "スター・ウォーズ/フォースの覚醒", revenue: "116.5億円" },
        { rank: 39, title: "劇場版ハイキュー!! ゴミ捨て場の決戦", revenue: "116.4億円" },
        { rank: 40, title: "南極物語", revenue: "110.0億円" },
        { rank: 41, title: "マトリックス・リローデッド", revenue: "110.0億円" },
        { rank: 42, title: "ファインディング・ニモ", revenue: "110.0億円" },
        { rank: 43, title: "ハリー・ポッターと炎のゴブレット", revenue: "110.0億円" },
        { rank: 44, title: "パイレーツ・オブ・カリビアン/ワールド・エンド", revenue: "109.0億円" },
        { rank: 45, title: "トイ・ストーリー3", revenue: "108.0億円" },
        { rank: 46, title: "インデペンデンス・デイ", revenue: "106.5億円" },
        { rank: 47, title: "劇場版 チェンソーマン レゼ篇", revenue: "105.1億円", badge: "公開中" },
        { rank: 48, title: "ロード・オブ・ザ・リング/王の帰還", revenue: "103.2億円" },
        { rank: 49, title: "シン・エヴァンゲリオン劇場版𝄇", revenue: "102.8億円" },
        { rank: 50, title: "踊る大捜査線 THE MOVIE", revenue: "101.0億円" },
        { rank: 51, title: "トイ・ストーリー4", revenue: "100.9億円" },
        { rank: 52, title: "パイレーツ・オブ・カリビアン/デッドマンズ・チェスト", revenue: "100.2億円" },
        { rank: 53, title: "子猫物語", revenue: "98.0億円" },
        { rank: 54, title: "名探偵コナン ハロウィンの花嫁", revenue: "97.8億円" },
        { rank: 55, title: "M:I-2", revenue: "97.0億円" },
        { rank: 56, title: "ハリー・ポッターと死の秘宝 PART2", revenue: "96.7億円" },
        { rank: 57, title: "A.I.", revenue: "96.6億円" },
        { rank: 58, title: "ジュラシック・ワールド", revenue: "95.3億円" },
        { rank: 59, title: "バック・トゥ・ザ・フューチャー PART2", revenue: "95.0億円" },
        { rank: 60, title: "ロスト・ワールド/ジュラシック・パーク", revenue: "95.0億円" },
        { rank: 61, title: "ハリー・ポッターと不死鳥の騎士団", revenue: "94.0億円" },
        { rank: 62, title: "君たちはどう生きるか", revenue: "94.0億円" },
        { rank: 63, title: "モンスターズ・インク", revenue: "93.7億円" },
        { rank: 64, title: "名探偵コナン 紺青の拳", revenue: "93.7億円" },
        { rank: 65, title: "スター・ウォーズ エピソード2/クローンの攻撃", revenue: "93.6億円" },
        { rank: 66, title: "劇場版 コード・ブルー -ドクターヘリ緊急救命-", revenue: "93.0億円" },
        { rank: 67, title: "借りぐらしのアリエッティ", revenue: "92.6億円" },
        { rank: 68, title: "スター・ウォーズ エピソード3/シスの復讐", revenue: "92.3億円" },
        { rank: 69, title: "天と地と", revenue: "92.0億円" },
        { rank: 70, title: "ベイマックス", revenue: "91.8億円" },
        { rank: 71, title: "名探偵コナン ゼロの執行人", revenue: "91.8億円" },
        { rank: 72, title: "ロード・オブ・ザ・リング", revenue: "90.7億円" },
        { rank: 73, title: "ダ・ヴィンチ・コード", revenue: "90.5億円" },
        { rank: 74, title: "ジョーズ", revenue: "90.0億円" },
        { rank: 75, title: "モンスターズ・ユニバーシティ", revenue: "89.6億円" },
        { rank: 76, title: "パイレーツ・オブ・カリビアン/生命の泉", revenue: "88.7億円" },
        { rank: 77, title: "ターミネーター2", revenue: "87.9億円" },
        { rank: 78, title: "永遠の0", revenue: "87.6億円" },
        { rank: 79, title: "マトリックス", revenue: "87.0億円" },
        { rank: 80, title: "ROOKIES -卒業-", revenue: "85.5億円" },
        { rank: 81, title: "世界の中心で、愛をさけぶ", revenue: "85.0億円" },
        { rank: 82, title: "STAND BY ME ドラえもん", revenue: "83.8億円" },
        { rank: 83, title: "シン・ゴジラ", revenue: "82.5億円" },
        { rank: 84, title: "敦煌", revenue: "82.0億円" },
        { rank: 85, title: "バック・トゥ・ザ・フューチャー PART3", revenue: "82.0億円" },
        { rank: 86, title: "ターミネーター3", revenue: "82.0億円" },
        { rank: 87, title: "HERO", revenue: "81.5億円" },
        { rank: 88, title: "ディープ・インパクト", revenue: "81.0億円" },
        { rank: 89, title: "ジュラシック・ワールド/炎の王国", revenue: "80.7億円" },
        { rank: 90, title: "THE LAST MESSAGE 海猿", revenue: "80.4億円" },
        { rank: 91, title: "キングダム 大将軍の帰還", revenue: "80.3億円" },
        { rank: 92, title: "ハリー・ポッターと謎のプリンス", revenue: "80.0億円" },
        { rank: 93, title: "ロード・オブ・ザ・リング/二つの塔", revenue: "79.0億円" },
        { rank: 94, title: "ゲド戦記", revenue: "78.4億円" },
        { rank: 95, title: "映画 妖怪ウォッチ 誕生の秘密だニャン!", revenue: "78.0億円" },
        { rank: 96, title: "花より男子ファイナル", revenue: "77.5億円" },
        { rank: 97, title: "シックス・センス", revenue: "76.8億円" },
        { rank: 98, title: "名探偵コナン 緋色の弾丸", revenue: "76.8億円" },
        { rank: 99, title: "ゴジラ-1.0", revenue: "76.8億円" },
        { rank: 100, title: "ズートピア", revenue: "76.3億円" },
        { rank: 101, title: "スター・ウォーズ/最後のジェダイ", revenue: "75.1億円" },
        { rank: 102, title: "スパイダーマン", revenue: "75.0億円" },
        { rank: 103, title: "インディ・ジョーンズ/最後の聖戦", revenue: "74.0億円" },
        { rank: 104, title: "ファンタスティック・ビーストと魔法使いの旅", revenue: "73.4億円" },
        { rank: 105, title: "BRAVE HEARTS 海猿", revenue: "73.3億円" },
        { rank: 106, title: "スター・ウォーズ/スカイウォーカーの夜明け", revenue: "73.2億円" },
        { rank: 107, title: "踊る大捜査線 THE MOVIE3 ヤツらを解放せよ!", revenue: "73.1億円" },
        { rank: 108, title: "怪盗グルーのミニオン大脱走", revenue: "73.1億円" },
        { rank: 109, title: "劇場版ポケットモンスター ミュウツーの逆襲", revenue: "72.4億円" },
        { rank: 110, title: "ダイ・ハード3", revenue: "72.0億円" },
        { rank: 111, title: "スパイダーマン3", revenue: "71.2億円" },
        { rank: 112, title: "LIMIT OF LOVE 海猿", revenue: "71.0億円" },
        { rank: 113, title: "スピード", revenue: "70.3億円" },
        { rank: 114, title: "ゴーストバスターズ", revenue: "70.0億円" },
        { rank: 115, title: "オーシャンズ11", revenue: "69.0億円" },
        { rank: 116, title: "名探偵コナン から紅の恋歌", revenue: "68.9億円" },
        { rank: 117, title: "パール・ハーバー", revenue: "68.8億円" },
        { rank: 118, title: "ONE PIECE FILM Z", revenue: "68.7億円" },
        { rank: 119, title: "ナルニア国物語/第1章: ライオンと魔女", revenue: "68.6億円" },
        { rank: 120, title: "ハリー・ポッターと死の秘宝 PART1", revenue: "68.6億円" },
        { rank: 121, title: "ファインディング・ドリー", revenue: "68.3億円" },
        { rank: 122, title: "パイレーツ・オブ・カリビアン/呪われた海賊たち", revenue: "68.0億円" },
        { rank: 123, title: "パイレーツ・オブ・カリビアン/最後の海賊", revenue: "67.1億円" },
        { rank: 124, title: "トップガン", revenue: "67.0億円" },
        { rank: 125, title: "マトリックス レボリューションズ", revenue: "67.0億円" },
        { rank: 126, title: "スパイダーマン2", revenue: "67.0億円" },
        { rank: 127, title: "ライオン・キング（2019年）", revenue: "66.7億円" },
        { rank: 128, title: "竜とそばかすの姫", revenue: "66.0億円" },
        { rank: 129, title: "ファンタスティック・ビーストと黒い魔法使いの誕生", revenue: "65.7億円" },
        { rank: 130, title: "マレフィセント", revenue: "65.4億円" },
        { rank: 131, title: "ミッション:インポッシブル", revenue: "65.0億円" },
        { rank: 132, title: "グリーンマイル", revenue: "65.0億円" },
        { rank: 133, title: "猫の恩返し", revenue: "65.0億円" },
        { rank: 134, title: "おくりびと", revenue: "65.0億円" },
        { rank: 135, title: "フォレスト・ガンプ/一期一会", revenue: "64.5億円" },
        { rank: 136, title: "劇場版ポケットモンスター 幻のポケモン ルギア爆誕", revenue: "64.0億円" },
        { rank: 137, title: "はたらく細胞", revenue: "63.6億円" },
        { rank: 138, title: "名探偵コナン 純黒の悪夢", revenue: "63.3億円" },
        { rank: 139, title: "ジュラシック・ワールド/新たなる支配者", revenue: "63.2億円" },
        { rank: 140, title: "劇場版 SPY×FAMILY CODE: White", revenue: "63.2億円" },
        { rank: 141, title: "タワーリング・インフェルノ", revenue: "62.2億円" },
        { rank: 142, title: "ゴースト/ニューヨークの幻", revenue: "61.7億円" },
        { rank: 143, title: "スター・ウォーズ", revenue: "61.3億円" },
        { rank: 144, title: "アベンジャーズ/エンドゲーム", revenue: "61.3億円" },
        { rank: 145, title: "ボディガード", revenue: "61.0億円" },
        { rank: 146, title: "バック・トゥ・ザ・フューチャー", revenue: "60.9億円" },
        { rank: 147, title: "THE 有頂天ホテル", revenue: "60.8億円" },
        { rank: 148, title: "宇宙戦争", revenue: "60.0億円" },
        { rank: 149, title: "テルマエ・ロマエ", revenue: "59.8億円" },
        { rank: 150, title: "踊る大捜査線 THE FINAL 新たなる希望", revenue: "59.7億円" },
        { rank: 151, title: "ラストマイル", revenue: "59.6億円" },
        { rank: 152, title: "クリフハンガー", revenue: "59.5億円" },
        { rank: 153, title: "メン・イン・ブラック", revenue: "59.5億円" },
        { rank: 154, title: "レ・ミゼラブル", revenue: "58.9億円" },
        { rank: 155, title: "バケモノの子", revenue: "58.5億円" },
        { rank: 156, title: "トゥルーライズ", revenue: "58.3億円" },
        { rank: 157, title: "ホーム・アローン", revenue: "58.3億円" },
        { rank: 158, title: "シンデレラ（2015年）", revenue: "57.3億円" },
        { rank: 159, title: "キングダム", revenue: "57.3億円" },
        { rank: 160, title: "007/私を愛したスパイ", revenue: "57.3億円" },
        { rank: 161, title: "インディ・ジョーンズ/クリスタル・スカルの王国", revenue: "57.1億円" },
        { rank: 162, title: "フラッシュダンス", revenue: "56.7億円" },
        { rank: 163, title: "キングダム 運命の炎", revenue: "56.0億円" },
        { rank: 164, title: "レッドクリフPartⅡ未来への挑戦", revenue: "55.5億円" },
        { rank: 165, title: "ONE PIECE STAMPEDE", revenue: "55.5億円" },
        { rank: 166, title: "映画 妖怪ウォッチ エンマ大王と5つの物語だニャン!", revenue: "55.3億円" },
        { rank: 167, title: "未知との遭遇", revenue: "55.0億円" },
        { rank: 168, title: "レインマン", revenue: "55.0億円" },
        { rank: 169, title: "グレムリン", revenue: "55.0億円" },
        { rank: 170, title: "ダイ・ハード2", revenue: "55.0億円" },
        { rank: 171, title: "インディ・ジョーンズ/魔宮の伝説", revenue: "55.0億円" },
        { rank: 172, title: "ミッション:インポッシブル/デッドレコニング PART ONE", revenue: "55.0億円" },
        { rank: 173, title: "ビルマの竪琴", revenue: "55.0億円" },
        { rank: 174, title: "紅の豚", revenue: "55.0億円" },
        { rank: 175, title: "ミッション:インポッシブル/ゴースト・プロトコル", revenue: "55.0億円" },
        { rank: 176, title: "機動戦士ガンダムSEED FREEDOM", revenue: "55.0億円" },
        { rank: 177, title: "映画ドラえもん のび太の宝島", revenue: "55.0億円" },
        { rank: 178, title: "今日から俺は!!劇場版", revenue: "55.0億円" },
        { rank: 179, title: "インサイド・ヘッド2", revenue: "53.6億円" },
        { rank: 180, title: "チャーリーとチョコレート工場", revenue: "53.5億円" },
        { rank: 181, title: "日本沈没", revenue: "53.4億円" },
        { rank: 182, title: "ヱヴァンゲリヲン新劇場版:Q", revenue: "53.0億円" },
        { rank: 183, title: "劇場版TOKYO MER〜走る緊急救命室〜南海ミッション", revenue: "52.9億円" },
        { rank: 184, title: "ミッション:インポッシブル/ファイナル・レコニング", revenue: "52.8億円" },
        { rank: 185, title: "プリティ・ウーマン", revenue: "52.8億円" },
        { rank: 186, title: "Mr.インクレディブル", revenue: "52.6億円" },
        { rank: 187, title: "るろうに剣心 京都大火編", revenue: "52.5億円" },
        { rank: 188, title: "マイノリティ・リポート", revenue: "52.4億円" },
        { rank: 189, title: "グレイテスト・ショーマン", revenue: "52.2億円" },
        { rank: 190, title: "ミニオンズ", revenue: "52.1億円" },
        { rank: 191, title: "デイ・アフター・トゥモロー", revenue: "52.0億円" },
        { rank: 192, title: "デスノート the Last name", revenue: "52.0億円" },
        { rank: 193, title: "マイケル・ジャクソン THIS IS IT", revenue: "52.0億円" },
        { rank: 194, title: "ONE PIECE FILM GOLD", revenue: "51.8億円" },
        { rank: 195, title: "モアナと伝説の海2", revenue: "51.7億円" },
        { rank: 196, title: "8番出口", revenue: "51.7億円" },
        { rank: 197, title: "モアナと伝説の海", revenue: "51.6億円" },
        { rank: 198, title: "キングダム2 遥かなる大地へ", revenue: "51.6億円" },
        { rank: 199, title: "M:i:III", revenue: "51.6億円" },
        { rank: 200, title: "ジョーカー", revenue: "51.6億円" }
    ];
}

function getWorldBoxRanking() {
    return [
        { rank: 1, title: "アバター", revenue: "29.24億ドル (4,385.6億円)" },
        { rank: 2, title: "アベンジャーズ／エンドゲーム", revenue: "27.99億ドル (4,199.2億円)" },
        { rank: 3, title: "アバター：ウェイ・オブ・ウォーター", revenue: "23.53億ドル (3,529.6億円)" },
        { rank: 4, title: "タイタニック", revenue: "22.64億ドル (3,396.2億円)" },
        { rank: 5, title: "ナタ 魔童の大暴れ", revenue: "22.60億ドル (3,389.7億円)" },
        { rank: 6, title: "スター・ウォーズ／フォースの覚醒", revenue: "20.68億ドル (3,102.3億円)" },
        { rank: 7, title: "アベンジャーズ／インフィニティ・ウォー", revenue: "20.52億ドル (3,078.6億円)" },
        { rank: 8, title: "スパイダーマン：ノー・ウェイ・ホーム", revenue: "19.22億ドル (2,882.8億円)" },
        { rank: 9, title: "インサイド・ヘッド２", revenue: "16.99億ドル (2,548.3億円)" },
        { rank: 10, title: "ジュラシック・ワールド", revenue: "16.72億ドル (2,507.3億円)" },
        { rank: 11, title: "ライオン・キング", revenue: "16.62億ドル (2,493.0億円)" },
        { rank: 12, title: "アベンジャーズ", revenue: "15.19億ドル (2,278.2億円)" },
        { rank: 13, title: "ワイルド・スピード SKY MISSION", revenue: "15.15億ドル (2,273.1億円)" },
        { rank: 14, title: "トップガン マーヴェリック", revenue: "14.89億ドル (2,233.1億円)" },
        { rank: 15, title: "アナと雪の女王2", revenue: "14.54億ドル (2,180.5億円)" },
        { rank: 16, title: "バービー", revenue: "14.47億ドル (2,170.7億円)" },
        { rank: 17, title: "アバター：ファイヤー・アンド・アッシュ", revenue: "14.16億ドル (2,124.2億円)", badge: "公開中" },
        { rank: 18, title: "アベンジャーズ／エイジ・オブ・ウルトロン", revenue: "14.05億ドル (2,108.1億円)" },
        { rank: 19, title: "ザ・スーパーマリオブラザーズ・ムービー", revenue: "13.62億ドル (2,043.0億円)" },
        { rank: 20, title: "ブラックパンサー", revenue: "13.50億ドル (2,024.9億円)" },
        { rank: 21, title: "ハリー・ポッターと死の秘宝 Part2", revenue: "13.42億ドル (2,012.3億円)" },
        { rank: 22, title: "デッドプール＆ウルヴァリン", revenue: "13.38億ドル (2,007.1億円)" },
        { rank: 23, title: "スター・ウォーズ／最後のジェダイ", revenue: "13.33億ドル (1,999.0億円)" },
        { rank: 24, title: "ジュラシック・ワールド／炎の王国", revenue: "13.10億ドル (1,965.7億円)" },
        { rank: 25, title: "アナと雪の女王", revenue: "12.74億ドル (1,911.3億円)" },
        { rank: 26, title: "美女と野獣", revenue: "12.66億ドル (1,899.2億円)" },
        { rank: 27, title: "インクレディブル・ファミリー", revenue: "12.43億ドル (1,864.8億円)" },
        { rank: 28, title: "ワイルド・スピード ICE BREAK", revenue: "12.36億ドル (1,854.0億円)" },
        { rank: 29, title: "アイアンマン3", revenue: "12.16億ドル (1,823.4億円)" },
        { rank: 30, title: "ミニオンズ", revenue: "11.59億ドル (1,739.2億円)" },
        { rank: 31, title: "シビル・ウォー／キャプテン・アメリカ", revenue: "11.55億ドル (1,732.6億円)" },
        { rank: 32, title: "アクアマン", revenue: "11.52億ドル (1,728.0億円)" },
        { rank: 33, title: "スパイダーマン：ファー・フロム・ホーム", revenue: "11.33億ドル (1,699.1億円)" },
        { rank: 34, title: "キャプテン・マーベル", revenue: "11.31億ドル (1,697.1億円)" },
        { rank: 35, title: "トランスフォーマー／ダークサイド・ムーン", revenue: "11.24億ドル (1,685.7億円)" },
        { rank: 36, title: "ロード・オブ・ザ・リング／王の帰還", revenue: "11.19億ドル (1,678.3億円)" },
        { rank: 37, title: "007 スカイフォール", revenue: "11.09億ドル (1,662.9億円)" },
        { rank: 38, title: "トランスフォーマー／ロストエイジ", revenue: "11.04億ドル (1,656.1億円)" },
        { rank: 39, title: "ダークナイト・ライジング", revenue: "10.81億ドル (1,621.6億円)" },
        { rank: 40, title: "ジョーカー", revenue: "10.79億ドル (1,618.4億円)" },
        { rank: 41, title: "ジョーカー", revenue: "10.79億ドル (1,618.4億円)" },
        { rank: 42, title: "スター・ウォーズ／スカイウォーカーの夜明け", revenue: "10.74億ドル (1,611.2億円)" },
        { rank: 43, title: "トイ・ストーリー4", revenue: "10.74億ドル (1,610.8億円)" },
        { rank: 44, title: "トイ・ストーリー3", revenue: "10.67億ドル (1,601.0億円)" },
        { rank: 45, title: "パイレーツ・オブ・カリビアン／デッドマンズ・チェスト", revenue: "10.66億ドル (1,599.3億円)" },
        { rank: 46, title: "モアナと伝説の海２", revenue: "10.59億ドル (1,588.9億円)" },
        { rank: 47, title: "ローグ・ワン／スター・ウォーズ・ストーリー", revenue: "10.56億ドル (1,584.1億円)" },
        { rank: 48, title: "アラジン", revenue: "10.54億ドル (1,581.5億円)" },
        { rank: 49, title: "パイレーツ・オブ・カリビアン／生命の泉", revenue: "10.47億ドル (1,570.1億円)" },
        { rank: 50, title: "リロ＆スティッチ", revenue: "10.38億ドル (1,557.0億円)" },
        { rank: 51, title: "怪盗グルーのミニオン大脱走", revenue: "10.35億ドル (1,552.2億円)" },
        { rank: 52, title: "ファインディング・ドリー", revenue: "10.29億ドル (1,543.9億円)" },
        { rank: 53, title: "ズートピア", revenue: "10.26億ドル (1,538.3億円)" },
        { rank: 54, title: "アリス・イン・ワンダーランド", revenue: "10.25億ドル (1,538.2億円)" },
        { rank: 55, title: "ホビット 思いがけない冒険", revenue: "10.21億ドル (1,531.7億円)" },
        { rank: 56, title: "ダークナイト", revenue: "10.05億ドル (1,506.8億円)" },
        { rank: 57, title: "ジュラシック・ワールド／新たなる支配者", revenue: "10.04億ドル (1,506.0億円)" },
        { rank: 58, title: "ジュマンジ／ウェルカム・トゥ・ジャングル", revenue: "9.95億ドル (1,493.0億円)" },
        { rank: 59, title: "ハリー・ポッターと賢者の石", revenue: "9.76億ドル (1,464.7億円)" },
        { rank: 60, title: "怪盗グルーのミニオン危機一発", revenue: "9.71億ドル (1,456.1億円)" },
        { rank: 61, title: "怪盗グルーのミニオン超変身", revenue: "9.70億ドル (1,454.4億円)" },
        { rank: 62, title: "ジャングル・ブック", revenue: "9.67億ドル (1,449.8億円)" },
        { rank: 63, title: "パイレーツ・オブ・カリビアン／ワールド・エンド", revenue: "9.62億ドル (1,442.5億円)" },
        { rank: 64, title: "ホビット 竜に奪われた王国", revenue: "9.58億ドル (1,437.6億円)" },
        { rank: 65, title: "マインクラフト／ザ・ムービー", revenue: "9.58億ドル (1,437.4億円)" },
        { rank: 66, title: "ホビット 決戦のゆくえ", revenue: "9.56億ドル (1,434.0億円)" },
        { rank: 67, title: "ドクター・ストレンジ/マルチバース・オブ・マッドネス", revenue: "9.56億ドル (1,433.7億円)" },
        { rank: 68, title: "ハリー・ポッターと死の秘宝 Part1", revenue: "9.54億ドル (1,431.5億円)" },
        { rank: 69, title: "オッペンハイマー", revenue: "9.52億ドル (1,428.0億円)" },
        { rank: 70, title: "ファインディング・ニモ", revenue: "9.40億ドル (1,410.5億円)" },
        { rank: 71, title: "ミニオンズ フィーバー", revenue: "9.40億ドル (1,410.3億円)" },
        { rank: 72, title: "ハリー・ポッターと不死鳥の騎士団", revenue: "9.38億ドル (1,407.3億円)" },
        { rank: 73, title: "シュレック2", revenue: "9.35億ドル (1,403.2億円)" },
        { rank: 74, title: "ハリー・ポッターと謎のプリンス", revenue: "9.34億ドル (1,400.9億円)" },
        { rank: 75, title: "ロード・オブ・ザ・リング／二つの塔", revenue: "9.26億ドル (1,389.4億円)" },
        { rank: 76, title: "スター・ウォーズ エピソード１／ファントム・メナス", revenue: "9.24億ドル (1,386.5億円)" },
        { rank: 77, title: "ジュラシック・パーク", revenue: "9.20億ドル (1,380.2億円)" },
        { rank: 78, title: "ボヘミアン・ラプソディ", revenue: "9.11億ドル (1,366.2億円)" },
        { rank: 79, title: "长津湖", revenue: "9.03億ドル (1,353.8億円)" },
        { rank: 80, title: "ハリー・ポッターと炎のゴブレット", revenue: "8.96億ドル (1,343.9億円)" },
        { rank: 81, title: "スパイダーマン3", revenue: "8.95億ドル (1,342.5億円)" },
        { rank: 82, title: "アイス・エイジ3 ティラノのおとしもの", revenue: "8.87億ドル (1,330.0億円)" },
        { rank: 83, title: "スパイダーマン：ホームカミング", revenue: "8.81億ドル (1,321.5億円)" },
        { rank: 84, title: "007 スペクター", revenue: "8.81億ドル (1,321.1億円)" },
        { rank: 85, title: "アイス・エイジ４／パイレーツ大冒険", revenue: "8.77億ドル (1,315.9億円)" },
        { rank: 86, title: "ハリー・ポッターと秘密の部屋", revenue: "8.77億ドル (1,315.0億円)" },
        { rank: 87, title: "ペット", revenue: "8.75億ドル (1,313.2億円)" },
        { rank: 88, title: "バットマン vs スーパーマン ジャスティスの誕生", revenue: "8.74億ドル (1,311.5億円)" },
        { rank: 89, title: "ロード・オブ・ザ・リング", revenue: "8.71億ドル (1,307.1億円)" },
        { rank: 90, title: "戦狼 ウルフ・オブ・ウォー", revenue: "8.70億ドル (1,305.5億円)" },
        { rank: 91, title: "ジュラシック・ワールド／復活の大地", revenue: "8.69億ドル (1,303.7億円)" },
        { rank: 92, title: "ハンガー・ゲーム2", revenue: "8.65億ドル (1,297.5億円)" },
        { rank: 93, title: "ガーディアンズ・オブ・ギャラクシー：リミックス", revenue: "8.64億ドル (1,295.6億円)" },
        { rank: 94, title: "ブラックパンサー／ワカンダ・フォーエバー", revenue: "8.59億ドル (1,288.7億円)" },
        { rank: 95, title: "インサイド・ヘッド", revenue: "8.58億ドル (1,286.4億円)" },
        { rank: 96, title: "ヴェノム", revenue: "8.56億ドル (1,284.1億円)" },
        { rank: 97, title: "マイティ・ソー バトルロイヤル", revenue: "8.55億ドル (1,283.0億円)" },
        { rank: 98, title: "スター・ウォーズ エピソード３／シスの復讐", revenue: "8.50億ドル (1,275.0億円)" },
        { rank: 99, title: "ガーディアンズ・オブ・ギャラクシー：VOLUME 3", revenue: "8.46億ドル (1,268.3億円)" },
        { rank: 100, title: "インセプション", revenue: "8.39億ドル (1,258.5億円)" },
        { rank: 101, title: "トランスフォーマー／リベンジ", revenue: "8.36億ドル (1,254.5億円)" },
        { rank: 102, title: "トワイライト・サーガ／ブレイキング・ドーン Part 2", revenue: "8.30億ドル (1,244.6億円)" },
        { rank: 103, title: "ワンダーウーマン", revenue: "8.24億ドル (1,236.0億円)" },
        { rank: 104, title: "こんにちは、私のお母さん", revenue: "8.22億ドル (1,233.1億円)" },
        { rank: 105, title: "スパイダーマン", revenue: "8.22億ドル (1,232.6億円)" },
        { rank: 106, title: "インデペンデンス・デイ", revenue: "8.17億ドル (1,226.1億円)" },
        { rank: 107, title: "リメンバー・ミー", revenue: "8.15億ドル (1,222.0億円)" },
        { rank: 108, title: "シュレック3", revenue: "8.13億ドル (1,220.1億円)" },
        { rank: 109, title: "ファンタスティック・ビーストと魔法使いの旅", revenue: "8.09億ドル (1,214.0億円)" },
        { rank: 110, title: "ジュマンジ／ネクスト・レベル", revenue: "8.02億ドル (1,202.5億円)" },
        { rank: 111, title: "E.T.", revenue: "7.97億ドル (1,196.0億円)" },
        { rank: 112, title: "パイレーツ・オブ・カリビアン／最後の海賊", revenue: "7.96億ドル (1,193.9億円)" },
        { rank: 113, title: "ミッション：インポッシブル／フォールアウト", revenue: "7.92億ドル (1,187.5億円)" },
        { rank: 114, title: "2012", revenue: "7.91億ドル (1,186.8億円)" },
        { rank: 115, title: "ハリー・ポッターとアズカバンの囚人", revenue: "7.90億ドル (1,184.7億円)" },
        { rank: 116, title: "スパイダーマン2", revenue: "7.89億ドル (1,183.5億円)" },
        { rank: 117, title: "ワイルド・スピード EURO MISSION", revenue: "7.89億ドル (1,183.1億円)" },
        { rank: 118, title: "インディ・ジョーンズ／クリスタル・スカルの王国", revenue: "7.87億ドル (1,180.0億円)" },
        { rank: 119, title: "デッドプール2", revenue: "7.86億ドル (1,178.8億円)" },
        { rank: 120, title: "デッドプール", revenue: "7.83億ドル (1,174.3億円)" },
        { rank: 121, title: "スター・ウォーズ エピソード４／新たなる希望", revenue: "7.75億ドル (1,163.1億円)" },
        { rank: 122, title: "007／ノー・タイム・トゥ・ダイ", revenue: "7.74億ドル (1,161.2億円)" },
        { rank: 123, title: "ガーディアンズ・オブ・ギャラクシー", revenue: "7.73億ドル (1,159.2億円)" },
        { rank: 124, title: "THE BATMAN－ザ・バットマン－", revenue: "7.73億ドル (1,159.2億円)" },
        { rank: 125, title: "ライオン・キング", revenue: "7.63億ドル (1,145.2億円)" },
        { rank: 126, title: "ソー：ラブ＆サンダー", revenue: "7.61億ドル (1,141.4億円)" },
        { rank: 127, title: "ワイルド・スピード／スーパーコンボ", revenue: "7.60億ドル (1,140.1億円)" },
        { rank: 128, title: "ダ・ヴィンチ・コード", revenue: "7.60億ドル (1,140.0億円)" },
        { rank: 129, title: "ウィキッド ふたりの魔女", revenue: "7.59億ドル (1,138.1億円)" },
        { rank: 130, title: "マレフィセント", revenue: "7.59億ドル (1,137.8億円)" },
        { rank: 131, title: "アメイジング・スパイダーマン", revenue: "7.58億ドル (1,136.9億円)" },
        { rank: 132, title: "ハンガー・ゲーム FINAL：レジスタンス", revenue: "7.55億ドル (1,133.0億円)" },
        { rank: 133, title: "シュレック フォーエバー", revenue: "7.53億ドル (1,128.9億円)" },
        { rank: 134, title: "スーサイド・スクワッド", revenue: "7.49億ドル (1,123.8億円)" },
        { rank: 135, title: "マダガスカル3", revenue: "7.47億ドル (1,120.4億円)" },
        { rank: 136, title: "インターステラー", revenue: "7.47億ドル (1,119.9億円)" },
        { rank: 137, title: "X-MEN：フューチャー＆パスト", revenue: "7.46億ドル (1,119.1億円)" },
        { rank: 138, title: "ナルニア国物語／第1章：ライオンと魔女", revenue: "7.45億ドル (1,117.5億円)" },
        { rank: 139, title: "モンスターズ・ユニバーシティ", revenue: "7.44億ドル (1,115.3億円)" },
        { rank: 140, title: "ナタ～魔童降臨～", revenue: "7.43億ドル (1,114.1億円)" },
        { rank: 141, title: "マトリックス リローデッド", revenue: "7.39億ドル (1,107.9億円)" },
        { rank: 142, title: "カールじいさんの空飛ぶ家", revenue: "7.35億ドル (1,102.7億円)" },
        { rank: 143, title: "ワイルド・スピード／ジェットブレイク", revenue: "7.26億ドル (1,089.3億円)" },
        { rank: 144, title: "劇場版「鬼滅の刃」無限城編 第一章 猗窩座再来", revenue: "7.24億ドル (1,086.4億円)" },
        { rank: 145, title: "ゼロ・グラビティ", revenue: "7.23億ドル (1,084.8億円)" },
        { rank: 146, title: "ライオン・キング：ムファサ", revenue: "7.23億ドル (1,083.9億円)" },
        { rank: 147, title: "IT／イット “それ”が見えたら、終わり。", revenue: "7.20億ドル (1,079.6億円)" },
        { rank: 148, title: "デューン 砂の惑星PART2", revenue: "7.15億ドル (1,072.3億円)" },
        { rank: 149, title: "キャプテン・アメリカ／ウィンター・ソルジャー", revenue: "7.15億ドル (1,072.1億円)" },
        { rank: 150, title: "トワイライト・サーガ／ブレイキング・ドーン Part 1", revenue: "7.12億ドル (1,068.3億円)" },
        { rank: 151, title: "猿の惑星：新世紀", revenue: "7.11億ドル (1,066.0億円)" },
        { rank: 152, title: "ニュームーン／トワイライト・サーガ", revenue: "7.10億ドル (1,064.7億円)" },
        { rank: 153, title: "トランスフォーマー", revenue: "7.10億ドル (1,064.6億円)" },
        { rank: 154, title: "アメイジング・スパイダーマン2", revenue: "7.09億ドル (1,063.4億円)" },
        { rank: 155, title: "ワイルド・スピード／ファイヤーブースト", revenue: "7.05億ドル (1,057.1億円)" },
        { rank: 156, title: "エクリプス／トワイライト・サーガ", revenue: "6.98億ドル (1,047.7億円)" },
        { rank: 157, title: "ミッション：インポッシブル／ゴースト・プロトコル", revenue: "6.95億ドル (1,042.1億円)" },
        { rank: 158, title: "ハンガー・ゲーム", revenue: "6.94億ドル (1,041.0億円)" },
        { rank: 159, title: "スパイダーマン：アクロス・ザ・スパイダーバース", revenue: "6.91億ドル (1,036.3億円)" },
        { rank: 160, title: "モアナと伝説の海", revenue: "6.91億ドル (1,036.3億円)" },
        { rank: 161, title: "唐人街探偵 東京MISSION", revenue: "6.86億ドル (1,029.4億円)" },
        { rank: 162, title: "ミッション：インポッシブル／ローグ・ネイション", revenue: "6.83億ドル (1,024.1億円)" },
        { rank: 163, title: "フォレスト・ガンプ／一期一会", revenue: "6.77億ドル (1,016.1億円)" },
        { rank: 164, title: "ドクター・ストレンジ", revenue: "6.76億ドル (1,014.5億円)" },
        { rank: 165, title: "满江红", revenue: "6.74億ドル (1,010.3億円)" },
        { rank: 166, title: "シックス・センス", revenue: "6.73億ドル (1,009.2億円)" },
        { rank: 167, title: "マン・オブ・スティール", revenue: "6.68億ドル (1,002.1億円)" },
        { rank: 168, title: "カンフー・パンダ２", revenue: "6.66億ドル (998.5億円)" },
        { rank: 169, title: "ジャスティス・リーグ", revenue: "6.61億ドル (992.0億円)" },
        { rank: 170, title: "アイス・エイジ2", revenue: "6.61億ドル (991.5億円)" },
        { rank: 171, title: "ベイマックス", revenue: "6.58億ドル (986.8億円)" },
        { rank: 172, title: "パイレーツ・オブ・カリビアン／呪われた海賊たち", revenue: "6.55億ドル (982.5億円)" },
        { rank: 173, title: "ファンタスティック・ビーストと黒い魔法使いの誕生", revenue: "6.55億ドル (982.4億円)" },
        { rank: 174, title: "メン・イン・ブラック 3", revenue: "6.54億ドル (981.3億円)" },
        { rank: 175, title: "ハンガー・ゲーム FINAL：レボリューション", revenue: "6.53億ドル (980.1億円)" },
        { rank: 176, title: "スター・ウォーズ エピソード２／クローンの攻撃", revenue: "6.49億ドル (974.1億円)" },
        { rank: 177, title: "マイティ・ソー／ダーク・ワールド", revenue: "6.45億ドル (967.2億円)" },
        { rank: 178, title: "ヒックとドラゴン", revenue: "6.36億ドル (954.5億円)" },
        { rank: 179, title: "ウォンカとチョコレート工場のはじまり", revenue: "6.35億ドル (951.8億円)" },
        { rank: 180, title: "SING／シング", revenue: "6.34億ドル (951.2億円)" },
        { rank: 181, title: "カンフー・パンダ", revenue: "6.32億ドル (948.1億円)" },
        { rank: 182, title: "F1／エフワン", revenue: "6.32億ドル (947.4億円)" },
        { rank: 183, title: "Mr.インクレディブル", revenue: "6.31億ドル (947.2億円)" },
        { rank: 184, title: "オデッセイ", revenue: "6.31億ドル (946.6億円)" },
        { rank: 185, title: "ハンコック", revenue: "6.29億ドル (944.1億円)" },
        { rank: 186, title: "ワイルド・スピード MEGA MAX", revenue: "6.26億ドル (939.2億円)" },
        { rank: 187, title: "アイアンマン2", revenue: "6.24億ドル (935.9億円)" },
        { rank: 188, title: "レミーのおいしいレストラン", revenue: "6.24億ドル (935.6億円)" },
        { rank: 189, title: "アントマン&ワスプ", revenue: "6.23億ドル (934.0億円)" },
        { rank: 190, title: "ヒックとドラゴン2", revenue: "6.22億ドル (932.3億円)" },
        { rank: 191, title: "LOGAN／ローガン", revenue: "6.19億ドル (928.5億円)" },
        { rank: 192, title: "ロスト・ワールド／ジュラシック・パーク", revenue: "6.19億ドル (928.0億円)" },
        { rank: 193, title: "スーパーマン", revenue: "6.17億ドル (925.2億円)" },
        { rank: 194, title: "パッション", revenue: "6.10億ドル (915.1億円)" },
        { rank: 195, title: "マンマ・ミーア！", revenue: "6.10億ドル (914.8億円)" },
        { rank: 196, title: "ライフ・オブ・パイ／トラと漂流した227日", revenue: "6.09億ドル (913.5億円)" },
        { rank: 197, title: "レディ・プレイヤー1", revenue: "6.07億ドル (910.9億円)" },
        { rank: 198, title: "トランスフォーマー／最後の騎士王", revenue: "6.05億ドル (908.1億円)" },
        { rank: 199, title: "マダガスカル2", revenue: "6.04億ドル (905.9億円)" },
        { rank: 200, title: "宇宙戦争", revenue: "6.04億ドル (905.8億円)" }
    ];
}
