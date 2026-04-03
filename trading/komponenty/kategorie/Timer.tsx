"use client";
import React, { useState } from "react";
import type { AppState } from "../../lib/typy";

interface TimerProps {
  timerH: number;
  timerM: number;
  timerS: number;
  timerName: string;
  timerSound: string;
  timerRemaining: number | null;
  timerRunning: boolean;
  timerInfoRef: React.MutableRefObject<{ name: string; duration: number } | null>;
  setTimerH: React.Dispatch<React.SetStateAction<number>>;
  setTimerM: React.Dispatch<React.SetStateAction<number>>;
  setTimerS: React.Dispatch<React.SetStateAction<number>>;
  setTimerName: React.Dispatch<React.SetStateAction<string>>;
  setTimerSound: React.Dispatch<React.SetStateAction<string>>;
  timerStart: () => void;
  timerStop: (stopped: string) => void;
  playAlarm: (sound: string) => void;
  stopLoopingAlarm: () => void;
  loopingAlarmActive: boolean;
  ambientActive: boolean;
  startAmbient: () => void;
  stopAmbient: () => void;
  fmtDur: (sec: number) => string;
  st: AppState;
  setSt: React.Dispatch<React.SetStateAction<AppState>>;
  schedSave: (next: AppState) => void;
}

const PRESETS = [
  {label:"1 min", h:0,m:1},  {label:"5 min", h:0,m:5},
  {label:"15 min",h:0,m:15}, {label:"25 min",h:0,m:25},
  {label:"30 min",h:0,m:30}, {label:"45 min",h:0,m:45},
  {label:"1 hod", h:1,m:0},  {label:"2 hod",  h:2,m:0},
];

export function Timer({
  timerH, timerM, timerS, timerName, timerSound,
  timerRemaining, timerRunning, timerInfoRef,
  setTimerH, setTimerM, setTimerS, setTimerName, setTimerSound,
  timerStart, timerStop, playAlarm, stopLoopingAlarm, loopingAlarmActive,
  ambientActive, startAmbient, stopAmbient, fmtDur,
  st, setSt, schedSave,
}: TimerProps) {
  const card: React.CSSProperties = { background:"var(--surface)", border:"1px solid var(--border)", borderRadius:12, padding:"14px 16px" };
  const [historyOpen, setHistoryOpen] = useState(false);

  return (
    <div style={{ maxWidth:640, margin:"0 auto", padding:"24px 20px", display:"flex", flexDirection:"column", gap:12 }}>

      {/* MAIN ROW: nastavení vlevo, název+zvuk vpravo */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>

        {/* LEVÝ SLOUPEC — čas + presety */}
        <div style={{ ...card, display:"flex", flexDirection:"column", gap:10 }}>
          <div className="lbl">Nastavit čas</div>
          <div style={{ display:"flex", gap:8 }}>
            {([["Hod", timerH, setTimerH, 24], ["Min", timerM, setTimerM, 60]] as [string, number, React.Dispatch<React.SetStateAction<number>>, number][]).map(([lbl, val, setter, max]) => (
              <div key={lbl} style={{ flex:1 }}>
                <div style={{ fontSize:".6rem", color:"var(--text-dim)", marginBottom:3 }}>{lbl}</div>
                <select value={val} onChange={e => setter(Number(e.target.value))} disabled={timerRunning}
                  style={{ width:"100%", background:"var(--bg)", border:"1px solid var(--border)", borderRadius:7,
                    color:"var(--text)", padding:"6px 8px", fontSize:".9rem", cursor:"pointer" }}>
                  {Array.from({length:max},(_,i)=>i).map(n => (
                    <option key={n} value={n}>{String(n).padStart(2,"0")}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:4 }}>
            {PRESETS.map(p => (
              <button key={p.label} disabled={timerRunning}
                onClick={() => { setTimerH(p.h); setTimerM(p.m); }}
                style={{ padding:"4px 0", borderRadius:6, border:"1px solid var(--border)", background:"var(--bg)",
                  color:"#38bdf8", fontSize:".65rem", cursor:timerRunning?"not-allowed":"pointer",
                  opacity:timerRunning?.5:1 }}>
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* PRAVÝ SLOUPEC — tlačítko + countdown + název + zvuk */}
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {/* Start / Stop + countdown */}
          <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
            {timerRemaining !== null && (
              <div style={{ ...card, textAlign:"center", padding:"10px 12px" }}>
                <div style={{ fontSize:"2.4rem", fontFamily:"var(--font-inter)", fontWeight:700, letterSpacing:".05em",
                  color: timerRemaining <= 10 ? "#ef4444" : "var(--text)", lineHeight:1 }}>
                  {fmtDur(timerRemaining)}
                </div>
                {timerInfoRef.current?.name && (
                  <div style={{ fontSize:".65rem", color:"var(--text-dim)", marginTop:2 }}>{timerInfoRef.current.name}</div>
                )}
              </div>
            )}
            {!timerRunning ? (
              <button onClick={timerStart}
                style={{ width:"100%", padding:"11px 0", borderRadius:9, border:"none", background:"#38bdf8",
                  color:"#000", fontSize:".9rem", fontWeight:700, cursor:"pointer" }}>
                {timerRemaining !== null ? "⏸ Restartovat" : "▶ Spustit timer"}
              </button>
            ) : (
              <button onClick={() => timerStop(new Date().toLocaleString("cs-CZ"))}
                style={{ width:"100%", padding:"11px 0", borderRadius:9, border:"none", background:"#ef4444",
                  color:"#fff", fontSize:".9rem", fontWeight:700, cursor:"pointer" }}>
                ⏹ Zastavit timer
              </button>
            )}
          </div>

          {/* Název */}
          <div style={{ ...card }}>
            <div className="lbl">Název timeru</div>
            <input value={timerName} onChange={e => setTimerName(e.target.value)}
              onContextMenu={e => e.preventDefault()} placeholder="Timer"
              style={{ width:"100%", background:"var(--bg)", border:"1px solid var(--border)", borderRadius:7,
                color:"var(--text)", padding:"7px 10px", fontSize:".88rem", boxSizing:"border-box" as const }} />
          </div>

          {/* Zvuk */}
          <div style={{ ...card, flex:1 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
              <div className="lbl" style={{ marginBottom:0 }}>Zvuk alarmu</div>
              {loopingAlarmActive ? (
                <button onClick={stopLoopingAlarm}
                  style={{ background:"#ef4444", border:"none", color:"#fff", fontSize:".7rem", cursor:"pointer",
                    padding:"3px 8px", borderRadius:5, fontWeight:700 }}>
                  ■ Vypnout zvuk
                </button>
              ) : (
                <button onClick={() => playAlarm(timerSound)}
                  style={{ background:"none", border:"none", color:"var(--text-dim)", fontSize:".7rem", cursor:"pointer", padding:0 }}>
                  ▷ Test
                </button>
              )}
            </div>
            <div style={{ display:"flex", gap:6 }}>
              {(["Gong","Říčka"] as const).map(s => (
                <button key={s} onClick={() => setTimerSound(s)}
                  style={{ flex:1, padding:"5px 0", borderRadius:7, border:"1px solid",
                    borderColor: timerSound===s ? "#38bdf8" : "var(--border)",
                    background: timerSound===s ? "rgba(56,189,248,.1)" : "var(--bg)",
                    color: timerSound===s ? "#38bdf8" : "var(--text-dim)",
                    fontSize:".7rem", cursor:"pointer" }}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* AMBIENT ZVUK */}
      <div style={{ ...card, display:"flex", alignItems:"center", justifyContent:"space-between", gap:12 }}>
        <div>
          <div className="lbl" style={{ marginBottom:2 }}>Ambient zvuk — Říčka</div>
          <div style={{ fontSize:".65rem", color:"var(--text-dim)" }}>Hraje ve smyčce dokud ji ručně nevypneš</div>
        </div>
        {ambientActive ? (
          <button onClick={stopAmbient}
            style={{ flexShrink:0, padding:"7px 14px", borderRadius:8, border:"none", background:"#ef4444",
              color:"#fff", fontSize:".78rem", fontWeight:700, cursor:"pointer" }}>
            ■ Vypnout
          </button>
        ) : (
          <button onClick={startAmbient}
            style={{ flexShrink:0, padding:"7px 14px", borderRadius:8, border:"1px solid rgba(56,189,248,.3)", background:"rgba(56,189,248,.15)",
              color:"#38bdf8", fontSize:".78rem", fontWeight:700, cursor:"pointer" }}>
            ▶ Pustit říčku
          </button>
        )}
      </div>

      {/* HISTORY */}
      {(st.timerHistory||[]).length > 0 && (
        <div style={{ ...card }}>
          <button onClick={() => setHistoryOpen(v => !v)}
            style={{ background:"none", border:"none", cursor:"pointer", padding:0, display:"flex", alignItems:"center", gap:6, width:"100%" }}>
            <span className="lbl" style={{ margin:0 }}>Historie timerů</span>
            <span style={{ color:"var(--text-dim)", fontSize:".75rem", marginLeft:"auto" }}>{(st.timerHistory||[]).length} záznamů</span>
            <span style={{ color:"var(--text-dim)", fontSize:".75rem", marginLeft:4 }}>{historyOpen ? "▲" : "▼"}</span>
          </button>
          {historyOpen && <div style={{ overflowX:"auto", marginTop:10 }}>
            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:".75rem" }}>
              <thead>
                <tr style={{ color:"var(--text-dim)", borderBottom:"1px solid var(--border)" }}>
                  {["#","Název","Délka","Spuštěn","Zastaven",""].map(h => (
                    <th key={h} style={{ textAlign:"left", padding:"3px 6px", fontWeight:600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(st.timerHistory||[]).map((row,i) => (
                  <tr key={row.id} style={{ borderBottom:"1px solid rgba(255,255,255,.05)" }}>
                    <td style={{ padding:"5px 6px", color:"var(--text-dim)" }}>{i+1}</td>
                    <td style={{ padding:"5px 6px" }}>{row.name}</td>
                    <td style={{ padding:"5px 6px", color:"#38bdf8", fontFamily:"var(--font-inter)" }}>{fmtDur(row.duration)}</td>
                    <td style={{ padding:"5px 6px", color:"var(--text-dim)" }}>{row.started}</td>
                    <td style={{ padding:"5px 6px", color: row.stopped ? "var(--text-dim)" : "#f59e0b" }}>{row.stopped || "—"}</td>
                    <td style={{ padding:"5px 6px" }}>
                      <button onClick={() => setSt(prev => { const next = { ...prev, timerHistory: (prev.timerHistory||[]).filter(r => r.id !== row.id) }; schedSave(next); return next; })}
                        style={{ background:"none", border:"none", color:"var(--text-dim)", cursor:"pointer", fontSize:".8rem" }}>×</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>}
        </div>
      )}
    </div>
  );
}
