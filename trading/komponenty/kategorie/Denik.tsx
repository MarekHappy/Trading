"use client";
import React, { useState, useRef, useEffect } from "react";
import type { AppState } from "../../lib/typy";
import { todayStr } from "../../lib/pomocne";
import { highlightGlossaryTerms } from "../../lib/slovnik-data";

interface DenikProps {
  st: AppState;
  setSt: React.Dispatch<React.SetStateAction<AppState>>;
  schedSave: (next: AppState) => void;
  journalDraft: string;
  setJournalDraft: React.Dispatch<React.SetStateAction<string>>;
  journalSaveRef: React.MutableRefObject<ReturnType<typeof setTimeout> | null>;
}

const TERM_COLORS = ["#c8a84b","#4a9eff","#3ddc84","#fb923c","#a78bfa","#f472b6","#22d3ee"];
const AT_COLOR    = "#4a9eff";
const HASH_COLOR  = "#3ddc84";

const _AT_REGEX   = /@([\p{L}\d_-]+)/gu;
const _HASH_REGEX = /#([\p{L}\d_-]+)/gu;
const _COMBINED   = /(?:@|#)[\p{L}\d_-]+/gu;
const _MD_REGEX   = /\*\*(.+?)\*\*|\*(.+?)\*|_(.+?)_|~~(.+?)~~/g;

function extractMarked(text: string, regex: RegExp): string[] {
  regex.lastIndex = 0;
  const result: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) result.push(m[1]);
  return result;
}

function baseDateKey(key: string) { return key.replace(/_\d+$/, ""); }
function isHTML(s: string) { return /<[a-z][\s\S]*>/i.test(s); }

// Text před kurzorem v contentEditable divu
function textBeforeCursor(el: HTMLElement): string {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return "";
  const range = sel.getRangeAt(0).cloneRange();
  range.collapse(true);
  try { range.setStart(el, 0); } catch { return ""; }
  return range.toString();
}

const FMT_BTNS = [
  { label:"B", title:"Tučně (Ctrl+B)",     cmd:"bold",          style:{ fontWeight:800 } },
  { label:"I", title:"Kurzíva (Ctrl+I)",   cmd:"italic",        style:{ fontStyle:"italic" as const } },
  { label:"U", title:"Podtržení (Ctrl+U)", cmd:"underline",     style:{ textDecoration:"underline" as const } },
  { label:"S", title:"Přeškrtnutí",         cmd:"strikeThrough", style:{ textDecoration:"line-through" as const } },
];

// FormatBar nepotřebuje žádné props — execCommand operuje na aktuálně fokusovaném elementu
function FormatBar() {
  return (
    <div style={{ display:"flex", gap:4, marginBottom:6 }}>
      {FMT_BTNS.map(btn => (
        <button key={btn.label} title={btn.title}
          onMouseDown={e => { e.preventDefault(); document.execCommand(btn.cmd, false); }}
          style={{ ...btn.style, width:28, height:26, borderRadius:5, border:"1px solid var(--border)",
            background:"var(--surface2)", color:"var(--text-dim)", fontSize:".78rem", cursor:"pointer" }}>
          {btn.label}
        </button>
      ))}
      <span style={{ marginLeft:6, fontSize:".6rem", color:"var(--text-dim)", opacity:.5, alignSelf:"center" }}>
        Ctrl+B / I / U
      </span>
    </div>
  );
}

const EDITOR_STYLE: React.CSSProperties = {
  width:"100%", minHeight:200, background:"var(--bg)",
  border:"1px solid var(--border)", borderRadius:10,
  color:"var(--text)", padding:"12px 14px", fontSize:".9rem",
  lineHeight:1.7, fontFamily:"var(--font-primary)", outline:"none",
  overflowY:"auto", wordBreak:"break-word",
};

export function Denik({ st, setSt, schedSave, journalDraft, setJournalDraft, journalSaveRef }: DenikProps) {
  const todayBase = todayStr();
  const [activeTodayKey, setActiveTodayKey] = useState(todayBase);
  const [extraDraft,     setExtraDraft]     = useState("");
  const [filteredTerms,  setFilteredTerms]  = useState<Set<string>>(new Set());
  const [filteredAtTags, setFilteredAtTags] = useState<Set<string>>(new Set());
  const [filteredHashes, setFilteredHashes] = useState<Set<string>>(new Set());
  const [editingKey,     setEditingKey]     = useState<string | null>(null);
  const [saved,          setSaved]          = useState(false);
  const [mention, setMention] = useState<{ trigger:"@"|"#"; query:string } | null>(null);
  const [dropIdx, setDropIdx] = useState(0);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editorRef     = useRef<HTMLDivElement>(null);
  const editEditorRef = useRef<HTMLDivElement>(null);
  const dropRef       = useRef<HTMLDivElement>(null);

  const isFirstEntry = activeTodayKey === todayBase;
  const currentDraft = isFirstEntry ? journalDraft : extraDraft;

  const allTodayKeys = [
    todayBase,
    ...Object.keys(st.journalNotes || {}).filter(k => k.startsWith(todayBase + "_")).sort(),
  ];

  const allAtTags = st.journalTags     ?? [];
  const allHashes = st.journalHashtags ?? [];
  const suggestions = mention === null ? [] :
    (mention.trigger === "@" ? allAtTags : allHashes)
      .filter(t => t.toLowerCase().startsWith(mention.query.toLowerCase()));

  // Sync hlavní editor při přepnutí záznamu
  useEffect(() => {
    if (editorRef.current) editorRef.current.innerHTML = currentDraft;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTodayKey]);

  // Sync edit editor při otevření jiného záznamu k editaci
  useEffect(() => {
    if (!editingKey || !editEditorRef.current) return;
    const content = st.journalNotes?.[editingKey] ?? "";
    editEditorRef.current.innerHTML = isHTML(content)
      ? content
      : content.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/\n/g,"<br>");
    editEditorRef.current.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingKey]);

  // Zavření mention dropdownu kliknutím mimo
  useEffect(() => {
    if (mention === null) return;
    function handler(e: MouseEvent) {
      if (
        dropRef.current  && !dropRef.current.contains(e.target as Node) &&
        editorRef.current && !editorRef.current.contains(e.target as Node)
      ) setMention(null);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [mention]);

  function handleDraftChange(html: string) {
    setSaved(false);
    if (isFirstEntry) {
      setJournalDraft(html);
    } else {
      setExtraDraft(html);
    }
  }

  function handleEditorInput() {
    const html = editorRef.current?.innerHTML ?? "";
    handleDraftChange(html);
    const before = textBeforeCursor(editorRef.current!);
    const m = before.match(/[@#]([\p{L}\d_-]*)$/u);
    setMention(m ? { trigger: m[0][0] as "@"|"#", query: m[1] } : null);
    setDropIdx(0);
  }

  function handleEditorKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey) {
      if (e.key === "b") { e.preventDefault(); document.execCommand("bold",          false); return; }
      if (e.key === "i") { e.preventDefault(); document.execCommand("italic",        false); return; }
      if (e.key === "u") { e.preventDefault(); document.execCommand("underline",     false); return; }
    }
    if (mention !== null && suggestions.length > 0) {
      if (e.key === "ArrowDown") { e.preventDefault(); setDropIdx(i => Math.min(i + 1, suggestions.length - 1)); return; }
      if (e.key === "ArrowUp")   { e.preventDefault(); setDropIdx(i => Math.max(i - 1, 0)); return; }
      if (e.key === "Enter")     { e.preventDefault(); insertMention(mention.trigger, suggestions[dropIdx]); return; }
      if (e.key === "Escape")    { setMention(null); return; }
    }
  }

  function handleEditKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey) {
      if (e.key === "b") { e.preventDefault(); document.execCommand("bold",      false); }
      if (e.key === "i") { e.preventDefault(); document.execCommand("italic",    false); }
      if (e.key === "u") { e.preventDefault(); document.execCommand("underline", false); }
    }
  }

  function insertMention(trigger: string, tag: string) {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const range  = sel.getRangeAt(0);
    const node   = range.startContainer;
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
    setTimeout(handleEditorInput, 0);
  }

  function saveNow() {
    if (journalSaveRef.current) clearTimeout(journalSaveRef.current);
    const key  = activeTodayKey;
    const html = editorRef.current?.innerHTML ?? currentDraft;
    const text = editorRef.current?.textContent ?? html;
    const newAt   = extractMarked(text, _AT_REGEX);
    const newHash = extractMarked(text, _HASH_REGEX);
    setSt(prev => {
      const next = {
        ...prev,
        journalNotes:    { ...(prev.journalNotes || {}), [key]: html },
        journalTags:     [...new Set([...allAtTags, ...newAt])],
        journalHashtags: [...new Set([...allHashes, ...newHash])],
      };
      schedSave(next);
      return next;
    });
    setSaved(true);
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    savedTimerRef.current = setTimeout(() => setSaved(false), 2000);
  }

  function handleNewEntry() {
    const existing = Object.keys(st.journalNotes || {}).filter(k => k === todayBase || k.startsWith(todayBase + "_"));
    let i = 1;
    while (existing.includes(todayBase + "_" + i)) i++;
    setActiveTodayKey(todayBase + "_" + i);
    setExtraDraft("");
    setSaved(false);
  }

  function switchEntry(key: string) {
    if (key === activeTodayKey) return;
    setActiveTodayKey(key);
    if (key !== todayBase) setExtraDraft(st.journalNotes?.[key] ?? "");
    setSaved(false);
    setMention(null);
  }

  function saveEditedEntry() {
    if (!editingKey) return;
    const key = editingKey;
    const val = editEditorRef.current?.innerHTML ?? "";
    setSt(prev => {
      const next = { ...prev, journalNotes: { ...(prev.journalNotes || {}), [key]: val } };
      schedSave(next);
      return next;
    });
    setEditingKey(null);
  }

  function handleEntriesClick(e: React.MouseEvent) {
    const el = e.target as HTMLElement;
    if (el.classList.contains("glossary-term")) {
      const term = el.textContent ?? "";
      if (!term) return;
      setFilteredTerms(prev => { const n = new Set(prev); n.has(term) ? n.delete(term) : n.add(term); return n; });
    }
  }

  const termColors = new Map([...filteredTerms].map((t, i) => [t.toLowerCase(), TERM_COLORS[i % TERM_COLORS.length]]));

  function renderInlineSegment(text: string, kp: string): React.ReactNode {
    _COMBINED.lastIndex = 0;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = _COMBINED.exec(text)) !== null) {
      if (match.index > lastIndex)
        parts.push(highlightGlossaryTerms(text.slice(lastIndex, match.index), termColors.size > 0 ? termColors : null));
      const raw = match[0], isAt = raw[0] === "@", tag = raw.slice(1);
      const isActive = isAt ? filteredAtTags.has(tag) : filteredHashes.has(tag);
      const color = isAt ? AT_COLOR : HASH_COLOR;
      parts.push(
        <span key={kp + match.index}
          onClick={e => { e.stopPropagation(); isAt
            ? setFilteredAtTags(prev => { const n = new Set(prev); n.has(tag) ? n.delete(tag) : n.add(tag); return n; })
            : setFilteredHashes(prev => { const n = new Set(prev); n.has(tag) ? n.delete(tag) : n.add(tag); return n; })
          }}
          style={{ background: isActive ? color+"33" : "var(--surface2,#222)", color: isActive ? color : "var(--text-dim)",
            border:`1px solid ${isActive ? color : "var(--border)"}`, borderRadius:4, padding:"0 5px",
            fontSize:".8em", cursor:"pointer", display:"inline-block", marginInline:2 }}>
          {tag}
        </span>
      );
      lastIndex = match.index + raw.length;
    }
    if (lastIndex < text.length)
      parts.push(highlightGlossaryTerms(text.slice(lastIndex), termColors.size > 0 ? termColors : null));
    return parts.length > 0 ? parts : highlightGlossaryTerms(text, termColors.size > 0 ? termColors : null);
  }

  // Starší záznamy: markdown → HTML tagy; HTML záznamy → dangerouslySetInnerHTML
  function renderEntry(content: string): React.ReactNode {
    if (isHTML(content)) {
      return <div dangerouslySetInnerHTML={{ __html: content }} />;
    }
    // plain text — zachovat zalomení řádků
    // Legacy: plain text + markdown symboly
    _MD_REGEX.lastIndex = 0;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0, ki = 0;
    let match: RegExpExecArray | null;
    while ((match = _MD_REGEX.exec(content)) !== null) {
      if (match.index > lastIndex)
        parts.push(<React.Fragment key={ki++}>{renderInlineSegment(content.slice(lastIndex, match.index), `s${ki}`)}</React.Fragment>);
      const [full, bold, italic, underline] = match;
      const inner = bold ?? italic ?? underline ?? match[4];
      const Tag: "strong"|"em"|"u"|"del" = bold !== undefined ? "strong" : italic !== undefined ? "em" : underline !== undefined ? "u" : "del";
      parts.push(<Tag key={ki++}>{renderInlineSegment(inner, `f${ki}`)}</Tag>);
      lastIndex = match.index + full.length;
    }
    if (lastIndex < content.length)
      parts.push(<React.Fragment key={ki++}>{renderInlineSegment(content.slice(lastIndex), `e${ki}`)}</React.Fragment>);
    return parts.length > 0 ? parts : renderInlineSegment(content, "all");
  }

  return (
    <div style={{ maxWidth:680, margin:"0 auto", padding:"16px 20px" }}>
      {/* TODAY */}
      <div style={{ background:"var(--surface)", border:"1px solid var(--border)", borderRadius:14, padding:"18px 20px", marginBottom:20 }}>
        <div className="lbl" style={{ marginBottom:12 }}>
          Dnes — {new Date().toLocaleDateString("cs-CZ", { weekday:"long", day:"numeric", month:"long" })}
        </div>

        {/* Tabs */}
        <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:10, flexWrap:"wrap" }}>
          {allTodayKeys.map((key, idx) => (
            <button key={key} onClick={() => switchEntry(key)}
              style={{ padding:"3px 12px", borderRadius:6, fontSize:".7rem", fontWeight:600, cursor:"pointer",
                border: key === activeTodayKey ? "1px solid var(--gold)" : "1px solid var(--border)",
                background: key === activeTodayKey ? "var(--gold-dim)" : "var(--surface2)",
                color: key === activeTodayKey ? "var(--gold)" : "var(--text-dim)" }}>
              Záznam {idx + 1}
            </button>
          ))}
          <button onClick={handleNewEntry}
            style={{ padding:"3px 12px", borderRadius:6, fontSize:".7rem", cursor:"pointer",
              border:"1px dashed var(--border)", background:"transparent", color:"var(--text-dim)" }}>
            + Nový záznam
          </button>
        </div>

        <FormatBar />

        <div style={{ position:"relative" }}>
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            data-placeholder="Napiš cokoliv — myšlenky před obchodováním, plán, pocity, reflexe..."
            onInput={handleEditorInput}
            onKeyDown={handleEditorKeyDown}
            className="rich-editor"
            style={EDITOR_STYLE}
          />
          {mention !== null && suggestions.length > 0 && (
            <div ref={dropRef} style={{ position:"absolute", top:"calc(100% + 4px)", left:0,
              background:"var(--surface)", border:"1px solid var(--border)", borderRadius:8,
              boxShadow:"0 4px 20px rgba(0,0,0,.4)", zIndex:100, minWidth:160, overflow:"hidden" }}>
              {suggestions.map((tag, i) => (
                <div key={tag}
                  onMouseDown={e => { e.preventDefault(); insertMention(mention.trigger, tag); }}
                  onMouseEnter={() => setDropIdx(i)}
                  style={{ padding:"8px 14px", cursor:"pointer", fontSize:".85rem",
                    background: i === dropIdx ? "var(--surface2)" : "transparent",
                    color: i === dropIdx ? (mention.trigger === "@" ? AT_COLOR : HASH_COLOR) : "var(--text)",
                    borderBottom: i < suggestions.length - 1 ? "1px solid var(--border)" : "none" }}>
                  {mention.trigger}{tag}
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display:"flex", justifyContent:"flex-end", alignItems:"center", gap:10, marginTop:10 }}>
          {saved && <span style={{ fontSize:".7rem", color:"var(--green)", opacity:.8 }}>✓ Uloženo</span>}
          <button onClick={saveNow} disabled={!currentDraft}
            style={{ padding:"6px 16px", borderRadius:8, border:"1px solid var(--border)", background:"var(--surface2)",
              color:"var(--text)", fontSize:".8rem", cursor: currentDraft ? "pointer" : "default", opacity: currentDraft ? 1 : 0.4 }}>
            Uložit
          </button>
        </div>
      </div>

      {/* PAST ENTRIES */}
      {(() => {
        const getText = (s: string) => isHTML(s) ? s.replace(/<[^>]+>/g, " ") : s;
        const past = Object.entries(st.journalNotes || {})
          .filter(([, txt]) => txt.trim())
          .filter(([, txt]) => filteredTerms.size  === 0 || [...filteredTerms].every(t  => getText(txt).toLowerCase().includes(t.toLowerCase())))
          .filter(([, txt]) => filteredAtTags.size === 0 || [...filteredAtTags].every(t => txt.includes("@" + t)))
          .filter(([, txt]) => filteredHashes.size === 0 || [...filteredHashes].every(t => txt.includes("#" + t)))
          .sort(([a],[b]) => b.localeCompare(a));
        if (!past.length) return null;

        const dayKeyCounts: Record<string, number> = {};
        const dayKeyIndex:  Record<string, number> = {};
        past.forEach(([key]) => {
          const base = baseDateKey(key);
          dayKeyIndex[key] = dayKeyCounts[base] ?? 0;
          dayKeyCounts[base] = (dayKeyCounts[base] ?? 0) + 1;
        });
        const grouped: Record<string, [string, string][]> = {};
        past.forEach(([key, txt]) => {
          const m = baseDateKey(key).slice(0, 7);
          if (!grouped[m]) grouped[m] = [];
          grouped[m].push([key, txt]);
        });
        const monthLabel = (ym: string) => new Date(ym + "-15T12:00:00").toLocaleDateString("cs-CZ", { month:"long", year:"numeric" });

        return (
          <div onClick={handleEntriesClick}>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:16, flexWrap:"wrap" }}>
              <div style={{ fontSize:".65rem", fontWeight:700, letterSpacing:".1em", textTransform:"uppercase", color:"var(--text-dim)" }}>Záznamy</div>
              {[...filteredTerms].map(term => {
                const c = termColors.get(term.toLowerCase()) ?? TERM_COLORS[0];
                return (
                  <div key={term} style={{ display:"flex", alignItems:"center", gap:6, background:c+"22", border:`1px solid ${c}`, borderRadius:6, padding:"2px 8px", fontSize:".65rem", color:c, cursor:"pointer" }}
                    onClick={e => { e.stopPropagation(); setFilteredTerms(prev => { const n = new Set(prev); n.delete(term); return n; }); }}>
                    {term} ✕
                  </div>
                );
              })}
              {[...filteredAtTags].map(tag => (
                <div key={"@"+tag} style={{ display:"flex", alignItems:"center", gap:6, background:AT_COLOR+"22", border:`1px solid ${AT_COLOR}`, borderRadius:6, padding:"2px 8px", fontSize:".65rem", color:AT_COLOR, cursor:"pointer" }}
                  onClick={e => { e.stopPropagation(); setFilteredAtTags(prev => { const n = new Set(prev); n.delete(tag); return n; }); }}>
                  @{tag} ✕
                </div>
              ))}
              {[...filteredHashes].map(tag => (
                <div key={"#"+tag} style={{ display:"flex", alignItems:"center", gap:6, background:HASH_COLOR+"22", border:`1px solid ${HASH_COLOR}`, borderRadius:6, padding:"2px 8px", fontSize:".65rem", color:HASH_COLOR, cursor:"pointer" }}
                  onClick={e => { e.stopPropagation(); setFilteredHashes(prev => { const n = new Set(prev); n.delete(tag); return n; }); }}>
                  #{tag} ✕
                </div>
              ))}
            </div>
            {Object.keys(grouped).sort((a,b) => b.localeCompare(a)).map(ym => (
              <div key={ym} style={{ marginBottom:28 }}>
                <div style={{ fontSize:".7rem", fontWeight:700, letterSpacing:".08em", textTransform:"uppercase", color:"var(--text-dim)", opacity:.5, marginBottom:10, paddingBottom:6, borderBottom:"1px solid var(--border)" }}>
                  {monthLabel(ym)}
                </div>
                {grouped[ym].map(([key, txt]) => {
                  const base      = baseDateKey(key);
                  const idx       = dayKeyIndex[key];
                  const total     = dayKeyCounts[base];
                  const isEditing = editingKey === key;
                  return (
                    <div key={key} className="journal-entry-card" style={{ background:"var(--surface)", border:"1px solid var(--border)", borderRadius:12, padding:"14px 18px", marginBottom:10 }}>
                      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
                        <div style={{ fontSize:".65rem", color:"var(--text-dim)" }}>
                          {new Date(base + "T12:00:00").toLocaleDateString("cs-CZ", { weekday:"long", day:"numeric", month:"long", year:"numeric" })}
                        </div>
                        {total > 1 && (
                          <div style={{ fontSize:".58rem", color:"var(--text-dim)", opacity:.6, fontFamily:"'Space Mono',monospace", background:"var(--surface2)", borderRadius:4, padding:"1px 5px" }}>
                            záznam {idx + 1}/{total}
                          </div>
                        )}
                        {!isEditing && (
                          <button className="journal-edit-btn"
                            onClick={e => { e.stopPropagation(); setEditingKey(key); }}
                            style={{ marginLeft:"auto", padding:"2px 8px", borderRadius:5, border:"1px solid var(--border)", background:"var(--surface2)", color:"var(--text-dim)", fontSize:".65rem", cursor:"pointer", opacity:0 }}>
                            upravit
                          </button>
                        )}
                      </div>
                      {isEditing ? (
                        <div onClick={e => e.stopPropagation()}>
                          <FormatBar />
                          <div
                            ref={editEditorRef}
                            contentEditable
                            suppressContentEditableWarning
                            onKeyDown={handleEditKeyDown}
                            className="rich-editor"
                            style={{ ...EDITOR_STYLE, minHeight:260, border:"1px solid var(--gold-dim)" }}
                          />
                          <div style={{ display:"flex", gap:8, marginTop:8, justifyContent:"flex-end" }}>
                            <button onClick={() => setEditingKey(null)}
                              style={{ padding:"4px 12px", borderRadius:6, border:"1px solid var(--border)", background:"transparent", color:"var(--text-dim)", fontSize:".75rem", cursor:"pointer" }}>
                              Zrušit
                            </button>
                            <button onClick={saveEditedEntry}
                              style={{ padding:"4px 12px", borderRadius:6, border:"1px solid var(--gold)", background:"var(--gold-dim)", color:"var(--gold)", fontSize:".75rem", cursor:"pointer" }}>
                              Uložit
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div style={{ fontSize:".88rem", lineHeight:1.7, color:"var(--text)", opacity:.85, whiteSpace: isHTML(txt) ? "normal" : "pre-wrap" }}>
                          {renderEntry(txt)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        );
      })()}
    </div>
  );
}
