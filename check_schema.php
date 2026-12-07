<?php
require_once 'db.php';

try {
    echo "=== FAVORITES COLUMNS ===\n";
    $stmt = $pdo->query("DESCRIBE favorites");
    $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($columns as $col) {
        echo $col['Field'] . "\n";
    }

    echo "\n=== WATCH_LATER COLUMNS ===\n";
    $stmt = $pdo->query("DESCRIBE watch_later");
    $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($columns as $col) {
        echo $col['Field'] . "\n";
    }

} catch (PDOException $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
?>
