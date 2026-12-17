// =============================================================
// ホームの一番上の大きなスライド（index.php の #heroCarousel）
// =============================================================
// 以前は「Welcome to INDEX CINEMA」という文字だけの固定の画面だった。
// 一番目立つ場所なので、今映画館で上映中の話題作を場面写真つきで見せ、
// そのまま詳細ページや映画館探しへ進めるようにする。
//
//   ・7秒ごとに次の作品へ。マウスを乗せている間・キー操作中は止まる
//   ・左右の矢印、下の点、スマホでは横にスワイプして切り替えられる
//   ・「動きを減らす」設定の人には自動で切り替えない

import { escapeHtml, formatSlashDate } from "../core/utils.js";
import { pickLang } from "../core/lang.js";
import { imageUrl } from "../core/tmdb.js";
import { getNowShowing } from "../core/now-showing.js";

const SLIDE_COUNT = 6;
const INTERVAL_MS = 7000;
const SWIPE_MIN_PX = 40;

function texts() {
    return pickLang({
        ja: {
            kicker: "上映中 // NOW SHOWING",
            released: date => `${date} 公開`,
            detail: "詳細を見る",
            theaters: "映画館を探す",
            noOverview: "あらすじはまだ登録されていません。",
            slideLabel: (i, n) => `${n}作品中 ${i}作品目`,
            goTo: i => `${i}作品目を表示`,
        },
        en: {
            kicker: "NOW SHOWING",
            released: date => `Released ${date}`,
            detail: "View details",
            theaters: "Find theaters",
            noOverview: "No synopsis yet.",
            slideLabel: (i, n) => `${i} of ${n}`,
            goTo: i => `Show slide ${i}`,
        },
    });
}

/**
 * 場面写真のある作品を、邦画・洋画それぞれ注目度の高い順に取り、交互に並べる
 * （注目度は世界の数字なので、まとめて並べると洋画ばかりになる）
 */
async function pickMovies() {
    const { jp, foreign } = await getNowShowing();
    const usable = movies => movies.filter(movie => movie.backdrop_path && movie.poster_path);
    const [jpMovies, foreignMovies] = [usable(jp), usable(foreign)];
    const mixed = [];
    for (let i = 0; mixed.length < SLIDE_COUNT && (i < jpMovies.length || i < foreignMovies.length); i++) {
        if (jpMovies[i]) mixed.push(jpMovies[i]);
        if (foreignMovies[i]) mixed.push(foreignMovies[i]);
    }
    return mixed.slice(0, SLIDE_COUNT);
}

function slideHtml(movie, index, total, t) {
    const title = escapeHtml(movie.title);
    const date = movie.jp_release_date || movie.release_date;
    const rating = Number(movie.vote_average) > 0 ? `<span class="hero-rating">⭐ ${Number(movie.vote_average).toFixed(1)}</span>` : "";
    return `
        <div class="hero-slide" role="group" aria-roledescription="slide" aria-label="${escapeHtml(t.slideLabel(index + 1, total))}">
            <img class="hero-backdrop" src="${imageUrl(movie.backdrop_path, "w1280")}" alt="" ${index === 0 ? "" : 'loading="lazy"'}>
            <div class="hero-shade"></div>
            <div class="hero-content">
                <p class="hero-kicker">${escapeHtml(t.kicker)}</p>
                <h2 class="hero-title">${title}</h2>
                <p class="hero-meta">
                    ${date ? `<span>${escapeHtml(t.released(formatSlashDate(date)))}</span>` : ""}
                    ${rating}
                </p>
                <p class="hero-overview">${escapeHtml(movie.overview || t.noOverview)}</p>
                <div class="hero-actions">
                    <a class="hero-btn hero-btn-primary" href="detail.php?id=${movie.id}"><i class="fa-solid fa-circle-info"></i> ${escapeHtml(t.detail)}</a>
                    <a class="hero-btn" href="theaters.php"><i class="fa-solid fa-location-dot"></i> ${escapeHtml(t.theaters)}</a>
                </div>
            </div>
            <img class="hero-poster" src="${imageUrl(movie.poster_path, "w342")}" alt="${title}" loading="lazy">
        </div>`;
}

export async function initHeroCarousel() {
    const root = document.getElementById("heroCarousel");
    const slidesBox = document.getElementById("heroSlides");
    const dotsBox = document.getElementById("heroDots");
    const prev = document.getElementById("heroPrev");
    const next = document.getElementById("heroNext");
    if (!root || !slidesBox || !dotsBox) return;

    let movies;
    try {
        movies = await pickMovies();
    } catch (e) {
        console.error("Hero carousel error:", e);
        movies = [];
    }
    // 取れなかったときは欄ごと隠す（下の欄がすぐ見えるほうがよい）
    if (movies.length === 0) {
        root.hidden = true;
        return;
    }

    const t = texts();
    slidesBox.innerHTML = movies.map((movie, i) => slideHtml(movie, i, movies.length, t)).join("");
    dotsBox.innerHTML = movies.map((movie, i) =>
        `<button type="button" class="hero-dot" data-index="${i}" aria-label="${escapeHtml(t.goTo(i + 1))}"></button>`).join("");

    const slides = [...slidesBox.querySelectorAll(".hero-slide")];
    const dots = [...dotsBox.querySelectorAll(".hero-dot")];
    let current = 0;

    const show = index => {
        current = (index + slides.length) % slides.length;
        slides.forEach((slide, i) => {
            const active = i === current;
            slide.classList.toggle("is-active", active);
            // 見えていないスライドのリンクには Tab キーで入らないようにする
            slide.inert = !active;
        });
        dots.forEach((dot, i) => dot.setAttribute("aria-current", String(i === current)));
    };
    show(0);

    if (slides.length < 2) return;
    prev.hidden = false;
    next.hidden = false;

    // 自動で次へ（マウスが乗っている間・中のボタンを選んでいる間は止める）
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timer = null;
    const stop = () => { clearInterval(timer); timer = null; };
    const start = () => {
        if (reduceMotion || timer) return;
        timer = setInterval(() => show(current + 1), INTERVAL_MS);
    };
    // 手で切り替えたら、そこからまた7秒数え直す
    const goTo = index => { stop(); show(index); start(); };

    prev.addEventListener("click", () => goTo(current - 1));
    next.addEventListener("click", () => goTo(current + 1));
    dotsBox.addEventListener("click", e => {
        const dot = e.target.closest(".hero-dot");
        if (dot) goTo(Number(dot.dataset.index));
    });
    root.addEventListener("mouseenter", stop);
    root.addEventListener("mouseleave", start);
    root.addEventListener("focusin", stop);
    root.addEventListener("focusout", start);
    // 別のタブを見ている間は止める（戻ったときに何枚も進んでいないように）
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

    // スマホ：横にスワイプで切り替え
    let touchX = null;
    root.addEventListener("touchstart", e => { touchX = e.touches[0].clientX; }, { passive: true });
    root.addEventListener("touchend", e => {
        if (touchX === null) return;
        const dx = e.changedTouches[0].clientX - touchX;
        touchX = null;
        if (Math.abs(dx) >= SWIPE_MIN_PX) goTo(current + (dx < 0 ? 1 : -1));
    });

    start();
}
