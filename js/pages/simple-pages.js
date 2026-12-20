// =============================================================
// 小さなページの動き（ログイン・プロフィール・ログアウト・お問い合わせ・規約など）
// =============================================================
// それぞれ数行なので1ファイルにまとめ、ページにある要素を見て必要なものだけ動かす。

import { postJson } from "../core/api.js";
import { pickLang } from "../core/lang.js";
import { initPosterWall, initSlideshow } from "../components/poster-background.js";

initSlideshow();    // #poster-slideshow があるページ（プロフィール・プロフィール編集・ログアウト確認）
initPosterWall();   // #vertical-bg-grid があるページ（ログイン・規約・お問い合わせ）
initPasswordToggles();
initAvatarPreview();
initLogoutButton();
initContactForm();

/** ログイン画面：👁 でパスワードを表示 / 非表示 */
function initPasswordToggles() {
    document.querySelectorAll(".password-toggle").forEach(btn => {
        btn.addEventListener("click", () => {
            const input = btn.closest(".password-wrapper").querySelector("input");
            const show = input.type === "password";
            input.type = show ? "text" : "password";
            btn.textContent = show ? "🔒" : "👁";
            btn.setAttribute("aria-pressed", String(show));
        });
    });
}

/** プロフィール編集：選んだ画像をその場で表示 */
function initAvatarPreview() {
    const input = document.querySelector('input[type="file"][name="avatar"]');
    if (!input) return;
    input.addEventListener("change", () => {
        const file = input.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = e => { document.getElementById("avatarPreview").src = e.target.result; };
        reader.readAsDataURL(file);
        document.getElementById("fileNameDisplay").textContent = file.name;
    });
}

/** ログアウト確認：「はい」で api/logout.php に POST */
function initLogoutButton() {
    const btn = document.getElementById("logoutBtn");
    if (!btn) return;
    const t = pickLang({
        ja: { busy: "処理中...", failed: "ログアウトに失敗しました" },
        en: { busy: "Logging out...", failed: "Failed to log out" },
    });
    const label = btn.textContent; // 失敗したら元の文字に戻す
    btn.addEventListener("click", async () => {
        btn.disabled = true;
        btn.textContent = t.busy;
        try {
            const data = await postJson("api/logout.php");
            if (data.success) {
                location.href = "index.php";
                return;
            }
            alert(t.failed);
            btn.disabled = false;
            btn.textContent = label;
        } catch (e) {
            console.error(e);
            location.href = "index.php";
        }
    });
}

/** お問い合わせ：デモなので送信はせず、受付メッセージだけ出す */
function initContactForm() {
    const form = document.getElementById("contactForm");
    if (!form) return;
    form.addEventListener("submit", e => {
        e.preventDefault();
        alert(pickLang({
            ja: "お問い合わせを受け付けました。\n（※実際には送信されません）",
            en: "Thank you for your message.\n(This is a demo, so nothing is actually sent.)",
        }));
        location.href = "index.php";
    });
}
