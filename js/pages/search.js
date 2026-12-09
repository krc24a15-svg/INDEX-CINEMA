// =============================================================
// 検索結果（search.php?q=キーワード）
// =============================================================
// 映画名だけでなく、人物名（監督・俳優）でも探せるように search/multi を使う。
// 見つからないときは「記号を取る」「ひらがな→カタカナ」「英語で探す」の順に試す。

import { hiraToKata, yearOf } from "../core/utils.js";
import { apiLang } from "../core/lang.js";
import { tmdb } from "../core/tmdb.js";
import { getUserLists } from "../core/user-lists.js";
import { createMovieCard, metaLine, showCards, withPoster } from "../components/movie-card.js";
import { renderPagination } from "../components/pagination.js";

const SYMBOLS = /[・\s　：:！!？?=\-\.\,]/g;
const PERSON_CREDIT_JOBS = ["Director", "Writer", "Screenplay", "Producer"];

const query = new URLSearchParams(location.search).get("q") || "";
const language = apiLang();
const container = document.getElementById("searchResults");
const pageTitle = document.getElementById("pageTitle");
const searchInput = document.getElementById("searchInput");

if (query) {
    if (searchInput) searchInput.value = query;
    if (pageTitle) pageTitle.textContent = `「${query}」の検索結果`;
    search(1);
} else if (pageTitle) {
    pageTitle.textContent = "検索キーワードを入力してください";
}

/** 表記ゆれを吸収するため、試す検索語を順番に並べる */
function queryVariants() {
    const variants = [query];
    const noSymbols = query.replace(SYMBOLS, "");
    if (noSymbols && noSymbols !== query) variants.push(noSymbols);
    if (language === "ja-JP") {
        const kata = hiraToKata(query);
        if (kata !== query) variants.push(kata);
        const kataNoSymbols = hiraToKata(noSymbols);
        if (kataNoSymbols && kataNoSymbols !== noSymbols) variants.push(kataNoSymbols);
    }
    return variants;
}

function multiSearch(q, page, lang = language) {
    return tmdb("/search/multi", { language: lang, query: q, page, include_adult: "false" });
}

/** 1ページ目は、ヒットする検索語が見つかるまで順に試す */
async function firstPage() {
    for (const q of queryVariants()) {
        const data = await multiSearch(q, 1);
        if (data.results?.length) return { data, usedQuery: q };
    }
    if (language === "ja-JP") {
        const data = await multiSearch(query, 1, "en-US");
        if (data.results?.length) return { data, usedQuery: query };
    }
    return { data: { results: [], total_pages: 0 }, usedQuery: query };
}

/** 人物の出演作・監督作など（人気順に30件まで） */
async function moviesByPerson(personId) {
    try {
        const data = await tmdb(`/person/${personId}/movie_credits`, { language });
        const credits = [...(data.cast || []), ...(data.crew || []).filter(c => PERSON_CREDIT_JOBS.includes(c.job))];
        const unique = [...new Map(credits.map(m => [m.id, m])).values()];
        return unique.sort((a, b) => b.popularity - a.popularity).slice(0, 30);
    } catch (e) {
        console.warn("Person credits error", e);
        return [];
    }
}

/**
 * 検索結果の「映画」と「人物の関わった映画」をまとめる。
 * 人物は名前が検索語とちゃんと一致するときだけ使う
 * （「新海誠」で娘の「新津ちせ」がヒットして無関係な作品が出るのを防ぐ）。
 */
async function collectMovies(results, usedQuery) {
    const movies = new Map();
    const cleanQuery = usedQuery.replace(SYMBOLS, "").toLowerCase();

    await Promise.all(results.map(async item => {
        if (item.media_type === "movie" && !item.adult) {
            movies.set(item.id, item);
        } else if (item.media_type === "person") {
            const name = (item.name || "").replace(SYMBOLS, "").toLowerCase();
            if (cleanQuery && (name.includes(cleanQuery) || cleanQuery.includes(name))) {
                for (const movie of await moviesByPerson(item.id)) {
                    if (!movies.has(movie.id) && !movie.adult) movies.set(movie.id, movie);
                }
            }
        }
        // テレビ番組は詳細ページがないので出さない
    }));

    return [...movies.values()].sort((a, b) => b.popularity - a.popularity);
}

async function search(page) {
    container.innerHTML = '<p class="no-results">検索中... // SEARCHING...</p>';
    document.getElementById("pagination").innerHTML = "";
    window.scrollTo(0, 0);

    try {
        // 2ページ目以降は元の検索語のまま
        const { data, usedQuery } = page === 1
            ? await firstPage()
            : { data: await multiSearch(query, page), usedQuery: query };

        const movies = withPoster(await collectMovies(data.results || [], usedQuery));
        if (movies.length === 0) {
            container.innerHTML = `
                <div class="no-results">
                    <p>検索結果が見つかりませんでした</p>
                    <p>別のキーワードで試してみてください</p>
                </div>`;
        } else {
            const lists = await getUserLists();
            showCards(container, movies.map(movie => createMovieCard(movie, { lists, meta: metaLine(yearOf(movie.release_date)) })));
        }

        renderPagination(document.getElementById("pagination"), {
            current: page,
            total: data.total_pages,
            onSelect: search,
        });
    } catch (error) {
        console.error("検索エラー:", error);
        container.innerHTML = '<p class="no-results">エラーが発生しました</p>';
    }
}
