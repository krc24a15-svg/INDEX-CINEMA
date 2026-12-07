const API_KEY = "REMOVED_API_KEY";
const BASE_URL = "https://api.themoviedb.org/3";

// 選択されたジャンルを保持する配列 (オブジェクト: {id, name})
let selectedGenres = [];

async function loadGenres() {
  try {
    const res = await fetch(
      `${BASE_URL}/genre/movie/list?api_key=${API_KEY}&language=ja-JP`
    );
    const data = await res.json();

    const genreList = document.getElementById("genreList");
    if (!genreList) return;
    genreList.innerHTML = "";

    // あいうえお順（日本語名でソートするために一時変換してソート）
    const genresWithDisplay = data.genres.map(g => ({
      ...g,
      displayName: changename(g.name)
    })).sort((a, b) => a.displayName.localeCompare(b.displayName, "ja"));

    genresWithDisplay.forEach(genre => {
      const li = document.createElement("li");
      // ボタンに data-id と data-name を持たせる
      // type="button" を明示してフォーム送信などを防ぐ
      li.innerHTML = `<p><button type="button" class="genre-but" data-id="${genre.id}" data-name="${genre.displayName}" onclick="toggleGenre(this)">${genre.displayName}</button></p>`;
      genreList.appendChild(li);
    });

    updateButtonStyles();
  } catch (e) {
    console.error("Genre load error:", e);
  }
}

// ジャンル名変換関数 (detail.jsと共通化推奨だが、現状は個別定義)
function changename(name) {
  const mapping = {
    'サイエンスフィクション': 'SF',
    '西洋': '西部劇',
    '履歴': '歴史',
    '謎': 'ミステリー',
    '冒険': 'アドベンチャー',
    '空想': 'ファンタジー'
  };
  return mapping[name] || name;
}

// ジャンル選択/解除のトグル処理
function toggleGenre(btn) {
  const id = btn.dataset.id;
  const name = btn.dataset.name;

  // 既に選択済みかチェック
  const index = selectedGenres.findIndex(g => g.id === id);

  if (index !== -1) {
    // 選択済みなら削除（解除）
    selectedGenres.splice(index, 1);
  } else {
    // 未選択なら追加（ただし最大3つまで）
    if (selectedGenres.length >= 3) {
      alert("ジャンルは最大3つまで選択できます");
      return;
    }
    selectedGenres.push({ id, name });
  }

  updateButtonStyles();
  updateSearchMessage();
}

// ボタンの見た目更新
function updateButtonStyles() {
  const buttons = document.querySelectorAll('.genre-but');
  buttons.forEach(btn => {
    const id = btn.dataset.id;
    const isSelected = selectedGenres.some(g => g.id === id);
    if (isSelected) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

// メッセージ更新：「○○・×× で検索します」
function updateSearchMessage() {
  const kenList1 = document.getElementById("kensaku1");
  if (!kenList1) return;

  if (selectedGenres.length === 0) {
    kenList1.textContent = "";
  } else {
    const names = selectedGenres.map(g => g.name).join(" ・ ");
    kenList1.textContent = `${names} で検索します`;
  }
}

// 検索実行
function mixsearch() {
  if (selectedGenres.length === 0) {
    alert("ジャンルが一つも選択されていません");
    return;
  }

  // クエリパラメータ生成
  const params = new URLSearchParams();

  selectedGenres.forEach((g, index) => {
    // 最初の1つは genreId, genreName
    // 2つ目以降は genreId2, genreName2, genreId3, genreName3
    const suffix = index === 0 ? '' : (index + 1);
    params.set(`genreId${suffix}`, g.id);
    params.set(`genreName${suffix}`, g.name);
  });

  window.location.href = `genre-movies.php?${params.toString()}`;
}

loadGenres();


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

