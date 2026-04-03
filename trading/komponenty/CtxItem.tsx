"use client";
import React, { useState } from "react";

export function CtxItem({ icon, label, onClick, danger, disabled }: {
  icon: string; label: string; onClick: () => void; danger?: boolean; disabled?: boolean;
}) {
  const [hover, setHover] = useState(false);
  return (
    <div
      style={{
        display:"flex", alignItems:"center", gap:10, padding:"8px 14px", borderRadius:7,
        cursor: disabled ? "default" : "pointer", fontSize:".76rem", fontWeight:600, whiteSpace:"nowrap",
        color: disabled ? "var(--border)" : danger ? "#f87171" : hover ? "var(--gold)" : "var(--text-dim)",
        background: hover && !disabled ? (danger ? "rgba(248,113,113,.08)" : "rgba(200,168,75,.08)") : "transparent",
        transition:"all .12s", opacity: disabled ? .4 : 1,
      }}
      onMouseEnter={() => !disabled && setHover(true)}
      onMouseLeave={() => setHover(false)}
      onMouseDown={e => { if (disabled) return; e.preventDefault(); e.stopPropagation(); onClick(); }}
    >
      <span style={{ fontSize:"1rem" }}>{icon}</span>
      <span>{label}</span>
    </div>
  );
}
