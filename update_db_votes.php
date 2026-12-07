<?php
require_once 'db.php';

try {
    echo "<h1>DB Update for Good/Bad Votes</h1>";

    // 1. Drop old table if exists (to recreate with new schema)
    $pdo->exec("DROP TABLE IF EXISTS review_likes");
    echo "<p>Dropped old 'review_likes' table.</p>";

    // 2. Create review_votes table
    $sqlVotes = "CREATE TABLE IF NOT EXISTS review_votes (
        vote_id INT AUTO_INCREMENT PRIMARY KEY,
        review_id INT NOT NULL,
        user_id INT NOT NULL,
        vote_type ENUM('good', 'bad') NOT NULL, 
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_review_user (review_id, user_id),
        FOREIGN KEY (review_id) REFERENCES reviews(review_id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
    $pdo->exec($sqlVotes);
    echo "<p>Created 'review_votes' table with good/bad support.</p>";

    echo "<p style='color:cyan'>Database updated successfully!</p>";
    echo "<p><a href='index.php'>Go back to Home</a></p>";

} catch (PDOException $e) {
    echo "<p style='color:red'>Error: " . $e->getMessage() . "</p>";
}
?>
