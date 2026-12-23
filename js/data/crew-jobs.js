// =============================================================
// スタッフの役職と、人物の主な仕事の分野
// =============================================================
// TMDB は役職を英語でしか持っていないので、表示する名前は言語ごとの辞書（lang/〇〇.json）の
// js.job.〇〇（例: js.job.Producer）と js.department.〇〇（例: js.department.Acting）に置いてある。
// 辞書にない役職は、英語のまま表示する。

import { section } from "../core/lang.js";

const JOB_NAMES = section("job");
const DEPARTMENT_NAMES = section("department");

/**
 * 詳細ページの「スタッフ」で、役職ごとにまとめて表示するときの並び順（上ほど大事な役職）。
 * ここにない役職は、人数の多い順にこの後ろへ並べる。
 */
export const CREW_JOBS = [
    "Producer",
    "Executive Producer",
    "Novel",
    "Story",
    "Characters",
    "Director of Photography",
    "Editor",
    "Production Design",
    "Art Direction",
    "Costume Design",
    "Casting",
    "Visual Effects Supervisor",
    "Animation Director",
    "Character Designer",
    "Sound Designer",
    "Sound Director",
    "Supervising Sound Editor",
    "Makeup Artist",
    "Set Decoration",
    "Stunt Coordinator",
    "Co-Producer",
    "Associate Producer",
    "Line Producer",
    "Assistant Director",
    "First Assistant Director",
    "Script Supervisor",
    "Visual Effects Producer",
    "Special Effects Supervisor",
    "Music Supervisor",
    "Songs",
    "Theme Song Performance",
    "Storyboard Artist",
    "Key Animation",
    "Art Designer",
    "Color Designer",
    "CG Supervisor",
];

/**
 * 検索で出す人物の分野：俳優（声優を含む）と監督だけ
 * 脚本・視覚効果などの人まで出すと、同じ名字の知らない人が並んで探しにくくなるため。
 * ヘッダーの検索候補（js/layout/header.js）と検索結果（js/pages/search.js）で使う。
 * ※ 作品の詳細ページのスタッフ欄や、人物のページの「スタッフとして」はこれまでどおり
 */
const SEARCHABLE_DEPARTMENTS = ["Acting", "Directing"];

export function isSearchablePerson(person) {
    return SEARCHABLE_DEPARTMENTS.includes(person?.known_for_department);
}

/** 人物の「主な仕事の分野」（TMDB の known_for_department。検索結果の人物カード・人物のページ） */
export function departmentName(department) {
    return DEPARTMENT_NAMES[department] ?? department;
}

/** 役職の名前（詳細ページのスタッフ欄・人物のページ） */
export function jobName(job) {
    return JOB_NAMES[job] ?? job;
}
