"use client";
import React, { useState, useRef, useEffect } from "react";
import type { AppState } from "../../lib/typy";
import { todayStr } from "../../lib/pomocne";
import { highlightGlossaryTerms } from "../../lib/slovnik-data";

interface QaAProps {
  st: AppState;
  setSt: React.Dispatch<React.SetStateAction<AppState>>;
  schedSave: (next: AppState) => void;
}

const AT_COLOR    = "#4a9eff";
const HASH_COLOR  = "#3ddc84";
const Q_COLOR     = "#c8a84b";   // gold
const Q_BG        = "rgba(200,168,75,.12)";
const A_COLOR     = "#60a5fa";   // soft blue
const A_BG        = "rgba(96,165,250,.08)";

const _AT_REGEX   = /@([\p{L}\d_-]+)/gu;
const _HASH_REGEX = /#([\p{L}\d_-]+)/gu;
const _COMBINED   = /(?:@|#)[\p{L}\d_-]+/gu;

function extractMarked(text: string, regex: RegExp): string[] {
  regex.lastIndex = 0;
  const result: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) result.push(m[1]);
  return result;
}

function isHTML(s: string) { return /<[a-z][\s\S]*>/i.test(s); }

function textBeforeCursor(el: HTMLElement): string {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return "";
  const range = sel.getRangeAt(0).cloneRange();
  range.collapse(true);
  try { range.setStart(el, 0); } catch { return ""; }
  return range.toString();
}

const FMT_BTNS = [
  { label: "B", title: "Tučně (Ctrl+B)",     cmd: "bold",          style: { fontWeight: 800 } },
  { label: "I", title: "Kurzíva (Ctrl+I)",   cmd: "italic",        style: { fontStyle: "italic" as const } },
  { label: "U", title: "Podtržení (Ctrl+U)", cmd: "underline",     style: { textDecoration: "underline" as const } },
  { label: "S", title: "Přeškrtnutí",         cmd: "strikeThrough", style: { textDecoration: "line-through" as const } },
];

function FormatBar() {
  return (
    <div style={{ display: "flex", gap: 4, marginBottom: 6 }}>
      {FMT_BTNS.map(btn => (
        <button key={btn.label} title={btn.title}
          onMouseDown={e => { e.preventDefault(); document.execCommand(btn.cmd, false); }}
          style={{ ...btn.style, width: 28, height: 26, borderRadius: 5, border: "1px solid var(--border)",
            background: "var(--surface2)", color: "var(--text-dim)", fontSize: ".78rem", cursor: "pointer" }}>
          {btn.label}
        </button>
      ))}
      <span style={{ marginLeft: 6, fontSize: ".6rem", color: "var(--text-dim)", opacity: .5, alignSelf: "center" }}>
        Ctrl+B / I / U
      </span>
    </div>
  );
}

// Badge "Q" nebo "A"
function QABadge({ label, color, bg }: { label: string; color: string; bg: string }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      width: 22, height: 22, borderRadius: 6, flexShrink: 0,
      background: bg, border: `1px solid ${color}33`,
      color, fontWeight: 800, fontSize: ".7rem", fontFamily: "'Space Mono', monospace",
      letterSpacing: 0,
    }}>
      {label}
    </span>
  );
}

const EDITOR_STYLE: React.CSSProperties = {
  width: "100%", minHeight: 120, background: "var(--bg)",
  border: "1px solid var(--border)", borderRadius: 10,
  color: "var(--text)", padding: "12px 14px", fontSize: ".9rem",
  lineHeight: 1.7, fontFamily: "var(--font-primary)", outline: "none",
  overflowY: "auto", wordBreak: "break-word",
};

function baseDateKey(key: string) {
  const i = key.indexOf("_");
  return i === -1 ? key : key.slice(0, i);
}

function renderAnswerWithTags(
  html: string,
  onAtTag: (tag: string) => void,
  onHashTag: (tag: string) => void,
): React.ReactNode {
  if (isHTML(html)) {
    return <div dangerouslySetInnerHTML={{ __html: html }} />;
  }
  _COMBINED.lastIndex = 0;
  const parts: React.ReactNode[] = [];
  let last = 0, ki = 0;
  let m: RegExpExecArray | null;
  while ((m = _COMBINED.exec(html)) !== null) {
    if (m.index > last)
      parts.push(<React.Fragment key={ki++}>{highlightGlossaryTerms(html.slice(last, m.index), null)}</React.Fragment>);
    const raw = m[0], isAt = raw[0] === "@", tag = raw.slice(1), color = isAt ? AT_COLOR : HASH_COLOR;
    parts.push(
      <span key={ki++}
        onClick={e => { e.stopPropagation(); if (isAt) onAtTag(tag); else onHashTag(tag); }}
        style={{ background: color + "22", color, border: `1px solid ${color}`, borderRadius: 4,
          padding: "0 5px", fontSize: ".8em", cursor: "pointer", display: "inline-block", marginInline: 2 }}>
        {raw}
      </span>
    );
    last = m.index + raw.length;
  }
  if (last < html.length)
    parts.push(<React.Fragment key={ki++}>{highlightGlossaryTerms(html.slice(last), null)}</React.Fragment>);
  return parts.length > 0 ? parts : highlightGlossaryTerms(html, null);
}

export function QaA({ st, setSt, schedSave }: QaAProps) {
  const [question,     setQuestion]     = useState("");
  const [answerDraft,  setAnswerDraft]  = useState("");
  const [saved,        setSaved]        = useState(false);
  const [editingKey,   setEditingKey]   = useState<string | null>(null);
  const [editQ,        setEditQ]        = useState("");
  const [openKeys,     setOpenKeys]     = useState<Set<string>>(new Set());
  const [filteredAt,   setFilteredAt]   = useState<Set<string>>(new Set());
  const [filteredHash, setFilteredHash] = useState<Set<string>>(new Set());
  const [mention,      setMention]      = useState<{ trigger: "@" | "#"; query: string } | null>(null);
  const [dropIdx,      setDropIdx]      = useState(0);

  const answerRef     = useRef<HTMLDivElement>(null);
  const editAnswerRef = useRef<HTMLDivElement>(null);
  const dropRef       = useRef<HTMLDivElement>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const allAtTags  = st.qaTags     ?? [];
  const allHashes  = st.qaHashtags ?? [];
  const suggestions = mention === null ? [] :
    (mention.trigger === "@" ? allAtTags : allHashes)
      .filter(t => t.toLowerCase().startsWith(mention.query.toLowerCase()));

  function toggleOpen(key: string) {
    setOpenKeys(prev => {
      const n = new Set(prev);
      if (n.has(key)) n.delete(key); else n.add(key);
      return n;
    });
  }

  useEffect(() => {
    if (mention === null) return;
    function handler(e: MouseEvent) {
      if (
        dropRef.current   && !dropRef.current.contains(e.target as Node) &&
        answerRef.current && !answerRef.current.contains(e.target as Node)
      ) setMention(null);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [mention]);

  useEffect(() => {
    if (!editingKey || !editAnswerRef.current) return;
    const entry = st.qaNotes?.[editingKey];
    if (!entry) return;
    const ans = entry.answer;
    editAnswerRef.current.innerHTML = isHTML(ans)
      ? ans
      : ans.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
    setEditQ(entry.question);
    editAnswerRef.current.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingKey]);

  function handleAnswerInput() {
    const html = answerRef.current?.innerHTML ?? "";
    setAnswerDraft(html);
    const before = textBeforeCursor(answerRef.current!);
    const m = before.match(/[@#]([\p{L}\d_-]*)$/u);
    setMention(m ? { trigger: m[0][0] as "@" | "#", query: m[1] } : null);
    setDropIdx(0);
  }

  function handleAnswerKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey) {
      if (e.key === "b") { e.preventDefault(); document.execCommand("bold",      false); return; }
      if (e.key === "i") { e.preventDefault(); document.execCommand("italic",    false); return; }
      if (e.key === "u") { e.preventDefault(); document.execCommand("underline", false); return; }
    }
    if (mention !== null && suggestions.length > 0) {
      if (e.key === "ArrowDown") { e.preventDefault(); setDropIdx(i => Math.min(i + 1, suggestions.length - 1)); return; }
      if (e.key === "ArrowUp")   { e.preventDefault(); setDropIdx(i => Math.max(i - 1, 0)); return; }
      if (e.key === "Enter")     { e.preventDefault(); insertMention(mention.trigger, suggestions[dropIdx]); return; }
      if (e.key === "Escape")    { setMention(null); return; }
    }
  }

  function insertMention(trigger: string, tag: string) {
    const el = answerRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    const node = range.startContainer;
    const offset = range.startOffset;
    if (node.nodeType !== Node.TEXT_NODE) {
      document.execCommand("insertText", false, trigger + tag);
    } else {
      const before = (node.textContent ?? "").slice(0, offset);
      const trigIdx = Math.max(before.lastIndexOf("@"), before.lastIndexOf("#"));
      if (trigIdx === -1) return;
      const newRange = document.createRange();
      newRange.setStart(node, trigIdx);
      newRange.setEnd(node, offset);
      sel.removeAllRanges();
      sel.addRange(newRange);
      document.execCommand("insertText", false, trigger + tag);
    }
    setMention(null);
    setTimeout(handleAnswerInput, 0);
  }

  function saveEntry() {
    if (!question.trim()) return;
    const key = `${todayStr()}_${Date.now()}`;
    const html = answerRef.current?.innerHTML ?? answerDraft;
    const text = answerRef.current?.textContent ?? html;
    const newAt   = extractMarked(text, _AT_REGEX);
    const newHash = extractMarked(text, _HASH_REGEX);
    setSt(prev => {
      const next = {
        ...prev,
        qaNotes:    { ...(prev.qaNotes ?? {}), [key]: { question: question.trim(), answer: html } },
        qaTags:     [...new Set([...(prev.qaTags ?? []), ...newAt])],
        qaHashtags: [...new Set([...(prev.qaHashtags ?? []), ...newHash])],
      };
      schedSave(next);
      return next;
    });
    setQuestion("");
    setAnswerDraft("");
    if (answerRef.current) answerRef.current.innerHTML = "";
    setSaved(true);
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    savedTimerRef.current = setTimeout(() => setSaved(false), 2000);
  }

  function saveEditedEntry() {
    if (!editingKey) return;
    const key = editingKey;
    const answerHtml = editAnswerRef.current?.innerHTML ?? "";
    setSt(prev => {
      const next = {
        ...prev,
        qaNotes: { ...(prev.qaNotes ?? {}), [key]: { question: editQ, answer: answerHtml } },
      };
      schedSave(next);
      return next;
    });
    setEditingKey(null);
  }

  function deleteEntry(key: string) {
    setSt(prev => {
      const notes = { ...(prev.qaNotes ?? {}) };
      delete notes[key];
      const next = { ...prev, qaNotes: notes };
      schedSave(next);
      return next;
    });
    if (editingKey === key) setEditingKey(null);
    setOpenKeys(prev => { const n = new Set(prev); n.delete(key); return n; });
  }

  const getText = (e: { question: string; answer: string }) =>
    (isHTML(e.answer) ? e.answer.replace(/<[^>]+>/g, " ") : e.answer) + " " + e.question;

  const past = Object.entries(st.qaNotes ?? {})
    .filter(([, e]) => e.question.trim() || e.answer.trim())
    .filter(([, e]) => filteredAt.size   === 0 || [...filteredAt].every(t   => getText(e).includes("@" + t)))
    .filter(([, e]) => filteredHash.size === 0 || [...filteredHash].every(t => getText(e).includes("#" + t)))
    .sort(([a], [b]) => b.localeCompare(a));

  const grouped: Record<string, [string, { question: string; answer: string }][]> = {};
  past.forEach(([key, entry]) => {
    const ym = baseDateKey(key).slice(0, 7);
    if (!grouped[ym]) grouped[ym] = [];
    grouped[ym].push([key, entry]);
  });
  const monthLabel = (ym: string) =>
    new Date(ym + "-15T12:00:00").toLocaleDateString("cs-CZ", { month: "long", year: "numeric" });

  const canSave = question.trim().length > 0;

  return (
    <div style={{ maxWidth: 680, margin: "0 auto", padding: "16px 20px" }}>
      {/* ── FORMULÁŘ ── */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: "18px 20px", marginBottom: 24 }}>
        <div className="lbl" style={{ marginBottom: 16 }}>
          Nový záznam
        </div>

        {/* Otázka */}
        <div style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 12 }}>
          <div style={{ paddingTop: 10 }}><QABadge label="Q" color={Q_COLOR} bg={Q_BG} /></div>
          <input
            type="text"
            value={question}
            onChange={e => setQuestion(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); answerRef.current?.focus(); } }}
            placeholder="Napiš otázku..."
            style={{
              flex: 1, padding: "10px 14px", borderRadius: 8,
              border: "1px solid var(--border)", background: "var(--bg)",
              color: "var(--text)", fontSize: ".9rem", fontFamily: "var(--font-primary)",
              outline: "none", boxSizing: "border-box",
            }}
          />
        </div>

        {/* Odpověď */}
        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          <div style={{ paddingTop: 10 }}><QABadge label="A" color={A_COLOR} bg={A_BG} /></div>
          <div style={{ flex: 1 }}>
            <FormatBar />
            <div style={{ position: "relative" }}>
              <div
                ref={answerRef}
                contentEditable
                suppressContentEditableWarning
                data-placeholder="Napiš odpověď..."
                onInput={handleAnswerInput}
                onKeyDown={handleAnswerKeyDown}
                className="rich-editor"
                style={EDITOR_STYLE}
              />
              {mention !== null && suggestions.length > 0 && (
                <div ref={dropRef} style={{ position: "absolute", top: "calc(100% + 4px)", left: 0,
                  background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8,
                  boxShadow: "0 4px 20px rgba(0,0,0,.4)", zIndex: 100, minWidth: 160, overflow: "hidden" }}>
                  {suggestions.map((tag, i) => (
                    <div key={tag}
                      onMouseDown={e => { e.preventDefault(); insertMention(mention.trigger, tag); }}
                      onMouseEnter={() => setDropIdx(i)}
                      style={{ padding: "8px 14px", cursor: "pointer", fontSize: ".85rem",
                        background: i === dropIdx ? "var(--surface2)" : "transparent",
                        color: i === dropIdx ? (mention.trigger === "@" ? AT_COLOR : HASH_COLOR) : "var(--text)",
                        borderBottom: i < suggestions.length - 1 ? "1px solid var(--border)" : "none" }}>
                      {mention.trigger}{tag}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 10, marginTop: 12 }}>
          {saved && <span style={{ fontSize: ".7rem", color: "var(--green)", opacity: .8 }}>✓ Uloženo</span>}
          <button onClick={saveEntry} disabled={!canSave}
            style={{ padding: "6px 18px", borderRadius: 8, border: "1px solid var(--border)",
              background: "var(--surface2)", color: "var(--text)", fontSize: ".8rem",
              cursor: canSave ? "pointer" : "default", opacity: canSave ? 1 : 0.4 }}>
            Uložit
          </button>
        </div>
      </div>

      {/* ── ARCHIV ── */}
      {past.length > 0 && (
        <div>
          {/* Aktivní filtry */}
          {(filteredAt.size > 0 || filteredHash.size > 0) && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
              {[...filteredAt].map(tag => (
                <div key={"@" + tag}
                  style={{ display: "flex", alignItems: "center", gap: 6, background: AT_COLOR + "22",
                    border: `1px solid ${AT_COLOR}`, borderRadius: 6, padding: "2px 8px",
                    fontSize: ".65rem", color: AT_COLOR, cursor: "pointer" }}
                  onClick={() => setFilteredAt(prev => { const n = new Set(prev); n.delete(tag); return n; })}>
                  @{tag} ✕
                </div>
              ))}
              {[...filteredHash].map(tag => (
                <div key={"#" + tag}
                  style={{ display: "flex", alignItems: "center", gap: 6, background: HASH_COLOR + "22",
                    border: `1px solid ${HASH_COLOR}`, borderRadius: 6, padding: "2px 8px",
                    fontSize: ".65rem", color: HASH_COLOR, cursor: "pointer" }}
                  onClick={() => setFilteredHash(prev => { const n = new Set(prev); n.delete(tag); return n; })}>
                  #{tag} ✕
                </div>
              ))}
            </div>
          )}

          {Object.keys(grouped).sort((a, b) => b.localeCompare(a)).map(ym => (
            <div key={ym} style={{ marginBottom: 28 }}>
              <div style={{ fontSize: ".7rem", fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase",
                color: "var(--text-dim)", opacity: .5, marginBottom: 8, paddingBottom: 6, borderBottom: "1px solid var(--border)" }}>
                {monthLabel(ym)}
              </div>

              {grouped[ym].map(([key, entry]) => {
                const isOpen    = openKeys.has(key);
                const isEditing = editingKey === key;
                const dateBase  = baseDateKey(key);
                const dateStr   = new Date(dateBase + "T12:00:00").toLocaleDateString("cs-CZ", { day: "numeric", month: "short" });

                return (
                  <div key={key}
                    style={{ background: "var(--surface)", border: `1px solid ${isOpen ? Q_COLOR + "44" : "var(--border)"}`,
                      borderRadius: 12, marginBottom: 6,
                      transition: "border-color .15s" }}>

                    {/* ── Řádek otázky (vždy viditelný) ── */}
                    {!isEditing && (
                      <div
                        onClick={() => toggleOpen(key)}
                        className="journal-entry-card"
                        style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px",
                          cursor: "pointer", userSelect: "none" }}>
                        <QABadge label="Q" color={Q_COLOR} bg={Q_BG} />
                        <span style={{ flex: 1, fontSize: ".88rem", fontWeight: 600, color: "var(--text)", lineHeight: 1.4 }}>
                          {entry.question}
                        </span>
                        <span style={{ fontSize: ".6rem", color: "var(--text-dim)", opacity: .6, flexShrink: 0 }}>
                          {dateStr}
                        </span>
                        {/* Akce — viditelné při hoveru (css třída journal-entry-card) */}
                        <button className="journal-edit-btn"
                          onClick={e => { e.stopPropagation(); setEditingKey(key); setOpenKeys(prev => { const n = new Set(prev); n.add(key); return n; }); }}
                          style={{ padding: "2px 8px", borderRadius: 5, border: "1px solid var(--border)",
                            background: "var(--surface2)", color: "var(--text-dim)", fontSize: ".6rem",
                            cursor: "pointer", opacity: 0, flexShrink: 0 }}>
                          upravit
                        </button>
                        <button className="journal-edit-btn"
                          onClick={e => { e.stopPropagation(); deleteEntry(key); }}
                          style={{ padding: "2px 8px", borderRadius: 5, border: "1px solid rgba(229,62,62,.3)",
                            background: "rgba(229,62,62,.12)", color: "#e53e3e", fontSize: ".6rem",
                            cursor: "pointer", opacity: 0, flexShrink: 0 }}>
                          🗑
                        </button>
                        <span style={{ color: "var(--text-dim)", fontSize: ".8rem", opacity: .4, flexShrink: 0,
                          transform: isOpen ? "rotate(180deg)" : "none", transition: "transform .2s", display: "inline-block" }}>
                          ▾
                        </span>
                      </div>
                    )}

                    {/* ── Odpověď (rozbalená) ── */}
                    {isOpen && !isEditing && entry.answer && (
                      <div style={{ borderTop: `1px solid ${Q_COLOR}22`,
                        background: A_BG, padding: "12px 16px", borderRadius: "0 0 11px 11px" }}>
                        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                          <div style={{ paddingTop: 2 }}><QABadge label="A" color={A_COLOR} bg={A_BG} /></div>
                          <div style={{ flex: 1, fontSize: ".88rem", lineHeight: 1.7, color: "var(--text)", opacity: .9,
                            whiteSpace: isHTML(entry.answer) ? "normal" : "pre-wrap" }}>
                            {renderAnswerWithTags(
                              entry.answer,
                              tag => setFilteredAt(prev => { const n = new Set(prev); n.add(tag); return n; }),
                              tag => setFilteredHash(prev => { const n = new Set(prev); n.add(tag); return n; }),
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ── Edit formulář ── */}
                    {isEditing && (
                      <div style={{ padding: "14px 16px", borderRadius: "0 0 11px 11px" }} onClick={e => e.stopPropagation()}>
                        {/* Edit otázka */}
                        <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 12 }}>
                          <QABadge label="Q" color={Q_COLOR} bg={Q_BG} />
                          <input
                            type="text"
                            value={editQ}
                            onChange={e => setEditQ(e.target.value)}
                            style={{
                              flex: 1, padding: "8px 12px", borderRadius: 8,
                              border: "1px solid var(--gold-dim)", background: "var(--bg)",
                              color: "var(--text)", fontSize: ".9rem", fontFamily: "var(--font-primary)",
                              outline: "none", boxSizing: "border-box",
                            }}
                          />
                        </div>
                        {/* Edit odpověď */}
                        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                          <div style={{ paddingTop: 10 }}><QABadge label="A" color={A_COLOR} bg={A_BG} /></div>
                          <div style={{ flex: 1 }}>
                            <FormatBar />
                            <div
                              ref={editAnswerRef}
                              contentEditable
                              suppressContentEditableWarning
                              onKeyDown={e => {
                                if ((e.ctrlKey || e.metaKey) && !e.shiftKey) {
                                  if (e.key === "b") { e.preventDefault(); document.execCommand("bold",      false); }
                                  if (e.key === "i") { e.preventDefault(); document.execCommand("italic",    false); }
                                  if (e.key === "u") { e.preventDefault(); document.execCommand("underline", false); }
                                }
                              }}
                              className="rich-editor"
                              style={{ ...EDITOR_STYLE, minHeight: 140, border: "1px solid var(--gold-dim)" }}
                            />
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: 8, marginTop: 10, justifyContent: "flex-end" }}>
                          <button onClick={() => setEditingKey(null)}
                            style={{ padding: "4px 12px", borderRadius: 6, border: "1px solid var(--border)",
                              background: "transparent", color: "var(--text-dim)", fontSize: ".75rem", cursor: "pointer" }}>
                            Zrušit
                          </button>
                          <button onClick={saveEditedEntry}
                            style={{ padding: "4px 12px", borderRadius: 6, border: "1px solid var(--gold)",
                              background: "var(--gold-dim)", color: "var(--gold)", fontSize: ".75rem", cursor: "pointer" }}>
                            Uložit
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
