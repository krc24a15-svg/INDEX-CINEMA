<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <title>ログアウト確認 - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/intro.css">
    <link rel="stylesheet" href="css/logout_confirm.css?v=<?= filemtime(__DIR__ . '/css/logout_confirm.css') ?>">
    <!-- 共通: アイコン / ユーザーメニュー / ヘッダー -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link rel="stylesheet" href="css/user_dropdown.css?v=<?= filemtime(__DIR__ . '/css/user_dropdown.css') ?>">
    <link rel="stylesheet" href="css/header.css?v=<?= filemtime(__DIR__ . '/css/header.css') ?>">
</head>
<body class="cyberpunk-bg">
    <!-- 背景用エリア -->
    <div id="intro-bg-area" style="position: fixed; z-index: -2;"></div>
    <div class="intro-overlay" style="position: fixed; z-index: -1;"></div>

    <div class="confirm-box">
        <h2>LOGOUT CONFIRMATION</h2>
        <p>本当にログアウトしますか？</p>
        <div class="btn-group">
            <button id="logoutBtn" class="btn btn-yes">はい、ログアウトします</button>
            <a href="javascript:history.back()" class="btn btn-cancel">キャンセル</a>
        </div>
    </div>

    <script src="js/common.js"></script>
    <script src="js/intro.js"></script>
    <script>
        document.getElementById('logoutBtn').addEventListener('click', async () => {
            const btn = document.getElementById('logoutBtn');
            btn.disabled = true;
            btn.textContent = '処理中...';
            
            try {
                const res = await fetch('api/logout.php');
                const data = await res.json();
                if (data.success) {
                    window.location.href = 'index.php';
                } else {
                    alert('ログアウトに失敗しました');
                    btn.disabled = false;
                    btn.textContent = 'はい、ログアウトします';
                }
            } catch (e) {
                console.error(e);
                // エラーでもトップへ
                window.location.href = 'index.php';
            }
        });
    </script>
</body>
</html>