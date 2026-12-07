document.addEventListener("DOMContentLoaded", () => {
    // FontAwesome読み込み (SNSアイコン用)
    const faLink = document.createElement("link");
    faLink.rel = "stylesheet";
    faLink.href = "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css";
    document.head.appendChild(faLink);

    // ドロップダウン用CSS読み込み
    const ddLink = document.createElement("link");
    ddLink.rel = "stylesheet";
    ddLink.href = "css/user_dropdown.css?v=" + new Date().getTime();
    document.head.appendChild(ddLink);
    // 既存のヘッダーやメニューがあれば削除（移行期間用）
    const oldHeader = document.querySelector("header");
    if (oldHeader) oldHeader.remove();
    // フッター削除（重複防止）
    const oldFooter = document.querySelector("footer");
    if (oldFooter) oldFooter.remove();

    // 言語設定の読み込み
    const currentLang = localStorage.getItem('appLang') || 'ja';
    const isEn = currentLang === 'en';

    // 翻訳データ
    const texts = {
        ja: {
            // Header
            searchPlaceholder: "映画タイトルを検索…",
            searchBtn: "検索",
            categoryBtn: "カテゴリから検索",
            login: "ログイン",
            menu: {
                home: "ホーム",
                nowPlaying: "上映中映画",
                ranking: "映画ランキング",
                upcoming: "公開予定映画",
                year: "公開年別映画",
                foreign: "海外映画",
                theaters: "映画館一覧",
                favorites: "お気に入り",
                watchLater: "後で見る"
            },
            userMenu: {
                profile: "アカウント情報",
                edit: "アカウント編集",
                delete: "アカウント削除",
                logout: "ログアウト"
            },
            // Footer
            terms: "利用規約",
            privacy: "プライバシーポリシー",
            legal: "特定商取引法に基づく表記",
            contact: "お問い合わせ",
            rights: "© 2026 INDEX CINEMA. All Rights Reserved."
        },
        en: {
            // Header
            searchPlaceholder: "Search movies...",
            searchBtn: "Search",
            categoryBtn: "Categories",
            login: "Login",
            menu: {
                home: "Home",
                nowPlaying: "Now Playing",
                ranking: "Ranking",
                upcoming: "Upcoming",
                year: "By Year",
                foreign: "International",
                theaters: "Theaters",
                favorites: "Favorites",
                watchLater: "Watch Later"
            },
            userMenu: {
                profile: "Profile",
                edit: "Edit Profile",
                delete: "Delete Account",
                logout: "Logout"
            },
            // Footer
            terms: "Terms of Service",
            privacy: "Privacy Policy",
            legal: "Legal Notice",
            contact: "Contact Us",
            rights: "© 2026 INDEX CINEMA. All Rights Reserved."
        }
    };
    const t = texts[currentLang];

    // 共通ヘッダー・メニュー・オーバーレイのHTML
    const headerHTML = `
    <style>
        .sns-links-container {
            display: flex;
            justify-content: center;
            align-items: center;
            gap: 24px;
            margin-top: 30px;
            padding-bottom: 20px;
        }
        .sns-link {
            color: #ccc;
            font-size: 28px;
            text-decoration: none;
            transition: all 0.3s ease;
        }
        .sns-link:hover {
            color: #fff;
            transform: scale(1.1);
        }
        .sns-link i.fa-x-twitter:hover { color: #fff; text-shadow: 0 0 10px rgba(255,255,255,0.8); }
        .sns-link i.fa-instagram:hover { color: #d62976; text-shadow: 0 0 10px rgba(214,41,118,0.8); }
        .sns-link i.fa-facebook:hover { color: #1877f2; text-shadow: 0 0 10px rgba(24,119,242,0.8); }
        .sns-link i.fa-line:hover { color: #00c300; text-shadow: 0 0 10px rgba(0,195,0,0.8); }

        /* 検索ボックスとボタンをくっつけるスタイル */
        .search-container {
            display: flex;
            align-items: stretch; /* 上下いっぱいに広げる */
            position: relative;
            background: rgba(15, 23, 42, 0.6);
            border: 1px solid #334155;
            border-radius: 4px;
            overflow: visible;
            height: 40px; /* 高さを固定して合わせる */
        }
        .search-container:focus-within {
            border-color: #00f3ff;
            background: rgba(0, 0, 0, 0.8);
            box-shadow: 0 0 15px rgba(0, 243, 255, 0.2);
        }
        .search-input {
            width: 300px;
            height: 100%; /* 高さを親に合わせる */
            padding: 0 15px; /* 上下パディングを削除し、行高で調整 */
            background: transparent;
            border: none;
            color: #fff;
            outline: none;
            font-family: inherit;
            font-size: 16px;
            line-height: 38px; /* コンテナ高さ-ボーダー(2px)に合わせる */
        }
        .search-btn {
            border: none;
            background: transparent;
            color: #00f3ff;
            cursor: pointer;
            padding: 0 20px;
            font-size: 1.2rem;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100%; /* 高さを親に合わせる */
            border-left: 1px solid #334155;
            transition: 0.3s;
            margin: 0; /* マージンリセット */
        }
        .search-btn:hover {
            background: rgba(0, 243, 255, 0.1);
            text-shadow: 0 0 5px #00f3ff;
        }
        /* Suggest box positioning adjustment */
        .suggest-box {
            top: 100%;
            left: 0;
            width: 100%;
            border-top: none;
        }

        /* 言語切り替えスイッチ */
        .lang-switch {
            display: flex;
            border: 1px solid #ccc;
            border-radius: 4px;
            overflow: hidden;
            margin-left: 20px;
            height: 38px;
        }
        .lang-btn {
            border: none;
            padding: 0 15px;
            cursor: pointer;
            font-size: 14px;
            font-weight: bold;
            background: rgba(0, 0, 0, 0.5);
            color: #ccc;
            transition: all 0.3s;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .lang-btn.active {
            background: #fff;
            color: #000;
        }
        .lang-btn:hover:not(.active) {
            background: rgba(255, 255, 255, 0.2);
            color: #fff;
        }
    </style>
    <header class="header">
        <div class="header-left">
            <button id="menuButton" class="menu-button">☰</button>
        </div>
        <h1 class="logo" onclick="location.href='index.php'">INDEXCINEMA</h1>
        
        <div class="header-center">
            <!-- 検索コンテナ -->
            <div class="search-container">
                <input type="text" id="searchInput" placeholder="${t.searchPlaceholder}" class="search-input" autocomplete="off" />
                <button id="searchBtn" class="search-btn"><i class="fa-solid fa-magnifying-glass"></i></button>
                <div id="suggestBox" class="suggest-box"></div>
            </div>

            <button class="category-btn" onclick="location.href='genres.php'">${t.categoryBtn}</button>
            
            <!-- 言語切り替えスイッチ -->
            <div class="lang-switch">
                <button class="lang-btn ${!isEn ? 'active' : ''}" id="lang-ja">${!isEn ? "日本語" : "日本語"}</button>
                <button class="lang-btn ${isEn ? 'active' : ''}" id="lang-en">${!isEn ? "English" : "English"}</button>
            </div>
        </div>
        <div class="header-right">
            <button class="login-btn"><a href="login_register.php" style="color: inherit; text-decoration: none;">
                <span class="user-icon">👤</span> ${t.login}</a></button>
        </div>
    </header>

    <div id="hamburgerMenu" class="hamburger-menu">
        <ul>
            <li><a href="index.php">${t.menu.home}</a></li>
            <li><a href="now_playing.php">${t.menu.nowPlaying}</a></li>
            <li><a href="ranking.php">${t.menu.ranking}</a></li>
            <li><a href="upcoming.php">${t.menu.upcoming}</a></li>
            <li><a href="year.php">${t.menu.year}</a></li>
            <li><a href="foreign.php">${t.menu.foreign}</a></li>
            <li><a href="theaters.php">${t.menu.theaters}</a></li>
            <li><a href="favorites.php">${t.menu.favorites}</a></li>
            <li><a href="watch_later.php">${t.menu.watchLater}</a></li>
        </ul>
        <div class="sns-links-container">
            <a href="#" class="sns-link"><i class="fa-brands fa-x-twitter"></i></a>
            <a href="#" class="sns-link"><i class="fa-brands fa-instagram"></i></a>
            <a href="#" class="sns-link"><i class="fa-brands fa-facebook"></i></a>
            <a href="#" class="sns-link"><i class="fa-brands fa-line"></i></a>
        </div>
    </div>
    <div id="menuOverlay" class="menu-overlay"></div>
    `;

    // 共通フッターのHTML
    const footerHTML = `
    <footer class="footer">
        <div class="footer-links">
            <a href="terms.php">${t.terms}</a>
            <a href="privacy.php">${t.privacy}</a>
            <a href="legal.php">${t.legal}</a>
            <a href="contact.php">${t.contact}</a>
        </div>
        <p class="copyright">${t.rights}</p>
    </footer>
    `;

    // bodyの先頭にヘッダーを挿入
    document.body.insertAdjacentHTML("afterbegin", headerHTML);
    // bodyの末尾にフッターを挿入
    document.body.insertAdjacentHTML("beforeend", footerHTML);

    // 機能の初期化
    initHeaderFunctions(texts);
});

function initHeaderFunctions(texts) {
    const menuButton = document.getElementById("menuButton");
    const hamburgerMenu = document.getElementById("hamburgerMenu");
    const menuOverlay = document.getElementById("menuOverlay");
    const searchInput = document.getElementById("searchInput");
    const searchBtn = document.getElementById("searchBtn");
    const suggestBox = document.getElementById("suggestBox");
    const langJaBtn = document.getElementById("lang-ja");
    const langEnBtn = document.getElementById("lang-en");

    // 言語設定の読み込みと適用
    const currentLang = localStorage.getItem('appLang') || 'ja';
    if (langJaBtn && langEnBtn) {
        if (currentLang === 'en') {
            langJaBtn.classList.remove('active');
            langEnBtn.classList.add('active');
        } else {
            langJaBtn.classList.add('active');
            langEnBtn.classList.remove('active');
        }

        langJaBtn.addEventListener('click', () => {
            if (currentLang !== 'ja') {
                localStorage.setItem('appLang', 'ja');
                location.reload();
            }
        });

        langEnBtn.addEventListener('click', () => {
            if (currentLang !== 'en') {
                localStorage.setItem('appLang', 'en');
                location.reload();
            }
        });
    }

    // メニュー開閉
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

    // 検索機能
    if (searchBtn && searchInput) {
        // 履歴保存関数
        const saveSearchHistory = (query) => {
            if (!query) return;
            let history = JSON.parse(localStorage.getItem("searchHistory")) || [];
            // 重複削除 & 先頭に追加
            history = history.filter(item => item !== query);
            history.unshift(query);
            // 最大10件
            if (history.length > 10) history.pop();
            localStorage.setItem("searchHistory", JSON.stringify(history));
        };

        // 履歴表示関数
        const showSearchHistory = () => {
            if (!suggestBox) return;
            const history = JSON.parse(localStorage.getItem("searchHistory")) || [];
            if (history.length === 0) {
                suggestBox.style.display = "none";
                return;
            }

            const html = history.map(item => `
                <div class="suggest-item history-item" data-query="${item}">
                    <i class="fa-solid fa-clock-rotate-left" style="margin-right:10px; color:#888;"></i>
                    <span class="suggest-title">${item}</span>
                    <button class="delete-history-btn" data-delete="${item}" style="margin-left:auto; background:none; border:none; color:#666; cursor:pointer;">×</button>
                </div>
            `).join("");

            suggestBox.innerHTML = html;
            suggestBox.style.display = "block";

            // クリックイベント - 履歴選択
            suggestBox.querySelectorAll(".history-item").forEach(item => {
                item.addEventListener("click", (e) => {
                    // 削除ボタンクリック時は検索しない
                    if (e.target.classList.contains("delete-history-btn")) return;

                    const query = item.dataset.query;
                    searchInput.value = query;
                    location.href = `search.php?q=${encodeURIComponent(query)}`;
                });
            });

            // クリックイベント - 履歴削除
            suggestBox.querySelectorAll(".delete-history-btn").forEach(btn => {
                btn.addEventListener("click", (e) => {
                    e.stopPropagation(); // 検索発火防止
                    const target = btn.dataset.delete;
                    let history = JSON.parse(localStorage.getItem("searchHistory")) || [];
                    history = history.filter(h => h !== target);
                    localStorage.setItem("searchHistory", JSON.stringify(history));
                    // 再描画
                    showSearchHistory();
                    searchInput.focus(); // フォーカス維持
                });
            });
        };

        searchBtn.addEventListener("click", () => {
            const query = searchInput.value;
            if (!query) return alert("検索ワードを入力してね");
            saveSearchHistory(query);
            location.href = `search.php?q=${encodeURIComponent(query)}`;
        });

        // Enterキー対応
        searchInput.addEventListener("keypress", (e) => {
            if (e.key === "Enter") {
                searchBtn.click();
            }
        });

        // オートコンプリート
        let debounceTimer;
        const API_KEY = "REMOVED_API_KEY";
        const BASE_URL = "https://api.themoviedb.org/3";

        searchInput.addEventListener("input", (e) => {
            const query = e.target.value.trim();
            clearTimeout(debounceTimer);

            if (query.length === 0) {
                showSearchHistory();
                return;
            }

            debounceTimer = setTimeout(async () => {
                if (!suggestBox) return;
                try {
                    const res = await fetch(`${BASE_URL}/search/movie?api_key=${API_KEY}&language=ja-JP&query=${encodeURIComponent(query)}&include_adult=false`);
                    const data = await res.json();
                    if (data.results) {
                        data.results = data.results.filter(movie => !movie.adult);
                    }

                    if (!data.results || data.results.length === 0) {
                        // 🔹 ひらがな → カタカナ変換して再検索
                        const kataQuery = hiraToKata(query);
                        if (kataQuery !== query) {
                            res = await fetch(`${BASE_URL}/search/movie?api_key=${API_KEY}&language=ja-JP&query=${encodeURIComponent(kataQuery)}&include_adult=false`);
                            data = await res.json();
                            if (data.results) {
                                data.results = data.results.filter(movie => !movie.adult);
                            }
                        }
                    }

                    if (!data.results || data.results.length === 0) {
                        suggestBox.innerHTML = "<div class='suggest-item'>見つかりませんでした</div>";
                        suggestBox.style.display = "block";
                        return;
                    }

                    const suggestions = data.results.slice(0, 5).map(movie => {
                        const date = movie.release_date ? movie.release_date.split("-")[0] : "不明";
                        return `
                        <div class="suggest-item movie-suggest" data-id="${movie.id}">
                             ${movie.poster_path ? `<img src="https://image.tmdb.org/t/p/w92${movie.poster_path}" class="suggest-img">` : ''}
                            <div class="suggest-info">
                                <div class="suggest-title">${movie.title}</div>
                                <div class="suggest-year">${date}</div>
                            </div>
                        </div>`;
                    }).join("");

                    suggestBox.innerHTML = suggestions;
                    suggestBox.style.display = "block";

                    // クリックイベント
                    suggestBox.querySelectorAll(".movie-suggest").forEach(item => {
                        item.addEventListener("click", () => {
                            const id = item.dataset.id;
                            // 検索履歴にも残す? (詳細へ飛ぶだけなら残さないほうが自然かもだが、一応検索したとみなすなら残す)
                            // 今回は検索ボタン押下時のみ履歴に残す仕様とする
                            if (id) location.href = `detail.php?id=${id}`;
                        });
                    });

                } catch (err) {
                    console.error("Suggest Error:", err);
                }
            }, 300);
        });

        // フォーカス外れたら消す
        searchInput.addEventListener("blur", () => {
            setTimeout(() => {
                if (suggestBox) suggestBox.style.display = "none";
            }, 200);
        });

        searchInput.addEventListener("focus", () => {
            if (searchInput.value.trim().length === 0) {
                showSearchHistory();
            } else if (suggestBox.innerHTML !== "") {
                suggestBox.style.display = "block";
            }
        });
    }

    // ログイン状態チェック
    checkLoginStatus(texts);
}

async function checkLoginStatus(texts) {
    try {
        const res = await fetch('api/auth_status.php');
        const data = await res.json();
        console.log("Auth Status:", data); // Debug

        // ヘッダーがJSで挿入されるため、要素取得タイミングを考慮
        const loginBtnContainer = document.querySelector('.header-right');

        if (!loginBtnContainer) {
            console.warn("Header container not found yet, retrying...");
            setTimeout(() => checkLoginStatus(texts), 500);
            return;
        }

        if (data.loggedIn && data.user) {
            const user = data.user;
            const displayName = user.nickname || user.username;
            const avatar = user.avatar_path || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user.username) + '&background=0D8ABC&color=fff';

            const storedLang = localStorage.getItem('appLang') || 'ja';
            const userMenuText = (texts && texts[storedLang]) ? texts[storedLang].userMenu : {
                profile: "アカウント情報",
                edit: "アカウント編集",
                delete: "アカウント削除",
                logout: "ログアウト"
            };

            loginBtnContainer.innerHTML = `
            <div class="user-menu-container" id="userMenuContainer">
                <button class="user-menu-btn" onclick="toggleUserDropdown(event)">
                    <img src="${avatar}" class="header-avatar">
                    <span class="header-username">${displayName}</span>
                </button>
                <div class="user-dropdown" id="userDropdown">
                    <a href="profile.php">👤 ${userMenuText.profile}</a>
                    <a href="profile_edit.php">🔧 ${userMenuText.edit}</a>
                    <a href="account_delete.php">🗑 ${userMenuText.delete}</a>
                    <hr>
                    <a href="logout_confirm.php">🚪 ${userMenuText.logout}</a>
                </div>
            </div>`;

            // プロフィール未設定（ニックネームなし）の場合、まだ設定画面でなければ誘導
            if (!user.nickname && !location.pathname.includes('profile_edit.php') && !location.pathname.includes('logout') && !location.pathname.includes('account_delete')) {
                console.log("Redirecting to profile edit...");
                location.href = 'profile_edit.php';
            }
        } else {
            // ログアウト状態 or ユーザー情報取得失敗
            const storedLang = localStorage.getItem('appLang') || 'ja';
            const loginText = (storedLang === 'en') ? "Login" : "ログイン";
            loginBtnContainer.innerHTML = `<button class="login-btn"><a href="login_register.php" style="color: inherit; text-decoration: none;">
                <span class="user-icon">👤</span> ${loginText}</a></button>`;
        }
    } catch (e) {
        console.error("Auth check failed:", e);
    }
}

function toggleUserDropdown(event) {
    event.stopPropagation();
    const container = document.getElementById("userMenuContainer");
    if (container) {
        container.classList.toggle("active");
    }
}

// 画面クリックで閉じる処理
document.addEventListener("click", () => {
    const container = document.getElementById("userMenuContainer");
    if (container) {
        container.classList.remove("active");
    }
});



// 🛠 ヘルパー関数: ひらがな → カタカナ変換
function hiraToKata(str) {
    return str.replace(/[\u3041-\u3096]/g, function (match) {
        var chr = match.charCodeAt(0) + 0x60;
        return String.fromCharCode(chr);
    });
}

// ユーザーのお気に入りを取得
async function getUserFavorites() {
    try {
        const res = await fetch('api/get_favorites.php');
        const data = await res.json();
        if (data.logged_in && data.favorites) {
            return data.favorites.map(id => parseInt(id)); // Ensure IDs are numbers
        }
        return [];
    } catch (e) {
        console.error("Failed to fetch favorites:", e);
        return [];
    }
}

// ユーザーの「後で見る」リストを取得
async function getUserWatchLater() {
    try {
        const res = await fetch('api/get_watch_later.php');
        const data = await res.json();
        if (data.logged_in && data.watch_later) {
            return data.watch_later.map(id => parseInt(id)); // Ensure IDs are numbers
        }
        return [];
    } catch (e) {
        console.error("Failed to fetch watch later list:", e);
        return [];
    }
}

// ==============================
// 共通定数・関数 (公開中・公開予定バッジ)
// ==============================

// 上映中映画リスト (now_playing.jsのリストに基づく)
const NOW_SHOWING_TITLES = [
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
    "グディエーターII 英雄を呼ぶ声",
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

// バッジHTML取得関数
function getMovieBadgeHtml(movie) {
    if (!movie.release_date) return '';

    const today = new Date();
    today.setHours(0, 0, 0, 0); // 時間をリセットして日付比較

    const releaseDate = new Date(movie.release_date);
    releaseDate.setHours(0, 0, 0, 0);

    // 公開予定 (Upcoming)
    // 未来の日付なら公開予定
    if (releaseDate > today) {
        return '<div class="upcoming-badge">公開予定</div>';
    }

    // 上映中 (Now Showing) - リストにある場合
    // リストに含まれていれば公開中 (部分一致で判定)
    const isNowShowing = NOW_SHOWING_TITLES.some(title => {
        return movie.title.includes(title) || title.includes(movie.title);
    });

    if (isNowShowing) {
        return '<div class="now-showing-badge">公開中</div>';
    }

    return '';
}
