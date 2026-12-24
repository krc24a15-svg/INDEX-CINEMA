// =============================================================
// 配信サービス（条件で探す：genres.php / genre-movies.php）
// =============================================================
// 定額の見放題サービス。番号は TMDB の配信サービスの番号（データ元は JustWatch）。
// 名前はサービスの正式な名前なので、どの言語でもそのまま出す。
//   id      … URL に入れる番号
//   ids     … 実際に探す番号。同じサービスが「広告つきプラン」などで別の番号になっていることがあるので、まとめて探す
//   regions … そのサービスがある国・地域（TMDB の地域コード）。書かなければ「どの地域でも出す」（世界的なサービス）
// ※ FOD（2683）は、FOD で配信していない作品が大量に出てくる（データが正しくない）ので入れていない。

export const PROVIDERS = [
    { id: 8, ids: [8, 1796], name: "Netflix" },                   // 1796：広告つきプラン
    { id: 9, ids: [9, 2100], name: "Prime Video" },               // 2100：広告つき
    { id: 84, ids: [84, 2284], name: "U-NEXT", regions: ["JP"] }, // 2284：HBO Max on U-NEXT（日本のみ）
    { id: 337, ids: [337], name: "Disney+" },
    { id: 15, ids: [15], name: "Hulu", regions: ["JP", "US"] },   // Hulu は日本・アメリカ
    { id: 350, ids: [350], name: "Apple TV" },
];

export const PROVIDER_NAMES = new Map(PROVIDERS.map(p => [p.id, p.name]));

// 表示言語ごとの、見放題を調べる地域（TMDB の watch_region）。
// 配信サービスは国ごとに違うので、言語（＝だいたいの国）に合わせて切り替える。
const REGION_BY_LANG = { ja: "JP", en: "US", ko: "KR", "zh-CN": "HK", "zh-TW": "TW" };

/** 表示言語コード（ja, en …）→ 見放題を調べる地域コード（JP, US …） */
export function watchRegion(lang) {
    return REGION_BY_LANG[lang] || "JP";
}

/** その地域にあるサービスだけを返す（regions を書いていないものは、どの地域でも出す） */
export function providersForRegion(region) {
    return PROVIDERS.filter(p => !p.regions || p.regions.includes(region));
}

/** 選んだサービス（id）→ 実際に探す番号すべて */
export function providerSearchIds(ids) {
    return PROVIDERS.filter(p => ids.includes(p.id)).flatMap(p => p.ids);
}
