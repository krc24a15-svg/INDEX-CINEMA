<?php
require_once '../db.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Invalid request method']);
    exit;
}

if (!isset($_SESSION['user'])) {
    echo json_encode(['success' => false, 'message' => 'Not logged in']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);

$user_id = $_SESSION['user']['user_id'];
$review_id = $input['review_id'] ?? null;

if (!$review_id) {
    echo json_encode(['success' => false, 'message' => 'Missing review ID']);
    exit;
}

try {
    // 自分のレビューか確認
    $checkStmt = $pdo->prepare("SELECT user_id FROM reviews WHERE review_id = ?");
    $checkStmt->execute([$review_id]);
    $review = $checkStmt->fetch(PDO::FETCH_ASSOC);

    if (!$review) {
        echo json_encode(['success' => false, 'message' => 'Review not found']);
        exit;
    }

    if ($review['user_id'] != $user_id) {
        echo json_encode(['success' => false, 'message' => 'Unauthorized']);
        exit;
    }

    // 削除実行 (外部キー制約がある場合、関連データも消す必要があるかも。review_votesなど)
    // 通常はON DELETE CASCADEが設定されていることを期待するが、念の為トランザクションを使うか、設定を確認。
    // ここでは単純にDELETEを試みる。
    
    // トランザクション推奨
    $pdo->beginTransaction();

    // 先にVotesを削除 (CASCADEがない場合の保険)
    $stmtVotes = $pdo->prepare("DELETE FROM review_votes WHERE review_id = ?");
    $stmtVotes->execute([$review_id]);

    $stmt = $pdo->prepare("DELETE FROM reviews WHERE review_id = ?");
    $stmt->execute([$review_id]);
    
    $pdo->commit();

    echo json_encode(['success' => true, 'message' => 'Review deleted successfully']);
} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    echo json_encode(['success' => false, 'message' => 'Database error: ' . $e->getMessage()]);
}
?>
