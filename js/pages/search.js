// =============================================================
// 検索結果（search.php?q=キーワード&type=movie|person）
// =============================================================
// 探すものをタブで選べる。
//   作品（type=movie） : 作品名で探す（search/movie。ページ分けもこれに合わせる）。
//                         1ページ目だけ人物も探し（search/person）、名前が合った人がいれば、
//                         上にその人のカード（人物のページへ）、下の作品にその人の代表作を混ぜる
//   人物（type=person）: 俳優・監督など人物そのものを探す。押すと人物のページ（person.php）へ
// 見つからないときは「記号を取る」「ひらがな→カタカナ」「英語で探す」の順に試す。
// ページの上には「よく検索されているキーワード」（api/get_search_ranking.php）を出す。

import { escapeHtml, hiraToKata, yearOf } from "../core/utils.js";
import { apiLang, pickLang } from "../core/lang.js";
import { tmdb, imageUrl } from "../core/tmdb.js";
import { getJson } from "../core/api.js";
import { getUserLists } from "../core/user-lists.js";
import { saveSearchHistory } from "../core/search-history.js";
import { createMovieCard, metaLine, showCards, withPoster } from "../components/movie-card.js";
import { renderPagination } from "../components/pagination.js";
import { departmentName, isSearchablePerson } from "../data/crew-jobs.js";

const SYMBOLS = /[・\s　：:！!？?=\-\.\,]/g;
// 人物から映画を集めるときは、出演作と監督作だけ（検索で出す人物を俳優と監督に絞ったのに合わせる）
const PERSON_CREDIT_JOBS = ["Director"];
const PEOPLE_LIMIT = 3;
// 上に出した人物1人につき、作品の結果に混ぜる代表作の数（全部の作品は人物のページで見られる）
const WORKS_PER_PERSON = 20;

const container = document.getElementById("searchResults");
const query = container?.dataset.query || "";
const type = container?.dataset.type === "person" ? "person" : "movie";
const language = apiLang();

const t = pickLang({
    ja: {
        title: q => `「${q}」の検索結果`,
        noQuery: "検索",
        enterKeyword: "キーワードを入力するか、よく検索されているキーワードから選んでください。",
        searching: "検索中... // SEARCHING...",
        noResults: "検索結果が見つかりませんでした",
        tryAnother: "別のキーワードで試してみてください",
        tryPerson: "人物の名前なら「人物」タブで探せます",
        tryMovie: "映画のタイトルなら「作品」タブで探せます",
        error: "エラーが発生しました",
        tabMovie: "作品", tabPerson: "人物",
        ranking: "よく検索されているキーワード", period: days => `（${days}日間）`,
        peopleCount: n => `${n}人`,
        placeholderMovie: "映画のタイトル・俳優・監督で探す",
        placeholderPerson: "俳優・監督の名前で探す",
        knownFor: "代表作",
        people: "人物",
    },
    en: {
        title: q => `Results for "${q}"`,
        noQuery: "Search",
        enterKeyword: "Type a keyword, or pick one of the popular searches.",
        searching: "Searching...",
        noResults: "No results found",
        tryAnother: "Try another keyword",
        tryPerson: "Looking for a person? Try the People tab",
        tryMovie: "Looking for a movie? Try the Movies tab",
        error: "Something went wrong",
        tabMovie: "Movies", tabPerson: "People",
        ranking: "Popular searches", period: days => ` (${days} days)`,
        peopleCount: n => `${n}`,
        placeholderMovie: "Search by title, actor or director",
        placeholderPerson: "Search by actor or director name",
        knownFor: "Known for",
        people: "People",
    },
});

updatePageText();
loadRanking();
if (query) {
    saveSearchHistory(query);
    const headerInput = document.getElementById("searchInput");
    if (headerInput) headerInput.value = query;
    search(1);
} else {
    container.innerHTML = `<p class="no-results">${escapeHtml(t.enterKeyword)}</p>`;
}

function updatePageText() {
    document.getElementById("pageTitle").textContent = query ? t.title(query) : t.noQuery;
    document.getElementById("tab-movie").textContent = t.tabMovie;
    document.getElementById("tab-person").textContent = t.tabPerson;
    document.getElementById("text-ranking").textContent = t.ranking;
    document.getElementById("text-people").textContent = t.people;
    const input = document.getElementById("searchPageInput");
    if (input) input.placeholder = type === "person" ? t.placeholderPerson : t.placeholderMovie;
}

// ----------------------------------------------------------------
// よく検索されているキーワード
// ----------------------------------------------------------------

async function loadRanking() {
    const section = document.getElementById("searchRanking");
    const list = document.getElementById("searchRankingList");
    if (!section || !list) return;
    try {
        const data = await getJson("api/get_search_ranking.php");
        if (!data.keywords?.length) return;
        document.getElementById("text-ranking-period").textContent = t.period(data.days);
        list.innerHTML = data.keywords.map((item, i) => {
            const href = `search.php?${new URLSearchParams({ q: item.keyword, type })}`;
            const current = item.keyword === query ? ' aria-current="true"' : "";
            return `
                <li>
                    <a href="${escapeHtml(href)}" class="search-ranking-item"${current}>
                        <span class="search-ranking-rank">${i + 1}</span>
                        <span class="search-ranking-word">${escapeHtml(item.keyword)}</span>
                        <span class="search-ranking-count"><i class="fa-solid fa-user"></i> ${escapeHtml(t.peopleCount(item.count))}</span>
                    </a>
                </li>`;
        }).join("");
        section.hidden = false;
    } catch (e) {
        // ランキングが出なくても検索はできるので、欄を出さないだけにする
        console.warn("Search ranking error", e);
    }
}

// ----------------------------------------------------------------
// 検索
// ----------------------------------------------------------------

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

/** TMDB の検索（path は /search/movie か /search/person） */
function searchApi(path, q, page, lang = language) {
    return tmdb(path, { language: lang, query: q, page, include_adult: "false" });
}

// 1ページ目で当たった検索語と言語。2ページ目以降も同じものを使う（カタカナに直して当たったなら、続きもカタカナで）
const found = {};

/** 1ページ目は、ヒットする検索語が見つかるまで順に試す */
async function firstPage(path) {
    const tries = queryVariants().map(q => ({ q, lang: language }));
    if (language === "ja-JP") tries.push({ q: query, lang: "en-US" });
    for (const attempt of tries) {
        const data = await searchApi(path, attempt.q, 1, attempt.lang);
        if (data.results?.length) {
            found[path] = attempt;
            return { data, usedQuery: attempt.q };
        }
    }
    found[path] = { q: query, lang: language };
    return { data: { results: [], total_pages: 0 }, usedQuery: query };
}

/** 2ページ目以降 */
function nextPage(path, page) {
    const { q, lang } = found[path] || { q: query, lang: language };
    return searchApi(path, q, page, lang);
}

/** 人物の出演作・監督作（人気順に WORKS_PER_PERSON 件まで） */
async function moviesByPerson(personId) {
    try {
        const data = await tmdb(`/person/${personId}/movie_credits`, { language });
        const credits = [...(data.cast || []), ...(data.crew || []).filter(c => PERSON_CREDIT_JOBS.includes(c.job))];
        const unique = [...new Map(credits.map(m => [m.id, m])).values()];
        return unique.sort((a, b) => b.popularity - a.popularity).slice(0, WORKS_PER_PERSON);
    } catch (e) {
        console.warn("Person credits error", e);
        return [];
    }
}

/** 名前の比べやすい形（記号・空白を取り、小文字に） */
function cleanName(text) {
    return (text || "").replace(SYMBOLS, "").toLowerCase();
}

/**
 * 名前が検索語と合う人物を選ぶ（作品タブの上の欄に出す人。PEOPLE_LIMIT 人まで）。
 * 俳優か監督で、名前が検索語とちゃんと一致するときだけ
 * （「新海誠」で娘の「新津ちせ」がヒットして無関係な作品が出るのを防ぐ）。
 */
function matchedPeople(results, usedQuery) {
    const cleanQuery = cleanName(usedQuery);
    return results
        .filter(person => !person.adult && isSearchablePerson(person))
        // 日本語表示で「Tom Cruise」と打った人のために、元の言語の名前（original_name）とも比べる
        .filter(person => [person.name, person.original_name].some(raw => {
            const name = cleanName(raw);
            return cleanQuery && name && (name.includes(cleanQuery) || cleanQuery.includes(name));
        }))
        // 写真のある人を先に、その中では注目度の高い順に
        .sort((a, b) => Boolean(b.profile_path) - Boolean(a.profile_path) || b.popularity - a.popularity)
        .slice(0, PEOPLE_LIMIT);
}

/** 作品名で見つかった映画に、人物の代表作を混ぜて、注目度の高い順に並べる */
async function mergeWorks(movies, people) {
    const merged = new Map(movies.filter(m => !m.adult).map(m => [m.id, m]));
    const works = await Promise.all(people.map(person => moviesByPerson(person.id)));
    for (const movie of works.flat()) {
        if (!merged.has(movie.id) && !movie.adult) merged.set(movie.id, movie);
    }
    return [...merged.values()].sort((a, b) => b.popularity - a.popularity);
}

/** 作品の検索結果の上に、名前が合った人物を出す（いなければ欄ごと隠す） */
function showPeople(people) {
    const section = document.getElementById("searchPeople");
    const list = document.getElementById("searchPeopleList");
    if (!section || !list) return;
    list.replaceChildren(...people.map(personCard));
    section.hidden = people.length === 0;
}

/** 人物のカード（顔写真・名前・何をしている人か・代表作） */
function personCard(person) {
    const knownFor = (person.known_for || [])
        .filter(work => work.media_type === "movie")
        .slice(0, 3)
        .map(work => work.title)
        .join(" / ");
    const card = document.createElement("a");
    card.className = "person-card";
    card.href = `person.php?id=${person.id}`;
    card.innerHTML = `
        <div class="person-card-photo">
            <img src="${imageUrl(person.profile_path, "w185", "images/no-person.svg")}" alt="" loading="lazy">
        </div>
        <div class="person-card-info">
            <h3>${escapeHtml(person.name)}</h3>
            ${person.known_for_department ? `<p class="person-card-dept">${escapeHtml(departmentName(person.known_for_department))}</p>` : ""}
            ${knownFor ? `<p class="person-card-known"><span>${escapeHtml(t.knownFor)}:</span> ${escapeHtml(knownFor)}</p>` : ""}
        </div>`;
    return card;
}

function showNoResults() {
    const hint = type === "person" ? t.tryMovie : t.tryPerson;
    container.innerHTML = `
        <div class="no-results">
            <p>${escapeHtml(t.noResults)}</p>
            <p>${escapeHtml(t.tryAnother)}</p>
            <p class="no-results-hint">${escapeHtml(hint)}</p>
        </div>`;
}

async function search(page) {
    container.innerHTML = `<p class="no-results">${escapeHtml(t.searching)}</p>`;
    container.classList.toggle("person-grid", type === "person");
    document.getElementById("pagination").innerHTML = "";
    showPeople([]);
    if (page > 1) window.scrollTo(0, 0);

    try {
        let totalPages;
        if (type === "person") {
            const data = page === 1 ? (await firstPage("/search/person")).data : await nextPage("/search/person", page);
            totalPages = data.total_pages;
            // 写真のある人を先に（写真のない人は同名の別人であることが多い）
            const people = (data.results || [])
                .filter(person => !person.adult && isSearchablePerson(person))
                .sort((a, b) => Boolean(b.profile_path) - Boolean(a.profile_path) || b.popularity - a.popularity);
            if (people.length === 0) showNoResults();
            else showCards(container, people.map(personCard));
        } else {
            // 作品は作品名の検索でページを分ける（どのページにも作品が並ぶように）。
            // 人物とその代表作は1ページ目だけ（2ページ目以降は作品の続きを見たい人なので）
            let movieData, people = [];
            if (page === 1) {
                const [movieResult, personResult] = await Promise.all([firstPage("/search/movie"), firstPage("/search/person")]);
                movieData = movieResult.data;
                people = matchedPeople(personResult.data.results || [], personResult.usedQuery);
            } else {
                movieData = await nextPage("/search/movie", page);
            }
            totalPages = movieData.total_pages;
            // 作品を混ぜるのは、名前をフルで打った人だけ（「新海誠」なら混ぜる。「木村」「ハリー」のような
            // 名前の一部では、関係の薄い人の作品が何十件も混ざって、探している作品が埋もれるので人物カードだけ）
            const typed = cleanName(found["/search/person"]?.q);
            const fullMatches = people.filter(person => [person.name, person.original_name].some(name => cleanName(name) === typed));
            const movies = withPoster(await mergeWorks(movieData.results || [], fullMatches));
            showPeople(people);
            if (movies.length === 0) {
                showNoResults();
            } else {
                const lists = await getUserLists();
                showCards(container, movies.map(movie => createMovieCard(movie, { lists, meta: metaLine(yearOf(movie.release_date)) })));
            }
        }

        renderPagination(document.getElementById("pagination"), {
            current: page,
            total: totalPages,
            onSelect: search,
        });
    } catch (error) {
        console.error("検索エラー:", error);
        container.innerHTML = `<p class="no-results">${escapeHtml(t.error)}</p>`;
    }
}
