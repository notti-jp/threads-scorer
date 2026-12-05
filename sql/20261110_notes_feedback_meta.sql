-- 2026-11-10  タブA：売りたいnoteの登録 ＋ フィードバックのループを閉じる
-- Neon の SQL Editor でそのまま実行してください。何度実行しても安全です（IF NOT EXISTS）。
--
-- デプロイ前に実行しなくてもアプリは落ちません：
--   ・notes が無い間は「note未登録」として動き、登録画面でエラーが出ます
--   ・feedbacks の新しい列が無い間は、従来どおりの列だけで保存されます（ログに警告が出ます）

-- 1) 売りたいnoteの構造カード（1ユーザー1件。登録し直すと上書き）
CREATE TABLE IF NOT EXISTS notes (
  id            SERIAL PRIMARY KEY,
  username      TEXT NOT NULL UNIQUE REFERENCES users(username),
  title         TEXT,
  source_url    TEXT,
  summary       TEXT NOT NULL,          -- 構造カード本文（1,200〜1,600字）。元の本文は保存しない
  source_chars  INTEGER,                -- 読み込んだ本文の文字数（表示用）
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 2) フィードバックに「どの生成から来たか」を残す列
--    これまで main_post と数値しか無く、アプリが作ったどの投稿が伸びたかを知る手段が無かった
ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS mode       TEXT;  -- single / singleShort / tree / treeAuto
ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS source     TEXT;  -- 'tabA'（タブAの改善版から登録）/ 'manual'（手入力）
ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS hook_line  TEXT;  -- 生成時の1行目（どの冒頭が伸びたかを後から集計するため）
