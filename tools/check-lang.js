// =============================================================
// 翻訳の辞書（lang/*.json）を点検する道具
// =============================================================
// 使い方（プロジェクトのフォルダで）:  node tools/check-lang.js
//
// 日本語（lang/ja.json）を基準にして、ほかの言語の辞書を比べる。
//   ・エラー（直す必要があるもの。1つでもあれば終了コード 1）
//       - JSON として読めない
//       - _meta（name / tmdb / locale）が足りない
//       - 日本語にない言葉がある（名前の打ち間違いのことが多い）
//       - 差し込みの目印 {0} {1} … が日本語と合わない（画面に「{0}」が出たり、値が抜けたりする）
//       - コードで使っている言葉が、日本語の辞書にない
//   ・お知らせ（画面は壊れないもの）
//       - まだ訳していない言葉（画面では英語 → 日本語の順で代わりが出る）
//
// 数で形が変わる言葉（〇〇.one / 〇〇.other）は、まとめて 1 つの言葉として比べる。

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const LANG_DIR = path.join(ROOT, "lang");
const BASE = "ja";
const PLURAL = /\.(zero|one|two|few|many|other)$/;

let errors = 0;
const error = message => { errors++; console.log(`  ✗ ${message}`); };

function load(code) {
    const file = path.join(LANG_DIR, `${code}.json`);
    try {
        return JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (e) {
        error(`${code}.json を JSON として読めません: ${e.message}`);
        return null;
    }
}

/** 差し込みの目印（{0} {1} …）の集まり */
const placeholders = value => [...new Set(String(value).match(/\{\d+\}/g) || [])].sort().join(" ");

/** 〇〇.one / 〇〇.other を 〇〇 にまとめた「言葉の名前 → 中身の一覧」 */
function entries(dict) {
    const map = new Map();
    for (const [key, value] of Object.entries(dict)) {
        if (key === "_meta") continue;
        const name = key.replace(PLURAL, "");
        if (!map.has(name)) map.set(name, []);
        map.get(name).push(value);
    }
    return map;
}

// ---- 1. 言語ごとの辞書を日本語と比べる ----
const codes = fs.readdirSync(LANG_DIR).filter(f => f.endsWith(".json")).map(f => f.slice(0, -5));
const base = load(BASE);
if (!base) process.exit(1);
const baseEntries = entries(base);

for (const code of codes) {
    console.log(`\n[${code}]`);
    const dict = code === BASE ? base : load(code);
    if (!dict) continue;
    for (const field of ["name", "tmdb", "locale"]) {
        if (!dict._meta?.[field]) error(`_meta.${field} がありません`);
    }
    if (code === BASE) {
        console.log(`  言葉の数: ${baseEntries.size}`);
        continue;
    }
    const own = entries(dict);
    const missing = [...baseEntries.keys()].filter(name => !own.has(name));
    for (const [name, values] of own) {
        if (!baseEntries.has(name)) {
            error(`日本語にない言葉: ${name}`);
            continue;
        }
        const expected = placeholders(baseEntries.get(name).join(" "));
        for (const value of values) {
            if (placeholders(value) !== expected) {
                error(`${name} の差し込みの目印が日本語と違います（日本語: ${expected || "なし"} / ${code}: ${placeholders(value) || "なし"}）`);
            }
        }
    }
    console.log(`  訳した言葉: ${own.size} / ${baseEntries.size}`);
    if (missing.length) {
        console.log(`  まだ訳していない言葉（代わりの言語で出ます）: ${missing.length}`);
        missing.slice(0, 20).forEach(name => console.log(`    - ${name}`));
        if (missing.length > 20) console.log(`    …ほか ${missing.length - 20}`);
    }
}

// ---- 2. コードで使っている言葉が、辞書にあるか ----
console.log("\n[コードで使っている言葉]");
function walk(dir, ext) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return ["node_modules", "vendor", "storage", ".git", "lang", "tools"].includes(entry.name) ? [] : walk(full, ext);
        return entry.name.endsWith(ext) ? [full] : [];
    });
}
const used = [];
for (const file of walk(ROOT, ".php")) {
    for (const m of fs.readFileSync(file, "utf8").matchAll(/\bt\('([^']+)'/g)) used.push([file, m[1]]);
}
for (const file of walk(path.join(ROOT, "js"), ".js")) {
    const src = fs.readFileSync(file, "utf8");
    for (const m of src.matchAll(/\btext\("([^"$]+)"/g)) used.push([file, "js." + m[1]]);
    for (const m of src.matchAll(/\bsection\("([^"$]+)"\)/g)) used.push([file, "js." + m[1] + ".*"]);
}
const baseKeys = Object.keys(base).map(key => key.replace(PLURAL, ""));
for (const [file, key] of used) {
    const found = key.endsWith(".*")
        ? baseKeys.some(k => k.startsWith(key.slice(0, -1)))
        : baseKeys.includes(key);
    if (!found) error(`${path.relative(ROOT, file)}: 辞書にない言葉 ${key}`);
}
console.log(`  調べた数: ${used.length}`);

console.log(errors ? `\nエラー ${errors} 件` : "\nエラーはありません");
process.exit(errors ? 1 : 0);
