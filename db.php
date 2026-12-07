<?php
$dsn = 'mysql:host=localhost;dbname=sinkyu;charset=utf8';
$user = 'root';
$pass = 'AdminDef';

try {
    $pdo = new PDO($dsn, $user, $pass);
} catch (PDOException $e) {
    exit('DB Connection failed: ' . $e->getMessage());
}

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}