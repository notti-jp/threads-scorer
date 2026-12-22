"use client";
// Version: v2.6-URLStyle-Loading - 2026-04-25 - A/B1/B2/Drafts/Style (Vercel版)
import { useState, useEffect, useRef, useCallback } from "react";

// ═══════ Storage (localStorage for style profile only) ═══════
const STYLE_KEY = "threads-style";
function lsGet(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }

// ═══════ テキスト整形（段落間の改行を正規化） ═══════
function cleanText(text) {
  if (!text) return "";
  return text
    .replace(/\n[ \t]*\n[ \t]*\n/g, "\n　\n")  // 3行以上の空白→全角スペース1行
    .replace(/\n　\n　\n/g, "\n　\n")            // 全角スペース連続→1つに
    .replace(/\n\n/g, "\n")                      // 空行（2連続改行）→普通の改行1つ
    .trim();
}

// タブAのリプ専用：段落の間隔を全角スペース行で保持する
function cleanReplyText(text) {
  if (!text) return "";
  return text
    .replace(/\n[ \t]*\n[ \t]*\n/g, "\n　\n")  // 3行以上の空白→全角スペース1行
    .replace(/\n[ \t]*\n/g, "\n　\n")            // 空行→全角スペース1行（段落の間隔を保つ）
    .replace(/\n　\n　\n/g, "\n　\n")            // 全角スペース連続→1つに
    .trim();
}

// ═══════ Toast ═══════
function useToast() {
  const [msg, setMsg] = useState(null);
  const t = useRef(null);
  const show = useCallback((text, dur = 2500) => { setMsg(text); clearTimeout(t.current); t.current = setTimeout(() => setMsg(null), dur); }, []);
  const Toast = msg ? <div style={{ position: "fixed", bottom: 32, left: "50%", transform: "translateX(-50%)", background: "#E5E5E5", color: "#1A1A1A", padding: "12px 24px", borderRadius: 10, fontSize: 14, fontWeight: 500, zIndex: 9999, boxShadow: "0 4px 20px rgba(0,0,0,.5)" }}>{msg}</div> : null;
  return { show, Toast };
}
function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

// ═══════ 定数 ═══════
const LABELS = { hook: "フック力", empathy: "共感・議論性", structure: "構成・読みやすさ", shareability: "拡散性", culture_fit: "Threads文化適合" };
const GC = { S: "#f07852", A: "#f0b83e", B: "#83c2cb", C: "#dfb9ae", D: "#DC3545" };
const GB = { S: "rgba(240,120,82,.1)", A: "rgba(240,184,62,.1)", B: "rgba(131,194,203,.1)", C: "rgba(44,66,90,.08)", D: "rgba(223,185,174,.1)" };

// ═══════ 共通UI ═══════
const Radio = ({ options, value, onChange }) => (
  <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
    {options.map(o => (
      <label key={o.value} onClick={() => onChange(o.value)} style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", background: value === o.value ? "#0a0a0a" : "#FAFAFA", border: `1px solid ${value === o.value ? "#0a0a0a" : "#E5E5E5"}`, borderRadius: 8, cursor: "pointer", transition: "all .15s" }}>
        <div style={{ width: 16, height: 16, borderRadius: "50%", border: `2px solid ${value === o.value ? "#FFFFFF" : "#CCCCCC"}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {value === o.value && <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#FFFFFF" }} />}
        </div>
        <span style={{ fontSize: 13, color: value === o.value ? "#FFFFFF" : "#666666", fontWeight: value === o.value ? 600 : 400 }}>{o.label}</span>
      </label>
    ))}
  </div>
);
// ═══════ 投稿形式セレクター（ミニチュア図付きカード） ═══════
const MiniBar = ({ w, color = "#0a0a0a", op = 1 }) => (
  <div style={{ height: 4, width: w, background: color, opacity: op, borderRadius: 2, marginBottom: 4 }} />
);
const MODE_CARDS = [
  {
    value: "single", title: "本投稿のみ", sub: "しっかり10行",
    fig: <div>
      <MiniBar w="90%" /><MiniBar w="70%" /><MiniBar w="85%" /><MiniBar w="60%" /><MiniBar w="55%" />
    </div>
  },
  {
    value: "singleShort", title: "本投稿のみ", sub: "サクッと5行",
    fig: <div>
      <MiniBar w="90%" /><MiniBar w="55%" />
    </div>
  },
  {
    value: "tree", title: "本投稿＋リプ", sub: "リプ10行",
    fig: <div>
      <MiniBar w="75%" />
      <div style={{ marginLeft: 8, paddingLeft: 6, borderLeft: "2px solid #83c2cb", marginTop: 4 }}>
        <MiniBar w="85%" color="#83c2cb" /><MiniBar w="65%" color="#83c2cb" /><MiniBar w="75%" color="#83c2cb" />
      </div>
    </div>
  },
  {
    value: "treeAuto", title: "本投稿＋リプ", sub: "元の長さに合わせる",
    fig: <div>
      <MiniBar w="75%" />
      <div style={{ marginLeft: 8, paddingLeft: 6, borderLeft: "2px solid #83c2cb", marginTop: 4 }}>
        <MiniBar w="85%" color="#83c2cb" /><MiniBar w="60%" color="#83c2cb" />
      </div>
      <div style={{ marginLeft: 8, paddingLeft: 6, borderLeft: "2px solid #83c2cb", marginTop: 3, opacity: .45 }}>
        <MiniBar w="70%" color="#83c2cb" />
      </div>
    </div>
  },
];
const ModeSelector = ({ value, onChange }) => (
  <div style={{ marginBottom: 16 }}>
    <div style={{ fontSize: 12, color: "#555", marginBottom: 8, fontWeight: 600 }}>投稿の形式</div>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
      {MODE_CARDS.map(c => {
        const active = value === c.value;
        return (
          <div key={c.value} onClick={() => onChange(c.value)} style={{
            padding: "10px 12px 8px", borderRadius: 10, cursor: "pointer", transition: "all .15s",
            background: active ? "rgba(0,0,0,0.03)" : "#FAFAFA",
            border: `2px solid ${active ? "#0a0a0a" : "#E5E5E5"}`,
            display: "flex", alignItems: "center", gap: 10
          }}>
            <div style={{ width: 52, flexShrink: 0 }}>{c.fig}</div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#0a0a0a", lineHeight: 1.3 }}>{c.title}</div>
              <div style={{ fontSize: 11, color: active ? "#0a0a0a" : "#888", marginTop: 2 }}>{c.sub}</div>
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

const Btn = ({ onClick, loading, disabled, label, bg, color: c }) => (
  <button onClick={onClick} disabled={loading || disabled} style={{ width: "100%", padding: 14, borderRadius: 10, border: "none", cursor: loading ? "wait" : "pointer", background: loading ? "#E5E5E5" : (bg || "#0a0a0a"), color: c || "#FFFFFF", fontSize: 15, fontWeight: 600, opacity: disabled ? 0.4 : 1, marginBottom: 8 }}>{loading ? "生成中..." : label}</button>
);
const Err = ({ msg }) => msg ? <div style={{ marginTop: 16, padding: 12, background: "rgba(220,53,69,.06)", borderRadius: 8, color: "#DC3545", fontSize: 13 }}>{msg}</div> : null;

const LoadingIndicator = ({ message = "採点中（しばらくお待ちください）" }) => (
  <div style={{ marginTop: 24, marginBottom: 24, textAlign: "center" }}>
    <style>{`@keyframes blink { 0%,100%{opacity:1} 50%{opacity:.3} }`}</style>
    <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 16, padding: "24px 32px", background: "#FAFAFA", border: "1px solid #E5E5E5", borderRadius: 16 }}>
      <video autoPlay loop muted playsInline style={{ width: 120, height: 120, borderRadius: 12, objectFit: "cover" }}>
        <source src="/loading.mp4" type="video/mp4" />
      </video>
      <span style={{ fontSize: 14, color: "#555555", animation: "blink 1.4s ease-in-out infinite" }}>{message}</span>
    </div>
  </div>
);

// ═══════ 段階表示ローディング（タブA用） ═══════
function StepLoadingIndicator({ steps }) {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    setIdx(0);
    const timers = steps.map((s, i) =>
      i === 0 ? null : setTimeout(() => setIdx(i), s.at)
    ).filter(Boolean);
    return () => timers.forEach(clearTimeout);
  }, []);
  return (
    <div style={{ marginTop: 24, marginBottom: 24, textAlign: "center" }}>
      <style>{`@keyframes blink { 0%,100%{opacity:1} 50%{opacity:.3} } @keyframes fadeIn { from{opacity:0;transform:translateY(4px)} to{opacity:1;transform:translateY(0)} }`}</style>
      <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 16, padding: "24px 32px", background: "#FAFAFA", border: "1px solid #E5E5E5", borderRadius: 16, minWidth: 240 }}>
        <video autoPlay loop muted playsInline style={{ width: 120, height: 120, borderRadius: 12, objectFit: "cover" }}>
          <source src="/loading.mp4" type="video/mp4" />
        </video>
        <span key={idx} style={{ fontSize: 14, color: "#555555", animation: "fadeIn .4s ease, blink 1.4s ease-in-out infinite .4s" }}>{steps[idx].label}</span>
        <div style={{ display: "flex", gap: 5 }}>
          {steps.map((_, i) => (
            <div key={i} style={{ width: 5, height: 5, borderRadius: "50%", background: i <= idx ? "#0a0a0a" : "#DDD", transition: "background .3s" }} />
          ))}
        </div>
      </div>
    </div>
  );
}
function Upload({ file, onChange }) {
  const [preview, setPreview] = useState("");
  const handleFile = (f) => {
    onChange(f);
    if (!f) { setPreview(""); return; }
    if (f.name.endsWith(".txt")) {
      const reader = new FileReader();
      reader.onload = (e) => { setPreview(e.target.result?.slice(0, 100) || ""); };
      reader.readAsText(f);
    } else {
      setPreview("");
    }
  };
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, padding: "20px 16px", background: file ? "rgba(131,194,203,0.06)" : "#FAFAFA", border: `2px dashed ${file ? "#83c2cb" : "#E5E5E5"}`, borderRadius: 12, cursor: "pointer" }}>
        <input type="file" accept=".txt,.docx,.doc,.pdf" onChange={e => handleFile(e.target.files?.[0] || null)} style={{ display: "none" }} />
        <span style={{ fontSize: 14, color: file ? "#0a0a0a" : "#888" }}>{file ? `📄 ${file.name}` : "記事ファイルをアップロード（.txt .docx .pdf）"}</span>
      </label>
      {file && preview && (
        <div style={{ marginTop: 8, padding: "10px 14px", background: "#FAFAFA", border: "1px solid #E5E5E5", borderRadius: 8 }}>
          <div style={{ fontSize: 11, color: "#888", marginBottom: 4 }}>記事の冒頭</div>
          <div style={{ fontSize: 13, color: "#444", lineHeight: 1.6, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical" }}>{preview}{preview.length >= 100 ? "…" : ""}</div>
        </div>
      )}
      {file && !preview && (
        <div style={{ marginTop: 8, fontSize: 12, color: "#888" }}>✓ ファイルを読み込みました</div>
      )}
    </div>
  );
}
function CopyBtn({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(cleanText(text)); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} };
  return <button onClick={copy} style={{ fontSize: 11, padding: "3px 10px", background: copied ? "#83c2cb22" : "#F0F0F0", border: `1px solid ${copied ? "#83c2cb44" : "#CCCCCC"}`, borderRadius: 6, color: copied ? "#0a0a0a" : "#999999", cursor: "pointer", whiteSpace: "nowrap" }}>{copied ? "コピー済" : "コピー"}</button>;
}

// ═══════ Obsidian保存 ═══════
function buildObsidianContent(title, content) {
  const date = new Date();
  const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const fileName = `キニナル_${dateStr}_${title.replace(/[/\\:*?"<>|]/g, "").slice(0, 20)}`;
  const md = `---\ncreated: ${dateStr}\nsource: キニナルメーカー\n---\n\n${cleanText(content)}`;
  return { fileName, md };
}

function SaveMdDialog({ title, content, onClose }) {
  const { fileName, md } = buildObsidianContent(title, content);
  const openObsidian = () => { window.open(`obsidian://new?name=${encodeURIComponent(fileName)}&content=${encodeURIComponent(md)}`, "_self"); onClose(); };
  const downloadMd = () => {
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `${fileName}.md`; a.click();
    URL.revokeObjectURL(url); onClose();
  };
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9998, padding: 16 }}>
      <div style={{ background: "#FAFAFA", borderRadius: 14, padding: 24, width: "100%", maxWidth: 340 }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: "#1A1A1A", marginBottom: 16 }}>投稿文を保存</div>
        <button onClick={openObsidian} style={{ width: "100%", padding: 14, borderRadius: 10, border: "1px solid rgba(124,58,237,0.3)", background: "rgba(124,58,237,0.08)", color: "#7C3AED", fontSize: 14, fontWeight: 600, cursor: "pointer", marginBottom: 8, textAlign: "left" }}>
          Obsidianで開く
          <div style={{ fontSize: 11, fontWeight: 400, color: "#888", marginTop: 4 }}>
            Obsidianアプリが必要です（<a href="https://apps.apple.com/app/obsidian-connected-notes/id1557175442" target="_blank" rel="noopener" style={{ color: "#7C3AED" }}>iOS</a> / <a href="https://play.google.com/store/apps/details?id=md.obsidian" target="_blank" rel="noopener" style={{ color: "#7C3AED" }}>Android</a>）
          </div>
        </button>
        <button onClick={downloadMd} style={{ width: "100%", padding: 14, borderRadius: 10, border: "1px solid #E5E5E5", background: "#FFFFFF", color: "#0a0a0a", fontSize: 14, fontWeight: 600, cursor: "pointer", marginBottom: 8, textAlign: "left" }}>
          .mdファイルでダウンロード
          <div style={{ fontSize: 11, fontWeight: 400, color: "#888", marginTop: 4 }}>どなたでもご利用いただけます</div>
        </button>
        <button onClick={onClose} style={{ width: "100%", padding: 12, borderRadius: 10, border: "none", background: "transparent", color: "#888", fontSize: 13, cursor: "pointer" }}>キャンセル</button>
      </div>
    </div>
  );
}

function ObsidianBtn({ title, content, label, large }) {
  const [show, setShow] = useState(false);
  const btnStyle = large
    ? { width: "100%", padding: "12px 20px", borderRadius: 10, border: "1px solid rgba(124,58,237,0.3)", background: "rgba(124,58,237,0.08)", color: "#7C3AED", fontSize: 13, fontWeight: 600, cursor: "pointer" }
    : { fontSize: 11, padding: "3px 10px", background: "rgba(124,58,237,0.08)", border: "1px solid rgba(124,58,237,0.3)", borderRadius: 6, color: "#7C3AED", cursor: "pointer", whiteSpace: "nowrap" };
  return (<>
    <button onClick={(e) => { e.stopPropagation(); setShow(true); }} style={btnStyle}>{label || "Obsidian"}</button>
    {show && <SaveMdDialog title={title} content={content} onClose={() => setShow(false)} />}
  </>);
}

function ObsidianBtnAll({ title, contents }) {
  const merged = contents.map((c, i) => `## 案${i + 1}\n\n${cleanText(c)}`).join("\n\n***\n\n");
  return <ObsidianBtn title={title} content={merged} label="全案をObsidianに保存" />;
}
const HooksDisplay = ({ hooks }) => {
  if (!hooks) return null;
  return (
    <div style={{ background: "rgba(240,120,82,0.04)", border: "1px solid rgba(240,120,82,0.2)", borderRadius: 10, padding: 16, marginTop: 12 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: "#f07852", marginBottom: 10 }}>ずるい一言の候補</div>
      {hooks.split("\n").filter(l => l.trim()).map((line, i) => <div key={i} style={{ fontSize: 14, color: "#1A1A1A", padding: "8px 0", borderTop: i ? "1px solid rgba(240,120,82,0.1)" : "none" }}>{line}</div>)}
    </div>
  );
};
function Card({ index, main, reply, hooks, onSave, onSchedule }) {
  const [editMain, setEditMain] = useState(cleanText(main || ""));
  const [editReply, setEditReply] = useState(cleanText(reply || ""));
  useEffect(() => { setEditMain(cleanText(main || "")); setEditReply(cleanText(reply || "")); }, [main, reply]);
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "#666666" }}>案 {index}</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <ObsidianBtn title={`案${index}`} content={editReply ? `${editMain}\n\n***\n\nリプ：\n${editReply}` : editMain} />
          {onSchedule && <button onClick={() => onSchedule(editMain, editReply)} style={{ fontSize: 11, padding: "4px 10px", background: "rgba(131,194,203,0.1)", border: "1px solid #83c2cb", borderRadius: 6, color: "#0a0a0a", cursor: "pointer" }}>予約投稿</button>}
          {onSave && <button onClick={() => onSave(editMain, editReply)} style={{ fontSize: 11, padding: "4px 10px", background: "#F0F0F0", border: "1px solid #CCCCCC", borderRadius: 6, color: "#555555", cursor: "pointer" }}>下書き保存</button>}
        </div>
      </div>
      {/* スマホプレビューフレーム */}
      <div style={{ maxWidth: 320, margin: "0 auto", width: "100%", background: "#FFFFFF", border: "2px solid #E5E5E5", borderRadius: 16, padding: "8px 16px 16px", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
        <div style={{ textAlign: "center", fontSize: 9, color: "#CCC", marginBottom: 6, letterSpacing: 1 }}>THREADS PREVIEW</div>
        {editMain && <div style={{ background: "#FAFAFA", borderRadius: 8, padding: 10, borderLeft: "3px solid #0a0a0a", marginBottom: editReply ? 8 : 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}><div style={{ fontSize: 11, fontWeight: 600, color: "#1A1A1A" }}>本投稿</div><CopyBtn text={editMain} /></div>
          <textarea value={editMain} onChange={e => setEditMain(e.target.value)} style={{ width: "100%", boxSizing: "border-box", fontSize: 14, color: "#333333", lineHeight: 1.9, border: "1px solid #E5E5E5", borderRadius: 8, padding: 10, background: "#FFFFFF", resize: "vertical", minHeight: editReply ? 80 : 120, fontFamily: "inherit", outline: "none" }} />
        </div>}
        {editReply && <div style={{ background: "#FAFAFA", borderRadius: 8, padding: 10, borderLeft: "3px solid #83c2cb" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}><div style={{ fontSize: 11, fontWeight: 600, color: "#0a0a0a" }}>└ リプ投稿</div><CopyBtn text={editReply} /></div>
          <textarea value={editReply} onChange={e => setEditReply(e.target.value)} style={{ width: "100%", boxSizing: "border-box", fontSize: 14, color: "#333333", lineHeight: 1.9, border: "1px solid #E5E5E5", borderRadius: 8, padding: 10, background: "#FFFFFF", resize: "vertical", minHeight: 250, fontFamily: "inherit", outline: "none" }} />
        </div>}
      </div>
      {hooks && <HooksDisplay hooks={hooks} />}
    </div>
  );
}
const HookToggle = ({ value, onChange }) => (
  <div onClick={() => onChange(!value)} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, padding: "10px 14px", background: value ? "rgba(240,120,82,0.06)" : "#FAFAFA", border: `1px solid ${value ? "#f07852" : "#E5E5E5"}`, borderRadius: 8, cursor: "pointer", transition: "all .15s" }}>
    <div style={{ width: 40, height: 22, borderRadius: 11, background: value ? "#f07852" : "#D0D0D0", position: "relative", transition: "background .2s" }}>
      <div style={{ width: 18, height: 18, borderRadius: "50%", background: "#FFFFFF", position: "absolute", top: 2, left: value ? 20 : 2, transition: "left .2s" }} />
    </div>
    <span style={{ fontSize: 13, color: value ? "#f07852" : "#888888", fontWeight: 600 }}>ずるい一言をつける</span>
  </div>
);

// 過去の投稿（フィードバックに記録したもの）を参考にするかどうか
const FeedbackToggle = ({ value, onChange }) => (
  <div role="switch" aria-checked={value} aria-label="過去の投稿を参考にする" tabIndex={0} onClick={() => onChange(!value)} onKeyDown={e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); onChange(!value); } }} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, padding: "10px 14px", background: value ? "rgba(131,194,203,0.10)" : "#FAFAFA", border: `1px solid ${value ? "#83c2cb" : "#E5E5E5"}`, borderRadius: 8, cursor: "pointer", transition: "all .15s" }}>
    <div style={{ width: 40, height: 22, borderRadius: 11, background: value ? "#83c2cb" : "#D0D0D0", position: "relative", transition: "background .2s", flexShrink: 0 }}>
      <div style={{ width: 18, height: 18, borderRadius: "50%", background: "#FFFFFF", position: "absolute", top: 2, left: value ? 20 : 2, transition: "left .2s" }} />
    </div>
    <div>
      <div style={{ fontSize: 13, color: value ? "#0a0a0a" : "#888888", fontWeight: 600 }}>過去の投稿を参考にする</div>
      <div style={{ fontSize: 11, color: "#777777", lineHeight: 1.6, marginTop: 2 }}>{value ? "フィードバックに記録した、伸びた投稿を手本にします" : "記録した投稿は参考にしません。似た投稿が続くときにおすすめです"}</div>
    </div>
  </div>
);

// ═══════ ナレッジノズル ═══════
const KN_AREAS = [
  { id: "hook", label: "フック力（1行目・型）" },
  { id: "writing", label: "ライティング技法" },
  { id: "empathy", label: "共感・感情" },
  { id: "desire", label: "欲望設計" },
  { id: "recognition", label: "認知・集客" },
  { id: "ghost", label: "ゴースト投稿" },
  { id: "profile", label: "プロフ・差別化" },
];
const KN_PRESETS = {
  balanced: { label: "バランス型", values: { hook: 5, writing: 5, empathy: 5, desire: 5, recognition: 5, ghost: 5, profile: 5 } },
  empathy: { label: "共感重視", values: { hook: 5, writing: 5, empathy: 9, desire: 7, recognition: 3, ghost: 3, profile: 3 } },
  writing: { label: "ノウハウ重視（ライティング強化）", values: { hook: 6, writing: 9, empathy: 5, desire: 5, recognition: 3, ghost: 3, profile: 3 } },
  hookFocus: { label: "フック重視", values: { hook: 9, writing: 6, empathy: 5, desire: 5, recognition: 3, ghost: 3, profile: 3 } },
  spread: { label: "認知拡大", values: { hook: 7, writing: 5, empathy: 5, desire: 5, recognition: 9, ghost: 5, profile: 7 } },
};
const KN_DEFAULT = KN_PRESETS.balanced.values;

function KnowledgeNozzle({ values, onChange }) {
  const [expanded, setExpanded] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  // 現在の値がどのプリセットに一致するか自動判定
  const detectPreset = (v) => {
    for (const [key, p] of Object.entries(KN_PRESETS)) {
      if (Object.keys(p.values).every(k => p.values[k] === (v[k] || 5))) return key;
    }
    return "custom";
  };
  const [preset, setPreset] = useState(() => detectPreset(values));

  const selectPreset = (key) => {
    setPreset(key);
    if (key !== "custom") onChange(KN_PRESETS[key].values);
  };

  const updateSlider = (id, val) => {
    setPreset("custom");
    onChange({ ...values, [id]: Number(val) });
  };

  const sliderBg = (val) => {
    const pct = ((val - 1) / 8) * 100;
    return `linear-gradient(to right, #f07852 0%, #f07852 ${pct}%, #E5E5E5 ${pct}%, #E5E5E5 100%)`;
  };

  return (
    <div style={{ marginBottom: 16 }}>
      <div onClick={() => setExpanded(!expanded)} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "#FAFAFA", border: "1px solid #E5E5E5", borderRadius: 8, cursor: "pointer" }}>
        <span style={{ fontSize: 13, color: "#0a0a0a", fontWeight: 600 }}>ナレッジ調整：{preset === "custom" ? "カスタム" : KN_PRESETS[preset]?.label}</span>
        <span style={{ fontSize: 12, color: "#999" }}>{expanded ? "▲" : "▼"}</span>
      </div>

      {expanded && (
        <div style={{ marginTop: 8, padding: 14, background: "#FAFAFA", border: "1px solid #E5E5E5", borderRadius: 8 }}>
          {/* プリセット */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
            {Object.entries(KN_PRESETS).map(([key, p]) => (
              <button key={key} onClick={() => selectPreset(key)} style={{
                padding: "6px 12px", borderRadius: 6, border: preset === key ? "1px solid #0a0a0a" : "1px solid #E5E5E5",
                background: preset === key ? "#0a0a0a" : "#FFFFFF", color: preset === key ? "#FFFFFF" : "#666666",
                fontSize: 12, fontWeight: 500, cursor: "pointer",
              }}>{p.label}</button>
            ))}
            <button onClick={() => setPreset("custom")} style={{
              padding: "6px 12px", borderRadius: 6, border: preset === "custom" ? "1px solid #f07852" : "1px solid #E5E5E5",
              background: preset === "custom" ? "#f07852" : "#FFFFFF", color: preset === "custom" ? "#FFFFFF" : "#666666",
              fontSize: 12, fontWeight: 500, cursor: "pointer",
            }}>カスタム</button>
          </div>

          {/* ヘルプボタン */}
          <button onClick={() => setShowHelp(!showHelp)} style={{ fontSize: 12, color: "#83c2cb", background: "none", border: "none", cursor: "pointer", marginBottom: 12, padding: 0 }}>
            {showHelp ? "" : "各ナレッジのスライダーを「強」にすると…"}
          </button>

          {showHelp && (
            <div style={{ marginBottom: 16, padding: 14, background: "#FFFFFF", border: "1px solid #E5E5E5", borderRadius: 8, fontSize: 12, color: "#444", lineHeight: 1.8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontWeight: 600, color: "#0a0a0a" }}>各スライダーの効果</span>
                <button onClick={() => setShowHelp(false)} style={{ background: "none", border: "none", color: "#888", cursor: "pointer", fontSize: 12 }}>× 閉じる</button>
              </div>
              <div style={{ marginBottom: 6 }}><span style={{ fontWeight: 600 }}>フック力</span>：投稿は1行目が超重要。強いフックで惹きつける。「断言」「問いかけ」「本音」など、スクロールする指を止める冒頭になる。</div>
              <div style={{ marginBottom: 6 }}><span style={{ fontWeight: 600 }}>ライティング技法</span>：文章のリズム・改行・強調語・短文と長文の使い分けが洗練される。読みやすさが上がる。</div>
              <div style={{ marginBottom: 6 }}><span style={{ fontWeight: 600 }}>共感・感情</span>：「これ、私のことだ」と感じさせる表現が増える。読者の気持ちを代弁するトーンになる。</div>
              <div style={{ marginBottom: 6 }}><span style={{ fontWeight: 600 }}>欲望設計</span>：「知りたい」「欲しい」を引き出す構造になる。答えを全部見せず、情報ギャップを残す書き方になる。</div>
              <div style={{ marginBottom: 6 }}><span style={{ fontWeight: 600 }}>認知・集客</span>：フォロワーを増やすことを意識した投稿になる。プロフィールクリックにつながる設計が強まる。</div>
              <div style={{ marginBottom: 6 }}><span style={{ fontWeight: 600 }}>ゴースト投稿</span>：ゴースト投稿作成は別機能でも作成可能だが、24時間で消える限定感・「コッソリ感」を活かした表現になる。秘密を打ち明けるトーンが出る。</div>
              <div><span style={{ fontWeight: 600 }}>プロフ・差別化</span>：「この人は○○の専門家だ」と伝わる投稿になる。発信テーマとnoteの一貫性を意識した内容になる。</div>
            </div>
          )}

          {/* スライダー */}
          <style>{`
            input[type=range] { -webkit-appearance: none; width: 100%; height: 6px; border-radius: 3px; outline: none; }
            input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 18px; border-radius: 50%; background: #FFFFFF; border: 2px solid #0a0a0a; cursor: pointer; margin-top: -1px; }
          `}</style>
          {KN_AREAS.map(a => (
            <div key={a.id} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                <span style={{ color: "#444444" }}>{a.label}</span>
                <span style={{ color: values[a.id] >= 7 ? "#f07852" : values[a.id] >= 4 ? "#0a0a0a" : "#999", fontWeight: 600 }}>
                  {values[a.id] >= 7 ? "強" : values[a.id] >= 4 ? "中" : "弱"}
                </span>
              </div>
              <input type="range" min="1" max="9" value={values[a.id] || 5} onChange={e => updateSlider(a.id, e.target.value)}
                style={{ background: sliderBg(values[a.id] || 5) }} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══════ 文体カード ═══════
function StyleCard({ style, onChangeRequest }) {
  const [expanded, setExpanded] = useState(false);
  if (!style) {
    return (
      <div style={{ marginBottom: 20, padding: 16, background: "rgba(131,194,203,0.04)", border: "1px solid rgba(131,194,203,0.3)", borderRadius: 10, textAlign: "center" }}>
        <div style={{ fontSize: 13, color: "#555555", marginBottom: 10 }}>文体が未設定です。記事を読み込ませると、その言い回しで投稿文を生成します。</div>
        <button onClick={onChangeRequest} style={{ padding: "10px 20px", borderRadius: 8, border: "none", background: "#83c2cb", color: "#FFFFFF", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>文体を学習させる</button>
      </div>
    );
  }
  return (
    <div style={{ marginBottom: 20, background: "rgba(131,194,203,0.04)", border: "1px solid rgba(131,194,203,0.3)", borderRadius: 10, overflow: "hidden" }}>
      <div onClick={() => setExpanded(!expanded)} style={{ padding: 14, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#0a0a0a", marginBottom: 4 }}>学習済みの文体</div>
          <div style={{ fontSize: 12, color: "#666666" }}>{style.sourceName} ・ {new Date(style.updatedAt).toLocaleDateString("ja-JP")}</div>
        </div>
        <span style={{ fontSize: 12, color: "#83c2cb" }}>{expanded ? "▲" : "▼"}</span>
      </div>
      {expanded && (
        <div style={{ padding: "0 14px 14px" }}>
          <div style={{ fontSize: 13, color: "#444444", lineHeight: 1.7, whiteSpace: "pre-wrap", marginBottom: 12, maxHeight: 200, overflowY: "auto" }}>{style.profile}</div>
          <button onClick={onChangeRequest} style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #83c2cb", background: "transparent", color: "#0a0a0a", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>文体を変更する</button>
        </div>
      )}
    </div>
  );
}

// ═══════ 文体学習ダイアログ ═══════
function StyleLearningDialog({ onComplete, onClose }) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const learn = async () => {
    if (!url.trim()) return;
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/style", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: url.trim() }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const displayName = data.title || url.replace(/https?:\/\//, "").replace(/\/$/, "").slice(0, 40);
      const styleData = { profile: data.profile, sourceName: displayName, updatedAt: new Date().toISOString() };
      lsSet(STYLE_KEY, styleData);
      onComplete(styleData);
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  };
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9998, padding: 16 }}>
      <div style={{ background: "#FAFAFA", borderRadius: 14, padding: 24, width: "100%", maxWidth: 400 }}>
        <div style={{ fontSize: 16, fontWeight: 600, color: "#1A1A1A", marginBottom: 6 }}>文体を学習させる</div>
        <div style={{ fontSize: 13, color: "#666666", marginBottom: 20, lineHeight: 1.6 }}>noteのURLを入力すると、その記事の文体（口調・リズム・表現の癖）を分析し、以降の投稿生成に反映します。</div>
        <input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://note.com/..."
          style={{ width: "100%", boxSizing: "border-box", padding: "14px 16px", background: "#FFFFFF", border: "1px solid #E5E5E5", borderRadius: 10, color: "#1A1A1A", fontSize: 14, outline: "none", fontFamily: "inherit", marginBottom: 16 }} />
        {error && <div style={{ marginBottom: 12, padding: 10, background: "rgba(220,53,69,.06)", borderRadius: 8, color: "#DC3545", fontSize: 13 }}>{error}</div>}
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onClose} disabled={loading} style={{ flex: 1, padding: 12, borderRadius: 8, border: "1px solid #E5E5E5", background: "transparent", color: "#555555", fontSize: 14, cursor: "pointer" }}>キャンセル</button>
          <button onClick={learn} disabled={loading || !url.trim()} style={{ flex: 1, padding: 12, borderRadius: 8, border: "none", background: loading ? "#E5E5E5" : "#F5F5F5", color: "#000", fontSize: 14, fontWeight: 600, cursor: loading ? "wait" : "pointer", opacity: !url.trim() ? 0.4 : 1 }}>{loading ? "分析中..." : "学習する"}</button>
        </div>
      </div>
    </div>
  );
}

// ═══════ 売りたいnote（タブA専用） ═══════
// タブAはこれまで「このアカウントが何者で、何を信じ、どんな言葉で話すか」を知らなかった。
// 本文を1回読み込ませて構造カードを作り、以後の生成で世界観・本人の素材・本人の言い回しの出どころにする。
function NoteCard({ note, onChangeRequest, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  if (!note) {
    return (
      <div style={{ marginBottom: 20, padding: 16, background: "rgba(240,120,82,0.04)", border: "1px solid rgba(240,120,82,0.3)", borderRadius: 10, textAlign: "center" }}>
        <div style={{ fontSize: 13, color: "#555555", marginBottom: 10, lineHeight: 1.6 }}>売りたいnoteが未登録です。本文を読み込ませると、あなたの世界観・体験・言い回しに沿った投稿文になります。</div>
        <button onClick={onChangeRequest} style={{ padding: "10px 20px", borderRadius: 8, border: "none", background: "#f07852", color: "#FFFFFF", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>noteを登録する</button>
      </div>
    );
  }
  return (
    <div style={{ marginBottom: 20, background: "rgba(240,120,82,0.04)", border: "1px solid rgba(240,120,82,0.3)", borderRadius: 10, overflow: "hidden" }}>
      <div onClick={() => setExpanded(!expanded)} style={{ padding: 14, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#0a0a0a", marginBottom: 4 }}>登録済みのnote</div>
          <div style={{ fontSize: 12, color: "#666666" }}>{note.title || "（タイトルなし）"} ・ {note.source_chars ? `${Number(note.source_chars).toLocaleString("ja-JP")}字` : ""}{note.updated_at ? ` ・ ${new Date(note.updated_at).toLocaleDateString("ja-JP")}` : ""}</div>
        </div>
        <span style={{ fontSize: 12, color: "#f07852" }}>{expanded ? "▲" : "▼"}</span>
      </div>
      {/* 入口の悩み・固有の概念・note自体の事実が無い古いカードは、登録し直すと新しい項目が入る */}
      {!(note.summary || "").includes("■入口の悩み") && (
        <div style={{ margin: "0 14px 12px", padding: "8px 10px", background: "#FFFFFF", border: "1px solid rgba(240,120,82,0.4)", borderRadius: 8, fontSize: 12, color: "#555555", lineHeight: 1.6 }}>
          このカードは古い形式です。「登録し直す」でnoteを読み込み直すと、読者を自然にnoteへ向かわせる新しい項目が入ります。
        </div>
      )}
      {expanded && (
        <div style={{ padding: "0 14px 14px" }}>
          <div style={{ fontSize: 12, color: "#444444", lineHeight: 1.7, whiteSpace: "pre-wrap", marginBottom: 12, maxHeight: 260, overflowY: "auto", background: "#FFFFFF", border: "1px solid #F0F0F0", borderRadius: 8, padding: 10 }}>{note.summary}</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={onChangeRequest} style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #f07852", background: "transparent", color: "#0a0a0a", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>登録し直す</button>
            <button onClick={onDelete} style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid #E5E5E5", background: "transparent", color: "#888888", fontSize: 12, cursor: "pointer" }}>削除</button>
          </div>
        </div>
      )}
    </div>
  );
}

function NoteDialog({ username, credits, onComplete, onClose, onNeedPurchase }) {
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const register = async () => {
    if (!text.trim() && !url.trim()) return;
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/note", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, text: text.trim(), url: url.trim(), title: title.trim() }) });
      const data = await res.json();
      if (!res.ok) {
        if (data.needPurchase && onNeedPurchase) onNeedPurchase();
        throw new Error(data.error);
      }
      onComplete(data);
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  };
  const inputStyle = { width: "100%", boxSizing: "border-box", padding: "12px 14px", background: "#FFFFFF", border: "1px solid #E5E5E5", borderRadius: 10, color: "#1A1A1A", fontSize: 14, outline: "none", fontFamily: "inherit" };
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9998, padding: 16 }}>
      <div style={{ background: "#FAFAFA", borderRadius: 14, padding: 24, width: "100%", maxWidth: 520, maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ fontSize: 16, fontWeight: 600, color: "#1A1A1A", marginBottom: 6 }}>売りたいnoteを登録する</div>
        <div style={{ fontSize: 13, color: "#666666", marginBottom: 16, lineHeight: 1.6 }}>noteのURLを入力するだけで、1回読み込んで要点を構造化し、以後の投稿生成で参照します。本文は保存せず、構造化した要点だけを保存します。</div>

        {/* URLが主経路。4万字の本文をコピペさせるのは非現実的なため、いちばん上に目立たせて置く */}
        <div style={{ background: "#FFFFFF", border: "2px solid #f07852", borderRadius: 12, padding: 14, marginBottom: 16 }}>
          <label style={{ display: "block", fontSize: 14, fontWeight: 600, color: "#1A1A1A", marginBottom: 8 }}>noteのURL<span style={{ marginLeft: 8, fontSize: 11, fontWeight: 600, color: "#FFFFFF", background: "#f07852", borderRadius: 4, padding: "2px 6px" }}>おすすめ</span></label>
          <input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://note.com/..." style={{ ...inputStyle, fontSize: 15, padding: "14px 16px", marginBottom: 12 }} />
          <div style={{ fontSize: 13, color: "#1A1A1A", fontWeight: 600, marginBottom: 6, lineHeight: 1.6 }}>有料noteも、「共有リンク」なら全文を読み込めます</div>
          <div style={{ fontSize: 12, color: "#555555", lineHeight: 1.8 }}>
            <div style={{ fontWeight: 600, marginBottom: 2 }}>共有リンクの作り方</div>
            <div>① 有料noteを複製する</div>
            <div>② 複製した記事の「…」メニューから「共有リンクをコピー」を押す</div>
            <div>③ コピーしたURLを、上の欄に貼り付ける</div>
            <div style={{ marginTop: 6, color: "#888888" }}>無料のnoteは、記事のURLをそのまま入力してください。有料noteの普通のURLでは、無料の部分しか読み込めません。</div>
          </div>
        </div>

        <div style={{ fontSize: 12, color: "#888888", marginBottom: 8 }}>URLが使えない場合は、本文を貼り付けて登録することもできます</div>
        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="記事タイトル（任意）" style={{ ...inputStyle, marginBottom: 10 }} />
        <textarea value={text} onChange={e => setText(e.target.value)} rows={5} placeholder="noteの本文を貼り付け（任意）" style={{ ...inputStyle, resize: "vertical", marginBottom: 6 }} />
        <div style={{ fontSize: 11, color: "#888", textAlign: "right", marginBottom: 16 }}>{text.length.toLocaleString("ja-JP")}字</div>

        {/* 回数の案内。登録は投稿より読み込む量が多いので1回分を使う。使う場面と使わない場面をはっきり書く */}
        <div style={{ background: "#FFFFFF", border: "1px solid #E5E5E5", borderRadius: 10, padding: 12, marginBottom: 16, fontSize: 12, color: "#555555", lineHeight: 1.8 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#1A1A1A", marginBottom: 4 }}>
            登録には1回分を使います{credits !== null && credits !== undefined && <span style={{ fontWeight: 400, color: "#888888", marginLeft: 6 }}>（いまの残り：{credits}回）</span>}
          </div>
          <div>・登録したnoteは、このあと何回投稿を作っても、追加の回数はかかりません</div>
          <div>・同じnoteを登録し直すときは、回数を使いません</div>
          <div>・登録できなかったときは、回数は減りません</div>
        </div>
        {error && <div style={{ marginBottom: 12, padding: 10, background: "rgba(220,53,69,.06)", borderRadius: 8, color: "#DC3545", fontSize: 13 }}>{error}</div>}
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onClose} disabled={loading} style={{ flex: 1, padding: 12, borderRadius: 8, border: "1px solid #E5E5E5", background: "transparent", color: "#555555", fontSize: 14, cursor: "pointer" }}>キャンセル</button>
          <button onClick={register} disabled={loading || (!text.trim() && !url.trim())} style={{ flex: 1, padding: 12, borderRadius: 8, border: "none", background: loading ? "#E5E5E5" : "#f07852", color: loading ? "#000" : "#FFFFFF", fontSize: 14, fontWeight: 600, cursor: loading ? "wait" : "pointer", opacity: (!text.trim() && !url.trim()) ? 0.4 : 1 }}>{loading ? "読み込み中（1分ほど）..." : "登録する（1回分）"}</button>
        </div>
      </div>
    </div>
  );
}

// ═══════ 下書きダイアログ ═══════
function SaveDialog({ defaultTitle, onSave, onClose }) {
  const [title, setTitle] = useState(defaultTitle);
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9998, padding: 16 }}>
      <div style={{ background: "#FAFAFA", borderRadius: 14, padding: 24, width: "100%", maxWidth: 360 }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: "#1A1A1A", marginBottom: 16 }}>下書きを保存</div>
        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="タイトル（任意）" style={{ width: "100%", boxSizing: "border-box", padding: "12px 14px", background: "#FFFFFF", border: "1px solid #E5E5E5", borderRadius: 8, color: "#1A1A1A", fontSize: 14, outline: "none", marginBottom: 16, fontFamily: "inherit" }} />
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onClose} style={{ flex: 1, padding: 12, borderRadius: 8, border: "1px solid #E5E5E5", background: "transparent", color: "#555555", fontSize: 14, cursor: "pointer" }}>キャンセル</button>
          <button onClick={() => onSave(title)} style={{ flex: 1, padding: 12, borderRadius: 8, border: "none", background: "#0a0a0a", color: "#FFFFFF", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>保存</button>
        </div>
      </div>
    </div>
  );
}

// ═══════ 予約投稿ダイアログ ═══════
function ScheduleDialog({ onSchedule, onClose }) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("09:00");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const handleSubmit = async () => {
    if (!date) { setError("日付を選択してください"); return; }
    const scheduledAt = new Date(`${date}T${time}:00+09:00`);
    if (scheduledAt <= new Date()) { setError("未来の日時を選択してください"); return; }
    setSubmitting(true); setError("");
    try { await onSchedule(scheduledAt.toISOString()); } catch (e) { setError(e.message); } finally { setSubmitting(false); }
  };
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9998, padding: 16 }}>
      <div style={{ background: "#FAFAFA", borderRadius: 14, padding: 24, width: "100%", maxWidth: 360 }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: "#1A1A1A", marginBottom: 4 }}>予約投稿</div>
        <div style={{ fontSize: 12, color: "#888", marginBottom: 16 }}>Threadsに自動投稿する日時を指定</div>
        <div style={{ fontSize: 12, color: "#555", marginBottom: 4 }}>日付</div>
        <input type="date" value={date} onChange={e => { setDate(e.target.value); setError(""); }} style={{ width: "100%", boxSizing: "border-box", padding: "12px 14px", background: "#FFFFFF", border: "1px solid #E5E5E5", borderRadius: 8, color: "#1A1A1A", fontSize: 14, outline: "none", marginBottom: 12, fontFamily: "inherit" }} />
        <div style={{ fontSize: 12, color: "#555", marginBottom: 4 }}>時刻</div>
        <input type="time" value={time} onChange={e => { setTime(e.target.value); setError(""); }} style={{ width: "100%", boxSizing: "border-box", padding: "12px 14px", background: "#FFFFFF", border: "1px solid #E5E5E5", borderRadius: 8, color: "#1A1A1A", fontSize: 14, outline: "none", marginBottom: 12, fontFamily: "inherit" }} />
        <div style={{ fontSize: 11, color: "#888", marginBottom: 16, lineHeight: 1.6 }}>※ 指定した日時になると、自動でThreadsに投稿されます。</div>
        {error && <div style={{ marginBottom: 12, fontSize: 13, color: "#DC3545" }}>{error}</div>}
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onClose} style={{ flex: 1, padding: 12, borderRadius: 8, border: "1px solid #E5E5E5", background: "transparent", color: "#555555", fontSize: 14, cursor: "pointer" }}>キャンセル</button>
          <button onClick={handleSubmit} disabled={submitting} style={{ flex: 1, padding: 12, borderRadius: 8, border: "none", background: "#0a0a0a", color: "#FFFFFF", fontSize: 14, fontWeight: 600, cursor: submitting ? "wait" : "pointer" }}>{submitting ? "登録中..." : "予約する"}</button>
        </div>
      </div>
    </div>
  );
}

// ═══════ 下書き一覧 ═══════
function DraftsScreen({ drafts, onBack, onEdit, onDelete, onMarkPosted, statusFilter }) {
  const [filter, setFilter] = useState(statusFilter || "draft");
  const filtered = drafts.filter(d => d.status === filter).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  const [confirmId, setConfirmId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  return (
    <div>
      <button onClick={onBack} style={{ background: "none", border: "none", color: "#666666", fontSize: 14, cursor: "pointer", marginBottom: 16, padding: 0 }}>← 戻る</button>
      <div style={{ display: "flex", gap: 4, marginBottom: 20, background: "#FAFAFA", borderRadius: 10, padding: 4 }}>
        {[{ id: "draft", label: "下書き" }, { id: "posted", label: "投稿済み" }].map(t => (
          <button key={t.id} onClick={() => setFilter(t.id)} style={{ flex: 1, padding: "10px 8px", borderRadius: 8, border: "none", cursor: "pointer", background: filter === t.id ? "#0a0a0a" : "transparent", color: filter === t.id ? "#FFFFFF" : "#777777", fontSize: 13, fontWeight: 600 }}>{t.label}</button>
        ))}
      </div>
      {filtered.length === 0 && <div style={{ textAlign: "center", color: "#888888", fontSize: 14, padding: 40 }}>{filter === "draft" ? "下書きはありません" : "投稿履歴はありません"}</div>}
      {filtered.map(d => {
        const isOpen = expandedId === d.id;
        return (
          <div key={d.id} style={{ background: "#FAFAFA", border: "1px solid #E5E5E5", borderRadius: 10, marginBottom: 12, overflow: "hidden" }}>
            <div onClick={() => setExpandedId(isOpen ? null : d.id)} style={{ padding: 14, cursor: "pointer" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#1A1A1A", marginBottom: 4 }}>{d.title}{d.reply && <span style={{ fontSize: 11, color: "#83c2cb", marginLeft: 6 }}>+リプ</span>}</div>
                  <div style={{ fontSize: 11, color: "#888888" }}>{new Date(d.updatedAt).toLocaleString("ja-JP", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</div>
                </div>
                <span style={{ fontSize: 12, color: "#888888", marginLeft: 8 }}>{isOpen ? "▲" : "▼"}</span>
              </div>
              {!isOpen && <div style={{ fontSize: 13, color: "#666666", lineHeight: 1.5, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{d.mainPost}</div>}
            </div>
            {isOpen && (
              <div style={{ padding: "0 14px 14px" }}>
                <div style={{ background: "#FFFFFF", border: "1px solid #E5E5E5", borderRadius: 8, padding: 12, borderLeft: "3px solid #0a0a0a", marginBottom: d.reply ? 8 : 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}><div style={{ fontSize: 11, fontWeight: 600, color: "#1A1A1A" }}>本投稿</div><CopyBtn text={d.mainPost} /></div>
                  <div style={{ fontSize: 14, color: "#333333", lineHeight: 1.9, whiteSpace: "pre-wrap" }}>{cleanText(d.mainPost)}</div>
                </div>
                {d.reply && (
                  <div style={{ marginLeft: 16, background: "#FFFFFF", border: "1px solid #E5E5E5", borderRadius: 8, padding: 12, borderLeft: "3px solid #83c2cb", marginBottom: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}><div style={{ fontSize: 11, fontWeight: 600, color: "#0a0a0a" }}>└ リプ投稿</div><CopyBtn text={d.reply} /></div>
                    <div style={{ fontSize: 14, color: "#333333", lineHeight: 1.9, whiteSpace: "pre-wrap" }}>{cleanText(d.reply)}</div>
                  </div>
                )}
                <div style={{ display: "flex", gap: 8 }}>
                  {filter === "draft" && <>
                    <button onClick={() => onEdit(d)} style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #CCCCCC", background: "transparent", color: "#1A1A1A", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>編集</button>
                    <button onClick={() => onMarkPosted(d.id)} style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #83c2cb44", background: "transparent", color: "#0a0a0a", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>投稿済みにする</button>
                  </>}
                  {confirmId === d.id ? (
                    <div style={{ display: "flex", gap: 6, flex: 1 }}>
                      <button onClick={() => { onDelete(d.id); setConfirmId(null); }} style={{ flex: 1, padding: 10, borderRadius: 8, border: "none", background: "#DC3545", color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>削除する</button>
                      <button onClick={() => setConfirmId(null)} style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #E5E5E5", background: "transparent", color: "#555555", fontSize: 12, cursor: "pointer" }}>やめる</button>
                    </div>
                  ) : (
                    <button onClick={() => setConfirmId(d.id)} style={{ padding: 10, borderRadius: 8, border: "1px solid #DC354544", background: "transparent", color: "#DC3545", fontSize: 12, cursor: "pointer" }}>削除</button>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ═══════ タブA ═══════
function TabA({ onSaveDraft, onSchedule, draftEdit, styleProfile, onStyleChange, knowledgePriority, onKnowledgeChange, appealText, onClearAppeal, useCredit, onCreditsChange, username, noteProfile, onNoteChange, onNoteDelete, onPrefillFeedback, useFeedback, onUseFeedbackChange }) {
  const [text, setText] = useState(draftEdit?.mainPost || appealText || "");
  const [isAppeal, setIsAppeal] = useState(!!appealText);
  const [mode, setMode] = useState("tree");
  const [useHook, setUseHook] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [editMain, setEditMain] = useState("");
  const [editReply, setEditReply] = useState("");
  const [editReply2, setEditReply2] = useState("");
  useEffect(() => { if (draftEdit) { setText(draftEdit.mainPost || ""); setIsAppeal(false); } }, [draftEdit]);
  useEffect(() => { if (appealText) { setText(appealText); setIsAppeal(true); } }, [appealText]);
  useEffect(() => { if (result?.rewrite) { setEditMain(cleanText(result.rewrite.main || "")); setEditReply(cleanReplyText(result.rewrite.reply || "")); setEditReply2(cleanReplyText(result.rewrite.reply2 || "")); } }, [result]);
  const run = async () => {
    if (!text.trim()) return; setLoading(true); setError(""); setResult(null);
    try {
      const charge = await useCredit("tabA_score");
      const res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, mode, useHook, styleProfile: styleProfile?.profile || "", knowledgePriority, isAppeal, username, useFeedback, chargeId: charge?.chargeId || null }) });
      const data = await res.json();
      // エラーで終わった回は、サーバー側で1回分が戻っている。残り回数の表示を合わせる
      if (data.refunded && typeof data.credits === "number") onCreditsChange?.(data.credits);
      if (!res.ok) throw new Error(data.error); setResult(data);
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  };
  return (
    <div>
      <NoteCard note={noteProfile} onChangeRequest={onNoteChange} onDelete={onNoteDelete} />
      <StyleCard style={styleProfile} onChangeRequest={onStyleChange} />
      <KnowledgeNozzle values={knowledgePriority} onChange={onKnowledgeChange} />
      {isAppeal && (
        <div style={{ marginBottom: 12, padding: "10px 14px", background: "rgba(240,184,62,0.08)", border: "1px solid rgba(240,184,62,0.3)", borderRadius: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 13, color: "#0a0a0a", fontWeight: 600 }}>note魅力抽出から受け取った素案</span>
          <button onClick={() => { setIsAppeal(false); setText(""); if (onClearAppeal) onClearAppeal(); }} style={{ fontSize: 11, padding: "4px 10px", background: "transparent", border: "1px solid #E5E5E5", borderRadius: 6, color: "#888", cursor: "pointer" }}>クリア</button>
        </div>
      )}
      <div style={{ position: "relative", marginBottom: 16 }}>
        <textarea value={text} onChange={e => { setText(e.target.value); if (isAppeal) setIsAppeal(true); }} placeholder={isAppeal ? "素案が入力されています。「この素案で投稿文を生成＋採点する」を押してください。" : "Threadsの投稿文をここに入力..."} rows={10} style={{ width: "100%", boxSizing: "border-box", background: isAppeal ? "rgba(240,184,62,0.04)" : "#FAFAFA", border: `1px solid ${isAppeal ? "rgba(240,184,62,0.3)" : "#E5E5E5"}`, borderRadius: 12, padding: 16, color: "#1A1A1A", fontSize: 15, lineHeight: 1.7, resize: "vertical", outline: "none", fontFamily: "inherit" }} />
        <div style={{ position: "absolute", bottom: 12, right: 14, fontSize: 12, color: text.length > 500 ? "#DC3545" : "#555555" }}>{text.length}</div>
      </div>
      <ModeSelector value={mode} onChange={setMode} />
      <HookToggle value={useHook} onChange={setUseHook} />
      <FeedbackToggle value={useFeedback} onChange={onUseFeedbackChange} />
      <Btn onClick={run} loading={loading} disabled={!text.trim()} label={isAppeal ? "この素案で投稿文を生成＋採点する" : "採点する"} bg="#f07852" />
      {text.trim() && !loading && <Btn onClick={() => onSaveDraft(text, "")} label="下書き保存" bg="#F5F5F5" color="#666666" />}
      <Err msg={error} />
      {loading && <StepLoadingIndicator steps={isAppeal ? [
        { at: 0, label: "素案を読み込み中" },
        { at: 4000, label: "投稿文を作成中" },
        { at: 12000, label: "投稿案を確認中" },
        { at: 20000, label: "仕上げています。あと少しです" },
      ] : [
        { at: 0, label: "投稿を採点中" },
        { at: 5000, label: "改善投稿を考案中" },
        { at: 14000, label: "投稿案を確認中" },
        { at: 22000, label: "仕上げています。あと少しです" },
      ]} />}
      {result && (
        <div style={{ marginTop: 28 }}>
          <div style={{ textAlign: "center", marginBottom: 28 }}>
            <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 80, height: 80, borderRadius: "50%", fontSize: 36, fontWeight: 800, color: GC[result.grade] || "#fff", background: GB[result.grade] || "rgba(255,255,255,.08)", border: `2px solid ${GC[result.grade] || "#555"}` }}>{result.grade}</div>
            <div style={{ marginTop: 10, fontSize: 22, fontWeight: 700 }}>{result.total}<span style={{ fontSize: 14, color: "#666666" }}> / 100</span></div>
            <div style={{ marginTop: 6, fontSize: 14, color: "#555555" }}>{result.verdict}</div>
            {/* 読者視点の審査（書いた本人ではなく、別呼び出しが読者として付けた点）。自己採点とは独立した信号 */}
            {result.hookRating && (
              <div style={{ marginTop: 10, display: "inline-flex", alignItems: "center", gap: 8, padding: "6px 12px", borderRadius: 20, background: "#FAFAFA", border: "1px solid #E5E5E5", fontSize: 12, color: "#555555" }}>
                <span>読者視点のフック</span>
                <span style={{ letterSpacing: 2, color: result.hookRating >= 4 ? "#f07852" : result.hookRating === 3 ? "#f0b83e" : "#dfb9ae" }}>{"★".repeat(result.hookRating)}{"☆".repeat(5 - result.hookRating)}</span>
              </div>
            )}
            {/* 審査のあとの修正で冒頭が書き換わった回は、★は修正前の冒頭に対する判定 */}
            {result.hookRating && result.hookBeforeRepair && (
              <div style={{ marginTop: 6, fontSize: 11, color: "#888888" }}>※この★は修正前の冒頭に対する判定です。冒頭は審査の指摘を受けて書き直しています</div>
            )}
          </div>
          {result.hooks && <HooksDisplay hooks={result.hooks} />}
          <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 28, marginTop: 28 }}>
            {result.scores && Object.entries(result.scores).map(([k, v]) => (
              <div key={k}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 5 }}><span style={{ color: "#555555" }}>{LABELS[k]}</span><span style={{ fontWeight: 600 }}>{v.score}<span style={{ color: "#888888" }}>/20</span></span></div>
                <div style={{ height: 6, background: "#F0F0F0", borderRadius: 3, overflow: "hidden" }}><div style={{ height: "100%", width: `${(v.score/20)*100}%`, background: v.score >= 16 ? "#f07852" : v.score >= 12 ? "#f0b83e" : v.score >= 8 ? "#83c2cb" : "#dfb9ae", borderRadius: 3 }} /></div>
                <div style={{ fontSize: 12, color: "#666666", marginTop: 4 }}>{v.comment}</div>
              </div>
            ))}
          </div>
          {result.suggestions?.length > 0 && (
            <div style={{ background: "#FAFAFA", border: "1px solid #E5E5E5", borderRadius: 10, padding: 16, marginBottom: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#555555", marginBottom: 10 }}>改善ポイント</div>
              {result.suggestions.map((s, i) => <div key={i} style={{ fontSize: 13, color: "#444444", padding: "6px 0", borderTop: i ? "1px solid #F0F0F0" : "none" }}>{i+1}. {s}</div>)}
            </div>
          )}
          {result.rewrite && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#555555" }}>改善版（編集できます）</div>
              {/* スマホプレビューフレーム */}
              <div style={{ maxWidth: 360, margin: "0 auto", width: "100%", background: "#FFFFFF", border: "2px solid #E5E5E5", borderRadius: 20, padding: "12px 20px 20px", boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
                <div style={{ textAlign: "center", fontSize: 10, color: "#BBB", marginBottom: 10, letterSpacing: 1 }}>THREADS PREVIEW</div>
                <div style={{ background: "#FAFAFA", borderRadius: 10, padding: 14, borderLeft: "3px solid #0a0a0a" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}><div style={{ fontSize: 11, fontWeight: 600, color: "#0a0a0a" }}>本投稿</div><CopyBtn text={editMain} /></div>
                  <textarea value={editMain} onChange={e => setEditMain(e.target.value)} style={{ width: "100%", boxSizing: "border-box", fontSize: 14, color: "#333333", lineHeight: 1.9, border: "1px solid #E5E5E5", borderRadius: 8, padding: 12, background: "#FFFFFF", resize: "vertical", minHeight: editReply ? 80 : 300, fontFamily: "inherit", outline: "none" }} />
                </div>
                {editReply && (
                  <div style={{ marginTop: 10, background: "#FAFAFA", borderRadius: 10, padding: 14, borderLeft: "3px solid #83c2cb" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}><div style={{ fontSize: 11, fontWeight: 600, color: "#83c2cb" }}>└ リプ投稿{editReply2 ? "①" : ""}</div><CopyBtn text={editReply} /></div>
                    <textarea value={editReply} onChange={e => setEditReply(e.target.value)} style={{ width: "100%", boxSizing: "border-box", fontSize: 14, color: "#333333", lineHeight: 1.9, border: "1px solid #E5E5E5", borderRadius: 8, padding: 12, background: "#FFFFFF", resize: "vertical", minHeight: 400, fontFamily: "inherit", outline: "none" }} />
                  </div>
                )}
                {editReply2 && (
                  <div style={{ marginTop: 10, background: "#FAFAFA", borderRadius: 10, padding: 14, borderLeft: "3px solid #83c2cb" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}><div style={{ fontSize: 11, fontWeight: 600, color: "#83c2cb" }}>└ リプ投稿②</div><CopyBtn text={editReply2} /></div>
                    <textarea value={editReply2} onChange={e => setEditReply2(e.target.value)} style={{ width: "100%", boxSizing: "border-box", fontSize: 14, color: "#333333", lineHeight: 1.9, border: "1px solid #E5E5E5", borderRadius: 8, padding: 12, background: "#FFFFFF", resize: "vertical", minHeight: 300, fontFamily: "inherit", outline: "none" }} />
                  </div>
                )}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <Btn onClick={() => onSchedule(editMain, editReply, editReply2)} label="予約投稿" bg="#83c2cb" color="#FFFFFF" />
                <Btn onClick={() => onSaveDraft(editMain, editReply2 ? `${editReply}\n\n${editReply2}` : editReply)} label="改善版を下書き保存" bg="#F5F5F5" color="#666666" />
                {/* 投稿後に数値を入れるための下準備。mode と1行目を添えて渡すので、どの構成・どの冒頭が伸びたかが残る */}
                {onPrefillFeedback && <Btn onClick={() => onPrefillFeedback({ mainPost: editMain, replyPost: editReply2 ? `${editReply}\n\n${editReply2}` : editReply, mode: result.mode || mode, trace: result.trace || "", hookLine: (editMain || "").split("\n").map(s => s.trim()).find(s => s && s !== "　") || "" })} label="投稿後にフィードバック登録（下準備）" bg="#F5F5F5" color="#666666" />}
                <ObsidianBtn large title="改善版" content={editReply ? `${editMain}\n\n***\n\n## リプ投稿\n\n${editReply}${editReply2 ? `\n\n***\n\n## リプ投稿②\n\n${editReply2}` : ""}` : editMain} label="Obsidianに保存" />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ═══════ タブB1：note魅力抽出 ═══════
function TabB1({ onSelectAppeal, onSchedule, useCredit, styleProfile, onStyleChange }) {
  const [file, setFile] = useState(null);
  const [noteUrl, setNoteUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [previousAppeals, setPreviousAppeals] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [editedAppeals, setEditedAppeals] = useState({});
  const [freeOnly, setFreeOnly] = useState(false); // false=全文から作る（デフォルト）, true=無料パートのみ

  const run = async (isReextract = false) => {
    if (!file && !noteUrl.trim()) return;
    setLoading(true); setError(""); setResult(null); setSelectedIndex(null); setEditedAppeals({});
    try {
      await useCredit(isReextract ? "tabB1_reextract" : "tabB1_extract");
      const fd = new FormData();
      if (noteUrl.trim()) { fd.append("noteUrl", noteUrl.trim()); } else { fd.append("file", file); }
      fd.append("type", "b1");
      fd.append("mode", "extract");
      fd.append("freeOnly", freeOnly ? "1" : "0");
      if (isReextract && previousAppeals.length > 0) {
        fd.append("previousAppeals", previousAppeals.map((a, i) => `${i + 1}. ${a.content}`).join("\n"));
      }
      const res = await fetch("/api/generate", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
      if (data.appeals) {
        setPreviousAppeals(prev => [...prev, ...data.appeals]);
        const edited = {};
        data.appeals.forEach((a, i) => { edited[i] = cleanText(a.content || ""); });
        setEditedAppeals(edited);
      }
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  };

  const getEditedContent = (i) => editedAppeals[i] ?? cleanText(result?.appeals?.[i]?.content || "");

  const handleSelect = (i) => {
    onSelectAppeal(getEditedContent(i));
  };

  return (
    <div>
      <div style={{ fontSize: 12, color: "#888", marginBottom: 16, lineHeight: 1.6 }}>
        記事をアップロードすると、投稿の「素案」を5つ抽出します。気に入った素案を選んで「投稿文作成へ進む」をクリックすると、タブAで文体・フック・ナレッジを反映した完成版を作成できます。
      </div>
      <StyleCard style={styleProfile} onChangeRequest={onStyleChange} />
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 12, color: "#555", marginBottom: 6, fontWeight: 600 }}>noteの共有リンクを貼ってください</div>
        <input type="text" value={noteUrl} onChange={e => { setNoteUrl(e.target.value); if (e.target.value.trim()) setFile(null); setResult(null); setPreviousAppeals([]); setSelectedIndex(null); }} placeholder="https://note.com/..." style={{ width: "100%", boxSizing: "border-box", padding: "12px 14px", background: noteUrl.trim() ? "rgba(131,194,203,0.06)" : "#FAFAFA", border: `1px solid ${noteUrl.trim() ? "#83c2cb" : "#E5E5E5"}`, borderRadius: 10, color: "#1A1A1A", fontSize: 13, outline: "none", fontFamily: "inherit" }} />
      </div>
      <div style={{ fontSize: 11, color: "#888", textAlign: "center", marginBottom: 8 }}>または</div>
      <Upload file={file} onChange={f => { setFile(f); if (f) setNoteUrl(""); setResult(null); setPreviousAppeals([]); setSelectedIndex(null); }} />

      {/* 素案の作り方トグル */}
      <div style={{ margin: "16px 0", padding: 16, background: "#FAFAFA", border: "1px solid #E5E5E5", borderRadius: 12 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#1A1A1A", marginBottom: 12 }}>素案の作り方</div>

        <div onClick={() => setFreeOnly(false)} style={{ display: "flex", gap: 10, padding: 12, borderRadius: 10, cursor: "pointer", marginBottom: 8, background: !freeOnly ? "rgba(131,194,203,0.08)" : "transparent", border: `1.5px solid ${!freeOnly ? "#83c2cb" : "#E5E5E5"}` }}>
          <div style={{ width: 18, height: 18, borderRadius: "50%", border: `2px solid ${!freeOnly ? "#83c2cb" : "#CCC"}`, flexShrink: 0, marginTop: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>{!freeOnly && <div style={{ width: 9, height: 9, borderRadius: "50%", background: "#83c2cb" }} />}</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#1A1A1A" }}>核心は伝えない（全文から作る）</div>
            <div style={{ fontSize: 12, color: "#777", marginTop: 3, lineHeight: 1.6 }}>記事全体から作ります。オチや答えは投稿に出さないので、記事を読みたくなる素案になります。</div>
          </div>
        </div>

        <div onClick={() => setFreeOnly(true)} style={{ display: "flex", gap: 10, padding: 12, borderRadius: 10, cursor: "pointer", background: freeOnly ? "rgba(131,194,203,0.08)" : "transparent", border: `1.5px solid ${freeOnly ? "#83c2cb" : "#E5E5E5"}` }}>
          <div style={{ width: 18, height: 18, borderRadius: "50%", border: `2px solid ${freeOnly ? "#83c2cb" : "#CCC"}`, flexShrink: 0, marginTop: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>{freeOnly && <div style={{ width: 9, height: 9, borderRadius: "50%", background: "#83c2cb" }} />}</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#1A1A1A" }}>有料パートは一切使わない</div>
            <div style={{ fontSize: 12, color: "#777", marginTop: 3, lineHeight: 1.6 }}>無料で読める範囲だけで作ります。有料部分は完全に無視します。</div>
          </div>
        </div>

        {freeOnly && (
          <div style={{ marginTop: 12, padding: 12, background: "rgba(240,184,62,0.08)", border: "1px solid rgba(240,184,62,0.25)", borderRadius: 10, fontSize: 12, color: "#7a5c12", lineHeight: 1.7 }}>
            💡 より正確に無料パートを見分けるには、記事の無料と有料の境目に「ここから有料」という一文を入れてください。入っていない場合は、記事の前半（全体の約1/3）を無料パートとして扱います。
          </div>
        )}
      </div>

      <Btn onClick={() => run(false)} loading={loading} disabled={!file && !noteUrl.trim()} label="魅力を抽出する（5案）" bg="#edbb3f" color="#1A1A1A" />
      <Err msg={error} />
      {loading && <StepLoadingIndicator steps={[
        { at: 0, label: "記事を読み込み中" },
        { at: 5000, label: "記事の核心を分析中" },
        { at: 13000, label: "刺さる切り口を探しています" },
        { at: 22000, label: "魅力を抽出中。あと少しです" },
      ]} />}

      {result && (
        <div style={{ marginTop: 24 }}>
          {result.freeOnlyInfo === "marker" && (
            <div style={{ marginBottom: 16, padding: "10px 14px", background: "rgba(131,194,203,0.1)", border: "1px solid rgba(131,194,203,0.3)", borderRadius: 10, fontSize: 12, color: "#2a7a86", lineHeight: 1.6 }}>
              ✓ 無料パート（「ここから有料」より前）のみを使って抽出しました。
            </div>
          )}
          {result.freeOnlyInfo === "fallback" && (
            <div style={{ marginBottom: 16, padding: "10px 14px", background: "rgba(240,184,62,0.1)", border: "1px solid rgba(240,184,62,0.3)", borderRadius: 10, fontSize: 12, color: "#7a5c12", lineHeight: 1.6 }}>
              ℹ️ 「ここから有料」が見つからなかったため、記事の前半（約1/3）を無料パートとして抽出しました。
            </div>
          )}
          <div style={{ fontSize: 14, fontWeight: 600, color: "#0a0a0a", marginBottom: 12 }}>抽出された投稿の素案（5案）</div>
          <div style={{ fontSize: 12, color: "#888", marginBottom: 16 }}>素案は編集できます。気に入った素案をタップして「投稿文作成へ進む」をクリックしてください</div>

          {result.appeals?.map((appeal, i) => (
            <div key={i} onClick={() => setSelectedIndex(i)} style={{
              background: selectedIndex === i ? "rgba(0,0,0,0.03)" : "#FAFAFA",
              border: `2px solid ${selectedIndex === i ? "#0a0a0a" : "#E5E5E5"}`,
              borderRadius: 10, padding: 16, marginBottom: 12, cursor: "pointer", transition: "all .15s"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: "#f07852" }}>案 {i + 1}：{appeal.angle}</div>
                {selectedIndex === i && <div style={{ fontSize: 11, color: "#0a0a0a", fontWeight: 600 }}>選択中</div>}
              </div>
              {appeal.painPoint && <div style={{ fontSize: 12, color: "#DC3545", marginBottom: 4, lineHeight: 1.5 }}>痛点：{appeal.painPoint}</div>}
              {appeal.infoGap && <div style={{ fontSize: 12, color: "#0a0a0a", marginBottom: 8, lineHeight: 1.5 }}>ギャップ：{appeal.infoGap}</div>}
              <div onClick={e => e.stopPropagation()}>
                <textarea value={getEditedContent(i)} onChange={e => setEditedAppeals(prev => ({ ...prev, [i]: e.target.value }))} style={{ width: "100%", boxSizing: "border-box", fontSize: 14, color: "#1A1A1A", lineHeight: 1.9, background: "#FFFFFF", borderRadius: 8, padding: 12, border: "1px solid #E5E5E5", borderLeft: "3px solid #0a0a0a", resize: "vertical", minHeight: 200, fontFamily: "inherit", outline: "none" }} />
              </div>
              <div onClick={e => e.stopPropagation()} style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
                <CopyBtn text={getEditedContent(i)} />
                <ObsidianBtn title={`素案${i + 1}`} content={getEditedContent(i)} />
                {onSchedule && <button onClick={() => onSchedule(getEditedContent(i), "")} style={{ fontSize: 11, padding: "3px 10px", background: "rgba(131,194,203,0.1)", border: "1px solid #83c2cb", borderRadius: 6, color: "#0a0a0a", cursor: "pointer" }}>予約投稿</button>}
              </div>
            </div>
          ))}

          {/* 全案Obsidian保存 */}
          {result.appeals?.length > 0 && (
            <div style={{ marginTop: 12, marginBottom: 8 }}>
              <ObsidianBtnAll title="素案5案" contents={result.appeals.map((_, i) => getEditedContent(i))} />
            </div>
          )}

          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <button onClick={() => run(true)} disabled={loading} style={{
              flex: 1, padding: 14, borderRadius: 10, border: "1px solid #E5E5E5", background: "#FFFFFF",
              color: "#555", fontSize: 13, fontWeight: 600, cursor: loading ? "wait" : "pointer"
            }}>もう一度抽出する（別角度）</button>

            <button onClick={() => { if (selectedIndex !== null) handleSelect(selectedIndex); }} disabled={selectedIndex === null} style={{
              flex: 1, padding: 14, borderRadius: 10, border: "none",
              background: selectedIndex !== null ? "#0a0a0a" : "#E5E5E5",
              color: selectedIndex !== null ? "#FFFFFF" : "#999",
              fontSize: 13, fontWeight: 600, cursor: selectedIndex !== null ? "pointer" : "default"
            }}>投稿文作成へ進む →</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════ タブB2 ═══════
function TabB2({ onSaveDraft, styleProfile, onStyleChange, useCredit }) {
  const [file, setFile] = useState(null);
  const [noteUrl, setNoteUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [lineBreak, setLineBreak] = useState(true);
  const run = async () => {
    if (!file && !noteUrl.trim()) return; setLoading(true); setError(""); setResult(null);
    try {
      await useCredit("tabB2_ghost");
      const fd = new FormData();
      if (noteUrl.trim()) { fd.append("noteUrl", noteUrl.trim()); } else { fd.append("file", file); }
      fd.append("type", "b2"); fd.append("mode", "single"); fd.append("styleProfile", styleProfile?.profile || ""); fd.append("lineBreak", lineBreak ? "true" : "false");
      const res = await fetch("/api/generate", { method: "POST", body: fd });
      const data = await res.json(); if (!res.ok) throw new Error(data.error); setResult(data);
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  };
  return (
    <div>
      <StyleCard style={styleProfile} onChangeRequest={onStyleChange} />
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 12, color: "#555", marginBottom: 6, fontWeight: 600 }}>noteの共有リンクを貼ってください</div>
        <input type="text" value={noteUrl} onChange={e => { setNoteUrl(e.target.value); if (e.target.value.trim()) setFile(null); setResult(null); }} placeholder="https://note.com/..." style={{ width: "100%", boxSizing: "border-box", padding: "12px 14px", background: noteUrl.trim() ? "rgba(131,194,203,0.06)" : "#FAFAFA", border: `1px solid ${noteUrl.trim() ? "#83c2cb" : "#E5E5E5"}`, borderRadius: 10, color: "#1A1A1A", fontSize: 13, outline: "none", fontFamily: "inherit" }} />
      </div>
      <div style={{ fontSize: 11, color: "#888", textAlign: "center", marginBottom: 8 }}>または</div>
      <Upload file={file} onChange={f => { setFile(f); if (f) setNoteUrl(""); setResult(null); }} />
      <div style={{ fontSize: 12, color: "#888888", marginBottom: 12 }}>※ ゴースト投稿は本投稿のみ（200文字以内）で生成されます</div>
      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        {[{ id: "break", label: "改行あり" }, { id: "nobreak", label: "改行なし" }].map(o => (
          <button key={o.id} onClick={() => setLineBreak(o.id === "break")} style={{
            flex: 1, padding: "10px 8px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600,
            background: (o.id === "break" ? lineBreak : !lineBreak) ? "#0a0a0a" : "#FAFAFA",
            color: (o.id === "break" ? lineBreak : !lineBreak) ? "#fff" : "#888",
            border: (o.id === "break" ? lineBreak : !lineBreak) ? "none" : "1px solid #E5E5E5",
          }}>{o.label}</button>
        ))}
      </div>
      <Btn onClick={run} loading={loading} disabled={!file && !noteUrl.trim()} label="ゴースト投稿を生成（5案）" bg="#83c2cb" color="#1A1A1A" />
      <Err msg={error} />
      {loading && <><LoadingIndicator message="生成中（しばらくお待ちください）" /><div style={{ textAlign: "center", fontSize: 12, color: "#888", marginTop: 8 }}>記事の文量が多ければ多いほど、時間がかかります。しばらくお待ちください。</div></>}
      {result && (
        <div style={{ marginTop: 24 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#555555", marginBottom: 12 }}>生成結果（5案）</div>
          {result.posts.map((p, i) => <Card key={i} index={i+1} main={p.main} reply="" onSave={(m) => onSaveDraft(m, "")} />)}
          {result.posts.length > 0 && (
            <div style={{ marginTop: 8 }}>
              <ObsidianBtnAll title="ゴースト投稿5案" contents={result.posts.map(p => p.main)} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ═══════ 自動スコアリング（フィードバックデータから自動計算）═══════
function calcAutoScores(feedbacks) {
  if (!feedbacks || feedbacks.length === 0) return [];
  
  // エンゲージメント率を計算（コメントは重み2倍＝アルゴリズムに効くため）
  const withEng = feedbacks.map(f => {
    const v = f.views || 0;
    const l = f.likes || 0;
    const c = f.comments || 0;
    const engRate = v > 0 ? (l + c * 2) / v * 100 : 0;
    return { ...f, engRate };
  });

  // 投稿が1件だけの場合はエンゲージメント率で固定閾値判定
  if (withEng.length === 1) {
    return withEng.map(f => {
      const s = Math.min(Math.round(f.engRate * 12), 100);
      return { ...f, autoScore: s, autoGrade: s >= 90 ? "S" : s >= 75 ? "A" : s >= 60 ? "B" : s >= 40 ? "C" : "D" };
    });
  }

  // 2件以上：自分の平均との相対評価
  const avgViews = withEng.reduce((s, f) => s + (f.views || 0), 0) / withEng.length;
  const avgEng = withEng.reduce((s, f) => s + f.engRate, 0) / withEng.length;

  return withEng.map(f => {
    // ビュー数の相対スコア（平均=50, 2倍=100, 0=0）
    const viewRatio = avgViews > 0 ? (f.views || 0) / avgViews : 1;
    const viewScore = Math.min(Math.round(viewRatio * 40), 60);
    // エンゲージメント率の相対スコア
    const engRatio = avgEng > 0 ? f.engRate / avgEng : 1;
    const engScore = Math.min(Math.round(engRatio * 40), 60);
    // 合計（最大100）
    const total = Math.min(viewScore + engScore, 100);
    const grade = total >= 85 ? "S" : total >= 70 ? "A" : total >= 50 ? "B" : total >= 30 ? "C" : "D";
    return { ...f, autoScore: total, autoGrade: grade };
  });
}

// ═══════ タブD：フィードバック ═══════
function TabD({ username, prefill, onPrefillConsumed }) {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const EMPTY_FORM = { mainPost: "", replyPost: "", views: "", likes: "", comments: "", profileViews: "", mode: "", source: "manual", hookLine: "", trace: "" };
  // 「何がプロフィールを開かせたか」の考察と、いまのデータ件数
  const [insightInfo, setInsightInfo] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  // タブAの改善版から「下準備」で渡されたときは、本文・構成・1行目を埋めた状態でフォームを開く。
  // 数値（ビュー・いいね・コメント）は投稿後に入れる
  useEffect(() => {
    if (prefill) {
      setForm({ ...EMPTY_FORM, mainPost: prefill.mainPost || "", replyPost: prefill.replyPost || "", mode: prefill.mode || "", source: "tabA", hookLine: prefill.hookLine || "", trace: prefill.trace || "" });
      setShowForm(true);
      if (onPrefillConsumed) onPrefillConsumed();
    }
  }, [prefill]);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2500); };

  // データ取得
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/feedback?username=${encodeURIComponent(username)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setFeedbacks(calcAutoScores(data.data || []));
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  };

  // 保存済みの考察を読む（APIは呼ばれない）
  const loadInsight = async () => {
    try {
      const res = await fetch(`/api/feedback/insight?username=${encodeURIComponent(username)}`);
      const d = await res.json();
      if (res.ok) setInsightInfo(d);
    } catch {}
  };
  // プロフィールへのアクセスを足した・直したあとに呼ぶ。件数が節目（6件、以後3件ごと）に届いたときだけ分析が走る
  const refreshInsight = async () => {
    try {
      const res = await fetch("/api/feedback/insight", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username }) });
      const d = await res.json();
      if (res.ok) {
        setInsightInfo(d);
        if (d.refreshed) showToast("プロフィールを開かせた要因を分析しました");
      }
    } catch {}
  };

  useEffect(() => { loadData(); loadInsight(); }, [username]);

  // 保存（新規の追加）
  const handleSave = async () => {
    if (!form.mainPost.trim()) { setError("投稿文を入力してください"); return; }
    setSaving(true); setError("");
    const hasProfile = form.profileViews !== "";
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, mainPost: form.mainPost, replyPost: form.replyPost, views: form.views ? Number(form.views) : null, likes: form.likes ? Number(form.likes) : null, comments: form.comments ? Number(form.comments) : null, profileViews: hasProfile ? Number(form.profileViews) : null, mode: form.mode || null, source: form.source || "manual", hookLine: form.hookLine || null, trace: form.trace || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setForm(EMPTY_FORM);
      setShowForm(false);
      showToast("フィードバックを保存しました");
      loadData();
      if (hasProfile) refreshInsight();
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  };
  const closeForm = () => { setShowForm(false); setForm(EMPTY_FORM); setError(""); };

  // 登録済みのフィードバックを更新する。一覧のカードを開くと全項目をその場で直せる（FeedbackCard）。
  // 更新後は一覧を読み直すので、スコアとグレードはその場で計算し直される
  //（スコアは自分の平均との比較なので、1件を直すとほかの投稿の点も少し動く）
  const handleUpdate = async (id, d) => {
    const res = await fetch("/api/feedback", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, username, mainPost: d.mainPost, replyPost: d.replyPost, views: d.views, likes: d.likes, comments: d.comments, profileViews: d.profileViews, mode: d.mode || null }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    showToast("更新しました。スコアとグレードを計算し直しました");
    await loadData();
    refreshInsight();
  };

  // 入力中の数字で保存したら、スコアとグレードがどうなるか（保存前の見込み）
  const previewScore = (id, d) => {
    const n = (v) => (v === "" || v === null || v === undefined ? null : Number(v));
    const next = feedbacks.map(f => (f.id === id ? { ...f, views: n(d.views), likes: n(d.likes), comments: n(d.comments) } : f));
    const hit = calcAutoScores(next).find(f => f.id === id);
    return hit ? { score: hit.autoScore, grade: hit.autoGrade } : null;
  };

  // 削除
  const handleDelete = async (id) => {
    try {
      await fetch(`/api/feedback?id=${id}&username=${encodeURIComponent(username)}`, { method: "DELETE" });
      setConfirmDeleteId(null);
      showToast("削除しました");
      loadData();
    } catch (e) { setError(e.message); }
  };

  const inputStyle = { width: "100%", boxSizing: "border-box", padding: "10px 14px", background: "#FFFFFF", border: "1px solid #E5E5E5", borderRadius: 8, color: "#1A1A1A", fontSize: 14, outline: "none", fontFamily: "inherit" };
  const labelStyle = { fontSize: 12, color: "#666666", marginBottom: 4, display: "block" };

  // 統計
  const avgViews = feedbacks.length > 0 ? Math.round(feedbacks.filter(f => f.views).reduce((s, f) => s + (f.views || 0), 0) / (feedbacks.filter(f => f.views).length || 1)) : 0;
  const avgScore = feedbacks.length > 0 ? Math.round(feedbacks.reduce((s, f) => s + (f.autoScore || 0), 0) / feedbacks.length) : 0;

  return (
    <div>
      <div style={{ fontSize: 12, color: "#888888", marginBottom: 16 }}>ログイン中: {username}</div>

      {/* 統計カード */}
      {feedbacks.length > 0 && (
        <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
          <div style={{ flex: 1, background: "#FAFAFA", border: "1px solid #E5E5E5", borderRadius: 10, padding: 14, textAlign: "center" }}>
            <div style={{ fontSize: 11, color: "#666666", marginBottom: 4 }}>投稿数</div>
            <div style={{ fontSize: 22, fontWeight: 700 }}>{feedbacks.length}</div>
          </div>
          <div style={{ flex: 1, background: "#FAFAFA", border: "1px solid #E5E5E5", borderRadius: 10, padding: 14, textAlign: "center" }}>
            <div style={{ fontSize: 11, color: "#666666", marginBottom: 4 }}>平均ビュー</div>
            <div style={{ fontSize: 22, fontWeight: 700 }}>{avgViews.toLocaleString()}</div>
          </div>
          <div style={{ flex: 1, background: "#FAFAFA", border: "1px solid #E5E5E5", borderRadius: 10, padding: 14, textAlign: "center" }}>
            <div style={{ fontSize: 11, color: "#666666", marginBottom: 4 }}>平均スコア</div>
            <div style={{ fontSize: 22, fontWeight: 700 }}>{avgScore}</div>
          </div>
        </div>
      )}

      {/* プロフィールを開かせた要因。データが6件たまると分析が始まり、以後は投稿づくりに自動で使われる */}
      {insightInfo && insightInfo.available !== false && (insightInfo.insight || feedbacks.length > 0) && (
        <div style={{ background: "#FAFAFA", border: "1px solid #E5E5E5", borderRadius: 10, padding: 14, marginBottom: 20 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#1A1A1A", marginBottom: 6 }}>プロフィールを開かせた要因</div>
          {insightInfo.insight ? (
            <>
              <div style={{ fontSize: 11, color: "#888888", marginBottom: 10, lineHeight: 1.6 }}>
                プロフィールへのアクセスを記録した投稿 {insightInfo.insight.dataCount}件を、ビューに対して多かったものと少なかったものに分けて比べた結果です。タブAの投稿づくりに自動で使われます。
                {insightInfo.untilRefresh > 0 && <>あと{insightInfo.untilRefresh}件記録すると、分析し直します。</>}
              </div>
              <div style={{ fontSize: 13, color: "#333333", lineHeight: 1.8, whiteSpace: "pre-wrap", background: "#FFFFFF", border: "1px solid #F0F0F0", borderRadius: 8, padding: 12 }}>{insightInfo.insight.text}</div>
            </>
          ) : (
            <div style={{ fontSize: 12, color: "#555555", lineHeight: 1.8 }}>
              投稿ごとの「プロフィールへのアクセス」を記録すると、ビューに対してアクセスが多かった投稿を、次の投稿づくりの参考にします。
              <div style={{ marginTop: 6 }}>
                ・{insightInfo.minExamples}件から：多かった投稿の実例を参考にします<br />
                ・{insightInfo.minInsight}件から：多かった投稿と少なかった投稿を比べ、何が効いたかを分析します
              </div>
              <div style={{ marginTop: 6, color: "#1A1A1A", fontWeight: 600 }}>
                いま {insightInfo.dataCount}件{insightInfo.untilInsight > 0 ? `（分析まであと${insightInfo.untilInsight}件）` : ""}
              </div>
              <div style={{ marginTop: 4, color: "#888888" }}>すでに登録した投稿にも、下の一覧から追加できます。</div>
            </div>
          )}
        </div>
      )}

      {/* 入力フォーム表示ボタン */}
      {!showForm && (
        <button onClick={() => setShowForm(true)} style={{ width: "100%", padding: 14, borderRadius: 10, border: "none", cursor: "pointer", background: "#0a0a0a", color: "#FFFFFF", fontSize: 15, fontWeight: 600, marginBottom: 20 }}>
          フィードバックを記録する
        </button>
      )}

      {/* 入力フォーム */}
      {showForm && (
        <div style={{ background: "#FAFAFA", border: "1px solid #E5E5E5", borderRadius: 12, padding: 16, marginBottom: 20 }}>
          <div style={{ fontSize: 15, fontWeight: 600, color: "#1A1A1A", marginBottom: 16 }}>投稿フィードバックを記録</div>

          <div style={{ marginBottom: 12 }}>
            <label style={labelStyle}>投稿した本文</label>
            <textarea value={form.mainPost} onChange={e => setForm({ ...form, mainPost: e.target.value })} rows={3} placeholder="投稿した本文を貼り付け" style={{ ...inputStyle, resize: "vertical" }} />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label style={labelStyle}>リプ文（あれば）</label>
            <textarea value={form.replyPost} onChange={e => setForm({ ...form, replyPost: e.target.value })} rows={2} placeholder="リプ投稿の内容" style={{ ...inputStyle, resize: "vertical" }} />
          </div>

          {/* 構成を残す。どの構成（本投稿のみ／本投稿＋リプ）の実績かが分かると、同じ構成の手本を優先できる */}
          <div style={{ marginBottom: 12 }}>
            <label style={labelStyle}>投稿の形式{form.source === "tabA" && <span style={{ color: "#f07852", marginLeft: 6 }}>（タブAの改善版から）</span>}</label>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {[["", "未指定"], ["single", "本投稿のみ"], ["tree", "本投稿＋リプ"]].map(([v, l]) => (
                <button key={v} onClick={() => setForm({ ...form, mode: v })} style={{ padding: "6px 12px", borderRadius: 8, border: `1px solid ${form.mode === v || (v === "tree" && form.mode === "treeAuto") || (v === "single" && form.mode === "singleShort") ? "#0a0a0a" : "#E5E5E5"}`, background: form.mode === v || (v === "tree" && form.mode === "treeAuto") || (v === "single" && form.mode === "singleShort") ? "#0a0a0a" : "#FFFFFF", color: form.mode === v || (v === "tree" && form.mode === "treeAuto") || (v === "single" && form.mode === "singleShort") ? "#FFFFFF" : "#555555", fontSize: 12, cursor: "pointer" }}>{l}</button>
              ))}
            </div>
          </div>

          <div style={{ fontSize: 12, color: "#888", marginBottom: 8 }}>Threadsインサイトの数値を入力してください</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 6 }}>
            <div><label style={labelStyle}>ビュー数</label><input type="number" value={form.views} onChange={e => setForm({ ...form, views: e.target.value })} placeholder="3200" style={inputStyle} /></div>
            <div><label style={labelStyle}>いいね数</label><input type="number" value={form.likes} onChange={e => setForm({ ...form, likes: e.target.value })} placeholder="45" style={inputStyle} /></div>
            <div><label style={labelStyle}>コメント数</label><input type="number" value={form.comments} onChange={e => setForm({ ...form, comments: e.target.value })} placeholder="12" style={inputStyle} /></div>
            <div><label style={labelStyle}>プロフィールへのアクセス</label><input type="number" min="0" value={form.profileViews} onChange={e => setForm({ ...form, profileViews: e.target.value })} placeholder="30" style={inputStyle} /></div>
          </div>
          <div style={{ fontSize: 11, color: "#888888", marginBottom: 12, lineHeight: 1.6 }}>数値は空欄でも保存できます。あとから一覧のカードを開いて、すべての項目を直せます。</div>

          {error && <div style={{ marginBottom: 12, padding: 10, background: "rgba(220,53,69,.06)", borderRadius: 8, color: "#DC3545", fontSize: 13 }}>{error}</div>}

          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={closeForm} style={{ flex: 1, padding: 12, borderRadius: 8, border: "1px solid #E5E5E5", background: "transparent", color: "#555555", fontSize: 14, cursor: "pointer" }}>キャンセル</button>
            <button onClick={handleSave} disabled={saving} style={{ flex: 1, padding: 12, borderRadius: 8, border: "none", background: saving ? "#E5E5E5" : "#F5F5F5", color: "#000", fontSize: 14, fontWeight: 600, cursor: saving ? "wait" : "pointer" }}>{saving ? "保存中..." : "保存する"}</button>
          </div>
        </div>
      )}

      {/* ローディング */}
      {loading && <div style={{ textAlign: "center", color: "#888888", padding: 20 }}>読み込み中...</div>}

      {/* フィードバック一覧 */}
      {!loading && feedbacks.length === 0 && !showForm && (
        <div style={{ textAlign: "center", color: "#888888", fontSize: 14, padding: 40 }}>まだフィードバックがありません</div>
      )}

      {feedbacks.map(f => (
        <FeedbackCard key={f.id} fb={f} onDelete={handleDelete} confirmDeleteId={confirmDeleteId} setConfirmDeleteId={setConfirmDeleteId} onUpdate={handleUpdate} previewScore={previewScore} />
      ))}

      {/* トースト */}
      {toast && <div style={{ position: "fixed", bottom: 32, left: "50%", transform: "translateX(-50%)", background: "#E5E5E5", color: "#1A1A1A", padding: "12px 24px", borderRadius: 10, fontSize: 14, fontWeight: 500, zIndex: 9999, boxShadow: "0 4px 20px rgba(0,0,0,.5)" }}>{toast}</div>}
    </div>
  );
}

// ═══════ フィードバックカード ═══════
function FeedbackCard({ fb, onDelete, confirmDeleteId, setConfirmDeleteId, onUpdate, previewScore }) {
  const [expanded, setExpanded] = useState(false);
  // カードを開くと、本文・リプ・数値・形式のすべてをその場で直せる。
  // draft は入力中の値。数値も文字列で持ち、空は「未入力」を表す
  const s = (v) => (v === null || v === undefined ? "" : String(v));
  const fromFb = () => ({ mainPost: fb.main_post || "", replyPost: fb.reply_post || "", views: s(fb.views), likes: s(fb.likes), comments: s(fb.comments), profileViews: s(fb.profile_views), mode: fb.mode || "" });
  const [draft, setDraft] = useState(fromFb);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  // 保存して一覧が読み直されたら、入力欄も保存後の値に合わせる
  useEffect(() => { setDraft(fromFb()); }, [fb.main_post, fb.reply_post, fb.views, fb.likes, fb.comments, fb.profile_views, fb.mode]);
  const orig = fromFb();
  const changed = Object.keys(orig).some(k => draft[k] !== orig[k]);
  const set = (k) => (e) => { setDraft({ ...draft, [k]: e.target.value }); setErr(""); };
  const save = async () => {
    if (!onUpdate || !changed) return;
    if (!draft.mainPost.trim()) { setErr("本投稿を入力してください"); return; }
    setSaving(true); setErr("");
    try { await onUpdate(fb.id, draft); }
    catch (e) { setErr(e.message); }
    finally { setSaving(false); }
  };
  // 入力中の数字で保存した場合の、スコアとグレードの見込み
  const preview = changed && previewScore ? previewScore(fb.id, draft) : null;
  const scoreWillChange = !!preview && (preview.score !== fb.autoScore || preview.grade !== fb.autoGrade);
  const dv = Number(draft.views);
  const dp = draft.profileViews === "" ? null : Number(draft.profileViews);
  const per1000 = dv > 0 && dp !== null && Number.isFinite(dp) ? (dp * 1000 / dv).toFixed(1) : null;
  const isTree = (m) => m === "tree" || m === "treeAuto";
  const isSingle = (m) => m === "single" || m === "singleShort";
  const fieldStyle = { width: "100%", boxSizing: "border-box", padding: "8px 12px", background: "#FFFFFF", border: "1px solid #E5E5E5", borderRadius: 8, color: "#1A1A1A", fontSize: 14, outline: "none", fontFamily: "inherit" };
  const labelStyle = { fontSize: 12, color: "#666666", display: "block", marginBottom: 4 };
  return (
    <div style={{ background: "#FAFAFA", border: "1px solid #E5E5E5", borderRadius: 10, marginBottom: 12, overflow: "hidden" }}>
      <div onClick={() => setExpanded(!expanded)} style={{ padding: 14, cursor: "pointer" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, color: "#666666", lineHeight: 1.5, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{fb.main_post}</div>
            <div style={{ fontSize: 11, color: "#888888", marginTop: 6 }}>{new Date(fb.created_at).toLocaleString("ja-JP", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</div>
          </div>
          <span style={{ fontSize: 12, color: "#888888", marginLeft: 8 }}>{expanded ? "▲" : "▼ 開いて編集"}</span>
        </div>
        {/* ミニ指標 */}
        <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
          {fb.autoGrade && <span style={{ fontSize: 12, fontWeight: 700, color: GC[fb.autoGrade] || "#888" }}>{fb.autoGrade}</span>}
          {fb.autoScore != null && <span style={{ fontSize: 12, color: "#f07852" }}>{fb.autoScore}pt</span>}
          {fb.views && <span style={{ fontSize: 12, color: "#0a0a0a" }}>▷ {fb.views.toLocaleString()}</span>}
          {fb.likes && <span style={{ fontSize: 12, color: "#ef7c50" }}>♥{fb.likes}</span>}
          {fb.comments != null && fb.comments > 0 && <span style={{ fontSize: 12, color: "#83c2cb" }}>💬{fb.comments}</span>}
          {fb.profile_views != null && <span style={{ fontSize: 12, color: "#555555" }}>プロフ {Number(fb.profile_views).toLocaleString()}</span>}
        </div>
      </div>

      {expanded && (
        <div style={{ padding: "0 14px 14px" }}>
          {/* スコアとグレード（ビュー・いいね・コメントから自動で計算。直して更新すると計算し直される） */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: scoreWillChange ? 6 : 12 }}>
            <div style={{ background: "#FFFFFF", borderRadius: 6, padding: 8, textAlign: "center" }}>
              <div style={{ fontSize: 10, color: "#888888" }}>スコア</div>
              <div style={{ fontSize: 16, fontWeight: 600, color: "#f07852" }}>{fb.autoScore}</div>
            </div>
            <div style={{ background: "#FFFFFF", borderRadius: 6, padding: 8, textAlign: "center" }}>
              <div style={{ fontSize: 10, color: "#888888" }}>グレード</div>
              <div style={{ fontSize: 16, fontWeight: 600, color: GC[fb.autoGrade] || "#f0b83e" }}>{fb.autoGrade}</div>
            </div>
          </div>
          {scoreWillChange && (
            <div style={{ marginBottom: 12, padding: "8px 10px", background: "#FFFFFF", border: "1px solid rgba(240,120,82,0.4)", borderRadius: 8, fontSize: 12, color: "#555555" }}>
              更新すると：スコア <b style={{ color: "#f07852" }}>{preview.score}</b>／グレード <b style={{ color: GC[preview.grade] || "#f0b83e" }}>{preview.grade}</b> になります
            </div>
          )}

          {/* 本投稿 */}
          <div style={{ marginBottom: 10 }}>
            <label style={labelStyle}>本投稿</label>
            <textarea value={draft.mainPost} onChange={set("mainPost")} rows={5} style={{ ...fieldStyle, lineHeight: 1.8, resize: "vertical", borderLeft: "3px solid #0a0a0a" }} />
          </div>
          {/* リプ */}
          <div style={{ marginBottom: 10 }}>
            <label style={labelStyle}>リプ投稿（無ければ空のまま）</label>
            <textarea value={draft.replyPost} onChange={set("replyPost")} rows={draft.replyPost ? 5 : 2} placeholder="リプ投稿の内容" style={{ ...fieldStyle, lineHeight: 1.8, resize: "vertical", borderLeft: "3px solid #83c2cb" }} />
          </div>

          {/* 数値 */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 6 }}>
            <div><label style={labelStyle}>ビュー数</label><input type="number" min="0" value={draft.views} onChange={set("views")} placeholder="3200" style={fieldStyle} /></div>
            <div><label style={labelStyle}>いいね数</label><input type="number" min="0" value={draft.likes} onChange={set("likes")} placeholder="45" style={fieldStyle} /></div>
            <div><label style={labelStyle}>コメント数</label><input type="number" min="0" value={draft.comments} onChange={set("comments")} placeholder="12" style={fieldStyle} /></div>
            <div><label style={labelStyle}>プロフィールへのアクセス</label><input type="number" min="0" value={draft.profileViews} onChange={set("profileViews")} placeholder="30" style={fieldStyle} /></div>
          </div>
          <div style={{ fontSize: 11, color: "#888888", marginBottom: 12, lineHeight: 1.6 }}>
            数値を空にすると「未入力」に戻ります。{per1000 !== null && <>プロフィールへのアクセスは、1,000ビューあたり {per1000}件です。</>}
          </div>

          {/* 形式 */}
          <div style={{ marginBottom: 12 }}>
            <label style={labelStyle}>投稿の形式</label>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {[["", "未指定", (m) => !m], ["single", "本投稿のみ", isSingle], ["tree", "本投稿＋リプ", isTree]].map(([v, l, on]) => (
                <button key={v} onClick={() => { if (!on(draft.mode)) { setDraft({ ...draft, mode: v }); setErr(""); } }} style={{ padding: "6px 12px", borderRadius: 8, border: `1px solid ${on(draft.mode) ? "#0a0a0a" : "#E5E5E5"}`, background: on(draft.mode) ? "#0a0a0a" : "#FFFFFF", color: on(draft.mode) ? "#FFFFFF" : "#555555", fontSize: 12, cursor: "pointer" }}>{l}</button>
              ))}
            </div>
          </div>

          {err && <div style={{ marginBottom: 12, padding: 10, background: "rgba(220,53,69,.06)", borderRadius: 8, color: "#DC3545", fontSize: 13 }}>{err}</div>}

          {/* 更新・削除 */}
          {confirmDeleteId === fb.id ? (
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={() => onDelete(fb.id)} style={{ flex: 1, padding: 10, borderRadius: 8, border: "none", background: "#DC3545", color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>削除する</button>
              <button onClick={() => setConfirmDeleteId(null)} style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #E5E5E5", background: "transparent", color: "#555555", fontSize: 12, cursor: "pointer" }}>やめる</button>
            </div>
          ) : (
            <>
              <button onClick={save} disabled={saving || !changed} style={{ width: "100%", padding: 12, borderRadius: 8, border: "none", background: changed && !saving ? "#0a0a0a" : "#E5E5E5", color: changed && !saving ? "#FFFFFF" : "#888888", fontSize: 14, fontWeight: 600, cursor: changed && !saving ? "pointer" : "default", marginBottom: 8 }}>{saving ? "更新中..." : changed ? "更新する" : "更新する（変更なし）"}</button>
              <div style={{ display: "flex", gap: 6 }}>
                {changed && !saving && <button onClick={() => { setDraft(fromFb()); setErr(""); }} style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #E5E5E5", background: "transparent", color: "#555555", fontSize: 12, cursor: "pointer" }}>元に戻す</button>}
                <button onClick={() => setConfirmDeleteId(fb.id)} style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #DC354544", background: "transparent", color: "#DC3545", fontSize: 12, cursor: "pointer" }}>削除</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ═══════ 会員情報変更 ═══════
function ProfileScreen({ username, onBack, onPurchase }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ email: "", birthday: "", threadsAccount: "", currentPassword: "", newPassword: "" });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "getProfile", username }) });
        const data = await res.json();
        if (data.profile) {
          setProfile(data.profile);
          setForm(f => ({ ...f, email: data.profile.email || "", birthday: data.profile.birthday?.slice(0, 10) || "", threadsAccount: data.profile.threads_account || "" }));
        }
      } catch {} finally { setLoading(false); }
    })();
  }, [username]);

  const handleSave = async () => {
    if (!form.currentPassword) { setErr("現在のパスワードを入力してください"); return; }
    setSaving(true); setErr(""); setMsg("");
    try {
      const res = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "updateProfile", username, currentPassword: form.currentPassword, email: form.email, birthday: form.birthday, threadsAccount: form.threadsAccount, newPassword: form.newPassword || null }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMsg("会員情報を更新しました"); setForm(f => ({ ...f, currentPassword: "", newPassword: "" }));
    } catch (e) { setErr(e.message); } finally { setSaving(false); }
  };

  const inputSt = { width: "100%", boxSizing: "border-box", padding: "12px 14px", background: "#FAFAFA", border: "1px solid #E5E5E5", borderRadius: 8, color: "#1A1A1A", fontSize: 14, outline: "none", fontFamily: "inherit" };
  const labelSt = { fontSize: 12, color: "#666", marginBottom: 4, display: "block" };

  if (loading) return <div style={{ textAlign: "center", padding: 40, color: "#888" }}>読み込み中...</div>;

  return (
    <div>
      <button onClick={onBack} style={{ background: "none", border: "none", color: "#888", fontSize: 14, cursor: "pointer", marginBottom: 16, padding: 0 }}>← 戻る</button>
      <div style={{ fontSize: 18, fontWeight: 600, color: "#1A1A1A", marginBottom: 24 }}>会員情報の変更</div>

      {/* クレジット残高 */}
      {profile?.credits !== null && profile?.credits !== undefined && (
        <div style={{ marginBottom: 24, padding: "16px 20px", background: "linear-gradient(135deg, rgba(131,194,203,0.1), rgba(240,184,62,0.08))", borderRadius: 12, border: "1px solid rgba(131,194,203,0.25)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 12, color: "#888", marginBottom: 2 }}>残り利用回数</div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                <span style={{ fontSize: 28, fontWeight: 700, color: "#0a0a0a" }}>{profile.credits}</span>
                <span style={{ fontSize: 14, color: "#888" }}>回</span>
              </div>
            </div>
            <button onClick={onPurchase} style={{ fontSize: 13, padding: "10px 18px", background: "#0a0a0a", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 600 }}>クレジットを追加</button>
          </div>
        </div>
      )}

      <div style={{ marginBottom: 16 }}>
        <label style={labelSt}>ユーザー名（変更不可）</label>
        <div style={{ ...inputSt, background: "#F0F0F0", color: "#888" }}>{username}</div>
      </div>
      <div style={{ marginBottom: 16 }}>
        <label style={labelSt}>メールアドレス</label>
        <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} style={inputSt} />
      </div>
      <div style={{ marginBottom: 16 }}>
        <label style={labelSt}>生年月日</label>
        <input type="date" value={form.birthday} onChange={e => setForm({ ...form, birthday: e.target.value })} style={inputSt} />
      </div>
      <div style={{ marginBottom: 16 }}>
        <label style={labelSt}>ThreadsアカウントID</label>
        <input type="text" value={form.threadsAccount} onChange={e => setForm({ ...form, threadsAccount: e.target.value })} placeholder="@notti__jp" style={inputSt} />
      </div>

      <div style={{ borderTop: "1px solid #E5E5E5", marginTop: 24, paddingTop: 24, marginBottom: 16 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: "#1A1A1A", marginBottom: 16 }}>変更を保存するには現在のパスワードが必要です</div>
        <div style={{ marginBottom: 16 }}>
          <label style={labelSt}>現在のパスワード（必須）</label>
          <input type="password" value={form.currentPassword} onChange={e => setForm({ ...form, currentPassword: e.target.value })} style={inputSt} />
        </div>
        <div style={{ marginBottom: 16 }}>
          <label style={labelSt}>新しいパスワード（変更する場合のみ）</label>
          <input type="password" value={form.newPassword} onChange={e => setForm({ ...form, newPassword: e.target.value })} placeholder="変更しない場合は空欄" style={inputSt} />
        </div>
      </div>

      {err && <div style={{ marginBottom: 12, padding: 10, background: "rgba(220,53,69,.06)", borderRadius: 8, color: "#DC3545", fontSize: 13 }}>{err}</div>}
      {msg && <div style={{ marginBottom: 12, padding: 10, background: "rgba(37,99,235,.06)", borderRadius: 8, color: "#0a0a0a", fontSize: 13 }}>{msg}</div>}

      <button onClick={handleSave} disabled={saving} style={{ width: "100%", padding: 14, borderRadius: 10, border: "none", cursor: saving ? "wait" : "pointer", background: saving ? "#E5E5E5" : "#0a0a0a", color: "#FFFFFF", fontSize: 15, fontWeight: 600 }}>
        {saving ? "保存中..." : "変更を保存する"}
      </button>

      {/* Threads連携 */}
      <div style={{ borderTop: "1px solid #E5E5E5", marginTop: 32, paddingTop: 24 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: "#1A1A1A", marginBottom: 12 }}>Threads連携（予約投稿用）</div>
        {profile?.threads_user_id ? (
          <div>
            <div style={{ padding: "12px 16px", background: "rgba(131,194,203,0.08)", border: "1px solid rgba(131,194,203,0.2)", borderRadius: 8, marginBottom: 12, fontSize: 13, color: "#0a0a0a" }}>
              ✅ Threadsと連携済み
              {profile.threads_token_expires_at && (
                <span style={{ display: "block", fontSize: 11, color: "#888", marginTop: 4 }}>トークン有効期限：{new Date(profile.threads_token_expires_at).toLocaleDateString("ja-JP")}</span>
              )}
            </div>
            <button onClick={async () => {
              try {
                const res = await fetch("/api/threads/connect", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username }) });
                const data = await res.json(); if (!res.ok) throw new Error(data.error);
                window.location.href = data.url;
              } catch (e) { setErr(e.message); }
            }} style={{ width: "100%", padding: 12, borderRadius: 8, border: "1px solid #E5E5E5", background: "#FFFFFF", color: "#555", fontSize: 13, cursor: "pointer" }}>
              再連携する（トークンを更新）
            </button>
          </div>
        ) : (
          <div>
            <div style={{ fontSize: 12, color: "#888", lineHeight: 1.6, marginBottom: 12 }}>
              予約投稿を使うには、Threadsアカウントとの連携が必要です。連携すると、指定した日時にThreadsへ自動で投稿されます。
            </div>
            <button onClick={async () => {
              try {
                const res = await fetch("/api/threads/connect", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username }) });
                const data = await res.json(); if (!res.ok) throw new Error(data.error);
                window.location.href = data.url;
              } catch (e) { setErr(e.message); }
            }} style={{ width: "100%", padding: 14, borderRadius: 10, border: "none", background: "#0a0a0a", color: "#FFFFFF", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
              Threadsと連携する
            </button>
          </div>
        )}
      </div>

      {/* サブスクリプション管理 */}
      <div style={{ borderTop: "1px solid #E5E5E5", marginTop: 32, paddingTop: 24 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: "#1A1A1A", marginBottom: 16 }}>サブスクリプション</div>
        <button onClick={async () => {
          try {
            const res = await fetch("/api/stripe/portal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username }) });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            window.location.href = data.url;
          } catch (e) { setErr(e.message); }
        }} style={{ width: "100%", padding: 14, borderRadius: 10, border: "1px solid #E5E5E5", background: "#FFFFFF", color: "#0a0a0a", fontSize: 14, fontWeight: 600, cursor: "pointer", marginBottom: 12 }}>
          サブスクリプションを管理する
        </button>
        <div style={{ fontSize: 12, color: "#888", lineHeight: 1.6, marginBottom: 16 }}>
          お支払い方法の変更、請求履歴の確認、プランの解約ができます。
        </div>
        <div style={{ fontSize: 12, color: "#888", lineHeight: 1.6 }}>
          解約をご希望の場合は、上のボタンからお手続きいただくか、<a href="/contact" style={{ color: "#0a0a0a", textDecoration: "underline" }}>お問い合わせフォーム</a>からご連絡ください。運営が代理で解約手続きを行います。
        </div>
      </div>
    </div>
  );
}

// ═══════ 予約投稿カレンダー ═══════
function ScheduledScreen({ posts, onBack, onDelete, onEdit }) {
  const [viewMonth, setViewMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [selectedDate, setSelectedDate] = useState(null);
  const [editingPost, setEditingPost] = useState(null);
  const [editMain, setEditMain] = useState("");
  const [editReply, setEditReply] = useState("");
  const [editReply2, setEditReply2] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editError, setEditError] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  const startEdit = (p) => {
    const jst = new Date(p.scheduled_at);
    setEditingPost(p);
    setEditMain(p.main_post || "");
    setEditReply(p.reply_post || "");
    setEditReply2(p.reply_post2 || "");
    setEditDate(`${jst.getFullYear()}-${String(jst.getMonth() + 1).padStart(2, "0")}-${String(jst.getDate()).padStart(2, "0")}`);
    setEditTime(`${String(jst.getHours()).padStart(2, "0")}:${String(jst.getMinutes()).padStart(2, "0")}`);
    setEditError("");
  };

  const saveEdit = async () => {
    if (!editMain.trim()) { setEditError("投稿文を入力してください"); return; }
    if (!editDate) { setEditError("日付を選択してください"); return; }
    const scheduledAt = new Date(`${editDate}T${editTime}:00+09:00`);
    if (scheduledAt <= new Date()) { setEditError("未来の日時を選択してください"); return; }
    setEditSaving(true); setEditError("");
    try {
      await onEdit(editingPost.id, editMain.trim(), editReply.trim(), scheduledAt.toISOString(), editReply2.trim());
      setEditingPost(null);
    } catch (e) { setEditError(e.message); } finally { setEditSaving(false); }
  };

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const postsByDate = {};
  posts.forEach(p => {
    const d = new Date(p.scheduled_at);
    const jst = new Date(d.getTime());
    const key = `${jst.getFullYear()}-${String(jst.getMonth() + 1).padStart(2, "0")}-${String(jst.getDate()).padStart(2, "0")}`;
    if (!postsByDate[key]) postsByDate[key] = [];
    postsByDate[key].push({ ...p, jstDate: jst });
  });

  const days = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let d = 1; d <= daysInMonth; d++) days.push(d);

  const prevMonth = () => setViewMonth(new Date(year, month - 1, 1));
  const nextMonth = () => setViewMonth(new Date(year, month + 1, 1));

  const getDateKey = (d) => `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const selectedPosts = selectedDate ? (postsByDate[selectedDate] || []) : [];

  const statusColor = (s) => s === "posted" ? "#83c2cb" : s === "failed" ? "#DC3545" : s === "processing" ? "#f07852" : "#f0b83e";
  const statusLabel = (s) => s === "posted" ? "投稿済み" : s === "failed" ? "失敗" : s === "processing" ? "処理中" : "予約中";
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];

  return (
    <div>
      <button onClick={onBack} style={{ background: "none", border: "none", color: "#666", fontSize: 14, cursor: "pointer", marginBottom: 16, padding: 0 }}>← 戻る</button>
      <div style={{ fontSize: 18, fontWeight: 600, color: "#1A1A1A", marginBottom: 20 }}>予約投稿</div>

      {/* カレンダーヘッダー */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <button onClick={prevMonth} style={{ background: "none", border: "none", fontSize: 18, cursor: "pointer", color: "#555", padding: "4px 8px" }}>‹</button>
        <div style={{ fontSize: 16, fontWeight: 600, color: "#0a0a0a" }}>{year}年{month + 1}月</div>
        <button onClick={nextMonth} style={{ background: "none", border: "none", fontSize: 18, cursor: "pointer", color: "#555", padding: "4px 8px" }}>›</button>
      </div>

      {/* 曜日 */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", marginBottom: 4 }}>
        {weekdays.map((w, i) => (
          <div key={i} style={{ textAlign: "center", fontSize: 11, color: i === 0 ? "#DC3545" : i === 6 ? "#83c2cb" : "#888", fontWeight: 600, padding: "4px 0" }}>{w}</div>
        ))}
      </div>

      {/* 日付グリッド */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, marginBottom: 20 }}>
        {days.map((d, i) => {
          if (d === null) return <div key={i} />;
          const key = getDateKey(d);
          const hasPosts = postsByDate[key];
          const isToday = key === todayStr;
          const isSelected = key === selectedDate;
          const hasPending = hasPosts?.some(p => p.status === "pending");
          const hasPosted = hasPosts?.some(p => p.status === "posted");
          const hasFailed = hasPosts?.some(p => p.status === "failed");
          return (
            <div key={i} onClick={() => setSelectedDate(isSelected ? null : key)} style={{
              textAlign: "center", padding: "8px 0", borderRadius: 8, cursor: hasPosts ? "pointer" : "default",
              background: isSelected ? "#0a0a0a" : isToday ? "rgba(240,184,62,0.1)" : "transparent",
              border: isToday && !isSelected ? "1px solid #f0b83e" : "1px solid transparent",
              position: "relative"
            }}>
              <div style={{ fontSize: 13, fontWeight: isToday ? 700 : 400, color: isSelected ? "#fff" : i % 7 === 0 ? "#DC3545" : i % 7 === 6 ? "#83c2cb" : "#333" }}>{d}</div>
              {hasPosts && (
                <div style={{ display: "flex", justifyContent: "center", gap: 2, marginTop: 2 }}>
                  {hasPending && <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#f0b83e" }} />}
                  {hasPosted && <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#83c2cb" }} />}
                  {hasFailed && <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#DC3545" }} />}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ドットの凡例 */}
      <div style={{ display: "flex", justifyContent: "center", gap: 16, marginBottom: 20, fontSize: 11, color: "#888" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}><div style={{ width: 6, height: 6, borderRadius: "50%", background: "#f0b83e" }} />予約中</div>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}><div style={{ width: 6, height: 6, borderRadius: "50%", background: "#83c2cb" }} />投稿済み</div>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}><div style={{ width: 6, height: 6, borderRadius: "50%", background: "#DC3545" }} />失敗</div>
      </div>

      {/* 選択日の投稿一覧 */}
      {selectedDate && (
        <div>
          <div style={{ fontSize: 14, fontWeight: 600, color: "#0a0a0a", marginBottom: 12 }}>
            {selectedDate.replace(/-/g, "/")}の投稿
          </div>
          {selectedPosts.length === 0 && <div style={{ textAlign: "center", color: "#888", fontSize: 13, padding: 20 }}>この日の予約はありません</div>}
          {selectedPosts.sort((a, b) => a.jstDate - b.jstDate).map(p => (
            <div key={p.id} style={{ marginBottom: 12, padding: 14, background: "#FAFAFA", border: `1px solid ${statusColor(p.status)}22`, borderRadius: 10, borderLeft: `3px solid ${statusColor(p.status)}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#0a0a0a" }}>
                    {p.jstDate.getHours().toString().padStart(2, "0")}:{p.jstDate.getMinutes().toString().padStart(2, "0")}
                  </div>
                  <div style={{ fontSize: 11, padding: "2px 8px", borderRadius: 4, background: `${statusColor(p.status)}22`, color: statusColor(p.status), fontWeight: 600 }}>
                    {statusLabel(p.status)}
                  </div>
                  <div style={{ fontSize: 11, color: "#888" }}>
                    {p.reply_post2?.trim() ? "本投稿＋リプ×2" : p.reply_post?.trim() ? "本投稿＋リプ" : "本投稿のみ"}
                  </div>
                </div>
              </div>
              <div style={{ fontSize: 13, color: "#333", lineHeight: 1.7, whiteSpace: "pre-wrap", marginBottom: 6 }}>{cleanText(p.main_post?.slice(0, 80))}{p.main_post?.length > 80 ? "…" : ""}</div>
              {p.reply_post?.trim() && <div style={{ fontSize: 12, color: "#888", marginBottom: 6 }}>└ リプ：{p.reply_post.slice(0, 40)}…</div>}
              {p.error_message && <div style={{ fontSize: 12, color: "#DC3545", marginBottom: 6 }}>{p.error_message}</div>}
              {p.status === "pending" && <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => startEdit(p)} style={{ fontSize: 12, padding: "5px 12px", background: "#fff", border: "1px solid #0a0a0a", borderRadius: 6, color: "#0a0a0a", cursor: "pointer" }}>編集</button>
                <button onClick={() => onDelete(p.id)} style={{ fontSize: 12, padding: "5px 12px", background: "#fff", border: "1px solid #DC3545", borderRadius: 6, color: "#DC3545", cursor: "pointer" }}>取り消す</button>
              </div>}
            </div>
          ))}
        </div>
      )}

      {/* 全予約リスト（予約中のみ） */}
      {!selectedDate && posts.filter(p => p.status === "pending").length > 0 && (
        <div>
          <div style={{ fontSize: 14, fontWeight: 600, color: "#0a0a0a", marginBottom: 12 }}>予約中の投稿</div>
          {posts.filter(p => p.status === "pending").sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at)).map(p => {
            const jst = new Date(p.scheduled_at);
            return (
              <div key={p.id} style={{ marginBottom: 12, padding: 14, background: "#FAFAFA", border: "1px solid rgba(240,184,62,0.2)", borderRadius: 10, borderLeft: "3px solid #f0b83e" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#0a0a0a" }}>
                    {jst.getMonth() + 1}/{jst.getDate()} {jst.getHours().toString().padStart(2, "0")}:{jst.getMinutes().toString().padStart(2, "0")}
                  </div>
                  <div style={{ fontSize: 11, color: "#888" }}>{p.reply_post2?.trim() ? "本投稿＋リプ×2" : p.reply_post?.trim() ? "本投稿＋リプ" : "本投稿のみ"}</div>
                </div>
                <div style={{ fontSize: 13, color: "#333", lineHeight: 1.7, whiteSpace: "pre-wrap", marginBottom: 6 }}>{cleanText(p.main_post?.slice(0, 80))}{p.main_post?.length > 80 ? "…" : ""}</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => startEdit(p)} style={{ fontSize: 12, padding: "5px 12px", background: "#fff", border: "1px solid #0a0a0a", borderRadius: 6, color: "#0a0a0a", cursor: "pointer" }}>編集</button>
                  <button onClick={() => onDelete(p.id)} style={{ fontSize: 12, padding: "5px 12px", background: "#fff", border: "1px solid #DC3545", borderRadius: 6, color: "#DC3545", cursor: "pointer" }}>取り消す</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 編集ダイアログ */}
      {editingPost && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9998, padding: 16 }}>
          <div style={{ background: "#FAFAFA", borderRadius: 14, padding: 24, width: "100%", maxWidth: 400, maxHeight: "90vh", overflowY: "auto" }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: "#1A1A1A", marginBottom: 16 }}>予約投稿を編集</div>

            <div style={{ fontSize: 12, color: "#555", marginBottom: 4 }}>本投稿</div>
            <textarea value={editMain} onChange={e => setEditMain(e.target.value)} style={{ width: "100%", boxSizing: "border-box", padding: 12, background: "#fff", border: "1px solid #E5E5E5", borderRadius: 8, fontSize: 14, color: "#1A1A1A", lineHeight: 1.8, resize: "vertical", minHeight: 120, fontFamily: "inherit", outline: "none", marginBottom: 12 }} />

            <div style={{ fontSize: 12, color: "#555", marginBottom: 4 }}>リプ投稿（任意）</div>
            <textarea value={editReply} onChange={e => setEditReply(e.target.value)} placeholder="リプがない場合は空欄のまま" style={{ width: "100%", boxSizing: "border-box", padding: 12, background: "#fff", border: "1px solid #E5E5E5", borderRadius: 8, fontSize: 14, color: "#1A1A1A", lineHeight: 1.8, resize: "vertical", minHeight: 80, fontFamily: "inherit", outline: "none", marginBottom: 12 }} />

            <div style={{ fontSize: 12, color: "#555", marginBottom: 4 }}>リプ投稿②（任意）</div>
            <textarea value={editReply2} onChange={e => setEditReply2(e.target.value)} placeholder="2つ目のリプがない場合は空欄のまま" style={{ width: "100%", boxSizing: "border-box", padding: 12, background: "#fff", border: "1px solid #E5E5E5", borderRadius: 8, fontSize: 14, color: "#1A1A1A", lineHeight: 1.8, resize: "vertical", minHeight: 80, fontFamily: "inherit", outline: "none", marginBottom: 12 }} />

            <div style={{ fontSize: 12, color: "#555", marginBottom: 4 }}>日付</div>
            <input type="date" value={editDate} onChange={e => { setEditDate(e.target.value); setEditError(""); }} style={{ width: "100%", boxSizing: "border-box", padding: 12, background: "#fff", border: "1px solid #E5E5E5", borderRadius: 8, fontSize: 14, color: "#1A1A1A", outline: "none", marginBottom: 12, fontFamily: "inherit" }} />

            <div style={{ fontSize: 12, color: "#555", marginBottom: 4 }}>時刻</div>
            <input type="time" value={editTime} onChange={e => { setEditTime(e.target.value); setEditError(""); }} style={{ width: "100%", boxSizing: "border-box", padding: 12, background: "#fff", border: "1px solid #E5E5E5", borderRadius: 8, fontSize: 14, color: "#1A1A1A", outline: "none", marginBottom: 16, fontFamily: "inherit" }} />

            {editError && <div style={{ marginBottom: 12, fontSize: 13, color: "#DC3545" }}>{editError}</div>}

            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setEditingPost(null)} style={{ flex: 1, padding: 12, borderRadius: 8, border: "1px solid #E5E5E5", background: "transparent", color: "#555", fontSize: 14, cursor: "pointer" }}>キャンセル</button>
              <button onClick={saveEdit} disabled={editSaving} style={{ flex: 1, padding: 12, borderRadius: 8, border: "none", background: "#0a0a0a", color: "#fff", fontSize: 14, fontWeight: 600, cursor: editSaving ? "wait" : "pointer" }}>{editSaving ? "保存中..." : "保存する"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════ 一度だけ出すお知らせ ═══════
// ログインしたユーザーに1人1回だけ出す。見たかどうかは users.seen_notice に記録する（端末が変わっても二度出ない）。
// 新しく登録した人には出さない（登録時に、見た扱いの値が入る。sql/20261220_feedback_toggle.sql の DEFAULT）。
// ★次のお知らせを出すときは、id と本文を変え、SQLの DEFAULT も新しい id に変えること
const NOTICE = {
  id: "20261220-feedback-toggle",
  title: "過去の投稿を参考にするか、選べるようになりました",
  body: "「バズスコア採点」で、フィードバックに記録した投稿を参考にするかどうかを切り替えられます。\n\n似た投稿が続くときは、「過去の投稿を参考にする」のスイッチを切ってお試しください。記録したデータは消えません。\n\n参考にするときも、手本にする投稿が毎回入れ替わるようになりました。",
};
const noticeSeenKey = (u) => `kn_notice_seen:${u}`;
const useFeedbackKey = (u) => `kn_use_feedback:${u}`;

// ═══════ メイン ═══════
const TABS = [{ id: "A", label: "バズスコア採点" }, { id: "B1", label: "note魅力抽出" }, { id: "B2", label: "ゴースト投稿" }, { id: "D", label: "フィードバック" }];

export default function Home() {
  const [authed, setAuthed] = useState(false);
  const [announcement, setAnnouncement] = useState(null);
  const [announcementType, setAnnouncementType] = useState(null);
  useEffect(() => { fetch(`/api/announcements?t=${Date.now()}`, { cache: "no-store" }).then(r => r.json()).then(d => { setAnnouncement(d.message); setAnnouncementType(d.type); }).catch(() => {}); }, []);
  const [pw, setPw] = useState("");
  const [username, setUsername] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [tab, setTab] = useState("A");
  const [screen, setScreen] = useState("main");
  const [drafts, setDrafts] = useState([]);
  const [saveDialog, setSaveDialog] = useState(null);
  const [scheduleDialog, setScheduleDialog] = useState(null);
  const [scheduledPosts, setScheduledPosts] = useState([]);
  const [threadsConnected, setThreadsConnected] = useState(false);
  const [draftEdit, setDraftEdit] = useState(null);
  const [draftsFilter, setDraftsFilter] = useState("draft");
  const [styleProfile, setStyleProfile] = useState(null);
  const [showStyleDialog, setShowStyleDialog] = useState(false);
  // 売りたいnote（タブA専用）。ログイン時にDBから読み、登録・削除で更新する
  const [noteProfile, setNoteProfile] = useState(null);
  const [showNoteDialog, setShowNoteDialog] = useState(false);
  // タブAの改善版 → タブDのフォームへ渡す下準備データ（本文・構成・1行目）
  const [feedbackPrefill, setFeedbackPrefill] = useState(null);
  const loadNoteFromDB = async (uname) => {
    try {
      const res = await fetch(`/api/note?username=${encodeURIComponent(uname)}`);
      const data = await res.json();
      setNoteProfile(data.note || null);
    } catch {}
  };
  const handleNoteDelete = async () => {
    if (!username) return;
    if (!window.confirm("登録済みのnoteを削除しますか？（投稿生成で参照されなくなります）")) return;
    try {
      await fetch(`/api/note?username=${encodeURIComponent(username)}`, { method: "DELETE" });
      setNoteProfile(null);
    } catch {}
  };
  const [knowledgePriority, setKnowledgePriority] = useState(() => {
    if (typeof window !== "undefined") {
      try { const saved = localStorage.getItem("threads-nozzle"); if (saved) return JSON.parse(saved); } catch {}
    }
    return KN_DEFAULT;
  });

  // ノズル設定が変わったら即保存（localStorage + DB）
  const handleNozzleChange = (newValues) => {
    setKnowledgePriority(newValues);
    try { localStorage.setItem("threads-nozzle", JSON.stringify(newValues)); } catch {}
    // バックグラウンドでDBにも保存
    if (username) {
      fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "saveNozzle", username, nozzleSettings: JSON.stringify(newValues) })
      }).catch(() => {});
    }
  };

  // ログイン時にDBからノズル設定＋Threads連携状態を復元
  const loadNozzleFromDB = async (uname) => {
    try {
      const res = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "getProfile", username: uname }) });
      const data = await res.json();
      if (data.profile?.nozzle_settings) {
        const settings = JSON.parse(data.profile.nozzle_settings);
        setKnowledgePriority(settings);
        try { localStorage.setItem("threads-nozzle", JSON.stringify(settings)); } catch {}
      }
      if (data.profile?.threads_user_id) setThreadsConnected(true);
    } catch {}
  };

  // 過去の投稿を参考にするか（タブA）。ユーザーごとにDBへ保存し、最初は「する」
  const [useFeedback, setUseFeedback] = useState(true);
  const [showNotice, setShowNotice] = useState(false);
  const prefsTouched = useRef(false); // 読み込みが終わる前に切り替えられたら、その操作を優先する
  const postAuth = (payload) => fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  const loadPrefsFromDB = async (uname) => {
    prefsTouched.current = false;
    setShowNotice(false);
    setUseFeedback(lsGet(useFeedbackKey(uname)) !== false);
    try {
      const data = await (await postAuth({ action: "getPrefs", username: uname })).json();
      if (!data.available) return;
      if (!prefsTouched.current) { setUseFeedback(data.useFeedback); lsSet(useFeedbackKey(uname), data.useFeedback); }
      if (data.seenNotice !== NOTICE.id && lsGet(noticeSeenKey(uname)) !== NOTICE.id) setShowNotice(true);
    } catch {}
  };
  const handleUseFeedbackChange = (v) => {
    prefsTouched.current = true;
    setUseFeedback(v);
    if (!username) return;
    lsSet(useFeedbackKey(username), v);
    postAuth({ action: "saveUseFeedback", username, useFeedback: v }).catch(() => {});
  };
  const closeNotice = () => {
    setShowNotice(false);
    if (!username) return;
    lsSet(noticeSeenKey(username), NOTICE.id);
    postAuth({ action: "markNoticeSeen", username, noticeId: NOTICE.id }).catch(() => {});
  };
  const [appealText, setAppealText] = useState("");
  const [credits, setCredits] = useState(null);
  const [showPurchase, setShowPurchase] = useState(false);
  const [purchaseLoading, setPurchaseLoading] = useState(null);

  // はじめてガイド（チュートリアル）の初回案内
  // "ask" = 見るか確認中 / "no" = 「いいえ」を押したあとの案内 / null = 非表示
  const [tutorialPrompt, setTutorialPrompt] = useState(null);
  const tutorialSeenKey = (u) => `kn_tutorial_prompt_seen:${u}`;
  // ログインしたユーザーが、まだ一度も案内を見ていなければ確認画面を出す
  useEffect(() => {
    if (authed && username && !lsGet(tutorialSeenKey(username))) {
      setTutorialPrompt("ask");
    }
  }, [authed, username]);
  const dismissTutorialPrompt = () => { if (username) lsSet(tutorialSeenKey(username), true); setTutorialPrompt(null); };
  const openTutorial = () => {
    if (username) lsSet(tutorialSeenKey(username), true);
    // 別タブで開く（このタブのログイン状態を保ったままにするため）
    window.open("/tutorial", "_blank", "noopener");
    setTutorialPrompt(null);
  };

  // クレジット残高を取得
  const loadCredits = async () => {
    if (!username) return;
    try {
      const res = await fetch(`/api/credits?username=${encodeURIComponent(username)}`);
      const data = await res.json();
      if (res.ok) setCredits(data.credits);
    } catch {}
  };
  useEffect(() => { if (authed && username) loadCredits(); }, [authed, username]);

  // クレジットを消費（API呼び出し前に呼ぶ）
  const useCredit = async (action) => {
    try {
      const res = await fetch("/api/credits", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, action }) });
      const data = await res.json();
      if (!res.ok) {
        if (data.needPurchase) setShowPurchase(true);
        throw new Error(data.error);
      }
      setCredits(data.credits);
      // 引いた印。生成がエラーで終わったとき、サーバーがこの印で1回分を戻す
      return { chargeId: data.chargeId || null };
    } catch (e) { throw e; }
  };

  // Stripe決済
  const handlePurchase = async (planId) => {
    setPurchaseLoading(planId);
    try {
      const res = await fetch("/api/stripe/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "credits", planId, username }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      window.location.href = data.url;
    } catch (e) { toast.show("決済の開始に失敗しました"); } finally { setPurchaseLoading(null); }
  };

  // 購入成功/キャンセルのURL検出
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("purchase") === "success") { toast.show("クレジットを追加しました！"); loadCredits(); window.history.replaceState({}, "", window.location.pathname); }
    if (params.get("purchase") === "cancel") { toast.show("購入がキャンセルされました"); window.history.replaceState({}, "", window.location.pathname); }
  }, []);
  const toast = useToast();

  useEffect(() => { setStyleProfile(lsGet(STYLE_KEY)); }, []);
  // 下書きをDBから読み込み（ログイン後）
  const loadDrafts = async () => {
    if (!username) return;
    try {
      const res = await fetch(`/api/drafts?username=${encodeURIComponent(username)}`);
      const data = await res.json();
      if (data.data) setDrafts(data.data.map(d => ({ id: d.id, title: d.title, mainPost: d.main_post, reply: d.reply || "", status: d.status, createdAt: d.created_at, updatedAt: d.updated_at })));
    } catch {}
  };
  useEffect(() => { if (authed && username) loadDrafts(); }, [authed, username]);

  const handleSaveDraft = (mainPost, reply) => { if (!mainPost?.trim()) return; setSaveDialog({ mainPost, reply: reply || "", defaultTitle: mainPost.slice(0, 20) }); };
  const handleScheduleRequest = (mainPost, reply, reply2) => {
    if (!mainPost?.trim()) return;
    if (!threadsConnected) { toast.show("予約投稿を使うには、会員情報からThreadsと連携してください"); return; }
    setScheduleDialog({ mainPost, reply: reply || "", reply2: reply2 || "" });
  };
  const fetchScheduledPosts = async () => {
    if (!username) return;
    try { const res = await fetch(`/api/scheduled?username=${username}`); const data = await res.json(); if (data.posts) setScheduledPosts(data.posts); } catch {}
  };
  const handleScheduleConfirm = async (scheduledAt) => {
    if (!scheduleDialog) return;
    const res = await fetch("/api/scheduled", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, mainPost: scheduleDialog.mainPost, replyPost: scheduleDialog.reply, replyPost2: scheduleDialog.reply2, scheduledAt }) });
    const data = await res.json(); if (!res.ok) throw new Error(data.error);
    toast.show("予約投稿を登録しました"); setScheduleDialog(null); fetchScheduledPosts();
  };
  const handleDeleteScheduled = async (id) => {
    try { await fetch("/api/scheduled", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, username }) }); fetchScheduledPosts(); toast.show("予約を取り消しました"); } catch {}
  };
  const handleEditScheduled = async (id, mainPost, replyPost, scheduledAt, replyPost2) => {
    const res = await fetch("/api/scheduled", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, username, mainPost, replyPost, replyPost2, scheduledAt }) });
    const data = await res.json(); if (!res.ok) throw new Error(data.error);
    fetchScheduledPosts(); toast.show("予約を更新しました");
  };
  useEffect(() => { if (username && authed) fetchScheduledPosts(); }, [username, authed]);
  const confirmSave = async (title) => {
    if (!saveDialog) return;
    const id = draftEdit ? draftEdit.id : undefined;
    try {
      await fetch("/api/drafts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, id, title: title || saveDialog.defaultTitle, mainPost: saveDialog.mainPost, reply: saveDialog.reply, status: "draft" }) });
      loadDrafts();
    } catch {}
    setSaveDialog(null); setDraftEdit(null); toast.show("下書きを保存しました");
  };
  const handleDelete = async (id) => {
    try { await fetch(`/api/drafts?id=${id}&username=${encodeURIComponent(username)}`, { method: "DELETE" }); loadDrafts(); } catch {}
    toast.show("削除しました");
  };
  const handleMarkPosted = async (id) => {
    const draft = drafts.find(d => d.id === id);
    if (!draft) return;
    try { await fetch("/api/drafts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, id, title: draft.title, mainPost: draft.mainPost, reply: draft.reply, status: "posted" }) }); loadDrafts(); } catch {}
    toast.show("投稿済みにしました");
  };
  const handleEdit = (draft) => { setDraftEdit(draft); setTab("A"); setScreen("main"); };
  const handleStyleComplete = (s) => { setStyleProfile(s); setShowStyleDialog(false); toast.show("文体を学習しました"); };
  const handleSelectAppeal = (content) => { setAppealText(content); setTab("A"); setScreen("main"); toast.show("素案をタブAに送りました"); };
  const draftCount = drafts.filter(d => d.status === "draft").length;

  const [authMode, setAuthMode] = useState("login"); // "login", "register1", "register2", "resetRequest", "resetDone", "resetExecute"
  const [authLoading, setAuthLoading] = useState(false);
  const [regEmail, setRegEmail] = useState("");
  const [regBirthday, setRegBirthday] = useState("");
  const [regThreads, setRegThreads] = useState("");
  const [regCoupon, setRegCoupon] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [resetMaskedEmail, setResetMaskedEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPw, setNewPw] = useState("");

  // URLパラメータからリセットトークン / サブスク結果を検出
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("reset");
    if (t) { setResetToken(t); setAuthMode("resetExecute"); }
    if (params.get("subscription") === "success") { toast.show("サブスクリプション登録が完了しました！ログインしてください。"); window.history.replaceState({}, "", window.location.pathname); }
    if (params.get("subscription") === "cancel") { toast.show("サブスクリプション登録がキャンセルされました。ログイン後に再度お手続きいただけます。"); window.history.replaceState({}, "", window.location.pathname); }
    if (params.get("threads_connect") === "success") { toast.show("Threadsとの連携が完了しました！"); setThreadsConnected(true); window.history.replaceState({}, "", window.location.pathname); }
    if (params.get("threads_connect") === "error") { toast.show("Threadsとの連携に失敗しました。もう一度お試しください。"); window.history.replaceState({}, "", window.location.pathname); }
  }, []);

  const inputSt = { width: "100%", boxSizing: "border-box", padding: "14px 16px", background: "#FAFAFA", border: "1px solid #E5E5E5", borderRadius: 10, color: "#1A1A1A", fontSize: 15, outline: "none", fontFamily: "inherit", marginBottom: 12 };
  const btnSt = (loading) => ({ width: "100%", padding: 14, borderRadius: 10, border: "none", cursor: loading ? "wait" : "pointer", background: loading ? "#E5E5E5" : "#0a0a0a", color: "#FFFFFF", fontSize: 15, fontWeight: 600 });
  const authApi = async (body) => {
    const res = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  };

  // STEP1: ユーザー名＋メール → STEP2へ
  const doStep1 = async () => {
    if (!username.trim()) { setPwErr("ユーザー名を入力してください"); return; }
    if (!regEmail.trim()) { setPwErr("メールアドレスを入力してください"); return; }
    setAuthLoading(true); setPwErr("");
    try {
      await authApi({ action: "checkUsername", username: username.trim() });
      setAuthMode("register2");
    } catch (e) { setPwErr(e.message); } finally { setAuthLoading(false); }
  };

  // STEP2: パスワード＋生年月日＋ThreadsID → DB登録 → Stripe決済へ
  const doStep2 = async () => {
    if (!pw.trim()) { setPwErr("パスワードを入力してください"); return; }
    if (pw.trim().length < 4) { setPwErr("パスワードは4文字以上にしてください"); return; }
    if (!regBirthday) { setPwErr("生年月日を入力してください"); return; }
    if (!agreeTerms) { setPwErr("利用規約への同意が必要です"); return; }
    setAuthLoading(true); setPwErr("");
    try {
      // まずアカウントをDBに作成
      const data = await authApi({ action: "register", username: username.trim(), email: regEmail.trim(), password: pw.trim(), birthday: regBirthday, threadsAccount: regThreads.trim() });
      // Stripe Checkout（サブスクリプション）へリダイレクト
      const stripeRes = await fetch("/api/stripe/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "subscription", username: data.username, couponCode: regCoupon.trim() || null }),
      });
      const stripeData = await stripeRes.json();
      if (!stripeRes.ok) throw new Error(stripeData.error);
      window.location.href = stripeData.url;
    } catch (e) { setPwErr(e.message); } finally { setAuthLoading(false); }
  };

  // ログイン
  const doLogin = async () => {
    if (!username.trim() || !pw.trim()) { setPwErr("ユーザー名とパスワードを入力してください"); return; }
    setAuthLoading(true); setPwErr("");
    try {
      const data = await authApi({ action: "login", username: username.trim(), password: pw.trim() });
      setUsername(data.username);
      loadNozzleFromDB(data.username);
      loadNoteFromDB(data.username);
      loadPrefsFromDB(data.username);
      setAuthed(true);
    } catch (e) { setPwErr(e.message); } finally { setAuthLoading(false); }
  };

  // パスワードリセット申請
  const doResetRequest = async () => {
    if (!username.trim() || !regEmail.trim() || !regBirthday) { setPwErr("すべての項目を入力してください"); return; }
    setAuthLoading(true); setPwErr("");
    try {
      const data = await authApi({ action: "requestReset", username: username.trim(), email: regEmail.trim(), birthday: regBirthday });
      setResetMaskedEmail(data.maskedEmail);
      setAuthMode("resetDone");
    } catch (e) { setPwErr(e.message); } finally { setAuthLoading(false); }
  };

  // パスワードリセット実行
  const doResetExecute = async () => {
    if (!newPw.trim()) { setPwErr("新しいパスワードを入力してください"); return; }
    if (newPw.trim().length < 4) { setPwErr("パスワードは4文字以上にしてください"); return; }
    setAuthLoading(true); setPwErr("");
    try {
      await authApi({ action: "executeReset", token: resetToken, newPassword: newPw.trim() });
      setAuthMode("login");
      setPwErr(""); setNewPw(""); setResetToken("");
      window.history.replaceState({}, "", window.location.pathname);
      toast.show("パスワードを再設定しました。新しいパスワードでログインしてください。");
    } catch (e) { setPwErr(e.message); } finally { setAuthLoading(false); }
  };


  if (!authed) {
    return (
      <div style={{ minHeight: "100vh", background: "#FFFFFF", color: "#1A1A1A", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Hiragino Sans', sans-serif", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, overflowX: "hidden", width: "100%", maxWidth: "100vw" }}>
        <div style={{ width: "100%", maxWidth: 380, textAlign: "center" }}>
          <img src="/logo.png" alt="キニナルメーカー" style={{ maxWidth: 240, width: "100%", height: "auto", marginBottom: 24 }} />
          {announcement && announcementType === "alert" && <div style={{ marginBottom: 16, padding: "12px 16px", background: "#FFF3CD", border: "1px solid #FFEEBA", borderRadius: 10, fontSize: 13, color: "#856404", lineHeight: 1.6, textAlign: "left" }}>⚠ {announcement}</div>}

          {/* ═══ ログイン画面 ═══ */}
          {authMode === "login" && (<>
            <input type="text" value={username} onChange={e => { setUsername(e.target.value); setPwErr(""); }} placeholder="ユーザー名" style={inputSt} />
            <input type="password" value={pw} onChange={e => { setPw(e.target.value); setPwErr(""); }} onKeyDown={e => { if (e.key === "Enter") doLogin(); }} placeholder="パスワード" style={inputSt} />
            <button onClick={doLogin} disabled={authLoading} style={btnSt(authLoading)}>{authLoading ? "処理中..." : "ログイン"}</button>
            <div style={{ textAlign: "right", marginTop: 8, marginBottom: 12 }}>
              <button onClick={() => { setAuthMode("resetRequest"); setPwErr(""); }} style={{ background: "none", border: "none", color: "#888", cursor: "pointer", fontSize: 12 }}>パスワードを忘れた</button>
            </div>
            <button onClick={() => { setAuthMode("register1"); setPwErr(""); setPw(""); }} style={{ width: "100%", padding: 13, borderRadius: 10, border: "2px solid #0a0a0a", background: "#FFFFFF", color: "#0a0a0a", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>はじめての方はこちら（新規登録）</button>
          </>)}

          {/* ═══ 新規登録 STEP1 ═══ */}
          {authMode === "register1" && (<>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#0a0a0a", marginBottom: 4 }}>STEP 1 / 2</div>
            <div style={{ fontSize: 12, color: "#888", marginBottom: 20 }}>アカウント情報を入力してください</div>
            <input type="text" value={username} onChange={e => { setUsername(e.target.value); setPwErr(""); }} placeholder="ユーザー名（英数字、2〜20文字）" style={inputSt} />
            <input type="email" value={regEmail} onChange={e => { setRegEmail(e.target.value); setPwErr(""); }} placeholder="メールアドレス" style={inputSt} />
            <button onClick={doStep1} disabled={authLoading} style={btnSt(authLoading)}>{authLoading ? "確認中..." : "次へ"}</button>
            <button onClick={() => { setAuthMode("login"); setPwErr(""); }} style={{ marginTop: 12, background: "none", border: "none", color: "#888", cursor: "pointer", fontSize: 13 }}>← ログインに戻る</button>
          </>)}

          {/* ═══ 新規登録 STEP2 ═══ */}
          {authMode === "register2" && (<>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#0a0a0a", marginBottom: 4 }}>STEP 2 / 2</div>
            <div style={{ fontSize: 12, color: "#888", marginBottom: 20 }}>{username} さんの登録を完了します</div>
            <input type="password" value={pw} onChange={e => { setPw(e.target.value); setPwErr(""); }} placeholder="パスワード（4文字以上）" style={inputSt} />
            <div style={{ fontSize: 12, color: "#888", marginBottom: 4, textAlign: "left" }}>生年月日</div>
            <input type="date" value={regBirthday} onChange={e => { setRegBirthday(e.target.value); setPwErr(""); }} style={{ ...inputSt, color: regBirthday ? "#1A1A1A" : "#BBB" }} />
            <input type="text" value={regThreads} onChange={e => setRegThreads(e.target.value)} placeholder="ThreadsアカウントID（例：@notti__jp）" style={inputSt} />
            <input type="text" value={regCoupon} onChange={e => setRegCoupon(e.target.value)} placeholder="割引コード（お持ちの方のみ）" style={{ ...inputSt, textAlign: "center", letterSpacing: 1 }} />
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "flex", alignItems: "flex-start", gap: 8, cursor: "pointer", fontSize: 13, color: "#444", lineHeight: 1.6, textAlign: "left" }}>
                <input type="checkbox" checked={agreeTerms} onChange={e => { setAgreeTerms(e.target.checked); setPwErr(""); }} style={{ marginTop: 3, accentColor: "#0a0a0a" }} />
                <span><a href="/terms" target="_blank" style={{ color: "#0a0a0a", textDecoration: "underline" }}>利用規約</a>および<a href="/privacy" target="_blank" style={{ color: "#0a0a0a", textDecoration: "underline" }}>プライバシーポリシー</a>に同意します</span>
              </label>
            </div>
            <div style={{ fontSize: 12, color: "#888", marginBottom: 16, textAlign: "left", lineHeight: 1.6 }}>
              月額¥1,980（税込）のサブスクリプションに登録されます。{regCoupon.trim() ? "割引コードが適用されます。" : ""}次の画面でクレジットカード情報を入力してください。
            </div>
            <button onClick={doStep2} disabled={authLoading || !agreeTerms} style={{ ...btnSt(authLoading), opacity: !agreeTerms ? 0.4 : 1 }}>{authLoading ? "処理中..." : "登録してお支払いへ進む"}</button>
            <button onClick={() => { setAuthMode("register1"); setPwErr(""); }} style={{ marginTop: 12, background: "none", border: "none", color: "#888", cursor: "pointer", fontSize: 13 }}>← 戻る</button>
          </>)}

          {/* ═══ パスワードリセット申請 ═══ */}
          {authMode === "resetRequest" && (<>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#0a0a0a", marginBottom: 4 }}>パスワードの再設定</div>
            <div style={{ fontSize: 12, color: "#888", marginBottom: 20 }}>登録情報を入力してください</div>
            <input type="text" value={username} onChange={e => { setUsername(e.target.value); setPwErr(""); }} placeholder="ユーザー名" style={inputSt} />
            <input type="email" value={regEmail} onChange={e => { setRegEmail(e.target.value); setPwErr(""); }} placeholder="登録メールアドレス" style={inputSt} />
            <div style={{ fontSize: 12, color: "#888", marginBottom: 4, textAlign: "left" }}>生年月日</div>
            <input type="date" value={regBirthday} onChange={e => { setRegBirthday(e.target.value); setPwErr(""); }} style={{ ...inputSt, color: regBirthday ? "#1A1A1A" : "#BBB" }} />
            <button onClick={doResetRequest} disabled={authLoading} style={{ ...btnSt(authLoading), marginTop: 8 }}>{authLoading ? "送信中..." : "リセットメールを送信"}</button>
            <button onClick={() => { setAuthMode("login"); setPwErr(""); }} style={{ marginTop: 12, background: "none", border: "none", color: "#888", cursor: "pointer", fontSize: 13 }}>← ログインに戻る</button>
          </>)}

          {/* ═══ パスワードリセットメール送信完了 ═══ */}
          {authMode === "resetDone" && (<>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#0a0a0a", marginBottom: 16 }}>メールを送信しました</div>
            <div style={{ fontSize: 14, color: "#444", lineHeight: 1.8, marginBottom: 20, textAlign: "left" }}>
              ご登録済みの<br/>
              <span style={{ fontWeight: 600, color: "#0a0a0a" }}>{resetMaskedEmail}</span><br/>
              にパスワード再設定用のURLを発行しました。<br/><br/>
              10分以内にメール内のリンクからパスワードを再設定してください。
            </div>
            <button onClick={() => { setAuthMode("login"); setPwErr(""); }} style={btnSt(false)}>ログイン画面に戻る</button>
          </>)}

          {/* ═══ パスワードリセット実行（メールのリンクから来た時） ═══ */}
          {authMode === "resetExecute" && (<>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#0a0a0a", marginBottom: 16 }}>新しいパスワードを設定</div>
            <input type="password" value={newPw} onChange={e => { setNewPw(e.target.value); setPwErr(""); }} placeholder="新しいパスワード（4文字以上）" style={inputSt} />
            <button onClick={doResetExecute} disabled={authLoading} style={btnSt(authLoading)}>{authLoading ? "設定中..." : "パスワードを再設定する"}</button>
          </>)}

          {pwErr && <div style={{ marginTop: 12, fontSize: 13, color: "#DC3545" }}>{pwErr}</div>}
          <div style={{ marginTop: 24, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, fontSize: 12 }}>
            <div style={{ display: "flex", gap: 16 }}>
              <a href="/privacy" style={{ color: "#888", textDecoration: "none" }}>プライバシーポリシー</a>
              <a href="/terms" style={{ color: "#888", textDecoration: "none" }}>利用規約</a>
              <a href="/refund" style={{ color: "#888", textDecoration: "none" }}>返金ポリシー</a>
            </div>
            <div style={{ display: "flex", gap: 16 }}>
              <a href="/legal" style={{ color: "#888", textDecoration: "none" }}>特定商取引法</a>
              <a href="/contact" style={{ color: "#888", textDecoration: "none" }}>お問い合わせ</a>
            </div>
          </div>
        </div>
        {toast.Toast}
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#FFFFFF", color: "#1A1A1A", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Hiragino Sans', sans-serif", padding: "20px 16px", overflowX: "hidden", width: "100%", maxWidth: "100vw" }}>
      <div style={{ maxWidth: 560, margin: "0 auto" }}>
        <div style={{ marginBottom: 12, textAlign: "center" }}>
          <img src="/logo.png" alt="キニナルメーカー" style={{ maxWidth: 160, width: "100%", height: "auto", marginBottom: 4 }} />
          <div style={{ marginTop: 4, display: "flex", justifyContent: "center", gap: 16, fontSize: 12 }}>
            <span style={{ color: "#888" }}>{username}</span>
            <button onClick={() => setScreen("profile")} style={{ background: "none", border: "none", color: "#0a0a0a", cursor: "pointer", fontSize: 12, textDecoration: "underline" }}>会員情報</button>
            <button onClick={() => { setAuthed(false); setUsername(""); setPw(""); }} style={{ background: "none", border: "none", color: "#888", cursor: "pointer", fontSize: 12 }}>ログアウト</button>
          </div>
          {/* クレジット残量（残り10以下のときだけ控えめに表示） */}
          {credits !== null && credits <= 10 && (
            <div style={{ marginTop: 12, padding: "8px 14px", background: credits <= 5 ? "rgba(220,53,69,0.06)" : "rgba(240,184,62,0.06)", borderRadius: 10, border: `1px solid ${credits <= 5 ? "rgba(220,53,69,0.2)" : "rgba(240,184,62,0.2)"}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12, color: credits <= 5 ? "#DC3545" : "#9a7b1e" }}>残り{credits}回になりました</span>
                <button onClick={() => setShowPurchase(true)} style={{ fontSize: 11, padding: "3px 10px", background: "#0a0a0a", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}>追加する</button>
              </div>
            </div>
          )}
        </div>
        {/* はじめてガイド 初回案内モーダル */}
        {tutorialPrompt && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: 16 }}>
            <div style={{ background: "#FFFFFF", borderRadius: 16, padding: 24, maxWidth: 380, width: "100%", textAlign: "center" }}>
              {tutorialPrompt === "ask" ? (<>
                <div style={{ fontSize: 32, marginBottom: 8 }}>📖</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: "#1A1A1A", marginBottom: 8 }}>はじめてガイドを見ますか？</div>
                <div style={{ fontSize: 13.5, color: "#666", lineHeight: 1.8, marginBottom: 22 }}>会話形式で、使い方が数分でわかります。<br />はじめての方は、さきに見ておくのがおすすめです。</div>
                <button onClick={openTutorial} style={{ width: "100%", padding: 14, borderRadius: 10, border: "none", background: "#0a0a0a", color: "#FFFFFF", fontSize: 15, fontWeight: 600, cursor: "pointer" }}>はい、見る（別タブで開きます）</button>
                <button onClick={() => setTutorialPrompt("no")} style={{ width: "100%", padding: 12, marginTop: 10, borderRadius: 10, border: "1px solid #E5E5E5", background: "transparent", color: "#888", fontSize: 14, cursor: "pointer" }}>いいえ</button>
              </>) : (<>
                <div style={{ fontSize: 15, fontWeight: 700, color: "#1A1A1A", marginBottom: 12 }}>わかりました</div>
                <div style={{ fontSize: 13.5, color: "#555", lineHeight: 1.9, marginBottom: 22 }}>あとで見たくなったら、画面の上のほうにある<br /><span style={{ color: "#83c2cb", fontWeight: 600 }}>📖 はじめてガイド ― 使い方がわからない方はこちら</span><br />から、いつでも開けます。</div>
                <button onClick={dismissTutorialPrompt} style={{ width: "100%", padding: 14, borderRadius: 10, border: "none", background: "#0a0a0a", color: "#FFFFFF", fontSize: 15, fontWeight: 600, cursor: "pointer" }}>とじる</button>
              </>)}
            </div>
          </div>
        )}
        {/* 一度だけ出すお知らせ。はじめてガイドの案内と重なるときは、案内を閉じてから出す */}
        {showNotice && !tutorialPrompt && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: 16 }}>
            <div role="dialog" aria-modal="true" aria-labelledby="notice-title" style={{ background: "#FFFFFF", borderRadius: 16, padding: 24, maxWidth: 380, width: "100%", maxHeight: "85vh", overflowY: "auto" }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#f07852", marginBottom: 6 }}>重要なお知らせ</div>
              <div id="notice-title" style={{ fontSize: 17, fontWeight: 700, color: "#1A1A1A", lineHeight: 1.6, marginBottom: 12 }}>{NOTICE.title}</div>
              <div style={{ fontSize: 13.5, color: "#555", lineHeight: 1.9, whiteSpace: "pre-wrap", marginBottom: 22 }}>{NOTICE.body}</div>
              <button onClick={closeNotice} style={{ width: "100%", padding: 14, borderRadius: 10, border: "none", background: "#0a0a0a", color: "#FFFFFF", fontSize: 15, fontWeight: 600, cursor: "pointer" }}>わかりました</button>
            </div>
          </div>
        )}
        {/* 購入モーダル */}
        {showPurchase && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: 16 }}>
            <div style={{ background: "#FFFFFF", borderRadius: 16, padding: 24, maxWidth: 380, width: "100%" }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: "#1A1A1A", marginBottom: 4 }}>追加クレジットを購入</div>
              <div style={{ fontSize: 13, color: "#888", marginBottom: 20 }}>現在の残り：{credits}回</div>
              {[
                { id: "plan100", credits: 100, price: "¥1,200", sub: "1回あたり¥12" },
                { id: "plan200", credits: 200, price: "¥2,200", sub: "1回あたり¥11" },
                { id: "plan300", credits: 300, price: "¥3,000", sub: "1回あたり¥10", badge: "お得" },
              ].map(p => (
                <button key={p.id} onClick={() => handlePurchase(p.id)} disabled={!!purchaseLoading} style={{
                  width: "100%", padding: 16, marginBottom: 10, borderRadius: 10,
                  border: p.badge ? "2px solid #f07852" : "1px solid #E5E5E5",
                  background: purchaseLoading === p.id ? "#F0F0F0" : "#FFFFFF",
                  cursor: purchaseLoading ? "wait" : "pointer", textAlign: "left", position: "relative",
                }}>
                  {p.badge && <span style={{ position: "absolute", top: -8, right: 12, background: "#f07852", color: "#fff", fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 4 }}>{p.badge}</span>}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 600, color: "#1A1A1A" }}>+{p.credits}回</div>
                      <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>{p.sub}</div>
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: "#0a0a0a" }}>{p.price}</div>
                  </div>
                </button>
              ))}
              <button onClick={() => setShowPurchase(false)} style={{ width: "100%", padding: 12, marginTop: 8, borderRadius: 8, border: "1px solid #E5E5E5", background: "transparent", color: "#888", fontSize: 13, cursor: "pointer" }}>閉じる</button>
            </div>
          </div>
        )}
        {screen === "profile" ? (
          <ProfileScreen username={username} onBack={() => setScreen("main")} onPurchase={() => { setScreen("main"); setShowPurchase(true); }} />
        ) : screen === "drafts" ? (
          <DraftsScreen drafts={drafts} onBack={() => setScreen("main")} onEdit={handleEdit} onDelete={handleDelete} onMarkPosted={handleMarkPosted} statusFilter={draftsFilter} />
        ) : screen === "scheduled" ? (
          <ScheduledScreen posts={scheduledPosts} onBack={() => setScreen("main")} onDelete={handleDeleteScheduled} onEdit={handleEditScheduled} />
        ) : (
          <>
            {announcement && announcementType === "alert" && <div style={{ marginBottom: 14, padding: "12px 16px", background: "#FFF3CD", border: "1px solid #FFEEBA", borderRadius: 10, fontSize: 13, color: "#856404", lineHeight: 1.6 }}>⚠ {announcement}</div>}
            {announcement && announcementType === "memo" && <div style={{ marginBottom: 14, position: "relative", padding: "12px 16px 12px 20px", background: "#F8F8F8", borderRadius: 12, borderLeft: "3px solid #83c2cb", fontSize: 13, color: "#555", lineHeight: 1.7 }}><span style={{ fontWeight: 600, color: "#0a0a0a" }}>投稿のヒント：</span>{announcement}</div>}
            <div style={{ marginBottom: 14, textAlign: "center" }}><a href="/tutorial" target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: "#83c2cb", textDecoration: "none", fontWeight: 500 }}>📖 はじめてガイド ― 使い方がわからない方はこちら</a></div>
            <div style={{ display: "flex", gap: 4, marginBottom: 16, background: "#FAFAFA", borderRadius: 10, padding: 4 }}>
              {TABS.map(t => <button key={t.id} onClick={() => { setTab(t.id); setDraftEdit(null); if (t.id !== "A") setAppealText(""); }} style={{ flex: 1, padding: "10px 8px", borderRadius: 8, border: "none", cursor: "pointer", background: tab === t.id ? "#0a0a0a" : "transparent", color: tab === t.id ? "#FFFFFF" : "#777777", fontSize: 12, fontWeight: 600 }}>{t.label}</button>)}
            </div>
            <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
              <button onClick={() => { setDraftsFilter("draft"); setScreen("drafts"); }} style={{ flex: 1, padding: 12, borderRadius: 8, border: "1px solid #83c2cb", background: "rgba(131,194,203,0.06)", color: "#0a0a0a", fontSize: 13, fontWeight: 500, cursor: "pointer" }}>
                下書き一覧{draftCount > 0 ? `（${draftCount}件）` : ""}
              </button>
              <button onClick={() => setScreen("scheduled")} style={{ flex: 1, padding: 12, borderRadius: 8, border: "1px solid #f0b83e", background: "rgba(240,184,62,0.06)", color: "#0a0a0a", fontSize: 13, fontWeight: 500, cursor: "pointer" }}>
                予約投稿{scheduledPosts.filter(p => p.status === "pending").length > 0 ? `（${scheduledPosts.filter(p => p.status === "pending").length}件）` : ""}
              </button>
            </div>
            {tab === "A" && <TabA onSaveDraft={handleSaveDraft} onSchedule={handleScheduleRequest} draftEdit={draftEdit} styleProfile={styleProfile} onStyleChange={() => setShowStyleDialog(true)} knowledgePriority={knowledgePriority} onKnowledgeChange={handleNozzleChange} appealText={appealText} onClearAppeal={() => setAppealText("")} useCredit={useCredit} onCreditsChange={setCredits} username={username} noteProfile={noteProfile} onNoteChange={() => setShowNoteDialog(true)} onNoteDelete={handleNoteDelete} useFeedback={useFeedback} onUseFeedbackChange={handleUseFeedbackChange} onPrefillFeedback={(p) => { setFeedbackPrefill(p); setTab("D"); setScreen("main"); toast.show("フィードバックのフォームに本文を入れました。投稿後に数値を追加してください"); }} />}
            {tab === "B1" && <TabB1 onSelectAppeal={handleSelectAppeal} onSchedule={handleScheduleRequest} useCredit={useCredit} styleProfile={styleProfile} onStyleChange={() => setShowStyleDialog(true)} />}
            {tab === "B2" && <TabB2 onSaveDraft={handleSaveDraft} styleProfile={styleProfile} onStyleChange={() => setShowStyleDialog(true)} useCredit={useCredit} />}
            {tab === "D" && <TabD username={username} prefill={feedbackPrefill} onPrefillConsumed={() => setFeedbackPrefill(null)} />}
          </>
        )}
      </div>
      <div style={{ maxWidth: 560, margin: "40px auto 0", padding: "20px 0", borderTop: "1px solid #E5E5E5", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, fontSize: 12 }}>
        <div style={{ display: "flex", gap: 16 }}>
          <a href="/privacy" style={{ color: "#888", textDecoration: "none" }}>プライバシーポリシー</a>
          <a href="/terms" style={{ color: "#888", textDecoration: "none" }}>利用規約</a>
          <a href="/refund" style={{ color: "#888", textDecoration: "none" }}>返金ポリシー</a>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          <a href="/legal" style={{ color: "#888", textDecoration: "none" }}>特定商取引法</a>
          <a href="/contact" style={{ color: "#888", textDecoration: "none" }}>お問い合わせ</a>
        </div>
      </div>
      {saveDialog && <SaveDialog defaultTitle={saveDialog.defaultTitle} onSave={confirmSave} onClose={() => setSaveDialog(null)} />}
      {scheduleDialog && <ScheduleDialog onSchedule={handleScheduleConfirm} onClose={() => setScheduleDialog(null)} />}
      {showStyleDialog && <StyleLearningDialog onComplete={handleStyleComplete} onClose={() => setShowStyleDialog(false)} />}
      {showNoteDialog && <NoteDialog username={username} credits={credits}
        onNeedPurchase={() => { setShowNoteDialog(false); setShowPurchase(true); }}
        onComplete={(d) => {
          setNoteProfile(d.note);
          if (d.credits !== null && d.credits !== undefined) setCredits(d.credits);
          setShowNoteDialog(false);
          toast.show(d.charged ? "noteを登録しました（1回分を使いました）" : "noteを登録しました（今回は回数を使っていません）");
        }}
        onClose={() => setShowNoteDialog(false)} />}
      {toast.Toast}
    </div>
  );
}
