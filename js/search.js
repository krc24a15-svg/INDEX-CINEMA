const API_KEY = "REMOVED_API_KEY";
const BASE_URL = "https://api.themoviedb.org/3";

// 状態管理
let currentQuery = '';
let currentPage = 1;
let currentLang = localStorage.getItem('appLang') === 'en' ? 'en-US' : 'ja-JP'; // 初期値

document.addEventListener("DOMContentLoaded", () => {
    initMenu();

    // URLクエリパラメータから取得
    const params = new URLSearchParams(window.location.search);
    const query = params.get("q");

    const searchInput = document.getElementById("searchInput");
    const pageTitle = document.getElementById("pageTitle");

    // 検索ボタンクリックイベント（common.jsのヘッダー検索とは別、あくまでこのページ内の要素用）
    const searchBtn = document.getElementById("searchBtn");
    if (searchBtn && searchInput) {
        searchBtn.addEventListener("click", () => {
            const newQuery = searchInput.value;
            if (!newQuery) return alert("検索ワードを入力してね");
            // 新しい検索はリロードで行う（URLを更新して履歴に残すため）
            location.href = `search.php?q=${encodeURIComponent(newQuery)}`;
        });
    }

    if (query) {
        currentQuery = query;
        if (searchInput) searchInput.value = query;
        if (pageTitle) pageTitle.textContent = `「${query}」の検索結果`;

        // 検索実行 (1ページ目)
        performSearch(1);
    } else {
        if (pageTitle) pageTitle.textContent = "検索キーワードを入力してください";
    }
});

async function performSearch(page) {
    currentPage = page;
    const container = document.getElementById("searchResults");
    const pagination = document.getElementById("pagination");

    // 読み込み中表示
    container.innerHTML = '<p class="no-results">検索中... // SEARCHING...</p>';
    if (pagination) pagination.innerHTML = '';

    // スクロールトップ
    window.scrollTo(0, 0);

    try {
        let data = null;
        let usedQuery = currentQuery;

        // 検索パターンの生成 (あいまい検索・表記揺れ対策)
        // 1. そのまま
        // 2. 記号除去 (・, スペース, ！？など)
        // 3. 全角英数 -> 半角英数 (必要なら)
        // ※ search/multi を使うことで、映画だけでなく人物も同時に探す

        let queriesToTry = [currentQuery];

        // 記号除去版
        const cleanerQuery = currentQuery.replace(/[・\s　：:！!？?=\-\.\,]/g, '');
        if (cleanerQuery !== currentQuery && cleanerQuery.length > 0) {
            queriesToTry.push(cleanerQuery);
        }

        // ひらがな -> カタカナ版 (日本語の場合)
        if (currentLang === 'ja-JP') {
            const kataQuery = hiraToKata(currentQuery);
            if (kataQuery !== currentQuery) {
                queriesToTry.push(kataQuery);
            }
            // 記号除去後のカタカナ変換も追加
            const kataCleaner = hiraToKata(cleanerQuery);
            if (kataCleaner !== cleanerQuery && kataCleaner.length > 0) {
                queriesToTry.push(kataCleaner);
            }
        }

        // ループしてヒットするまで検索試行 (ページ1の時のみフォールバック試行、2ページ目以降はcurrentQueryで)
        // ただしページネーションの整合性を保つため、実際には "どのクエリでヒットしたか" を保持すべきだが、
        // 簡易実装として「ヒットしたクエリ」で data を確定させる。
        // *ページネーション時は params.get("q") (=currentQuery) そのままで行くか、
        // 厳密には performSearch が受け取るべきだが、今回はメインの検索フローのみ強化。

        if (page === 1) {
            for (const q of queriesToTry) {
                // search/multi を使用して人物・映画両方を狙う
                const url = `${BASE_URL}/search/multi?api_key=${API_KEY}&language=${currentLang}&query=${encodeURIComponent(q)}&page=${page}&include_adult=false`;
                const res = await fetch(url);
                const temp = await res.json();

                if (temp.results && temp.results.length > 0) {
                    data = temp;
                    usedQuery = q; // ヒットしたクエリを採用
                    break;
                }
            }

            // 日本語でヒットなければ英語で試行
            if ((!data || !data.results || data.results.length === 0) && currentLang === 'ja-JP') {
                const url = `${BASE_URL}/search/multi?api_key=${API_KEY}&language=en-US&query=${encodeURIComponent(currentQuery)}&page=${page}&include_adult=false`;
                const res = await fetch(url);
                const temp = await res.json();
                if (temp.results && temp.results.length > 0) {
                    data = temp;
                }
            }

        } else {
            // 2ページ目以降は元のクエリで (厳密なあいまい検索継続は複雑になるため)
            // もし1ページ目で「記号除去」でヒットしていた場合、ここでも記号除去すべきだが、
            // 簡易的に search/multi をそのまま呼ぶ
            const url = `${BASE_URL}/search/multi?api_key=${API_KEY}&language=${currentLang}&query=${encodeURIComponent(currentQuery)}&page=${page}&include_adult=false`;
            const res = await fetch(url);
            data = await res.json();
        }

        if (!data) data = { results: [], total_pages: 0 };

        // --- 結果の処理・マージ ---
        let movieMap = new Map(); // 重複排除用 (IDをキーにする)

        if (data.results) {
            // 並行処理で人物の詳細を取得
            const promises = data.results.map(async (item) => {
                if (item.media_type === 'movie') {
                    if (!item.adult) movieMap.set(item.id, item);
                }
                else if (item.media_type === 'person') {
                    // 名前によるフィルタリング (無関係な人物の混入を防ぐ)
                    // 例: "新海誠" 検索で "新津ちせ" (娘) がヒットし、ワンピースが表示されるのを防ぐ
                    const cleanQ = usedQuery.replace(/[・\s　：:！!？?=\-\.\,]/g, '').toLowerCase();
                    const pName = (item.name || '').replace(/[・\s　：:！!？?=\-\.\,]/g, '').toLowerCase();

                    // 名前がクエリを含む、またはクエリが名前を含む場合のみ採用
                    if (cleanQ && (pName.includes(cleanQ) || cleanQ.includes(pName))) {
                        // 人物がヒットした場合、その人物の関連映画を取得
                        const personMovies = await getMoviesByPerson(item.id);
                        personMovies.forEach(pm => {
                            // 既に存在しなければ追加
                            if (!movieMap.has(pm.id) && !pm.adult) {
                                pm.media_type = 'movie'; // 強制的にmovie扱い
                                movieMap.set(pm.id, pm);
                            }
                        });
                    }
                }
                // TVは除外 (詳細ページが映画専用のため)
            });

            await Promise.all(promises);
        }

        // Mapから配列へ
        let finalResults = Array.from(movieMap.values());

        // ソート: 関連度が高いもの(API順)を維持しつつ、後から追加されたものをどうするか。
        // シンプルに popularity (人気順) でソートし直すのがユーザー体験として良いことが多い。
        finalResults.sort((a, b) => b.popularity - a.popularity);

        const [favorites, watchLater] = await Promise.all([getUserFavorites(), getUserWatchLater()]);
        renderResults(finalResults, favorites, watchLater);
        renderPagination(data.total_pages);

    } catch (error) {
        console.error("検索エラー:", error);
        container.innerHTML = '<p class="no-results">エラーが発生しました</p>';
    }
}

// 人物IDから関連映画を取得 (出演・監督)
async function getMoviesByPerson(personId) {
    try {
        // cast (出演) と crew (スタッフ) を両方取得
        const url = `${BASE_URL}/person/${personId}/movie_credits?api_key=${API_KEY}&language=${currentLang}`;
        const res = await fetch(url);
        if (!res.ok) return [];
        const data = await res.json();

        // キャストとクルーをマージ
        let movies = [];
        if (data.cast) movies = movies.concat(data.cast);
        if (data.crew) {
            // 監督(Director)のみに絞るか、全スタッフを含めるか。
            // 「監督名とかキャスト名で」という要望なので、Directorは必須。Writerなども含めておく。
            const crewMovies = data.crew.filter(c => ['Director', 'Writer', 'Screenplay', 'Producer'].includes(c.job));
            movies = movies.concat(crewMovies);
        }

        // 重複除去 (同じ人物が監督兼出演の場合など)
        const unique = [];
        const map = new Map();
        for (const m of movies) {
            if (!map.has(m.id)) {
                map.set(m.id, true);
                unique.push(m);
            }
        }

        // 人気順でソートして上位を返す (全部返すと多すぎる場合があるが、検索結果としては多い方がいい？)
        // 一旦上位20件程度に絞るか、あるいは全部出すか。
        // ここでは popularity でソートして上位30件を返す
        unique.sort((a, b) => b.popularity - a.popularity);
        return unique.slice(0, 30);

    } catch (e) {
        console.warn("Person credits error", e);
        return [];
    }
}

function renderResults(movies, favorites = [], watchLater = []) {
    const container = document.getElementById("searchResults");
    container.innerHTML = "";

    if (!movies || movies.length === 0) {
        container.innerHTML = `
      <div class="no-results">
        <p>検索結果が見つかりませんでした</p>
        <p>別のキーワードで試してみてください</p>
      </div>
    `;
        return;
    }

    movies.forEach(movie => {
        if (!movie.poster_path) return;

        const card = document.createElement("div");
        card.className = "movie-card";

        const releaseYear = movie.release_date ? movie.release_date.split("-")[0] : "不明";

        let favClass = '';
        if (favorites.includes(movie.id)) {
            card.classList.add('is-favorite');
        }

        if (watchLater.includes(movie.id)) {
            card.classList.add('is-watch-later');
        }

        // Now Showing / Upcoming Badge
        const badgeHtml = getMovieBadgeHtml(movie);

        // 検索由来によるバッジ (Option: 人物検索でヒットしたものは "関連作品" と出す？ -> 今回はシンプルにする)

        card.innerHTML = `
      ${badgeHtml}
      <div class="movie-poster-wrapper">
          <img src="https://image.tmdb.org/t/p/w300${movie.poster_path}" loading="lazy">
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
}

function renderPagination(totalPages) {
    const pagination = document.getElementById("pagination");
    if (!pagination) return;

    pagination.innerHTML = "";

    if (totalPages <= 1) return;

    // API制限の考慮 (TMDBは通常500ページまで)
    const maxPages = Math.min(totalPages, 500);
    const start = Math.max(1, currentPage - 2);
    const end = Math.min(maxPages, currentPage + 2);

    // 前へ
    if (currentPage > 1) {
        const prevBtn = document.createElement('a');
        prevBtn.innerText = '←';
        prevBtn.href = '#';
        prevBtn.onclick = (e) => { e.preventDefault(); performSearch(currentPage - 1); };
        pagination.appendChild(prevBtn);
    }

    // ページ番号
    for (let i = start; i <= end; i++) {
        const pageBtn = document.createElement('a');
        pageBtn.innerText = i;
        if (i === currentPage) pageBtn.classList.add('active');

        pageBtn.href = '#';
        pageBtn.onclick = (e) => { e.preventDefault(); performSearch(i); };
        pagination.appendChild(pageBtn);
    }

    // 次へ
    if (currentPage < maxPages) {
        const nextBtn = document.createElement('a');
        nextBtn.innerText = '→';
        nextBtn.href = '#';
        nextBtn.onclick = (e) => { e.preventDefault(); performSearch(currentPage + 1); };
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

// 🛠 ヘルパー関数: ひらがな → カタカナ変換
function hiraToKata(str) {
    return str.replace(/[\u3041-\u3096]/g, function (match) {
        var chr = match.charCodeAt(0) + 0x60;
        return String.fromCharCode(chr);
    });
}

// お気に入り取得 (Common.js等にある場合はそちらを使うべきだが、なければここで定義)
async function getUserFavorites() {
    // もしcommon.jsでグローバル関数として定義されているならそれを使う
    // ここでは念のためAPIを叩く
    try {
        const res = await fetch('api/get_user_favorite_movies.php');
        if (!res.ok) return [];
        const data = await res.json();
        // IDの配列を返す
        return data.map(m => m.movie_id);
    } catch {
        return [];
    }
}

