// =============================================================
// 人物のページ（person.php?id=TMDBの人物ID）
// =============================================================
// 検索の「人物」タブや、詳細ページのキャストから来る。
//   上：顔写真・名前・仕事の分野・生年月日・出身地・経歴
//   下：関わった映画（出演作 / スタッフとして）を、人気順か新しい順で
// 経歴は日本語がないことが多いので、そのときは英語の経歴を出す。

import { escapeHtml, formatSlashDate } from "../core/utils.js";
import { apiLang, pickLang } from "../core/lang.js";
import { tmdb, imageUrl } from "../core/tmdb.js";
import { getUserLists } from "../core/user-lists.js";
import { createMovieCard, metaLine, showCards, showMessage, withPoster } from "../components/movie-card.js";
import { departmentName, jobName } from "../data/crew-jobs.js";

const BIO_SHORT_CHARS = 220; // これより長い経歴は「続きを読む」で開く
const personId = Number(new URLSearchParams(location.search).get("id"));
const profile = document.getElementById("personProfile");
const worksSection = document.getElementById("personWorks");
const grid = document.getElementById("workGrid");

const t = pickLang({
    ja: {
        notFound: "人物が見つかりませんでした。",
        error: "読み込みに失敗しました。",
        born: "生年月日", died: "没年月日", place: "出身地",
        age: n => `（${n}歳）`,
        bio: "経歴", noBio: "経歴はまだ登録されていません。", bioEnglish: "※ 日本語の経歴がないため、英語で表示しています",
        more: "続きを読む", less: "閉じる",
        cast: "出演作", crew: "スタッフとして", popular: "人気順", newest: "新しい順",
        as: role => `${role} 役`,
        noWorks: "作品が見つかりませんでした。",
        tbd: "公開日未定",
    },
    en: {
        notFound: "Person not found.",
        error: "Failed to load.",
        born: "Born", died: "Died", place: "Birthplace",
        age: n => ` (age ${n})`,
        bio: "Biography", noBio: "No biography yet.", bioEnglish: "",
        more: "Read more", less: "Show less",
        cast: "Acting", crew: "Crew", popular: "Popular", newest: "Newest",
        as: role => `as ${role}`,
        noWorks: "No movies found.",
        tbd: "TBA",
    },
});

let works = { cast: [], crew: [] };
let currentWork = "cast";
let currentSort = "popular";
let lists = { favorites: [], watchLater: [] };

updatePageText();
init();

function updatePageText() {
    document.getElementById("tab-cast").textContent = t.cast;
    document.getElementById("tab-crew").textContent = t.crew;
    document.getElementById("sort-popular").textContent = t.popular;
    document.getElementById("sort-new").textContent = t.newest;
}

async function init() {
    if (!personId) {
        showMessage(profile, t.notFound);
        return;
    }
    try {
        const [person, credits, userLists] = await Promise.all([
            tmdb(`/person/${personId}`, { language: apiLang() }),
            tmdb(`/person/${personId}/movie_credits`, { language: apiLang() }),
            getUserLists(),
        ]);
        lists = userLists;

        // 日本語の経歴がなければ英語の経歴を取ってくる
        let bioInEnglish = false;
        if (!person.biography && apiLang() !== "en-US") {
            const english = await tmdb(`/person/${personId}`, { language: "en-US" }).catch(() => null);
            if (english?.biography) {
                person.biography = english.biography;
                bioInEnglish = true;
            }
        }

        document.title = `${person.name} | INDEX CINEMA`;
        showProfile(person, bioInEnglish);
        works = groupCredits(credits);
        initWorks();
    } catch (e) {
        console.error("Person load error:", e);
        showMessage(profile, t.error);
    }
}

/** 生年月日から、今の年齢（亡くなっている場合は亡くなったときの年齢） */
function ageOf(birthday, deathday) {
    if (!birthday) return null;
    const birth = new Date(birthday);
    const end = deathday ? new Date(deathday) : new Date();
    let age = end.getFullYear() - birth.getFullYear();
    const beforeBirthday = end.getMonth() < birth.getMonth()
        || (end.getMonth() === birth.getMonth() && end.getDate() < birth.getDate());
    if (beforeBirthday) age--;
    return age;
}

function showProfile(person, bioInEnglish) {
    const age = ageOf(person.birthday, person.deathday);
    const facts = [
        person.birthday && `<div><dt>${t.born}</dt><dd>${escapeHtml(formatSlashDate(person.birthday))}${!person.deathday && age !== null ? escapeHtml(t.age(age)) : ""}</dd></div>`,
        person.deathday && `<div><dt>${t.died}</dt><dd>${escapeHtml(formatSlashDate(person.deathday))}${age !== null ? escapeHtml(t.age(age)) : ""}</dd></div>`,
        person.place_of_birth && `<div><dt>${t.place}</dt><dd>${escapeHtml(person.place_of_birth)}</dd></div>`,
    ].filter(Boolean).join("");

    const bio = person.biography || "";
    const long = bio.length > BIO_SHORT_CHARS;

    profile.innerHTML = `
        <div class="person-photo">
            <img src="${imageUrl(person.profile_path, "h632", "images/no-person.svg")}" alt="${escapeHtml(person.name)}">
        </div>
        <div class="person-info">
            ${person.known_for_department ? `<p class="person-dept">${escapeHtml(departmentName(person.known_for_department))}</p>` : ""}
            <h1 class="person-name">${escapeHtml(person.name)}</h1>
            ${facts ? `<dl class="person-facts">${facts}</dl>` : ""}
            <h2 class="person-bio-title">${t.bio}</h2>
            <p class="person-bio${long ? " is-collapsed" : ""}" id="personBio">${escapeHtml(bio || t.noBio)}</p>
            ${long ? `<button type="button" class="person-bio-toggle" id="bioToggle" aria-expanded="false" aria-controls="personBio">${t.more}</button>` : ""}
            ${bioInEnglish && t.bioEnglish ? `<p class="person-bio-note">${t.bioEnglish}</p>` : ""}
        </div>`;

    document.getElementById("bioToggle")?.addEventListener("click", e => {
        const bioEl = document.getElementById("personBio");
        const open = bioEl.classList.toggle("is-collapsed") === false;
        e.currentTarget.textContent = open ? t.less : t.more;
        e.currentTarget.setAttribute("aria-expanded", String(open));
    });
}

/**
 * 出演作とスタッフとしての作品に分ける。
 * 同じ映画で役職が複数ある人（監督と脚本など）は1枚にまとめ、役職を並べて書く
 */
function groupCredits(credits) {
    const merge = (items, label) => {
        const byId = new Map();
        for (const item of items || []) {
            if (item.adult) continue;
            const entry = byId.get(item.id) || { ...item, roles: [] };
            const role = label(item);
            if (role && !entry.roles.includes(role)) entry.roles.push(role);
            byId.set(item.id, entry);
        }
        return withPoster([...byId.values()]);
    };
    return {
        cast: merge(credits.cast, item => item.character),
        crew: merge(credits.crew, item => jobName(item.job)),
    };
}

function sorted(items) {
    if (currentSort === "new") {
        // 公開日のない作品（未定）は一番上に（これから公開される作品なので）
        return [...items].sort((a, b) => (b.release_date || "9999").localeCompare(a.release_date || "9999"));
    }
    return [...items].sort((a, b) => b.popularity - a.popularity);
}

function metaFor(movie) {
    const year = movie.release_date ? movie.release_date.slice(0, 4) : t.tbd;
    const roles = movie.roles.join(" / ");
    const role = roles ? (currentWork === "cast" ? t.as(roles) : roles) : "";
    return metaLine(year) + (role ? `<p class="movie-role">${escapeHtml(role)}</p>` : "");
}

function showWorks() {
    const items = works[currentWork];
    if (!items.length) {
        showMessage(grid, t.noWorks);
        return;
    }
    showCards(grid, sorted(items).map(movie => createMovieCard(movie, { lists, meta: metaFor(movie) })));
}

function initWorks() {
    const workTabs = document.getElementById("workTabs");
    const sortTabs = document.getElementById("sortTabs");
    document.getElementById("count-cast").textContent = works.cast.length;
    document.getElementById("count-crew").textContent = works.crew.length;

    // 作品が1本もない方のタブは出さない。監督など、出演より裏方が多い人は「スタッフとして」から見せる
    workTabs.querySelector('[data-work="cast"]').hidden = works.cast.length === 0;
    workTabs.querySelector('[data-work="crew"]').hidden = works.crew.length === 0;
    currentWork = works.crew.length > works.cast.length ? "crew" : "cast";

    const select = (box, attr, value, ariaAttr) => box.querySelectorAll(`[data-${attr}]`).forEach(button => {
        const on = button.dataset[attr] === value;
        button.classList.toggle("active", on);
        button.setAttribute(ariaAttr, String(on));
    });
    select(workTabs, "work", currentWork, "aria-selected");

    workTabs.addEventListener("click", e => {
        const button = e.target.closest("[data-work]");
        if (!button || button.dataset.work === currentWork) return;
        currentWork = button.dataset.work;
        select(workTabs, "work", currentWork, "aria-selected");
        showWorks();
    });
    sortTabs.addEventListener("click", e => {
        const button = e.target.closest("[data-sort]");
        if (!button || button.dataset.sort === currentSort) return;
        currentSort = button.dataset.sort;
        select(sortTabs, "sort", currentSort, "aria-pressed");
        showWorks();
    });

    worksSection.hidden = works.cast.length + works.crew.length === 0;
    showWorks();
}
