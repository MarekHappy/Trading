"use client";
import React from "react";
import type { AppState, Habit, EditForm, CtxMenu } from "../../lib/typy";
import { getActiveHabits, offsetToDate, allColMeta as allColMetaFn } from "../../lib/pomocne";
import { EMOJI_DB, PANEL_COLORS } from "../../lib/konstanty";
import { KartaNavyku as HabitCard } from "../KartaNavyku";

interface NavykyProps {
  st: AppState;
  setSt: React.Dispatch<React.SetStateAction<AppState>>;
  orderedCols: Array<{ id: string; title: string; icon: string; cls: string; subtitle: string; color?: string }>;
  habitMap: Map<string, Habit>;
  todayDone: string[];
  todayCount: Record<string, number>;
  viewOffset: number;
  isReadonly: boolean;
  showXp: boolean;
  highlightHabitId: string | null;
  editForm: EditForm | null;
  setEditForm: React.Dispatch<React.SetStateAction<EditForm | null>>;
  addForm: { colId: string; name: string; icon: string; emojiOpen: boolean; emojiCat: number } | null;
  setAddForm: React.Dispatch<React.SetStateAction<{ colId: string; name: string; icon: string; emojiOpen: boolean; emojiCat: number } | null>>;
  colRenameId: string | null;
  setColRenameId: React.Dispatch<React.SetStateAction<string | null>>;
  colRenameVal: string;
  setColRenameVal: React.Dispatch<React.SetStateAction<string>>;
  colRenameRef: React.RefObject<HTMLInputElement | null>;
  pendingNewColId: string | null;
  setPendingNewColId: React.Dispatch<React.SetStateAction<string | null>>;
  floatPicker: { colId: string; x: number; y: number; cat: number } | null;
  setFloatPicker: React.Dispatch<React.SetStateAction<{ colId: string; x: number; y: number; cat: number } | null>>;
  viewOffsetRef: React.MutableRefObject<number>;
  blockNextContextMenuRef: React.MutableRefObject<boolean>;
  historyEditWarnedRef: React.MutableRefObject<boolean>;
  onCardMouseDown: (e: React.MouseEvent, id: string) => void;
  onCardContextMenu: (e: React.MouseEvent, id: string) => void;
  toggleHabit: (id: string) => void;
  repAdd: (id: string) => void;
  repReset: (id: string) => void;
  deactivateHabit: (id: string) => void;
  saveEdit: () => void;
  saveNewHabit: (keepOpen?: boolean) => void;
  onIconClick: (id: string, x: number, y: number) => void;
  onShowCalendar: (id: string) => void;
  toggleHabitHistory: (habitId: string, dateStr: string) => void;
  onColHeaderMouseDown: (e: React.MouseEvent, colId: string) => void;
  onColContextMenu: (e: React.MouseEvent, colId: string) => void;
  saveColRename: () => void;
  deleteCustomPanel: (colId: string) => void;
  setConfirmDialog: React.Dispatch<React.SetStateAction<{ message: string; onConfirm: () => void; x: number; y: number; confirmLabel?: string } | null>>;
  setFloatColorPicker: React.Dispatch<React.SetStateAction<{ colId: string; x: number; y: number } | null>>;
  setCtxMenu: React.Dispatch<React.SetStateAction<CtxMenu | null>>;
  schedSave: (next: AppState) => void;
  showToast: (title: string, body: string) => void;
}

export function Navyky({
  st, setSt, orderedCols, habitMap, todayDone, todayCount,
  viewOffset, isReadonly, showXp, highlightHabitId,
  editForm, setEditForm,
  addForm, setAddForm,
  colRenameId, setColRenameId, colRenameVal, setColRenameVal, colRenameRef,
  pendingNewColId, setPendingNewColId,
  floatPicker, setFloatPicker,
  viewOffsetRef, blockNextContextMenuRef, historyEditWarnedRef,
  onCardMouseDown, onCardContextMenu,
  toggleHabit, repAdd, repReset, deactivateHabit,
  saveEdit, saveNewHabit,
  onIconClick, onShowCalendar, toggleHabitHistory,
  onColHeaderMouseDown, onColContextMenu,
  saveColRename, deleteCustomPanel,
  setConfirmDialog, setFloatColorPicker, setCtxMenu,
  schedSave, showToast,
}: NavykyProps) {

  // ===== RENDER COLUMNS =====
  const renderColumns = () => {
    const snap = viewOffset !== 0 ? (st.dailySnaps?.[offsetToDate(viewOffset)] ?? null) : null;
    const done   = snap ? snap.done  : todayDone;
    const counts = snap ? snap.count : todayCount;
    const snapActiveIds = snap?.activeIds ?? null;
    const snapActiveSet = snapActiveIds ? new Set(snapActiveIds) : null;

    return orderedCols.map((col, colIdx) => {
      const allColHabits = getActiveHabits(col.id, st, habitMap);
      const habits = snapActiveSet ? allColHabits.filter(h => snapActiveSet!.has(h.id)) : allColHabits;
      // Skryj sloupec pouze pokud v něm originally žádné habity nebyly
      if (snapActiveSet && allColHabits.length > 0 && !allColHabits.some(h => snapActiveSet!.has(h.id))) return null;
      let colDone = 0;
      for (const h of habits) {
        if (h.repeat && (h.repeatTarget||1) > 1) { if ((counts[h.id]||0) >= (h.repeatTarget||1)) colDone++; }
        else if (done.includes(h.id)) colDone++;
      }
      const colPct = habits.length ? Math.round((colDone / habits.length) * 100) : 0;
      const colName = st.colNames[col.id];
      const isRenamingThis = colRenameId === col.id;

      return (
        <div key={col.id} className={`col ${col.cls}`} data-colid={col.id}
          style={(() => { const c = (col as { color?: string }).color || (st.colNames[col.id] as { color?: string } | undefined)?.color; return c ? { "--panel-color": c } as React.CSSProperties : undefined; })()}>
          <span className="col-num">{colIdx + 1}</span>
          {/* COL HEADER — drag on mousedown, click on title to rename, right-click for color */}
          <div
            className="col-header"
            style={{ cursor: "grab", userSelect: "none" }}
            onMouseDown={e => onColHeaderMouseDown(e, col.id)}
            onContextMenu={isReadonly ? undefined : e => {
              e.preventDefault(); e.stopPropagation();
              if (blockNextContextMenuRef.current) { blockNextContextMenuRef.current = false; return; }
              const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
              setFloatColorPicker({ colId: col.id, x: rect.left, y: rect.bottom + 4 });
            }}
          >
            <div
              className="col-icon"
              title="Změnit ikonu"
              style={{ cursor: isReadonly ? "default" : "pointer" }}
              onMouseDown={isReadonly ? undefined : e => {
                e.stopPropagation();
                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                const pw = 300, ph = 280;
                let x = rect.left, y = rect.bottom + 4;
                if (x + pw > window.innerWidth)  x = window.innerWidth  - pw - 8;
                if (y + ph > window.innerHeight) y = rect.top - ph - 4;
                // toggle
                if (floatPicker?.colId === col.id) { setFloatPicker(null); return; }
                setFloatPicker({ colId: col.id, x, y, cat: -1 });
              }}
            >{colName?.icon || col.icon}</div>
            <div className="col-title-wrap">
              {isRenamingThis ? (
                <input
                  ref={colRenameRef}
                  value={colRenameVal}
                  onChange={e => setColRenameVal(e.target.value)}
                  onBlur={() => {
                    // Klik mimo = vždy zrušit (uložení jen přes Enter)
                    if (pendingNewColId === col.id) {
                      setSt(prev => ({
                        ...prev,
                        customCols: prev.customCols.filter(c => c.id !== col.id),
                        colPositions: prev.colPositions.filter(p => p !== col.id),
                      }));
                      setPendingNewColId(null);
                    }
                    setColRenameId(null);
                  }}
                  onKeyDown={e => {
                    if (e.key === "Enter") saveColRename();
                    if (e.key === "Escape") {
                      if (pendingNewColId === col.id) {
                        setSt(prev => ({
                          ...prev,
                          customCols: prev.customCols.filter(c => c.id !== col.id),
                          colPositions: prev.colPositions.filter(p => p !== col.id),
                        }));
                        setPendingNewColId(null);
                      }
                      setColRenameId(null);
                    }
                  }}
                  onClick={e => e.stopPropagation()}
                  onMouseDown={e => e.stopPropagation()}
                  onContextMenu={e => {
                    e.preventDefault();
                    if (pendingNewColId === col.id) {
                      setSt(prev => ({
                        ...prev,
                        customCols: prev.customCols.filter(c => c.id !== col.id),
                        colPositions: prev.colPositions.filter(p => p !== col.id),
                      }));
                      setPendingNewColId(null);
                    }
                    setColRenameId(null);
                  }}
                  style={{ background:"transparent", border:"none", outline:"none",
                    color:"inherit", fontFamily:"inherit", fontWeight:800, fontSize:".78rem",
                    letterSpacing:".07em", textTransform:"uppercase", padding:0, width:130 }}
                />
              ) : (
                <span
                  className="col-title"
                  style={{ cursor: isReadonly ? "default" : "grab" }}
                  onClick={isReadonly ? undefined : e => { e.stopPropagation(); const cur = (st.colNames[col.id] as { title?: string } | undefined)?.title || col.title || ""; setColRenameVal(cur); setColRenameId(col.id); }}
                >{colName?.title || col.title}</span>
              )}
              <span className="col-count">{colDone}/{habits.length}</span>
            </div>
            {!isReadonly && isRenamingThis && (
              <div
                title="Smazat panel"
                onMouseDown={e => { e.preventDefault(); e.stopPropagation(); }}
                onClick={e => {
                  e.stopPropagation();
                  const cnt = habits.length;
                  if (cnt > 0) {
                    setConfirmDialog({ message: `Panel obsahuje ${cnt} ${cnt===1?"položku":cnt<5?"položky":"položek"}. Opravdu smazat?`, onConfirm: () => { setColRenameId(null); deleteCustomPanel(col.id); }, x: e.clientX, y: e.clientY });
                  } else { setColRenameId(null); deleteCustomPanel(col.id); }
                }}
                style={{ width:22, height:22, borderRadius:6, display:"flex", alignItems:"center", justifyContent:"center",
                  cursor:"pointer", fontSize:".75rem", color:"#e53e3e",
                  background:"rgba(229,62,62,.12)", border:"1px solid rgba(229,62,62,.3)",
                  flexShrink:0, transition:"all .12s" }}
              >🗑</div>
            )}
            {!isReadonly && (
              <div className="col-add-btn" title="Přidat zvyk"
                onMouseDown={e => e.stopPropagation()}
                onClick={e => { e.stopPropagation(); setAddForm(prev => prev?.colId === col.id ? null : { colId: col.id, name: "", icon: "⭐", emojiOpen: false, emojiCat: 0 }); }}
              >+</div>
            )}
          </div>

          {/* PROGRESS */}
          <div className="col-prog">
            <div className="col-prog-bg"><div className="col-prog-fill" style={{ width: colPct+"%" }} /></div>
            <span className="col-prog-nums">{colDone}/{habits.length}</span>
          </div>

          {/* HABITS */}
          <div className="col-habits" data-col={col.id}>
            {/* ADD FORM */}
            {addForm?.colId === col.id && (
              <div className="inline-edit-form open" onClick={e => e.stopPropagation()} onMouseDown={e => e.stopPropagation()}>
                <div className="zvyk-form">
                  <div className="form-row" style={{ alignItems:"center" }}>
                    <button
                      style={{ width:38, height:38, borderRadius:8, background:"var(--surface)", border:"1px solid var(--border)", fontSize:"1.1rem", cursor:"pointer", flexShrink:0 }}
                      onClick={() => setAddForm(f => f ? { ...f, emojiOpen: !f.emojiOpen } : f)}
                    >{addForm.icon}</button>
                    <input className="form-input" value={addForm.name} autoFocus
                      onChange={e => setAddForm(f => f ? { ...f, name: e.target.value } : f)}
                      placeholder="Název položky"
                      onContextMenu={e => e.preventDefault()}
                      onKeyDown={e => { if (e.key === "Enter") saveNewHabit(true); if (e.key === "Escape") setAddForm(null); }}
                    />
                  </div>
                  {addForm.emojiOpen && (
                    <div style={{ background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:10, padding:10, marginBottom:8 }}>
                      <div style={{ display:"flex", gap:4, marginBottom:6, overflowX:"auto" }}>
                        {EMOJI_DB.map((cat, i) => (
                          <button key={cat.cat}
                            style={{ padding:"2px 8px", borderRadius:10, fontSize:".6rem", cursor:"pointer", border:"1px solid",
                              borderColor: addForm.emojiCat===i ? "var(--gold)" : "var(--border)",
                              background: addForm.emojiCat===i ? "rgba(200,168,75,.1)" : "var(--bg)",
                              color: addForm.emojiCat===i ? "var(--gold)" : "var(--text-dim)", whiteSpace:"nowrap" }}
                            onClick={() => setAddForm(f => f ? { ...f, emojiCat: i } : f)}
                          >{cat.cat}</button>
                        ))}
                      </div>
                      <div style={{ display:"flex", flexWrap:"wrap", gap:4, maxHeight:140, overflowY:"auto" }}>
                        {EMOJI_DB[addForm.emojiCat].emojis.map(em => (
                          <button key={em}
                            style={{ width:32, height:32, borderRadius:6, border:"1px solid",
                              borderColor: addForm.icon===em ? "var(--gold)" : "transparent",
                              background: addForm.icon===em ? "rgba(200,168,75,.15)" : "transparent",
                              fontSize:"1.1rem", cursor:"pointer" }}
                            onClick={() => setAddForm(f => f ? { ...f, icon: em, emojiOpen: false } : f)}
                          >{em}</button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="form-btns">
                    <button className="form-btn cancel" onClick={() => setAddForm(null)}>Zrušit</button>
                    <button className="form-btn save" onClick={() => saveNewHabit(false)}>Přidat</button>
                  </div>
                </div>
              </div>
            )}
            {habits.map(h => {
              const isRep         = !!(h.repeat && (h.repeatTarget||1) > 1);
              const repCnt        = isRep ? (counts[h.id]||0) : 0;
              const isDone        = isRep ? repCnt >= (h.repeatTarget||1) : done.includes(h.id);
              const pct           = isRep ? Math.min(100, Math.round((repCnt/(h.repeatTarget||1))*100)) : 0;
              const unitLbl       = h.repeatUnit || "×";
              const isBeingEdited = editForm?.habitId === h.id;
              return (
                <HabitCard
                  key={h.id}
                  h={h} colCls={col.cls}
                  isDone={isDone} isRep={isRep} repCnt={repCnt} pct={pct} unitLbl={unitLbl}
                  isReadonly={isReadonly} isBeingEdited={isBeingEdited} isHighlighted={highlightHabitId === h.id}
                  editForm={isBeingEdited ? editForm : null}
                  showXp={showXp}
                  onCardMouseDown={onCardMouseDown} onCardContextMenu={onCardContextMenu}
                  toggleHabit={toggleHabit} repAdd={repAdd} repReset={repReset}
                  onHistoryToggle={isReadonly ? id => toggleHabitHistory(id, offsetToDate(viewOffset)) : undefined}
                  onIconClick={onIconClick} onShowCalendar={onShowCalendar}
                  deactivateHabit={deactivateHabit} setEditForm={setEditForm} saveEdit={saveEdit}
                />
              );
            })}
          </div>
        </div>
      );
    });
  };

  return (
    <div
      className="canvas-viewport"
      onMouseDown={e => {
        if (e.button !== 0) return;
        const target = e.target as HTMLElement;
        if (target.closest(".col")) return;
        const vp = e.currentTarget as HTMLElement;
        const startX = e.clientX, startY = e.clientY;
        const scrollX = vp.scrollLeft, scrollY = vp.scrollTop;
        let moved = false;
        const onMove = (ev: MouseEvent) => {
          const dx = ev.clientX - startX, dy = ev.clientY - startY;
          if (!moved && Math.sqrt(dx*dx+dy*dy) < 4) return;
          moved = true;
          vp.classList.add("panning");
          vp.scrollLeft = scrollX - dx;
          vp.scrollTop  = scrollY - dy;
        };
        const onUp = () => {
          document.removeEventListener("mousemove", onMove);
          document.removeEventListener("mouseup", onUp);
          vp.classList.remove("panning");
        };
        document.addEventListener("mousemove", onMove);
        document.addEventListener("mouseup", onUp);
        e.preventDefault();
      }}
      onContextMenu={isReadonly ? undefined : e => {
        const target = e.target as HTMLElement;
        if (target.closest(".col")) return;
        e.preventDefault();
        // Blokovat, pokud pravý klik přerušil aktivní přejmenování/zakládání
        if (blockNextContextMenuRef.current) { blockNextContextMenuRef.current = false; return; }
        if (orderedCols.length >= 6) {
          showToast("Maximální počet panelů", "Nelze přidat více než 6 panelů najednou.");
          return;
        }
        // Zjisti pozici vložení podle X souřadnice
        const cols = Array.from(document.querySelectorAll<HTMLElement>("#te-columns-wrap .col"));
        let insertIndex = orderedCols.length;
        for (let i = 0; i < cols.length; i++) {
          const rect = cols[i].getBoundingClientRect();
          if (e.clientX < rect.left + rect.width / 2) { insertIndex = i; break; }
        }
        // Okamžitě vlož panel na místo
        const id = `ccol_${Date.now()}`;
        setSt(prev => {
          const customCols = [...(prev.customCols || []), { id, title: "Nový panel", icon: "⭐", color: PANEL_COLORS[0] }];
          const positions = [...(prev.colPositions || allColMetaFn(prev).map(c => c.id))];
          positions.splice(insertIndex, 0, id);
          return { ...prev, customCols, colPositions: positions };
        });
        // Spusť přejmenování přímo na panelu
        setPendingNewColId(id);
        setColRenameId(id);
        setColRenameVal("");
      }}
    >
      <div id="te-columns-wrap" className={`columns-wrap${isReadonly?" readonly":""}`}>
        {renderColumns()}
      </div>
    </div>
  );
}
