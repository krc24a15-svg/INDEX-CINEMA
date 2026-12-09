<?php
include 'db.php';

if (!isset($_SESSION['user'])) {
    header('Location: login_register.php');
    exit;
}

// 最新情報を取得
$uid = $_SESSION['user']['user_id'] ?? $_SESSION['user']['id'];
$stmt = $pdo->prepare("SELECT * FROM users WHERE user_id = ?");
$stmt->execute([$uid]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$user) {
    session_destroy();
    header('Location: login_register.php');
    exit;
}
?>
<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>アカウント情報 - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/intro.css">
    <link rel="stylesheet" href="css/profile.css?v=<?= filemtime(__DIR__ . '/css/profile.css') ?>">
    <!-- 共通: アイコン / ユーザーメニュー / ヘッダー -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="css/user_dropdown.css?v=<?= filemtime(__DIR__ . '/css/user_dropdown.css') ?>">
    <link rel="stylesheet" href="css/header.css?v=<?= filemtime(__DIR__ . '/css/header.css') ?>">
</head>
<body class="page-profile cyberpunk-bg">
    <!-- 背景用エリア -->
    <div id="intro-bg-area" style="position: fixed; z-index: -2;"></div>
    <div class="intro-overlay" style="position: fixed; z-index: -1;"></div>

    <h1 id="pageTitle" class="neon-title" style="margin-top: 100px; padding-left: 20px; position:relative; z-index:10;">ACCOUNT INFO</h1>

    <div class="profile-container">
        <div class="profile-header">
            <?php 
            $avatar = $user['avatar_path'] ? $user['avatar_path'] : 'images/default_avatar.png';
            // もし画像がなければデフォルトを表示（images/default_avatar.png があると仮定、なければプレースホルダー）
            // アップロード画像のパスは uploads/ などを想定
            ?>
            <img src="<?= htmlspecialchars($avatar) ?>" alt="Avatar" class="profile-avatar-large" onerror="this.src='https://ui-avatars.com/api/?name=<?= urlencode($user['username']) ?>&background=0D8ABC&color=fff&size=128'">
            
            <div class="profile-names">
                <h2><?= htmlspecialchars($user['nickname'] ?? 'NO NAME') ?></h2>
                <p>@<?= htmlspecialchars($user['username']) ?></p>
            </div>
        </div>

        <div class="profile-section">
            <div class="profile-label">Bio</div>
            <div class="profile-value"><?= nl2br(htmlspecialchars($user['bio'] ?? 'Not set yet.')) ?></div>
        </div>

        <div class="profile-section">
            <div class="profile-label">Joined Date</div>
            <div class="profile-value"><?= htmlspecialchars($user['created_at'] ?? 'Unknown') ?></div>
        </div>

        <div class="action-buttons">
            <a href="profile_edit.php" class="btn-edit">Edit Profile</a>
            <a href="account_delete.php" class="btn-delete">Delete Account</a>
        </div>
    </div>

    <script src="js/common.js"></script>
    <script src="js/intro.js"></script>
</body>
</html>
