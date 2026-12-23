<?php
/**
 * 検索されたキーワードを記録する（「よく検索されているキーワード」ランキング用）
 *
 * search.php を開いたときに呼ぶ。表は init_db.sql の search_logs。
 *   ・誰が検索したかは残さない。同じ人の重複を数えないために、IP アドレスを
 *     このサイトだけの秘密の値と混ぜてハッシュ（元に戻せない値）にしたものだけを残す
 *     （以前はセッションIDで見分けていたが、クッキーを送らずに何度も検索すると、
 *       毎回別の人として数えられ、好きな言葉をランキングの上位に載せられた）
 *   ・同じ IP アドレスから記録するのは、1時間に SEARCH_LOG_MAX_PER_HOUR 回まで
 *   ・同じ人が同じ言葉を続けて検索しても（再読み込み・ページ送りなど）、30分に1回しか記録しない
 *   ・URL のような言葉は記録しない（ランキングを宣伝に使われないように）
 *   ・30日より前の記録は、ときどき消す
 */

const SEARCH_LOG_MAX_LENGTH = 50;   // 記録する長さ（ランキングに出す言葉）
const SEARCH_QUERY_MAX_LENGTH = 200; // 検索そのものに使う長さ（長い副題付きの題名も探せるように）
const SEARCH_LOG_MAX_PER_HOUR = 30;
const SEARCH_LOG_SAME_WORD_SECONDS = 30 * 60;
const SEARCH_LOG_KEEP_DAYS = 30;

/** 検索に使う形にそろえる（前後の空白を取り、続いた空白は1つに） */
function clean_search_query(string $query): string
{
    $query = preg_replace('/[\s　]+/u', ' ', $query) ?? '';
    return mb_substr(trim($query), 0, SEARCH_QUERY_MAX_LENGTH);
}

/** 記録・集計に使う形（clean_search_query をさらに SEARCH_LOG_MAX_LENGTH 文字までに） */
function normalize_search_keyword(string $keyword): string
{
    return mb_substr(clean_search_query($keyword), 0, SEARCH_LOG_MAX_LENGTH);
}

/** 検索した人を見分ける値（IP アドレス＋秘密の値のハッシュ。元の IP アドレスには戻せない） */
function search_visitor_hash(): string
{
    return hash_hmac('sha256', $_SERVER['REMOTE_ADDR'] ?? 'unknown', search_log_secret());
}

/**
 * ハッシュに混ぜる、このサイトだけの秘密の値（storage/ に保存。最初に使うときに作る）
 * 秘密の値を混ぜないと、IP アドレスは数に限りがあるので、全部試せば元の IP アドレスがわかってしまう
 */
function search_log_secret(): string
{
    $file = __DIR__ . '/../storage/search_log_secret';
    $secret = is_file($file) ? trim((string) file_get_contents($file)) : '';
    if (strlen($secret) < 64) {
        $secret = bin2hex(random_bytes(32));
        file_put_contents($file, $secret, LOCK_EX);
    }
    return $secret;
}

function record_search_keyword(PDO $pdo, string $keyword): void
{
    $keyword = normalize_search_keyword($keyword);
    if ($keyword === '' || preg_match('#https?://|www\.|\.(com|net|jp)\b#i', $keyword)) {
        return;
    }

    // 同じ IP アドレスからの記録が多すぎるときは数えない（自動で何度も送ってランキングを動かされないように）
    if (!rate_limit_hit('search_log:' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown'), SEARCH_LOG_MAX_PER_HOUR, 3600)) {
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
        $stmt->execute([$keyword, search_visitor_hash()]);

        // 100回に1回、古い記録を消す（毎回だと無駄に重い）
        if (random_int(1, 100) === 1) {
            $pdo->exec('DELETE FROM search_logs WHERE searched_at < NOW() - INTERVAL ' . SEARCH_LOG_KEEP_DAYS . ' DAY');
        }
    } catch (PDOException $e) {
        // 記録できなくても検索そのものは続ける
        error_log('[search_log] ' . $e->getMessage());
    }
}
