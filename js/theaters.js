const theaterData = {
    // --- 北海道・東北 ---
    "北海道": {
        "札幌エリア": {
            "さ": ["札幌駅", "すすきの"],
            "か": ["琴似"],
            "は": ["ファクトリー"]
        },
        "その他": {
            "あ": ["旭川", "江別", "小樽"],
            "か": ["北見", "釧路"],
            "た": ["苫小牧"],
            "は": ["函館"],
            "ま": ["室蘭"],
            "わ": ["稚内"]
        }
    },
    "青森": {
        "主要エリア": {
            "あ": ["青森市"],
            "か": ["五所川原"],
            "た": ["つがる"],
            "は": ["八戸", "弘前"],
            "ま": ["むつ"]
        }
    },
    "岩手": {
        "主要エリア": {
            "あ": ["一関市"],
            "か": ["北上"],
            "ま": ["盛岡"]
        }
    },
    "宮城": {
        "仙台市内": {
            "あ": ["泉"],
            "か": ["勾当台"],
            "な": ["長町"],
            "さ": ["仙台市"] // User requested explicitly
        },
        "その他": {
            "あ": ["大崎", "石巻市", "大崎市"], // Merged. '石巻' is in 'い' below but user put '石巻市' in 'あ'. keeping user's choice.
            "い": ["石巻"],
            "な": ["名取", "名取市"],
            "ら": ["利府"],
            "た": ["富谷", "富谷市"],
            "さ": ["柴田郡"],
            "ま": ["宮城郡"]
        }
    },
    "秋田": {
        "主要エリア": {
            "あ": ["秋田市", "大館", "大館市"],
            "た": ["大仙市"],
            "な": ["能代市"]
        }
    },
    "山形": {
        "主要エリア": {
            "た": ["鶴岡", "天童", "天童市", "鶴岡市"],
            "や": ["山形市", "米沢", "米沢市"],
            "は": ["東根市"],
            "ま": ["三川町"]
        }
    },
    "福島": {
        "主要エリア": {
            "い": ["いわき"],
            "か": ["郡山"],
            "は": ["福島市"]
        }
    },

    // --- 関東 ---
    "東京": {
        "東京23区": {
            "あ": ["池袋", "恵比寿", "阿佐ヶ谷", "大泉", "飯田橋", "大塚", "お台場", "大森", "上野"],
            "か": ["銀座", "木場", "錦糸町", "亀有", "北千住", "菊川"],
            "さ": ["渋谷", "新宿", "下北沢", "神保町", "下高井戸", "水道橋", "品川"],
            "た": ["としまえん", "東武練馬", "高田馬場", "豊洲", "田端"],
            "な": ["西新井", "日本橋", "練馬"],
            "は": ["東中野", "二子玉川", "平和島", "船堀", "日比谷"],
            "ま": ["目黒"],
            "や": ["有楽町"],
            "ら": ["六本木"]
        },
        "東京都下": {
            "あ": ["昭島", "青梅"],
            "か": ["吉祥寺"],
            "た": ["立川", "多摩センター", "調布"],
            "は": ["八王子", "府中", "日の出"],
            "ま": ["南町田", "南大沢", "武蔵村山"]
        }
    },
    "神奈川": {
        "横浜・川崎": {
            "や": ["横浜", "みなとみらい", "桜木町", "上大岡", "センター北"],
            "か": ["川崎", "チネチッタ", "新百合ヶ丘"]
        },
        "その他エリア": {
            "あ": ["海老名", "小田原", "厚木"],
            "か": ["港北", "座間", "港北ニュータウン", "鴨居", "港南台", "関内", "黄金町", "鎌倉", "鵠沼海岸"],
            "さ": ["湘南", "茅ヶ崎", "座間"],
            "た": ["戸部", "辻堂"],
            "は": ["平塚", "藤沢", "橋本", "本厚木"],
            "ま": ["武蔵小杉"],
            "や": ["大和", "横須賀", "ゆめが丘"]
        }
    },
    "埼玉": {
        "さいたま市": {
            "あ": ["大宮", "浦和", "浦和美園"],
            "か": ["コクーンシティ"],
            "さ": ["さいたま新都心"]
        },
        "その他エリア": {
            "あ": ["上尾", "入間"],
            "か": ["川口", "春日部", "熊谷", "越谷レイクタウン", "久喜", "上里", "鴻巣", "川越"],
            "さ": ["新座", "草加", "幸手"],
            "た": ["所沢", "鶴ヶ島", "秩父", "東所沢"],
            "な": ["日進"],
            "は": ["富士見", "羽生", "深谷", "ふじみ野"],
            "ま": ["三郷", "南古谷"],
            "わ": ["わらび(蕨)"]
        }
    },
    "千葉": {
        "主要エリア": {
            "あ": ["市川", "印西", "浦安", "旭", "市川妙典"],
            "か": ["柏", "木更津", "海浜幕張", "柏の葉", "五井"],
            "さ": ["蘇我"],
            "た": ["千葉市", "千葉ニュータウン", "銚子", "千葉中央", "ちはら台"],
            "な": ["成田", "流山", "野田", "流山おおたかの森"],
            "は": ["船橋", "本八幡"],
            "ま": ["幕張", "松戸", "舞浜", "南船橋"],
            "や": ["八千代", "八千代緑が丘"],
            "ゆ": ["ユーカリが丘"]
        }
    },
    "茨城": {
        "主要エリア": {
            "あ": ["阿見", "稲敷市"],
            "か": ["笠間", "神栖", "笠間市"],
            "さ": ["下妻", "下妻市"],
            "た": ["つくば", "土浦", "つくば市", "土浦市"],
            "な": ["那珂市"],
            "は": ["ひたちなか", "ひたちなか市", "日立市"],
            "ま": ["水戸", "守谷", "水戸市", "守谷市"],
            "ら": ["龍ケ崎"]
        }
    },
    "栃木": {
        "主要エリア": {
            "あ": ["足利", "宇都宮", "小山", "宇都宮市", "小山市", "足利市"],
            "さ": ["佐野", "佐野市"],
            "な": ["那須塩原", "那須塩原市"]
        }
    },
    "群馬": {
        "主要エリア": {
            "い": ["伊勢崎"],
            "お": ["太田"],
            "た": ["高崎"],
            "ま": ["前橋"]
        }
    },

    // --- 甲信越・北陸 ---
    "新潟": {
        "主要エリア": {
            "か": ["県央"],
            "さ": ["上越", "上越市"],
            "た": ["燕市"],
            "な": ["長岡", "新潟市", "長岡市"]
        }
    },
    "長野": {
        "主要エリア": {
            "あ": ["飯田", "上田", "上田市", "飯田市", "岡谷市", "伊那市"],
            "さ": ["佐久", "塩尻市", "須坂市"],
            "な": ["長野市"],
            "は": ["東筑摩郡"],
            "ま": ["松本", "松本市"]
        }
    },
    "山梨": {
        "主要エリア": {
            "か": ["甲府"],
            "な": ["中巨摩"]
        }
    },
    "富山": {
        "主要エリア": {
            "た": ["高岡"],
            "と": ["富山市", "砺波"]
        }
    },
    "石川": {
        "主要エリア": {
            "か": ["金沢", "かほく", "金沢市", "かほく市", "小松市"],
            "は": ["白山", "白山市"]
        }
    },
    "福井": {
        "主要エリア": {
            "さ": ["鯖江"],
            "つ": ["敦賀"],
            "ふ": ["福井市"]
        }
    },

    // --- 東海 ---
    "愛知": {
        "名古屋市内": {
            "あ": ["大須", "イオンモール大高", "大高", "今池", "赤池"],
            "さ": ["笹島", "栄"],
            "な": ["名古屋駅", "中川"],
            "や": ["矢田"],
            "み": ["港"],
            "ま": ["名駅"]
        },
        "その他エリア": {
            "あ": ["安城", "稲沢", "岡崎", "大府", "一宮", "阿久比"],
            "か": ["春日井", "小牧", "上小田井"],
            "た": ["津島", "東海", "常滑", "豊川", "豊田", "豊橋"],
            "な": ["長久手", "西尾", "名古屋空港"],
            "は": ["半田", "星ヶ丘", "東浦"],
            "ま": ["三好"]
        }
    },
    "岐阜": {
        "主要エリア": {
            "あ": ["大垣市"],
            "お": ["大垣"], // existing
            "か": ["各務原", "各務原市", "岐阜"],
            "き": ["岐阜市"], // existing
            "さ": ["関市"],
            "せ": ["関"], // existing
            "た": ["土岐市"],
            "ま": ["本巣市"],
            "も": ["本巣"], // existing
            "や": ["柳津"]
        }
    },
    "三重": {
        "主要エリア": {
            "あ": ["伊勢市", "員弁郡"],
            "い": ["伊勢"], // existing
            "か": ["桑名市"],
            "く": ["桑名"], // existing
            "さ": ["鈴鹿市"],
            "す": ["鈴鹿"], // existing
            "た": ["津市", "多気郡"],
            "つ": ["津"], // existing
            "ま": ["明和"],
            "や": ["四日市市"],
            "よ": ["四日市"] // existing
        }
    },
    "静岡": {
        "主要エリア": {
            "い": ["磐田"],
            "し": ["静岡市", "島田", "清水"],
            "な": ["沼津"],
            "は": ["浜松"],
            "ふ": ["藤枝", "富士宮"],
            "み": ["三島"]
        }
    },

    // --- 近畿 ---
    "大阪": {
        "大阪市内": {
            "あ": ["梅田", "大阪ステーションシティ"],
            "さ": ["心斎橋", "新世界"],
            "た": ["天王寺"],
            "な": ["なんば"],
            "ま": ["都島"]
        },
        "その他エリア": {
            "あ": ["茨木", "泉南", "鳳"],
            "か": ["岸和田", "九条", "樟葉", "門真市"],
            "さ": ["堺", "四條畷", "吹田", "泉北", "堺浜"],
            "た": ["高槻", "大日"],
            "は": ["枚方", "東大阪", "万博記念公園"],
            "ま": ["箕面", "守口", "松原市"],
            "や": ["八尾", "八尾"],
            "ら": ["りんくう"]
        }
    },
    "兵庫": {
        "神戸市": {
            "か": ["神戸", "三宮"],
            "さ": ["新開地", "新長田"],
            "は": ["ハーバーランド", "HAT神戸"],
            "ま": ["元町"]
        },
        "その他エリア": {
            "あ": ["明石", "尼崎", "伊丹", "大久保", "赤穂"],
            "か": ["加古川"],
            "さ": ["三田", "洲本"],
            "た": ["宝塚", "塚口", "豊岡"],
            "な": ["西宮"],
            "は": ["姫路"]
        }
    },
    "京都": {
        "主要エリア": {
            "か": ["桂川", "京都駅", "河原町", "久御山", "烏丸", "烏丸御池"],
            "た": ["出町柳"],
            "な": ["高の原", "二条"],
            "ふ": ["福知山"],
            "ま": ["舞鶴"]
        }
    },
    "滋賀": {
        "主要エリア": {
            "あ": ["大津市", "近江八幡市"],
            "お": ["大津"], // existing
            "か": ["甲賀市", "草津市"],
            "く": ["草津"], // existing
            "は": ["彦根市"],
            "ひ": ["彦根"], // existing
            "み": ["水口"]
        }
    },
    "奈良": {
        "主要エリア": {
            "か": ["橿原"],
            "な": ["奈良市"],
            "や": ["大和郡山"]
        }
    },
    "和歌山": {
        "主要エリア": {
            "か": ["御坊市"],
            "さ": ["新宮市"],
            "た": ["田辺市"],
            "わ": ["和歌山市"]
        }
    },

    // --- 中国・四国 ---
    "広島": {
        "主要エリア": {
            "あ": ["尾道市", "安芸郡"],
            "お": ["尾道"], // existing
            "か": ["呉市"],
            "は": ["廿日市", "広島市", "福山市", "東広島市"],
            "ひ": ["東広島", "広島市バルト", "広島駅"], // existing
            "ふ": ["福山"] // existing
        }
    },
    "岡山": {
        "主要エリア": {
            "お": ["岡山市"],
            "く": ["倉敷"]
        }
    },
    "鳥取": {
        "主要エリア": {
            "か": ["倉吉市"],
            "さ": ["西伯郡"],
            "た": ["鳥取市", "東伯郡"],
            "と": ["鳥取市"], // existing
            "ひ": ["日吉津"],
            "よ": ["米子"]
        }
    },
    "島根": {
        "主要エリア": {
            "あ": ["出雲市"],
            "い": ["出雲"], // existing
            "ま": ["松江", "益田市", "松江市"]
        }
    },
    "山口": {
        "主要エリア": {
            "あ": ["宇部市"],
            "う": ["宇部"], // existing
            "か": ["下松市"],
            "さ": ["下関市", "周南市"],
            "し": ["下関"], // existing
            "は": ["萩市", "防府市"],
            "ほ": ["防府"], // existing
            "や": ["山口市"]
        }
    },
    "香川": {
        "主要エリア": {
            "あ": ["綾川", "綾歌郡"],
            "う": ["宇多津"],
            "た": ["高松", "高松市"]
        }
    },
    "徳島": {
        "主要エリア": {
            "あ": ["板野郡"],
            "き": ["北島"],
            "た": ["徳島市"],
            "と": ["徳島市"] // existing
        }
    },
    "愛媛": {
        "主要エリア": {
            "あ": ["今治市", "伊予郡"],
            "い": ["今治"], // existing
            "た": ["東温市"],
            "と": ["東温"], // existing
            "な": ["新居浜市"],
            "に": ["新居浜"], // existing
            "ま": ["松山", "松山市"]
        }
    },
    "高知": {
        "主要エリア": {
            "こ": ["高知市"]
        }
    },

    // --- 九州・沖縄 ---
    "福岡": {
        "福岡市内": {
            "か": ["キャナルシティ"],
            "た": ["天神"],
            "は": ["博多", "福岡市"],
            "ま": ["百道"]
        },
        "その他エリア": {
            "あ": ["大野城市", "大牟田市", "大川市", "飯塚市"],
            "お": ["大牟田"], // existing
            "か": ["北九州市", "糟屋郡", "久留米市"],
            "き": ["北九州", "小倉"], // existing
            "く": ["久留米", "黒崎"], // existing
            "た": ["筑紫野市"],
            "ち": ["筑紫野"], // existing
            "と": ["戸畑"],
            "な": ["直方", "中間", "中間市", "直方市"],
            "は": ["福津市"],
            "ふ": ["福津"], // existing
            "ゆ": ["行橋"]
        }
    },
    "佐賀": {
        "主要エリア": {
            "か": ["唐津市"],
            "さ": ["佐賀市"]
        }
    },
    "長崎": {
        "主要エリア": {
            "さ": ["佐世保市"],
            "な": ["長崎市"]
        }
    },
    "熊本": {
        "主要エリア": {
            "あ": ["宇城市", "天草市"],
            "か": ["熊本市", "菊池郡", "上益城郡"],
            "う": ["宇城"], // existing
            "く": ["熊本市"] // existing
        }
    },
    "大分": {
        "主要エリア": {
            "あ": ["大分市"],
            "お": ["大分市"], // existing
            "な": ["中津市"],
            "は": ["別府市", "日田市", "豊後高田市"]
        }
    },
    "宮崎": {
        "主要エリア": {
            "な": ["延岡市"],
            "ま": ["宮崎市", "都城市"],
            "み": ["宮崎市"] // existing
        }
    },
    "鹿児島": {
        "主要エリア": {
            "あ": ["奄美市", "姶良市"],
            "か": ["鹿児島市", "鹿屋市"]
        }
    },
    "沖縄": {
        "主要エリア": {
            "あ": ["沖縄市", "石垣市", "浦添市"],
            "う": ["浦添"], // existing
            "き": ["北中城"],
            "た": ["北谷町"],
            "な": ["那覇", "那覇市", "中頭郡"],
            "は": ["南風原", "南風原町"],
            "ま": ["宮古島市"]
        }
    }
};

document.addEventListener("DOMContentLoaded", () => {
    initGeolocation();
    initPrefButtons();
    initModal();
});

function initGeolocation() {
    const locBtn = document.getElementById("currentLocationBtn");
    const statusText = document.getElementById("locStatus");

    if (locBtn) {
        locBtn.addEventListener("click", () => {
            if (!navigator.geolocation) {
                statusText.innerText = "お使いのブラウザは位置情報をサポートしていません。";
                return;
            }

            statusText.innerText = "位置情報を取得中...";

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const lat = position.coords.latitude;
                    const lon = position.coords.longitude;

                    statusText.innerText = "";
                    const url = `https://www.google.com/maps/search/映画館/@${lat},${lon},13z`;
                    window.open(url, '_blank');
                },
                (error) => {
                    console.error(error);
                    statusText.innerText = "位置情報の取得に失敗しました。";
                }
            );
        });
    }
}

function initPrefButtons() {
    const prefBtns = document.querySelectorAll('.pref-btn');

    prefBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const prefName = btn.dataset.pref;

            // データが存在する地域ならモーダル表示
            if (theaterData[prefName]) {
                e.preventDefault();
                openAreaModal(prefName, theaterData[prefName]);
            }
        });
    });
}


function openAreaModal(prefName, data) {
    const modal = document.getElementById('areaModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');

    modalTitle.innerText = `${prefName}のエリア選択`;
    modalBody.innerHTML = '';

    Object.keys(data).forEach(sectionTitle => {
        const sectionData = data[sectionTitle];

        const section = document.createElement('div');
        section.className = 'area-section';

        const h3 = document.createElement('h3');
        h3.className = 'area-section-title';
        h3.innerText = sectionTitle;
        section.appendChild(h3);

        Object.keys(sectionData).forEach(rowChar => {
            const rowDiv = document.createElement('div');
            rowDiv.className = 'area-row';

            const rowLabel = document.createElement('div');
            rowLabel.className = 'area-row-label';
            rowLabel.innerText = rowChar;
            rowDiv.appendChild(rowLabel);

            const rowContent = document.createElement('div');
            rowContent.className = 'area-row-content';

            sectionData[rowChar].forEach(areaName => {
                const link = document.createElement('a');
                link.className = 'area-link';
                link.innerText = areaName;
                link.href = `https://www.google.com/maps/search/${encodeURIComponent(prefName + " " + areaName + " 映画館")}`;
                link.target = "_blank";
                rowContent.appendChild(link);
            });

            rowDiv.appendChild(rowContent);
            section.appendChild(rowDiv);
        });

        modalBody.appendChild(section);
    });

    modal.classList.add('active');
}

function initModal() {
    const modal = document.getElementById('areaModal');
    const closeBtn = document.getElementById('closeModalBtn');
    const overlay = document.getElementById('modalOverlay');

    if (modal && closeBtn && overlay) {
        const close = () => modal.classList.remove('active');
        closeBtn.addEventListener('click', close);
        overlay.addEventListener('click', close);
    }
}

/* フォトマーキーロジック追加 */
const API_KEY = "REMOVED_API_KEY";
const BASE_URL = "https://api.themoviedb.org/3";

async function initTheaterMarquee() {
    const container = document.getElementById("theaterPhotoMarquee");
    if (!container) return;

    try {
        // 現在上映中（Now Playing）の映画を取得
        const res = await fetch(`${BASE_URL}/movie/now_playing?api_key=${API_KEY}&language=ja-JP&page=1`);
        const data = await res.json();
        const movies = data.results || [];

        // バックドロップ画像を収集
        let images = [];
        movies.forEach(m => {
            if (m.backdrop_path) {
                images.push(m.backdrop_path);
            }
        });

        // 枚数が少ない場合は複製して増やす
        if (images.length > 0) {
            while (images.length < 20) {
                images = images.concat(images);
            }
            images = images.slice(0, 30); // 最大30枚
        } else {
            return; // 画像がない場合は何もしない
        }

        // HTML生成
        const itemsHTML = images.map(path =>
            `<div class="marquee-item" onclick="window.open('https://image.tmdb.org/t/p/original${path}', '_blank')">
                <img src="https://image.tmdb.org/t/p/w780${path}">
             </div>`
        ).join("");

        container.innerHTML = `
            <div class="photo-marquee-full">
                <div class="photo-marquee-track">
                    ${itemsHTML}
                    ${itemsHTML} <!-- ループ用複製 -->
                </div>
            </div>
        `;

    } catch (e) {
        console.error("Failed to load theater marquee images", e);
    }
}

// 初期化呼び出し
document.addEventListener("DOMContentLoaded", () => {
    initGeolocation();
    initPrefButtons();
    initModal();
    initTheaterMarquee();
    updatePageText();
    renderTheaters();
});

function renderTheaters() {
    const container = document.getElementById("theaterList");
    if (!container) return;

    // 主要な映画館リンクデータ
    const theaters = [
        { name: "TOHOシネマズ", url: "https://www.tohotheater.jp/" },
        { name: "イオンシネマ", url: "https://www.aeoncinema.com/" },
        { name: "ユナイテッド・シネマ", url: "https://www.unitedcinemas.jp/" },
        { name: "MOVIX (SMT)", url: "https://www.smt-cinema.com/" },
        { name: "109シネマズ", url: "https://109cinemas.net/" },
        { name: "シネマサンシャイン", url: "https://www.cinemasunshine.co.jp/" },
        { name: "KINEZO (T-JOY)", url: "https://tjoy.jp/" },
        { name: "Googleマップで近くの映画館を探す", url: "https://www.google.com/maps/search/映画館/" }
    ];

    theaters.forEach(theater => {
        const a = document.createElement("a");
        a.href = theater.url;
        a.target = "_blank";
        a.className = "theater-card";

        a.innerHTML = `
      <span class="theater-name">${theater.name}</span>
      <span class="theater-icon">🔗</span>
    `;

        container.appendChild(a);
    });
}



function updatePageText() {
    const storedLang = localStorage.getItem('appLang') || 'ja';
    const texts = {
        ja: {
            pageTitle: "映画館を探す",
            desc: "現在地や都道府県からお近くの映画館を検索できます。",
            locBtn: "現在地から近くの映画館を探す",
            majorLinks: "主要映画館リンク集",
            theaterExp: "シアター体験・設備",
            modalTitle: "詳細エリア選択",
            close: "閉じる"
        },
        en: {
            pageTitle: "Find Theaters",
            desc: "Search for theaters near you by current location or prefecture.",
            locBtn: "Find Near Me",
            majorLinks: "Major Theater Links",
            theaterExp: "Theater Experience",
            modalTitle: "Select Area",
            close: "Close"
        }
    };
    const t = texts[storedLang];

    const setText = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    };

    setText('text-pageTitle', t.pageTitle);
    setText('text-desc', t.desc);
    setText('text-locBtn', t.locBtn);
    setText('text-majorLinks', t.majorLinks);
    setText('text-theaterExp', t.theaterExp);
    setText('text-modalTitle', t.modalTitle);
    setText('text-close', t.close);
}
