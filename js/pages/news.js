// =============================================================
// 映画ニュース（news.php）
// =============================================================
// api/get_news.php から記事を取り、カードにして並べる。
// カードは本物のリンク（<a>）にする。以前は「クリックされたら開く」作りで、
// Tab キーで選べず、右クリックの「新しいタブで開く」も使えなかった。

import { escapeHtml, safeUrl } from "../core/utils.js";
import { locale, section } from "../core/lang.js";
import { getJson } from "../core/api.js";

const t = section("news");
const DESC_LENGTH = 120; // 説明文はここまでで切る（カードの高さをそろえるため）

loadNews();

async function loadNews() {
    const list = document.getElementById("newsList");
    const status = document.getElementById("newsStatus");

    try {
        const data = await getJson("api/get_news.php");
        if (!data.articles?.length) {
            status.textContent = t.empty;
            return;
        }
        list.innerHTML = data.articles.map(newsCard).join("");
        status.hidden = true;
    } catch (e) {
        console.error("News Load Error:", e);
        status.textContent = t.error;
    }
}

function newsCard(article) {
    const url = safeUrl(article.url);
    const img = safeUrl(article.urlToImage, "images/no-image.svg");
    const date = new Date(article.publishedAt).toLocaleDateString(locale());
    // タグを取り除き、長い説明は切る（レイアウト崩れ防止）
    let desc = (article.description || "").replace(/<[^>]*>?/gm, "");
    if (desc.length > DESC_LENGTH) desc = desc.substring(0, DESC_LENGTH) + "...";

    const body = `
            <img src="${escapeHtml(img)}" alt="" loading="lazy" data-fallback="images/no-image.svg">
            <div class="news-text">
                <h2>${escapeHtml(article.title)}</h2>
                <p>${escapeHtml(desc)}</p>
                <div class="news-date">${escapeHtml(date)}</div>
            </div>`;
    // URL が正しくない記事はリンクにしない（javascript: などを開かないように）
    return url
        ? `<a class="news-card" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${body}</a>`
        : `<article class="news-card">${body}</article>`;
}
