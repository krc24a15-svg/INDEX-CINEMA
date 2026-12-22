// =============================================================
// 詳細ページ：映画情報のHTMLを組み立てる
// =============================================================

import { escapeHtml } from "../../core/utils.js";
import { getLang, isJapanese, locale, text } from "../../core/lang.js";
import { imageUrl } from "../../core/tmdb.js";
import { genreDisplayName } from "../../data/genres.js";
import { CREW_JOBS } from "../../data/crew-jobs.js";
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
 * 予告編の表紙（場面写真＋再生ボタン）
 *   最初から YouTube を埋め込むと、読み込みが終わるまで黒い四角に見える。
 *   代わりに TMDB の場面写真を表紙にして、再生ボタンを押したときに初めて YouTube を読み込む（trailerIframe）。
 *   ページが軽くなり、予告編を見ない人の閲覧情報が YouTube に送られることもない。
 */
function trailerCover(key, detail, t) {
    const cover = detail.backdrop_path ? imageUrl(detail.backdrop_path, "w1280") : "";
    return `
        <button type="button" class="trailer-cover" data-youtube-key="${escapeHtml(key)}" aria-label="${escapeHtml(t.playTrailer)}">
            ${cover ? `<img src="${cover}" alt="" loading="lazy">` : ""}
            <span class="trailer-play" aria-hidden="true"><i class="fa-solid fa-play"></i></span>
            <span class="trailer-label">${escapeHtml(t.playTrailer)}</span>
        </button>`;
}

/** 再生ボタンを押したあとに入れる YouTube（autoplay=1 で、押したらすぐ再生する） */
export function trailerIframe(key) {
    const src = `https://www.youtube.com/embed/${encodeURIComponent(key)}?autoplay=1`;
    return `<iframe src="${src}" title="Trailer" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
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

/**
 * 日本の劇場公開日（"2008-08-09"）。なければ null
 *   TMDB の国ごとの公開日（release_dates）から選ぶ。
 *   東京での先行上映（note に「Tokyo」など）は除き、ふつうの劇場公開（type 3）のいちばん早い日にする。
 *   劇場公開がなければ、限定公開（type 2）。
 */
export function japanReleaseDate(detail) {
    const jp = detail.release_dates?.results?.find(r => r.iso_3166_1 === "JP")?.release_dates || [];
    const earliest = list => list.map(r => r.release_date.slice(0, 10)).sort()[0] ?? null;
    return earliest(jp.filter(r => r.type === 3 && !r.note))
        ?? earliest(jp.filter(r => r.type === 3))
        ?? earliest(jp.filter(r => r.type === 2));
}

/** "2008-08-09" → 「2008年8月9日」/「August 9, 2008」 */
export function formatDate(dateText) {
    const [y, m, d] = (dateText || "").split("-").map(Number);
    if (!y || !m || !d) return null;
    return new Intl.DateTimeFormat(locale(), { year: "numeric", month: "long", day: "numeric" })
        .format(new Date(y, m - 1, d));
}

function specs(detail, t) {
    const lang = getLang();
    const runtime = detail.runtime
        // {0} 時間・{1} 分（「2時間5分」「2h 5m」）
        ? text("detail.runtimeFormat", Math.floor(detail.runtime / 60), detail.runtime % 60)
        : t.unknown;
    // 日本の公開日があればそれを、なければ世界で最初の公開日を出す
    const jpDate = japanReleaseDate(detail);
    const release = formatDate(jpDate || detail.release_date) || t.unknown;
    // 国名は国コード（GB など）から、今の言語の名前にする（TMDB の name は英語のため）
    const regionNames = new Intl.DisplayNames([lang], { type: "region" });
    const countries = (detail.production_countries || []).slice(0, 3)
        .map(c => { try { return regionNames.of(c.iso_3166_1); } catch { return c.name; } })
        .join(text("common.listSeparator")) || t.unknown;
    // $185M・$1B のように短く
    const money = amount => amount
        ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 }).format(amount)
        : t.unknown;

    return [
        [t.runtime, runtime],
        [jpDate ? t.releaseJp : t.release, release],
        [t.country, countries],
        [t.budget, money(detail.budget)],
        [t.revenue, money(detail.revenue)],
    ];
}

/** 役職（英語）→ 表示する名前・並び順 */
const JOB_ORDER = new Map(CREW_JOBS.map(([job], i) => [job, i]));
const JOB_NAMES_JA = new Map(CREW_JOBS);
const MAX_STAFF_GROUPS = 12;
const MAX_NAMES_PER_JOB = 4;

/**
 * スタッフを役職ごとにまとめる（「プロデューサー：A、B、ほか2名」）
 *   監督・脚本・音楽は上に大きく出すので除く。同じ人が同じ役職で2回入っていても1回にする。
 */
function staffGroupsHtml(crew, t) {
    const groups = new Map();
    for (const c of crew) {
        if (MAIN_STAFF_JOBS.includes(c.job)) continue;
        if (!groups.has(c.job)) groups.set(c.job, []);
        const names = groups.get(c.job);
        if (!names.includes(c.name)) names.push(c.name);
    }
    const rank = job => JOB_ORDER.get(job) ?? CREW_JOBS.length;
    return [...groups.entries()]
        .sort(([a, x], [b, y]) => rank(a) - rank(b) || y.length - x.length)
        .slice(0, MAX_STAFF_GROUPS)
        .map(([job, names]) => {
            // 役職の名前は TMDB が英語でしか持っていないので、日本語だけ訳の表（JOB_NAMES_JA）を使う
            const label = isJapanese() ? (JOB_NAMES_JA.get(job) ?? job) : job;
            const shown = names.slice(0, MAX_NAMES_PER_JOB).join(text("common.nameSeparator"));
            const rest = names.length - MAX_NAMES_PER_JOB;
            return `
            <div class="staff-group">
                <dt class="staff-role">${escapeHtml(label)}</dt>
                <dd class="staff-names">${escapeHtml(shown)}${rest > 0 ? ` <span class="staff-more">${escapeHtml(t.others(rest))}</span>` : ""}</dd>
            </div>`;
        }).join("");
}

/**
 * @param {object} data { detail, credits, trailer, englishOverview }（場面写真・おすすめは main.js が別に入れる）
 *   englishOverview: 日本語のあらすじがないときに出す英語のあらすじ（なければ空）
 * @param {object} t    detailTexts()
 */
export function detailHtml({ detail, credits, trailer, englishOverview = "" }, t) {
    const genreTags = (detail.genres || []).map(g => {
        const name = genreDisplayName(g.name);
        return `<a href="${genreMoviesUrl([g.id])}" class="genre-tag-simple">${escapeHtml(name)}</a>`;
    }).join("");

    // キャストを押すと、その人の人物ページ（出演作の一覧など）へ
    const castHtml = credits.cast.slice(0, 10).map(c => `
        <a class="cast-circle-box" href="person.php?id=${c.id}">
            <img src="${imageUrl(c.profile_path, "w185", "images/no-person.svg")}" class="cast-circle-img" alt="">
            <div class="cast-name-text">${escapeHtml(c.name)}</div>
            <div class="cast-role-text">${escapeHtml(c.character)}</div>
        </a>`).join("");

    // 監督も人物ページへのリンクにする（監督の別の作品を探せるように）
    const directorPerson = credits.crew.find(c => c.job === "Director");
    const directorHtml = directorPerson
        ? `<a class="person-link" href="person.php?id=${directorPerson.id}">${escapeHtml(directorPerson.name)}</a>`
        : escapeHtml(t.noInfo);
    // 同じ人が「脚本」と「Writer」の両方に入っていることがあるので、名前の重なりを除く
    const writers = [...new Set(credits.crew.filter(c => ["Screenplay", "Writer"].includes(c.job)).map(c => c.name))].slice(0, 2).join(", ") || t.noInfo;
    const music = credits.crew.find(c => ["Original Music Composer", "Music"].includes(c.job))?.name || t.noInfo;

    const staffHtml = staffGroupsHtml(credits.crew, t);
    // あらすじ：日本語がなければ英語を、それもなければ「ありません」
    const overview = detail.overview || englishOverview;
    const overviewNote = !detail.overview && englishOverview ? `<p class="overview-note">${t.englishOnly}</p>` : "";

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

        <div class="detail-body">
            <div class="detail-main-header">
                <h1 class="detail-title-text">${escapeHtml(detail.title)}</h1>
                <div class="detail-meta-row">
                    ${genreTags}
                    <span class="rating-star-text">★${Number(detail.vote_average || 0).toFixed(1)}</span>
                    <span class="rating-vote-count">${t.voteCount((Number(detail.vote_count) || 0).toLocaleString(locale()))}</span>
                </div>
            </div>

            <div class="detail-content-cols">
                <div class="content-left">
                    <h2 class="section-title-bar">${t.overview}</h2>
                    <p class="overview-text-p">${escapeHtml(overview || t.noOverview)}</p>
                    ${overviewNote}
                    <!-- 押すと「この映画を見る」画面（配信サービスの一覧）が開く。main.js -->
                    <button type="button" id="dynamicWatchButton" class="watch-btn-simple">${t.watch}</button>
                </div>

                <div class="content-right">
                    <div class="action-btns-box">
                        <button id="watchLaterBtn" class="action-btn-small">${t.watchLater}</button>
                        <button id="favoriteBtn" class="action-btn-small">${t.addToFav}</button>
                    </div>
                    <table class="spec-info-table">${specRows}</table>
                    <!-- 件数は感想を読み込んだあと reviews.js が入れる -->
                    <button type="button" id="reviewBtn" class="review-text-link">${t.reviewsLink}</button>
                </div>
            </div>

            <div class="bottom-trailer-area">
                <h2 class="section-title-bar">${t.trailer}</h2>
                ${trailer ? `<div class="trailer-wrapper-large">${trailerCover(trailer.key, detail, t)}</div>` : `<p>${t.noTrailer}</p>`}
            </div>

            <div class="cast-section-area">
                <h2 class="section-title-bar">${t.cast}</h2>
                <div class="cast-circles-row">${castHtml}</div>
            </div>

            <div class="main-staff-3cols">
                <div class="staff-3col-box">
                    <span class="staff-3col-label">${t.director}</span>
                    <span class="staff-3col-value">${directorHtml}</span>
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
                <dl class="staff-groups">${staffHtml}</dl>
            </div>

            <div class="prod-company-area">
                <h2 class="section-title-bar">${t.companies}</h2>
                <div class="company-logo-grid">${companiesHtml}</div>

                <h2 class="section-title-bar share-section-title">${t.share}</h2>
                <div class="sns-share-row">${shareButtons(detail, t)}</div>
                <p id="shareStatus" class="share-row-status" role="status"></p>
            </div>

            <!-- おすすめの映画（TMDB のおすすめ）。main.js がカードを入れる。1本もなければ出さない -->
            <section id="recommendSection" class="recommend-area" hidden>
                <h2 class="section-title-bar">${t.recommendations}</h2>
                <div id="recommendRow" class="recommend-row"></div>
            </section>
        </div>
    </div>`;
}
