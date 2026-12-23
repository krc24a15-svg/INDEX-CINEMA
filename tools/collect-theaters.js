// =============================================================
// 映画館の一覧を集める道具（映画館のページ・詳細ページの「映画を見る」で使う）
// =============================================================
// 使い方: node tools/collect-theaters.js
//   → tools/theaters-data.json に保存する（このあと php tools/import-theaters.php でデータベースへ）
//
// 主な映画館チェーンの公式サイトの「劇場一覧」から、映画館の名前・都道府県・公式ページの URL だけを集める。
// 上映時間などの中身は持ってこない（リンク集を作るため）。
//   ・相手のサーバーに負担をかけないよう、ページを開くたびに少し待つ
//   ・一覧に都道府県が書かれていないチェーンは、
//       ユナイテッド・シネマ … 各映画館の「劇場アクセス」ページの住所（〒…）から読む
//       MOVIX・109シネマズ・シネマサンシャイン … URL の地名（/site/sendai/ など）から下の表で決める
//   ・サイトの作りが変わると集められなくなるので、そのときは各チェーンの読み方（parse）を直す
// ここで集められない映画館（コロナシネマワールド、ミニシアターなど）は、tools/theaters-manual.json に手で書く。

const fs = require("fs");
const path = require("path");

const OUTPUT = path.join(__dirname, "theaters-data.json");
const WAIT_MS = 1500; // ページを開く間隔
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36";

const PREFECTURES = [
    "北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県",
    "茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県",
    "新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県", "岐阜県", "静岡県", "愛知県",
    "三重県", "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県",
    "鳥取県", "島根県", "岡山県", "広島県", "山口県", "徳島県", "香川県", "愛媛県", "高知県",
    "福岡県", "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県",
];

/** 「東京」「大阪」「北海道」→「東京都」「大阪府」「北海道」。都道府県でなければ null */
function toPrefecture(text) {
    const word = text.replace(/\s+/g, "");
    // 「北海道」は「道」を取ると「北海」になってしまうので、都・府・県だけを取って比べる
    return PREFECTURES.find(p => p.replace(/(都|府|県)$/, "") === word.replace(/(都|府|県)$/, "")) ?? null;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

/** ページを開いて文字にする（古いサイトの Shift_JIS にも対応） */
async function fetchText(url) {
    await sleep(WAIT_MS);
    const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "ja" } });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    const buf = Buffer.from(await res.arrayBuffer());
    const head = buf.subarray(0, 3000).toString("latin1") + (res.headers.get("content-type") || "");
    return new TextDecoder(/shift_jis|sjis/i.test(head) ? "shift_jis" : "utf-8").decode(buf);
}

/** タグを取って、空白をまとめた文字にする */
const plain = html => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

/**
 * 映画館の名前だけにする
 *   「T・ジョイ新潟万代 T・Joy Niigata Bandai」→「T・ジョイ新潟万代」（後ろの英語の名前を落とす）
 *   「TOHOシネマズ なんば（本館・別館） TOHO CINEMAS NAMBA (…)」→「TOHOシネマズ なんば（本館・別館）」
 *   「シアタス調布 4DX IMAXレーザー」→「シアタス調布」（後ろの設備の名前を落とす）
 */
const japaneseName = text => text
    .replace(/\s+TOHO CINEMAS[\s\S]*$/, "")
    .replace(/\s+(4DX|IMAX|D-BOX|dts|ULTIRA|SCREENX|ScreenX|BESTIA|THX|Dolby)[\s\S]*$/, "")
    .replace(/\s+[A-Z][A-Za-z0-9・&'.\- ]*$/, "")
    .trim();

/**
 * HTML を上から読み、「都道府県の見出し」と「映画館のリンク」を順に拾う
 *   isHeading(タグ名, 属性) が true の要素の文字が都道府県なら、それ以降のリンクはその都道府県とみなす
 */
function walk(html, { isHeading, linkPattern }) {
    const re = /<(h[1-6]|div|a)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
    const found = [];
    let pref = null;
    let m;
    while ((m = re.exec(html))) {
        const [, tag, attrs, inner] = m;
        if (tag.toLowerCase() === "a") {
            const href = (attrs.match(/href="\s*([^"]+?)\s*"/) || [])[1];
            if (href && linkPattern.test(href)) found.push({ pref, href, text: plain(inner) });
        } else {
            if (isHeading(tag.toLowerCase(), attrs)) {
                const p = toPrefecture(plain(inner).split(" ")[0]);
                if (p) pref = p;
            }
            // 見出しや div の中にあるリンクも拾えるよう、開きタグのすぐ後ろから読み直す
            re.lastIndex = m.index + m[0].indexOf(">") + 1;
        }
    }
    return found;
}

// ----------------------------------------------------------------
// 一覧に都道府県が書かれていないチェーンの、URL の地名 → 都道府県
// ----------------------------------------------------------------
const SLUG_PREFS = {
    smt: {
        sendai: "宮城県", marunouchi: "東京都", shinjuku: "東京都", togeki: "東京都", tsukuba: "茨城県",
        utsunomiya: "栃木県", isesaki: "群馬県", saitama: "埼玉県", kawaguchi: "埼玉県", kashiwanoha: "千葉県",
        kameari: "東京都", akishima: "東京都", hashimoto: "神奈川県", shimizu: "静岡県", miyoshi: "愛知県",
        yao: "大阪府", amagasaki: "兵庫県", kyoto: "京都府", kurashiki: "岡山県", hiezu: "鳥取県",
        hiroshima: "広島県", shunan: "山口県", kumamoto: "熊本県",
        "osakastationcitycinema.com": "大阪府", "parkscinema.com": "大阪府",
    },
    "109": {
        tomiya: "宮城県", sano: "栃木県", shobu: "埼玉県", kiba: "東京都", grandberrypark: "東京都",
        kohoku: "神奈川県", kawasaki: "神奈川県", shonan: "神奈川県", yumegaoka: "神奈川県", nagoya: "愛知県",
        yokkaichi: "三重県", meiwa: "三重県", minoh: "大阪府", hatkobe: "兵庫県", hiroshima: "広島県",
        saga: "佐賀県", premiumshinjuku: "東京都", futakotamagawa: "東京都", osaka_expocity: "大阪府",
    },
    sunshine: {
        gdcs: "東京都", heiwajima: "東京都", yukarigaoka: "千葉県", misato: "埼玉県", tsuchiura: "茨城県",
        lalaportnumazu: "静岡県", kahoku: "石川県", yamatokoriyama: "奈良県", shimonoseki: "山口県",
        kinuyama: "愛媛県", shigenobu: "愛媛県", masaki: "愛媛県", kitajima: "徳島県", iizuka: "福岡県",
        aira: "鹿児島県", tomakomai: "北海道",
    },
};

/** URL から、表を引くための地名（/site/sendai/ → sendai、外部サイトはドメイン） */
function slugOf(url) {
    const u = new URL(url);
    const parts = u.pathname.split("/").filter(Boolean);
    return parts.length ? parts[parts.length - 1] : u.hostname.replace(/^www\./, "");
}

// ----------------------------------------------------------------
// チェーンごとの読み方
// ----------------------------------------------------------------
const CHAINS = [
    {
        chain: "TOHOシネマズ",
        async collect() {
            const html = await fetchText("https://www.tohotheater.jp/theater/find.html");
            return walk(html, { isHeading: tag => tag === "h4", linkPattern: /\/net\/schedule\/\d+\/TNPI2000J01\.do/ })
                .map(x => ({ name: japaneseName(x.text), prefecture: x.pref, url: new URL(x.href, "https://www.tohotheater.jp/").href.replace(/\?.*$/, "") }));
        },
    },
    {
        chain: "イオンシネマ",
        async collect() {
            const html = await fetchText("https://www.aeoncinema.com/e/theater/");
            return walk(html, { isHeading: tag => tag === "h2", linkPattern: /theater\.aeoncinema\.com\/theaters\/[\w-]+\/?$/ })
                .map(x => {
                    const label = japaneseName(x.text); // 「小樽 THX」→「小樽」（後ろの設備の名前を落とす）
                    return { name: label.startsWith("イオンシネマ") ? label : `イオンシネマ${label}`, prefecture: x.pref, url: x.href };
                });
        },
    },
    {
        chain: "T・ジョイ",
        async collect() {
            const html = await fetchText("https://tjoy.jp/");
            return walk(html, {
                isHeading: (tag, attrs) => tag === "div" && /theater-list-area/.test(attrs),
                linkPattern: /^https:\/\/tjoy\.jp\/[\w-]+$/,
            }).map(x => ({ name: japaneseName(x.text), prefecture: x.pref, url: x.href }));
        },
    },
    {
        chain: "ユナイテッド・シネマ",
        async collect() {
            // サイトマップの「劇場TOP」のリンクの手前にある文字が映画館の名前（「札幌」など）
            const html = await fetchText("https://www.unitedcinemas.jp/sitemap/index.html");
            const re = /<a class="accordion"[^>]*>(?:<img[^>]*>)?([^<]+)<\/a>[\s\S]*?href="(\/[\w-]+\/)index\.html"/g;
            const list = [];
            let m;
            while ((m = re.exec(html))) list.push({ label: m[1].trim(), path: m[2] });
            const result = [];
            for (const { label, path: p } of list) {
                const url = `https://www.unitedcinemas.jp${p}index.html`;
                // 住所（〒060-0031 北海道…）から都道府県を読む
                let prefecture = null;
                try {
                    const access = plain(await fetchText(`https://www.unitedcinemas.jp${p}about-theater.html`));
                    const address = access.match(/〒\s?\d{3}[-－‐]\d{4}\s*(\S{2,4}?[都道府県])/);
                    prefecture = address ? toPrefecture(address[1]) : null;
                } catch (e) {
                    console.warn("  住所を読めなかった:", label, e.message);
                }
                const name = /シネプレックス|ユナイテッド/.test(label) ? label : `ユナイテッド・シネマ${label}`;
                result.push({ name, prefecture, url });
            }
            return result;
        },
    },
    {
        chain: "MOVIX・ピカデリー",
        async collect() {
            const html = await fetchText("https://www.smt-cinema.com/assets/module/page_theater_list_partner.html");
            return walk(html, { isHeading: () => false, linkPattern: /^\/site\/[\w-]+\/$|^https?:\/\/www\.(osakastationcitycinema|parkscinema)\.com/ })
                .map(x => {
                    const url = new URL(x.href, "https://www.smt-cinema.com/").href;
                    return { name: x.text, prefecture: SLUG_PREFS.smt[slugOf(url)] ?? null, url };
                });
        },
    },
    {
        chain: "109シネマズ",
        async collect() {
            const html = await fetchText("https://109cinemas.net/");
            const skip = /^(nowshowing|comingsoon|events|news|service|tickets|theater_rental|newsletter|imax|4dx|faq|company|recruit|campaign|info|card|member)$/;
            return walk(html, { isHeading: () => false, linkPattern: /^(https:\/\/109cinemas\.net)?\/[a-z_]+\/$/ })
                .map(x => ({ ...x, url: new URL(x.href, "https://109cinemas.net/").href }))
                .filter(x => !skip.test(slugOf(x.url)) && SLUG_PREFS["109"][slugOf(x.url)])
                .map(x => ({
                    name: slugOf(x.url) === "premiumshinjuku" ? "109シネマズプレミアム新宿" : `109シネマズ${x.text}`,
                    prefecture: SLUG_PREFS["109"][slugOf(x.url)],
                    url: x.url,
                }));
        },
    },
    {
        chain: "シネマサンシャイン",
        async collect() {
            const html = await fetchText("https://www.cinemasunshine.co.jp/areas/");
            return walk(html, { isHeading: () => false, linkPattern: /^\/theater\/[\w-]+\/$/ })
                .map(x => {
                    const url = new URL(x.href, "https://www.cinemasunshine.co.jp/").href;
                    const name = x.text.includes("シネマサンシャイン") ? x.text : `シネマサンシャイン${x.text}`;
                    return { name, prefecture: SLUG_PREFS.sunshine[slugOf(url)] ?? null, url };
                });
        },
    },
];

/**
 * 前回集めたデータの「URL → 都道府県」
 *   サイトのページは広告などで毎回少しずつ形が変わり、たまに都道府県の見出しが読めないことがある。
 *   そのときは前回わかった都道府県を使う。
 */
function previousPrefectures() {
    try {
        return new Map(JSON.parse(fs.readFileSync(OUTPUT, "utf8")).theaters.map(t => [t.url, t.prefecture]));
    } catch {
        return new Map();
    }
}

(async () => {
    const all = [];
    const previous = previousPrefectures();
    for (const { chain, collect } of CHAINS) {
        try {
            // 同じ映画館のリンクが2回あることがある（「近くの劇場」など見出しの外にも）。
            // そのときは、都道府県がわかる方を残す
            const byUrl = new Map();
            for (const t of await collect()) {
                // 「(2026年8月6日で閉館いたしました)」のように、閉館の知らせが付いた映画館は入れない
                if (!t.name || t.name.includes("閉館")) continue;
                const before = byUrl.get(t.url);
                if (!before || (!before.prefecture && t.prefecture)) byUrl.set(t.url, { chain, ...t });
            }
            const theaters = [...byUrl.values()].map(t => ({ ...t, prefecture: t.prefecture ?? previous.get(t.url) ?? null }));
            const missing = theaters.filter(t => !t.prefecture);
            console.log(`${chain}: ${theaters.length}館${missing.length ? `（都道府県がわからない: ${missing.map(t => t.name).join("、")}）` : ""}`);
            all.push(...theaters.filter(t => t.prefecture));
        } catch (e) {
            console.error(`${chain}: 集められなかった`, e.message);
        }
    }
    all.sort((a, b) => PREFECTURES.indexOf(a.prefecture) - PREFECTURES.indexOf(b.prefecture) || a.chain.localeCompare(b.chain, "ja"));
    fs.writeFileSync(OUTPUT, JSON.stringify({ collectedAt: new Date().toISOString().slice(0, 10), theaters: all }, null, 2) + "\n");
    console.log(`合計 ${all.length}館 → ${path.relative(process.cwd(), OUTPUT)}`);
})();
