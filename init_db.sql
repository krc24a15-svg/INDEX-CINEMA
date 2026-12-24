-- ============================================================
-- INDEX CINEMA データベース初期化SQL
-- ------------------------------------------------------------
-- phpMyAdminの「インポート」タブでこのファイルを読み込むか、
-- SQLタブに貼り付けて実行してください。
-- 新規環境用です（既存のテーブルは IF NOT EXISTS により変更されません）。
-- ============================================================

CREATE DATABASE IF NOT EXISTS `sinkyu` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE `sinkyu`;

SET FOREIGN_KEY_CHECKS = 0;

-- ------------------------------------------------------------
-- 1. ユーザー (users)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `user_id`     int(11)      NOT NULL AUTO_INCREMENT,
  `username`    varchar(32)  NOT NULL,
  `password`    char(60)     NOT NULL,              -- password_hash() の結果
  `nickname`    varchar(50)  DEFAULT NULL,          -- 表示名（未設定ならプロフィール編集へ誘導）
  `avatar_path` varchar(255) DEFAULT NULL,          -- uploads/ 内のアイコン画像パス
  `bio`         text         DEFAULT NULL,          -- 自己紹介
  `created_at`  datetime     NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uq_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 2. 制作国マスタ (production_country)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `production_country` (
  `country_id` int(11)      NOT NULL,
  `name`       varchar(100) NOT NULL,
  PRIMARY KEY (`country_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- お気に入り登録時のデフォルト国 (392 = 日本)
INSERT IGNORE INTO `production_country` (`country_id`, `name`) VALUES (392, 'Japan');

-- ------------------------------------------------------------
-- 3. 映画 (movie)
--    TMDBの映画IDをそのまま主キーに使う。
--    お気に入り・後で見るに登録されたときに最低限の情報を保存する。
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `movie` (
  `movie_id`      int(11)      NOT NULL,            -- TMDB movie id
  `title`         varchar(255) NOT NULL,
  `poster_path`   varchar(255) DEFAULT NULL,
  `release_date`  date         DEFAULT NULL,
  `country_id`    int(11)      DEFAULT NULL,
  `screeningtime` int(11)      DEFAULT 0,
  `overview`      text         DEFAULT NULL,
  PRIMARY KEY (`movie_id`),
  KEY `idx_country` (`country_id`),
  CONSTRAINT `fk_movie_country` FOREIGN KEY (`country_id`)
    REFERENCES `production_country` (`country_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 4. レビュー (reviews)
--    1ユーザーにつき1作品1レビュー（2回目以降は編集）
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `reviews` (
  `review_id`  int(11)   NOT NULL AUTO_INCREMENT,
  `user_id`    int(11)   NOT NULL,
  `movie_id`   int(11)   NOT NULL,                  -- TMDB movie id（movieテーブルに無くてもよい）
  `rating`     tinyint   NOT NULL,                  -- 1〜10
  `content`    text      DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT NULL ON UPDATE current_timestamp(),
  PRIMARY KEY (`review_id`),
  UNIQUE KEY `uq_user_movie` (`user_id`, `movie_id`),
  KEY `idx_movie` (`movie_id`),
  CONSTRAINT `fk_reviews_user` FOREIGN KEY (`user_id`)
    REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 5. レビューへのGood/Bad投票 (review_votes)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `review_votes` (
  `vote_id`    int(11)              NOT NULL AUTO_INCREMENT,
  `review_id`  int(11)              NOT NULL,
  `user_id`    int(11)              NOT NULL,
  `vote_type`  enum('good','bad')   NOT NULL,
  `created_at` timestamp            NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`vote_id`),
  UNIQUE KEY `uq_review_user` (`review_id`, `user_id`),
  CONSTRAINT `fk_votes_review` FOREIGN KEY (`review_id`)
    REFERENCES `reviews` (`review_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_votes_user` FOREIGN KEY (`user_id`)
    REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 6. お気に入り (favorites)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `favorites` (
  `user_id`  int(11)   NOT NULL,
  `movie_id` int(11)   NOT NULL,
  `added_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`user_id`, `movie_id`),
  CONSTRAINT `fk_favorites_user` FOREIGN KEY (`user_id`)
    REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 7. 後で見る (watch_later)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `watch_later` (
  `user_id`  int(11)   NOT NULL,
  `movie_id` int(11)   NOT NULL,
  `added_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`user_id`, `movie_id`),
  CONSTRAINT `fk_watch_later_user` FOREIGN KEY (`user_id`)
    REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 8. 見た映画の記録 (view_history)
--    「あなたへのおすすめ」に使う。ログイン中のユーザーだけ記録する
--    （ログインしていない人はブラウザのクッキーに記録する）。
--    同じ映画は1行だけ（もう一度見たら日時だけ新しくする）。
--    1人あたり新しい順に一定数だけ残し、古いものは消す（api/record_view.php）。
--    アカウントを消すと一緒に消える。
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `view_history` (
  `user_id`   int(11)   NOT NULL,
  `movie_id`  int(11)   NOT NULL,
  `viewed_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`user_id`, `movie_id`),
  KEY `idx_view_history_recent` (`user_id`, `viewed_at`),
  CONSTRAINT `fk_view_history_user` FOREIGN KEY (`user_id`)
    REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 9. 映画館 (theaters)
--    映画館のページ・詳細ページの「映画を見る」で、都道府県ごとに映画館の公式ページを案内する。
--    主なチェーンの映画館は、公式サイトの劇場一覧から集める（tools/collect-theaters.js）。
--    データベースへは tools/import-theaters.php で入れる。
--    source: collected = チェーンの一覧から集めたもの / manual = tools/theaters-manual.json に手で書いたもの（自動で集められないチェーン、ミニシアターなど）
--    is_active: 0 = 閉館などで表示しない（消さずに残しておく）
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `theaters` (
  `theater_id` int(11)      NOT NULL AUTO_INCREMENT,
  `name`       varchar(100) NOT NULL,
  `chain`      varchar(50)  DEFAULT NULL,             -- TOHOシネマズ など（ミニシアターは NULL）
  `prefecture` varchar(10)  NOT NULL,                 -- 東京都 など
  `url`        varchar(255) NOT NULL,                 -- 公式ページ
  `source`     enum('collected','manual') NOT NULL DEFAULT 'manual',
  `is_active`  tinyint(1)   NOT NULL DEFAULT 1,
  `updated_at` timestamp    NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`theater_id`),
  UNIQUE KEY `uq_theaters_url` (`url`),
  KEY `idx_theaters_prefecture` (`prefecture`, `is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 10. 検索されたキーワード (search_logs)
--    「よく検索されているキーワード」のランキング（api/get_search_ranking.php）に使う。
--    検索結果のページ（search.php）を開いたときに1行ずつ記録する（includes/search_log.php）。
--    誰が検索したかは残さない。同じ人が何度も検索して順位を上げないよう、
--    IPアドレスをハッシュにした値（元のIPには戻せない）だけを残し、ランキングでは「何人が検索したか」で数える。
--    古い記録は記録のたびに少しずつ消す（30日より前）。
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `search_logs` (
  `log_id`       bigint(20)  NOT NULL AUTO_INCREMENT,
  `keyword`      varchar(50) NOT NULL,                -- 前後の空白を取り、連続する空白を1つにしたもの
  `visitor_hash` char(64)    NOT NULL,                -- IPアドレスの HMAC-SHA256（同じ人の重複を数えないため。元のIPには戻せない）
  `searched_at`  timestamp   NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`log_id`),
  KEY `idx_search_logs_recent` (`searched_at`, `keyword`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;
