// =============================================================
// 写真が数秒ごとにふわっと切り替わるスライドショー（共通部品）
// =============================================================
// プロフィール画面の背景と、詳細ページの一番上の枠で使う。
//
// しくみ:
//   新しい写真を前の写真の「上に重ねて」透明 → 表示へ変える（css/style.css の .crossfade）。
//   出きったら下に隠れた前の写真を片付ける。これで途中で真っ黒にならない。

const SHOW_MS = 3000;  // 1枚を見せておく時間
const FADE_MS = 1500;  // 切り替わりにかける時間（css/style.css の transition と合わせる）

/**
 * @param {HTMLElement} box  写真を入れる枠（class="crossfade" を付けておく）
 * @param {string[]} urls    表示する写真のURL
 */
export function startCrossfade(box, urls) {
    if (!box || urls.length === 0) return;

    // 「動きを減らす」設定にしている人や、写真が1枚しかないときは切り替えない
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const loop = !reduceMotion && urls.length > 1;

    let index = 0;
    let current = null;
    let failures = 0;

    const showNext = () => {
        const img = new Image();
        img.alt = "";
        img.src = urls[index % urls.length];
        index++;

        // 読み込み終わってから出す（途中で真っ黒にならないように）
        img.onload = () => {
            failures = 0;
            box.appendChild(img);           // 前の写真の上に重ねる
            img.getBoundingClientRect();    // ブラウザに一度位置を計算させてから…
            img.classList.add("is-active"); // …透明→表示に変えると、ふわっと現れる

            const previous = current;
            current = img;
            if (previous) setTimeout(() => previous.remove(), FADE_MS + 100);
            if (loop) setTimeout(showNext, FADE_MS + SHOW_MS);
        };
        // 読み込めない写真は飛ばす（全部だめなら止める）
        img.onerror = () => {
            if (++failures < urls.length) showNext();
        };
    };
    showNext();
}
