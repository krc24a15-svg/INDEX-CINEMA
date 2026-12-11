// =============================================================
// 映画詳細ページ（detail.php?id=映画ID）
// =============================================================
// 1. TMDB から映画の情報・出演者・予告編・画像を取ってくる
// 2. view.js でHTMLを作って表示する
// 3. ボタン（お気に入り・後で見る・配信サイト）とレビューを動かす

import { apiLang } from "../../core/lang.js";
import { tmdb, imageUrl } from "../../core/tmdb.js";
import { recordView } from "../../core/view-history.js";
import { enableMarqueeClicks } from "../../components/photo-marquee.js";
import { startCrossfade } from "../../components/crossfade.js";
import { detailTexts } from "./texts.js";
import { detailHtml, heroSlideUrls } from "./view.js";
import { initListButton } from "./list-buttons.js";
import { initReviews } from "./reviews.js";

/** 「映画を見る」ポップアップの各配信サイトの検索URL */
const STREAMING_SEARCH = {
    netflixLink: q => `https://www.netflix.com/search?q=${q}`,
    primeLink: q => `https://www.amazon.co.jp/s?k=${q}&i=instant-video`,
    huluLink: q => `https://www.hulu.jp/search?q=${q}`,
    unextLink: q => `https://video.unext.jp/freeword?query=${q}`,
    disneyLink: q => `https://www.google.com/search?q=${q}+Disney%2B`,
    fodLink: q => `https://fod.fujitv.co.jp/search/?keyword=${q}`,
    dAnimeLink: q => `https://animestore.docomo.ne.jp/animestore/model_search?searchKey=${q}`,
};

const container = document.getElementById("movie-detail");
const movieId = Number(new URLSearchParams(location.search).get("id"));

if (!container) {
    // 詳細ページ以外で読み込まれた
} else if (!Number.isInteger(movieId) || movieId <= 0) {
    container.innerHTML = "<p>映画IDがありません。</p>";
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
            tmdb(`/movie/${movieId}`, { language }),
            optional(tmdb(`/movie/${movieId}/credits`, { language }), { cast: [], crew: [] }, "Credits"),
            optional(findTrailer(), null, "Video"),
            optional(tmdb(`/movie/${movieId}/images`), { backdrops: [] }, "Images"),
        ]);
        showDetail({ detail, credits, trailer, images });
    } catch (e) {
        console.error("Load Detail Error:", e);
        container.innerHTML = "<p>情報の読み込みに失敗しました。</p>";
    }
}

function showDetail(data) {
    const { detail } = data;
    const t = detailTexts();
    container.innerHTML = detailHtml(data, t);
    enableMarqueeClicks(container);
    startCrossfade(document.getElementById("detailHero"), heroSlideUrls(data.detail, data.images));
    setBackground(detail);

    initListButton("favorite", detail.id, t);
    initListButton("watchLater", detail.id, t);
    initReviews(detail.id, t);
    initWatchPopup(detail.title);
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

/** 「映画を見る」→ 配信サイトで探すポップアップ */
function initWatchPopup(title) {
    const popup = document.getElementById("watchPopup");
    if (!popup) return;

    const q = encodeURIComponent(title);
    for (const [id, url] of Object.entries(STREAMING_SEARCH)) {
        const link = document.getElementById(id);
        if (link) {
            link.href = url(q);
            link.rel = "noopener";
        }
    }
    document.getElementById("dynamicWatchButton")?.addEventListener("click", () => { popup.style.display = "block"; });
    document.getElementById("closePopup")?.addEventListener("click", () => { popup.style.display = "none"; });
}
