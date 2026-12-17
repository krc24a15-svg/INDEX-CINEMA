// =============================================================
// 背景にポスターを敷きつめる演出
// =============================================================
//   initIntro()      : トップの入場画面（#intro-screen）と、背景エリア（#intro-bg-area）
//   initPosterWall() : 規約ページやログイン画面の縦スクロール背景（#vertical-bg-grid）
//   initSlideshow()  : プロフィール・ログアウト確認の背景。映画の場面写真が3秒ごとに切り替わる（#poster-slideshow）

import { tmdb, imageUrl } from "../core/tmdb.js";
import { shuffle } from "../core/utils.js";
import { startCrossfade } from "./crossfade.js";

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

    // 入場画面は1回の訪問で1度だけ。
    // もう見たかどうかは index.php が画面を描く前に判定し、<html> に intro-seen を付けている
    if (!introScreen || document.documentElement.classList.contains("intro-seen")) return;

    const enterBtn = document.getElementById("enterBtn");
    enterBtn?.focus({ preventScroll: true });

    if (bgArea) {
        fetchPosterMovies([1])
            .then(movies => addFadeInImages(bgArea, movies.slice(0, 15), {
                size: "w500", className: "intro-bg-image", delayFor: i => i * 100,
            }))
            .catch(e => console.error("Intro slideshow error:", e));
    }

    let entered = false;
    const enter = () => {
        if (entered) return;
        entered = true;
        sessionStorage.setItem("visited", "true");
        introScreen.classList.add("hidden");
        // 消え始めたらすぐにスクロールを戻す（css/intro.css の html.intro-open）
        document.documentElement.classList.remove("intro-open");
        document.removeEventListener("keydown", onKey);
        setTimeout(() => { introScreen.style.display = "none"; }, 800);
    };
    // ボタンのほか、Enter・Esc・スペースキーでも入れる
    const onKey = e => {
        if (["Enter", "Escape", " "].includes(e.key)) {
            e.preventDefault();
            enter();
        }
    };
    enterBtn?.addEventListener("click", enter);
    document.addEventListener("keydown", onKey);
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
// 切り替えのしくみは js/components/crossfade.js（詳細ページと共通）
// ---------------------------------------------------------------
export function initSlideshow() {
    const box = document.getElementById("poster-slideshow");
    if (!box) return;

    fetchPosterMovies([1], "backdrop_path")
        .then(movies => startCrossfade(box, movies.slice(0, 12).map(m => imageUrl(m.backdrop_path, "w1280"))))
        .catch(e => console.error("Slideshow error:", e));
}
