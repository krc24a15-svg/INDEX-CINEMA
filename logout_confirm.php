<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <title>ログアウト確認 - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/intro.css">
    <style>
        .confirm-box {
            max-width: 500px;
            margin: 150px auto;
            padding: 40px;
            background: rgba(10, 16, 30, 0.8);
            border: 1px solid var(--neon-blue);
            text-align: center;
            border-radius: 8px;
            box-shadow: 0 0 20px rgba(0, 243, 255, 0.1);
            backdrop-filter: blur(10px);
            animation: fadeIn 0.5s ease-out;
            position: relative;
            z-index: 10;
        }
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .confirm-box h2 {
            font-family: var(--font-display);
            color: #fff;
            margin-bottom: 30px;
            text-shadow: 0 0 10px var(--neon-blue);
            font-size: 1.8rem;
            letter-spacing: 2px;
        }
        .confirm-box p {
            color: #cbd5e1;
            margin-bottom: 40px;
            font-size: 1.1rem;
        }
        .btn-group {
            display: flex;
            justify-content: center;
            gap: 20px;
        }
        .btn-yes {
            background: rgba(255, 0, 85, 0.1);
            border: 1px solid #ff0055;
            color: #ff0055;
            box-shadow: 0 0 10px rgba(255, 0, 85, 0.2);
        }
        .btn-yes:hover {
            background: #ff0055;
            color: #fff;
            box-shadow: 0 0 20px #ff0055;
            transform: translateY(-2px);
        }
        .btn-cancel {
            background: rgba(0, 243, 255, 0.1);
            border: 1px solid var(--neon-blue);
            color: var(--neon-blue);
        }
        .btn-cancel:hover {
            background: var(--neon-blue);
            color: #000;
            box-shadow: 0 0 20px var(--neon-blue);
            transform: translateY(-2px);
        }
    </style>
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