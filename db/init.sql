-- 予約管理データベースの初期化

-- データベースが存在しない場合は作成（docker-compose.ymlで自動作成されるため通常は不要）
CREATE DATABASE IF NOT EXISTS reservation_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE reservation_db;

-- 既存のテーブルを削除（開発環境のみ）
DROP TABLE IF EXISTS reservations;

-- reservationsテーブルの作成
CREATE TABLE reservations (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT '予約ID',
  user_name VARCHAR(100) NOT NULL COMMENT 'ユーザー名',
  user_email VARCHAR(255) NOT NULL COMMENT 'メールアドレス',
  reservation_date DATE NOT NULL COMMENT '予約日',
  reservation_time TIME NOT NULL COMMENT '予約時間',
  number_of_people INT NOT NULL COMMENT '予約人数',
  status ENUM('pending', 'confirmed', 'cancelled') NOT NULL DEFAULT 'pending' COMMENT '予約ステータス',
  special_requests TEXT COMMENT '特別なリクエスト',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '作成日時',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新日時'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='予約情報';

-- テーブル構造の確認
DESCRIBE reservations;
