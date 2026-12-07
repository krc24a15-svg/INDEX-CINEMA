<?php
include 'db.php';

try {
    // Usersテーブルにカラムを追加
    // nickname: 表示名 (NULL許可)
    // avatar_path: アイコン画像のパス (NULL許可)
    // bio: 自己紹介 (NULL許可)
    
    // カラムが存在するかチェックしてから追加するロジック（簡易版：try-catchでエラー無視）
    
    $sqls = [
        "ALTER TABLE users ADD COLUMN nickname VARCHAR(50) DEFAULT NULL",
        "ALTER TABLE users ADD COLUMN avatar_path VARCHAR(255) DEFAULT NULL",
        "ALTER TABLE users ADD COLUMN bio TEXT DEFAULT NULL",
        "ALTER TABLE users ADD COLUMN created_at DATETIME DEFAULT CURRENT_TIMESTAMP"
    ];

    foreach ($sqls as $sql) {
        try {
            $pdo->exec($sql);
            echo "Executed: $sql <br>";
        } catch (PDOException $e) {
            // Already exists or error
            echo "Skipped (maybe exists): $sql - " . $e->getMessage() . "<br>";
        }
    }
    
    echo "Users table updated successfully.";

} catch (PDOException $e) {
    echo 'Error: ' . $e->getMessage();
}
?>
