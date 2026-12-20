<?php
/** レビュー入力のチェック */

const REVIEW_MAX_LENGTH = 2000;

/**
 * 評価(1〜10)と本文を検証して返す。不正ならエラーで終了。
 * @return array{0:int, 1:string}
 */
function validate_review_input(array $input): array
{
    $rating = filter_var($input['rating'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 10]]);
    if ($rating === false) {
        json_error(t('review.errRating'));
    }
    $content = trim((string) ($input['content'] ?? ''));
    if ($content === '') {
        json_error(t('review.errComment'));
    }
    if (mb_strlen($content) > REVIEW_MAX_LENGTH) {
        json_error(sprintf(t('review.errCommentLength'), REVIEW_MAX_LENGTH));
    }
    return [$rating, $content];
}

/** 自分のレビューか確認する。違えばエラーで終了 */
function require_own_review(PDO $pdo, int $reviewId, int $userId): void
{
    $stmt = $pdo->prepare('SELECT user_id FROM reviews WHERE review_id = ?');
    $stmt->execute([$reviewId]);
    $ownerId = $stmt->fetchColumn();
    if ($ownerId === false) {
        json_error(t('review.notFound'), 404);
    }
    if ((int) $ownerId !== $userId) {
        json_error(t('review.forbidden'), 403);
    }
}
