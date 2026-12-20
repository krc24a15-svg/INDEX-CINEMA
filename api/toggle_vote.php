<?php
/**
 * レビューに Good / Bad を投票する（POST, ログイン必須） body: {review_id, vote_type: good|bad}
 * 同じ投票をもう一度押すと取り消し、逆を押すと切り替え
 */
require_once __DIR__ . '/../includes/api.php';

require_post();
$userId = require_login();
$input = json_input();
$reviewId = positive_int($input['review_id'] ?? null) ?? json_error(t('api.reviewIdRequired'));
$voteType = $input['vote_type'] ?? 'good';
if (!in_array($voteType, ['good', 'bad'], true)) {
    json_error(t('api.badVote'));
}

try {
    $stmt = $pdo->prepare('SELECT vote_id, vote_type FROM review_votes WHERE review_id = ? AND user_id = ?');
    $stmt->execute([$reviewId, $userId]);
    $existing = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($existing && $existing['vote_type'] === $voteType) {
        $pdo->prepare('DELETE FROM review_votes WHERE vote_id = ?')->execute([$existing['vote_id']]);
        $myVote = null;
    } elseif ($existing) {
        $pdo->prepare('UPDATE review_votes SET vote_type = ? WHERE vote_id = ?')->execute([$voteType, $existing['vote_id']]);
        $myVote = $voteType;
    } else {
        $pdo->prepare('INSERT INTO review_votes (review_id, user_id, vote_type) VALUES (?, ?, ?)')->execute([$reviewId, $userId, $voteType]);
        $myVote = $voteType;
    }

    $count = $pdo->prepare("SELECT SUM(vote_type = 'good'), SUM(vote_type = 'bad') FROM review_votes WHERE review_id = ?");
    $count->execute([$reviewId]);
    [$good, $bad] = $count->fetch(PDO::FETCH_NUM);

    json_response([
        'success'    => true,
        'my_vote'    => $myVote,
        'good_count' => (int) $good,
        'bad_count'  => (int) $bad,
    ]);
} catch (PDOException $e) {
    json_error(t('api.voteFailed'), 500, $e);
}
