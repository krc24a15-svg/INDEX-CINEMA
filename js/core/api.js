// =============================================================
// このサイトのAPI（api/*.php）の呼び出し
// =============================================================

/** partials/head.php が <meta name="csrf-token"> に出力したトークン */
function csrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.content || "";
}

/** データを読むだけのAPI */
export async function getJson(url) {
    const res = await fetch(url);
    return res.json();
}

/**
 * データを変更するAPI。CSRFトークンを必ず付ける（付けないとサーバー側で拒否される）。
 */
export async function postJson(url, data = {}) {
    const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken() },
        body: JSON.stringify(data),
    });
    return res.json();
}
