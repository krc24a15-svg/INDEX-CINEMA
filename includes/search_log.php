<?php
/**
 * 検索されたキーワードを記録する（「よく検索されているキーワード」ランキング用）
 *
 * search.php を開いたときに呼ぶ。表は init_db.sql の search_logs。
 *   ・誰が検索したかは残さない。同じ人の重複を数えないために、セッションIDを
 *     ハッシュ（元に戻せない値）にしたものだけを残す
 *   ・同じ人が同じ言葉を続けて検索しても（再読み込み・ページ送りなど）、30分に1回しか記録しない
 *   ・URL のような言葉は記録しない（ランキングを宣伝に使われないように）
 *   ・30日より前の記録は、ときどき消す
 */

const SEARCH_LOG_MAX_LENGTH = 50;
const SEARCH_LOG_SAME_WORD_SECONDS = 30 * 60;
const SEARCH_LOG_KEEP_DAYS = 30;

/** 記録・集計に使う形にそろえる（前後の空白を取り、続いた空白は1つに） */
function normalize_search_keyword(string $keyword): string
{
    $keyword = preg_replace('/[\s　]+/u', ' ', $keyword) ?? '';
    return mb_substr(trim($keyword), 0, SEARCH_LOG_MAX_LENGTH);
}

function record_search_keyword(PDO $pdo, string $keyword): void
{
    $keyword = normalize_search_keyword($keyword);
    if ($keyword === '' || preg_match('#https?://|www\.|\.(com|net|jp)\b#i', $keyword)) {
        return;
    }

    // 同じ人が同じ言葉を30分以内にもう一度検索したときは数えない
    $now = time();
    $key = mb_strtolower($keyword);
    $recent = $_SESSION['search_logged'] ?? [];
    $recent = array_filter($recent, fn($time) => $now - $time < SEARCH_LOG_SAME_WORD_SECONDS);
    if (isset($recent[$key])) {
        return;
    }
    $recent[$key] = $now;
    $_SESSION['search_logged'] = $recent;

    try {
        $stmt = $pdo->prepare('INSERT INTO search_logs (keyword, visitor_hash) VALUES (?, ?)');
        $stmt->execute([$keyword, hash('sha256', session_id())]);

        // 100回に1回、古い記録を消す（毎回だと無駄に重い）
        if (random_int(1, 100) === 1) {
            $pdo->exec('DELETE FROM search_logs WHERE searched_at < NOW() - INTERVAL ' . SEARCH_LOG_KEEP_DAYS . ' DAY');
        }
    } catch (PDOException $e) {
        // 記録できなくても検索そのものは続ける
        error_log('[search_log] ' . $e->getMessage());
    }
}
