// =============================================================
// 評価の数と点数を合わせて映画を並べる（ランキングの名作・年代別で共通）
// =============================================================

/**
 * 評価の数と点数を合わせた点数（ベイズ平均。IMDb のトップ250と同じ考え方）
 *   点数 ＝ (v ÷ (v + m)) × R ＋ (m ÷ (v + m)) × C
 *     R ＝ その作品の点数、v ＝ その作品の評価の数
 *     C ＝ 候補全体の平均点、m ＝ 引き寄せる強さ（候補の評価の数の何パーセント目かで決める）
 *   評価が少ない作品ほど点数が全体の平均点 C に引き寄せられる。
 *   「1人だけが10点を付けた作品」が上に来ず、点数が高くて評価も多い作品が上に来る。
 */
function weightedScore(movie, average, minVotes) {
    const v = movie.vote_count, r = movie.vote_average;
    return (v / (v + minVotes)) * r + (minVotes / (v + minVotes)) * average;
}

/** 小さい順に並べたときに、下から p（0〜1）の位置にある値（0.5 なら真ん中の値） */
function percentile(numbers, p) {
    const sorted = [...numbers].sort((a, b) => a - b);
    return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}

/**
 * 候補全体を、評価の数と点数を合わせた点数の高い順に並べた新しい配列を返す
 *   ページごとに並べ替えると順位がページをまたいで逆転するので、必ず候補全体をまとめて渡す
 * @param {object[]} movies TMDB の映画（vote_average, vote_count）
 * @param {object} options
 *   votesPercentile : m を候補の評価の数の何パーセント目にするか（0〜1。大きいほど評価の少ない作品を強く割り引く）
 *     ・ランキングの名作は候補が全部500件以上の評価を持つので 0.5（真ん中の値）で十分
 *     ・年代別は評価が数件しかない作品も候補に入り、0.5 だと評価1件で10点の作品やライブ映像が
 *       上位に来たので 0.9 にしている
 */
export function sortByWeightedScore(movies, { votesPercentile = 0.5 } = {}) {
    if (movies.length === 0) return [];
    const average = movies.reduce((sum, movie) => sum + movie.vote_average, 0) / movies.length;
    // 公開されたばかりの年は評価のない作品が多く、m が 0 になると 0 ÷ 0 で計算できないので最低 1 にする
    const minVotes = Math.max(1, percentile(movies.map(movie => movie.vote_count), votesPercentile));
    return movies
        .map(movie => ({ movie, score: weightedScore(movie, average, minVotes) }))
        .sort((a, b) => b.score - a.score)
        .map(({ movie }) => movie);
}
