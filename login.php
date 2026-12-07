<?php include 'db.php'; ?>
<?php include 'title.php'; ?>
    
<h2>ログイン</h2>
    
    <form action="" method="POST">
        ユーザー名：<input type="text" name="username"><br>
        パスワード：<input type="password" name="password"><br>
        <input type="submit" value="ログイン">
    </form>
<a href="register.php">新規登録はこちら</a>
    
<?php
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $stmt = $pdo->prepare("SELECT * FROM users WHERE username = ?");
    $stmt->execute([$_POST['username']]);
    $user = $stmt->fetch();

    if ($user && password_verify($_POST['password'], $user['password'])) {
        $_SESSION['user'] = $user;
        header("Location: index.php");
    } else {
        echo "ログイン失敗";
    }
}
?>