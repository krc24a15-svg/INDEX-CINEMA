<?php
ini_set('display_errors', 1);
error_reporting(E_ALL);

echo "Start...\n";
require_once __DIR__ . '/db.php';

if (isset($pdo)) {
    echo "PDO Connection Successful.\n";
    $stmt = $pdo->query("SELECT COUNT(*) FROM movie");
    $count = $stmt->fetchColumn();
    echo "Movie count: $count\n";
} else {
    echo "PDO variable not set.\n";
}
?>
