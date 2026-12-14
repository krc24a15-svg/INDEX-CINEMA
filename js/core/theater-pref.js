// =============================================================
// 最後に映画館を探した都道府県（映画館のページ・詳細ページで共通）
// =============================================================
// 映画館のページで都道府県を選んだら覚えておき、
// 詳細ページの「近くの映画館を探す」で、その都道府県の映画館の一覧をすぐ開けるようにする。
// ブラウザの localStorage に、都道府県の名前（「東京都」など）だけを保存する。

const KEY = "theaterPrefecture";

/** 47都道府県の名前（決まった名前以外は保存しない・使わない） */
const PREFECTURE_PATTERN = /^(北海道|東京都|京都府|大阪府|.{2,3}県)$/;

export function savedPrefecture() {
    const pref = localStorage.getItem(KEY);
    return pref && PREFECTURE_PATTERN.test(pref) ? pref : null;
}

export function savePrefecture(pref) {
    if (PREFECTURE_PATTERN.test(pref)) localStorage.setItem(KEY, pref);
}

/** 映画館のページの URL（都道府県を渡すと、その都道府県の映画館の一覧を開いた状態で始まる） */
export function theatersUrl(pref = null) {
    return pref ? `theaters.php?${new URLSearchParams({ pref })}` : "theaters.php";
}
