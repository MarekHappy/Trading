"use client";
import React from "react";
import type { Habit, EditForm } from "../lib/typy";

export interface HabitCardProps {
  h: Habit; colCls: string;
  isDone: boolean; isRep: boolean; repCnt: number; pct: number; unitLbl: string;
  isReadonly: boolean; isBeingEdited: boolean; isHighlighted: boolean;
  editForm: EditForm | null;
  showXp: boolean;
  onCardMouseDown: (e: React.MouseEvent, id: string) => void;
  onCardContextMenu: (e: React.MouseEvent, id: string) => void;
  toggleHabit: (id: string) => void; repAdd: (id: string) => void; repReset: (id: string) => void;
  onHistoryToggle?: (id: string) => void;
  onIconClick: (id: string, x: number, y: number) => void;
  onShowCalendar: (id: string) => void;
  deactivateHabit: (id: string) => void;
  setEditForm: React.Dispatch<React.SetStateAction<EditForm | null>>;
  saveEdit: () => void;
}

export const KartaNavyku = React.memo(function KartaNavyku({
  h, isDone, isRep, repCnt, pct, unitLbl,
  isReadonly, isBeingEdited, isHighlighted, editForm, showXp,
  onCardMouseDown, onCardContextMenu, toggleHabit, repAdd, repReset,
  onHistoryToggle,
  onIconClick, onShowCalendar,
  deactivateHabit, setEditForm, saveEdit,
}: HabitCardProps) {
  const kDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") saveEdit();
    if (e.key === "Escape") setEditForm(null);
  };

  return (
    <div
      className={`habit-card draggable${isDone?" done":""}${isRep?" repeatable":""}${isBeingEdited?" editing":""}${isHighlighted?" highlighted":""}`}
      data-id={h.id}
      data-col={h.colId}
      onMouseDown={isBeingEdited ? undefined : e => onCardMouseDown(e, h.id)}
      onContextMenu={isReadonly ? undefined : e => onCardContextMenu(e, h.id)}
      style={{ cursor: isBeingEdited ? "default" : "grab" }}
    >
      {isBeingEdited && editForm ? (
        <div
          className="habit-card-edit"
        >
          {/* řádek 1: ikona + název + smazat */}
          <div className="habit-card-inner" style={{ paddingBottom: 0 }}>
            <div className="h-icon" style={{ cursor:"default" }}>
              <span>{h.icon}</span>
            </div>
            <div className="h-info">
              <input
                autoFocus
                className="h-name-input"
                value={editForm.name}
                onChange={e => setEditForm(f => f ? { ...f, name: e.target.value } : f)}
                onKeyDown={kDown}
                onClick={e => e.stopPropagation()}
                onMouseDown={e => e.stopPropagation()}
              />
            </div>
            <div className="h-actions">
              <div
                title="Odebrat položku"
                onMouseDown={e => { e.preventDefault(); e.stopPropagation(); }}
                onClick={e => { e.stopPropagation(); deactivateHabit(editForm.habitId); setEditForm(null); }}
                style={{ width:22, height:22, borderRadius:6, display:"flex", alignItems:"center", justifyContent:"center",
                  cursor:"pointer", fontSize:".75rem", color:"#e53e3e",
                  background:"rgba(229,62,62,.12)", border:"1px solid rgba(229,62,62,.3)", flexShrink:0 }}
              >🗑</div>
              <div style={{ width:24, height:20, flexShrink:0 }} />
            </div>
          </div>
          {/* řádek 2: XP */}
          <div className="h-edit-row2">
            <label className="h-edit-label">
              XP
              <div className="h-spin" onMouseDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
                <button className="h-spin-btn" onMouseDown={e => { e.preventDefault(); e.stopPropagation(); }} onClick={e => { e.stopPropagation(); setEditForm(f => f ? { ...f, xp: Math.max(0, f.xp - 5) } : f); }}>−</button>
                <input type="number" min={0} max={95} step={5} className="h-edit-num" style={{ width: 20 }} value={editForm.xp} onChange={e => setEditForm(f => f ? { ...f, xp: Math.max(0, Math.min(95, Number(e.target.value))) } : f)} onKeyDown={kDown} onClick={e => e.stopPropagation()} onMouseDown={e => e.stopPropagation()} />
                <button className="h-spin-btn" onMouseDown={e => { e.preventDefault(); e.stopPropagation(); }} onClick={e => { e.stopPropagation(); setEditForm(f => f ? { ...f, xp: Math.min(95, f.xp + 5) } : f); }}>+</button>
              </div>
            </label>
          </div>
          {/* řádek 3: Opakování */}
          <div className="h-edit-row2" style={{ marginTop: 5 }}>
            <label className="h-edit-label" style={{ cursor:"pointer" }}>
              Opakování
              <input
                type="checkbox"
                checked={editForm.repeat}
                onChange={e => setEditForm(f => f ? { ...f, repeat: e.target.checked } : f)}
                onClick={e => e.stopPropagation()}
                onMouseDown={e => e.stopPropagation()}
                style={{ cursor:"pointer" }}
              />
            </label>
            <div className="h-spin" style={{ visibility: editForm.repeat ? "visible" : "hidden" }} onMouseDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
              <button className="h-spin-btn" onMouseDown={e => { e.preventDefault(); e.stopPropagation(); }} onClick={e => { e.stopPropagation(); setEditForm(f => f ? { ...f, repeatTarget: Math.max(1, f.repeatTarget - 1) } : f); }}>−</button>
              <input type="number" min={1} max={9} step={1} className="h-edit-num" style={{ width: 13 }} value={editForm.repeatTarget} onChange={e => setEditForm(f => f ? { ...f, repeatTarget: Math.max(1, Number(e.target.value)) } : f)} onKeyDown={kDown} onClick={e => e.stopPropagation()} onMouseDown={e => e.stopPropagation()} />
              <span className="h-spin-unit">×</span>
              <button className="h-spin-btn" onMouseDown={e => { e.preventDefault(); e.stopPropagation(); }} onClick={e => { e.stopPropagation(); setEditForm(f => f ? { ...f, repeatTarget: Math.min(9, f.repeatTarget + 1) } : f); }}>+</button>
            </div>
          </div>
          {/* řádek 4: URL odkaz */}
          <div className="h-edit-row2" style={{ marginTop: 5 }}>
            <label className="h-edit-label" style={{ width: "100%", gap: 6 }}>
              🔗
              <input
                type="url"
                placeholder="https://…"
                className="h-name-input"
                style={{ fontSize: ".72rem", fontWeight: 400 }}
                value={editForm.url}
                onChange={e => setEditForm(f => f ? { ...f, url: e.target.value } : f)}
                onKeyDown={kDown}
                onClick={e => e.stopPropagation()}
                onMouseDown={e => e.stopPropagation()}
              />
            </label>
          </div>
          {/* řádek 3: tlačítka Uložit / Zrušit */}
          <div className="h-edit-actions">
            <button
              onMouseDown={e => e.stopPropagation()}
              onClick={e => { e.stopPropagation(); setEditForm(null); }}
              className="h-edit-cancel"
            >Zrušit</button>
            <button
              onMouseDown={e => e.stopPropagation()}
              onClick={e => { e.stopPropagation(); saveEdit(); }}
              className="h-edit-save"
            >Uložit</button>
          </div>
        </div>
      ) : (
        <div
          className="habit-card-inner"
          onClick={isBeingEdited ? undefined : onHistoryToggle ? () => onHistoryToggle(h.id) : isReadonly ? undefined : () => isRep ? (isDone ? repReset(h.id) : repAdd(h.id)) : toggleHabit(h.id)}
        >
          <div
            className="h-icon"
            style={{ cursor: isReadonly ? "default" : "pointer" }}
            onClick={isReadonly ? undefined : e => {
              e.stopPropagation();
              const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
              const pw = 300, ph = 280;
              let x = rect.left, y = rect.bottom + 4;
              if (x + pw > window.innerWidth) x = window.innerWidth - pw - 8;
              if (y + ph > window.innerHeight) y = rect.top - ph - 4;
              onIconClick(h.id, x, y);
            }}
          >
            <span className="h-icon-clickable">{h.icon}</span>
            {isRep && repCnt > 0 && <span className="rep-badge">{repCnt}</span>}
          </div>
          <div className="h-info">
            <div className="h-name">{h.name}</div>
            {!isRep && showXp && <div className="h-xp">+{h.xp} XP</div>}
            {isRep && (
              <div className="rep-progress">
                <div className="rep-bar-bg"><div className="rep-bar-fill" style={{ width: pct+"%" }} /></div>
                <div className="rep-nums"><span>{repCnt}</span> / {h.repeatTarget}{unitLbl}</div>
              </div>
            )}
          </div>
          <div className="h-actions">
            <div className="checkmark" onClick={onHistoryToggle ? e => { e.stopPropagation(); onHistoryToggle(h.id); } : isReadonly ? undefined : e => { e.stopPropagation(); if(isRep) { isDone ? repReset(h.id) : repAdd(h.id); } else toggleHabit(h.id); }}>
              {isDone ? "✓" : ""}
            </div>
            <div className="cal-btn" title="Historie" onClick={e => { e.stopPropagation(); onShowCalendar(h.id); }}>📅</div>
            {h.url && (
              <a
                href={h.url}
                target="_blank"
                rel="noopener noreferrer"
                title={h.url}
                className="cal-btn"
                style={{ textDecoration: "none" }}
                onClick={e => e.stopPropagation()}
                onMouseDown={e => e.stopPropagation()}
              >🔗</a>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
