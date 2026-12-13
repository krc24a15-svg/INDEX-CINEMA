// =============================================================
// 詳細ページ：映画情報のHTMLを組み立てる
// =============================================================

import { escapeHtml } from "../../core/utils.js";
import { isEnglish } from "../../core/lang.js";
import { imageUrl } from "../../core/tmdb.js";
import { genreDisplayName } from "../../data/genres.js";
import { SHARE_SERVICES, shareText } from "../../core/share.js";
import { genreMoviesUrl } from "../genre-url.js";

/**
 * シェアのボタン（X・Facebook・LINE は押すとすぐ投稿画面が開く。文章はテンプレートから作る）
 * 「リンクをコピー」「その他のアプリ（スマホだけ）」の動きは main.js が付ける
 */
export function movieShareUrl(movieId) {
    // 今のURLではなく、映画ごとに決まった形のURLにする（余計なパラメータが付いていても同じ形になる）
    return new URL(`detail.php?id=${movieId}`, location.href).href;
}

function shareButtons(detail, t) {
    const url = movieShareUrl(detail.id);
    const text = shareText("movie", detail.title);
    const links = SHARE_SERVICES.map(s => `
        <a href="${escapeHtml(s.href(text, url))}" target="_blank" rel="noopener" class="sns-box-btn ${s.className}">
            <i class="${s.icon}" aria-hidden="true"></i> <span>${s.name}</span>
        </a>`).join("");
    return `${links}
        <button type="button" id="shareCopyBtn" class="sns-box-btn share-copy">
            <i class="fa-solid fa-link" aria-hidden="true"></i> <span>${t.copyLink}</span>
        </button>
        <button type="button" id="shareMoreBtn" class="sns-box-btn share-more" hidden>
            <i class="fa-solid fa-arrow-up-from-bracket" aria-hidden="true"></i> <span>${t.moreApps}</span>
        </button>`;
}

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

/**
 * 上の枠と流れる写真に使う、場面写真の候補（TMDB の画像パス）
 *   文字の入っていない写真（iso_639_1 が null）を先に並べる。
 *   タイトルロゴ入りの写真は大きく出すとうるさいので、足りないときだけ使う。
 *   場面写真が1枚もなければポスター。それもなければ空。
 *   見た目が同じ写真を除くのは main.js（js/core/image-fingerprint.js）で行う。
 */
export function photoCandidates(detail, images) {
    const backdrops = images?.backdrops || [];
    const textless = backdrops.filter(img => !img.iso_639_1);
    const withText = backdrops.filter(img => img.iso_639_1);
    const paths = [...textless, ...withText].map(img => img.file_path);
    if (paths.length === 0 && detail.backdrop_path) paths.push(detail.backdrop_path);
    if (paths.length === 0 && detail.poster_path) paths.push(detail.poster_path);
    return [...new Set(paths)];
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

/**
 * @param {object} data { detail, credits, trailer }（場面写真は main.js が別に入れる）
 * @param {object} t    detailTexts()
 */
export function detailHtml({ detail, credits, trailer }, t) {
    const genreTags = (detail.genres || []).map(g => {
        const name = genreDisplayName(g.name);
        return `<a href="${genreMoviesUrl([g.id])}" class="genre-tag-simple">${escapeHtml(name)}</a>`;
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

        <!-- 流れる写真。見た目が同じ写真を除いてから main.js が中身を入れる（高さは先に確保してガタつかせない） -->
        <div id="detailMarquee" class="detail-marquee-slot"></div>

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

                <h2 class="section-title-bar share-section-title">${t.share}</h2>
                <div class="sns-share-row">${shareButtons(detail, t)}</div>
                <p id="shareStatus" class="share-row-status" role="status"></p>
            </div>
        </div>
    </div>`;
}
