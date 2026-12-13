<?php
/**
 * 今、日本の映画館で上映中の映画（自動判定）
 *
 * 以前は上映中の作品を手でリストにしていたが（js/data/now-showing.js、今は削除済み）、
 * 更新しないとすぐ古くなる（1年前の作品が「上映中」のまま残っていた）。
 * そこで TMDB の「日本での劇場公開日」から自動で判定する。
 *
 * 判定のしかた（映画館は人気のある作品ほど長く上映する、という考え方に近づける）:
 *   ・日本で劇場公開されてから 30日以内        → すべて上映中
 *   ・31〜90日                                 → 注目度（TMDB の popularity）の高い上位30作品だけ上映中
 *   ・91日以上                                 → 自動では上映中にしない
 *   ※ あくまで推測。本当の上映スケジュールは映画館にしか分からない。
 *     ロングランや再上映の例外は、管理者ページで直せるようにする予定。
 *
 * 使い方（JS側）:
 *   fetch('api/now_showing.php?language=ja-JP')
 *   → {"updated_at": "...", "rules": {...}, "jp": [映画...], "foreign": [映画...]}
 *     jp = 邦画（元の言語が日本語）、foreign = 洋画。どちらも注目度の高い順。
 *     映画には jp_release_date（日本で最後に劇場公開された日。再上映ならその日）が付く。
 *
 * 守り・保存（6時間）・日本の公開日の調べ方は includes/japan_releases.php で共通。
 */
require_once __DIR__ . '/../includes/japan_releases.php';

const ALL_DAYS = 30;      // この日数以内はすべて上映中
const POPULAR_DAYS = 90;  // この日数以内は、注目度の高い作品だけ上映中
const POPULAR_TOP = 30;   // 31〜90日のうち、上映中にする作品の数
const MAX_PAGES = 10;     // 30日以内の作品を何ページ（1ページ20作品）まで調べるか

japan_list_endpoint('now_showing', function (string $language): ?array {
    $today = date('Y-m-d');
    $day = fn(int $n) => date('Y-m-d', strtotime("-{$n} days"));

    // 1. 公開30日以内：全部
    $recent = japan_discover($language, $day(ALL_DAYS), $today, MAX_PAGES);
    // 2. 公開31〜90日：注目度の上位だけ（japan_discover は注目度の高い順に返す）
    $older = japan_discover($language, $day(POPULAR_DAYS), $day(ALL_DAYS + 1), 2);
    if ($recent === null || $older === null) {
        return null;
    }
    $movies = $recent + array_slice($older, 0, POPULAR_TOP, true);

    // 3. 日本で今日までに劇場公開された日のうち一番新しい日（再上映ならその日）
    $dates = japan_theatrical_dates(array_keys($movies));
    $items = [];
    foreach ($movies as $id => $movie) {
        $past = array_filter($dates[$id] ?? [], fn($date) => $date <= $today);
        $items[] = japan_movie_item($movie, ['jp_release_date' => $past ? max($past) : null]);
    }

    return [
        'rules' => ['all_days' => ALL_DAYS, 'popular_days' => POPULAR_DAYS, 'popular_top' => POPULAR_TOP],
    ] + japan_split_by_origin($items);
});
