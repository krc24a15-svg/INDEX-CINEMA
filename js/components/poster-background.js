// =============================================================
// 背景にポスターを敷きつめる演出
// =============================================================
//   initIntro()      : トップの入場画面（#intro-screen）と、背景エリア（#intro-bg-area）
//   initPosterWall() : 規約ページやログイン画面の縦スクロール背景（#vertical-bg-grid）
//   initSlideshow()  : プロフィール・ログアウト確認の背景。映画の場面写真が3秒ごとに切り替わる（#poster-slideshow）

import { tmdb, imageUrl } from "../core/tmdb.js";
import { shuffle } from "../core/utils.js";

/**
 * アニメ・ファンタジー・アドベンチャーの人気作で世界観をそろえる
 * imageKey: 使う画像の種類（poster_path = 縦長のポスター / backdrop_path = 横長の場面写真）
 */
async function fetchPosterMovies(pages, imageKey = "poster_path") {
    const results = await Promise.all(pages.map(page => tmdb("/discover/movie", {
        language: "ja-JP", sort_by: "popularity.desc", include_adult: "false", page, with_genres: "16|14|12",
    })));
    return shuffle(results.flatMap(data => data.results || [])).filter(m => m[imageKey]);
}

/** 画像を読み込み終わったものから、少しずつずらしてふわっと表示する */
function addFadeInImages(area, movies, { size, className, delayFor }) {
    movies.forEach((movie, index) => {
        const img = document.createElement("img");
        img.src = imageUrl(movie.poster_path, size);
        img.className = className;
        img.alt = "";
        img.onload = () => setTimeout(() => img.classList.add("loaded"), delayFor(index));
        area.appendChild(img);
    });
}

export function initIntro() {
    const introScreen = document.getElementById("intro-screen");
    const bgArea = document.getElementById("intro-bg-area");

    // 入場画面は1回の訪問で1度だけ
    if (introScreen && sessionStorage.getItem("visited")) {
        introScreen.style.display = "none";
        introScreen.classList.add("hidden");
        return;
    }

    if (bgArea) {
        fetchPosterMovies([1])
            .then(movies => addFadeInImages(bgArea, movies.slice(0, 15), {
                size: "w500", className: "intro-bg-image", delayFor: i => i * 100,
            }))
            .catch(e => console.error("Intro slideshow error:", e));
    }

    document.getElementById("enterBtn")?.addEventListener("click", () => {
        if (!introScreen) return;
        introScreen.classList.add("hidden");
        setTimeout(() => {
            introScreen.style.display = "none";
            sessionStorage.setItem("visited", "true");
        }, 800);
    });
}

export function initPosterWall() {
    const grid = document.getElementById("vertical-bg-grid");
    if (!grid) return;

    fetchPosterMovies([1, 2])
        .then(movies => addFadeInImages(grid, movies.slice(0, 50), {
            size: "w300", className: "vertical-bg-image", delayFor: () => Math.random() * 1500,
        }))
        .catch(e => console.error("Vertical BG Error:", e));
}

// ---------------------------------------------------------------
// スライドショー（画面いっぱいの場面写真が、ふわっと切り替わる）
// ---------------------------------------------------------------
const SLIDE_SHOW_MS = 3000;  // 1枚を見せておく時間
const SLIDE_FADE_MS = 1500;  // 切り替わりにかける時間（css/intro.css の transition と合わせる）

export function initSlideshow() {
    const box = document.getElementById("poster-slideshow");
    if (!box) return;

    // 「動きを減らす」設定にしている人には、1枚だけ出して切り替えない
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    fetchPosterMovies([1], "backdrop_path")
        .then(movies => {
            const slides = movies.slice(0, 12);
            if (!slides.length) return;
            let index = 0;
            let current = null;
            let failures = 0;

            const showNext = () => {
                const img = new Image();
                img.alt = "";
                img.src = imageUrl(slides[index % slides.length].backdrop_path, "w1280");
                index++;

                // 読み込み終わってから出す（途中で真っ黒にならないように）
                img.onload = () => {
                    failures = 0;
                    box.appendChild(img);           // 前の写真の上に重ねる
                    img.getBoundingClientRect();    // ブラウザに一度位置を計算させてから…
                    img.classList.add("is-active"); // …透明→表示に変えると、ふわっと現れる

                    const previous = current;
                    current = img;
                    // 新しい写真が出きったら、下に隠れた前の写真は片付ける
                    if (previous) setTimeout(() => previous.remove(), SLIDE_FADE_MS + 100);
                    if (!reduceMotion) setTimeout(showNext, SLIDE_FADE_MS + SLIDE_SHOW_MS);
                };
                // 読み込めない写真は飛ばす（全部だめなら止める）
                img.onerror = () => {
                    if (++failures < slides.length) showNext();
                };
            };
            showNext();
        })
        .catch(e => console.error("Slideshow error:", e));
}
