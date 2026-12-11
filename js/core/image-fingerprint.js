// =============================================================
// 見た目がほぼ同じ画像を見分ける（画像の「指紋」）
// =============================================================
// TMDB には、同じ場面写真が別のファイルとして何度も登録されていることがある
// （別の人が、大きさや明るさを少し変えて登録している）。
// ファイル名が違うので、名前では同じ写真だと分からない。
//
// そこで画像を 9×8 マスの白黒に縮め、「右どなりのマスより明るいか」を
// 64個の 0/1 にする（difference hash）。大きさや明るさが少し違っても、
// 縮めてしまえば同じ並びになるので、64個のうち違うところが少なければ「同じ写真」とみなす。
//
// 画像の中身を読むには、画像サーバーの許可（CORS）が必要。
// TMDB の画像サーバーは Access-Control-Allow-Origin: * を返すので読める。

const SAME_PHOTO_MAX_DIFF = 16; // 64個のうち、これ以下しか違わなければ同じ写真
// （12 では切り取り方や色合いだけ違う同じ場面が残った。16 で別の場面を間違えて除くことはなかった）
const LOAD_TIMEOUT_MS = 5000;
const COLS = 9;
const ROWS = 8;
const CELL = 16; // 1マスを 16×16 個の点の平均で決める

/** 画像を読み込む（中身を読めるように crossOrigin を付ける） */
function loadImage(url) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        const timer = setTimeout(() => reject(new Error("timeout")), LOAD_TIMEOUT_MS);
        img.onload = () => { clearTimeout(timer); resolve(img); };
        img.onerror = () => { clearTimeout(timer); reject(new Error("load error")); };
        img.src = url;
    });
}

/** 画像の指紋（64個の 0/1）を作る。読めなければ null */
async function fingerprint(url) {
    try {
        const img = await loadImage(url);

        // いきなり 9×8 に縮めると、ブラウザによっては元画像の「一部の点」しか拾わず、
        // 同じ写真でも指紋がぶれる。そこで 144×128 に縮めてから、
        // 16×16 個ずつの点の平均を自分で計算して 9×8 マスにする（どこで計算しても同じ結果になる）。
        const width = COLS * CELL;
        const height = ROWS * CELL;
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, width, height);
        const { data } = ctx.getImageData(0, 0, width, height);

        // 各マスの明るさの平均
        const light = new Array(COLS * ROWS).fill(0);
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const i = (y * width + x) * 4;
                const cell = Math.floor(y / CELL) * COLS + Math.floor(x / CELL);
                light[cell] += data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
            }
        }

        // 各行で「右どなりより明るいか」を 0/1 にする（8行 × 8個 = 64個）
        const bits = [];
        for (let y = 0; y < ROWS; y++) {
            for (let x = 0; x < COLS - 1; x++) {
                bits.push(light[y * COLS + x] > light[y * COLS + x + 1] ? 1 : 0);
            }
        }
        return bits;
    } catch {
        return null; // 読めない画像は比べようがないので「別の写真」として扱う
    }
}

function difference(a, b) {
    let count = 0;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) count++;
    return count;
}

/**
 * 見た目がほぼ同じ画像を除いて、先頭から最大 limit 件を返す
 * @param {object[]} items  並べたい順のデータ
 * @param {(item) => string} urlOf  指紋をとるための小さい画像のURL
 * @param {number} limit
 */
export async function distinctImages(items, urlOf, limit) {
    // 全部は調べず、少し多めの候補だけ（重複で減る分の余裕）
    const candidates = items.slice(0, Math.ceil(limit * 1.6));
    const prints = await Promise.all(candidates.map(item => fingerprint(urlOf(item))));

    const kept = [];
    const keptPrints = [];
    candidates.forEach((item, i) => {
        if (kept.length >= limit) return;
        const print = prints[i];
        if (print && keptPrints.some(p => p && difference(p, print) <= SAME_PHOTO_MAX_DIFF)) return;
        kept.push(item);
        keptPrints.push(print);
    });
    return kept;
}
