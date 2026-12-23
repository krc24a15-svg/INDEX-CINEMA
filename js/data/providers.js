// =============================================================
// 配信サービス（条件で探す：genres.php / genre-movies.php）
// =============================================================
// 日本でよく使われる定額の見放題サービス。番号は TMDB の配信サービスの番号
// （/watch/providers/movie?watch_region=JP で調べた。データ元は JustWatch）。
// 名前はサービスの正式な名前なので、どの言語でもそのまま出す。
//   id  … URL に入れる番号
//   ids … 実際に探す番号。同じサービスが「広告つきプラン」などで別の番号になっていることがあるので、まとめて探す
// ※ FOD（2683）は、FOD で配信していない作品が大量に出てくる（データが正しくない）ので入れていない。

export const PROVIDERS = [
    { id: 8, ids: [8, 1796], name: "Netflix" },        // 1796：広告つきプラン
    { id: 9, ids: [9, 2100], name: "Prime Video" },    // 2100：広告つき
    { id: 84, ids: [84, 2284], name: "U-NEXT" },       // 2284：HBO Max on U-NEXT
    { id: 337, ids: [337], name: "Disney+" },
    { id: 15, ids: [15], name: "Hulu" },
    { id: 350, ids: [350], name: "Apple TV" },
];

export const PROVIDER_NAMES = new Map(PROVIDERS.map(p => [p.id, p.name]));

/** 選んだサービス（id）→ 実際に探す番号すべて */
export function providerSearchIds(ids) {
    return PROVIDERS.filter(p => ids.includes(p.id)).flatMap(p => p.ids);
}
