-- 2026-11-10（その2）  フィードバックに「noteのどの仕掛けを使った回か」を残す
-- Neon の SQL Editor でそのまま実行してください。何度実行しても安全です（IF NOT EXISTS）。
-- 先に 20261110_notes_feedback_meta.sql を実行していない場合は、そちらを先に流してください。
--
-- 実行前にデプロイしてもアプリは落ちません（この列が無い間は、列なしで保存されます）。

-- none   = 何も入れなかった回（意図的に休む回）
-- vocab  = 著者の語彙（固有の概念）を1回使った回
-- presup = noteの存在を文の前提に置いた回
ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS trace TEXT;

-- 仕掛けごとの平均ビューを見るとき
-- SELECT COALESCE(trace, '(未記録)') AS trace, COUNT(*) AS posts, ROUND(AVG(views)) AS avg_views
-- FROM feedbacks WHERE username = 'あなたのユーザー名' AND views > 0
-- GROUP BY 1 ORDER BY avg_views DESC;
