<?php
include 'db.php';

if (!isset($_SESSION['user'])) {
    header('Location: login_register.php');
    exit;
}

// ユーザー情報取得
$uid = $_SESSION['user']['user_id'] ?? $_SESSION['user']['id'];
$stmt = $pdo->prepare("SELECT * FROM users WHERE user_id = ?");
$stmt->execute([$uid]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

$errors = [];
$success_msg = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $nickname = trim($_POST['nickname'] ?? '');
    $bio = trim($_POST['bio'] ?? '');
    
    // バリデーション
    if (mb_strlen($nickname) > 50) {
        $errors[] = "ニックネームは50文字以内で入力してください。";
    }
    
    // 画像アップロード処理
    $avatar_path = $user['avatar_path']; // 既存のパス
    if (isset($_FILES['avatar']) && $_FILES['avatar']['error'] === UPLOAD_ERR_OK) {
        $uploadDir = 'uploads/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }

        $fileTmpPath = $_FILES['avatar']['tmp_name'];
        $fileName = $_FILES['avatar']['name'];
        $fileSize = $_FILES['avatar']['size'];
        $fileType = $_FILES['avatar']['type'];
        
        $fileNameCmps = explode(".", $fileName);
        $fileExtension = strtolower(end($fileNameCmps));
        
        // 許可する拡張子
        $allowedfileExtensions = array('jpg', 'gif', 'png', 'jpeg', 'webp');
        if (in_array($fileExtension, $allowedfileExtensions)) {
            // ユニークなファイル名を生成
            $newFileName = md5(time() . $fileName) . '.' . $fileExtension;
            $dest_path = $uploadDir . $newFileName;
            
            if(move_uploaded_file($fileTmpPath, $dest_path)) {
                $avatar_path = $dest_path;
            } else {
                $errors[] = "画像のアップロードに失敗しました。";
            }
        } else {
            $errors[] = "許可されていないファイル形式です。jpg, png, gif, webpのみアップロード可能です。";
        }
    }

    if (empty($errors)) {
        try {
            $updateStmt = $pdo->prepare("UPDATE users SET nickname = ?, bio = ?, avatar_path = ? WHERE user_id = ?");
            $updateStmt->execute([$nickname, $bio, $avatar_path, $user['user_id']]);
            
            // セッション情報も更新（必要であれば）
            $_SESSION['user']['nickname'] = $nickname;
            
            $success_msg = "プロフィールを更新しました。";
            // 最新情報を再取得
            $stmt->execute([$user['user_id']]);
            $user = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // リダイレクト（F5アタック防止）
            header("Location: profile.php");
            exit;

        } catch (PDOException $e) {
            $errors[] = "データベースエラー: " . $e->getMessage();
        }
    }
}
?>
<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>アカウント編集 - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/intro.css">
    <style>
        .edit-container {
            max-width: 600px;
            margin: 120px auto 50px;
            padding: 40px;
            background: rgba(10, 16, 30, 0.9);
            border: 1px solid var(--neon-blue);
            box-shadow: 0 0 20px rgba(0, 243, 255, 0.1);
            clip-path: polygon(20px 0, 100% 0, 100% calc(100% - 20px), calc(100% - 20px) 100%, 0 100%, 0 20px);
            position: relative;
            z-index: 10;
        }

        .form-group {
            margin-bottom: 25px;
        }

        .form-group label {
            display: block;
            margin-bottom: 10px;
            color: var(--neon-blue);
            font-family: var(--font-display);
            font-size: 0.9rem;
        }

        .form-group input[type="text"],
        .form-group textarea {
            width: 100%;
            padding: 12px;
            background: rgba(0, 0, 0, 0.5);
            border: 1px solid #334155;
            color: #fff;
            border-radius: 4px;
            font-family: var(--font-body);
            font-size: 1rem;
            transition: 0.3s;
        }

        .form-group input[type="text"]:focus,
        .form-group textarea:focus {
            border-color: var(--neon-pink);
            box-shadow: 0 0 10px rgba(255, 0, 255, 0.2);
            outline: none;
        }

        .form-group textarea {
            height: 120px;
            resize: vertical;
        }

        .avatar-preview {
            width: 100px;
            height: 100px;
            border-radius: 50%;
            object-fit: cover;
            border: 2px solid var(--neon-blue);
            margin-bottom: 15px;
            display: block;
        }

        /* カスタムファイルアップロード */
        .file-input-wrapper {
            position: relative;
            margin-top: 10px;
        }
        
        .file-input-label {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 10px 20px;
            background: rgba(0, 243, 255, 0.1);
            border: 1px dashed var(--neon-blue);
            color: var(--neon-blue);
            border-radius: 4px;
            cursor: pointer;
            transition: all 0.3s;
            font-size: 0.9rem;
            width: 100%;
        }

        .file-input-label:hover {
            background: rgba(0, 243, 255, 0.2);
            box-shadow: 0 0 10px rgba(0, 243, 255, 0.2);
        }

        .file-input-label svg {
            width: 20px;
            height: 20px;
            margin-right: 10px;
            fill: currentColor;
        }

        .file-input-hidden {
            position: absolute;
            left: 0;
            top: 0;
            opacity: 0;
            width: 100%;
            height: 100%;
            cursor: pointer;
        }
        
        .file-name-display {
            margin-top: 8px;
            font-size: 0.85rem;
            color: #ccc;
            text-align: center;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .btn-save {
            width: 100%;
            padding: 15px;
            background: rgba(0, 243, 255, 0.1);
            color: var(--neon-blue);
            border: 1px solid var(--neon-blue);
            font-size: 1.1rem;
            font-weight: bold;
            cursor: pointer;
            transition: 0.3s;
            text-transform: uppercase;
            font-family: var(--font-display);
            letter-spacing: 2px;
        }

        .btn-save:hover {
            background: var(--neon-blue);
            color: #000;
            box-shadow: 0 0 20px var(--neon-blue);
        }

        .error-msg {
            color: var(--neon-red);
            margin-bottom: 20px;
            text-align: center;
        }
        
        .success-msg {
            color: var(--neon-green);
            margin-bottom: 20px;
            text-align: center;
        }

        /* ログインユーザーでまだプロフィールがない場合のためのメッセージ */
        .welcome-msg {
            text-align: center;
            margin-bottom: 30px;
            color: #fff;
        }
    </style>
</head>
<body class="page-profile-edit cyberpunk-bg">
    <!-- 背景用エリア -->
    <div id="intro-bg-area" style="position: fixed; z-index: -2;"></div>
    <div class="intro-overlay" style="position: fixed; z-index: -1;"></div>

    <h1 id="pageTitle" class="neon-title" style="margin-top: 100px; padding-left: 20px; position:relative; z-index:10;">EDIT PROFILE</h1>

    <div class="edit-container">
        <?php if (empty($user['nickname'])): ?>
            <div class="welcome-msg">
                <h3>Welcome, <?= htmlspecialchars($user['username']) ?>!</h3>
                <p>まずはプロフィールを設定してください。</p>
            </div>
        <?php endif; ?>

        <?php if (!empty($errors)): ?>
            <div class="error-msg">
                <?php foreach ($errors as $e) echo htmlspecialchars($e) . "<br>"; ?>
            </div>
        <?php endif; ?>

        <?php if ($success_msg): ?>
            <div class="success-msg"><?= htmlspecialchars($success_msg) ?></div>
        <?php endif; ?>

        <form method="POST" enctype="multipart/form-data">
            <div class="form-group">
                <label>AVATAR IMAGE</label>
                <?php $avatar = $user['avatar_path'] ? $user['avatar_path'] : 'https://ui-avatars.com/api/?name='.urlencode($user['username']).'&background=0D8ABC&color=fff&size=128'; ?>
                <img src="<?= htmlspecialchars($avatar) ?>" alt="Current Avatar" class="avatar-preview" id="avatarPreview">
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
                <input type="text" name="nickname" value="<?= htmlspecialchars($user['nickname'] ?? '') ?>" placeholder="表示名を入力してください">
            </div>

            <div class="form-group">
                <label>BIO (自己紹介)</label>
                <textarea name="bio" placeholder="自己紹介を入力してください"><?= htmlspecialchars($user['bio'] ?? '') ?></textarea>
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

    <script src="js/common.js"></script>
    <script src="js/intro.js"></script>
</body>
</html>
