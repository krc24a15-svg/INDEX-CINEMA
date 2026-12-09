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
        $errors[] = '画面の有効期限が切れました。もう一度お試しください。';
    }
    if ($nickname === '') {
        $errors[] = 'ニックネームを入力してください。';
    } elseif (mb_strlen($nickname) > NICKNAME_MAX_LENGTH) {
        $errors[] = 'ニックネームは' . NICKNAME_MAX_LENGTH . '文字以内で入力してください。';
    }
    if (mb_strlen($bio) > BIO_MAX_LENGTH) {
        $errors[] = '自己紹介は' . BIO_MAX_LENGTH . '文字以内で入力してください。';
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
            $errors[] = 'プロフィールの更新に失敗しました。';
        }
    }
    // エラー時は入力内容を画面に残す
    $user['nickname'] = $nickname;
    $user['bio'] = $bio;
}
?>
<?php
$pageTitle = 'アカウント編集';
$pageCss   = ['intro', 'profile_edit'];
$bodyClass = 'page-profile-edit cyberpunk-bg';
require __DIR__ . '/partials/head.php';
require __DIR__ . '/partials/header.php';
?>
    <!-- 背景用エリア -->
    <div id="intro-bg-area" style="position: fixed; z-index: -2;"></div>
    <div class="intro-overlay" style="position: fixed; z-index: -1;"></div>

    <h1 id="pageTitle" class="neon-title" style="margin-top: 100px; padding-left: 20px; position:relative; z-index:10;">EDIT PROFILE</h1>

    <div class="edit-container">
        <?php if (empty($user['nickname'])): ?>
            <div class="welcome-msg">
                <h3>Welcome, <?= h($user['username']) ?>!</h3>
                <p>まずはプロフィールを設定してください。</p>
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
                <label>AVATAR IMAGE</label>
                <?php $avatar = $user['avatar_path'] ? $user['avatar_path'] : 'https://ui-avatars.com/api/?name='.urlencode($user['username']).'&background=0D8ABC&color=fff&size=128'; ?>
                <img src="<?= h($avatar) ?>" alt="Current Avatar" class="avatar-preview" id="avatarPreview">
                <div class="file-input-wrapper">
                    <label class="file-input-label">
                        <svg viewBox="0 0 24 24"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/></svg>
                        画像を選択 (またはドラッグ＆ドロップ)
                        <input type="file" name="avatar" class="file-input-hidden" accept="image/*" onchange="previewImage(this)">
                    </label>
                    <div id="fileNameDisplay" class="file-name-display">ファイルが選択されていません</div>
                </div>
            </div>

            <div class="form-group">
                <label>NICKNAME (表示名)</label>
                <input type="text" name="nickname" value="<?= h($user['nickname'] ?? '') ?>" placeholder="表示名を入力してください">
            </div>

            <div class="form-group">
                <label>BIO (自己紹介)</label>
                <textarea name="bio" placeholder="自己紹介を入力してください"><?= h($user['bio'] ?? '') ?></textarea>
            </div>

            <button type="submit" class="btn-save">SAVE CHANGES</button>
        </form>
    </div>

    <script>
        function previewImage(input) {
            if (input.files && input.files[0]) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    document.getElementById('avatarPreview').src = e.target.result;
                }
                reader.readAsDataURL(input.files[0]);
                
                // ファイル名表示
                document.getElementById('fileNameDisplay').innerText = input.files[0].name;
            }
        }
    </script>

<?php require __DIR__ . '/partials/footer.php'; ?>
    <script src="<?= h(asset('js/intro.js')) ?>"></script>
</body>
</html>
