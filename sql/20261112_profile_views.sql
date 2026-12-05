-- 2026-11-12  フィードバックに「プロフィールへのアクセス」を追加し、その考察を保存する
-- Neon の SQL Editor でそのまま実行してください。何度実行しても安全です（IF NOT EXISTS）。
--
-- 実行前にデプロイしてもアプリは落ちません。実行するまでは、
-- プロフィールへのアクセスの入力は保存されず、投稿づくりにも使われません（それ以外は従来どおり動きます）。

-- 1) フィードバックに、プロフィールへのアクセス数を残す列
ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS profile_views INTEGER;

-- 2) 「何がプロフィールを開かせたか」の考察（1ユーザー1件。データが3件増えるごとに作り直して上書き）
CREATE TABLE IF NOT EXISTS profile_insights (
  username    TEXT PRIMARY KEY REFERENCES users(username),
  insight     TEXT NOT NULL,           -- 考察の本文（450〜600字）
  data_count  INTEGER NOT NULL,        -- 考察を作ったときの、プロフィールへのアクセスを記録した投稿の件数
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ビューに対するプロフィールへのアクセスが多い投稿を見るとき
-- SELECT LEFT(main_post, 40) AS head, views, profile_views,
--        ROUND(profile_views * 1000.0 / views, 1) AS per_1000
-- FROM feedbacks WHERE username = 'あなたのユーザー名' AND views > 0 AND profile_views IS NOT NULL
-- ORDER BY per_1000 DESC LIMIT 20;
