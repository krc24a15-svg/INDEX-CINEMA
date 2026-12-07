<?php
// エラー出力を抑制してJSON形式を維持する
ini_set('display_errors', 0);
error_reporting(E_ALL);

// 絶対パスでインクルード
include __DIR__ . '/../db.php';

header('Content-Type: application/json');

if (isset($_SESSION['user'])) {
    // DBから最新情報を取得しなおす（セッション情報は古い可能性があるため）
    // パフォーマンスを気にするならセッション更新時にここも更新する設計が良いが、今回はシンプルに
    try {
        $stmt = $pdo->prepare("SELECT * FROM users WHERE user_id = ?");
        // セッションに user_id がない（古いセッション構造）場合のフォールバックのために id もチェックなどの配慮が必要かもしれないが
        // ここでは user_id を正とする。もしログインロジック側で id というキーを使っていたらそこも直す必要があるが
        // エラー内容からしてDBカラムの問題なので user_id に合わせる。
        $uid = $_SESSION['user']['user_id'] ?? $_SESSION['user']['id'] ?? null;
        
        if (!$uid) {
            throw new Exception("User ID not found in session");
        }

        $stmt->execute([$uid]);
        $freshUser = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($freshUser) {
             // パスワードは返さない
             unset($freshUser['password']);
             echo json_encode([
                'loggedIn' => true,
                'user' => $freshUser
             ]);
        } else {
             // ユーザー削除済みなどの場合
             session_destroy();
             echo json_encode(['loggedIn' => false]);
        }
    } catch (Exception $e) {
        echo json_encode(['loggedIn' => false, 'error' => $e->getMessage()]);
    }
} else {
    echo json_encode([
        'loggedIn' => false
    ]);
}
?>
