// =============================================================
// 横に並んだ映画の列（.row-movies）に、左右の矢印ボタンを付ける
// =============================================================
// スマホは指で横にスワイプできるが、パソコンのマウスでは
// 「Shift を押しながらホイール」か「細いスクロールバーをつかむ」しかなく、
// 列の先に作品が続いていることに気づきにくかった。
//
//   ・ボタンを押すと、見えている幅の8割ぶん横に進む（少し前の作品が残るので、どこまで見たか分かる）
//   ・端まで行ったら、その向きのボタンは消す
//   ・マウスがある画面（hover できる画面）だけで出す。タッチ画面では出さない（css/home.css）

import { pickLang } from "../core/lang.js";

const STEP_RATIO = 0.8;

function updateButtons(row, prev, next) {
    const max = row.scrollWidth - row.clientWidth;
    // 小数のずれで「あと1px」残ることがあるので、少し余裕を持たせる
    prev.hidden = row.scrollLeft <= 2;
    next.hidden = row.scrollLeft >= max - 2;
}

function attach(row) {
    if (row.dataset.scroller) return;
    row.dataset.scroller = "";

    const wrapper = document.createElement("div");
    wrapper.className = "row-scroller";
    row.before(wrapper);
    wrapper.appendChild(row);

    const makeButton = (dir, label, icon) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `row-arrow row-arrow-${dir}`;
        button.setAttribute("aria-label", label);
        button.innerHTML = `<i class="fa-solid ${icon}" aria-hidden="true"></i>`;
        button.hidden = true;
        button.addEventListener("click", () => {
            const step = row.clientWidth * STEP_RATIO * (dir === "prev" ? -1 : 1);
            row.scrollBy({ left: step, behavior: "smooth" });
        });
        wrapper.appendChild(button);
        return button;
    };
    const t = pickLang({ ja: { prev: "前の作品へ", next: "次の作品へ" }, en: { prev: "Previous movies", next: "Next movies" } });
    const prev = makeButton("prev", t.prev, "fa-chevron-left");
    const next = makeButton("next", t.next, "fa-chevron-right");

    const update = () => updateButtons(row, prev, next);
    row.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    // 中身（カード）はあとから読み込まれる・タブで入れ替わるので、そのたびに数え直す
    new MutationObserver(() => {
        row.scrollLeft = 0;
        update();
    }).observe(row, { childList: true });
    update();
}

/** ページの中の、横に並んだ列すべてにボタンを付ける */
export function initRowScrollers(selector = ".row-movies") {
    document.querySelectorAll(selector).forEach(attach);
}
