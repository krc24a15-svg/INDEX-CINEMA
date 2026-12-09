// =============================================================
// ページ送り（← 1 2 [3] 4 5 →）
// =============================================================
// 2通りの使い方がある。
//   onSelect: クリックしたらページを読み直さずに中身だけ切り替える
//   hrefFor : 普通のリンクにする（URLにページ番号が残る）

/** TMDB は 500 ページ目までしか返さない */
const TMDB_MAX_PAGES = 500;

/**
 * @param {HTMLElement} container
 * @param {object} options
 *   current  : 今のページ
 *   total    : 全ページ数
 *   onSelect : (page) => void
 *   hrefFor  : (page) => URL
 *   edges    : true なら「1 …」「…」を両端に出す
 */
export function renderPagination(container, { current, total, onSelect, hrefFor, edges = false }) {
    if (!container) return;
    container.innerHTML = "";

    const last = Math.min(total || 0, TMDB_MAX_PAGES);
    if (last <= 1) return;

    const start = Math.max(1, current - 2);
    const end = Math.min(last, current + 2);

    const link = (label, page, active = false) => {
        const a = document.createElement("a");
        a.textContent = label;
        if (active) a.classList.add("active");
        if (hrefFor) {
            a.href = hrefFor(page);
        } else {
            a.href = "#";
            a.addEventListener("click", e => {
                e.preventDefault();
                onSelect(page);
            });
        }
        container.appendChild(a);
    };
    const dots = () => {
        const span = document.createElement("span");
        span.textContent = "...";
        container.appendChild(span);
    };

    if (current > 1) link("←", current - 1);
    if (edges && start > 1) {
        link("1", 1);
        if (start > 2) dots();
    }
    for (let i = start; i <= end; i++) link(String(i), i, i === current);
    if (edges && end < last - 1) dots();
    if (current < last) link("→", current + 1);
}
