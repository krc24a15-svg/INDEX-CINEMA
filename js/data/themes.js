// =============================================================
// テーマ（題材）で探すための一覧（条件で探す：genres.php / genre-movies.php）
// =============================================================
// 「タイムループもの」「ゾンビ映画」のように、ジャンルより細かい題材で探すためのもの。
// TMDB のキーワード（作品に付いている題材のタグ）の番号を使う。
// キーワードの名前は英語しかないので、よく使われるものを選び、名前は辞書（js.theme.〇〇）に書く。
// 番号は TMDB の /search/keyword で調べた。評価が50件以上ある映画が少なすぎるもの（10本未満）は入れていない。

/** [グループ（辞書の js.themeGroup.〇〇）, [[テーマ（辞書の js.theme.〇〇）, キーワードの番号], …]] */
export const THEME_GROUPS = [
    ["story", [["timeLoop", 10854], ["timeTravel", 4379], ["bodySwap", 33721], ["parallelWorld", 33465]]],
    ["world", [["dystopia", 4565], ["postApocalyptic", 4458], ["alien", 9951], ["robot", 14544],
        ["kaiju", 161791], ["dinosaur", 12616], ["superhero", 9715], ["magic", 2343]]],
    ["thrill", [["zombie", 12377], ["vampire", 3133], ["ghost", 162846], ["hauntedHouse", 3358],
        ["serialKiller", 10714], ["survival", 10349]]],
    ["suspense", [["heist", 10051], ["revenge", 9748], ["conspiracy", 10410], ["spy", 470],
        ["detective", 703], ["murderMystery", 207046], ["courtroom", 33519], ["prisonEscape", 9777]]],
    ["drama", [["trueStory", 9672], ["comingOfAge", 10683], ["highSchool", 6270], ["firstLove", 157303],
        ["friendship", 6054], ["family", 10235], ["sports", 6075], ["cooking", 1918], ["musical", 4344],
        ["dog", 15162], ["cat", 977], ["christmas", 207317], ["roadMovie", 167043]]],
    ["japan", [["samurai", 1462], ["ninja", 10278], ["yakuza", 1794], ["tokusatsu", 317204],
        ["basedOnManga", 13141], ["basedOnNovel", 818]]],
];

/** キーワードの番号 → テーマの名前の目印（"timeLoop" など） */
export const THEME_KEYS = new Map(THEME_GROUPS.flatMap(([, themes]) => themes.map(([key, id]) => [id, key])));
