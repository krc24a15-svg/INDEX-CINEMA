// =============================================================
// 今、日本の映画館で上映中の映画（自動判定）
// =============================================================
// 判定はサーバー（api/now_showing.php）が TMDB の「日本での劇場公開日」から行う。
//   公開30日以内はすべて / 31〜90日は注目度の高い上位30作品
// 1ページで何度呼んでも、問い合わせは1回だけ。
//
//   const { jp, foreign, ids } = await getNowShowing();
//   jp / foreign : 邦画・洋画の映画の配列（注目度の高い順）
//   ids          : 上映中の映画IDの Set（バッジの判定に使う）

import { apiLang } from "./lang.js";

let request = null;

export function getNowShowing() {
    request ??= fetch(`api/now_showing.php?language=${encodeURIComponent(apiLang())}`)
        .then(res => {
            if (!res.ok) throw new Error(`now_showing: ${res.status}`);
            return res.json();
        })
        .then(data => ({
            ...data,
            ids: new Set([...data.jp, ...data.foreign].map(movie => movie.id)),
        }))
        .catch(e => {
            request = null; // 失敗したら、次に呼ばれたときにもう一度試す
            throw e;
        });
    return request;
}
