import { tamesi } from "./foryou.js";


// 要素取得とイベントリスナー設定をDOMContentLoaded内で行う
// 要素取得とイベントリスナー設定をDOMContentLoaded内で行う
document.addEventListener("DOMContentLoaded", () => {
  const searchBtn = document.getElementById("searchBtn");
  const searchInput = document.getElementById("searchInput");

  // オートコンプリート用のボックスを作成
  let suggestBox = document.createElement("div");
  suggestBox.className = "suggest-box";
  if (searchInput) {
    searchInput.parentNode.style.position = "relative"; // 親要素をrelativeに
    searchInput.parentNode.appendChild(suggestBox);
  }

  let debounceTimer;

  if (searchBtn && searchInput) {
    // 通常検索
    searchBtn.addEventListener("click", () => {
      const query = searchInput.value;
      if (!query) return alert("検索ワードを入力してね");
      location.href = `search.php?q=${encodeURIComponent(query)}`;
    });

    // オートコンプリート (リアルタイム検索)
    searchInput.addEventListener("input", (e) => {
      const query = e.target.value.trim();
      clearTimeout(debounceTimer);

      if (query.length === 0) {
        suggestBox.innerHTML = "";
        suggestBox.style.display = "none";
        return;
      }

      // 300ms待ってからAPI検索 (負荷軽減)
      debounceTimer = setTimeout(async () => {
        try {
          // 言語設定の取得
          const storedLang = localStorage.getItem('appLang');
          const apiLang = storedLang === 'en' ? 'en-US' : 'ja-JP';

          let res = await fetch(`api/tmdb.php?path=/search/movie&language=${apiLang}&query=${encodeURIComponent(query)}`);
          let data = await res.json();

          // 🔹 ひらがな → カタカナ変換して再検索（ヒットしなかった場合）
          if (!data.results || data.results.length === 0) {
            const kataQuery = hiraToKata(query);
            if (kataQuery !== query) {
              res = await fetch(`api/tmdb.php?path=/search/movie&language=${apiLang}&query=${encodeURIComponent(kataQuery)}`);
              data = await res.json();
            }
          }

          if (!data.results || data.results.length === 0) {
            suggestBox.innerHTML = "<div class='suggest-item'>見つかりませんでした</div>";
            suggestBox.style.display = "block";
            return;
          }

          // 上位5件を表示
          const suggestions = data.results.slice(0, 5).map(movie => {
            const date = movie.release_date ? movie.release_date.split("-")[0] : "不明";
            const poster = movie.poster_path ? `https://image.tmdb.org/t/p/w92${movie.poster_path}` : "images/no-image.png"; // 画像がない場合の処理も必要だが一旦これ(後でCSSで隠すなど)
            return `
                        <div class="suggest-item" data-id="${movie.id}">
                            <div class="suggest-img" style="background-image: url('${poster}')"></div>
                            <div class="suggest-info">
                                <div class="suggest-title">${escapeHtml(movie.title)}</div>
                                <div class="suggest-year">${date}</div>
                            </div>
                        </div>`;
          }).join("");

          suggestBox.innerHTML = suggestions;
          suggestBox.style.display = "block";

          // クリックイベント設定
          document.querySelectorAll(".suggest-item").forEach(item => {
            item.addEventListener("click", () => {
              const id = item.dataset.id;
              if (id) location.href = `detail.php?id=${id}`;
            });
          });

        } catch (err) {
          console.error("Suggest Error:", err);
        }
      }, 300);
    });

    // フォーカスが外れたら少し遅れて消す（クリック判定のため）
    searchInput.addEventListener("blur", () => {
      setTimeout(() => {
        suggestBox.style.display = "none";
      }, 200);
    });

    searchInput.addEventListener("focus", () => {
      if (searchInput.value.trim().length > 0 && suggestBox.innerHTML !== "") {
        suggestBox.style.display = "block";
      }
    });
  }

  // Welcome Search (Hero Section)
  const welcomeSearchBtn = document.getElementById("welcomeSearchBtn");
  const welcomeSearchInput = document.getElementById("welcomeSearchInput");

  if (welcomeSearchBtn && welcomeSearchInput) {
    welcomeSearchBtn.addEventListener("click", () => {
      const query = welcomeSearchInput.value;
      if (!query) return;
      location.href = `search.php?q=${encodeURIComponent(query)}`;
    });

    welcomeSearchInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        welcomeSearchBtn.click();
      }
    });
  }

  updatePageText();
});




// 🔥 カードクリックで映画詳細を取得
document.addEventListener("click", function (e) {
  const card = e.target.closest(".movie-card");
  if (!card) return;

  const movieId = card.dataset.id;
  window.location.href = `detail.php?id=${movieId}`;
});



// ==============================
// ホーム画面用 映画取得
// ==============================

// 🎥 上映中映画 (Home用)
async function loadHomeNowPlaying() {
  const container = document.getElementById("nowPlaying");
  if (container) {
    container.innerHTML = '<p style="color:#fff; text-align:center;">読み込み中...</p>';
  }

  // now_playing.js からの上位リスト (Home用に20件抜粋)
  const customTitles = [
    "機動戦士ガンダム 閃光のハサウェイ",
    "劇場版「鬼滅の刃」無限城編 第一章 猗窩座再来",
    "進撃の巨人 THE LAST ATTACK",
    "ズートピア2",
    "アバター：ファイヤー・アンド・アッシュ",
    "映画ヒプノシスマイク",
    "チェンソーマン レゼ篇",
    "映画ラストマン FIRST LOVE",
    "劇場版「緊急取調室 THE FINAL」",
    "有吉の壁 劇場版アドリブ大河 ～面白城の18人～",
    "国宝",
    "新解釈・幕末伝",
    "爆弾",
    "クスノキの番人",
    "ほどなく、お別れです",
    "劇場版『涼宮ハルヒの消失』リバイバル上映",
    "パプリカ 4Kリマスター版",
    "ガールズ＆パンツァー もっとらぶらぶ作戦です！ 第2幕",
    "JO1DER SHOW 2025"
  ];



  try {
    const storedLang = localStorage.getItem('appLang') || 'ja';

    // Parallel search with hardcoded ja-JP to match now_playing.js behavior
    const searchPromises = customTitles.map(async (title) => {
      try {
        const searchUrl = `api/tmdb.php?path=/search/movie&language=ja-JP&query=${encodeURIComponent(title)}&page=1`;
        const res = await fetch(searchUrl);
        const data = await res.json();
        if (data.results && data.results.length > 0) {
          return data.results[0];
        }
      } catch (e) {
        console.error(`Failed to fetch ${title}`, e);
      }
      return null;
    });

    const results = await Promise.all(searchPromises);
    let allResults = results.filter(m => m !== null);

    const [favorites, watchLater] = await Promise.all([getUserFavorites(), getUserWatchLater()]);
    // skipSort=true to maintain the custom list order
    displayHomeMovies(allResults, "nowPlaying", favorites, watchLater, true);

  } catch (e) {
    console.error("Home Now Playing Error:", e);
    if (container) container.innerHTML = '<p style="color:#fff; text-align:center;">エラーが発生しました。</p>';
  }
}

// 🔥 人気映画
async function loadPopularMovies() {
  const container = document.getElementById("popular");
  if (container) {
    container.innerHTML = '<p style="color:#fff; text-align:center;">読み込み中...</p>';
  }

  try {
    const storedLang = localStorage.getItem('appLang');
    const apiLang = storedLang === 'en' ? 'en-US' : 'ja-JP';

    // 判定が厳しい（ローカルDB依存）ため、TMDBの人気映画を直接取得するように変更
    const res = await fetch(`api/tmdb.php?path=/movie/popular&language=${apiLang}&page=1`);
    const data = await res.json();

    if (data.results && data.results.length > 0) {
      // 表示用にスコアを計算して付与
      data.results.forEach(m => {
        m.final_score = calcScore(m);
      });

      const [favorites, watchLater] = await Promise.all([getUserFavorites(), getUserWatchLater()]);
      displayHomeMovies(data.results, "popular", favorites, watchLater);
    } else {
      if (container) container.innerHTML = '<p style="color:#fff; text-align:center;">該当する作品がありません。</p>';
    }

  } catch (e) {
    console.error("Popular API Error:", e);
    if (container) container.innerHTML = '<p style="color:#fff; text-align:center;">読み込みエラーが発生しました。</p>';
  }
}

// 🆕 公開予定
async function loadUpcomingMovies() {
  const storedLang = localStorage.getItem('appLang');
  const apiLang = storedLang === 'en' ? 'en-US' : 'ja-JP';

  const res = await fetch(`api/tmdb.php?path=/movie/upcoming&language=${apiLang}&region=JP`);
  const data = await res.json();
  const [favorites, watchLater] = await Promise.all([getUserFavorites(), getUserWatchLater()]);
  displayHomeMovies(data.results, "upcoming", favorites, watchLater);
}

// ⭐ 高評価
async function loadTopRatedMovies() {
  const storedLang = localStorage.getItem('appLang');
  const apiLang = storedLang === 'en' ? 'en-US' : 'ja-JP';

  const res = await fetch(`api/tmdb.php?path=/movie/top_rated&language=${apiLang}`);
  const data = await res.json();
  const [favorites, watchLater] = await Promise.all([getUserFavorites(), getUserWatchLater()]);
  displayHomeMovies(data.results, "topRated", favorites, watchLater);
}

function calcScore(m) {
  let score = m.vote_average * Math.log10(m.vote_count + 1);

  if (m.vote_count >= 25000 && m.vote_average >= 8.0) score += 15;
  else if (m.vote_count >= 12000 && m.vote_average >= 7.3) score += 12;
  else if (m.vote_count >= 10000 && m.vote_average >= 7.0) score += 10;
  else if (m.vote_count >= 7500 && m.vote_average >= 7.0) score += 8;
  else if (m.vote_count >= 5000 && m.vote_average >= 8.0) score += 7;
  else if (m.vote_count >= 3000 && m.vote_average >= 8.0) score += 5;
  else score += 2; // other

  return score;
}

function isNowShowing(movie) {
  if (!movie.release_date) return false;

  const today = new Date();
  const releaseDate = new Date(movie.release_date);
  const diffDays = (today - releaseDate) / (1000 * 60 * 60 * 24);

  if (diffDays < 0) return false;

  // 基本上映期間
  if (diffDays <= 45) return true;

  // 延長上映（まあまあヒット）
  if (
    diffDays <= 75 &&
    (movie.vote_count >= 5000 || movie.popularity >= 50)
  ) return true;

  // ロングラン
  if (
    diffDays <= 120 &&
    movie.vote_count >= 12000 &&
    movie.vote_average >= 7.3 &&
    movie.popularity >= 60
  ) return true;

  // 化け物級（例：君の名は。系）
  if (
    diffDays > 120 &&
    movie.vote_count >= 25000 &&
    movie.vote_average >= 8.0 &&
    movie.popularity >= 80
  ) return true;

  return false;
}
function displayHomeMovies(movies, containerId, favorites = [], watchLater = [], skipSort = false) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = "";
  if (!movies || movies.length === 0) return;

  // 🔥 独自人気順 (skipSort=trueならサーバーソートを尊重)
  if (!skipSort) {
    movies.sort((a, b) => calcScore(b) - calcScore(a));
  }

  movies.slice(0, 20).forEach((movie, index) => {
    if (!movie.poster_path) return;

    const card = document.createElement("div");
    card.className = "movie-card";
    card.dataset.id = movie.id;
    const rank = index + 1;

    // 🎬 公開中バッジ
    // 🎬 公開中バッジ
    // 🎬 公開中バッジ
    let badgeHtml = '';
    // Homeの「上映中」セクションは無条件で付けたい場合はここを調整するが、
    // ユーザー要望の「now_playing.jsのリストにある場合」に統一するなら getMovieBadgeHtml を使う。
    // ただし、now_playing.jsでも「すべて公開中」として扱っているため、ここでも nowPlaying セクションだけ特別扱いするか、
    // あるいはリスト判定に任せるか。
    // homeのloadHomeNowPlayingはcustomTitlesを使っているので、getMovieBadgeHtmlでカバーされるはず。

    if (containerId === 'nowPlaying') {
      // homeのnowPlayingセクションは確実に「公開中」として表示したい（リストにあるものしか表示していないため）
      badgeHtml = '<div class="now-showing-badge">公開中</div>';
    } else if (containerId === 'upcoming') {
      // upcomingセクションの場合、自動判定でバッジがつかない場合（=今日以前の日付等）でも
      // 「公開予定」バッジを表示したい（ユーザーの期待として）。
      // もし自動判定で「公開中」や「公開予定」がつけばそれを優先。
      const autoBadge = getMovieBadgeHtml(movie);
      if (autoBadge) {
        badgeHtml = autoBadge;
      } else {
        // バッジがつかない → 公開済みだがリストにない、または今日。
        // セクション名に合わせて「公開予定」扱いにする
        badgeHtml = '<div class="upcoming-badge">公開予定</div>';
      }
    } else {
      badgeHtml = getMovieBadgeHtml(movie);
    }

    // ❤️ お気に入り判定
    if (favorites.includes(movie.id)) {
      card.classList.add('is-favorite');
    }

    // 🔖 Watch Later 判定
    if (watchLater.includes(movie.id)) {
      card.classList.add('is-watch-later');
    }

    const posterSrc = `https://image.tmdb.org/t/p/w300${movie.poster_path}`;

    // スコア表示
    let scoreHtml = '';
    if (containerId === 'nowPlaying') {
      // 上映中は日付を表示 (now_playing.js準拠)
      let dateStr = '不明';
      if (movie.release_date) {
        const d = new Date(movie.release_date);
        dateStr = `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
      }
      scoreHtml = `<p style="color:#00ff80; font-weight:700; font-size:0.9rem; margin:0;">📅 ${dateStr}</p>`;
    } else if (movie.final_score !== undefined) {
      const scoreVal = parseFloat(movie.final_score);
      if (!isNaN(scoreVal)) {
        // 画像のような収益表示風にするため、金色のテキストで表示
        scoreHtml = `<p class="movie-score">★ ${scoreVal.toFixed(2)}</p>`;
      }
    }

    // タイトルを画像の上にオーバーレイ表示${movie.title}
    const overlayTitleHTML = `<div class="movie-poster-title"></div>`;

    // <div class="rank-badge">${rank}</div>
    card.innerHTML = `
            
            ${badgeHtml}
            <div class="movie-poster-wrapper">
                <img src="${posterSrc}">
                ${overlayTitleHTML}
            </div>
            <div class="movie-info">
                <h3>${escapeHtml(movie.title)}</h3>
               
            </div>
        `;

    card.addEventListener("click", () => {
      location.href = `detail.php?id=${movie.id}`;
    });

    container.appendChild(card);
  });
}

async function loadMovieNews() {
  const newsList = document.querySelector(".news-list");
  if (!newsList) return;

  try {
    const res = await fetch("api/get_news.php");
    const data = await res.json();

    if (!data.articles || data.articles.length === 0) {
      newsList.innerHTML = "<p style='color: #cbd5e1; text-align: center;'>ニュース記事が見つかりませんでした。</p>";
      return;
    }

    const html = data.articles.map(article => {
      const img = safeUrl(article.urlToImage, 'https://placehold.co/300x200/222/eee?text=CINEMA+NEWS');
      const date = new Date(article.publishedAt).toLocaleDateString('ja-JP');

      // 文字数制限とタグ除去でレイアウト崩れを防止
      let desc = article.description || "";
      desc = desc.replace(/<[^>]*>?/gm, ''); // タグ除去
      if (desc.length > 80) {
        desc = desc.substring(0, 80) + "...";
      }

      return `
        <article class="news-card" data-url="${escapeHtml(safeUrl(article.url))}" style="cursor: pointer;">
            <img src="${escapeHtml(img)}" alt="news image" onerror="this.src='images/no-image.png'"> 
            <div class="news-text">
                <h3>${escapeHtml(article.title)}</h3>
                <p>${escapeHtml(desc)}</p>
                <div class="news-date">${date}</div>
            </div>
        </article>
      `;
    }).join("");

    newsList.innerHTML = html;
    newsList.querySelectorAll(".news-card[data-url]").forEach(card => {
      card.addEventListener("click", () => {
        if (card.dataset.url) window.open(card.dataset.url, "_blank", "noopener");
      });
    });

  } catch (e) {
    console.error("News Load Error:", e);
    newsList.innerHTML = "<p style='color: #cbd5e1; text-align: center;'>ニュースの取得に失敗しました。</p>";
  }
}


// あなたのお気に入り
// あなたのお気に入り
async function loadMyFavoriteMovies() {
  const section = document.getElementById("myFavoritesSection");
  if (!section) return;

  try {
    const res = await fetch("api/get_user_favorite_movies.php");
    const data = await res.json();
    console.log("Favorite API response:", data);

    if (data.logged_in) {
      section.style.display = "block";

      if (data.movies && data.movies.length > 0) {
        // IDを数値に変換して統一
        data.movies.forEach(m => m.id = parseInt(m.id));
        // 既存のお気に入りIDリストを取得
        const [favorites, watchLater] = await Promise.all([getUserFavorites(), getUserWatchLater()]);
        // 表示する映画自体がお気に入りの一覧なので、確実にハートをつけるためにIDをマージする
        const displayingIds = data.movies.map(m => m.id);
        const mergedFavorites = [...new Set([...favorites, ...displayingIds])];

        displayHomeMovies(data.movies, "myFavorites", mergedFavorites, watchLater);
      } else {
        document.getElementById("myFavorites").innerHTML = '<p style="color:#aaa; padding:10px;">お気に入りの映画はまだありません。</p>';
      }
    } else {
      // 未ログイン時も表示
      section.style.display = "block";
      document.getElementById("myFavorites").innerHTML = `
        <div style="text-align:center; padding:20px; color:#cbd5e1;">
          <p>ログインするとお気に入りの映画を保存できます。</p>
          <a href="login_register.php?mode=login" class="btn-login-prompt" style="display:inline-block; margin-top:10px; padding:8px 20px; background:transparent; border:1px solid #ff4081; color:#ff4081; border-radius:4px; text-decoration:none;">ログインして機能を使う</a>
        </div>`;
    }
  } catch (e) {
    console.error("My Favorites Load Error:", e);
    section.style.display = "none";
  }
}

// あなたの後で見る
async function loadMyWatchLaterMovies() {
  const section = document.getElementById("myWatchLaterSection");
  if (!section) return;

  try {
    const res = await fetch("api/get_user_watch_later_movies.php");
    const data = await res.json();

    if (data.logged_in) {
      section.style.display = "block";

      if (data.movies && data.movies.length > 0) {
        // IDを数値に変換して統一
        data.movies.forEach(m => m.id = parseInt(m.id));
        const [favorites, watchLater] = await Promise.all([getUserFavorites(), getUserWatchLater()]);
        displayHomeMovies(data.movies, "myWatchLater", favorites, watchLater);
      } else {
        document.getElementById("myWatchLater").innerHTML = '<p style="color:#aaa; padding:10px;">「後で見る」リストは空です。</p>';
      }
    } else {
      // 未ログイン時も表示
      section.style.display = "block";
      document.getElementById("myWatchLater").innerHTML = `
        <div style="text-align:center; padding:20px; color:#cbd5e1;">
          <p>ログインすると「後で見る」リストを活用できます。</p>
          <a href="login_register.php?mode=login" class="btn-login-prompt" style="display:inline-block; margin-top:10px; padding:8px 20px; background:transparent; border:1px solid #00f3ff; color:#00f3ff; border-radius:4px; text-decoration:none;">ログインして機能を使う</a>
        </div>`;
    }
  } catch (e) {
    console.error("My WatchLater Load Error:", e);
    section.style.display = "none";
  }
}

// 🎁 あなたへのおすすめ (ランダム)
// 🎁 あなたへのおすすめ (ログイン時: カテゴリ/履歴, 未ログイン: ランダム)
async function loadRecommendedMovies() {

  const section = document.getElementById("recommend");
  if (!section) return;

  const history = getCookie("history").filter(Boolean);

  // 🔵 履歴がある → tamesi適用
  if (history.length > 0) {

    try {
      console.log("tamesi 起動");

      // 既存レイアウト維持
      // section.innerHTML = `
      //   <ul id="foryou" class="movie-list"></ul>
      // `;

      await tamesi();   // ← ここが欲しかったやつ

      return;

    } catch (e) {
      console.error("tamesi failed", e);
    }
  }

  // 🟢 初回
  randomRecommendationFallback();
  const [favorites, watchLater] = await Promise.all([getUserFavorites(), getUserWatchLater()]);
  displayHomeMovies(recommendations, "recommend", favorites, watchLater);
}

async function randomRecommendationFallback() {
  // データ関数が存在するか確認 (recommendations_data.js)
  if (typeof getJpBoxRanking !== 'function' || typeof getWorldBoxRanking !== 'function') {
    console.warn("Recommendation data not loaded.");
    return;
  }

  const jp = getJpBoxRanking();
  const world = getWorldBoxRanking();

  // タイトルの重複を除外してリスト化
  const allTitles = new Set([
    ...jp.map(m => m.title),
    ...world.map(m => m.title)
  ]);
  const candidates = Array.from(allTitles);

  // シャッフル (Fisher-Yates)
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  // 上位15件を候補としてAPI検索 (ヒットしない場合も考慮して多めに)
  const targets = candidates.slice(0, 15);

  const storedLang = localStorage.getItem('appLang');
  const apiLang = storedLang === 'en' ? 'en-US' : 'ja-JP';

  const promises = targets.map(async (title) => {
    try {
      const url = `api/tmdb.php?path=/search/movie&language=${apiLang}&query=${encodeURIComponent(title)}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.results && data.results.length > 0) {
        return data.results[0]; // 最も関連性の高いものを採用
      }
    } catch (e) {
      console.error("Search failed for", title, e);
    }
    return null;
  });

  const results = await Promise.all(promises);

  // IDで重複排除 (表記ゆれで同じ映画がヒットした場合の対策)
  const uniqueMoviesMap = new Map();
  results.forEach(m => {
    if (m && !uniqueMoviesMap.has(m.id)) {
      uniqueMoviesMap.set(m.id, m);
    }
  });
  const movies = Array.from(uniqueMoviesMap.values());

  // 表示
  // 表示
  const [favorites, watchLater] = await Promise.all([getUserFavorites(), getUserWatchLater()]);
  displayHomeMovies(movies, "recommend", favorites, watchLater);
}

// 🛠 Helper: Get Cookie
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

loadHomeNowPlaying();
loadPopularMovies();
loadUpcomingMovies();
loadRecommendedMovies();
loadTopRatedMovies();
loadMyFavoriteMovies();
loadMyWatchLaterMovies();
loadMovieNews();







// 🛠 ヘルパー関数: ひらがな → カタカナ変換
function hiraToKata(str) {
  return str.replace(/[\u3041-\u3096]/g, function (match) {
    var chr = match.charCodeAt(0) + 0x60;
    return String.fromCharCode(chr);
  });
}

function updatePageText() {
  const storedLang = localStorage.getItem('appLang') || 'ja';

  const texts = {
    ja: {
      recommend: "🍀 あなたへのおすすめ",
      nowPlaying: "🎥 上映中映画",
      popular: "🔥 人気映画",
      upcoming: "🆕 公開予定映画",
      topRated: "⭐ 高評価映画",
      favorites: "💖 あなたのお気に入り",
      watchLater: "⏳ あなたの後で見る",
      news: "✨ 最新映画ニュース",
      newsDesc: "今週末公開の話題作や、映画祭で賞を受賞した作品など、映画界の最新トレンドをお届けします。お見逃しなく！"
    },
    en: {
      recommend: "🍀 Recommended for You",
      nowPlaying: "🎥 Now Showing",
      popular: "🔥 Popular Movies",
      upcoming: "🆕 Upcoming",
      topRated: "⭐ Top Rated",
      favorites: "💖 Your Favorites",
      watchLater: "⏳ Watch Later",
      news: "✨ Movie News",
      newsDesc: "Check out the latest trends in the movie world, including films releasing this weekend and award-winning works!"
    }
  };

  const t = texts[storedLang];

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  setText('heading-recommend', t.recommend);
  setText('heading-now-playing', t.nowPlaying);
  setText('heading-popular', t.popular);
  setText('heading-upcoming', t.upcoming);
  setText('heading-topRated', t.topRated);
  setText('heading-favorites', t.favorites);
  setText('heading-watchLater', t.watchLater);
  setText('heading-news', t.news);
  setText('heading-news-desc', t.newsDesc);
}
