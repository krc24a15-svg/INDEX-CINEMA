<!DOCTYPE html>
<html lang="ja">

<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>公開年別映画 - INDEXCINEMA</title>
    <link rel="stylesheet" href="css/style.css?v=<?= time() ?>">
    <link rel="stylesheet" href="css/search.css">
    <link rel="stylesheet" href="css/watch_guide.css?v=<?= time() ?>">
    <style>
        .filter-container {
            padding: 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 30px;
            flex-wrap: wrap;
            background: rgba(0, 0, 0, 0.4);
            border-bottom: 1px solid rgba(0, 243, 255, 0.2);
            backdrop-filter: blur(5px);
            margin-bottom: 30px;
        }

        /* ラベルのスタイル */
        #yearSelectContainer label {
            font-family: 'Courier New', Courier, monospace;
            color: #00f3ff;
            font-weight: bold;
            font-size: 1.1rem;
            text-shadow: 0 0 5px rgba(0, 243, 255, 0.5);
            letter-spacing: 1px;
            margin-right: 10px;
        }

        /* セレクトボックスのコンテナ */
        #yearSelectContainer {
            display: flex;
            align-items: center;
        }

        /* サイバーパンクセレクトボックス */
        .year-select {
            appearance: none;
            -webkit-appearance: none;
            -moz-appearance: none;
            background-color: rgba(0, 10, 20, 0.8);
            color: #fff;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            font-size: 1.2rem;
            padding: 10px 40px 10px 15px;
            border: 1px solid #00f3ff;
            border-radius: 4px; /* 少し角丸 */
            cursor: pointer;
            box-shadow: 0 0 10px rgba(0, 243, 255, 0.2), inset 0 0 20px rgba(0, 243, 255, 0.1);
            transition: all 0.3s ease;
            
            /* カスタム矢印 (SVG) */
            background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%2300f3ff'%3e%3cpath d='M7 10l5 5 5-5z'/%3e%3c/svg%3e");
            background-repeat: no-repeat;
            background-position: right 10px center;
            background-size: 20px;
        }

        .year-select:hover {
            box-shadow: 0 0 15px rgba(0, 243, 255, 0.5), inset 0 0 30px rgba(0, 243, 255, 0.2);
            background-color: rgba(0, 20, 40, 0.9);
        }

        .year-select:focus {
            outline: none;
            border-color: #ff00ff;
            box-shadow: 0 0 15px rgba(255, 0, 255, 0.5);
            color: #ff00ff;
            /* 矢印の色も変えたい場合はSVGを埋め込むしかないが、ここでは簡易的に */
        }

        /* オプションのスタイル (ブラウザ依存だが、背景色は効くことが多い) */
        .year-select option {
            background-color: #050a14;
            color: #fff;
        }

        /* 地域のタブボタンスタイルも少し調整 */
        .sub-tab-btn {
            background: transparent;
            border: 1px solid #444;
            color: #aaa;
            padding: 8px 16px;
            border-radius: 4px;
            cursor: pointer;
            transition: 0.3s;
            font-size: 0.95rem;
        }
        .sub-tab-btn:hover {
            border-color: #fff;
            color: #fff;
        }
        .sub-tab-btn.active {
            background: rgba(0, 243, 255, 0.1);
            border-color: #00f3ff;
            color: #00f3ff;
            box-shadow: 0 0 10px rgba(0, 243, 255, 0.3);
            font-weight: bold;
        }
    </style>
</head>

<body class="cyberpunk-bg">

    <h1 id="pageTitle" class="neon-title" style="text-align:center; padding-left:0; display:block;">📅 <span id="text-pageTitle">公開年別映画</span></h1>

    <!-- フィルタコントロール -->
    <div class="filter-container">
        <!-- 年選択 -->
        <div id="yearSelectContainer">
            <label for="yearSelect"><span id="label-yearSelect">年を選択:</span></label>
            <select id="yearSelect" class="year-select"></select>
        </div>

        <!-- 地域切り替え (共通) -->
        <div class="sub-tabs-container" style="margin-bottom:0;">
            <button class="sub-tab-btn active" data-region="jp">🗾 <span id="tab-jp">日本 (JP)</span></button>
        <button class="sub-tab-btn" data-region="world">🌍 <span id="tab-world">海外 (World)</span></button>
        </div>
    </div>

    <div id="movieList" class="movie-grid"></div>
    <div id="pagination" class="pagination"></div>

    <script src="js/common.js"></script>
    <script src="js/year.js?v=<?= time() ?>"></script>
</body>

</html>