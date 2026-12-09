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
        json_error('評価は1〜10で選んでください');
    }
    $content = trim((string) ($input['content'] ?? ''));
    if ($content === '') {
        json_error('コメントを入力してください');
    }
    if (mb_strlen($content) > REVIEW_MAX_LENGTH) {
        json_error('コメントは' . REVIEW_MAX_LENGTH . '文字以内で入力してください');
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
        json_error('レビューが見つかりません', 404);
    }
    if ((int) $ownerId !== $userId) {
        json_error('このレビューは操作できません', 403);
    }
}
