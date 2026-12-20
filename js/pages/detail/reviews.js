// =============================================================
// 詳細ページ：みんなの感想（一覧・投稿・編集・削除・👍👎）
// 画面では「感想」と呼ぶ（気軽に書けるように）。中の名前（review）は DB の reviews テーブルに合わせている。
// ここに投稿されたものはこのサイトの DB にだけ保存され、TMDB には反映されない。
// =============================================================
// 画面に出すもの
//   #reviewsListPopup  : レビュー一覧のポップアップ
//   #reviewModal       : 投稿・編集のフォーム
//   #deleteConfirmModal: 削除の確認
// ボタンには onclick を書かず、data-action を付けて1か所でクリックを受け取る。
// お知らせ（「投稿しました」「ログインが必要です」など）は alert ではなく、画面の中に出す。

import { escapeHtml, goToLogin } from "../../core/utils.js";
import { getLang } from "../../core/lang.js";
import { getJson, postJson } from "../../core/api.js";

let movieId = null;
let t = null;
/** 今表示しているレビュー（編集フォームに元の内容を入れるのに使う） */
let reviews = [];
let reviewIdToDelete = null;

/**
 * @param {number} id 映画ID
 * @param {object} texts detailTexts()
 */
export function initReviews(id, texts) {
    movieId = id;
    t = texts;
    createListPopup();
    createReviewModal();
    createDeleteModal();
    loadReviews();

    document.getElementById("reviewBtn")?.addEventListener("click", () => {
        document.getElementById("reviewsListPopup").classList.add("active");
    });
    // 自分のレビューの「︙」メニューは、外側をクリックしたら閉じる
    document.addEventListener("click", closeAllMenus);
    // Esc で、いちばん手前の画面を閉じる
    document.addEventListener("keydown", e => {
        if (e.key !== "Escape") return;
        if (document.getElementById("deleteConfirmModal").classList.contains("active")) closeDeleteModal();
        else if (document.getElementById("reviewModal").classList.contains("active")) closeReviewModal();
        else document.getElementById("reviewsListPopup").classList.remove("active");
    });
}

/** 感想の一覧の上にお知らせを出す。login: true なら「ログインする」ボタンも付ける */
function showListStatus(text, { login = false } = {}) {
    const status = document.getElementById("reviewsListStatus");
    status.textContent = text;
    if (login) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "review-login-btn";
        button.textContent = t.loginLink;
        button.addEventListener("click", goToLogin);
        status.append(" ", button);
    }
}

/** 投稿・編集の画面の中にお知らせを出す（入力のまちがい・失敗） */
function showFormMessage(text) {
    document.getElementById("reviewFormMessage").textContent = text;
}

// ----------------------------------------------------------------
// 一覧
// ----------------------------------------------------------------

function createListPopup() {
    document.body.insertAdjacentHTML("beforeend", `
        <div id="reviewsListPopup" class="review-popup-overlay">
            <div class="review-popup-content">
                <div class="review-popup-header">
                    <h2>${t.reviewsTitle} <span id="reviewCount" class="count-badge">0</span></h2>
                    <button type="button" class="review-popup-close" id="closeReviewsList" aria-label="${t.close}">×</button>
                </div>
                <div class="review-popup-actions">
                    <button type="button" id="writeReviewBtn" class="btn-write-review">${t.writeReview}</button>
                </div>
                <p id="reviewsListStatus" class="review-status" role="status"></p>
                <div id="reviewsList" class="reviews-list-scroll">
                    <p class="no-reviews">${t.loading}</p>
                </div>
            </div>
        </div>`);

    const popup = document.getElementById("reviewsListPopup");
    const close = () => popup.classList.remove("active");
    document.getElementById("closeReviewsList").addEventListener("click", close);
    popup.addEventListener("click", e => { if (e.target === popup) close(); });
    document.getElementById("writeReviewBtn").addEventListener("click", openNewReview);

    // 一覧の中のボタン（中身を描き直しても効くように、外側の箱で受け取る）
    document.getElementById("reviewsList").addEventListener("click", e => {
        const el = e.target.closest("[data-action]");
        if (!el) return;
        const reviewId = Number(el.closest("[data-review-id]").dataset.reviewId);
        switch (el.dataset.action) {
            case "menu": toggleMenu(e, reviewId); break;
            case "edit": openEditReview(reviewId); break;
            case "delete": confirmDelete(reviewId); break;
            case "vote": vote(el, reviewId, el.dataset.vote); break;
        }
    });
}

function reviewHtml(review, currentUserId) {
    const stars = "★".repeat(review.rating) + '<span class="star-empty">' + "★".repeat(10 - review.rating) + "</span>";
    const date = new Date(review.created_at).toLocaleDateString(getLang() === "en" ? "en-US" : "ja-JP");
    const userName = review.nickname || review.username || t.unknownUser;
    // アイコンはサーバー（api/get_reviews.php）が決めて返す。未設定の人はユーザー番号で決まるロボット
    const avatar = review.avatar_url;
    const active = type => review.my_vote === type ? "active" : "";

    const ownerMenu = currentUserId && review.user_id == currentUserId ? `
        <div class="review-menu-container">
            <button class="btn-review-menu" data-action="menu">︙</button>
            <div id="menu-${review.review_id}" class="review-menu-dropdown">
                <div class="menu-item" data-action="edit">${t.edit}</div>
                <div class="menu-item delete" data-action="delete">${t.delete}</div>
            </div>
        </div>` : "";

    return `
        <div class="review-item" data-review-id="${review.review_id}">
            ${ownerMenu}
            <div class="review-content-col">
                <div class="review-header">
                    <img src="${escapeHtml(avatar)}" data-fallback="${escapeHtml(review.default_avatar)}" alt="User" class="review-avatar-small">
                    <span class="review-author">${escapeHtml(userName)}</span>
                    <span class="review-date">${date}</span>
                </div>
                <div class="review-rating-row">
                    <span class="review-stars">${stars}</span>
                    <span class="review-score">${review.rating}/10</span>
                </div>
                <div class="review-body">${escapeHtml(review.content)}</div>
                <div class="review-footer">
                    <button class="btn-review-vote vote-good ${active("good")}" data-action="vote" data-vote="good">
                        <span class="icon">👍</span><span class="count">${review.good_count || 0}</span>
                    </button>
                    <button class="btn-review-vote vote-bad ${active("bad")}" data-action="vote" data-vote="bad">
                        <span class="icon">👎</span><span class="count">${review.bad_count || 0}</span>
                    </button>
                </div>
            </div>
        </div>`;
}

async function loadReviews() {
    try {
        const data = await getJson(`api/get_reviews.php?movie_id=${movieId}`);
        if (!data.success) return;

        reviews = data.reviews;
        document.getElementById("reviewCount").textContent = reviews.length;
        const button = document.getElementById("reviewBtn");
        if (button) button.textContent = t.reviewsLink(reviews.length);
        const container = document.getElementById("reviewsList");
        container.innerHTML = reviews.length === 0
            ? `<p class="no-reviews">${t.noReviews}</p>`
            : reviews.map(review => reviewHtml(review, data.current_user_id)).join("");
    } catch (e) {
        console.warn("Reviews load error", e);
    }
}

function toggleMenu(e, reviewId) {
    e.stopPropagation();
    const menu = document.getElementById(`menu-${reviewId}`);
    document.querySelectorAll(".review-menu-dropdown.active").forEach(m => {
        if (m !== menu) m.classList.remove("active");
    });
    menu?.classList.toggle("active");
}

function closeAllMenus() {
    document.querySelectorAll(".review-menu-dropdown.active").forEach(m => m.classList.remove("active"));
}

/** 👍👎（同じ方をもう一度押すと取り消し） */
async function vote(btn, reviewId, type) {
    const footer = btn.closest(".review-footer");
    const goodBtn = footer.querySelector(".vote-good");
    const badBtn = footer.querySelector(".vote-bad");
    try {
        const data = await postJson("api/toggle_vote.php", { review_id: reviewId, vote_type: type });
        if (!data.success) {
            if (data.code === "login_required") showListStatus(t.reviewLoginNeeded, { login: true });
            else showListStatus(`${t.error}: ${data.message}`);
            return;
        }
        goodBtn.querySelector(".count").textContent = data.good_count;
        badBtn.querySelector(".count").textContent = data.bad_count;
        goodBtn.classList.toggle("active", data.my_vote === "good");
        badBtn.classList.toggle("active", data.my_vote === "bad");
    } catch (e) {
        console.error("Vote error", e);
        showListStatus(t.commError);
    }
}

// ----------------------------------------------------------------
// 投稿・編集フォーム
// ----------------------------------------------------------------

function createReviewModal() {
    const stars = Array.from({ length: 10 }, (_, i) => `<span data-val="${i + 1}">★</span>`).join("");
    document.body.insertAdjacentHTML("beforeend", `
        <div id="reviewModal">
            <div class="modal-content">
                <div class="modal-header"><h2>${t.reviewTitle}</h2></div>
                <div class="modal-body">
                    <div class="form-group">
                        <label>${t.ratingLabel}</label>
                        <div class="rating-input star-rating" id="starRating">${stars}</div>
                        <input type="hidden" id="reviewRating" value="0">
                        <input type="hidden" id="editReviewId" value="">
                    </div>
                    <div class="form-group">
                        <label>${t.commentLabel}</label>
                        <textarea id="reviewContent" class="cyber-textarea" placeholder="${t.commentPlace}"></textarea>
                    </div>
                </div>
                <p id="reviewFormMessage" class="review-form-message" role="alert"></p>
                <div class="modal-footer">
                    <button class="btn-cancel" id="closeReviewModal">${t.cancel}</button>
                    <button class="btn-submit" id="submitReviewBtn">${t.update}</button>
                </div>
            </div>
        </div>`);

    // ★の選択（マウスを乗せると仮表示、離すと選んだ数に戻る）
    const rating = document.getElementById("starRating");
    const ratingInput = document.getElementById("reviewRating");
    rating.addEventListener("click", e => {
        if (e.target.dataset.val) {
            ratingInput.value = e.target.dataset.val;
            paintStars(Number(ratingInput.value));
        }
    });
    rating.addEventListener("mouseover", e => {
        if (e.target.dataset.val) paintStars(Number(e.target.dataset.val));
    });
    rating.addEventListener("mouseleave", () => paintStars(Number(ratingInput.value) || 0));

    const modal = document.getElementById("reviewModal");
    document.getElementById("closeReviewModal").addEventListener("click", closeReviewModal);
    modal.addEventListener("click", e => { if (e.target === modal) closeReviewModal(); });
    document.getElementById("submitReviewBtn").addEventListener("click", submitReview);
}

function paintStars(value) {
    document.querySelectorAll("#starRating span").forEach(star => {
        star.classList.toggle("active", Number(star.dataset.val) <= value);
    });
}

function openReviewModal({ title, reviewId = "", rating = 0, content = "" }) {
    document.getElementById("editReviewId").value = reviewId;
    document.getElementById("reviewRating").value = rating;
    document.getElementById("reviewContent").value = content;
    paintStars(rating);
    showFormMessage("");
    const modal = document.getElementById("reviewModal");
    modal.querySelector(".modal-header h2").textContent = title;
    modal.classList.add("active");
}

function closeReviewModal() {
    document.getElementById("reviewModal").classList.remove("active");
}

async function openNewReview() {
    try {
        // ログインしているかの確認も兼ねる
        const data = await getJson(`api/get_user_review.php?movie_id=${movieId}`);
        if (!data.logged_in) {
            showListStatus(t.reviewLoginNeeded, { login: true });
            return;
        }
        showListStatus("");
        openReviewModal({ title: t.reviewTitle });
    } catch (e) {
        console.error(e);
        showListStatus(t.commError);
    }
}

function openEditReview(reviewId) {
    const review = reviews.find(r => r.review_id == reviewId);
    if (!review) return;
    openReviewModal({ title: t.editReviewTitle, reviewId: review.review_id, rating: review.rating, content: review.content });
}

async function submitReview() {
    const rating = Number(document.getElementById("reviewRating").value);
    const content = document.getElementById("reviewContent").value;
    const editId = document.getElementById("editReviewId").value;

    if (rating === 0) return showFormMessage(t.ratingReq);
    if (!content.trim()) return showFormMessage(t.commentReq);

    const [url, body] = editId
        ? ["api/update_review.php", { review_id: editId, rating, content }]
        : ["api/submit_review.php", { movie_id: movieId, rating, content }];

    try {
        const data = await postJson(url, body);
        if (!data.success) return showFormMessage(`${t.error}: ${data.message}`);
        closeReviewModal();
        showListStatus(editId ? t.updateSuccess : t.postSuccess);
        loadReviews();
    } catch (e) {
        console.error(e);
        showFormMessage(t.commError);
    }
}

// ----------------------------------------------------------------
// 削除の確認
// ----------------------------------------------------------------

function createDeleteModal() {
    document.body.insertAdjacentHTML("beforeend", `
        <div id="deleteConfirmModal">
            <div class="delete-modal-content">
                <h3>${t.deleteConfirmTitle}</h3>
                <p>${t.deleteConfirmBody}</p>
                <div class="delete-modal-actions">
                    <button class="btn-cancel-delete" id="cancelDeleteBtn">${t.cancel}</button>
                    <button class="btn-confirm-delete" id="confirmDeleteBtn">${t.deleteBtn}</button>
                </div>
            </div>
        </div>`);

    const modal = document.getElementById("deleteConfirmModal");
    document.getElementById("cancelDeleteBtn").addEventListener("click", closeDeleteModal);
    modal.addEventListener("click", e => { if (e.target === modal) closeDeleteModal(); });
    document.getElementById("confirmDeleteBtn").addEventListener("click", deleteReview);
}

function confirmDelete(reviewId) {
    reviewIdToDelete = reviewId;
    document.getElementById("deleteConfirmModal").classList.add("active");
}

function closeDeleteModal() {
    document.getElementById("deleteConfirmModal").classList.remove("active");
    reviewIdToDelete = null;
}

async function deleteReview() {
    const id = reviewIdToDelete;
    closeDeleteModal();
    if (!id) return;
    try {
        const data = await postJson("api/delete_review.php", { review_id: id });
        if (data.success) {
            showListStatus(t.deleted);
            loadReviews();
        } else {
            showListStatus(`${t.deleteFailed} ${data.message || ""}`);
        }
    } catch (e) {
        console.error(e);
        showListStatus(t.commError);
    }
}
