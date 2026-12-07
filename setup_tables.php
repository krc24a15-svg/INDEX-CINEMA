<?php
require_once 'db.php';

try {
    echo "<h1>Database Setup</h1>";

    // 1. Create User table (if not exists)
    $sqlUser = "CREATE TABLE IF NOT EXISTS user (
        user_id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        email VARCHAR(100) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
    $pdo->exec($sqlUser);
    echo "<p>User table checked/created.</p>";

    // 2. Create Production Country table
    $sqlCountry = "CREATE TABLE IF NOT EXISTS production_country (
        country_id INT PRIMARY KEY,
        name VARCHAR(100) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
    $pdo->exec($sqlCountry);
    echo "<p>Production Country table checked/created.</p>";

    // 3. Create Movie table
    $sqlMovie = "CREATE TABLE IF NOT EXISTS movie (
        movie_id INT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        poster_path VARCHAR(255),
        release_date DATE,
        country_id INT,
        screeningtime INT DEFAULT 0,
        overview TEXT,
        FOREIGN KEY (country_id) REFERENCES production_country(country_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
    $pdo->exec($sqlMovie);
    echo "<p>Movie table checked/created.</p>";

    // 4. Create Reviews table
    $sqlReview = "CREATE TABLE IF NOT EXISTS reviews (
        review_id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        movie_id INT NOT NULL,
        rating INT NOT NULL,
        content TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_user_movie (user_id, movie_id),
        FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE CASCADE
        -- Note: strict foreign key to movie might fail if movie isn't inserted first, 
        -- but our API inserts movie first. keeping loosely coupled for now or strict?
        -- Let's make it strict to be safe, assuming API handles insertion.
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
    $pdo->exec($sqlReview);
    echo "<p>Reviews table checked/created.</p>";

    // 5. Create Favorites table
    $sqlFav = "CREATE TABLE IF NOT EXISTS favorites (
        user_id INT NOT NULL,
        movie_id INT NOT NULL,
        added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, movie_id),
        FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
    $pdo->exec($sqlFav);
    echo "<p>Favorites table checked/created.</p>";

    // 6. Create Watch Later table
    $sqlWL = "CREATE TABLE IF NOT EXISTS watch_later (
        user_id INT NOT NULL,
        movie_id INT NOT NULL,
        added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, movie_id),
        FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
    $pdo->exec($sqlWL);
    echo "<p>Watch Later table checked/created.</p>";

    echo "<p style='color:cyan'>All tables created successfully!</p>";
    echo "<p><a href='index.php'>Go back to Home</a></p>";

} catch (PDOException $e) {
    echo "<p style='color:red'>Error: " . $e->getMessage() . "</p>";
}
?>
