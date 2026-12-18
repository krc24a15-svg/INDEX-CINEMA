// =============================================================
// スタッフの役職（TMDB の英語の役職名 → 日本語）
// =============================================================
// 詳細ページの「スタッフ」で、役職ごとにまとめて表示するときに使う。
// 並び順もこの順番（上ほど大事な役職）。ここにない役職は、人数の多い順にこの後ろへ並べる。
// 日本語の名前がない役職は、英語のまま表示する。

export const CREW_JOBS = [
    ["Producer", "プロデューサー"],
    ["Executive Producer", "製作総指揮"],
    ["Novel", "原作"],
    ["Story", "原案"],
    ["Characters", "キャラクター原案"],
    ["Director of Photography", "撮影"],
    ["Editor", "編集"],
    ["Production Design", "美術"],
    ["Art Direction", "アートディレクター"],
    ["Costume Design", "衣装"],
    ["Casting", "キャスティング"],
    ["Visual Effects Supervisor", "VFXスーパーバイザー"],
    ["Animation Director", "作画監督"],
    ["Character Designer", "キャラクターデザイン"],
    ["Sound Designer", "サウンドデザイン"],
    ["Sound Director", "音響監督"],
    ["Supervising Sound Editor", "音響編集"],
    ["Makeup Artist", "メイク"],
    ["Set Decoration", "セット装飾"],
    ["Stunt Coordinator", "スタントコーディネーター"],
    ["Co-Producer", "共同プロデューサー"],
    ["Associate Producer", "アソシエイトプロデューサー"],
    ["Line Producer", "ラインプロデューサー"],
    ["Assistant Director", "助監督"],
    ["First Assistant Director", "第一助監督"],
    ["Script Supervisor", "スクリプター"],
    ["Visual Effects Producer", "VFXプロデューサー"],
    ["Special Effects Supervisor", "特殊効果"],
    ["Music Supervisor", "音楽スーパーバイザー"],
    ["Songs", "主題歌・挿入歌"],
    ["Theme Song Performance", "主題歌"],
    ["Storyboard Artist", "絵コンテ"],
    ["Key Animation", "原画"],
    ["Art Designer", "美術設定"],
    ["Color Designer", "色彩設計"],
    ["CG Supervisor", "CGスーパーバイザー"],
];

/**
 * 人物の「主な仕事の分野」（TMDB の known_for_department）→ 表示する言葉
 * 検索結果の人物カード・人物のページで使う。英語表示のときは英語のまま。
 */
const DEPARTMENTS = {
    Acting: "俳優",
    Directing: "監督",
    Writing: "脚本",
    Production: "製作",
    Sound: "音楽・音響",
    Camera: "撮影",
    Editing: "編集",
    Art: "美術",
    "Costume & Make-Up": "衣装・メイク",
    "Visual Effects": "視覚効果",
    Crew: "スタッフ",
    Lighting: "照明",
};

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

export function departmentName(department, english = document.documentElement.lang === "en") {
    return english ? department : (DEPARTMENTS[department] || department);
}

/** 人物のページで使う、よく出る役職（それ以外は CREW_JOBS → 英語のまま） */
const EXTRA_JOBS = {
    Director: "監督",
    Screenplay: "脚本",
    Writer: "脚本",
    "Original Music Composer": "音楽",
    Music: "音楽",
};

export function jobName(job, english = document.documentElement.lang === "en") {
    if (english) return job;
    return EXTRA_JOBS[job] || CREW_JOBS.find(([en]) => en === job)?.[1] || job;
}
