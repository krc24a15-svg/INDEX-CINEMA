<?php
require_once __DIR__ . '/includes/bootstrap.php';
require_once __DIR__ . '/includes/avatar.php';

if (!$currentUser) {
    header('Location: login_register.php');
    exit;
}
$user = $currentUser;

const NICKNAME_MAX_LENGTH = 50;
const BIO_MAX_LENGTH      = 500;

$errors = [];
$success_msg = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $nickname = trim($_POST['nickname'] ?? '');
    $bio = trim($_POST['bio'] ?? '');

    if (!csrf_is_valid($_POST['csrf_token'] ?? null)) {
        $errors[] = t('form.expired');
    }
    if ($nickname === '') {
        $errors[] = t('profile.errNickname');
    } elseif (mb_strlen($nickname) > NICKNAME_MAX_LENGTH) {
        $errors[] = sprintf(t('profile.errNicknameLength'), NICKNAME_MAX_LENGTH);
    }
    if (mb_strlen($bio) > BIO_MAX_LENGTH) {
        $errors[] = sprintf(t('profile.errBioLength'), BIO_MAX_LENGTH);
    }

    // 画像アップロード（選ばれたときだけ）
    $avatar_path = $user['avatar_path'];
    $uploadedAvatar = null;
    if (empty($errors) && ($_FILES['avatar']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
        [$uploadedAvatar, $uploadError] = save_avatar_upload($_FILES['avatar']);
        if ($uploadError) {
            $errors[] = $uploadError;
        } else {
            $avatar_path = $uploadedAvatar;
        }
    }

    if (empty($errors)) {
        try {
            $updateStmt = $pdo->prepare('UPDATE users SET nickname = ?, bio = ?, avatar_path = ? WHERE user_id = ?');
            $updateStmt->execute([$nickname, $bio, $avatar_path, $user['user_id']]);
            if ($uploadedAvatar) {
                delete_avatar_file($user['avatar_path']); // 古い画像を消す
            }
            header('Location: profile.php'); // 再読み込みで二重送信しないようリダイレクト
            exit;
        } catch (PDOException $e) {
            error_log('profile update failed: ' . $e->getMessage());
            delete_avatar_file($uploadedAvatar);
            $errors[] = t('profile.errSave');
        }
    }
    // エラー時は入力内容を画面に残す
    $user['nickname'] = $nickname;
    $user['bio'] = $bio;
}
?>
<?php
$pageTitle = t('user.edit');
$pageCss   = ['intro', 'profile_edit'];
$pageJs    = ['simple-pages'];
$bodyClass = 'page-profile-edit cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>
    <!-- 背景：映画の場面写真が3秒ごとに切り替わる（js/components/poster-background.js） -->
    <div id="poster-slideshow" class="poster-slideshow crossfade"></div>

    <h1 id="pageTitle" data-tag="EDIT PROFILE" class="neon-title account-title"><?= h(t('user.edit')) ?></h1>

    <div class="edit-container">
        <?php if (!empty($user['nickname'])): ?>
            <a href="profile.php" class="back-link">← <?= h(t('account.back')) ?></a>
        <?php endif; ?>
        <?php if (empty($user['nickname'])): ?>
            <div class="welcome-msg">
                <h3><?= h(sprintf(t('account.welcome'), $user['username'])) ?></h3>
                <p><?= h(t('account.firstSetup')) ?></p>
            </div>
        <?php endif; ?>

        <?php if (!empty($errors)): ?>
            <div class="error-msg">
                <?php foreach ($errors as $e) echo h($e) . "<br>"; ?>
            </div>
        <?php endif; ?>

        <?php if ($success_msg): ?>
            <div class="success-msg"><?= h($success_msg) ?></div>
        <?php endif; ?>

        <form method="POST" enctype="multipart/form-data">
            <?= csrf_field() ?>
            <div class="form-group">
                <label><?= h(t('account.avatar')) ?></label>
                <img src="<?= h(avatar_url($user['avatar_path'], $user['user_id'])) ?>" alt="Current Avatar" class="avatar-preview" id="avatarPreview" data-fallback="<?= h(default_avatar($user['user_id'])) ?>">
                <div class="file-input-wrapper">
                    <label class="file-input-label">
                        <svg viewBox="0 0 24 24"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/></svg>
                        <?= h(t('account.chooseImage')) ?>
                        <input type="file" name="avatar" class="file-input-hidden" accept="image/*">
                    </label>
                    <div id="fileNameDisplay" class="file-name-display"><?= h(t('account.noFile')) ?></div>
                </div>
            </div>

            <div class="form-group">
                <label for="nickname"><?= h(t('account.nickname')) ?></label>
                <input type="text" id="nickname" name="nickname" value="<?= h($user['nickname'] ?? '') ?>" placeholder="<?= h(t('account.nicknamePlaceholder')) ?>">
            </div>

            <div class="form-group">
                <label for="bio"><?= h(t('account.bio')) ?></label>
                <textarea id="bio" name="bio" placeholder="<?= h(t('account.bioPlaceholder')) ?>"><?= h($user['bio'] ?? '') ?></textarea>
            </div>

            <button type="submit" class="btn-save"><?= h(t('account.save')) ?></button>
        </form>
    </div>


<?php require __DIR__ . '/partials/footer.php'; ?>
</body>
</html>
