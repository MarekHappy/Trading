"use client";
import React from "react";
import { highlightGlossaryTerms } from "../../lib/slovnik-data";

export function KnowledgeBase() {
  return (
    <div style={{ maxWidth:960, margin:"0 auto", padding:"16px 20px" }}>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16 }}>
        {/* ZÁKLADY */}
        <div style={{ background:"var(--surface)", border:"1px solid var(--border)", borderRadius:14, padding:"20px 18px" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:16 }}>
            <span style={{ fontSize:"1.2rem" }}>🟢</span>
            <div style={{ fontSize:"1rem", fontWeight:800, fontFamily:"var(--font-syne)" }}>Základy</div>
          </div>
          <div className="lbl" style={{ marginBottom:10 }}>Koncepty pro začátečníky</div>
          <div style={{ color:"var(--text-dim)", fontSize:".82rem", lineHeight:1.7 }}>
            {highlightGlossaryTerms("Tato sekce bude obsahovat základní pojmy a koncepty obchodování — price action, support/resistance, základy risk managementu a psychologie tradera.")}
          </div>
          <div style={{ marginTop:16, padding:"10px 12px", background:"var(--bg)", borderRadius:8, border:"1px dashed var(--border)", color:"var(--text-dim)", fontSize:".75rem", textAlign:"center" }}>
            Obsah bude doplněn
          </div>
        </div>

        {/* ADVANCED */}
        <div style={{ background:"var(--surface)", border:"1px solid var(--border)", borderRadius:14, padding:"20px 18px" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:16 }}>
            <span style={{ fontSize:"1.2rem" }}>🔵</span>
            <div style={{ fontSize:"1rem", fontWeight:800, fontFamily:"var(--font-syne)" }}>Advanced</div>
          </div>
          <div className="lbl" style={{ marginBottom:10 }}>Pokročilé techniky</div>
          <div style={{ color:"var(--text-dim)", fontSize:".82rem", lineHeight:1.7 }}>
            {highlightGlossaryTerms("Pokročilé strategie, orderflow analýza, market profile, korelace mezi trhy a složitější risk management techniky pro zkušené tradery.")}
          </div>
          <div style={{ marginTop:16, padding:"10px 12px", background:"var(--bg)", borderRadius:8, border:"1px dashed var(--border)", color:"var(--text-dim)", fontSize:".75rem", textAlign:"center" }}>
            Obsah bude doplněn
          </div>
        </div>

        {/* EXPERT */}
        <div style={{ background:"var(--surface)", border:"1px solid var(--border)", borderRadius:14, padding:"20px 18px" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:16 }}>
            <span style={{ fontSize:"1.2rem" }}>🟡</span>
            <div style={{ fontSize:"1rem", fontWeight:800, fontFamily:"var(--font-syne)" }}>Expert</div>
          </div>
          <div className="lbl" style={{ marginBottom:10 }}>Mistrovská úroveň</div>
          <div style={{ color:"var(--text-dim)", fontSize:".82rem", lineHeight:1.7 }}>
            {highlightGlossaryTerms("Institucionální myšlení, portfolio management, mentální modely špičkových traderů a hluboká analýza vlastní edge ve specifických tržních podmínkách.")}
          </div>
          <div style={{ marginTop:16, padding:"10px 12px", background:"var(--bg)", borderRadius:8, border:"1px dashed var(--border)", color:"var(--text-dim)", fontSize:".75rem", textAlign:"center" }}>
            Obsah bude doplněn
          </div>
        </div>
      </div>
    </div>
  );
}
