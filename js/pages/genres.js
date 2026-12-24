// =============================================================
// 条件で探す（genres.php）
// =============================================================
// ジャンル（最大3つ）・テーマ（最大3つ）・配信サービス（いくつでも）を選んで「この条件で探す」
//   → genre-movies.php?genreId=28&theme=10854&provider=8 へ。
// 何も選ばなければ、すべての映画から探す（結果のページで、年代や評価などで絞り込める）。
// genres.php?genreId=28&theme=10854 のように開くと、その条件を選んだ状態で始まる（結果のページの「条件を変える」から戻ったとき）。

import { setText } from "../core/utils.js";
import { section, getLang } from "../core/lang.js";
import { fetchMovieGenres } from "../data/genres.js";
import { THEME_GROUPS, THEME_KEYS } from "../data/themes.js";
import { PROVIDER_NAMES, providersForRegion, watchRegion } from "../data/providers.js";
import { MAX_GENRES, MAX_THEMES, conditionsFromUrl, resultsUrl } from "./genre-url.js";

const t = section("genres");
const themeNames = section("theme");
const groupNames = section("themeGroup");

const params = new URLSearchParams(location.search);
const initial = conditionsFromUrl(params);

/** 選んでいるもの（選んだ順）。ジャンルの名前は TMDB から読み込んだあとに入る */
const genreNames = new Map();
const selected = {
    genreIds: [],
    themeIds: [...initial.themeIds],
    providerIds: [...initial.providerIds],
};

const status = document.getElementById("genreStatus");
const searchButton = document.getElementById("genreSearchBtn");

setText("genreNote", t.intro);
setText("text-genreHeading", t.genreHeading);
setText("text-genreLimit", t.upTo(MAX_GENRES));
setText("text-themeHeading", t.themeHeading);
setText("text-themeLimit", t.upTo(MAX_THEMES));
setText("text-providerHeading", t.providerHeading);
setText("text-providerLimit", t.anyNumber);
setText("providerNote", t.providerNote);
searchButton.textContent = t.search;
searchButton.addEventListener("click", () => {
    location.href = resultsUrl(selected, params);
});

renderThemes();
renderProviders();
update();
loadGenres();

/** 押すと選ぶ・外すボタン */
function toggleButton(className, label, data) {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = className;
    Object.assign(btn.dataset, data);
    btn.textContent = label;
    li.appendChild(btn);
    return li;
}

async function loadGenres() {
    const list = document.getElementById("genreList");
    list.addEventListener("click", e => {
        const btn = e.target.closest(".genre-but");
        if (btn) toggle("genreIds", Number(btn.dataset.id), MAX_GENRES);
    });
    try {
        const genres = await fetchMovieGenres();
        genres.forEach(g => genreNames.set(g.id, g.name));
        list.replaceChildren(...genres.map(g => toggleButton("genre-but", g.name, { id: g.id })));
        // URL で渡されたジャンルを、最初から選んだ状態にする
        selected.genreIds = initial.genreIds.filter(id => genreNames.has(id)).slice(0, MAX_GENRES);
        update();
    } catch (e) {
        console.error("Genre load error:", e);
        status.textContent = t.loadError;
    }
}

function renderThemes() {
    const container = document.getElementById("themeGroups");
    container.replaceChildren(...THEME_GROUPS.map(([group, themes]) => {
        const wrap = document.createElement("div");
        wrap.className = "theme-group";
        const title = document.createElement("h3");
        title.className = "theme-group-title";
        title.textContent = groupNames[group];
        const list = document.createElement("ul");
        list.className = "chip-list";
        list.append(...themes.map(([key, id]) => toggleButton("chip theme-chip", themeNames[key], { id })));
        wrap.append(title, list);
        return wrap;
    }));
    container.addEventListener("click", e => {
        const btn = e.target.closest(".theme-chip");
        if (btn) toggle("themeIds", Number(btn.dataset.id), MAX_THEMES);
    });
}

function renderProviders() {
    const list = document.getElementById("providerList");
    // 表示言語の地域で使えるサービスだけ出す（日本なら U-NEXT なども、海外ならその地域のものだけ）
    const providers = providersForRegion(watchRegion(getLang()));
    list.replaceChildren(...providers.map(p => toggleButton("chip provider-chip", p.name, { id: p.id })));
    list.addEventListener("click", e => {
        const btn = e.target.closest(".provider-chip");
        if (btn) toggle("providerIds", Number(btn.dataset.id), Infinity);
    });
}

/** 選ぶ・外す。max を超えるときは選ばずに、そのことを画面で伝える */
function toggle(kind, id, max) {
    const list = selected[kind];
    const index = list.indexOf(id);
    if (index !== -1) {
        list.splice(index, 1);
    } else if (list.length >= max) {
        status.textContent = t.limit(max);
        return;
    } else {
        list.push(id);
    }
    update();
}

/** ボタンの選択中の見た目と、お知らせを、選んでいる条件に合わせる */
function update() {
    const mark = (selector, ids) => document.querySelectorAll(selector).forEach(btn => {
        const isSelected = ids.includes(Number(btn.dataset.id));
        btn.classList.toggle("active", isSelected);
        btn.setAttribute("aria-pressed", String(isSelected)); // 読み上げソフトにも選択状態を伝える
    });
    mark(".genre-but", selected.genreIds);
    mark(".theme-chip", selected.themeIds);
    mark(".provider-chip", selected.providerIds);

    const words = [
        ...selected.genreIds.map(id => genreNames.get(id)).filter(Boolean).map(name => `#${name}`),
        ...selected.themeIds.map(id => `#${themeNames[THEME_KEYS.get(id)]}`),
    ];
    const providers = selected.providerIds.map(id => PROVIDER_NAMES.get(id));
    if (providers.length) words.push(t.onProviders(providers.join(" / ")));
    status.textContent = words.length ? t.selected(words.join(" ")) : t.choose;
}
