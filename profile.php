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
    <style>
        .profile-container {
            max-width: 800px;
            margin: 120px auto 50px;
            padding: 40px;
            background: rgba(10, 16, 30, 0.8);
            border: 1px solid var(--neon-blue);
            backdrop-filter: blur(10px);
            position: relative;
            z-index: 10;
            box-shadow: 0 0 20px rgba(0, 243, 255, 0.1);
            clip-path: polygon(20px 0, 100% 0, 100% calc(100% - 20px), calc(100% - 20px) 100%, 0 100%, 0 20px);
        }
        
        .profile-header {
            display: flex;
            gap: 30px;
            align-items: center;
            border-bottom: 1px solid rgba(255, 255, 255, 0.1);
            padding-bottom: 30px;
            margin-bottom: 30px;
        }

        .profile-avatar-large {
            width: 120px;
            height: 120px;
            border-radius: 50%;
            border: 2px solid var(--neon-blue);
            object-fit: cover;
            box-shadow: 0 0 15px var(--neon-blue);
            background: #000;
        }

        .profile-names h2 {
            margin: 0;
            font-size: 2rem;
            color: #fff;
            text-shadow: 0 0 10px var(--neon-blue);
        }

        .profile-names p {
            margin: 5px 0 0;
            color: #94a3b8;
            font-family: var(--font-display);
        }

        .profile-section {
            margin-bottom: 20px;
        }

        .profile-label {
            color: var(--neon-purple);
            font-size: 0.9rem;
            margin-bottom: 5px;
            font-family: var(--font-display);
            text-transform: uppercase;
        }

        .profile-value {
            color: #e2e8f0;
            font-size: 1.1rem;
            white-space: pre-wrap;
        }

        .action-buttons {
            margin-top: 40px;
            display: flex;
            gap: 20px;
        }

        .btn-edit {
            padding: 10px 30px;
            background: rgba(0, 243, 255, 0.1);
            color: var(--neon-blue);
            border: 1px solid var(--neon-blue);
            text-decoration: none;
            font-weight: bold;
            transition: 0.3s;
            text-transform: uppercase;
            letter-spacing: 1px;
            cursor: pointer;
        }

        .btn-edit:hover {
            background: var(--neon-blue);
            color: #000;
            box-shadow: 0 0 20px var(--neon-blue);
        }
        
        .btn-delete {
            padding: 10px 30px;
            background: rgba(255, 0, 60, 0.1);
            color: var(--neon-red);
            border: 1px solid var(--neon-red);
            text-decoration: none;
            font-weight: bold;
            transition: 0.3s;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin-left: auto;
        }

        .btn-delete:hover {
            background: var(--neon-red);
            color: #fff;
            box-shadow: 0 0 20px var(--neon-red);
        }
    </style>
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
