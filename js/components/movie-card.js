// =============================================================
// 映画カード（ポスター + タイトル）
// =============================================================
// どの一覧ページも同じ形のカードを使う。見た目を変えたいときはここだけ直せばよい。
//
//   const card = createMovieCard(movie, { lists, rank: 1, meta: metaLine("2024") });
//   container.appendChild(card);

import { escapeHtml } from "../core/utils.js";
import { imageUrl } from "../core/tmdb.js";
import { movieBadgeHtml } from "./badge.js";

/** タイトルの下の緑の小さな文字（公開日・公開年など） */
export function metaLine(text) {
    return `<p class="movie-meta">${escapeHtml(text)}</p>`;
}

/** タイトルの下の金色のスコア表示 */
export function scoreLine(text, tag = "p") {
    return `<${tag} class="movie-score">${escapeHtml(text)}</${tag}>`;
}

/**
 * @param {object} movie TMDB の映画データ（id, title, poster_path, release_date）
 * @param {object} options
 *   lists      : { favorites, watchLater }  カードに印を付けるための映画ID一覧
 *   rank       : 左上の順位（なければ出さない）
 *   badge      : バッジのHTML（省略すると公開日と上映中の自動判定から決める）
 *   meta       : タイトルの下に入れるHTML（metaLine / scoreLine で作る）
 *   posterSize : ポスター画像のサイズ
 *   className  : カード全体のクラス
 *   rankClass  : 順位のクラス
 *   before     : カードの先頭に入れるHTML（王冠など）
 */
export function createMovieCard(movie, {
    lists = { favorites: [], watchLater: [] },
    rank = null,
    badge = undefined,
    meta = "",
    posterSize = "w300",
    className = "movie-card",
    rankClass = "rank-badge",
    before = "",
} = {}) {
    const card = document.createElement("div");
    card.className = className;
    if (movie.id) card.dataset.id = movie.id;
    // バッジを指定されなかったカードは自動で決める。
    // 上映中のデータが後から届いたときにバッジを付け直せるよう、印（data-auto-badge）を付けておく
    if (badge === undefined) {
        badge = movieBadgeHtml(movie);
        card.dataset.autoBadge = "";
    }
    if (lists.favorites.includes(movie.id)) card.classList.add("is-favorite");
    if (lists.watchLater.includes(movie.id)) card.classList.add("is-watch-later");

    const title = escapeHtml(movie.title);
    card.innerHTML = `
        ${before}
        ${rank !== null ? `<div class="${rankClass}">${rank}</div>` : ""}
        ${badge}
        <div class="movie-poster-wrapper">
            <img src="${imageUrl(movie.poster_path, posterSize)}" alt="${title}" loading="lazy">
        </div>
        <div class="movie-info">
            <h3>${title}</h3>
            ${meta}
        </div>
    `;

    if (movie.id) {
        card.addEventListener("click", () => {
            location.href = `detail.php?id=${movie.id}`;
        });
    }
    return card;
}

/** ポスター画像がある映画だけにする（一覧で画像が欠けないように） */
export function withPoster(movies) {
    return (movies || []).filter(m => m.poster_path);
}

/** container の中身をカードで置き換える */
export function showCards(container, cards) {
    container.innerHTML = "";
    const fragment = document.createDocumentFragment();
    cards.forEach(card => fragment.appendChild(card));
    container.appendChild(fragment);
}

/** 一覧の中に出すメッセージ（読み込み中・0件など） */
export function showMessage(container, text, style = "color:#fff; text-align:center;") {
    container.innerHTML = `<p style="${style}">${escapeHtml(text)}</p>`;
}
