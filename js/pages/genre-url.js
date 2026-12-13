// =============================================================
// ジャンルのページの URL（genres.php と genre-movies.php で共通）
// =============================================================
//   genre-movies.php?genreId=28&genreId2=878&sort=popular&page=1
//
// ジャンル名は URL に入れない（番号から毎回 TMDB の名前を引く）。
// 名前を入れると、英語表示でも日本語の名前が出たり、URL を書き換えて好きな文字を見出しに出せたりするため。
// 以前の URL（genreName=... 付き）も、名前を無視してそのまま開ける。

const KEYS = ["genreId", "genreId2", "genreId3"];

/** URL から、ジャンルの番号を最大3つ取り出す（数字でないものは無視する） */
export function genreIdsFromUrl(params) {
    return KEYS
        .map(key => params.get(key))
        .filter(id => id && /^\d{1,9}$/.test(id))
        .map(Number);
}

/** ジャンルの番号の一覧 → URL の「?」以降 */
export function genreQuery(ids) {
    const params = new URLSearchParams();
    ids.slice(0, KEYS.length).forEach((id, i) => params.set(KEYS[i], id));
    return params;
}

/** 選んだジャンルの映画の一覧のページ */
export function genreMoviesUrl(ids) {
    return `genre-movies.php?${genreQuery(ids)}`;
}
