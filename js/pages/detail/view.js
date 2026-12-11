// =============================================================
// 詳細ページ：映画情報のHTMLを組み立てる
// =============================================================

import { escapeHtml } from "../../core/utils.js";
import { isEnglish } from "../../core/lang.js";
import { imageUrl } from "../../core/tmdb.js";
import { genreDisplayName } from "../../data/genres.js";
import { photoMarqueeHtml } from "../../components/photo-marquee.js";

const ICONS = {
    x: `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`,
    instagram: `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>`,
    facebook: `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>`,
    line: `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M21.565 11.66C21.431 5.97 16.918 2.378 11.97 2.378 6.453 2.378 2.36 6.551 2.36 11.967c0 4.908 4.355 8.948 9.38 9.07a21.728 21.728 0 0 0 .762-.008c.553 0 .858.21.681.984l-.248 1.09c-.198.818.17 1.135.632.736l3.593-3.15c.613-.538 1.758-1.503 2.39-2.096 1.875-1.745 2.1-4.225 2.016-6.932zM15.42 13.91h-5.26c-.322 0-.583-.263-.583-.586V9.418c0-.323.261-.586.583-.586.322 0 .583.263.583.586v3.32h4.677c.322 0 .583.263.583.586 0 .323-.261.586-.583.586z"/></svg>`,
};

const MAIN_STAFF_JOBS = ["Director", "Screenplay", "Writer", "Original Music Composer", "Music"];

/**
 * 予告編の埋め込み
 *   loading="lazy": スクロールして近づいたときに初めて YouTube を読み込む。
 *   ページが軽くなり、予告編まで見に行かない人の閲覧情報が YouTube に送られにくくなる。
 */
function youtubeEmbed(key) {
    const src = `https://www.youtube.com/embed/${encodeURIComponent(key)}`;
    return `<iframe src="${src}" title="Trailer" loading="lazy" frameborder="0" allowfullscreen></iframe>`;
}

const HERO_MAX_SLIDES = 10;
// 流れる写真は表示が小さいので15種類あれば十分（以前は40種類・約1.1MB読み込んでいた）
const MARQUEE_MAX_PHOTOS = 15;

/**
 * 一番上の枠に順番に出す場面写真の URL
 *   文字の入っていない写真（iso_639_1 が null）を先に出す。
 *   タイトルロゴ入りの写真は大きく出すとうるさいので、足りないときだけ使う。
 *   場面写真が1枚もなければポスター、それもなければ「NO IMAGE」。
 *   切り替えは main.js が js/components/crossfade.js で行う。
 */
export function heroSlideUrls(detail, images) {
    const backdrops = images?.backdrops || [];
    const textless = backdrops.filter(img => !img.iso_639_1);
    const withText = backdrops.filter(img => img.iso_639_1);
    const paths = [...textless, ...withText].map(img => img.file_path);
    if (paths.length === 0 && detail.backdrop_path) paths.push(detail.backdrop_path);
    if (paths.length === 0 && detail.poster_path) paths.push(detail.poster_path);
    if (paths.length === 0) return ["images/no-image.svg"];
    return [...new Set(paths)].slice(0, HERO_MAX_SLIDES).map(path => imageUrl(path, "w1280"));
}

/** 流れる写真に使う画像（背景画像 → なければポスター） */
function sliderPaths(detail, images) {
    const backdrops = (images?.backdrops || []).map(img => img.file_path);
    if (backdrops.length > 0) return backdrops;
    if (detail.backdrop_path) return [detail.backdrop_path];
    if (detail.poster_path) return [detail.poster_path];
    return [];
}

function specs(detail, t) {
    const en = isEnglish();
    const runtime = detail.runtime
        ? `${Math.floor(detail.runtime / 60)}${en ? "h " : "時間"}${String(detail.runtime % 60).padStart(2, "0")}${en ? "m" : "分"}`
        : "00:00";
    const date = new Date(detail.release_date);
    const release = !isNaN(date) ? `${date.getMonth() + 1}${en ? "/" : "月"}${date.getDate()}${en ? "" : "日"}` : detail.release_date;
    const year = detail.release_date ? detail.release_date.split("-")[0] + (en ? "" : "年") : t.unknown;
    const money = amount => amount ? `$${(amount / 1000000).toFixed(0)}M` : t.unknown;

    return [
        [t.runtime, runtime],
        [t.release, release],
        [t.year, year],
        [t.country, detail.production_countries?.[0]?.name || t.defaultCountry],
        [t.budget, money(detail.budget)],
        [t.revenue, money(detail.revenue)],
    ];
}

function shareLinks(title) {
    const url = encodeURIComponent(location.href);
    const text = encodeURIComponent(`${title} | INDEX CINEMA`);
    return `
        <a href="https://twitter.com/intent/tweet?url=${url}&text=${text}" target="_blank" rel="noopener" class="sns-box-btn x-btn" title="Share on X">${ICONS.x} <span>X</span></a>
        <a href="https://www.facebook.com/sharer/sharer.php?u=${url}" target="_blank" rel="noopener" class="sns-box-btn fb-btn" title="Share on Facebook">${ICONS.facebook} <span>Facebook</span></a>
        <a href="https://line.me/R/msg/text/?${text}%20${url}" target="_blank" rel="noopener" class="sns-box-btn line-btn" title="Share on LINE">${ICONS.line} <span>LINE</span></a>
        <a href="https://www.instagram.com/" target="_blank" rel="noopener" class="sns-box-btn insta-btn" title="Instagram">${ICONS.instagram} <span>Instagram</span></a>`;
}

/**
 * @param {object} data { detail, credits, trailer, images }
 * @param {object} t    detailTexts()
 */
export function detailHtml({ detail, credits, trailer, images }, t) {
    const genreTags = (detail.genres || []).map(g => {
        const name = genreDisplayName(g.name);
        return `<a href="genre-movies.php?genreId=${g.id}&genreName=${encodeURIComponent(name)}" class="genre-tag-simple">${escapeHtml(name)}</a>`;
    }).join("");

    const castHtml = credits.cast.slice(0, 10).map(c => `
        <div class="cast-circle-box">
            <img src="${imageUrl(c.profile_path, "w185", "images/no-person.svg")}" class="cast-circle-img" alt="">
            <div class="cast-name-text">${escapeHtml(c.name)}</div>
            <div class="cast-role-text">${escapeHtml(c.character)}</div>
        </div>`).join("");

    const director = credits.crew.find(c => c.job === "Director")?.name || t.noInfo;
    const writers = credits.crew.filter(c => ["Screenplay", "Writer"].includes(c.job)).map(c => c.name).slice(0, 2).join(", ") || t.noInfo;
    const music = credits.crew.find(c => ["Original Music Composer", "Music"].includes(c.job))?.name || t.noInfo;

    const staffHtml = credits.crew
        .filter(c => !MAIN_STAFF_JOBS.includes(c.job))
        .slice(0, 24)
        .map(c => `
            <div class="staff-grid-item">
                <div class="staff-role">${escapeHtml(c.job)}</div>
                <div class="staff-name">${escapeHtml(c.name)}</div>
            </div>`).join("");

    const companiesHtml = detail.production_companies
        ? detail.production_companies.map(comp => comp.logo_path
            ? `<div class="company-item"><img src="${imageUrl(comp.logo_path, "w200")}" alt="${escapeHtml(comp.name)}"></div>`
            : `<div class="company-name-only">${escapeHtml(comp.name)}</div>`).join("")
        : t.noInfo;

    const specRows = specs(detail, t)
        .map(([label, value]) => `<tr><th>${label}</th><td>${escapeHtml(value)}</td></tr>`).join("");

    return `
    <div class="movie-detail-new">
        <div id="detailHero" class="detail-hero-full crossfade"></div>

        ${photoMarqueeHtml(sliderPaths(detail, images), { min: 15, max: MARQUEE_MAX_PHOTOS, thumbSize: "w500" })}

        <div style="max-width: 1200px; margin: 0 auto; padding-top: 20px;">
            <div class="detail-main-header">
                <h1 class="detail-title-text">${escapeHtml(detail.title)}</h1>
                <div class="detail-meta-row">
                    ${genreTags}
                    <span class="rating-star-text">★${Number(detail.vote_average || 0).toFixed(1)}</span>
                    <span class="rating-vote-count">${t.voteCount(Number(detail.vote_count) || 0)}</span>
                </div>
            </div>

            <div class="detail-content-cols">
                <div class="content-left">
                    <h2 class="section-title-bar">${t.overview}</h2>
                    <p class="overview-text-p">${escapeHtml(detail.overview || t.noOverview)}</p>
                    <button id="dynamicWatchButton" class="watch-btn-simple">${t.watch}</button>
                </div>

                <div class="content-right">
                    <div class="action-btns-box">
                        <button id="watchLaterBtn" class="action-btn-small">${t.watchLater}</button>
                        <button id="favoriteBtn" class="action-btn-small">${t.addToFav}</button>
                    </div>
                    <table class="spec-info-table">${specRows}</table>
                    <!-- 件数は感想を読み込んだあと reviews.js が入れる -->
                    <button type="button" id="reviewBtn" class="review-text-link">${t.reviewsLink(null)}</button>
                </div>
            </div>

            <div class="bottom-trailer-area">
                <h2 class="section-title-bar">${t.trailer}</h2>
                ${trailer ? `<div class="trailer-wrapper-large">${youtubeEmbed(trailer.key)}</div>` : `<p>${t.noTrailer}</p>`}
            </div>

            <div class="cast-section-area">
                <h2 class="section-title-bar">${t.cast}</h2>
                <div class="cast-circles-row">${castHtml}</div>
            </div>

            <div class="main-staff-3cols">
                <div class="staff-3col-box">
                    <span class="staff-3col-label">${t.director}</span>
                    <span class="staff-3col-value">${escapeHtml(director)}</span>
                </div>
                <div class="staff-3col-box">
                    <span class="staff-3col-label">${t.writer}</span>
                    <span class="staff-3col-value">${escapeHtml(writers)}</span>
                </div>
                <div class="staff-3col-box">
                    <span class="staff-3col-label">${t.music}</span>
                    <span class="staff-3col-value">${escapeHtml(music)}</span>
                </div>
            </div>

            <div class="other-staff-area">
                <h2 class="section-title-bar">${t.staff}</h2>
                <div class="other-staff-lines">${staffHtml}</div>
            </div>

            <div class="prod-company-area">
                <h2 class="section-title-bar">${t.companies}</h2>
                <div class="company-logo-grid">${companiesHtml}</div>

                <h2 class="section-title-bar" style="margin-top:40px;">${t.share}</h2>
                <div class="sns-share-row">${shareLinks(detail.title)}</div>
            </div>
        </div>
    </div>`;
}
