-- 初期データの投入

USE reservation_db;

-- 既存データを削除
TRUNCATE TABLE reservations;

-- サンプルデータの挿入
INSERT INTO reservations (user_name, user_email, reservation_date, reservation_time, number_of_people, status, special_requests) VALUES
-- 有効な予約（未来の日付）
('山田太郎', 'yamada@example.com', '2025-12-15', '10:00:00', 4, 'pending', '窓際の席を希望します'),
('佐藤花子', 'sato@example.com', '2025-12-20', '12:00:00', 2, 'confirmed', 'アレルギー対応をお願いします'),
('鈴木一郎', 'suzuki@example.com', '2025-12-25', '18:00:00', 6, 'confirmed', '誕生日のお祝いです'),
('田中健', 'tanaka@example.com', '2026-01-20', '14:00:00', 3, 'pending', NULL),
('高橋美咲', 'takahashi@example.com', '2026-02-15', '16:00:00', 2, 'confirmed', '記念日です'),
('伊藤翔太', 'ito@example.com', '2026-01-10', '11:30:00', 5, 'pending', '子連れです'),
('渡辺真由美', 'watanabe@example.com', '2026-01-15', '19:00:00', 2, 'pending', 'ワインのおすすめをお願いします');

-- データの確認
SELECT
  id,
  user_name,
  user_email,
  reservation_date,
  reservation_time,
  number_of_people,
  status,
  CASE
    WHEN reservation_date < CURDATE() THEN '過去の予約（問題あり）'
    ELSE '有効な予約'
  END AS validation_status
FROM reservations
ORDER BY reservation_date;
