-- データベースの初期化用SQL
-- phpMyAdminの「インポート」タブからこのファイルを読み込ませるか、SQLタブに貼り付けて実行してください。

SET FOREIGN_KEY_CHECKS = 0;

-- 1. ユーザーテーブル (users)
CREATE TABLE IF NOT EXISTS `users` (
  `user_id` int(11) NOT NULL AUTO_INCREMENT,
  `username` varchar(32) NOT NULL,
  `password` char(60) NOT NULL,
  `nickname` varchar(50) DEFAULT NULL,
  `avatar_path` varchar(255) DEFAULT NULL,
  `bio` text DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. 制作国マスタ (production_country) -- movieより先に作る必要あり
CREATE TABLE IF NOT EXISTS `production_country` (
  `country_id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  PRIMARY KEY (`country_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 日本(JP)のデータがない場合のために挿入
INSERT IGNORE INTO `production_country` (`country_id`, `name`) VALUES (392, 'Japan');


-- 3. 映画テーブル (movie)
CREATE TABLE IF NOT EXISTS `movie` (
  `movie_id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `poster_path` varchar(255) DEFAULT NULL,
  `release_date` date DEFAULT NULL,
  `country_id` int(11) DEFAULT NULL,
  `screeningtime` int(11) DEFAULT 0,
  `overview` text DEFAULT NULL,
  PRIMARY KEY (`movie_id`),
  KEY `country_id` (`country_id`),
  CONSTRAINT `movie_ibfk_1` FOREIGN KEY (`country_id`) REFERENCES `production_country` (`country_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- 4. レビューテーブル (reviews)
CREATE TABLE IF NOT EXISTS `reviews` (
  `review_id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `movie_id` int(11) NOT NULL,
  `rating` int(11) NOT NULL,
  `content` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`review_id`),
  UNIQUE KEY `uq_user_movie` (`user_id`,`movie_id`),
  KEY `user_id` (`user_id`),
  /* usersテーブルを参照するように変更 */
  CONSTRAINT `reviews_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- 5. お気に入りテーブル (favorites)
CREATE TABLE IF NOT EXISTS `favorites` (
  `user_id` int(11) NOT NULL,
  `movie_id` int(11) NOT NULL,
  `added_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`user_id`,`movie_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `favorites_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- 6. 後で見るテーブル (watch_later)
CREATE TABLE IF NOT EXISTS `watch_later` (
  `user_id` int(11) NOT NULL,
  `movie_id` int(11) NOT NULL,
  `added_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`user_id`,`movie_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `watch_later_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;
