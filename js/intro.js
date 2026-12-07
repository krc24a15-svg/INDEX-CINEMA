//intro.js
const INTRO_API_KEY = "REMOVED_API_KEY";
const INTRO_BASE_URL = "https://api.themoviedb.org/3";

document.addEventListener("DOMContentLoaded", () => {
    // セッションストレージをチェック
    const introScreen = document.getElementById("intro-screen");
    const bgArea = document.getElementById("intro-bg-area");

    // イントロ画面がある場合のみ、visitedチェックを行う
    if (introScreen && sessionStorage.getItem('visited')) {
        introScreen.style.display = "none";
        introScreen.classList.add("hidden");
        return; // オープニング処理をスキップ
    }

    // イントロ画面がない場合（通常ページ）または初回訪問ならスライドショー開始
    // イントロ画面がある場合のみ、visitedチェックを行う
    if (introScreen && sessionStorage.getItem('visited')) {
        introScreen.style.display = "none";
        introScreen.classList.add("hidden");
        return; // オープニング処理をスキップ
    }

    if (introScreen || bgArea) {
        initIntroSlideshow();
    }

    // サイトに入るボタン
    const enterBtn = document.getElementById("enterBtn");
    if (enterBtn) {
        enterBtn.addEventListener("click", closeIntro);
    }
});

function closeIntro() {
    const screen = document.getElementById("intro-screen");
    if (screen) {
        screen.classList.add("hidden");
        // アニメーション完了後にDOMから削除してもいいが、
        // 再表示しないなら非表示のままでOK

        console.log("サイトに入ります。ニュースを読み込みます...");
        if (typeof loadMovieNews === "function") {
            loadMovieNews();
        }
        setTimeout(() => {
            screen.style.display = "none";
            // オープニングを閉じたので、セッションストレージに訪問済みフラグをセット
            sessionStorage.setItem('visited', 'true');
        }, 800);
    }
}

async function initIntroSlideshow() {
    const bgArea = document.getElementById("intro-bg-area");
    if (!bgArea) return;

    try {
        // アニメ(16)、ファンタジー(14)、アドベンチャー(12)を含む人気映画を取得して世界観を統一
        const res = await fetch(`${INTRO_BASE_URL}/discover/movie?api_key=${INTRO_API_KEY}&language=ja-JP&sort_by=popularity.desc&include_adult=false&page=1&with_genres=16|14|12`);
        const data = await res.json();

        if (!data.results || data.results.length === 0) return;

        // 配列をシャッフル
        const shuffled = data.results.sort(() => 0.5 - Math.random());

        // ポスターがあるものを抽出して上位12〜15枚（グリッド埋めるため）
        const movies = shuffled.filter(m => m.poster_path).slice(0, 15);

        if (movies.length === 0) return;

        // 画像要素を作成して配置
        movies.forEach((movie, index) => {
            const img = document.createElement("img");
            // グリッド表示なので縦長のposter_pathを使う
            img.src = `https://image.tmdb.org/t/p/w500${movie.poster_path}`;
            img.className = "intro-bg-image";

            // アニメーションつきで表示
            img.onload = () => {
                // ランダムな遅延を入れてふわふわ表示させる
                setTimeout(() => {
                    img.classList.add("loaded");
                }, index * 100);
            };

            bgArea.appendChild(img);
        });

        // 動きを持たせる（一定時間で画像をランダムに入れ替える等の処理を入れてもいいが、まずは静的に並べる）

    } catch (e) {
        console.error("Intro slideshow error:", e);
    }
}
function startSlideshow() {
    const images = document.querySelectorAll(".intro-bg-image");
    if (images.length < 2) return;

    let currentIndex = 0;

    setInterval(() => {
        // 現在の画像を非表示
        images[currentIndex].classList.remove("active");

        // 次の画像へ
        currentIndex = (currentIndex + 1) % images.length;
        images[currentIndex].classList.add("active");

    }, 5000); // 5秒ごと
}
