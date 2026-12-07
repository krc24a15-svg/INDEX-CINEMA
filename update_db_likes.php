<?php
require_once 'db.php';

try {
    echo "<h1>DB Update for Multiple Reviews & Likes</h1>";

    // 1. Remove Unique Constraint from reviews (Allow multiple reviews)
    // Check if index exists first to avoid error, or just try-catch drop
    try {
        $pdo->exec("ALTER TABLE reviews DROP INDEX uq_user_movie");
        echo "<p>Dropped unique constraint 'uq_user_movie' from reviews table.</p>";
    } catch (PDOException $e) {
        // Index might not exist or already dropped
        echo "<p>Notice: " . $e->getMessage() . " (Constraint might be already removed)</p>";
    }

    // 2. Create review_likes table
    $sqlLikes = "CREATE TABLE IF NOT EXISTS review_likes (
        like_id INT AUTO_INCREMENT PRIMARY KEY,
        review_id INT NOT NULL,
        user_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_review_user (review_id, user_id),
        FOREIGN KEY (review_id) REFERENCES reviews(review_id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
    $pdo->exec($sqlLikes);
    echo "<p>Created/Checked review_likes table.</p>";

    echo "<p style='color:cyan'>Database updated successfully!</p>";
    echo "<p><a href='index.php'>Go back to Home</a></p>";

} catch (PDOException $e) {
    echo "<p style='color:red'>Error: " . $e->getMessage() . "</p>";
}
?>
