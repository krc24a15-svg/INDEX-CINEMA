// =============================================================
// 横に流れ続ける写真の帯（詳細ページ・映画館ページ）
// =============================================================
// 写真をクリックすると大きな画像を新しいタブで開く。

import { imageUrl } from "../core/tmdb.js";

/** 帯が途切れないように、少ないときは繰り返して min 枚以上・max 枚以下にする */
function fillUp(paths, min, max) {
    if (paths.length === 0) return [];
    let result = [...paths];
    while (result.length < min) result = result.concat(paths);
    return result.slice(0, max);
}

/**
 * @param {string[]} paths TMDB の画像パス
 * @returns {string} HTML（.photo-marquee-full の中身）
 */
export function photoMarqueeHtml(paths, { min = 15, max = 40, thumbSize = "w500" } = {}) {
    const items = fillUp(paths, min, max).map(path => `
        <div class="marquee-item" data-full="${imageUrl(path, "original")}">
            <img src="${imageUrl(path, thumbSize)}" alt="">
        </div>`).join("");

    // 同じ並びを2回つなげて、ループしても切れ目が見えないようにする
    return `
        <div class="photo-marquee-full">
            <div class="photo-marquee-track">${items}${items}</div>
        </div>`;
}

/** root の中の写真をクリックしたら、大きな画像を開く */
export function enableMarqueeClicks(root) {
    root.addEventListener("click", e => {
        const item = e.target.closest(".marquee-item");
        if (item?.dataset.full) window.open(item.dataset.full, "_blank", "noopener");
    });
}
