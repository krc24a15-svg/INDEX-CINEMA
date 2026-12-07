<?php
require_once 'db.php';

try {
    echo "=== USERS TABLE ===\n";
    try {
        $stmt = $pdo->query("SELECT user_id, username FROM users"); // Try 'users'
        $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($users as $u) {
            echo "ID: {$u['user_id']}, Name: {$u['username']}\n";
        }
    } catch (Exception $e) {
        echo "Failed to select from users: " . $e->getMessage() . "\n";
    }

    echo "\n=== FAVORITES TABLE ===\n";
    try {
        $stmt = $pdo->query("SELECT * FROM favorites LIMIT 20");
        $favs = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo "Count: " . count($favs) . " (showing max 20)\n";
        foreach ($favs as $f) {
            echo "User: {$f['user_id']}, Movie: {$f['movie_id']}, Added: {$f['added_at']}\n";
        }
    } catch (Exception $e) {
        echo "Failed to select from favorites: " . $e->getMessage() . "\n";
    }

    echo "\n=== WATCH LATER TABLE ===\n";
    try {
        $stmt = $pdo->query("SELECT * FROM watch_later LIMIT 20");
        $wls = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo "Count: " . count($wls) . " (showing max 20)\n";
        foreach ($wls as $w) {
            echo "User: {$w['user_id']}, Movie: {$w['movie_id']}, Added: {$w['added_at']}\n";
        }
    } catch (Exception $e) {
        echo "Failed to select from watch_later: " . $e->getMessage() . "\n";
    }
    
    echo "\n=== MOVIE TABLE ===\n";
    try {
        $stmt = $pdo->query("SELECT count(*) as cnt FROM movie");
        $res = $stmt->fetch(PDO::FETCH_ASSOC);
        echo "Movie count: " . $res['cnt'] . "\n";
    } catch (Exception $e) {
        echo "Failed to select from movie: " . $e->getMessage() . "\n";
    }

} catch (PDOException $e) {
    echo "Fatal Error: " . $e->getMessage() . "\n";
}
?>
