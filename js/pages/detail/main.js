// =============================================================
// 映画詳細ページ（detail.php?id=映画ID）
// =============================================================
// 1. TMDB から映画の情報・出演者・予告編・画像を取ってくる
// 2. view.js でHTMLを作って表示する
// 3. ボタン（お気に入り・後で見る・映画を見る・シェア）と感想を動かす

import { apiLang } from "../../core/lang.js";
import { tmdb, imageUrl } from "../../core/tmdb.js";
import { recordView } from "../../core/view-history.js";
import { enableMarqueeClicks, photoMarqueeHtml } from "../../components/photo-marquee.js";
import { startCrossfade } from "../../components/crossfade.js";
import { detailTexts } from "./texts.js";
import { distinctImages } from "../../core/image-fingerprint.js";
import { detailHtml, movieShareUrl, photoCandidates, trailerIframe } from "./view.js";
import { initListButton } from "./list-buttons.js";
import { initReviews } from "./reviews.js";
import { canUseNativeShare, copyText, shareText, shareWithDevice } from "../../core/share.js";
import { initWatchDialog } from "./watch.js";
import { getUserLists } from "../../core/user-lists.js";
import { createMovieCard, withPoster } from "../../components/movie-card.js";

const HERO_MAX_SLIDES = 10;   // 上の枠で切り替える写真の数
const MARQUEE_MAX_PHOTOS = 15; // 流れる写真の数（表示が小さいので15種類あれば十分）
const MAX_RECOMMENDATIONS = 12; // おすすめの映画の数

/**
 * 映画の情報と一緒に「ついでに」取ってくるもの（1回の問い合わせで済む）
 *   release_dates   : 国ごとの公開日（日本の公開日を出す）
 *   watch/providers : 配信サービス（「映画を見る」の画面）
 *   recommendations : おすすめの映画
 */
const APPEND = "release_dates,watch/providers,recommendations";

const container = document.getElementById("movie-detail");
const t = detailTexts();

/** 読み込めなかったときなどのお知らせ（文字として入れる） */
function showError(text) {
    const p = document.createElement("p");
    p.className = "detail-error";
    p.textContent = text;
    container.replaceChildren(p);
}
const movieId = Number(new URLSearchParams(location.search).get("id"));

if (!container) {
    // 詳細ページ以外で読み込まれた
} else if (!Number.isInteger(movieId) || movieId <= 0) {
    showError(t.noId);
} else {
    recordView(movieId); // 「あなたへのおすすめ」用
    loadMovieDetail();
}

/** 予告編（今の言語になければ英語版を探す） */
async function findTrailer() {
    const pick = videos => (videos.results || []).find(v => v.type === "Trailer" && v.site === "YouTube");
    let trailer = pick(await tmdb(`/movie/${movieId}/videos`, { language: apiLang() }));
    if (!trailer && apiLang() !== "en-US") {
        trailer = pick(await tmdb(`/movie/${movieId}/videos`, { language: "en-US" }));
    }
    return trailer ?? null;
}

/** 失敗しても困らない情報は、失敗したら代わりの値を使う */
async function optional(promise, fallback, label) {
    try {
        return await promise;
    } catch (e) {
        console.warn(`${label} error`, e);
        return fallback;
    }
}

async function loadMovieDetail() {
    try {
        const language = apiLang();
        const [detail, credits, trailer, images] = await Promise.all([
            tmdb(`/movie/${movieId}`, { language, append_to_response: APPEND }),
            optional(tmdb(`/movie/${movieId}/credits`, { language }), { cast: [], crew: [] }, "Credits"),
            optional(findTrailer(), null, "Video"),
            optional(tmdb(`/movie/${movieId}/images`), { backdrops: [] }, "Images"),
        ]);
        // 日本語のあらすじがない映画は、英語のあらすじを取ってくる（取れなくても困らない）
        const englishOverview = !detail.overview && language !== "en-US"
            ? (await optional(tmdb(`/movie/${movieId}`, { language: "en-US" }), {}, "English overview")).overview || ""
            : "";
        showDetail({ detail, credits, trailer, images, englishOverview });
    } catch (e) {
        console.error("Load Detail Error:", e);
        showError(t.loadError);
    }
}

function showDetail(data) {
    const { detail } = data;
    document.title = `${detail.title} | INDEX CINEMA`; // タブがたくさん開いていても見分けられるように
    container.innerHTML = detailHtml(data, t);
    enableMarqueeClicks(container);
    showPhotos(detail, data.images);
    setBackground(detail);

    initListButton("favorite", detail.id, t);
    initListButton("watchLater", detail.id, t);
    initReviews(detail.id, t);
    initWatchDialog(detail, t);
    initShareButtons(detail, t);
    initTrailer();
    showRecommendations(detail);
}

/** 予告編の表紙の再生ボタンを押したら、表紙を YouTube に入れ替える */
function initTrailer() {
    const cover = container.querySelector(".trailer-cover");
    cover?.addEventListener("click", () => {
        cover.outerHTML = trailerIframe(cover.dataset.youtubeKey);
    }, { once: true });
}

/** 「この映画が好きな人におすすめ」（TMDB のおすすめ。ポスターのない映画は除く） */
async function showRecommendations(detail) {
    const movies = withPoster(detail.recommendations?.results).slice(0, MAX_RECOMMENDATIONS);
    if (movies.length === 0) return;
    const lists = await getUserLists();
    document.getElementById("recommendRow").replaceChildren(...movies.map(movie => createMovieCard(movie, { lists })));
    document.getElementById("recommendSection").hidden = false;
}

/** シェアの「リンクをコピー」「その他のアプリ（スマホだけ）」 */
function initShareButtons(detail, t) {
    const url = movieShareUrl(detail.id);
    const status = document.getElementById("shareStatus");
    document.getElementById("shareCopyBtn").addEventListener("click", async () => {
        status.textContent = (await copyText(url)) ? t.linkCopied : t.copyFailed;
    });
    const more = document.getElementById("shareMoreBtn");
    more.hidden = !canUseNativeShare();
    more.addEventListener("click", () => shareWithDevice({ title: detail.title, text: shareText("movie", detail.title), url }));
}

/**
 * 上の枠（切り替わる写真）と流れる写真
 *   TMDB には同じ写真が別ファイルで何度も登録されていることがあるので、
 *   画像の「指紋」を比べて、見た目が同じものを除いてから並べる。
 *   指紋は小さい画像（w300）でとり、流れる写真にもその w300 をそのまま使う（2回ダウンロードしない）。
 */
async function showPhotos(detail, images) {
    const hero = document.getElementById("detailHero");
    const marquee = document.getElementById("detailMarquee");
    const candidates = photoCandidates(detail, images);
    if (candidates.length === 0) {
        startCrossfade(hero, ["images/no-image.svg"]);
        marquee?.remove();
        return;
    }

    const photos = await distinctImages(candidates, path => imageUrl(path, "w300"), MARQUEE_MAX_PHOTOS);
    startCrossfade(hero, photos.slice(0, HERO_MAX_SLIDES).map(path => imageUrl(path, "w1280")));
    if (marquee) {
        marquee.innerHTML = photoMarqueeHtml(photos, {
            min: MARQUEE_MAX_PHOTOS, max: MARQUEE_MAX_PHOTOS, thumbSize: "w300", crossOrigin: true,
        });
    }
}

/** ページ全体の背景にうっすら映画の画像を敷く */
function setBackground(detail) {
    const bg = detail.backdrop_path || detail.poster_path;
    if (!bg) return;
    let overlay = document.getElementById("bg-overlay");
    if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "bg-overlay";
        document.body.appendChild(overlay);
    }
    // 暗くしてうっすら敷くだけなので、原寸（4K・約800KB）ではなく 1280px 幅で十分
    overlay.style.backgroundImage = `url(${imageUrl(bg, "w1280")})`;
}

