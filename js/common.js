// =============================================================
// 共通ヘッダーの動作（HTML本体は partials/header.php が出力する）
// =============================================================

// 言語設定: PHPはクッキー、各ページのJSは localStorage を見るので両方そろえる
function setAppLang(lang) {
    localStorage.setItem("appLang", lang);
    document.cookie = "appLang=" + lang + "; path=/; max-age=" + 60 * 60 * 24 * 365 + "; SameSite=Lax";
}
(function syncLangCookie() {
    const stored = localStorage.getItem("appLang");
    const cookie = (document.cookie.match(/(?:^|; )appLang=([^;]*)/) || [])[1];
    // 以前の版で localStorage だけに保存された設定をクッキーへ移す（1回だけ再読み込み）
    if (stored && stored !== (cookie || "ja")) {
        setAppLang(stored);
        location.reload();
    }
})();

document.addEventListener("DOMContentLoaded", initHeaderFunctions);

function initHeaderFunctions() {
    const menuButton = document.getElementById("menuButton");
    const hamburgerMenu = document.getElementById("hamburgerMenu");
    const menuOverlay = document.getElementById("menuOverlay");
    const searchInput = document.getElementById("searchInput");
    const searchBtn = document.getElementById("searchBtn");
    const suggestBox = document.getElementById("suggestBox");
    const currentLang = localStorage.getItem("appLang") || "ja";

    // 言語切り替え
    document.getElementById("lang-ja")?.addEventListener("click", () => {
        if (currentLang !== "ja") { setAppLang("ja"); location.reload(); }
    });
    document.getElementById("lang-en")?.addEventListener("click", () => {
        if (currentLang !== "en") { setAppLang("en"); location.reload(); }
    });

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
                <div class="suggest-item history-item" data-query="${escapeHtml(item)}">
                    <i class="fa-solid fa-clock-rotate-left" style="margin-right:10px; color:#888;"></i>
                    <span class="suggest-title">${escapeHtml(item)}</span>
                    <button class="delete-history-btn" data-delete="${escapeHtml(item)}" style="margin-left:auto; background:none; border:none; color:#666; cursor:pointer;">×</button>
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
                    const res = await fetch(`api/tmdb.php?path=/search/movie&language=ja-JP&query=${encodeURIComponent(query)}&include_adult=false`);
                    const data = await res.json();
                    if (data.results) {
                        data.results = data.results.filter(movie => !movie.adult);
                    }

                    if (!data.results || data.results.length === 0) {
                        // 🔹 ひらがな → カタカナ変換して再検索
                        const kataQuery = hiraToKata(query);
                        if (kataQuery !== query) {
                            res = await fetch(`api/tmdb.php?path=/search/movie&language=ja-JP&query=${encodeURIComponent(kataQuery)}&include_adult=false`);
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
                                <div class="suggest-title">${escapeHtml(movie.title)}</div>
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

// ==============================
// データを変更するAPIの呼び出し（CSRFトークン付き）
// ==============================
// partials/head.php が <meta name="csrf-token"> にトークンを出力している。
// POST するときは必ずこのヘッダーを付ける（付けないとサーバー側で拒否される）。
function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.content || "";
}

function jsonHeaders() {
    return { "Content-Type": "application/json", "X-CSRF-Token": getCsrfToken() };
}

async function postJson(url, data = {}) {
    const res = await fetch(url, { method: "POST", headers: jsonHeaders(), body: JSON.stringify(data) });
    return res.json();
}

// ==============================
// HTMLエスケープ（XSS対策）
// ==============================
// innerHTML に外部のデータ（映画タイトル・ユーザー名・検索語など）を入れるときは必ず通す。
// < > & " ' を文字として表示される形に変換し、HTMLやスクリプトとして解釈されないようにする。
function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    })[ch]);
}

// http/https のURLだけ通す（javascript: などを防ぐ）
function safeUrl(url, fallback = "") {
    return /^https?:\/\//i.test(String(url ?? "")) ? url : fallback;
}
