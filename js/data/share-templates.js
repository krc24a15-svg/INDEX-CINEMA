// =============================================================
// シェアするときの文章のひな形（テンプレート）
// =============================================================
// シェア画面（js/components/share-dialog.js）の入力欄に最初から入る文章。
// 使う人はそのまま送っても、書き換えてから送ってもよい。
//
//   {title} … 映画の題名に置き換わる
//   リンク（URL）は文章とは別に、各SNSの決まった場所に付ける
//
// 今後、管理者画面から編集できるようにするときは、この中身をデータベースに移し、
// 同じ形（種類 → 言語 → 文章）で返す API に差し替える。

export const SHARE_TEMPLATES = {
    // 映画の詳細ページから
    movie: {
        ja: "『{title}』を INDEX CINEMA でチェック！ #INDEXCINEMA #映画",
        en: "Check out \"{title}\" on INDEX CINEMA! #INDEXCINEMA #movies",
    },
    // メニューの「このサイトをシェア」から
    site: {
        ja: "映画を探すなら INDEX CINEMA。上映中・ランキング・公開予定をまとめてチェック！ #INDEXCINEMA",
        en: "Find your next movie on INDEX CINEMA: now showing, rankings and upcoming releases. #INDEXCINEMA",
    },
};
