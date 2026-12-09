<?php
require_once __DIR__ . '/includes/bootstrap.php';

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
<?php
$pageTitle = 'アカウント情報';
$pageCss   = ['intro', 'profile'];
$bodyClass = 'page-profile cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>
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

<?php require __DIR__ . '/partials/footer.php'; ?>
    <script src="<?= h(asset('js/intro.js')) ?>"></script>
</body>
</html>
