// =============================================================
// 背景にポスターを敷きつめる演出
// =============================================================
//   initIntro()      : トップの入場画面（#intro-screen）と、背景エリア（#intro-bg-area）
//   initPosterWall() : 規約ページやログイン画面の縦スクロール背景（#vertical-bg-grid）

import { tmdb, imageUrl } from "../core/tmdb.js";
import { shuffle } from "../core/utils.js";

/** アニメ・ファンタジー・アドベンチャーの人気作で世界観をそろえる */
async function fetchPosterMovies(pages) {
    const results = await Promise.all(pages.map(page => tmdb("/discover/movie", {
        language: "ja-JP", sort_by: "popularity.desc", include_adult: "false", page, with_genres: "16|14|12",
    })));
    return shuffle(results.flatMap(data => data.results || [])).filter(m => m.poster_path);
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
