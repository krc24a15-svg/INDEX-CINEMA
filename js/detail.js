import { tamesi } from './foryou.js';
import { API_KEY, BASE_URL } from './config.js';
const params = new URLSearchParams(window.location.search);
const movieId = params.get("id");

const bookmarkFilled = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z"/></svg>';
const bookmarkOutline = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2zm0 15l-5-2.18L7 18V5h10v13z"/></svg>';

if (!movieId) {
  const container = document.getElementById("movie-detail");
  if (container) container.innerHTML = "<p>映画IDがありません。</p>";
}

function getTextResource() {
  const storedLang = localStorage.getItem('appLang') || 'ja';
  const isEn = storedLang === 'en';
  const texts = {
    ja: {
      // General
      loginReq: "ログインが必要です",
      commError: "通信エラー",
      error: "エラー",
      // Reviews
      noReviews: "まだレビューはありません。最初のレビューを投稿しましょう！",
      unknownUser: "名無しユーザー",
      edit: "編集",
      delete: "削除",
      writeReview: "✎ レビューを書く",
      reviewsTitle: "レビュー",
      loading: "読み込み中...",
      ratingLabel: "評価 (10点満点)",
      commentLabel: "コメント",
      commentPlace: "レビューを書いてください...",
      cancel: "キャンセル",
      submit: "投稿",
      update: "更新",
      reviewTitle: "レビュー投稿",
      editReviewTitle: "レビュー編集",
      deleteConfirmTitle: "レビュー削除",
      deleteConfirmBody: "このレビューを削除してもよろしいですか？<br>この操作は取り消せません。",
      deleteBtn: "削除",
      // Buttons
      loginToFav: "ログインしてお気に入り登録",
      favorited: "お気に入り済み",
      addToFav: "お気に入りに追加",
      loginToWatchLater: "ログインして後で見るに追加",
      added: "追加済み",
      watchLater: "後で見る",
      // Delete Modal
      deleteSuccess: "削除しました",
      // Submit/Vote
      ratingReq: "評価(★)を選択してください",
      commentReq: "コメントを入力してください",
      updateSuccess: "レビューを更新しました！",
      postSuccess: "レビューを投稿しました！",
      voteLoginConfirm: "投票するにはログインが必要です。ログインしますか？"
    },
    en: {
      // General
      loginReq: "Login Required",
      commError: "Connection Error",
      error: "Error",
      // Reviews
      noReviews: "No reviews yet. Be the first to post!",
      unknownUser: "Unknown User",
      edit: "Edit",
      delete: "Delete",
      writeReview: "✎ Write Review",
      reviewsTitle: "Reviews",
      loading: "Loading...",
      ratingLabel: "Rating (Max 10)",
      commentLabel: "Comment",
      commentPlace: "Write your review...",
      cancel: "Cancel",
      submit: "Submit",
      update: "Update",
      reviewTitle: "Write Review",
      editReviewTitle: "Edit Review",
      deleteConfirmTitle: "Delete Review",
      deleteConfirmBody: "Are you sure you want to delete this review?<br>This action cannot be undone.",
      deleteBtn: "Delete",
      // Buttons
      loginToFav: "Login to Favorite",
      favorited: "Favorited",
      addToFav: "Add to Favorites",
      loginToWatchLater: "Login to Watch Later",
      added: "Added",
      watchLater: "Watch Later",
      // Delete Modal
      deleteSuccess: "Deleted",
      // Submit/Vote
      ratingReq: "Please select a rating (★)",
      commentReq: "Please enter a comment",
      updateSuccess: "Review updated!",
      postSuccess: "Review posted!",
      voteLoginConfirm: "Login required to vote. Proceed to login?"
    }
  };
  return { t: texts[storedLang], isEn, lang: storedLang };
}

async function loadMovieDetail() {

  if (!movieId) return;
  tamesi();
  try {
    const storedLang = localStorage.getItem('appLang') || 'ja';
    const apiLang = storedLang === 'en' ? 'en-US' : 'ja-JP';

    const detailRes = await fetch(`${BASE_URL}/movie/${movieId}?api_key=${API_KEY}&language=${apiLang}`);
    if (!detailRes.ok) throw new Error("基本情報の取得に失敗");
    const detail = await detailRes.json();

    let credits = { cast: [], crew: [] };
    try {
      const creditRes = await fetch(`${BASE_URL}/movie/${movieId}/credits?api_key=${API_KEY}&language=${apiLang}`);
      if (creditRes.ok) credits = await creditRes.json();
    } catch (e) { console.warn("Credits error", e); }

    let trailer = null;
    try {
      const videoRes = await fetch(`${BASE_URL}/movie/${movieId}/videos?api_key=${API_KEY}&language=${apiLang}`);
      if (videoRes.ok) {
        const videos = await videoRes.json();
        // Fallback to English trailer if current language has no trailer?
        // Let's stick to requested language for now. or maybe fallback if none found.
        trailer = videos.results.find(v => v.type === "Trailer" && v.site === "YouTube");

        // If no trailer in current language, maybe try en-US? (Optional improvement)
        if (!trailer && apiLang !== 'en-US') {
          const videoResEn = await fetch(`${BASE_URL}/movie/${movieId}/videos?api_key=${API_KEY}&language=en-US`);
          if (videoResEn.ok) {
            const videosEn = await videoResEn.json();
            trailer = videosEn.results.find(v => v.type === "Trailer" && v.site === "YouTube");
          }
        }
      }
    } catch (e) { console.warn("Video error", e); }

    let imagesData = { backdrops: [] };
    try {
      // Images usually don't need language, but sometimes include_image_language parameter helps.
      // TMDB images endpoint doesn't strictly require language but it returns images based on it if specified.
      // Let's keep it default or specify null/en/ja.
      // Using API_KEY only is fine for images usually.
      const imagesRes = await fetch(`${BASE_URL}/movie/${movieId}/images?api_key=${API_KEY}`);
      if (imagesRes.ok) imagesData = await imagesRes.json();
    } catch (e) { console.warn("Images error", e); }

    displayMovieDetail(detail, credits, trailer, imagesData);
  } catch (e) {
    console.error("Load Detail Error:", e);
    const container = document.getElementById("movie-detail");
    if (container) container.innerHTML = "<p>情報の読み込みに失敗しました。</p>";
  }
}

// 金額フォーマット
const formatMoney = (amount) => {
  if (!amount || amount === 0) return "情報なし";
  return "$" + amount.toLocaleString();
};

// 新しいレイアウト用のCSSを注入 (ボタンホバー修正 & スクロールバー装飾)
function injectDetailStyles() {
  const styleId = "detail-new-layout-style";
  const existingStyle = document.getElementById(styleId);
  if (existingStyle) existingStyle.remove();

  const css = `
    /* --- Cyberpunk Variables --- */
    :root {
        --core-bg: #020205; 
        --neon-cyan: #00f3ff;
        --neon-pink: #ff0055;
        --neon-green: #0aff00;
        --neon-yellow: #ffd700;
        --text-main: #f0f0f0;
        --glass-bg: rgba(10, 20, 30, 0.6);
        --tech-border: 1px solid rgba(255,255,255,0.1);
    }

    /* カスタムスクロールバー (サイバーパンク風) */
    ::-webkit-scrollbar {
        width: 8px;
        height: 8px; /* 横スクロールバーの高さ */
    }
    ::-webkit-scrollbar-track {
        background: #020205; 
        border: 1px solid #333;
    }
    ::-webkit-scrollbar-thumb {
        background: #444; 
        border-radius: 4px;
        border: 1px solid #000;
    }
    ::-webkit-scrollbar-thumb:hover {
        background: var(--neon-cyan); /* ホバーで発光 */
        box-shadow: 0 0 10px var(--neon-cyan);
    }

    /* 全体設定 */
    .movie-detail-new {
        color: var(--text-main);
        font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        padding-bottom: 150px;
        max-width: 100%;
        padding-left: 40px;
        padding-right: 40px;
        margin: 0 auto;
        background-color: var(--core-bg);
        /* 背景: グリッド + 走査線 */
        background-image: 
            linear-gradient(rgba(0, 243, 255, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 243, 255, 0.03) 1px, transparent 1px),
            repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.5) 3px);
        background-size: 40px 40px, 40px 40px, auto;
        box-sizing: border-box;
    }
    @media (max-width: 768px) {
        .movie-detail-new { padding-left: 15px; padding-right: 15px; }
    }

    /* ① ヒーローエリア */
    .detail-hero-full {
        width: 100%;
        max-width: 1200px; /* 横幅を縮める */
        margin: 0 auto;    /* 中央寄せ */
        height: 80vh;      /* 縦幅を広く (60vh -> 80vh) */
        max-height: 950px;
        background: #000;
        margin-bottom: 0;
        overflow: hidden;
        border-bottom: 1px solid #333;
    }
    .detail-hero-full iframe,
    .detail-hero-full img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        border: none;
        background: #000;
        box-shadow: inset 0 0 50px #000;
    }
    .hero-img { object-fit: cover !important; }

    /* ② 写真スライダー */
    .photo-marquee-full {
        width: 100vw;
        position: relative;
        left: 50%;
        right: 50%;
        margin-left: -50vw;
        margin-right: -50vw;
        background: #000;
        padding: 0;
        overflow: hidden;
        white-space: nowrap;
        border-bottom: 1px solid #333;
        margin-bottom: 40px;
        height: 180px; 
        border-radius: 0 !important;
        border: none;
        box-shadow: none;
    }
    .photo-marquee-track {
        display: inline-flex;
        gap: 0;
        height: 100%;
        animation: marquee 50s linear infinite;
    }
    .photo-marquee-track:hover {
        animation-play-state: paused;
    }
    .marquee-item {
        height: 100%;
        flex-shrink: 0;
    }
    .marquee-item img {
        height: 100%;
        width: auto;
        aspect-ratio: 16/9;
        object-fit: cover;
        cursor: pointer;
        display: block;
        transition: opacity 0.3s;
        border-radius: 0 !important;
        border-right: 1px solid #000;
    }
    .marquee-item img:hover {
        opacity: 0.8;
    }
    @keyframes marquee {
        0% { transform: translateX(0); }
        100% { transform: translateX(-50%); }
    }

    /* ③ メイン情報エリア */
    .detail-main-header {
        text-align: left;
        margin-bottom: 30px;
        padding: 0 10px;
        border-left: 4px solid var(--neon-cyan);
        padding-left: 20px;
        max-width: 1400px;
        margin-left: auto; margin-right: auto;
        background: linear-gradient(90deg, rgba(0, 243, 255, 0.05), transparent);
    }
    .detail-title-text {
        font-size: 3rem;
        font-weight: 800;
        margin-bottom: 10px;
        line-height: 1.1;
        color: #fff;
        text-shadow: 0 0 10px rgba(0, 243, 255, 0.5);
        font-family: 'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif;
    }
    .detail-meta-row {
        display: flex;
        align-items: center;
        gap: 15px;
        flex-wrap: wrap;
    }
    .genre-tag-simple {
        border: 1px solid var(--neon-cyan);
        background: rgba(0, 243, 255, 0.05);
        color: var(--neon-cyan);
        padding: 4px 12px;
        font-size: 0.9rem;
        text-decoration: none;
        transition: all 0.3s;
    }
    .genre-tag-simple:hover {
        background: var(--neon-cyan);
        color: #000;
        box-shadow: 0 0 10px var(--neon-cyan);
    }
    .rating-star-text {
        font-size: 1.5rem;
        font-weight: bold;
        color: var(--neon-yellow);
        text-shadow: 0 0 5px rgba(255, 215, 0, 0.6);
    }

    /* ④ 2カラムレイアウト */
    .detail-content-cols {
        display: flex;
        gap: 50px;
        margin-bottom: 60px;
        align-items: flex-start;
        max-width: 1400px;
        margin-left: auto; margin-right: auto;
    }
    .content-left { flex: 1; }
    .content-right {
        width: 320px;
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
        gap: 20px;
    }
    @media (max-width: 1000px) {
        .detail-content-cols { flex-direction: column; }
        .content-right { width: 100%; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    }
    @media (max-width: 600px) {
        .content-right { display: flex; flex-direction: column; }
    }

    /* セクションタイトル (アニメーション付き) */
    .section-title-bar {
        font-size: 1.4rem;
        font-weight: bold;
        color: #fff;
        display: inline-block;
        margin-bottom: 20px;
        padding-left: 15px;
        position: relative;
    }
    /* 縦線（上から降りてくる） */
    .section-title-bar::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        width: 4px;
        height: 100%; /* 最終的な高さ */
        background: var(--neon-pink);
        box-shadow: 0 0 10px var(--neon-pink);
        animation: sectionLineDrop 0.6s ease-out forwards;
        transform-origin: top;
    }
    /* 横線（左から伸びる） */
    .section-title-bar::after {
        content: '';
        position: absolute;
        bottom: -5px;
        left: 0;
        width: 100%;
        height: 1px;
        background: linear-gradient(90deg, var(--neon-pink), transparent);
        animation: sectionLineSlide 0.6s ease-out 0.2s forwards; /* 縦線の後に開始 */
        transform: scaleX(0); /* 初期状態 */
        transform-origin: left;
    }
    
    @keyframes sectionLineDrop {
        0% { height: 0; opacity: 0; }
        100% { height: 100%; opacity: 1; }
    }
    @keyframes sectionLineSlide {
        0% { transform: scaleX(0); opacity: 0; }
        100% { transform: scaleX(1); opacity: 1; }
    }

    /* あらすじテキスト */
    .overview-text-p {
        line-height: 1.9;
        font-size: 1rem;
        color: #ccc;
        margin-bottom: 30px;
        white-space: pre-wrap;
        background: rgba(255,255,255,0.02);
        padding: 20px;
        border-left: 1px solid #444;
    }

    /* 映画を見るボタン (極小) */
    .watch-btn-simple {
        background: #000;
        color: #fff;
        border: 1px solid #fff;
        padding: 6px 20px;
        font-size: 0.9rem;
        cursor: pointer;
        transition: all 0.2s;
        display: inline-block;
        font-weight: normal;
        border-radius: 2px;
    }
    .watch-btn-simple:hover {
        background: #fff;
        color: #000;
        box-shadow: 0 0 10px #fff;
    }

    /* 右カラムボタン群 (縦並びに変更) */
    .action-btns-box {
        display: flex;
        flex-direction: column; /* 縦並び */
        gap: 15px;
        width: 100%; /* 幅いっぱい */
    }
    /* 共通ボタンベース */
    .action-btn-small {
        background: rgba(255,255,255,0.05); /* ベースは薄い半透明 */
        color: #aaa;
        border: 1px solid #444;
        padding: 12px 16px; /* 少し縦を広げる */
        font-size: 0.9rem;
        cursor: pointer;
        border-radius: 4px; /* 四角く統一 */
        display: flex; /* inline-flex -> flex */
        justify-content: center; /* 中央寄せ */
        width: 100%; /* 幅いっぱい */
        align-items: center;
        gap: 8px;
        transition: all 0.2s;
        text-decoration: none;
    }
    /* 未ログイン時の特別スタイル (角丸削除・四角形に) */
    .action-btn-small.guest-notify {
        border-radius: 4px !important; /* カプセル廃止 */
        padding: 12px 24px !important;
        font-weight: bold;
        font-size: 1rem;
        background: transparent !important;
        border-width: 1px !important;
    }

    /* ホバーで暗くならないように、明示的に色を指定 */
    .action-btn-small:hover {
        color: #fff;
        border-color: #fff;
        background: rgba(255,255,255,0.1); /* 少しだけ明るく */
    }

    /* お気に入りボタン (Pink) */
    #favoriteBtn {
        border-color: #ff00ff;
        color: #ff00ff;
        box-shadow: 0 0 5px rgba(255, 0, 255, 0.2);
    }
    /* ホバー時 & アクティブ時 (ピンク発光) */
    #favoriteBtn:hover, 
    #favoriteBtn.active {
        background: #ff00ff !important; 
        color: #fff !important;
        border-color: #ff00ff !important;
        box-shadow: 0 0 20px #ff00ff !important;
        opacity: 1 !important; /* 暗くさせない */
    }
    
    /* 後で見るボタン (Cyan) */
    #watchLaterBtn {
        border-color: var(--neon-cyan);
        color: var(--neon-cyan);
        box-shadow: 0 0 5px rgba(0, 243, 255, 0.2);
    }
    /* ホバー時 & アクティブ時 (シアン発光) */
    #watchLaterBtn:hover, 
    #watchLaterBtn.active {
        background: var(--neon-cyan) !important;
        color: #000 !important;
        border-color: var(--neon-cyan) !important;
        box-shadow: 0 0 20px var(--neon-cyan) !important;
        opacity: 1 !important; /* 暗くさせない */
    }

    /* スペック表 */
    .spec-info-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.85rem;
        border: 1px solid #333;
        background: rgba(0,0,0,0.5);
    }
    .spec-info-table th, .spec-info-table td {
        padding: 10px 12px;
        text-align: left;
        border-bottom: 1px solid #333;
    }
    .spec-info-table th {
        color: var(--neon-cyan);
        font-weight: normal;
        width: 35%;
        border-right: 1px solid #333;
    }
    .review-text-link {
        text-align: center;
        margin-top: 15px;
        padding: 12px;
        font-size: 0.9rem;
        cursor: pointer;
        color: var(--neon-cyan);
        border: 1px solid var(--neon-cyan);
        background: rgba(0, 243, 255, 0.05);
        transition: all 0.3s;
        box-shadow: inset 0 0 10px rgba(0, 243, 255, 0.1);
    }
    .review-text-link:hover {
        background: var(--neon-cyan);
        color: #000;
        box-shadow: 0 0 15px var(--neon-cyan);
    }

    /* ⑤ キャスト */
    .cast-section-area {
        margin-bottom: 50px;
        max-width: 1400px; 
        margin-left: auto; margin-right: auto;
    }
    .cast-circles-row {
        display: flex;
        gap: 25px;
        overflow-x: auto;
        padding-bottom: 15px;
    }
    .cast-circle-box {
        text-align: center;
        flex-shrink: 0;
        width: 100px;
    }
    .cast-circle-img {
        width: 90px; height: 90px;
        border-radius: 50% !important; 
        aspect-ratio: 1/1; 
        border: 2px solid #444;
        object-fit: cover;
        margin-bottom: 8px;
        display: block;
        margin-left: auto;
        margin-right: auto;
        transition: all 0.3s;
        box-shadow: 0 0 10px rgba(0,0,0,0.5);
    }
    .cast-circle-box:hover .cast-circle-img {
        border-color: var(--neon-pink);
        box-shadow: 0 0 15px var(--neon-pink);
        transform: scale(1.05);
    }
    .cast-name-text { font-size: 0.85rem; font-weight: bold; color: #fff; margin-bottom: 2px; }
    .cast-role-text { font-size: 0.75rem; color: #888; }

    /* ⑥ 主要スタッフ */
    .main-staff-3cols {
        display: flex;
        border: 1px solid #444;
        margin: 0 0 40px;
        max-width: 650px;
        background: rgba(255,255,255,0.02);
        box-shadow: 0 0 20px rgba(0,0,0,0.5);
        border-radius: 4px; /* ここも少し角丸にするかは好みだが、サイバーパンクならカクカクでも良い */
    }
    .staff-3col-box {
        flex: 1;
        text-align: center;
        padding: 20px 10px;
        border-right: 1px solid #444;
    }
    .staff-3col-box:last-child { border-right: none; }
    .staff-3col-label {
        display: block;
        font-size: 0.8rem;
        color: var(--neon-cyan);
        margin-bottom: 8px;
    }
    .staff-3col-value {
        font-weight: bold;
        font-size: 1rem;
    }

    /* ⑦ その他スタッフ (グリッドレイアウト) */
    .other-staff-area {
        margin-bottom: 60px;
        max-width: 1400px; 
        margin-left: auto; margin-right: auto;
    }
    .other-staff-lines {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
        gap: 15px;
    }
    .staff-grid-item {
        background: rgba(255,255,255,0.03);
        border-left: 2px solid #555;
        padding: 8px 12px;
        transition: all 0.3s;
        position: relative;
        overflow: hidden;
    }
    /* ホバー時のフラッシュエフェクト */
    .staff-grid-item:hover {
        background: rgba(255,255,255,0.08);
        border-left-color: var(--neon-cyan);
        box-shadow: inset 0 0 10px rgba(0, 243, 255, 0.1);
    }
    .staff-role {
        font-size: 0.75rem;
        color: #888;
        margin-bottom: 2px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }
    .staff-name {
        font-size: 0.95rem;
        font-weight: bold;
        color: #ddd;
    }

    /* 制作会社 */
    .prod-company-area {
        margin-bottom: 50px;
        border-top: 1px solid #333;
        padding-top: 30px;
        max-width: 1400px; 
        margin-left: auto; margin-right: auto;
    }
    .company-logo-grid {
        display: flex;
        gap: 20px;
        align-items: center;
        flex-wrap: wrap;
        margin-bottom: 30px;
    }
    .company-item {
        background: #fff;
        padding: 10px 20px;
        border-radius: 2px;
        opacity: 0.8;
        transition: all 0.3s;
        border: 1px solid transparent;
    }
    .company-item:hover { 
        opacity: 1; 
        box-shadow: 0 0 15px #fff;
    }
    .company-item img {
        height: 35px;
        width: auto;
        display: block;
    }
    .company-name-only {
        color: #fff;
        font-weight: bold;
        font-size: 1rem;
        border: 1px solid #555;
        padding: 10px 20px;
        background: rgba(0,0,0,0.5);
    }

    /* SNS Buttons */
    .sns-share-row {
        display: flex;
        flex-direction: row;
        flex-wrap: wrap;
        gap: 15px;
    }
    .sns-box-btn {
        display: flex;
        align-items: center;
        gap: 10px;
        color: #aaa;
        text-decoration: none;
        font-size: 0.9rem;
        padding: 8px 16px;
        border: 1px solid #444; 
        border-radius: 4px;
        transition: all 0.3s;
        background: rgba(255,255,255,0.05);
    }
    .sns-box-btn svg { width: 18px; height: 18px; fill: currentColor; }
    .sns-box-btn span { font-weight: bold; }
    
    .sns-box-btn:hover { background: #fff; color: #000; border-color: #fff; box-shadow: 0 0 15px rgba(255,255,255,0.5); }
    .sns-box-btn.x-btn:hover { color: #000; }
    .sns-box-btn.fb-btn:hover { color: #1877F2; } 
    .sns-box-btn.line-btn:hover { color: #06C755; }
    .sns-box-btn.insta-btn:hover { color: #E1306C; }

    /* 予告編エリア (特大) */
    .bottom-trailer-area {
        margin-bottom: 100px;
    }
    .trailer-wrapper-large {
        width: 100%;
        display: block;
        margin: 0 auto;
        background: #000;
        aspect-ratio: 16/9;
        border-top: 1px solid #333;
        border-bottom: 1px solid #333;
        box-shadow: 0 0 30px rgba(0,0,0,0.8);
    }
    .trailer-wrapper-large iframe {
        width: 100%;
        height: 100%;
    }
  `;

  const style = document.createElement("style");
  style.id = styleId;
  style.textContent = css;
  document.head.appendChild(style);
}

function displayMovieDetail(detail, credits, trailer, imagesData) {
  injectDetailStyles(); // CSS注入

  const container = document.getElementById("movie-detail");
  if (!container) return;

  // --- 1. ヒーローコンテンツ (予告編 or 画像) ---
  let heroContent = '';
  if (trailer) {
    // ユーザー体験向上: 自動再生ミュート
    heroContent = `<iframe src="https://www.youtube.com/embed/${trailer.key}?autoplay=1&mute=1&loop=1&playlist=${trailer.key}" frameborder="0" allowfullscreen></iframe>`;
  } else {
    const bg = detail.backdrop_path || detail.poster_path;
    if (bg) {
      heroContent = `<img src="https://image.tmdb.org/t/p/original${bg}" class="hero-img" alt="Hero">`;
    } else {
      heroContent = `<div style="height:100%; display:flex; align-items:center; justify-content:center;">NO IMAGE</div>`;
    }
  }

  const storedLang = localStorage.getItem('appLang') || 'ja';
  const t = {
    ja: {
      overview: "あらすじ",
      noOverview: "あらすじ情報がありません。",
      watch: "映画を見る",
      watchLater: "後で見るボタン",
      favorite: "お気に入りボタン",
      trailer: "予告編",
      cast: "キャスト",
      director: "監督",
      writer: "脚本",
      music: "主題歌",
      noInfo: "情報なし",
      staff: "スタッフ",
      companies: "制作会社",
      share: "シェア"
    },
    en: {
      overview: "Overview",
      noOverview: "No overview available.",
      watch: "Watch Movie",
      watchLater: "Watch Later",
      favorite: "Favorite",
      trailer: "Trailer",
      cast: "Cast",
      director: "Director",
      writer: "Writer",
      music: "Music",
      noInfo: "No Info",
      staff: "Crew",
      companies: "Production",
      share: "Share"
    }
  }[storedLang];

  // --- 2. スライダー画像 (Backdropのみ) ---
  let sliderImages = [];
  if (imagesData && imagesData.backdrops && imagesData.backdrops.length > 0) {
    imagesData.backdrops.forEach(img => sliderImages.push(img.file_path));
  } else if (detail.backdrop_path) {
    sliderImages.push(detail.backdrop_path);
  }
  if (sliderImages.length === 0 && detail.poster_path) {
    sliderImages.push(detail.poster_path);
  }
  // 枚数調整
  if (sliderImages.length > 0) {
    while (sliderImages.length < 15) {
      sliderImages = sliderImages.concat(sliderImages);
    }
    sliderImages = sliderImages.slice(0, 40); // 上限
  }
  const sliderHTML = sliderImages.map(path =>
    `<div class="marquee-item" onclick="window.open('https://image.tmdb.org/t/p/original${path}', '_blank')"><img src="https://image.tmdb.org/t/p/w500${path}"></div>`
  ).join("");

  // --- 3. データ整形 ---
  // ジャンル
  const genreTags = detail.genres ? detail.genres.map(g => {
    const name = changename(g.name);
    return `<a href="genre-movies.php?genreId=${g.id}&genreName=${encodeURIComponent(name)}" class="genre-tag-simple">${name}</a>`;
  }).join("") : "";

  // スペックデータ
  const runtimeStr = detail.runtime ? `${Math.floor(detail.runtime / 60)}${storedLang === 'en' ? 'h ' : '時間'}${String(detail.runtime % 60).padStart(2, '0')}${storedLang === 'en' ? 'm' : '分'}` : "00:00";
  const releaseDateObj = new Date(detail.release_date);
  const formattedDate = !isNaN(releaseDateObj) ? `${releaseDateObj.getMonth() + 1}${storedLang === 'en' ? '/' : '月'}${releaseDateObj.getDate()}${storedLang === 'en' ? '' : '日'}` : detail.release_date;
  const yearStr = detail.release_date ? detail.release_date.split("-")[0] + (storedLang === 'en' ? '' : '年') : (storedLang === 'en' ? 'Unknown' : '不明');
  const countryStr = detail.production_countries?.[0]?.name || (storedLang === 'en' ? 'Japan' : '日本'); // Assuming JP default 
  const budgetStr = detail.budget ? `$${(detail.budget / 1000000).toFixed(0)}M` : (storedLang === 'en' ? 'Unknown' : '不明');
  const revenueStr = detail.revenue ? `$${(detail.revenue / 1000000).toFixed(0)}M` : (storedLang === 'en' ? 'Unknown' : '不明');

  // キャスト
  const castHTML = credits.cast.slice(0, 10).map(c => {
    const img = c.profile_path ? `https://image.tmdb.org/t/p/w185${c.profile_path}` : "images/no-user.png";
    return `
        <div class="cast-circle-box">
            <img src="${img}" class="cast-circle-img">
            <div class="cast-name-text">${c.name}</div>
            <div class="cast-role-text">${c.character}</div>
        </div>
      `;
  }).join("");

  // 主要スタッフ
  const director = credits.crew.find(c => c.job === "Director")?.name || t.noInfo;
  const writers = credits.crew.filter(c => ["Screenplay", "Writer"].includes(c.job)).map(c => c.name).slice(0, 2).join(", ") || t.noInfo;
  const music = credits.crew.find(c => ["Original Music Composer", "Music"].includes(c.job))?.name || t.noInfo;

  // その他スタッフ (Grid表示用に構造化)
  const otherStaffHTML = credits.crew
    .filter(c => !["Director", "Screenplay", "Writer", "Original Music Composer", "Music"].includes(c.job))
    .slice(0, 24) // 数を少し増やす
    .map(c => `
      <div class="staff-grid-item">
          <div class="staff-role">${c.job}</div>
          <div class="staff-name">${c.name}</div>
      </div>
    `)
    .join("");

  // 制作会社
  const companiesHTML = detail.production_companies ? detail.production_companies.map(comp => {
    if (comp.logo_path) {
      return `<div class="company-item"><img src="https://image.tmdb.org/t/p/w200${comp.logo_path}" alt="${comp.name}"></div>`;
    } else {
      return `<div class="company-name-only">${comp.name}</div>`;
    }
  }).join("") : t.noInfo;

  // SNS共有リンク
  const shareUrl = encodeURIComponent(window.location.href);
  const shareTitle = encodeURIComponent(detail.title + " | ShinkyuAnti2");

  // SVG Icons
  const iconX = `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`;
  const iconInsta = `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>`;
  const iconFb = `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>`;
  const iconLine = `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M21.565 11.66C21.431 5.97 16.918 2.378 11.97 2.378 6.453 2.378 2.36 6.551 2.36 11.967c0 4.908 4.355 8.948 9.38 9.07a21.728 21.728 0 0 0 .762-.008c.553 0 .858.21.681.984l-.248 1.09c-.198.818.17 1.135.632.736l3.593-3.15c.613-.538 1.758-1.503 2.39-2.096 1.875-1.745 2.1-4.225 2.016-6.932zM15.42 13.91h-5.26c-.322 0-.583-.263-.583-.586V9.418c0-.323.261-.586.583-.586.322 0 .583.263.583.586v3.32h4.677c.322 0 .583.263.583.586 0 .323-.261.586-.583.586z"/></svg>`;


  // --- HTML構築 ---
  container.innerHTML = `
    <div class="movie-detail-new">
        
        <!-- ① ヒーロー (アニメーション) -->
        <div class="detail-hero-full">
            ${heroContent}
        </div>

        <!-- ② 写真左自動スライド -->
        <div class="photo-marquee-full">
            <div class="photo-marquee-track">
                ${sliderHTML}
                ${sliderHTML} <!-- ループ用複製 -->
            </div>
        </div>

        <div style="max-width: 1200px; margin: 0 auto; padding-top: 20px;">
            
            <!-- タイトル & メタ -->
            <div class="detail-main-header">
                <h1 class="detail-title-text">${detail.title}</h1>
                <div class="detail-meta-row">
                    ${genreTags}
                    <span class="rating-star-text">★${detail.vote_average.toFixed(1)}</span>
                </div>
            </div>

            <!-- 2カラムコンテンツ -->
            <div class="detail-content-cols">
                <!-- 左カラム -->
                <div class="content-left">
                    <h2 class="section-title-bar">${t.overview}</h2>
                    <p class="overview-text-p">${detail.overview || t.noOverview}</p>
                    
                    <button id="dynamicWatchButton" class="watch-btn-simple">${t.watch}</button>
                    
                    <!-- 予告編 (下部に移動したため、ここにはなし) -->
                </div>

                <!-- 右カラム -->
                <div class="content-right">
                    <!-- ボタン群 -->
                    <div class="action-btns-box">
                        <button id="watchLaterBtn" class="action-btn-small">後で見るボタン</button>
                        <button id="favoriteBtn" class="action-btn-small">お気に入りボタン</button>
                    </div>

                    <!-- スペック表 -->
                    <table class="spec-info-table">
                        <tr><th>${storedLang === 'en' ? 'Runtime' : '上映時間'}</th><td>${runtimeStr}</td></tr>
                        <tr><th>${storedLang === 'en' ? 'Release' : '公開日'}</th><td>${formattedDate}</td></tr>
                        <tr><th>${storedLang === 'en' ? 'Year' : '制作年'}</th><td>${yearStr}</td></tr>
                        <tr><th>${storedLang === 'en' ? 'Country' : '制作国'}</th><td>${countryStr}</td></tr>
                        <tr><th>${storedLang === 'en' ? 'Budget' : '予算'}</th><td>${budgetStr}</td></tr>
                        <tr><th>${storedLang === 'en' ? 'Revenue' : '興行収入'}</th><td>${revenueStr}</td></tr>
                    </table>
                    
                    <!-- レビューリンク (表の下) -->
                    <div id="reviewBtn" class="review-text-link">
                        ${detail.vote_count} ${storedLang === 'en' ? 'Reviews...' : '件のレビュー...'}
                    </div>
                </div>
            </div>

            <!-- 下部コンテンツ -->
            
            <!-- 予告編 (ワイヤーに合わせて再度配置) -->
            <div class="bottom-trailer-area">
               <h2 class="section-title-bar">${t.trailer}</h2>
               ${trailer ? `<div class="trailer-wrapper-large"><iframe src="https://www.youtube.com/embed/${trailer.key}" frameborder="0" allowfullscreen></iframe></div>` : "<p>なし</p>"}
            </div>

            <!-- キャスト -->
            <div class="cast-section-area">
                <h2 class="section-title-bar">${t.cast}</h2>
                <div class="cast-circles-row">
                    ${castHTML}
                </div>
            </div>

            <!-- 主要スタッフ3枠 -->
            <div class="main-staff-3cols">
                <div class="staff-3col-box">
                    <span class="staff-3col-label">${t.director}</span>
                    <span class="staff-3col-value">${director}</span>
                </div>
                <div class="staff-3col-box">
                    <span class="staff-3col-label">${t.writer}</span>
                    <span class="staff-3col-value">${writers}</span>
                </div>
                <div class="staff-3col-box">
                    <span class="staff-3col-label">${t.music}</span>
                    <span class="staff-3col-value">${music}</span>
                </div>
            </div>

            <!-- スタッフリスト -->
            <div class="other-staff-area">
                <h2 class="section-title-bar">${t.staff}</h2>
                <div class="other-staff-lines">
                    ${otherStaffHTML}
                </div>
            </div>
            
            <!-- 制作会社 & SNSシェア -->
            <div class="prod-company-area">
                <h2 class="section-title-bar">${t.companies}</h2>
                <div class="company-logo-grid">
                    ${companiesHTML}
                </div>
                
                <h2 class="section-title-bar" style="margin-top:40px;">${t.share}</h2>
                <div class="sns-share-row">
                    <!-- X (Twitter) -->
                    <a href="https://twitter.com/intent/tweet?url=${shareUrl}&text=${shareTitle}" target="_blank" class="sns-box-btn x-btn" title="Share on X">
                       ${iconX} <span>X</span>
                    </a>
                    <!-- Facebook -->
                    <a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" class="sns-box-btn fb-btn" title="Share on Facebook">
                       ${iconFb} <span>Facebook</span>
                    </a>
                     <!-- LINE -->
                    <a href="https://line.me/R/msg/text/?${shareTitle}%20${shareUrl}" target="_blank" class="sns-box-btn line-btn" title="Share on LINE">
                       ${iconLine} <span>LINE</span>
                    </a>
                    <!-- Instagram -->
                    <a href="https://www.instagram.com/" target="_blank" class="sns-box-btn insta-btn" title="Instagram">
                       ${iconInsta} <span>Instagram</span>
                    </a>
                </div>
            </div>

        </div>
    </div>
  `;

  // --- イベントハンドラ再設定 (既存ロジック利用) ---

  // 背景オーバーレイ (不要かもしれないが維持)
  const bgImage = detail.backdrop_path || detail.poster_path;
  if (bgImage) {
    let overlay = document.getElementById("bg-overlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "bg-overlay";
      document.body.appendChild(overlay);
    }
    overlay.style.backgroundImage = `url(https://image.tmdb.org/t/p/original${bgImage})`;
  }

  // ステータスチェック
  checkFavoriteStatus(detail);
  checkWatchLaterStatus(detail);

  // レビュー一覧ポップアップ初期化
  setupReviewsListPopup(detail); // detail オブジェクトを渡す

  // NOTE: loadReviews は displayMovieDetail の外で定義されているが、
  // ここで呼び出す際に翻訳が必要な場合は変数 t を渡すか、内部で再取得する必要がある。
  // 今回は loadReviews 側では固定テキストが少ない、あるいは別途処理するとして、
  // ここでは呼び出しのみ。
  loadReviews(detail.id);

  // 既存ボタン非表示
  const existingBtn = document.getElementById("watchButton");
  if (existingBtn) existingBtn.style.display = "none";

  // 新規「映画を見る」ボタンイベント
  const dynBtn = document.getElementById("dynamicWatchButton");
  const watchPopup = document.getElementById("watchPopup");
  if (dynBtn && watchPopup) {
    dynBtn.addEventListener("click", () => watchPopup.style.display = "block");
  }

  // REVIEWリンククリック
  const reviewLink = document.getElementById("reviewBtn");
  if (reviewLink) {
    reviewLink.onclick = () => {
      const popup = document.getElementById("reviewsListPopup");
      if (popup) popup.classList.add("active");
    };
  }

  // リンク設定 (配信サイト)
  // const t (variable) is already defined above, but here we used 't' for title in original code.
  // Rename local variable to avoid conflict.
  const movieTitle = detail.title;
  const netflixLink = document.getElementById("netflixLink");
  if (netflixLink) netflixLink.href = `https://www.netflix.com/search?q=${encodeURIComponent(movieTitle)}`;
  const primeLink = document.getElementById("primeLink");
  if (primeLink) primeLink.href = `https://www.amazon.co.jp/s?k=${encodeURIComponent(movieTitle)}&i=instant-video`;
  const huluLink = document.getElementById("huluLink");
  if (huluLink) huluLink.href = `https://www.hulu.jp/search?q=${encodeURIComponent(movieTitle)}`;
  const unextLink = document.getElementById("unextLink");
  if (unextLink) unextLink.href = `https://video.unext.jp/freeword?query=${encodeURIComponent(movieTitle)}`;
  const disneyLink = document.getElementById("disneyLink");
  if (disneyLink) disneyLink.href = `https://www.google.com/search?q=${encodeURIComponent(movieTitle)}+Disney%2B`;
  const fodLink = document.getElementById("fodLink");
  if (fodLink) fodLink.href = `https://fod.fujitv.co.jp/search/?keyword=${encodeURIComponent(movieTitle)}`;
  const dAnimeLink = document.getElementById("dAnimeLink");
  if (dAnimeLink) dAnimeLink.href = `https://animestore.docomo.ne.jp/animestore/model_search?searchKey=${encodeURIComponent(movieTitle)}`;

  setupReviewSystem(detail);
}

// グローバル変数: レビューデータ保持用
let currentReviewsData = [];

// レビュー一覧読み込み関数
async function loadReviews(movieId) {
  try {
    const res = await fetch(`api/get_reviews.php?movie_id=${movieId}`);
    const data = await res.json();
    const { t, lang } = getTextResource();

    if (data.success) {
      currentReviewsData = data.reviews; // データ保存
      const currentUserId = data.current_user_id; // 現在のユーザーID

      const container = document.getElementById("reviewsList");
      const countBadge = document.getElementById("reviewCount");

      if (!container) return;

      const btnBadge = document.getElementById("btnReviewCount");

      if (data.reviews.length === 0) {
        container.innerHTML = `<p class="no-reviews">${t.noReviews}</p>`;
        if (countBadge) countBadge.textContent = "0";
        if (btnBadge) btnBadge.textContent = "0";
        return;
      }

      if (countBadge) countBadge.textContent = data.reviews.length;
      if (btnBadge) btnBadge.textContent = data.reviews.length;

      const html = data.reviews.map(review => {
        // 星生成
        const starHTML = '★'.repeat(review.rating) + '<span class="star-empty">' + '★'.repeat(10 - review.rating) + '</span>';
        // 日付フォーマット
        const date = new Date(review.created_at).toLocaleDateString(lang === 'en' ? 'en-US' : 'ja-JP');
        // ユーザー名 (nickname優先)
        const userName = review.nickname || review.username || t.unknownUser;
        // アバター (なければデフォルト)
        const avatarSrc = review.avatar_path ? review.avatar_path : 'images/no-user.png';

        // Vote data
        const goodCount = review.good_count || 0;
        const badCount = review.bad_count || 0;
        const myVote = review.my_vote; // 'good', 'bad', or null

        const goodActive = myVote === 'good' ? 'active' : '';
        const badActive = myVote === 'bad' ? 'active' : '';

        // 編集・削除ボタン生成ロジック変更
        // 本人確認 & メニューボタン
        let ownerActions = '';
        if (currentUserId && review.user_id == currentUserId) {
          ownerActions = `
                <div class="review-menu-container">
                    <button class="btn-review-menu" onclick="toggleReviewMenu(event, ${review.review_id})">︙</button>
                    <div id="menu-${review.review_id}" class="review-menu-dropdown">
                        <div class="menu-item" onclick="openEditModal(${review.review_id})">${t.edit}</div>
                        <div class="menu-item delete" onclick="confirmDeleteReview(${review.review_id})">${t.delete}</div>
                    </div>
                </div>
            `;
        }

        return `
          <div class="review-item">
            ${ownerActions}
            <div class="review-content-col">
              <div class="review-header">
                <img src="${avatarSrc}" onerror="this.src='images/no-user.png'" alt="User" class="review-avatar-small">
                <span class="review-author">${userName}</span>
                <span class="review-date" style="margin-left: auto; margin-right: 30px;">${date}</span>
              </div>
              <div class="review-rating-row">
                <span class="review-stars">${starHTML}</span>
                <span class="review-score">${review.rating}/10</span>
              </div>
              <div class="review-body">
                ${escapeHtml(review.content)}
              </div>
              <div class="review-footer">
                 <button class="btn-review-vote vote-good ${goodActive}" onclick="toggleReviewVote(this, ${review.review_id}, 'good')">
                    <span class="icon">👍</span>
                    <span class="count">${goodCount}</span>
                 </button>
                 <button class="btn-review-vote vote-bad ${badActive}" onclick="toggleReviewVote(this, ${review.review_id}, 'bad')">
                    <span class="icon">👎</span>
                    <span class="count">${badCount}</span>
                 </button>
              </div>
            </div>
          </div>
        `;
      }).join("");

      container.innerHTML = html;

      // メニュー外クリック監視を追加（1回だけ）
      if (!window.reviewMenuInitialized) {
        document.addEventListener('click', closeAllReviewMenus);
        window.reviewMenuInitialized = true;
      }
    }
  } catch (e) {
    console.warn("Reviews load error", e);
  }
}

// メニュートグル
function toggleReviewMenu(e, reviewId) {
  e.stopPropagation(); // 他のクリックイベント阻止
  const menu = document.getElementById(`menu-${reviewId}`);

  // 他の開いているメニューを閉じる
  document.querySelectorAll('.review-menu-dropdown.active').forEach(m => {
    if (m !== menu) m.classList.remove('active');
  });

  if (menu) {
    menu.classList.toggle('active');
  }
}

function closeAllReviewMenus() {
  document.querySelectorAll('.review-menu-dropdown.active').forEach(m => {
    m.classList.remove('active');
  });
}


// Good/Bad機能 (Global Function)
async function toggleReviewVote(btn, reviewId, type) {
  // ボタンの親要素取得 (footer)
  const footer = btn.closest('.review-footer');
  const goodBtn = footer.querySelector('.vote-good');
  const badBtn = footer.querySelector('.vote-bad');
  const goodCountSpan = goodBtn.querySelector('.count');
  const badCountSpan = badBtn.querySelector('.count');

  // 現在の状態
  let currentGood = parseInt(goodCountSpan.textContent);
  let currentBad = parseInt(badCountSpan.textContent);

  try {
    const res = await fetch("api/toggle_vote.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ review_id: reviewId, vote_type: type })
    });
    const data = await res.json();
    const { t } = getTextResource();

    if (!data.success) {
      // エラー時
      if (data.message === "ログインが必要です") {
        if (confirm(t.voteLoginConfirm)) {
          // 現在のページにリダイレクトして戻ってくる
          const currentUrl = encodeURIComponent(window.location.href);
          location.href = `login_register.php?redirect=${currentUrl}`;
        }
      }
      return;
    }

    // 成功時、カウントとステータスを更新
    goodCountSpan.textContent = data.good_count;
    badCountSpan.textContent = data.bad_count;

    // クラス更新
    if (data.my_vote === 'good') {
      goodBtn.classList.add('active');
      badBtn.classList.remove('active');
    } else if (data.my_vote === 'bad') {
      badBtn.classList.add('active');
      goodBtn.classList.remove('active');
    } else {
      goodBtn.classList.remove('active');
      badBtn.classList.remove('active');
    }

  } catch (e) {
    console.error("Vote error", e);
  }
}

// HTMLエスケープ (XSS対策)
function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/[&<>"']/g, function (m) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    }[m];
  });
}

// ポップアップ閉じる
document.addEventListener("DOMContentLoaded", () => {
  const watchPopup = document.getElementById("watchPopup");
  const closePopup = document.getElementById("closePopup");
  if (watchPopup && closePopup) {
    closePopup.addEventListener("click", () => {
      watchPopup.style.display = "none";
    });
  }

  // 削除確認モーダルHTML注入
  // 削除確認モーダルHTML注入
  const { t } = getTextResource();
  const confirmHtml = `
    <div id="deleteConfirmModal">
        <div class="delete-modal-content">
            <h3>${t.deleteConfirmTitle}</h3>
            <p>${t.deleteConfirmBody}</p>
            <div class="delete-modal-actions">
                <button class="btn-cancel-delete" id="cancelDeleteBtn">${t.cancel}</button>
                <button class="btn-confirm-delete" id="confirmDeleteBtn">${t.deleteBtn}</button>
            </div>
        </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', confirmHtml);

  // イベントバインド
  document.getElementById("cancelDeleteBtn").addEventListener("click", closeDeleteModal);
  document.getElementById("deleteConfirmModal").addEventListener("click", (e) => {
    if (e.target.id === 'deleteConfirmModal') closeDeleteModal();
  });
});

// --- 削除確認モーダルロジック ---
let reviewIdToDelete = null;

function confirmDeleteReview(reviewId) {
  reviewIdToDelete = reviewId;
  const modal = document.getElementById("deleteConfirmModal");
  if (modal) modal.classList.add("active");

  // 削除実行ボタンのハンドラをセット
  const deleteBtn = document.getElementById("confirmDeleteBtn");
  // 重複登録避けるため一旦クローンで削除するか、あるいは単一の関数を呼ぶ形にする
  // ここでは単純にonclick上書きで対処
  deleteBtn.onclick = executeDeleteReview;
}

function closeDeleteModal() {
  const modal = document.getElementById("deleteConfirmModal");
  if (modal) modal.classList.remove("active");
  reviewIdToDelete = null;
}

async function executeDeleteReview() {
  if (!reviewIdToDelete) return;

  const id = reviewIdToDelete; // Capture ID before clearing
  // モーダル閉じる
  closeDeleteModal();

  try {
    const res = await fetch("api/delete_review.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ review_id: id })
    });
    const data = await res.json();

    if (data.success) {
      // Recalculate or simple reload
      loadReviews(movieId); // Global movieId
    } else {
      alert("削除失敗: " + data.message);
    }
  } catch (e) {
    console.error(e);
    alert("通信エラー");
  }
}


// お気に入り関連
async function checkFavoriteStatus(movie) {
  const btn = document.getElementById("favoriteBtn");
  if (!btn) return;
  try {
    const res = await fetch(`api/check_favorite.php?movie_id=${movie.id}`);
    const data = await res.json();
    const { t } = getTextResource();
    if (!data.logged_in) {
      btn.innerHTML = t.loginToFav;
      btn.classList.add("guest-notify");
      btn.onclick = () => {
        const currentUrl = encodeURIComponent(window.location.href);
        location.href = `login_register.php?redirect=${currentUrl}`;
      };
      return;
    }
    updateFavoriteButton(data.is_favorite);
    btn.onclick = () => toggleFavorite(movie, data.is_favorite);
  } catch (e) { console.error(e); }
}

function updateFavoriteButton(isFavorite) {
  const btn = document.getElementById("favoriteBtn");
  const { t } = getTextResource();
  if (isFavorite) {
    btn.classList.add("active");
    btn.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" class="fav-icon"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg> ${t.favorited}`;
  } else {
    btn.classList.remove("active");
    btn.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" class="fav-icon"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg> ${t.addToFav}`;
  }
}

async function toggleFavorite(movie, currentStatus) {
  const endpoint = currentStatus ? "api/remove_favorite.php" : "api/add_favorite.php";
  const bodyData = currentStatus ? { movie_id: movie.id } : {
    movie_id: movie.id, title: movie.title, poster_path: movie.poster_path, release_date: movie.release_date
  };
  try {
    const res = await fetch(endpoint, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(bodyData)
    });
    const data = await res.json();
    if (data.success) {
      updateFavoriteButton(!currentStatus);
      const btn = document.getElementById("favoriteBtn");
      btn.onclick = () => toggleFavorite(movie, !currentStatus);
    } else { alert("エラー: " + data.message); }
  } catch (e) { alert("通信エラー"); }
}

// --- 後で見る機能 ---
async function checkWatchLaterStatus(movie) {
  const btn = document.getElementById("watchLaterBtn");
  if (!btn) return;

  try {
    const res = await fetch(`api/check_watch_later.php?movie_id=${movie.id}`);
    const data = await res.json();
    const { t } = getTextResource();

    if (!data.logged_in) {
      // ログインしていない場合
      btn.innerHTML = `⏳ ${t.loginToWatchLater}`;
      btn.classList.add("guest-notify");
      btn.onclick = () => {
        const currentUrl = encodeURIComponent(window.location.href);
        location.href = `login_register.php?redirect=${currentUrl}`;
      };
      return;
    }

    updateWatchLaterButton(data.is_watch_later);
    btn.onclick = () => toggleWatchLater(movie, data.is_watch_later);

  } catch (e) {
    console.error("WatchLater Check Error:", e);
  }
}

function updateWatchLaterButton(isAdded) {
  const btn = document.getElementById("watchLaterBtn");
  if (!btn) return;
  const { t } = getTextResource();

  if (isAdded) {
    btn.classList.add("active");
    btn.innerHTML = `
      <span class="watchlater-icon">
        ${bookmarkFilled}
      </span>
      ${t.added}
    `;
  } else {
    btn.classList.remove("active");
    btn.innerHTML = `
      <span class="watchlater-icon">
        ${bookmarkOutline}
      </span>
      ${t.watchLater}
    `;
  }
  // スタイルはCSS (.detail-watchlater-btn) に任せるため、インラインスタイルリセット
  btn.style.backgroundColor = "";
  btn.style.color = "";
  btn.style.borderColor = "";
}

async function toggleWatchLater(movie, currentStatus) {
  const endpoint = currentStatus ? "api/remove_watch_later.php" : "api/add_watch_later.php";

  // add時は映画情報を送信（DB登録用）
  const bodyData = {
    movie_id: movie.id,
    title: movie.title,
    poster_path: movie.poster_path,
    release_date: movie.release_date
  };

  try {
    // 楽観的UI更新 (先にボタンスタイルを変えてしまう)
    updateWatchLaterButton(!currentStatus);

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyData)
    });
    const data = await res.json();

    if (data.success) {
      // 成功したらハンドラを更新して完了
      const btn = document.getElementById("watchLaterBtn");
      btn.onclick = () => toggleWatchLater(movie, !currentStatus);
    } else {
      // 失敗したら元に戻す
      updateWatchLaterButton(currentStatus);
      alert("エラー: " + data.message);
    }
  } catch (e) {
    updateWatchLaterButton(currentStatus); // Revert
    alert("通信エラーが発生しました");
  }
}

// レビュー一覧ポップアップ初期化
function setupReviewsListPopup(movie) {
  if (document.getElementById("reviewsListPopup")) return;
  const { t } = getTextResource();

  const html = `
    <div id="reviewsListPopup" class="review-popup-overlay">
      <div class="review-popup-content">
        <div class="review-popup-header">
           <h2>${t.reviewsTitle} <span id="reviewCount" class="count-badge">0</span></h2>
           <button class="review-popup-close" id="closeReviewsList">×</button>
        </div>
        
        <div class="review-popup-actions">
           <button id="writeReviewBtn" class="btn-write-review">${t.writeReview}</button>
        </div>

        <div id="reviewsList" class="reviews-list-scroll">
           <!-- レビューリスト -->
           <p class="no-reviews">${t.loading}</p>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', html);

  // 閉じるイベント
  const popup = document.getElementById("reviewsListPopup");
  const closeBtn = document.getElementById("closeReviewsList");

  const closeFunc = () => popup.classList.remove("active");

  if (closeBtn) closeBtn.onclick = closeFunc;
  if (popup) {
    popup.onclick = (e) => {
      if (e.target === popup) closeFunc();
    };
  }

  // 投稿ボタン (ここで設定)
  const writeBtn = document.getElementById("writeReviewBtn");
  if (writeBtn) {
    writeBtn.onclick = () => {
      // リストポップアップを閉じて投稿モーダルを開くかどうか
      // ユーザー体験的にはリスト開いたまま投稿モーダルが上に来るのが良さそう (Twitterのリプ欄から投稿みたいな)
      openReviewModal(movie);
    };
  }
}

// --- Review System Logic (投稿モーダル) ---
function setupReviewSystem(movie) {
  // Inject Modal if not exists
  if (!document.getElementById("reviewModal")) {
    const { t } = getTextResource();
    const modalHTML = `
        <div id="reviewModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>${t.reviewTitle}</h2>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label>${t.ratingLabel}</label>
                        <div class="rating-input star-rating" id="starRating"> <!-- class追加 -->
                            <span data-val="1">★</span>
                            <span data-val="2">★</span>
                            <span data-val="3">★</span>
                            <span data-val="4">★</span>
                            <span data-val="5">★</span>
                            <span data-val="6">★</span>
                            <span data-val="7">★</span>
                            <span data-val="8">★</span>
                            <span data-val="9">★</span>
                            <span data-val="10">★</span>
                        </div>
                        <input type="hidden" id="reviewRating" value="0">
                        <input type="hidden" id="editReviewId" value="">
                    </div>
                    <div class="form-group">
                        <label>${t.commentLabel}</label>
                        <textarea id="reviewContent" class="cyber-textarea" placeholder="${t.commentPlace}"></textarea>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-cancel" id="closeReviewModal">${t.cancel}</button>
                    <button class="btn-submit" id="submitReviewBtn">${t.update}</button>
                </div>
            </div>
        </div>`;
    document.body.insertAdjacentHTML('beforeend', modalHTML);

    // Star Rating Logic (Delegation)
    const ratingContainer = document.getElementById("starRating");
    if (ratingContainer) {
      // Click handling
      ratingContainer.addEventListener("click", (e) => {
        if (e.target.tagName === 'SPAN') {
          const val = parseInt(e.target.dataset.val, 10);
          document.getElementById("reviewRating").value = val;
          updateStars(val);
        }
      });

      // Hover handling for preview
      ratingContainer.addEventListener("mouseover", (e) => {
        if (e.target.tagName === 'SPAN') {
          const val = parseInt(e.target.dataset.val, 10);
          previewStars(val);
        }
      });

      // Reset on mouse leave
      ratingContainer.addEventListener("mouseleave", () => {
        const currentVal = parseInt(document.getElementById("reviewRating").value, 10) || 0;
        updateStars(currentVal);
      });
    }

    // Close Logic
    document.getElementById("closeReviewModal").addEventListener("click", closeReviewModal);
    document.getElementById("reviewModal").addEventListener("click", (e) => {
      if (e.target.id === "reviewModal") closeReviewModal();
    });

    // Submit Logic
    document.getElementById("submitReviewBtn").addEventListener("click", () => submitReview(movie));
  }
}

function updateStars(val) {
  const stars = document.querySelectorAll("#starRating span");
  stars.forEach(s => {
    const starVal = parseInt(s.dataset.val, 10);
    if (starVal <= val) s.classList.add("active");
    else s.classList.remove("active");
  });
}

function previewStars(val) {
  const stars = document.querySelectorAll("#starRating span");
  stars.forEach(s => {
    const starVal = parseInt(s.dataset.val, 10);
    if (starVal <= val) s.classList.add("active");
    else s.classList.remove("active");
  });
}


function closeReviewModal() {
  const modal = document.getElementById("reviewModal");
  if (modal) modal.classList.remove("active");
}

async function openReviewModal(movie) {
  // Check Login use check_status or similar, or just try to get user review for auth check
  try {
    const res = await fetch(`api/get_user_review.php?movie_id=${movie.id}`);
    const data = await res.json();

    if (!data.logged_in) {
      const { t } = getTextResource();
      if (confirm(t.voteLoginConfirm)) { // Use same message as vote
        const currentUrl = encodeURIComponent(window.location.href);
        location.href = `login_register.php?redirect=${currentUrl}`;
      }
      return;
    }

    // Logged in -> Show Modal for NEW review
    const modal = document.getElementById("reviewModal");
    const ratingInput = document.getElementById("reviewRating");
    const contentInput = document.getElementById("reviewContent");
    const editIdInput = document.getElementById("editReviewId");

    // Reset Form for New Entry
    ratingInput.value = 0;
    contentInput.value = "";
    if (editIdInput) editIdInput.value = ""; // Clear ID
    updateStars(0);

    // タイトルを「REVIEW」に戻す（編集時は書き換わってるかもしれないので）
    const { t } = getTextResource();
    const title = modal.querySelector(".modal-header h2");
    if (title) title.innerText = t.reviewTitle;

    modal.classList.add("active");

  } catch (e) {
    console.error(e);
    alert("エラーが発生しました");
  }
}

// 編集用モーダル
function openEditModal(reviewId) {
  const modal = document.getElementById("reviewModal");
  if (!modal) return;

  const review = currentReviewsData.find(r => r.review_id == reviewId);
  if (!review) return;

  const ratingInput = document.getElementById("reviewRating");
  const contentInput = document.getElementById("reviewContent");
  const editIdInput = document.getElementById("editReviewId");

  if (editIdInput) editIdInput.value = review.review_id;
  ratingInput.value = review.rating;
  contentInput.value = review.content;
  updateStars(review.rating);

  // タイトル変更
  const { t } = getTextResource();
  const title = modal.querySelector(".modal-header h2");
  if (title) title.innerText = t.editReviewTitle;

  modal.classList.add("active");
}

// --- TMDb Integration Logic ---
let tmdbSessionId = null;

async function getGuestSessionId() {
  if (tmdbSessionId) return tmdbSessionId;
  try {
    const res = await fetch(`${BASE_URL}/authentication/guest_session/new?api_key=${API_KEY}`);
    const data = await res.json();
    if (data.success) {
      tmdbSessionId = data.guest_session_id;
      return tmdbSessionId;
    }
  } catch (e) { console.warn("TMDb Session Error", e); }
  return null;
}

async function postTmdbRating(movieId, rating) {
  const sessionId = await getGuestSessionId();
  if (!sessionId) return;

  try {
    await fetch(`${BASE_URL}/movie/${movieId}/rating?api_key=${API_KEY}&guest_session_id=${sessionId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json;charset=utf-8" },
      body: JSON.stringify({ value: Number(rating) })
    });
    console.log("Rated on TMDb:", rating);
  } catch (e) { console.warn("TMDb Rating Error", e); }
}

async function submitReview(movie) {
  const rating = document.getElementById("reviewRating").value;
  const content = document.getElementById("reviewContent").value;
  const editId = document.getElementById("editReviewId") ? document.getElementById("editReviewId").value : "";
  const { t } = getTextResource();

  if (rating == 0) {
    alert(t.ratingReq);
    return;
  }
  if (!content.trim()) {
    alert(t.commentReq);
    return;
  }

  // 新規か更新かで分岐
  let endpoint = "api/submit_review.php";
  let bodyData = {
    movie_id: movie.id,
    rating: rating,
    content: content
  };

  if (editId) {
    endpoint = "api/update_review.php";
    bodyData = {
      review_id: editId,
      rating: rating,
      content: content
    };
  }

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyData)
    });
    const data = await res.json();

    if (data.success) {
      // TMDbにも評価を送信 (連動)
      await postTmdbRating(movie.id, rating);

      alert(editId ? t.updateSuccess : t.postSuccess);
      closeReviewModal();

      // レビュー一覧を再読み込み
      loadReviews(movie.id);
    } else {
      alert(t.error + ": " + data.message);
    }
  } catch (e) {
    console.error(e);
    alert(t.commError);
  }
}

loadMovieDetail();

//追加
// ジャンル名変換関数
function changename(name) {
  const mapping = {
    'サイエンスフィクション': 'SF',
    '西洋': '西部劇',
    '履歴': '歴史',
    '謎': 'ミステリー'
  };
  return mapping[name] || name;
}

// Expose functions to global scope for HTML onclick
window.toggleReviewVote = toggleReviewVote;
window.toggleReviewMenu = toggleReviewMenu;
window.openEditModal = openEditModal;
window.confirmDeleteReview = confirmDeleteReview;

