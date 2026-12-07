<?php
require_once 'db.php';

try {
    echo "<h1>Debug Info</h1>";
    
    // Check User ID from session
    if (isset($_SESSION['user'])) {
        echo "Logged in User ID: " . $_SESSION['user']['user_id'] . "<br>";
    } else {
        echo "Not logged in.<br>";
        // Force User ID 1 for testing if needed, or exit
        // $user_id = 1; 
    }

    if (isset($_SESSION['user'])) {
        $user_id = $_SESSION['user']['user_id'];
        
        // Check Favorites
        $stmt = $pdo->prepare("SELECT * FROM favorites WHERE user_id = ?");
        $stmt->execute([$user_id]);
        $favs = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo "<h2>Favorites count: " . count($favs) . "</h2>";
        echo "<pre>"; print_r($favs); echo "</pre>";
        
        // Check Watch Later
        $stmt = $pdo->prepare("SELECT * FROM watch_later WHERE user_id = ?");
        $stmt->execute([$user_id]);
        $wls = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo "<h2>Watch Later count: " . count($wls) . "</h2>";
        echo "<pre>"; print_r($wls); echo "</pre>";

        // Check if movies exist for these favorites
        if (count($favs) > 0) {
            echo "<h3>Checking Movie IDs in Favorites</h3>";
            foreach ($favs as $f) {
                $mid = $f['movie_id'];
                $check = $pdo->prepare("SELECT * FROM movie WHERE movie_id = ?");
                $check->execute([$mid]);
                $m = $check->fetch(PDO::FETCH_ASSOC);
                echo "Movie ID $mid: " . ($m ? "Found (" . $m['title'] . ")" : "NOT FOUND") . "<br>";
            }
        }
    }
    
} catch (PDOException $e) {
    echo "Error: " . $e->getMessage();
}
?>
