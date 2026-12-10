// =============================================================
// サイトで使う「代わりの画像」を作る道具
// =============================================================
// 使い方（プロジェクトのフォルダで）:  node tools/generate-images.js
//
// 作るもの（images/ フォルダ）:
//   no-poster.svg   … 映画のポスターがないとき
//   no-image.svg    … ニュースの写真がないとき
//   no-person.svg   … 出演者の写真がないとき
//   avatars/robot-001.svg 〜 robot-350.svg
//                   … アイコンを設定していないユーザー用のロボット
//
// ロボットは GitHub のアイコンと同じ考え方で、部品（頭・目・口・飾り）を組み合わせて作る。
// 形 50種類 × 光の色 7色 = 350種類。
// どのユーザーにどれを出すかは includes/avatar.php の default_avatar() で決める。
//
// 外部サービスから画像を借りると、見ている人の情報（ユーザー名など）が外に送られてしまうので、
// 代わりの画像はすべて自分のサイトの中に置く。

const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'images');
const SHAPE_COUNT = 50;
const NEON = ['#00f3ff', '#ff2bd6', '#b44dff', '#39ff88', '#ffd400', '#ff6a2b', '#ff3355'];
const AVATAR_COUNT = SHAPE_COUNT * NEON.length; // 350（includes/avatar.php の数と合わせる）

const BG = '#11161f', LINE = '#7d8799', FRAME = '#232b38';
const DARK = '#05080f', GRAY = '#6b7a90';
const FONT = `font-family="'Helvetica Neue', Arial, sans-serif" font-weight="600"`;

// ---------------------------------------------------------------
// NO IMAGE 系
// ---------------------------------------------------------------

// 斜め線（後ろに背景色の太い線を引いて、絵との間にすき間を作る）
const slash = (x1, y1, x2, y2, w = 3) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${BG}" stroke-width="${w * 3}"/>` +
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${LINE}" stroke-width="${w}" stroke-linecap="round"/>`;

// 映画のポスター用（縦長 2:3）：カチンコの線画
const noPoster = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450">
<rect width="300" height="450" fill="${BG}"/>
<rect x="12" y="12" width="276" height="426" fill="none" stroke="${FRAME}" stroke-width="2"/>
<g fill="none" stroke="${LINE}" stroke-width="3" stroke-linejoin="round">
  <rect x="95" y="182" width="110" height="74" rx="4"/>
  <path d="M95 182 L95 166 L205 166 L205 182"/>
  <path d="M113 166 L101 182 M137 166 L125 182 M161 166 L149 182 M185 166 L173 182 M205 168 L197 182"/>
  <path d="M93 160 L200 136 L204 150 L97 174 Z"/>
  <path d="M117 155 L112 169 M141 149 L136 163 M165 144 L160 158 M189 139 L184 153"/>
</g>
${slash(82, 272, 218, 130)}
<text x="150" y="318" text-anchor="middle" font-size="22" letter-spacing="3" fill="${LINE}" ${FONT}>NO IMAGE</text>
</svg>
`;

// ニュース用（横長 3:2）：写真立ての線画
const noImage = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200">
<rect width="300" height="200" fill="${BG}"/>
<g fill="none" stroke="${LINE}" stroke-width="2.5" stroke-linejoin="round">
  <rect x="112" y="48" width="76" height="58" rx="2"/>
  <rect x="119" y="55" width="62" height="44"/>
  <path d="M119 92 L138 72 L152 86 L162 77 L181 94"/>
  <circle cx="167" cy="66" r="5"/>
</g>
${slash(104, 116, 196, 38, 2.5)}
<text x="150" y="142" text-anchor="middle" font-size="14" letter-spacing="2" fill="${LINE}" ${FONT}>NO IMAGE</text>
</svg>
`;

// 出演者用：灰色の人の形
const noPerson = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
<defs><clipPath id="c"><circle cx="64" cy="64" r="64"/></clipPath></defs>
<g clip-path="url(#c)">
  <rect width="128" height="128" fill="#2a3340"/>
  <circle cx="64" cy="50" r="22" fill="#5f6a7c"/>
  <ellipse cx="64" cy="118" rx="42" ry="36" fill="#5f6a7c"/>
</g>
</svg>
`;

// ---------------------------------------------------------------
// ロボットのアイコン
// ---------------------------------------------------------------

// 毎回同じ結果になる「決まったでたらめ」（種を決めた乱数）。種を変えると別の50体になる
let seed = 20261210;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

const METAL = ['#1b2232', '#232a3d', '#262b36', '#1a2a30', '#2a2238'];

// 頭の形
const HEADS = [
    'M44 38 H84 Q98 38 98 52 V86 Q98 100 84 100 H44 Q30 100 30 86 V52 Q30 38 44 38 Z',   // 角丸の四角
    'M30 100 V64 A34 34 0 0 1 98 64 V100 Z',                                             // ヘルメット（ドーム）
    'M64 30 L98 46 V86 L64 102 L30 86 V46 Z',                                            // 六角形
    'M40 32 H88 L98 42 V98 H30 V42 Z',                                                   // 角を落とした箱
    'M36 36 H92 L100 68 L88 100 H40 L28 68 Z',                                           // あごの張った形
];

// 目（バイザー）
const VISORS = [
    c => `<rect x="36" y="55" width="56" height="14" rx="7" fill="${DARK}"/><rect x="41" y="59" width="46" height="6" rx="3" fill="${c}" filter="url(#g)"/>`,
    c => `<circle cx="50" cy="63" r="7" fill="${c}" filter="url(#g)"/><circle cx="78" cy="63" r="7" fill="${c}" filter="url(#g)"/>`,
    c => `<circle cx="64" cy="64" r="13" fill="${DARK}" stroke="${c}" stroke-width="3"/><circle cx="64" cy="64" r="5" fill="${c}" filter="url(#g)"/>`,
    c => `<path d="M38 54 L64 69 L90 54 V62 L64 77 L38 62 Z" fill="${c}" filter="url(#g)"/>`,
    c => `<rect x="41" y="57" width="12" height="12" fill="${c}" filter="url(#g)"/><rect x="75" y="57" width="12" height="12" fill="${c}" filter="url(#g)"/>`,
    c => `<rect x="36" y="50" width="56" height="28" rx="14" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="2.5"/><path d="M44 58 Q50 54 58 54" stroke="#fff" stroke-opacity="0.7" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
    c => `<rect x="40" y="60" width="48" height="4" fill="${c}" filter="url(#g)"/><rect x="60" y="54" width="8" height="16" fill="${c}" filter="url(#g)"/>`,
];

// 口
const MOUTHS = [
    () => '',
    () => `<path d="M53 84 V92 M59 84 V92 M65 84 V92 M71 84 V92 M77 84 V92" stroke="${GRAY}" stroke-width="2.5"/>`,
    c => `<line x1="52" y1="88" x2="76" y2="88" stroke="${c}" stroke-width="3" stroke-linecap="round" filter="url(#g)"/>`,
    () => `<rect x="50" y="83" width="28" height="10" rx="2" fill="${DARK}" stroke="${GRAY}" stroke-width="2"/><path d="M52 88 H76" stroke="${GRAY}" stroke-width="1.5"/>`,
    c => `<path d="M52 86 L58 90 L64 86 L70 90 L76 86" stroke="${c}" stroke-width="2.5" fill="none" filter="url(#g)"/>`,
];

// 頭の飾り（back: 頭より奥に描く / front: 頭より手前に描く）
const EXTRAS = [
    { back: () => '', front: () => '' },
    { back: c => `<line x1="64" y1="44" x2="64" y2="18" stroke="${GRAY}" stroke-width="3"/><circle cx="64" cy="16" r="4.5" fill="${c}" filter="url(#g)"/>`, front: () => '' },
    { back: c => `<path d="M48 44 L40 20 M80 44 L88 20" stroke="${GRAY}" stroke-width="3"/><circle cx="40" cy="19" r="3.5" fill="${c}" filter="url(#g)"/><circle cx="88" cy="19" r="3.5" fill="${c}" filter="url(#g)"/>`, front: () => '' },
    { back: () => '', front: (c, m) => `<rect x="21" y="54" width="10" height="22" rx="3" fill="${m}" stroke="${c}" stroke-width="2"/><rect x="97" y="54" width="10" height="22" rx="3" fill="${m}" stroke="${c}" stroke-width="2"/>` },
    { back: c => `<path d="M56 44 L64 14 L72 44 Z" fill="${c}" fill-opacity="0.85" filter="url(#g)"/>`, front: () => '' },
    { back: () => '', front: c => `<path d="M30 70 H20 V96 M98 70 H108 V96" stroke="${c}" stroke-width="2" fill="none" stroke-opacity="0.7"/>` },
];

function robot({ head, visor, mouth, extra, metal }, c) {
    const ex = EXTRAS[extra];
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
<defs>
<clipPath id="r"><circle cx="64" cy="64" r="64"/></clipPath>
<filter id="g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<pattern id="p" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0 H0 V16" fill="none" stroke="${c}" stroke-opacity="0.12" stroke-width="1"/></pattern>
</defs>
<g clip-path="url(#r)">
<rect width="128" height="128" fill="#0a0f1a"/>
<rect width="128" height="128" fill="url(#p)"/>
<g transform="translate(64 70) scale(1.18) translate(-64 -64)">
<path d="M18 128 L26 110 H102 L110 128 Z" fill="${metal}" stroke="${c}" stroke-opacity="0.5" stroke-width="2"/>
<rect x="54" y="96" width="20" height="16" fill="${metal}"/>
${ex.back(c)}
<path d="${HEADS[head]}" fill="${metal}" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/>
${ex.front(c, metal)}
${VISORS[visor](c)}
${MOUTHS[mouth](c)}
</g>
</g>
<circle cx="64" cy="64" r="62.5" fill="none" stroke="${c}" stroke-opacity="0.55" stroke-width="3"/>
</svg>
`;
}

// 形を50種類決める（頭・目・口・飾りの組み合わせが重ならないように）
const shapes = [];
const used = new Set();
while (shapes.length < SHAPE_COUNT) {
    const s = {
        head: rand() * HEADS.length | 0,
        visor: rand() * VISORS.length | 0,
        mouth: rand() * MOUTHS.length | 0,
        extra: rand() * EXTRAS.length | 0,
    };
    const colorForKey = NEON[shapes.length % NEON.length]; // 最初の下書きと同じ50体にするための値
    s.metal = METAL[rand() * METAL.length | 0];
    const key = [s.head, s.visor, s.mouth, s.extra, colorForKey].join(',');
    if (used.has(key)) continue;
    used.add(key);
    shapes.push(s);
}

// ---------------------------------------------------------------
// 書き出し
// ---------------------------------------------------------------
fs.mkdirSync(path.join(OUT, 'avatars'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'no-poster.svg'), noPoster);
fs.writeFileSync(path.join(OUT, 'no-image.svg'), noImage);
fs.writeFileSync(path.join(OUT, 'no-person.svg'), noPerson);

// n 番目のロボット = 形は「n ÷ 50 の余り」、色は「n ÷ 7 の余り」
// 50 と 7 は公約数がないので、0〜349 の350個で「形 × 色」の全組み合わせがちょうど1回ずつ出る。
// しかも番号が1つ違うだけで形も色も変わるので、続けて登録した人どうしが似ない。
for (let n = 0; n < AVATAR_COUNT; n++) {
    const file = `robot-${String(n + 1).padStart(3, '0')}.svg`;
    fs.writeFileSync(path.join(OUT, 'avatars', file), robot(shapes[n % SHAPE_COUNT], NEON[n % NEON.length]));
}
console.log(`images/ に代わりの画像3つと、ロボット ${AVATAR_COUNT} 体を作りました`);
