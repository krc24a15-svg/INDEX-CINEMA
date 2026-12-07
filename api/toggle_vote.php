<?php
require_once '../db.php';
header('Content-Type: application/json');

if (!isset($_SESSION['user'])) {
    echo json_encode(['success' => false, 'message' => 'ログインが必要です']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
$review_id = $input['review_id'] ?? null;
$vote_type = $input['vote_type'] ?? 'good'; // 'good' or 'bad'
$user_id = $_SESSION['user']['user_id'];

if (!$review_id) {
    echo json_encode(['success' => false, 'message' => 'Review ID required']);
    exit;
}

if (!in_array($vote_type, ['good', 'bad'])) {
    echo json_encode(['success' => false, 'message' => 'Invalid vote type']);
    exit;
}

try {
    // Check existing vote
    $stmt = $pdo->prepare("SELECT vote_id, vote_type FROM review_votes WHERE review_id = ? AND user_id = ?");
    $stmt->execute([$review_id, $user_id]);
    $existing = $stmt->fetch(PDO::FETCH_ASSOC);

    $current_status = null; // null, 'good', 'bad'

    if ($existing) {
        if ($existing['vote_type'] === $vote_type) {
            // Same vote -> Delete (Toggle Off)
            $del = $pdo->prepare("DELETE FROM review_votes WHERE vote_id = ?");
            $del->execute([$existing['vote_id']]);
            $current_status = null;
        } else {
            // Different vote -> Update (Switch)
            $upd = $pdo->prepare("UPDATE review_votes SET vote_type = ? WHERE vote_id = ?");
            $upd->execute([$vote_type, $existing['vote_id']]);
            $current_status = $vote_type;
        }
    } else {
        // New vote -> Insert
        $ins = $pdo->prepare("INSERT INTO review_votes (review_id, user_id, vote_type) VALUES (?, ?, ?)");
        $ins->execute([$review_id, $user_id, $vote_type]);
        $current_status = $vote_type;
    }

    // Get new counts
    $countGood = $pdo->prepare("SELECT COUNT(*) as cx FROM review_votes WHERE review_id = ? AND vote_type = 'good'");
    $countGood->execute([$review_id]);
    $goodCount = $countGood->fetch(PDO::FETCH_ASSOC)['cx'];

    $countBad = $pdo->prepare("SELECT COUNT(*) as cx FROM review_votes WHERE review_id = ? AND vote_type = 'bad'");
    $countBad->execute([$review_id]);
    $badCount = $countBad->fetch(PDO::FETCH_ASSOC)['cx'];

    echo json_encode([
        'success' => true,
        'my_vote' => $current_status,
        'good_count' => $goodCount,
        'bad_count' => $badCount
    ]);

} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>
