"use client";
import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo, useTransition } from "react";
import * as LucideIcons from "lucide-react";
import type { LucideIcon } from "lucide-react";

// ── Lucide ikony – PascalCase → kebab-case
const _toLucideKebab = (s: string) =>
  s.replace(/([A-Z])/g, (_, c, i) => (i > 0 ? "-" : "") + c.toLowerCase())
   .replace(/([a-z])(\d)/g, "$1-$2");
const LUCIDE_MAP: Record<string, LucideIcon> = Object.fromEntries(
  Object.entries(LucideIcons)
    .filter(([k]) => /^[A-Z]/.test(k) && k !== "Icon" && !k.endsWith("Icon"))
    .map(([k, v]) => [_toLucideKebab(k), v as LucideIcon])
);
function renderNavIcon(icon: string, size = 15) {
  const Comp = LUCIDE_MAP[icon];
  if (Comp) return <Comp size={size} strokeWidth={1.5} style={{ flexShrink: 0 }} />;
  return <>{icon}</>;
}

// ===== IMPORTY =====
import type { AppState, Habit, Level, LogEntry, DailySnap, CtxMenu, EditForm } from "@/trading/lib/typy";
import {
  TIER_DEFS, SUB_NAMES, SUB_KEYS, SUB_COLORS, LEVELS, STATS_CFG,
  PANEL_COLORS, DEFAULT_COL_META, DEFAULT_NAV, EMOJI_DB,
  QUEST_LIBRARY, DEFAULT_ACTIVE, ACHIEVEMENTS, CZ_DAYS, CZ_MONTHS_GEN, CZ_MONTHS,
} from "@/trading/lib/konstanty";
import type { DefaultNavId } from "@/trading/lib/konstanty";
import { defaultState, loadState, todayStr, offsetToDate, allColMeta, buildHabitMap, getActiveHabits, getAllActiveHabits, recalcFromHist, getLvl } from "@/trading/lib/pomocne";
import { CtxItem } from "@/trading/komponenty/CtxItem";

// ===== IMPORTY FÁZE 2 =====
import { useTimer } from "@/trading/hooks/useTimer";
import { KnowledgeBase } from "@/trading/komponenty/kategorie/KnowledgeBase";
import { Slovnik } from "@/trading/komponenty/kategorie/Slovnik";
import { CoJeNoveho, TRADING_CL_VERSION } from "@/trading/komponenty/kategorie/CoJeNoveho";
import { WORKFLOWY_CL_VERSION } from "@/trading/komponenty/kategorie/WorkflowyChangelog";
import { Prehled } from "@/trading/komponenty/kategorie/Prehled";
import { Denik } from "@/trading/komponenty/kategorie/Denik";
import { QaA } from "@/trading/komponenty/kategorie/QaA";
import { Timer } from "@/trading/komponenty/kategorie/Timer";
import { Navyky } from "@/trading/komponenty/kategorie/Navyky";
import { Workflowy } from "@/trading/komponenty/kategorie/Workflowy";
import { useFirebaseSync } from "@/trading/hooks/useFirebaseSync";

// ===== LUCIDE ICON PICKER DATABASE =====
const NAV_LUCIDE_DB = [
  { cat: "Lidé",     icons: ["user","users","user-plus","user-check","heart","heart-handshake","message-circle","message-square","phone","send","mail","at-sign"] },
  { cat: "Oblíbené", icons: ["star","bookmark","award","trophy","crown","gem","gift","flag","tag","sparkles","lightbulb","zap"] },
  { cat: "Obsah",    icons: ["file-text","book-open","library","book-marked","notebook-pen","sticky-note","list","list-checks","pencil","pen-line","align-left","hash"] },
  { cat: "Data",     icons: ["trending-up","trending-down","bar-chart-2","bar-chart-3","line-chart","pie-chart","activity","target","filter","layers","network","git-branch"] },
  { cat: "Čas",      icons: ["timer","clock","calendar","alarm-clock","hourglass","repeat-2","shuffle","refresh-cw","rotate-ccw","play","pause","video"] },
  { cat: "Příroda",  icons: ["sun","moon","flame","waves","cloud","cloud-rain","wind","droplets","leaf","tree-pine","globe","map-pin"] },
  { cat: "Tech",     icons: ["cpu","code","terminal","monitor","laptop","smartphone","wifi","camera","mic","brain","bug","wrench"] },
  { cat: "Byznys",   icons: ["briefcase","dollar-sign","credit-card","shopping-bag","package","shield","lock","key","building-2","plane","rocket","compass"] },
];

// ===== DEV FLAG =====
// Nastavit na false před nasazením ke koncovým uživatelům
const DEV_MODE = true;

// ===== PEVNÉ NAV POLOŽKY (modul-level pro výkon) =====
const STATIC_NAV_DEFS = [
  { id:"habits",      icon:"list-checks",  defaultLabel:"Návyky" },
  { id:"journal",     icon:"book-marked",  defaultLabel:"Deník" },
  { id:"qa",          icon:"help-circle",  defaultLabel:"Q&A" },
  { id:"control",     icon:"library",      defaultLabel:"Knowledge base" },
  { id:"glossary",    icon:"book-open",    defaultLabel:"Slovník pojmů" },
  { id:"timer",       icon:"timer",        defaultLabel:"Časovač" },
  { id:"wf_vyvoj",    icon:"wrench",       defaultLabel:"WF: Vývoj" },
  { id:"wf_beta1",    icon:"clipboard",    defaultLabel:"WF: Beta 1" },
  { id:"wf_masaze",   icon:"network",      defaultLabel:"WF: Masáže" },
  { id:"wf_trading",  icon:"network",      defaultLabel:"WF: Trading" },
  { id:"wf_personal", icon:"user",         defaultLabel:"WF: Osobní" },
] as const;
const STATIC_IDS = new Set<string>(STATIC_NAV_DEFS.map(n => n.id));
const PAGE_SUBTITLES: Record<string, string> = {
  changelog: "Historie verzí Trading průvodce — každá změna, každé vylepšení.",
  landing:  "Přehled tvého pokroku a dnešního dne",
  glossary: "Klíčové pojmy z oblasti tradingu — sestaveno z deníku a praxe.",
  control:  "Obchodní znalosti, koncepty a playbook tradera.",
  journal:  "Záznamy obchodního dne — myšlenky, emoce, reflexe.",
  qa:       "Otázky a odpovědi k tradingu — buduj svou bázi vědomostí.",
  timer:    "Odpočítávej čas přípravy, přestávek i obchodní seance.",
  wf_vyvoj:   "Vývojová verze — testuj nové funkce bez rizika pro ostrá data.",
  wf_beta1:   "Beta provoz 1 — čistá instance pro nová data.",
  wf_masaze:  "Masážní Workflowy — plánování a rozvoj masážní praxe.",
  wf_trading: "Trading Workflowy — strategie, analýzy a obchodní plán.",
  wf_personal: "Osobní Workflowy — životní cíle, projekty a rozvoj.",
};

// ===== WORKFLOWY ADAPTER — překládá stateKey pro 3 instance Workflowy =====
type WorkflowyStateKey = "wfNodes" | "wfVyvoj" | "wfBeta1" | "wfTrading" | "wfPersonal";
function WorkflowyAdapter({ stateKey, st, setSt, schedSave, showChangelog, onChangelogClose, isActive }: {
  stateKey: WorkflowyStateKey;
  st: import("@/trading/lib/typy").AppState;
  setSt: React.Dispatch<React.SetStateAction<import("@/trading/lib/typy").AppState>>;
  schedSave: (next: import("@/trading/lib/typy").AppState) => void;
  showChangelog?: boolean;
  onChangelogClose?: () => void;
  isActive?: boolean;
}) {
  const stRef = React.useRef(st);
  React.useEffect(() => { stRef.current = st; }, [st]);

  const adaptedSt = React.useMemo(() => ({ ...st, wfNodes: st[stateKey] ?? [] }), [st, stateKey]);

  const adaptedSetSt = React.useCallback<React.Dispatch<React.SetStateAction<import("@/trading/lib/typy").AppState>>>((updaterOrVal) => {
    setSt(s => {
      const adapted = { ...s, wfNodes: s[stateKey] };
      const next = typeof updaterOrVal === "function" ? updaterOrVal(adapted) : updaterOrVal;
      return { ...s, [stateKey]: next.wfNodes, wfClipboard: next.wfClipboard };
    });
  }, [setSt, stateKey]);

  const adaptedSchedSave = React.useCallback((next: import("@/trading/lib/typy").AppState) => {
    schedSave({ ...stRef.current, [stateKey]: next.wfNodes, wfClipboard: next.wfClipboard });
  }, [schedSave, stateKey]);

  return <Workflowy st={adaptedSt} setSt={adaptedSetSt} schedSave={adaptedSchedSave} showChangelog={showChangelog} onChangelogClose={onChangelogClose} isActive={isActive} />;
}

// ===== EDGE SCROLL při drag & drop =====
const _edgeScroll = {
  raf: null as number | null,
  x: 0, y: 0,
  colEl: null as HTMLElement | null,
  onScroll: null as (() => void) | null,
  start(getVp: () => HTMLElement | null, onScroll?: () => void) {
    this.onScroll = onScroll ?? null;
    const ZONE = 140, SPEED = 20;
    const VZONE = 80, VSPEED = 15;
    const tick = () => {
      const vp = getVp();
      if (!vp) { this.raf = null; return; }
      const r = vp.getBoundingClientRect();
      let dx = 0;
      const dl = this.x - r.left, dr = r.right - this.x;
      if (dl < ZONE) dx = -Math.round(SPEED * (1 - dl / ZONE));
      if (dr < ZONE) dx =  Math.round(SPEED * (1 - dr / ZONE));
      if (dx) { vp.scrollLeft += dx; this.onScroll?.(); }
      if (this.colEl) {
        const cr = this.colEl.getBoundingClientRect();
        let dy = 0;
        const dt = this.y - cr.top, db = cr.bottom - this.y;
        if (dt < VZONE) dy = -Math.round(VSPEED * (1 - dt / VZONE));
        if (db < VZONE) dy =  Math.round(VSPEED * (1 - db / VZONE));
        if (dy) this.colEl.scrollTop += dy;
      }
      this.raf = requestAnimationFrame(tick);
    };
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(tick);
  },
  stop() { if (this.raf !== null) { cancelAnimationFrame(this.raf); this.raf = null; this.onScroll = null; this.colEl = null; } },
};

// ===== MAIN COMPONENT =====
export default function TraderEvolution() {
  const { user, authReady, signIn, signOut, cloudSave, cloudSaveNow, cloudLoad } = useFirebaseSync();
  const [st, setSt] = useState<AppState>(() => loadState());
  const [viewOffset, setViewOffset] = useState(0);
  const [page, setPage] = useState("landing");
  const [sidebarState, setSidebarState] = useState(0);
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null);
  const [toastVisible, setToastVisible] = useState(false);
  const [calModal, setCalModal] = useState<{ habitId: string } | null>(null);
  const [calMonth, setCalMonth] = useState<{ year: number; month: number }>(() => {
    const n = new Date(); return { year: n.getFullYear(), month: n.getMonth() };
  });
  const [xpPops, setXpPops] = useState<{ id: number; value: number; x: number; y: number }[]>([]);
  const [syncStatus, setSyncStatus] = useState<"idle"|"saving"|"done">("idle");
  const [syncRequested, setSyncRequested] = useState(false);
  const localDataForSync = useRef<AppState | null>(null);

  // Context menu + inline edit state
  const [ctxMenu, setCtxMenu] = useState<CtxMenu | null>(null);
  const [editForm, setEditForm] = useState<EditForm | null>(null);
  // Floating emoji picker (col icon)
  const [floatPicker, setFloatPicker] = useState<{ colId: string; x: number; y: number; cat: number } | null>(null);
  // Add habit inline form
  const [addForm, setAddForm] = useState<{ colId: string; name: string; icon: string; emojiOpen: boolean; emojiCat: number } | null>(null);
  // Floating emoji picker for habit edit
  const [habitEmojiPicker, setHabitEmojiPicker] = useState<{ x: number; y: number; cat: number } | null>(null);
  // New panel dialog
  const [newPanelForm, setNewPanelForm] = useState<{ name: string; icon: string; color: string; x: number; y: number; insertIndex: number; ghostX: number; ghostY: number } | null>(null);
  // Color picker for custom panels
  const [floatColorPicker, setFloatColorPicker] = useState<{ colId: string; x: number; y: number } | null>(null);
  // Custom confirm dialog
  const [confirmDialog, setConfirmDialog] = useState<{ message: string; onConfirm: () => void; x: number; y: number; confirmLabel?: string } | null>(null);
  // Col rename inline
  const [colRenameId, setColRenameId] = useState<string | null>(null);
  const [colRenameVal, setColRenameVal] = useState("");
  // ID nového panelu čekajícího na pojmenování (Escape = smazat)
  const [pendingNewColId, setPendingNewColId] = useState<string | null>(null);
  // Nav rename inline
  const [navRenameId, setNavRenameId] = useState<string | null>(null);
  const navRenameRef = useRef<HTMLInputElement>(null);
  // Nav icon picker
  const [navIconPicker, setNavIconPicker] = useState<{ id: string; x: number; y: number; cat: number } | null>(null);
  // Nav drag (vlastní sekce) — stejný vzor jako pevná sekce
  const [navDragId, setNavDragId] = useState<string | null>(null);
  const [navDropLine, setNavDropLine] = useState<{ beforeId: string | null; inGroupId: string | null } | null>(null);
  const navDragRef = useRef<{ active: boolean; pending: boolean; started: boolean; id: string | null; el: HTMLElement | null; ghost: HTMLElement | null; startX: number; startY: number; ghostOffX: number; ghostOffY: number; dropLine: { beforeId: string | null; inGroupId: string | null } | null; }>({ active: false, pending: false, started: false, id: null, el: null, ghost: null, startX: 0, startY: 0, ghostOffX: 0, ghostOffY: 0, dropLine: null });
  // Nav drag (pevná sekce) — mouse-based, state-based preview
  const [staticNavDragId, setStaticNavDragId] = useState<string | null>(null);
  const [staticNavDragOverId, setStaticNavDragOverId] = useState<string | null>(null);
  const [staticNavDropBefore, setStaticNavDropBefore] = useState<string | null>(null);
  const staticNavDragRef = useRef<{
    active: boolean; pending: boolean; started: boolean; id: string | null;
    ghost: HTMLElement | null; el: HTMLElement | null;
    ghostOffX: number; ghostOffY: number;
    startX: number; startY: number;
    dropOnto: string | null;
  }>({ active:false, pending:false, started:false, id:null, ghost:null, el:null,
      ghostOffX:0, ghostOffY:0, startX:0, startY:0, dropOnto:null });

  // Zobrazení XP na kartách — perzistentní UI preference (inicializace až po mount, aby nevznikl hydration mismatch)
  const [showXp, setShowXp] = useState<boolean>(true);
  const [workflowyChangelog, setWorkflowyChangelog] = useState(false);
  // Direct icon edit (klik na ikonku bez editForm)
  const [directIconHabitId, setDirectIconHabitId] = useState<string | null>(null);
  // Fast visual state pro toggling — aktualizuje se okamžitě, st se aktualizuje v transition
  const [todayDone, setTodayDone] = useState<string[]>([]);
  const [todayCount, setTodayCount] = useState<Record<string, number>>({});
  const [, startTransition] = useTransition();
  const [clFilter, setClFilter] = useState<string[]>([]);
  const colRenameRef = useRef<HTMLInputElement>(null);
  const saveColRenameRef = useRef<(() => void) | null>(null);

  // ===== GLOBAL SEARCH =====
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchIdx, setSearchIdx] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [highlightHabitId, setHighlightHabitId] = useState<string | null>(null);

  // ===== JOURNAL STATE =====
  const [journalDraft, setJournalDraft] = useState<string>("");
  const journalSaveRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ===== TIMER STATE — spravuje useTimer hook (volá se po schedSave) =====

  const xpBarRef = useRef<HTMLDivElement>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const popIdRef = useRef(0);
  const blockNextContextMenuRef = useRef(false);
  const historyEditWarnedRef = useRef(false);
  const viewOffsetRef = useRef(0);

  // ===== UNDO =====
  const UNDO_LIMIT = 20;
  const undoStack = useRef<AppState[]>([]);

  // ===== LOAD =====
  useLayoutEffect(() => {
    const loaded = loadState();
    const td = todayStr();
    if (loaded.lastDate !== td && loaded.lastDate) {
      if (!loaded.dailySnaps) loaded.dailySnaps = {};
      loaded.dailySnaps[loaded.lastDate] = { done: [...loaded.todayDone], count: { ...loaded.todayCount } };
      const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 30);
      const cutoffStr = cutoff.toISOString().split("T")[0];
      Object.keys(loaded.dailySnaps).forEach(k => { if (k < cutoffStr) delete loaded.dailySnaps[k]; });
      const prev = new Date(); prev.setDate(prev.getDate() - 1);
      const yd = prev.toISOString().split("T")[0];
      if (loaded.lastDate === yd && loaded.todayDone.length > 0) loaded.streak++;
      else loaded.streak = 0;
      const all = getAllActiveHabits(loaded);
      if (loaded.todayDone.length === all.length && all.length > 0) loaded.perfectDays++;
      loaded.lastDate = td; loaded.todayDone = []; loaded.todayCount = {}; loaded.log = [];
    } else if (!loaded.lastDate) {
      loaded.lastDate = td;
    }
    setSt(loaded);
    setTodayDone(loaded.todayDone);
    setTodayCount(loaded.todayCount);
    setJournalDraft(loaded.journalNotes?.[todayStr()] ?? "");
    setShowXp(localStorage.getItem("te_showXp") !== "false");
    // Při vstupu do Trading vždy začni na Přehledu
    setPage("landing");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Po přihlášení načti data z Firestore a přepiš lokální stav
  const prevUserIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!authReady || !user) { prevUserIdRef.current = null; return; }
    if (user.uid === prevUserIdRef.current) return; // už načteno
    prevUserIdRef.current = user.uid;
    cloudLoad().then(remote => {
      const td = todayStr();
      if (!remote) { cloudSave(loadState()); return; }
      // Zachovej lokální Workflowy data pokud Firebase je nemá
      const local = loadState();
      const merged: AppState = {
        ...remote,
        wfNodes:        remote.wfNodes?.length        ? remote.wfNodes        : local.wfNodes,
        wfVyvoj:   remote.wfVyvoj?.length   ? remote.wfVyvoj   : local.wfVyvoj,
        wfBeta1:   remote.wfBeta1?.length   ? remote.wfBeta1   : local.wfBeta1,
        wfTrading: remote.wfTrading?.length ? remote.wfTrading : local.wfTrading,
        wfPersonal: remote.wfPersonal?.length ? remote.wfPersonal : local.wfPersonal,
      };
      // Migrace: wf* klíče (jednorázově)
      if (!merged.wfNodes?.length && (merged as any).mindMaps?.length) {
        merged.wfNodes = (merged as any).mindMaps;
      }
      if (!merged.wfVyvoj?.length && (merged as any).mindMapsVyvoj?.length) {
        merged.wfVyvoj = (merged as any).mindMapsVyvoj;
      }
      if (!merged.wfBeta1?.length && (merged as any).mindMapsBeta1?.length) {
        merged.wfBeta1 = (merged as any).mindMapsBeta1;
      }
      if (!merged.wfTrading?.length && (merged as any).mindMapsTrading?.length) {
        merged.wfTrading = (merged as any).mindMapsTrading;
      }
      if (!merged.wfPersonal?.length && (merged as any).mindMapsPersonal?.length) {
        merged.wfPersonal = (merged as any).mindMapsPersonal;
      }
      if (!merged.lastDate) merged.lastDate = td;
      try { localStorage.setItem("te_v1", JSON.stringify(merged)); } catch {}
      setSt(merged);
      setTodayDone(merged.todayDone ?? []);
      setTodayCount(merged.todayCount ?? {});
      setJournalDraft(merged.journalNotes?.[td] ?? "");
    });
  }, [authReady, user, cloudLoad]);

  // Po přihlášení skrz Sync — použij data zachycená PŘED přihlášením
  useEffect(() => {
    if (!syncRequested || !user) return;
    setSyncRequested(false);
    const dataToSync = localDataForSync.current ?? loadState();
    localDataForSync.current = null;
    cloudSaveNow(dataToSync).then(() => {
      setSyncStatus("done");
      setTimeout(() => setSyncStatus("idle"), 2500);
    });
  }, [syncRequested, user, cloudSaveNow]);

  const handleSyncNow = async () => {
    if (syncStatus === "saving") return;
    setSyncStatus("saving");
    if (user) {
      await cloudSaveNow(loadState());
      setSyncStatus("done");
      setTimeout(() => setSyncStatus("idle"), 2500);
    } else {
      localDataForSync.current = loadState(); // zachyť PŘED signIn
      setSyncRequested(true);
      await signIn();
    }
  };

  // Auto-focus col rename input
  useEffect(() => {
    if (colRenameId && colRenameRef.current) {
      const inp = colRenameRef.current;
      inp.focus({ preventScroll: true });
      const len = inp.value.length;
      inp.setSelectionRange(len, len);
      if (pendingNewColId === colRenameId) {
        requestAnimationFrame(() => inp?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" }));
      }
    }
  }, [colRenameId, pendingNewColId]);

  // Blokuje contextmenu po pravém kliku během aktivního přejmenování/zakládání panelu.
  // React re-renderuje mezi mousedown (blur) a contextmenu eventem, proto nelze spoléhat
  // na colRenameId v closure — musíme použít ref nastavený při mousedown.
  useEffect(() => {
    if (!colRenameId) return;
    const handler = (e: MouseEvent) => {
      if (e.button === 2) { blockNextContextMenuRef.current = true; return; }
      if (e.button === 0) {
        const panel = document.querySelector(`[data-colid="${colRenameId}"]`);
        if (panel && !panel.contains(e.target as Node)) saveColRenameRef.current?.();
      }
    };
    document.addEventListener("mousedown", handler, true);
    return () => document.removeEventListener("mousedown", handler, true);
  }, [colRenameId]);

  // Pravý klik kdekoliv během editace položky → zavře editForm a pohltí klik (capture fáze = před React handlery)
  const editFormOpen = !!editForm;
  useEffect(() => {
    if (!editFormOpen) return;
    const handler = (e: MouseEvent) => { e.preventDefault(); e.stopPropagation(); setEditForm(null); };
    document.addEventListener("contextmenu", handler, true);
    return () => document.removeEventListener("contextmenu", handler, true);
  }, [editFormOpen]);

  // Auto-focus nav rename input
  useEffect(() => {
    if (navRenameId && navRenameRef.current) {
      navRenameRef.current.focus();
      navRenameRef.current.select();
    }
  }, [navRenameId]);

  // Close floating emoji picker on outside click
  useEffect(() => {
    if (!floatPicker) return;
    const h = (e: MouseEvent) => {
      const el = document.getElementById("te-float-picker");
      if (el && !el.contains(e.target as Node)) setFloatPicker(null);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [floatPicker]);

  // Close habit emoji picker on outside click or when edit form closes
  useEffect(() => {
    if (!habitEmojiPicker) return;
    const h = (e: MouseEvent) => {
      const el = document.getElementById("te-habit-emoji-picker");
      if (el && !el.contains(e.target as Node)) setHabitEmojiPicker(null);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [habitEmojiPicker]);
  useEffect(() => { if (!editForm && !newPanelForm && !directIconHabitId) setHabitEmojiPicker(null); }, [editForm, newPanelForm, directIconHabitId]);

  // Zakáže browser context menu globálně (appka používá pravý klik vlastním způsobem)
  useEffect(() => {
    const h = (e: MouseEvent) => e.preventDefault();
    document.addEventListener("contextmenu", h);
    return () => document.removeEventListener("contextmenu", h);
  }, []);


  // Close ctx menu on outside click
  useEffect(() => {
    if (!ctxMenu) return;
    const h = (e: MouseEvent) => {
      const el = document.getElementById("te-ctx-menu");
      if (el && !el.contains(e.target as Node)) setCtxMenu(null);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [ctxMenu]);

  // Ref na aktuální st — handlery ho mohou číst bez [st] dependency
  const stRef = useRef(st);
  stRef.current = st;
  const habitMapRef = useRef<ReturnType<typeof buildHabitMap>>(new Map());
  const todayDoneRef = useRef<string[]>([]);
  todayDoneRef.current = todayDone;
  const todayCountRef = useRef<Record<string, number>>({});
  todayCountRef.current = todayCount;

  // ===== SAVE =====
  const schedSave = useCallback((next: AppState) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      localStorage.setItem("te_v1", JSON.stringify(next));
    }, 300);
    cloudSave(next); // sync do Firestore, pokud je uživatel přihlášen
  }, [cloudSave]);

  // ===== TIMER HOOK =====
  const {
    timerH, setTimerH, timerM, setTimerM, timerS, setTimerS,
    timerName, setTimerName, timerSound, setTimerSound,
    timerRemaining, timerRunning,
    timerIntervalRef, timerStartedRef, timerInfoRef,
    playAlarm, stopLoopingAlarm, loopingAlarmActive,
    ambientActive, startAmbient, stopAmbient,
    timerStop, timerStart, fmtDur,
  } = useTimer(st, setSt, schedSave);

  // ===== TOAST =====
  const showToast = useCallback((title: string, body: string) => {
    setToast({ title, body }); setToastVisible(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastVisible(false), 3500);
  }, []);

  // ===== XP POP =====
  const spawnXpPop = useCallback((value: number) => {
    if (!xpBarRef.current) return;
    const rect = xpBarRef.current.getBoundingClientRect();
    const id = ++popIdRef.current;
    setXpPops(prev => [...prev, { id, value, x: rect.left - 70, y: rect.top - 2 }]);
    setTimeout(() => setXpPops(prev => prev.filter(p => p.id !== id)), 1200);
  }, []);

  const getViewSnap = useCallback((offset: number): DailySnap | null => {
    if (offset === 0) return null;
    return st.dailySnaps?.[offsetToDate(offset)] ?? null;
  }, [st.dailySnaps]);

  const pushUndo = useCallback(() => {
    undoStack.current = [
      { ...stRef.current, timerCustomSound: null, timerCustomSoundName: null },
      ...undoStack.current,
    ].slice(0, UNDO_LIMIT);
  }, []);

  const performUndo = useCallback(() => {
    const prev = undoStack.current[0];
    if (!prev) { showToast("↩ Undo", "Nic k vrácení."); return; }
    undoStack.current = undoStack.current.slice(1);
    setSt(cur => {
      const restored: AppState = { ...prev, timerCustomSound: cur.timerCustomSound, timerCustomSoundName: cur.timerCustomSoundName };
      schedSave(restored);
      return restored;
    });
    const left = undoStack.current.length;
    showToast("↩ Vráceno", left > 0 ? `Ještě ${left} ${left === 1 ? "krok" : left < 5 ? "kroky" : "kroků"} zpět.` : "Začátek historie.");
  }, [schedSave, showToast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        performUndo();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [performUndo]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "f") {
        e.preventDefault();
        setSearchOpen(true);
        setSearchQuery("");
        setSearchIdx(0);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (searchOpen) requestAnimationFrame(() => searchInputRef.current?.focus());
  }, [searchOpen]);

  useEffect(() => {
    if (!highlightHabitId) return;
    const t1 = setTimeout(() => {
      const card = document.querySelector<HTMLElement>(`[data-id="${highlightHabitId}"]`);
      card?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }, 150);
    const t2 = setTimeout(() => setHighlightHabitId(null), 3000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [highlightHabitId]);

  // ===== TOGGLE HABIT =====
  const toggleHabit = useCallback((id: string) => {
    pushUndo();
    const h = habitMapRef.current.get(id);
    if (!h) return;
    const isDone = todayDoneRef.current.includes(id);
    let xpGain = Math.round(h.xp / (h.repeatTarget || 1));
    if (!isDone && stRef.current.streak >= 3) xpGain = Math.round(xpGain * 1.2);
    // Okamžitá vizuální změna — karta se přepne bez čekání na st update
    setTodayDone(prev => isDone ? prev.filter(d => d !== id) : [...prev, id]);
    spawnXpPop(isDone ? -h.xp : xpGain);
    // XP, log, stats, achievements — v transition (nízká priorita, neblokuje UI)
    startTransition(() => {
      setSt(prev => {
        const wasDone = prev.todayDone.includes(id);
        let next = { ...prev };
        if (!wasDone) {
          let xp = h.xp;
          if (prev.streak >= 3) xp = Math.round(xp * 1.2);
          const newXp = prev.xp + xp;
          const oldLvl = getLvl(prev.xp); const newLvl = getLvl(newXp);
          next = { ...prev, xp: newXp, total: prev.total + 1,
            todayDone: [...prev.todayDone, id],
            stats:  { ...prev.stats,  [h.stat]: (prev.stats[h.stat]  || 0) + xp },
            hcount: { ...prev.hcount, [id]:     (prev.hcount[id]     || 0) + 1  },
            hist:   { ...prev.hist,   [id]:     { ...(prev.hist[id]  || {}), [todayStr()]: "done" } },
            log: [{ txt: h.icon+" "+h.name, xp: xp, color: STATS_CFG[h.stat]?.color||"#c8a84b", t: new Date().toTimeString().slice(0,5) }, ...prev.log.slice(0,29)],
          };
          if (newLvl.level > oldLvl.level) setTimeout(() => showToast("🎉 Nová úroveň! "+newLvl.level, "Jsi teď: "+newLvl.title), 200);
          const all = getAllActiveHabits(next);
          if (next.todayDone.length === all.length) setTimeout(() => showToast("🌟 Perfect Day!", "Všechny zvyky splněny!"), 600);
        } else {
          const hist = { ...(prev.hist[id] || {}) }; delete hist[todayStr()];
          next = { ...prev, xp: Math.max(0, prev.xp - h.xp),
            todayDone: prev.todayDone.filter(d => d !== id),
            stats:  { ...prev.stats,  [h.stat]: Math.max(0, (prev.stats[h.stat]  || 0) - h.xp) },
            hcount: { ...prev.hcount, [id]:     Math.max(0, (prev.hcount[id]     || 0) - 1)    },
            hist:   { ...prev.hist, [id]: hist },
            log: [{ txt: "↩ "+h.name+" zrušen", xp: null, color: "#8892a8", t: new Date().toTimeString().slice(0,5) }, ...prev.log.slice(0,29)],
          };
        }
        ACHIEVEMENTS.forEach(a => {
          if (!next.unlocked.includes(a.id) && a.check(next)) {
            next = { ...next, unlocked: [...next.unlocked, a.id] };
            setTimeout(() => showToast("🏆 "+a.name, a.desc), 900);
          }
        });
        schedSave(next); return next;
      });
    });
  }, [schedSave, showToast, spawnXpPop]);

  // ===== REP ADD =====
  const repAdd = useCallback((id: string) => {
    pushUndo();
    const h = habitMapRef.current.get(id);
    if (!h || !h.repeat) return;
    if ((todayCountRef.current[id] || 0) >= (h.repeatTarget || 1)) return;
    let xpGain = h.xp;
    if (stRef.current.streak >= 3) xpGain = Math.round(xpGain * 1.2);
    // Okamžitá vizuální změna
    setTodayCount(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
    spawnXpPop(xpGain);
    startTransition(() => {
      setSt(prev => {
        const prevCount = prev.todayCount[id] || 0;
        if (prevCount >= (h.repeatTarget || 1)) return prev;
        let xp = Math.round(h.xp / (h.repeatTarget || 1));
        if (prev.streak >= 3) xp = Math.round(xp * 1.2);
        const newCount = prevCount + 1;
        const unitLbl = h.repeatUnit || "×";
        let next: AppState = { ...prev, xp: prev.xp + xp, total: prev.total + 1,
          todayCount: { ...prev.todayCount, [id]: newCount },
          stats:  { ...prev.stats,  [h.stat]: (prev.stats[h.stat]  || 0) + xp },
          hcount: { ...prev.hcount, [id]:     (prev.hcount[id]     || 0) + 1  },
          log: [{ txt: h.icon+" "+h.name+" ("+newCount+"/"+(h.repeatTarget||1)+" "+unitLbl+")", xp: xp, color: STATS_CFG[h.stat]?.color||"#c8a84b", t: new Date().toTimeString().slice(0,5) }, ...prev.log.slice(0,29)],
        };
        ACHIEVEMENTS.forEach(a => {
          if (!next.unlocked.includes(a.id) && a.check(next)) {
            next = { ...next, unlocked: [...next.unlocked, a.id] };
            setTimeout(() => showToast("🏆 "+a.name, a.desc), 900);
          }
        });
        schedSave(next); return next;
      });
    });
  }, [schedSave, showToast, spawnXpPop]);

  // ===== RESET REPEATABLE HABIT =====
  const repReset = useCallback((id: string) => {
    pushUndo();
    const h = habitMapRef.current.get(id);
    if (!h || !h.repeat) return;
    if ((todayCountRef.current[id] || 0) === 0) return;
    // Okamžitá vizuální změna
    setTodayCount(prev => ({ ...prev, [id]: 0 }));
    startTransition(() => {
      setSt(prev => {
        const prevCount = prev.todayCount[id] || 0;
        if (prevCount === 0) return prev;
        const xpLost = h.xp * prevCount;
        const next: AppState = {
          ...prev,
          xp: Math.max(0, prev.xp - xpLost),
          total: Math.max(0, prev.total - prevCount),
          todayCount: { ...prev.todayCount, [id]: 0 },
          hcount: { ...prev.hcount, [id]: Math.max(0, (prev.hcount[id] || 0) - prevCount) },
          stats: { ...prev.stats, [h.stat]: Math.max(0, (prev.stats[h.stat] || 0) - xpLost) },
        };
        schedSave(next); return next;
      });
    });
  }, [schedSave]);

  // Column layout constants
  const CELL_W   = 300;
  const GRID_PAD = 28;

  // Ordered columns + habit map — memoized early (potřeba před layout effectem)
  const orderedCols = useMemo(() => {
    const allCols = allColMeta(st);
    return (st.colPositions?.length ? st.colPositions : allCols.map(c => c.id))
      .map(id => allCols.find(c => c.id === id)).filter(Boolean) as typeof DEFAULT_COL_META;
  }, [st.colPositions, st.customCols, st.colNames]);

  type NavItem  = { type:"item";  id:string; icon:string; label:string; isCustom:boolean };
  type NavGroup = { type:"group"; id:string; label:string; collapsed:boolean; items:NavItem[] };
  type NavNode  = NavItem | NavGroup;

  const orderedNav = useMemo((): NavNode[] => {
    const defOrder = DEFAULT_NAV.map(n => n.id as string);
    const order = st.navOrder != null ? st.navOrder : defOrder;
    const gi = st.navGroupItems ?? {};
    const collapsed = st.navCollapsed ?? [];
    const makeItem = (id: string): NavItem => {
      const def = DEFAULT_NAV.find(n => n.id === id);
      return { type:"item", id, icon: st.navIcons?.[id] ?? def?.icon ?? "📄", label: st.navLabels?.[id] ?? def?.defaultLabel ?? id, isCustom: !def };
    };
    return order.map(id => {
      if (id.startsWith("grp_")) {
        return { type:"group", id, label: st.navLabels?.[id] ?? "Skupina",
          collapsed: collapsed.includes(id), items: (gi[id] ?? []).map(makeItem) } as NavGroup;
      }
      return makeItem(id);
    });
  }, [st.navOrder, st.navLabels, st.navIcons, st.navGroupItems, st.navCollapsed]);

  const habitMap = useMemo(() => buildHabitMap(st), [st.customZvyks, st.deletedZvyks, st.zvykOverrides, st.colNames, st.customCols]);
  habitMapRef.current = habitMap;

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [] as { type: "habit"; habit: Habit; colTitle: string }[];
    const q = searchQuery.toLowerCase();
    const results: { type: "habit"; habit: Habit; colTitle: string }[] = [];
    for (const col of orderedCols) {
      const habits = getActiveHabits(col.id, st, habitMap);
      for (const h of habits) {
        if (h.name.toLowerCase().includes(q)) {
          const colMeta = DEFAULT_COL_META.find(c => c.id === col.id);
          results.push({ type: "habit", habit: h, colTitle: st.colNames?.[col.id]?.title ?? colMeta?.title ?? col.id });
        }
      }
    }
    return results;
  }, [searchQuery, habitMap, st, orderedCols]);

  // Column layout — spouští se jen když se změní pořadí/počet sloupců nebo stránka
  const orderedColKey = orderedCols.map(c => c.id).join(",");
  useEffect(() => {
    const wrap = document.getElementById("te-columns-wrap");
    if (!wrap || colDrag.current.active) return;
    const cols = Array.from(wrap.querySelectorAll<HTMLElement>(".col"));
    const viewW = wrap.parentElement?.clientWidth || window.innerWidth;
    const dynPad = Math.max(GRID_PAD, Math.floor((viewW - cols.length * CELL_W) / 2));
    wrap.style.position = "relative";
    wrap.style.minHeight = "calc(100vh - 140px)";
    wrap.style.width = (dynPad * 2 + cols.length * CELL_W) + "px";
    cols.forEach((col, i) => {
      col.style.position = "absolute";
      col.style.top = GRID_PAD + "px";
      col.style.transition = "none";
      col.style.left = (dynPad + i * CELL_W) + "px";
    });
    requestAnimationFrame(() => {
      cols.forEach(col => { col.style.transition = "left .15s ease"; });
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderedColKey, page, viewOffset]);


  // Stejný přístup jako originál: karta se fyzicky přesouvá v DOM během dragu (live feedback),
  // na mouseUp se stav uloží do React state. Crash fix: try/catch na ghost cleanup.
  const habitDrag = useRef<{
    active: boolean; pending: boolean; id: string | null; el: HTMLElement | null;
    ghost: HTMLElement | null; startX: number; startY: number;
    ghostOffX: number; ghostOffY: number; currentColId: string | null;
    originalParent: HTMLElement | null; originalNextSibling: Node | null;
  }>({ active: false, pending: false, id: null, el: null, ghost: null,
      startX: 0, startY: 0, ghostOffX: 0, ghostOffY: 0, currentColId: null,
      originalParent: null, originalNextSibling: null });

  const onCardMouseDown = useCallback((e: React.MouseEvent, id: string) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest(".checkmark,.cal-btn,.h-name-input")) return;
    const card = e.currentTarget as HTMLElement;
    if (card.classList.contains("editing")) return;
    if (viewOffsetRef.current !== 0 && !historyEditWarnedRef.current) {
      e.preventDefault();
      setConfirmDialog({
        message: "Chystáš se upravit historická data. XP, streak a statistiky se přepočítají. Příště se tato otázka nezobrazí.",
        confirmLabel: "Jsem si vědom",
        onConfirm: () => { historyEditWarnedRef.current = true; setConfirmDialog(null); },
        x: e.clientX, y: e.clientY,
      });
      return;
    }
    const dr = habitDrag.current;
    dr.id = id; dr.el = card; dr.startX = e.clientX; dr.startY = e.clientY;
    dr.active = false; dr.pending = true;
    dr.currentColId = card.dataset.col || null;
    dr.originalParent = card.parentElement as HTMLElement | null;
    dr.originalNextSibling = card.nextSibling;

    const getVp = () => document.querySelector<HTMLElement>(".canvas-viewport");
    const onMove = (ev: MouseEvent) => {
      _edgeScroll.x = ev.clientX; _edgeScroll.y = ev.clientY;
      if (dr.pending) {
        if (Math.sqrt((ev.clientX-dr.startX)**2+(ev.clientY-dr.startY)**2) < 5) return;
        dr.pending = false; dr.active = true; ev.preventDefault();
        _edgeScroll.start(getVp);
        const rect = card.getBoundingClientRect();
        const ghost = card.cloneNode(true) as HTMLElement;
        ghost.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;`+
          `opacity:.85;pointer-events:none;z-index:9999;transform:scale(1.02);`+
          `box-shadow:0 8px 32px rgba(0,0,0,.5);transition:none;border-color:var(--gold-dim);border-radius:10px;`;
        document.body.appendChild(ghost);
        dr.ghost = ghost;
        dr.ghostOffX = ev.clientX - rect.left;
        dr.ghostOffY = ev.clientY - rect.top;
        card.classList.add("drag-slot");
        return; // první event jen aktivuje drag, pozici řešíme až od dalšího pohybu
      }
      if (!dr.active || !dr.ghost || !dr.el) return;

      dr.ghost.style.top  = (ev.clientY - dr.ghostOffY) + "px";
      dr.ghost.style.left = (ev.clientX - dr.ghostOffX) + "px";

      // Najdi sloupec pod kurzorem (X pozice)
      const containers = document.querySelectorAll<HTMLElement>(".col-habits");
      let targetContainer: HTMLElement | null = null;
      for (const c of containers) {
        const r = c.getBoundingClientRect();
        if (ev.clientX >= r.left && ev.clientX <= r.right) { targetContainer = c; break; }
      }
      if (!targetContainer) return;
      _edgeScroll.colEl = targetContainer;

      const cards = Array.from(targetContainer.querySelectorAll<HTMLElement>(".habit-card.draggable"));

      // Přesuň kartu do nového kontejneru pokud je třeba
      if (dr.el.parentNode !== targetContainer) {
        targetContainer.appendChild(dr.el);
        dr.currentColId = targetContainer.dataset.col || null;
      }

      // Najdi správnou pozici podle Y
      let insertIdx = cards.length;
      for (let i = 0; i < cards.length; i++) {
        if (cards[i] === dr.el) continue;
        const box = cards[i].getBoundingClientRect();
        if (ev.clientY < box.top + box.height / 2) { insertIdx = i; break; }
      }
      const currentIdx = cards.indexOf(dr.el);
      let adjustedIdx = insertIdx;
      if (currentIdx !== -1 && currentIdx < insertIdx) adjustedIdx = insertIdx - 1;
      if (adjustedIdx === currentIdx) return;
      if (adjustedIdx < currentIdx || currentIdx === -1) {
        targetContainer.insertBefore(dr.el, cards[adjustedIdx]);
      } else {
        const after = cards[adjustedIdx];
        if (after?.nextSibling) targetContainer.insertBefore(dr.el, after.nextSibling);
        else targetContainer.appendChild(dr.el);
      }
    };

    const onUp = () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      _edgeScroll.stop();
      if (dr.ghost) { try { document.body.removeChild(dr.ghost); } catch {} dr.ghost = null; }
      if (dr.el) dr.el.classList.remove("drag-slot");

      if (dr.active && dr.id) {
        const habitId = dr.id;
        const containers = document.querySelectorAll<HTMLElement>(".col-habits");
        const newOrder: Record<string, string[]> = {};
        let newColId: string | null = null;
        for (const c of containers) {
          const cId = c.dataset.col!;
          const ids = Array.from(c.querySelectorAll<HTMLElement>(".habit-card.draggable")).map(el => el.dataset.id!);
          newOrder[cId] = ids;
          if (ids.includes(habitId)) newColId = cId;
        }
        // Vrátit kartu do původního DOM parent, aby React mohl korektně reconcile
        if (dr.el && dr.originalParent) {
          if (dr.originalNextSibling && dr.originalParent.contains(dr.originalNextSibling)) {
            dr.originalParent.insertBefore(dr.el, dr.originalNextSibling);
          } else {
            dr.originalParent.appendChild(dr.el);
          }
        }
        setSt(prev => {
          let next = { ...prev, colOrder: { ...prev.colOrder, ...newOrder } };
          if (newColId) {
            const newActive = { ...prev.activeZvyks };
            for (const key in newActive) {
              if (key !== newColId) newActive[key] = (newActive[key]||[]).filter(x => x !== habitId);
            }
            if (!newActive[newColId]) newActive[newColId] = [];
            if (!newActive[newColId].includes(habitId)) newActive[newColId] = [...newActive[newColId], habitId];
            next = { ...next, activeZvyks: newActive };
          }
          schedSave(next); return next;
        });
      }
      dr.active = false; dr.pending = false; dr.id = null; dr.el = null; dr.currentColId = null;
      dr.originalParent = null; dr.originalNextSibling = null;
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  }, [schedSave]);

  // ===== COLUMN DRAG & DROP =====
  // Absolutní pozicování jako v originále: sloupce se pohybují přes style.left s CSS transition.
  // Táhnutý sloupec sleduje kurzor, ostatní se plynule animují na novou pozici.

  const colDrag = useRef<{
    active: boolean; pending: boolean; colId: string | null; el: HTMLElement | null;
    ghost: HTMLElement | null; ghostOffX: number;
    startX: number; origIdx: number; currentOrder: string[]; startPad: number;
  }>({ active: false, pending: false, colId: null, el: null, ghost: null, ghostOffX: 0, startX: 0, origIdx: 0, currentOrder: [], startPad: 28 });

  // Přepne columns-wrap na absolutní layout a nastaví pozice (s dynamickým centrováním)
  const applyColPositions = useCallback((order: string[], draggingId?: string | null, draggingOffset?: number) => {
    const wrap = document.getElementById("te-columns-wrap");
    if (!wrap) return;
    const viewW = wrap.parentElement?.clientWidth || window.innerWidth;
    const dynPad = Math.max(GRID_PAD, Math.floor((viewW - order.length * CELL_W) / 2));
    wrap.style.width = (dynPad * 2 + order.length * CELL_W) + "px";
    order.forEach((id, i) => {
      const el = wrap.querySelector<HTMLElement>(`.col[data-colid="${id}"]`);
      if (!el) return;
      if (id === draggingId) {
        // Táhnutý sloupec: absolutní pozice = base + offset, bez transition
        el.style.transition = "none";
        el.style.left = (dynPad + i * CELL_W + (draggingOffset || 0)) + "px";
        el.style.zIndex = "100";
      } else {
        el.style.transition = "left .15s ease";
        el.style.left = (dynPad + i * CELL_W) + "px";
        el.style.zIndex = "";
      }
    });
  }, [CELL_W, GRID_PAD]);

  const onColHeaderMouseDown = useCallback((e: React.MouseEvent, colId: string) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest(".col-add-btn")) return;
    if (viewOffsetRef.current !== 0 && !historyEditWarnedRef.current) {
      e.preventDefault();
      setConfirmDialog({
        message: "Chystáš se upravit historická data. XP, streak a statistiky se přepočítají. Příště se tato otázka nezobrazí.",
        confirmLabel: "Jsem si vědom",
        onConfirm: () => { historyEditWarnedRef.current = true; setConfirmDialog(null); },
        x: e.clientX, y: e.clientY,
      });
      return;
    }
    const col = (e.currentTarget as HTMLElement).closest<HTMLElement>(".col");
    if (!col) return;
    const dr = colDrag.current;
    dr.colId = colId; dr.el = col; dr.startX = e.clientX;
    dr.active = false; dr.pending = true;

    // Zjisti aktuální pořadí sloupců z DOM
    const wrap = document.getElementById("te-columns-wrap");
    dr.currentOrder = wrap
      ? Array.from(wrap.querySelectorAll<HTMLElement>(".col")).map(c => c.dataset.colid!).filter(Boolean)
      : [];
    dr.origIdx = dr.currentOrder.indexOf(colId);
    // Zapamatuj si dynamický pad pro toto přetahování
    const viewW0 = wrap?.parentElement?.clientWidth || window.innerWidth;
    dr.startPad = Math.max(GRID_PAD, Math.floor((viewW0 - dr.currentOrder.length * CELL_W) / 2));

    const getVp = () => document.querySelector<HTMLElement>(".canvas-viewport");

    // Slot detekce — čte aktuální cursor pos z _edgeScroll.x a scrollLeft z viewportu.
    // Volá se při pohybu myši I při edge-scroll RAF, aby se pořadí aktualizovalo i při scrollu bez pohybu myši.
    const updateSlots = () => {
      if (!dr.active) return;
      const vp = getVp();
      const vpRect = vp?.getBoundingClientRect();
      const cursorWrap = _edgeScroll.x - (vpRect?.left ?? 0) + (vp?.scrollLeft ?? 0);
      const curIdx = dr.currentOrder.indexOf(dr.colId!);
      const nextCenter = dr.startPad + (curIdx + 1) * CELL_W + CELL_W / 2;
      const prevCenter = dr.startPad + (curIdx - 1) * CELL_W + CELL_W / 2;
      let targetIdx = curIdx;
      if (cursorWrap > nextCenter && curIdx < dr.currentOrder.length - 1) targetIdx = curIdx + 1;
      else if (cursorWrap < prevCenter && curIdx > 0) targetIdx = curIdx - 1;
      if (targetIdx === curIdx) return;
      const newOrder = [...dr.currentOrder];
      const [item] = newOrder.splice(curIdx, 1);
      newOrder.splice(targetIdx, 0, item);
      dr.currentOrder = newOrder;
      // Animuj VŠECHNY sloupce vč. placeholderu do jejich nového slotu
      newOrder.forEach((id, i) => {
        const el2 = wrap?.querySelector<HTMLElement>(`.col[data-colid="${id}"]`);
        if (el2) { el2.style.transition = "left .15s ease"; el2.style.left = (dr.startPad + i * CELL_W) + "px"; }
      });
    };

    const onMove = (ev: MouseEvent) => {
      _edgeScroll.x = ev.clientX; _edgeScroll.y = ev.clientY;
      if (dr.pending) {
        if (Math.abs(ev.clientX - dr.startX) < 6) return;
        dr.pending = false; dr.active = true; ev.preventDefault();

        // Ghost — klon sloupce s fixed pozicí (stejný přístup jako karty)
        const rect = col.getBoundingClientRect();
        const ghost = col.cloneNode(true) as HTMLElement;
        const panelColor = col.style.getPropertyValue("--panel-color");
        ghost.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;`+
          `width:${rect.width}px;height:${rect.height}px;`+
          `opacity:.85;pointer-events:none;z-index:9999;transform:scale(1.02);`+
          `box-shadow:0 12px 40px rgba(0,0,0,.6);transition:none;border-radius:12px;overflow:hidden;`;
        if (panelColor) ghost.style.setProperty("--panel-color", panelColor);
        document.body.appendChild(ghost);
        dr.ghost = ghost;
        dr.ghostOffX = ev.clientX - rect.left;

        col.classList.add("drag-slot");
        col.style.transition = "none";

        _edgeScroll.start(getVp, updateSlots);
      }
      if (!dr.active || !dr.ghost) return;

      // Ghost sleduje kurzor (fixed position = viewport souřadnice)
      dr.ghost.style.left = (ev.clientX - dr.ghostOffX) + "px";
      updateSlots();
    };

    const onUp = () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      _edgeScroll.stop();
      if (dr.ghost) { try { document.body.removeChild(dr.ghost); } catch {} dr.ghost = null; }
      if (dr.el) { dr.el.classList.remove("drag-slot"); dr.el.style.transition = ""; }
      if (dr.active && dr.currentOrder.length) {
        applyColPositions(dr.currentOrder);
        const newPositions = [...dr.currentOrder];
        setSt(prev => { const next = { ...prev, colPositions: newPositions }; schedSave(next); return next; });
      }
      dr.active = false; dr.pending = false; dr.colId = null; dr.el = null;
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  }, [schedSave, applyColPositions, CELL_W, GRID_PAD]);

  // ===== RIGHT CLICK — HABIT =====
  const onCardContextMenu = useCallback((e: React.MouseEvent, id: string) => {
    e.preventDefault(); e.stopPropagation();
    if (blockNextContextMenuRef.current) { blockNextContextMenuRef.current = false; return; }
    const h = buildHabitMap(stRef.current).get(id);
    if (!h) return;
    setEditForm({ habitId: id, name: h.name, icon: h.icon, xp: h.xp, stat: h.stat,
      repeat: !!h.repeat, repeatTarget: h.repeatTarget || 2, repeatUnit: h.repeatUnit || "×", url: h.url || "" });
  }, []);

  // ===== RIGHT CLICK — COL =====
  const onColContextMenu = useCallback((e: React.MouseEvent, colId: string) => {
    e.preventDefault(); e.stopPropagation();
    if (blockNextContextMenuRef.current) { blockNextContextMenuRef.current = false; return; }
    const current = stRef.current.colNames[colId]?.title || allColMeta(stRef.current).find(c => c.id === colId)?.title || "";
    setColRenameVal(current);
    setColRenameId(colId);
  }, []);

  // ===== OPEN INLINE EDIT =====
  const openEdit = useCallback((id: string) => {
    setCtxMenu(null);
    const h = buildHabitMap(stRef.current).get(id);
    if (!h) return;
    setEditForm({ habitId: id, name: h.name, icon: h.icon, xp: h.xp, stat: h.stat,
      repeat: !!h.repeat, repeatTarget: h.repeatTarget || 2, repeatUnit: h.repeatUnit || "×", url: h.url || "",
      });
  }, []);

  // ===== SAVE ICON DIRECT =====
  const saveIconDirect = useCallback((id: string, icon: string) => {
    setSt(prev => {
      const existing = prev.zvykOverrides[id] || {};
      const next = { ...prev, zvykOverrides: { ...prev.zvykOverrides, [id]: { ...existing, icon } } };
      schedSave(next); return next;
    });
    setDirectIconHabitId(null);
    setHabitEmojiPicker(null);
  }, [schedSave]);


  // ===== SAVE INLINE EDIT =====
  const saveEdit = useCallback(() => {
    if (!editForm) return;
    pushUndo();
    const { habitId, name, icon, xp, stat, repeat, repeatTarget, repeatUnit, url } = editForm;
    setSt(prev => {
      const override: Partial<Habit> = { name, icon, xp, stat, repeat, repeatTarget, repeatUnit, url: url || undefined };
      const next = { ...prev, zvykOverrides: { ...prev.zvykOverrides, [habitId]: override } };
      schedSave(next); return next;
    });
    setEditForm(null);
  }, [editForm, schedSave]);

  // ===== DEACTIVATE HABIT =====
  const deactivateHabit = useCallback((id: string) => {
    pushUndo();
    setCtxMenu(null);
    setSt(prev => {
      const newActive = { ...prev.activeZvyks };
      for (const key in newActive) newActive[key] = (newActive[key]||[]).filter(x => x !== id);
      const next = { ...prev, activeZvyks: newActive };
      schedSave(next); return next;
    });
  }, [schedSave]);

  // ===== STABLE CARD CALLBACKS =====
  const onIconClick = useCallback((id: string, x: number, y: number) => {
    setDirectIconHabitId(id);
    setHabitEmojiPicker(prev => prev ? null : { x, y, cat: -1 });
  }, []);

  const onShowCalendar = useCallback((id: string) => {
    setCalModal({ habitId: id });
    const n = new Date();
    setCalMonth({ year: n.getFullYear(), month: n.getMonth() });
  }, []);

  // ===== ADD NEW HABIT =====
  const saveNewHabit = useCallback((keepOpen = false) => {
    if (!addForm || !addForm.name.trim()) return;
    pushUndo();
    const id = `custom_${Date.now()}`;
    const newHabit: Habit = { id, colId: addForm.colId, name: addForm.name.trim(), icon: addForm.icon, xp: 10, stat: "discipline" };
    setSt(prev => {
      const active = [id, ...(prev.activeZvyks[addForm.colId] || [])];
      const order  = [id, ...(prev.colOrder[addForm.colId] || prev.activeZvyks[addForm.colId] || [])];
      const next = { ...prev, customZvyks: [...prev.customZvyks, newHabit],
        activeZvyks: { ...prev.activeZvyks, [addForm.colId]: active },
        colOrder: { ...prev.colOrder, [addForm.colId]: order } };
      schedSave(next); return next;
    });
    if (keepOpen) {
      setAddForm(f => f ? { ...f, name: "", icon: "⭐", emojiOpen: false } : f);
    } else {
      setAddForm(null);
    }
  }, [addForm, schedSave]);

  // ===== SAVE NEW PANEL =====
  const saveNewPanel = useCallback(() => {
    if (!newPanelForm || !newPanelForm.name.trim()) return;
    pushUndo();
    const id = `ccol_${Date.now()}`;
    const newCol = { id, title: newPanelForm.name.trim(), icon: newPanelForm.icon, color: newPanelForm.color };
    const insertAt = newPanelForm.insertIndex;
    setSt(prev => {
      const customCols = [...(prev.customCols || []), newCol];
      const positions = [...(prev.colPositions || allColMeta(prev).map(c => c.id))];
      positions.splice(insertAt, 0, id);
      const colPositions = positions;
      const next = { ...prev, customCols, colPositions };
      schedSave(next); return next;
    });
    setNewPanelForm(null);
  }, [newPanelForm, schedSave]);

  // ===== SAVE COL COLOR =====
  const saveColColor = useCallback((colId: string, color: string) => {
    setSt(prev => {
      const isCustom = (prev.customCols || []).some(c => c.id === colId);
      let next: typeof prev;
      if (isCustom) {
        const customCols = (prev.customCols || []).map(c => c.id === colId ? { ...c, color } : c);
        next = { ...prev, customCols };
      } else {
        const colNames = { ...prev.colNames, [colId]: { ...(prev.colNames[colId] || {}), color } };
        next = { ...prev, colNames };
      }
      schedSave(next); return next;
    });
    setFloatColorPicker(null);
    setCtxMenu(null);
  }, [schedSave]);

  // ===== DELETE CUSTOM PANEL =====
  const deleteCustomPanel = useCallback((colId: string) => {
    pushUndo();
    setSt(prev => {
      const customCols = (prev.customCols || []).filter(c => c.id !== colId);
      const colPositions = (prev.colPositions || []).filter(id => id !== colId);
      const next = { ...prev, customCols, colPositions };
      schedSave(next); return next;
    });
  }, [schedSave]);

  // ===== TOGGLE HABIT V HISTORII =====
  const toggleHabitHistory = useCallback((habitId: string, dateStr: string) => {
    if (!historyEditWarnedRef.current) {
      setConfirmDialog({
        message: "Chystáš se upravit historická data. XP, streak a statistiky se přepočítají. Příště se tato otázka nezobrazí.",
        confirmLabel: "Jsem si vědom",
        onConfirm: () => { historyEditWarnedRef.current = true; setConfirmDialog(null); toggleHabitHistory(habitId, dateStr); },
        x: typeof window !== "undefined" ? window.innerWidth / 2 : 400,
        y: typeof window !== "undefined" ? window.innerHeight / 2 : 300,
      });
      return;
    }
    setSt(prev => {
      const snap = prev.dailySnaps?.[dateStr];
      if (!snap) return prev;
      const wasDone = prev.hist[habitId]?.[dateStr] === "done";
      const habitHist = { ...(prev.hist[habitId] || {}) };
      if (wasDone) delete habitHist[dateStr]; else habitHist[dateStr] = "done";
      const newHist = { ...prev.hist, [habitId]: habitHist };
      const newSnapDone = wasDone
        ? snap.done.filter(id => id !== habitId)
        : [...snap.done.filter(id => id !== habitId), habitId];
      const newDailySnaps = { ...prev.dailySnaps, [dateStr]: { ...snap, done: newSnapDone } };
      const next = { ...prev, hist: newHist, dailySnaps: newDailySnaps };
      const recalc = recalcFromHist(next);
      const final = { ...next, ...recalc };
      schedSave(final); return final;
    });
  }, [schedSave]);

  // ===== SEED TEST DATA (20 dní historie, náhodné sloupce + zvyky) =====
  const seedTestData = useCallback(() => {
    // Náhodná pomocná funkce (seed pro opakovatelnost není potřeba — každé kliknutí = nová data)
    const rnd = (n: number) => Math.floor(Math.random() * n);
    const pick = <T,>(arr: T[]) => arr[rnd(arr.length)];
    const shuffle = <T,>(arr: T[]) => [...arr].sort(() => Math.random() - .5);

    const COL_POOL = [
      { title:"Ranní rutina",        icon:"🌅", color:"#2dd4bf" },
      { title:"Analýza trhu",        icon:"📊", color:"#4ade80" },
      { title:"Psychologie",         icon:"🧠", color:"#f87171" },
      { title:"Systémy",             icon:"⚙️", color:"#38bdf8" },
      { title:"Zdraví",              icon:"💪", color:"#a78bfa" },
      { title:"Vzdělávání",          icon:"📚", color:"#fb923c" },
      { title:"Večerní rutina",      icon:"🌙", color:"#facc15" },
      { title:"Focus & Flow",        icon:"🎯", color:"#f472b6" },
    ];
    const HABIT_POOL = [
      { name:"Meditace 10 min",          icon:"🧘", xp:15, stat:"mindset"    },
      { name:"Přečíst makro zprávy",     icon:"📰", xp:10, stat:"analysis"   },
      { name:"Analýza S&P 500",          icon:"📈", xp:20, stat:"analysis"   },
      { name:"Sektory a rotace",         icon:"🔄", xp:15, stat:"analysis"   },
      { name:"Deník emocí",             icon:"📝", xp:10, stat:"mindset"    },
      { name:"Vizualizace úspěchu",      icon:"🎯", xp:10, stat:"mindset"    },
      { name:"Reflekce chyb",           icon:"🔍", xp:15, stat:"mindset"    },
      { name:"Pozitivní self-talk",      icon:"💬", xp:10, stat:"mindset"    },
      { name:"Omezit sociální sítě",     icon:"📵", xp:10, stat:"discipline" },
      { name:"Backtesting 30 min",       icon:"⏱️", xp:30, stat:"analysis"   },
      { name:"Revize pravidel",          icon:"📋", xp:15, stat:"discipline" },
      { name:"Aktualizace playbooku",    icon:"📓", xp:20, stat:"analysis"   },
      { name:"Testovat nový setup",      icon:"🔬", xp:25, stat:"analysis"   },
      { name:"Statistiky výsledků",      icon:"📊", xp:15, stat:"analysis"   },
      { name:"Dokumentovat vzory",       icon:"🗂️", xp:10, stat:"discipline" },
      { name:"Optimalizace SL/TP",       icon:"⚖️", xp:20, stat:"analysis"   },
      { name:"Studium svíček",           icon:"🕯️", xp:15, stat:"analysis"   },
      { name:"Procházka venku",          icon:"🚶", xp:10, stat:"mindset"    },
      { name:"Studium ekonomiky",        icon:"🌍", xp:15, stat:"analysis"   },
      { name:"Přečíst knihu 20 min",     icon:"📖", xp:10, stat:"mindset"    },
      { name:"Cold shower",              icon:"🚿", xp:10, stat:"discipline" },
      { name:"Zkontrolovat news",        icon:"🔔", xp: 5, stat:"analysis"   },
      { name:"Výpočet risk na trade",    icon:"🛡️", xp:20, stat:"discipline" },
      { name:"Shrnutí dne",             icon:"✍️", xp:10, stat:"mindset"    },
      { name:"Bez alkoholu",            icon:"🚫", xp:15, stat:"discipline" },
      { name:"Cvičení 30 min",          icon:"🏋️", xp:20, stat:"mindset"    },
      { name:"Voda 2l",                 icon:"💧", xp:10, stat:"mindset"    },
      { name:"Spánek 7h+",              icon:"😴", xp:15, stat:"mindset"    },
      { name:"Příprava na zítřek",      icon:"📌", xp:10, stat:"discipline" },
      { name:"Revize watchlistu",       icon:"👁️", xp:10, stat:"analysis"   },
    ];

    const ts = Date.now();
    // Náhodný počet sloupců: 2 až 7 (+ 3 built-in = 5–10 celkem)
    const numCols = 2 + rnd(6);
    const pickedColPool = shuffle(COL_POOL).slice(0, numCols);

    const testCols: { id:string; title:string; icon:string; color:string }[] = [];
    const testZvyks: Habit[] = [];
    const testActive: Record<string, string[]> = {
      personal: ["water","food","sleep"],
      prep:     ["software","daily_review","journal"],
      exec:     ["plan","risk","calm"],
    };

    // Shuffled habit pool pro přidělení bez duplicit napříč sloupci
    const habitPool = shuffle(HABIT_POOL);
    let habitCursor = 0;

    pickedColPool.forEach((colDef, ci) => {
      const colId = `ccol_s${ts}_${ci}`;
      testCols.push({ id: colId, title: colDef.title, icon: colDef.icon, color: colDef.color });
      // Náhodný počet habitů: 1 až 8
      const count = 1 + rnd(8);
      const ids: string[] = [];
      for (let h = 0; h < count; h++) {
        const hDef = habitPool[habitCursor % habitPool.length];
        habitCursor++;
        const hId = `cs${ts}_${ci}_${h}`;
        testZvyks.push({ id:hId, name:hDef.name, icon:hDef.icon, xp:hDef.xp, stat:hDef.stat, colId });
        ids.push(hId);
      }
      testActive[colId] = ids;
    });

    const allIds = Object.values(testActive).flat();
    const colPositions = ["personal","prep","exec", ...testCols.map(c => c.id)];

    const dailySnaps: Record<string, DailySnap> = {};
    const newHist: Record<string, Record<string, string>> = {};

    for (let i = 1; i <= 20; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const ds = d.toISOString().split("T")[0];

      // Každý den: náhodný výběr aktivních ID (= jiný počet sloupců + položek)
      const activeIds = shuffle(allIds).slice(0, 3 + rnd(allIds.length - 2));

      // Míra plnění z aktivních
      const rate = i === 1 ? 1.0 : i === 10 ? 0.0 : i === 14 ? 1.0 : Math.random();
      const doneCount = Math.round(activeIds.length * rate);
      const done = shuffle(activeIds).slice(0, doneCount);

      dailySnaps[ds] = { done, count:{}, activeIds };
      done.forEach(id => { if (!newHist[id]) newHist[id] = {}; newHist[id][ds] = "done"; });
    }

    setSt(prev => {
      const mergedCols = [...(prev.customCols||[]), ...testCols];
      const mergedZvyks = [...prev.customZvyks, ...testZvyks];
      const mergedHist: typeof prev.hist = { ...prev.hist };
      for (const id in newHist) mergedHist[id] = { ...(mergedHist[id]||{}), ...newHist[id] };
      const next: AppState = { ...prev,
        customCols: mergedCols,
        customZvyks: mergedZvyks,
        activeZvyks: { ...prev.activeZvyks, ...testActive },
        colPositions,
        dailySnaps: { ...prev.dailySnaps, ...dailySnaps },
        hist: mergedHist,
      };
      schedSave(next); return next;
    });
  }, [schedSave]);

  // ===== SAVE COL RENAME =====
  const saveColRename = useCallback(() => {
    if (!colRenameId) return;
    const val = colRenameVal.trim();
    if (pendingNewColId === colRenameId) {
      // Nový panel — bez názvu = smazat, s názvem = uložit do customCols.title
      setPendingNewColId(null);
      setColRenameId(null);
      if (!val) {
        setSt(prev => ({
          ...prev,
          customCols: prev.customCols.filter(c => c.id !== colRenameId),
          colPositions: prev.colPositions.filter(p => p !== colRenameId),
        }));
      } else {
        setSt(prev => {
          const customCols = prev.customCols.map(c => c.id === colRenameId ? { ...c, title: val } : c);
          const next = { ...prev, customCols };
          schedSave(next); return next;
        });
      }
      return;
    }
    pushUndo();
    setSt(prev => {
      const next = { ...prev, colNames: { ...prev.colNames,
        [colRenameId]: { ...(prev.colNames[colRenameId]||{}), title: val || undefined } } };
      schedSave(next); return next;
    });
    setColRenameId(null);
  }, [colRenameId, colRenameVal, pendingNewColId, schedSave]);
  useEffect(() => { saveColRenameRef.current = saveColRename; }, [saveColRename]);

  // ===== NAV MANAGEMENT =====
  const commitNavRename = useCallback(() => {
    if (!navRenameId) return;
    const val = navRenameRef.current?.value.trim() ?? "";
    setSt(prev => {
      const navLabels = { ...prev.navLabels };
      if (val) navLabels[navRenameId] = val; else delete navLabels[navRenameId];
      const next = { ...prev, navLabels }; schedSave(next); return next;
    });
    setNavRenameId(null);
  }, [navRenameId, schedSave]);

  // Remove id from everywhere (navOrder + all groups), return mutated copies
  const navDetach = (prev: AppState, id: string) => {
    const navOrder = (prev.navOrder != null ? prev.navOrder : DEFAULT_NAV.map(n => n.id as string)).filter(i => i !== id);
    const navGroupItems: Record<string, string[]> = {};
    Object.entries(prev.navGroupItems ?? {}).forEach(([gid, items]) => { navGroupItems[gid] = items.filter(i => i !== id); });
    return { navOrder, navGroupItems };
  };

  // Drop: place dragId at position described by dropLine
  const dropNav = useCallback((dragId: string, dl: { beforeId: string | null; inGroupId: string | null }) => {
    setSt(prev => {
      const { navOrder, navGroupItems } = navDetach(prev, dragId);
      if (dl.inGroupId === null) {
        const idx = dl.beforeId ? navOrder.indexOf(dl.beforeId) : navOrder.length;
        navOrder.splice(idx === -1 ? navOrder.length : idx, 0, dragId);
      } else {
        const items = navGroupItems[dl.inGroupId] ?? [];
        const idx = dl.beforeId ? items.indexOf(dl.beforeId) : items.length;
        items.splice(idx === -1 ? items.length : idx, 0, dragId);
        navGroupItems[dl.inGroupId] = items;
      }
      const next = { ...prev, navOrder, navGroupItems }; schedSave(next); return next;
    });
  }, [schedSave]);

  const moveNavItem = useCallback((id: string, dir: -1 | 1) => {
    setSt(prev => {
      // Try top-level first, then inside groups
      const base = prev.navOrder != null ? [...prev.navOrder] : DEFAULT_NAV.map(n => n.id as string);
      const tlIdx = base.indexOf(id);
      if (tlIdx >= 0) {
        const ni = tlIdx + dir;
        if (ni < 0 || ni >= base.length) return prev;
        [base[tlIdx], base[ni]] = [base[ni], base[tlIdx]];
        const next = { ...prev, navOrder: base }; schedSave(next); return next;
      }
      const gi = { ...prev.navGroupItems };
      for (const gid of Object.keys(gi)) {
        const items = [...gi[gid]]; const i = items.indexOf(id);
        if (i >= 0) {
          const ni = i + dir;
          if (ni < 0 || ni >= items.length) return prev;
          [items[i], items[ni]] = [items[ni], items[i]];
          gi[gid] = items;
          const next = { ...prev, navGroupItems: gi }; schedSave(next); return next;
        }
      }
      return prev;
    });
  }, [schedSave]);

  const addNavItem = useCallback(() => {
    const id = `nav_${Date.now()}`;
    setSt(prev => {
      const base = prev.navOrder != null ? prev.navOrder : DEFAULT_NAV.map(n => n.id as string);
      const navOrder = [...base, id];
      const navLabels = { ...prev.navLabels, [id]: "Nová sekce" };
      const next = { ...prev, navOrder, navLabels }; schedSave(next); return next;
    });
    setTimeout(() => setNavRenameId(id), 80);
  }, [schedSave]);

  const deleteNavItem = useCallback((id: string) => {
    setSt(prev => {
      const { navOrder, navGroupItems } = navDetach(prev, id);
      const navLabels = { ...prev.navLabels }; delete navLabels[id];
      const next = { ...prev, navOrder, navGroupItems, navLabels }; schedSave(next); return next;
    });
  }, [schedSave]);

  const createNavGroup = useCallback(() => {
    const id = `grp_${Date.now()}`;
    setSt(prev => {
      const base = prev.navOrder != null ? prev.navOrder : DEFAULT_NAV.map(n => n.id as string);
      const navOrder = [...base, id];
      const navLabels = { ...prev.navLabels, [id]: "Nová skupina" };
      const navGroupItems = { ...prev.navGroupItems, [id]: [] };
      const next = { ...prev, navOrder, navLabels, navGroupItems }; schedSave(next); return next;
    });
    setTimeout(() => setNavRenameId(id), 80);
  }, [schedSave]);

  const dropStaticNav = useCallback((dragId: string, beforeId: string | null) => {
    setSt(prev => {
      const defaultOrder = STATIC_NAV_DEFS.map(d => d.id as string);
      const order = (prev.staticNavOrder ?? defaultOrder).filter(id => id !== dragId);
      const idx = beforeId ? order.indexOf(beforeId) : order.length;
      order.splice(idx === -1 ? order.length : idx, 0, dragId);
      const next = { ...prev, staticNavOrder: order };
      // Uložit okamžitě (synchronně) – debounce by mohl být přepsán jiným voláním
      try {
        const raw = localStorage.getItem("te_v1");
        const saved = raw ? JSON.parse(raw) : {};
        localStorage.setItem("te_v1", JSON.stringify({ ...saved, staticNavOrder: order }));
      } catch {}
      schedSave(next);
      return next;
    });
  }, [schedSave]);

  const onStaticNavMouseDown = useCallback((e: React.MouseEvent, id: string) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const el = e.currentTarget as HTMLElement;
    const dr = staticNavDragRef.current;
    dr.id = id; dr.el = el; dr.startX = e.clientX; dr.startY = e.clientY;
    dr.active = false; dr.pending = true; dr.started = false; dr.ghost = null; dr.dropOnto = null;

    let cursorY = e.clientY;
    let rafId: number | null = null;

    const startEdgeScroll = () => {
      const ZONE = 60, SPEED = 12;
      const nav = document.querySelector<HTMLElement>('.sidebar-nav');
      const tick = () => {
        if (nav) {
          const r = nav.getBoundingClientRect();
          const distTop = cursorY - r.top, distBot = r.bottom - cursorY;
          if (distTop < ZONE && distTop > 0) nav.scrollTop -= Math.round(SPEED * (1 - distTop / ZONE));
          if (distBot < ZONE && distBot > 0) nav.scrollTop += Math.round(SPEED * (1 - distBot / ZONE));
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };

    const stopEdgeScroll = () => { if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; } };

    const reorder = (clientY: number) => {
      const parent = el.parentElement; if (!parent) return;
      const siblings = Array.from(parent.querySelectorAll<HTMLElement>('[data-static-nav-id]')).filter(n => n !== el);
      let insertBefore: HTMLElement | null = null;
      for (const n of siblings) {
        const r = n.getBoundingClientRect();
        if (clientY < r.top + r.height * 0.5) { insertBefore = n; break; }
      }
      if (insertBefore) {
        if (el.nextSibling !== insertBefore) parent.insertBefore(el, insertBefore);
      } else {
        const last = siblings[siblings.length - 1];
        const anchor = last ? last.nextSibling : null;
        if (anchor && anchor !== el) parent.insertBefore(el, anchor);
        else if (!anchor && el.nextSibling !== null) parent.appendChild(el);
      }
    };

    const onMove = (ev: MouseEvent) => {
      cursorY = ev.clientY;
      if (dr.pending) {
        if (Math.sqrt((ev.clientX - dr.startX) ** 2 + (ev.clientY - dr.startY) ** 2) < 5) return;
        dr.pending = false; dr.active = true; ev.preventDefault();
        const rect = el.getBoundingClientRect();
        dr.ghostOffX = ev.clientX - rect.left; dr.ghostOffY = ev.clientY - rect.top;
        const ghost = el.cloneNode(true) as HTMLElement;
        ghost.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;` +
          `opacity:.85;pointer-events:none;z-index:9999;transform:scale(1.02);` +
          `box-shadow:0 8px 32px rgba(0,0,0,.5);transition:none;border-radius:8px;` +
          `background:var(--surface2);border:1px solid var(--gold-dim);`;
        document.body.appendChild(ghost);
        dr.ghost = ghost;
        el.classList.add('drag-slot');
        startEdgeScroll();
        return;
      }
      if (!dr.active || !dr.ghost) return;
      dr.ghost.style.left = (ev.clientX - dr.ghostOffX) + 'px';
      dr.ghost.style.top  = (ev.clientY - dr.ghostOffY) + 'px';
      reorder(ev.clientY);
    };

    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      stopEdgeScroll();
      if (dr.ghost) { try { document.body.removeChild(dr.ghost); } catch {} dr.ghost = null; }
      if (dr.el) dr.el.classList.remove('drag-slot');
      if (dr.active && dr.id) {
        const parent = dr.el?.parentElement;
        if (parent) {
          const allNodes = Array.from(parent.querySelectorAll<HTMLElement>('[data-static-nav-id]'));
          const idx = allNodes.findIndex(n => n === dr.el);
          const nextNode = allNodes[idx + 1];
          const beforeId = nextNode?.dataset.staticNavId ?? null;
          dropStaticNav(dr.id, beforeId);
        }
      }
      dr.active = false; dr.pending = false; dr.started = false;
      setStaticNavDragId(null);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }, [schedSave, dropStaticNav]);

  const startNavDrag = useCallback((e: React.MouseEvent, id: string) => {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    const el = (e.currentTarget as HTMLElement).closest<HTMLElement>('.nav-group, .nav-item') || (e.currentTarget as HTMLElement);
    const dr = navDragRef.current;
    dr.id = id; dr.el = el; dr.startX = e.clientX; dr.startY = e.clientY;
    dr.active = false; dr.pending = true; dr.started = false; dr.ghost = null; dr.dropLine = null;

    let cursorY = e.clientY;
    let rafId: number | null = null;

    const startEdgeScroll = () => {
      const ZONE = 60, SPEED = 12;
      const nav = document.querySelector<HTMLElement>('.sidebar-nav');
      const tick = () => {
        if (nav) {
          const r = nav.getBoundingClientRect();
          const distTop = cursorY - r.top, distBot = r.bottom - cursorY;
          if (distTop < ZONE && distTop > 0) nav.scrollTop -= Math.round(SPEED * (1 - distTop / ZONE));
          if (distBot < ZONE && distBot > 0) nav.scrollTop += Math.round(SPEED * (1 - distBot / ZONE));
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };
    const stopEdgeScroll = () => { if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; } };

    const reorder = (clientY: number) => {
      const parent = el.parentElement; if (!parent) return;
      const siblings = Array.from(parent.querySelectorAll<HTMLElement>(':scope > [data-nav-id]')).filter(n => n !== el);
      let insertBefore: HTMLElement | null = null;
      for (const n of siblings) {
        const r = n.getBoundingClientRect();
        if (clientY < r.top + r.height * 0.5) { insertBefore = n; break; }
      }
      if (insertBefore) {
        if (el.nextSibling !== insertBefore) parent.insertBefore(el, insertBefore);
      } else {
        const last = siblings[siblings.length - 1];
        const anchor = last ? last.nextSibling : null;
        if (anchor && anchor !== el) parent.insertBefore(el, anchor);
        else if (!anchor && el.nextSibling !== null) parent.appendChild(el);
      }
    };

    const onMove = (ev: MouseEvent) => {
      cursorY = ev.clientY;
      if (dr.pending) {
        if (Math.sqrt((ev.clientX - dr.startX) ** 2 + (ev.clientY - dr.startY) ** 2) < 5) return;
        dr.pending = false; dr.active = true; ev.preventDefault();
        const rect = el.getBoundingClientRect();
        dr.ghostOffX = ev.clientX - rect.left; dr.ghostOffY = ev.clientY - rect.top;
        const ghost = el.cloneNode(true) as HTMLElement;
        ghost.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;` +
          `opacity:.85;pointer-events:none;z-index:9999;transform:scale(1.02);` +
          `box-shadow:0 8px 32px rgba(0,0,0,.5);transition:none;border-radius:8px;` +
          `background:var(--surface2);border:1px solid var(--gold-dim);`;
        document.body.appendChild(ghost);
        dr.ghost = ghost;
        el.classList.add('drag-slot');
        startEdgeScroll();
        return;
      }
      if (!dr.active || !dr.ghost) return;
      dr.ghost.style.left = (ev.clientX - dr.ghostOffX) + 'px';
      dr.ghost.style.top  = (ev.clientY - dr.ghostOffY) + 'px';
      reorder(ev.clientY);
    };

    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      stopEdgeScroll();
      if (dr.ghost) { try { document.body.removeChild(dr.ghost); } catch {} dr.ghost = null; }
      if (dr.el) dr.el.classList.remove('drag-slot');
      if (dr.active) {
        const parent = dr.el?.parentElement;
        if (parent) {
          const finalIds = Array.from(parent.querySelectorAll<HTMLElement>(':scope > [data-nav-id]'))
            .map(n => n.dataset.navId!);
          const isInGroup = parent.classList.contains('nav-group-items');
          if (isInGroup) {
            const groupId = parent.parentElement?.dataset?.navId ?? null;
            if (groupId) setSt(prev => {
              const next = { ...prev, navGroupItems: { ...prev.navGroupItems, [groupId]: finalIds } };
              schedSave(next); return next;
            });
          } else {
            setSt(prev => { const next = { ...prev, navOrder: finalIds }; schedSave(next); return next; });
          }
        }
      }
      dr.active = false; dr.pending = false; dr.started = false;
      setNavDragId(null);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }, [schedSave]);

  const deleteNavGroup = useCallback((id: string) => {
    setSt(prev => {
      const base = prev.navOrder != null ? [...prev.navOrder] : DEFAULT_NAV.map(n => n.id as string);
      const groupItems = prev.navGroupItems?.[id] ?? [];
      const idx = base.indexOf(id);
      base.splice(idx === -1 ? base.length : idx, 1, ...groupItems);
      const navGroupItems = { ...prev.navGroupItems }; delete navGroupItems[id];
      const navLabels = { ...prev.navLabels }; delete navLabels[id];
      const next = { ...prev, navOrder: base, navGroupItems, navLabels }; schedSave(next); return next;
    });
  }, [schedSave]);

  const toggleNavCollapse = useCallback((id: string) => {
    setSt(prev => {
      const c = prev.navCollapsed ?? [];
      const navCollapsed = c.includes(id) ? c.filter(i => i !== id) : [...c, id];
      const next = { ...prev, navCollapsed }; schedSave(next); return next;
    });
  }, [schedSave]);

  // ===== SET COL ICON =====
  const setColIcon = useCallback((colId: string, icon: string) => {
    setSt(prev => {
      const next = { ...prev, colNames: { ...prev.colNames,
        [colId]: { ...(prev.colNames[colId]||{}), icon } } };
      schedSave(next); return next;
    });
    setCtxMenu(null);
  }, [schedSave]);

  // ===== CALENDAR =====
  const getHabitHist = (id: string, ds: string) => (st.hist[id] || {})[ds] || "none";
  const setHabitHist = (id: string, ds: string, val: string) => {
    setSt(prev => {
      const h = { ...(prev.hist[id] || {}) };
      if (val === "none") delete h[ds]; else h[ds] = val;
      const next = { ...prev, hist: { ...prev.hist, [id]: h } };
      schedSave(next); return next;
    });
  };
  const habitStreak = (id: string) => {
    let streak = 0;
    for (let i = 0; i < 365; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const ds = d.toISOString().split("T")[0];
      const done = (ds === todayStr() && todayDone.includes(id)) || getHabitHist(id, ds) === "done";
      if (done) streak++; else break;
    }
    return streak;
  };
  const habitTotal = (id: string) => {
    let c = todayDone.includes(id) ? 1 : 0;
    const hist = st.hist[id] || {};
    for (const k in hist) if (hist[k] === "done") c++;
    return c;
  };

  // ===== SIDEBAR =====
  const toggleSidebar = useCallback(() => setSidebarState(s => s === 0 ? 1 : 0), []);
  const expandSidebar = useCallback(() => setSidebarState(0), []);

  // ===== NAV DAY =====
  const navDay = (dir: number) => {
    const newOffset = viewOffset + dir;
    if (newOffset > 0) return;
    if (newOffset < 0) { const ds = offsetToDate(newOffset); if (!st.dailySnaps?.[ds]) return; }
    setViewOffset(newOffset);
  };

  // ===== COMPUTED =====
  const snap = getViewSnap(viewOffset);
  const ld = getLvl(st.xp);
  const isReadonly = viewOffset !== 0;
  viewOffsetRef.current = viewOffset;
  const dateObj = new Date(); dateObj.setDate(dateObj.getDate() + viewOffset);
  const dateFmt = CZ_DAYS[dateObj.getDay()] + ", " + dateObj.getDate() + ". " + CZ_MONTHS_GEN[dateObj.getMonth()] + " " + dateObj.getFullYear();
  const calHabit = calModal ? habitMap.get(calModal.habitId) : null;
  const calColMeta = calHabit ? DEFAULT_COL_META.find(c => c.id === calHabit.colId) : null;

  // Ordered columns (including custom) — memoized
  // Ctx menu positioning (keep inside viewport)
  const ctxPos = ctxMenu ? {
    left: Math.min(ctxMenu.x, (typeof window !== "undefined" ? window.innerWidth : 1200) - 210),
    top:  Math.min(ctxMenu.y, (typeof window !== "undefined" ? window.innerHeight : 800) - 220),
  } : { left: 0, top: 0 };

  // ===== CALENDAR GRID =====
  const renderCalGrid = () => {
    if (!calHabit) return null;
    const { year, month } = calMonth;
    const firstDay = new Date(year, month, 1).getDay();
    const offset = firstDay === 0 ? 6 : firstDay - 1;
    const daysInMonth = new Date(year, month+1, 0).getDate();
    const todayFull = todayStr();
    const cells: React.ReactNode[] = [];
    for (let i = 0; i < offset; i++) cells.push(<div key={"e"+i} className="cal-day empty" />);
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
      const isFuture = ds > todayFull; const isToday = ds === todayFull;
      const status = ds === todayFull ? (todayDone.includes(calHabit.id) ? "done" : "none") : getHabitHist(calHabit.id, ds) || "none";
      const cycle = (s: string) => s==="none"?"done":s==="done"?"skip":"none";
      cells.push(
        <div key={ds} className={`cal-day s-${status}${isFuture?" future":""}${isToday?" today":""}`}
          onClick={() => { if(isFuture)return; if(ds===todayFull){toggleHabit(calHabit.id);return;} setHabitHist(calHabit.id,ds,cycle(status)); }}>
          <div className="cal-day-n">{d}</div>
        </div>
      );
    }
    const trailing = 42 - offset - daysInMonth;
    for (let i = 0; i < trailing; i++) cells.push(<div key={"t"+i} className="cal-day empty" />);
    return cells;
  };

  // Sidebar — přerenderuje se při navigaci, změně nav položek nebo stavu drag
  const sidebarJsx = useMemo(() => {
    const dragId = navDragId;
    const dl = navDropLine;

    const DropLine = () => <div className="nav-drop-line" />;

    const NAV_PROTECTED = ["habits", "timer", "control"];
    const renderInput = (id: string, label: string) => {
      const isGrp = id.startsWith("grp_");
      const canDelete = isGrp || !NAV_PROTECTED.includes(id);
      return (
        <div style={{ display:"flex", alignItems:"center", flex:1, gap:4, minWidth:0 }}>
          <input ref={navRenameRef} className="nav-rename-input" defaultValue={label}
            onKeyDown={e => { if (e.key==="Enter") commitNavRename(); if (e.key==="Escape") setNavRenameId(null); }}
            onBlur={commitNavRename} onClick={e => e.stopPropagation()} />
          {canDelete && (
            <div
              onMouseDown={e => { e.preventDefault(); e.stopPropagation(); }}
              onClick={e => { e.stopPropagation(); setNavRenameId(null); if (isGrp) deleteNavGroup(id); else deleteNavItem(id); }}
              style={{ width:20, height:20, borderRadius:5, display:"flex", alignItems:"center", justifyContent:"center",
                cursor:"pointer", fontSize:".65rem", color:"#e53e3e",
                background:"rgba(229,62,62,.12)", border:"1px solid rgba(229,62,62,.3)", flexShrink:0 }}
            >🗑</div>
          )}
        </div>
      );
    };

    const staticOrder = st.staticNavOrder ?? STATIC_NAV_DEFS.map(d => d.id as string);
    const sortedStatic = [...STATIC_NAV_DEFS].sort((a, b) => {
      const ai = staticOrder.indexOf(a.id as string);
      const bi = staticOrder.indexOf(b.id as string);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });
    const configurableNav = orderedNav.filter(n => !STATIC_IDS.has(n.id));
    const topIds = configurableNav.map(n => n.id);
    return (
      <nav id="sidebar" className={sidebarState === 1 ? "collapsed" : ""}>
        <div className="sidebar-logo">
          <div className="sidebar-logo-text" style={{ cursor:"pointer" }} onClick={() => setPage("landing")}>
            <div className="sidebar-logo-main">
              <span style={{ color:"var(--text)" }}>Marek</span>{" "}<span style={{ color:"var(--text)" }}>Šťastný</span>
            </div>
            <div className="sidebar-logo-sub">Trading</div>
          </div>
          <button className="sidebar-toggle" onClick={toggleSidebar}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1" y="1" width="2.5" height="12" rx="1.2" fill="currentColor"/>
              {sidebarState === 0
                ? <path d="M12 7H5.5M8 4L5.5 7 8 10" stroke="currentColor" strokeWidth="1.6"/>
                : <path d="M5.5 7H12M9 4l2.5 3L9 10" stroke="currentColor" strokeWidth="1.6"/>}
            </svg>
          </button>
        </div>

        <div className="sidebar-nav">
          <div className="nav-separator nav-separator-custom">
            <div className="nav-separator-line" /><div className="nav-separator-label">obsah</div><div className="nav-separator-line" />
          </div>
          {sortedStatic.map((def) => (
            <React.Fragment key={def.id}>
              <div
                data-static-nav-id={def.id}
                className={`nav-item${page===def.id?" active":""}`}
                onClick={() => { if (navRenameId !== def.id) setPage(def.id); }}
                onMouseDown={navRenameId !== def.id ? e => onStaticNavMouseDown(e, def.id as string) : undefined}
                onContextMenu={DEV_MODE ? e => { e.preventDefault(); e.stopPropagation(); setNavRenameId(def.id); } : undefined}
              >
                <span className="nav-icon" style={{ cursor:"pointer" }} onClick={e => { e.stopPropagation(); setNavIconPicker(p => p?.id===def.id ? null : { id:def.id, x:e.clientX, y:e.clientY, cat:0 }); }}>{renderNavIcon(st.navIcons?.[def.id] ?? def.icon)}</span>
                {navRenameId === def.id ? renderInput(def.id, st.navLabels?.[def.id] ?? def.defaultLabel) : <span className="nav-label">{st.navLabels?.[def.id] ?? def.defaultLabel}</span>}
              </div>
            </React.Fragment>
          ))}

          {/* ── KONFIGUROVATELNÁ SEKCE ── */}
          <div className="nav-separator nav-separator-custom">
            <div className="nav-separator-line" /><div className="nav-separator-label">vlastní</div><div className="nav-separator-line" />
          </div>

          <div className="sidebar-nav-custom">
          {configurableNav.map(node => {
            if (node.type === "group") {
              const grp = node;
              return (
                <React.Fragment key={grp.id}>
                  <div data-nav-id={grp.id} className="nav-group">
                    <div className="nav-group-header"
                      onMouseDown={navRenameId !== grp.id ? e => startNavDrag(e, grp.id) : undefined}
                      onContextMenu={e => { e.preventDefault(); e.stopPropagation(); setNavRenameId(grp.id); }}
                    >
                      <button className="nav-group-toggle" onClick={e => { e.stopPropagation(); toggleNavCollapse(grp.id); }}>
                        {grp.collapsed ? "▶" : "▾"}
                      </button>
                      {navRenameId === grp.id
                        ? renderInput(grp.id, grp.label)
                        : <span className="nav-group-label">{grp.label}</span>
                      }
                    </div>
                    {!grp.collapsed && (
                      <div className="nav-group-items">
                        {grp.items.length === 0 && (
                          <div className="nav-group-empty">
                            <span className="nav-label">↓ přetáhni sem</span>
                          </div>
                        )}
                        {grp.items.map(item => (
                          <React.Fragment key={item.id}>
                            <div data-nav-id={item.id} className={`nav-item nav-item-nested${page===item.id?" active":""}`}
                              onClick={() => { if (navRenameId !== item.id) setPage(item.id); }}
                              onContextMenu={e => { e.preventDefault(); e.stopPropagation(); setNavRenameId(item.id); }}
                              onMouseDown={navRenameId !== item.id ? e => startNavDrag(e, item.id) : undefined}
                            >
                              <span className="nav-icon" style={{ cursor:"pointer" }} onClick={e => { e.stopPropagation(); setNavIconPicker(p => p?.id===item.id ? null : { id:item.id, x:e.clientX, y:e.clientY, cat:0 }); }}>{renderNavIcon(item.icon)}</span>
                              {navRenameId === item.id ? renderInput(item.id, item.label) : <span className="nav-label">{item.label}</span>}
                            </div>
                          </React.Fragment>
                        ))}
                      </div>
                    )}
                  </div>
                </React.Fragment>
              );
            }

            // Top-level item
            const item = node;
            return (
              <React.Fragment key={item.id}>
                <div data-nav-id={item.id} className={`nav-item${page===item.id?" active":""}`}
                  onClick={() => { if (navRenameId !== item.id) setPage(item.id); }}
                  onContextMenu={e => { e.preventDefault(); e.stopPropagation(); setNavRenameId(item.id); }}
                  onMouseDown={navRenameId !== item.id ? e => startNavDrag(e, item.id) : undefined}
                >
                  <span className="nav-icon" style={{ cursor:"pointer" }} onClick={e => { e.stopPropagation(); setNavIconPicker(p => p?.id===item.id ? null : { id:item.id, x:e.clientX, y:e.clientY, cat:0 }); }}>{renderNavIcon(item.icon)}</span>
                  {navRenameId === item.id ? renderInput(item.id, item.label) : <span className="nav-label">{item.label}</span>}
                </div>
              </React.Fragment>
            );
          })}

          {/* Right-click background area for adding items */}
          <div
            style={{ flex:1, minHeight:32 }}
            onContextMenu={e => { e.preventDefault(); setCtxMenu({ type:"nav-bg", x:e.clientX, y:e.clientY }); }}
          />
          </div>{/* end sidebar-nav-custom */}
        </div>{/* end sidebar-nav */}

        <div className="sidebar-bottom">
          <div className={`nav-item${page==="changelog"?" active":""}`} onClick={() => setPage("changelog")}>
            <span className="nav-icon">🆕</span>
            <span className="nav-label">Co je nového</span>
            <span className="nav-badge">v{TRADING_CL_VERSION}</span>
          </div>
        </div>
      </nav>
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sidebarState, page, st.navIcons, st.navLabels, st.navOrder, st.navGroupItems, st.navCollapsed, st.staticNavOrder, navDragId, navDropLine, navRenameId, navIconPicker, orderedNav]);

  // ===== RENDER =====
  return (
    <div id="siteShell">
      {sidebarJsx}
      <div id="siteMain">
      <>
      {/* XP Pops */}
      {xpPops.map(p => (
        <div key={p.id} className="xp-pop" style={{ left: p.x, top: p.y, color: p.value<0?"var(--red)":"var(--green)" }}>
          {p.value>0?"+":""}{p.value} XP
        </div>
      ))}

      {/* Toast */}
      <div className={`toast${toastVisible?" show":""}`}>
        <div className="toast-title">{toast?.title}</div>
        <div className="toast-body">{toast?.body}</div>
      </div>

      {/* ===== FLOATING EMOJI PICKER (col icon) ===== */}
      {floatPicker && (() => {
        const allEmojis = EMOJI_DB.flatMap(c => c.emojis);
        const shown = floatPicker.cat === -1
          ? allEmojis
          : (EMOJI_DB[floatPicker.cat]?.emojis || []);
        const curIcon = st.colNames[floatPicker.colId]?.icon ||
          DEFAULT_COL_META.find(c => c.id === floatPicker.colId)?.icon || "";
        return (
          <div id="te-float-picker" style={{
            position:"fixed", left: floatPicker.x, top: floatPicker.y,
            background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:12,
            padding:10, width:300, zIndex:9999, boxShadow:"0 8px 32px rgba(0,0,0,.5)"
          }}>
            {/* Kategorie */}
            <div style={{ display:"flex", gap:4, flexWrap:"nowrap", overflowX:"auto", marginBottom:6, scrollbarWidth:"none" }}>
              {[{ label:"Vše", idx:-1 }, ...EMOJI_DB.map((c,i) => ({ label:c.cat, idx:i }))].map(({ label, idx }) => (
                <div
                  key={idx}
                  onMouseDown={e => { e.preventDefault(); setFloatPicker(p => p ? { ...p, cat: idx } : p); }}
                  style={{
                    padding:"2px 7px", borderRadius:10, fontSize:".65rem", cursor:"pointer", flexShrink:0,
                    border:"1px solid",
                    borderColor: floatPicker.cat === idx ? "var(--gold)" : "var(--border)",
                    color:       floatPicker.cat === idx ? "var(--gold)" : "var(--text-dim)",
                    background:  floatPicker.cat === idx ? "rgba(200,168,75,.1)" : "var(--bg)",
                  }}
                >{label}</div>
              ))}
            </div>
            {/* Grid ikon */}
            <div style={{ display:"flex", flexWrap:"wrap", gap:4, maxHeight:200, overflowY:"auto" }}>
              {shown.map((em, i) => (
                <div
                  key={i}
                  onMouseDown={e => {
                    e.preventDefault();
                    setColIcon(floatPicker.colId, em);
                    setFloatPicker(null);
                    // Also close ctx menu if open with col icon picker
                    setCtxMenu(prev => prev?.type === "col" ? null : prev);
                  }}
                  style={{
                    width:32, height:32, borderRadius:6, display:"flex", alignItems:"center", justifyContent:"center",
                    cursor:"pointer", fontSize:"1.1rem",
                    border:"1px solid",
                    borderColor: em === curIcon ? "var(--gold)" : "transparent",
                    background:  em === curIcon ? "rgba(200,168,75,.15)" : "transparent",
                  }}
                  onMouseEnter={e => { if (em !== curIcon) { (e.currentTarget as HTMLElement).style.borderColor="var(--gold)"; (e.currentTarget as HTMLElement).style.background="rgba(200,168,75,.1)"; } }}
                  onMouseLeave={e => { if (em !== curIcon) { (e.currentTarget as HTMLElement).style.borderColor="transparent"; (e.currentTarget as HTMLElement).style.background="transparent"; } }}
                >{em}</div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* ===== HABIT EMOJI PICKER (float) ===== */}
      {habitEmojiPicker && (editForm || directIconHabitId) && (() => {
        const allEmojis = EMOJI_DB.flatMap(c => c.emojis);
        const shown = habitEmojiPicker.cat === -1 ? allEmojis : (EMOJI_DB[habitEmojiPicker.cat]?.emojis || []);
        const currentIcon = editForm?.icon ?? (directIconHabitId ? (habitMap.get(directIconHabitId)?.icon ?? "") : "");
        return (
          <div id="te-habit-emoji-picker" style={{
            position:"fixed", left: habitEmojiPicker.x, top: habitEmojiPicker.y,
            background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:12,
            padding:10, width:300, zIndex:9999, boxShadow:"0 8px 32px rgba(0,0,0,.5)"
          }}>
            <div style={{ display:"flex", gap:4, flexWrap:"nowrap", overflowX:"auto", marginBottom:6, scrollbarWidth:"none" }}>
              {[{ label:"Vše", idx:-1 }, ...EMOJI_DB.map((c,i) => ({ label:c.cat, idx:i }))].map(({ label, idx }) => (
                <div key={idx}
                  onMouseDown={e => { e.preventDefault(); setHabitEmojiPicker(p => p ? { ...p, cat: idx } : p); }}
                  style={{ padding:"2px 7px", borderRadius:10, fontSize:".65rem", cursor:"pointer", flexShrink:0, border:"1px solid",
                    borderColor: habitEmojiPicker.cat === idx ? "var(--gold)" : "var(--border)",
                    color:       habitEmojiPicker.cat === idx ? "var(--gold)" : "var(--text-dim)",
                    background:  habitEmojiPicker.cat === idx ? "rgba(200,168,75,.1)" : "var(--bg)",
                  }}
                >{label}</div>
              ))}
            </div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:4, maxHeight:200, overflowY:"auto" }}>
              {shown.map((em, i) => (
                <div key={i}
                  onMouseDown={e => {
                    e.preventDefault();
                    if (editForm) setEditForm(f => f ? { ...f, icon: em } : f);
                    else if (newPanelForm) setNewPanelForm(f => f ? { ...f, icon: em } : f);
                    else if (directIconHabitId) saveIconDirect(directIconHabitId, em);
                    setHabitEmojiPicker(null);
                  }}
                  style={{ width:32, height:32, borderRadius:6, display:"flex", alignItems:"center", justifyContent:"center",
                    cursor:"pointer", fontSize:"1.1rem", border:"1px solid",
                    borderColor: em === currentIcon ? "var(--gold)" : "transparent",
                    background:  em === currentIcon ? "rgba(200,168,75,.15)" : "transparent",
                  }}
                  onMouseEnter={e => { if (em !== currentIcon) { (e.currentTarget as HTMLElement).style.borderColor="var(--gold)"; (e.currentTarget as HTMLElement).style.background="rgba(200,168,75,.1)"; } }}
                  onMouseLeave={e => { if (em !== currentIcon) { (e.currentTarget as HTMLElement).style.borderColor="transparent"; (e.currentTarget as HTMLElement).style.background="transparent"; } }}
                >{em}</div>
              ))}
            </div>
          </div>
        );
      })()}


      {/* ===== NAV ICON PICKER ===== */}
      {navIconPicker && (() => {
        const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
        const vh = typeof window !== "undefined" ? window.innerHeight : 800;
        const pw = 224, ph = 220;
        const left = Math.min(navIconPicker.x + 12, vw - pw - 8);
        const top  = Math.min(navIconPicker.y, vh - ph - 8);
        const saveNavIcon = (em: string) => {
          setSt(prev => { const navIcons = { ...prev.navIcons, [navIconPicker.id]: em }; const next = { ...prev, navIcons }; schedSave(next); return next; });
          setNavIconPicker(null);
        };
        return (
          <>
            <div style={{ position:"fixed", inset:0, zIndex:9998 }} onClick={() => setNavIconPicker(null)} />
            <div onClick={e => e.stopPropagation()} style={{ position:"fixed", left, top, zIndex:9999, background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:10, padding:10, boxShadow:"0 8px 32px rgba(0,0,0,.5)", width:pw }}>
              <div style={{ fontSize:".55rem", color:"var(--text-dim)", fontFamily:"'Space Mono',monospace", textTransform:"uppercase", letterSpacing:".08em", marginBottom:6 }}>Ikona kategorie</div>
              <div style={{ display:"flex", gap:4, marginBottom:6, overflowX:"auto" }}>
                {NAV_LUCIDE_DB.map((cat, i) => (
                  <button key={cat.cat} onClick={() => setNavIconPicker(p => p ? { ...p, cat: i } : p)}
                    style={{ padding:"2px 7px", borderRadius:8, fontSize:".6rem", cursor:"pointer", border:"1px solid", whiteSpace:"nowrap",
                      borderColor: navIconPicker.cat===i ? "var(--gold)" : "var(--border)",
                      background: navIconPicker.cat===i ? "rgba(200,168,75,.1)" : "var(--bg)",
                      color: navIconPicker.cat===i ? "var(--gold)" : "var(--text-dim)" }}
                  >{cat.cat}</button>
                ))}
              </div>
              <div style={{ display:"flex", flexWrap:"wrap", gap:4, maxHeight:140, overflowY:"auto" }}>
                {NAV_LUCIDE_DB[navIconPicker.cat]?.icons.map(name => (
                  <button key={name} onClick={() => saveNavIcon(name)}
                    style={{ width:30, height:30, borderRadius:6, border:"1px solid transparent", background:"transparent", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", color:"var(--text-dim)" }}
                  >{renderNavIcon(name, 14)}</button>
                ))}
              </div>
            </div>
          </>
        );
      })()}

      {/* ===== FLOATING COLOR PICKER (custom col) ===== */}
      {floatColorPicker && (() => {
        const currentColor = (st.customCols || []).find(c => c.id === floatColorPicker.colId)?.color || PANEL_COLORS[0];
        const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
        const vh = typeof window !== "undefined" ? window.innerHeight : 800;
        const pw = 210, ph = 104;
        const left = Math.min(floatColorPicker.x + 8, vw - pw - 8);
        const top  = Math.min(floatColorPicker.y + 8, vh - ph - 8);
        return (
          <>
            <div style={{ position:"fixed", inset:0, zIndex:9998 }} onClick={() => setFloatColorPicker(null)} onContextMenu={e => { e.preventDefault(); setFloatColorPicker(null); }} />
            <div onClick={e => e.stopPropagation()} style={{ position:"fixed", left, top, zIndex:9999, background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:10, padding:10, boxShadow:"0 8px 32px rgba(0,0,0,.5)" }}>
              <div style={{ fontSize:".55rem", color:"var(--text-dim)", fontFamily:"'Space Mono',monospace", textTransform:"uppercase", letterSpacing:".08em", marginBottom:6 }}>Barva panelu</div>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(6, 24px)", gap:6 }}>
                {PANEL_COLORS.map(c => (
                  <div key={c}
                    onMouseDown={e => { e.preventDefault(); saveColColor(floatColorPicker.colId, c); }}
                    style={{ width:24, height:24, borderRadius:"50%", background:c, cursor:"pointer", flexShrink:0,
                      border: c === currentColor ? "2px solid var(--text)" : "2px solid transparent",
                      boxShadow: c === currentColor ? `0 0 0 1px ${c}` : "none",
                      transition:"transform .1s" }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform="scale(1.2)"; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform="scale(1)"; }}
                  />
                ))}
              </div>
            </div>
          </>
        );
      })()}

      {/* ===== CONFIRM DIALOG ===== */}
      {confirmDialog && (() => {
        const W = 280, H = 110;
        const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
        const vh = typeof window !== "undefined" ? window.innerHeight : 800;
        const left = Math.min(Math.max(confirmDialog.x - W / 2, 8), vw - W - 8);
        const top  = Math.min(Math.max(confirmDialog.y + 14, 8), vh - H - 8);
        return (
          <div style={{ position:"fixed", inset:0, zIndex:10000 }} onClick={() => setConfirmDialog(null)}>
            <div onClick={e => e.stopPropagation()} style={{ position:"absolute", left, top, width:W,
              background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:12,
              padding:"16px 18px", boxShadow:"0 8px 32px rgba(0,0,0,.7)" }}>
              <div style={{ fontSize:".85rem", color:"var(--text)", marginBottom:14, lineHeight:1.5 }}>{confirmDialog.message}</div>
              <div style={{ display:"flex", gap:8, justifyContent:"flex-end" }}>
                <button className="form-btn cancel" onClick={() => setConfirmDialog(null)}>Zrušit</button>
                <button className="form-btn save" style={{ background:"rgba(229,62,62,.15)", borderColor:"rgba(229,62,62,.4)", color:"#f87171" }}
                  onClick={() => { confirmDialog.onConfirm(); setConfirmDialog(null); }}>{confirmDialog.confirmLabel ?? "Smazat"}</button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ===== CONTEXT MENU ===== */}
      {ctxMenu && (
        <div id="te-ctx-menu" style={{
          position:"fixed", left: ctxPos.left, top: ctxPos.top,
          background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:12,
          padding:"4px", minWidth:200, zIndex:9999,
          boxShadow:"0 8px 40px rgba(0,0,0,.55)",
        }}>
          {ctxMenu.type === "col" && ctxMenu.colId && (() => {
            const colMeta = allColMeta(st).find(c => c.id === ctxMenu.colId);
            const colName = st.colNames[ctxMenu.colId];
            const isCustom = (st.customCols || []).some(c => c.id === ctxMenu.colId);
            return (
              <>
                <div style={{ padding:"6px 14px 4px", fontSize:".58rem", color:"var(--text-dim)", fontFamily:"'Space Mono',monospace", letterSpacing:".08em", textTransform:"uppercase" }}>
                  {colName?.title || colMeta?.title}
                </div>
                <div style={{ height:1, background:"var(--border)", margin:"3px 6px" }} />
                <CtxItem icon="✏️" label="Přejmenovat panel" onClick={() => {
                  setCtxMenu(null);
                  const current = st.colNames[ctxMenu.colId!]?.title || allColMeta(st).find(c=>c.id===ctxMenu.colId)?.title || "";
                  setColRenameVal(current); setColRenameId(ctxMenu.colId!);
                }} />
                <CtxItem icon="🎨" label="Změnit ikonu" onClick={() => {
                  const colEl = document.querySelector<HTMLElement>(`.col[data-colid="${ctxMenu.colId}"] .col-icon`);
                  const rect = colEl?.getBoundingClientRect();
                  const pw = 300, ph = 280;
                  let x = rect ? rect.left : ctxMenu.x;
                  let y = rect ? rect.bottom + 4 : ctxMenu.y;
                  if (x + pw > window.innerWidth)  x = window.innerWidth  - pw - 8;
                  if (y + ph > window.innerHeight) y = (rect?.top ?? ctxMenu.y) - ph - 4;
                  setCtxMenu(null);
                  setFloatPicker({ colId: ctxMenu.colId!, x, y, cat: -1 });
                }} />
                {isCustom && <CtxItem icon="🖌️" label="Změnit barvu" onClick={() => {
                  setCtxMenu(null);
                  setFloatColorPicker({ colId: ctxMenu.colId!, x: ctxMenu.x, y: ctxMenu.y });
                }} />}
                <div style={{ height:1, background:"var(--border)", margin:"3px 6px" }} />
                {isCustom ? (
                  <CtxItem icon="🗑" label="Smazat panel" danger onClick={() => {
                    const cnt = getActiveHabits(ctxMenu.colId!, st).length;
                    const doDelete = () => { setCtxMenu(null); deleteCustomPanel(ctxMenu.colId!); };
                    if (cnt > 0) { setCtxMenu(null); setConfirmDialog({ message: `Panel obsahuje ${cnt} ${cnt===1?"položku":cnt<5?"položky":"položek"}. Opravdu smazat?`, onConfirm: doDelete, x: ctxMenu.x, y: ctxMenu.y }); } else doDelete();
                  }} />
                ) : (
                  <CtxItem icon="🔄" label="Obnovit výchozí název" onClick={() => {
                    setCtxMenu(null);
                    setSt(prev => {
                      const colNames = { ...prev.colNames, [ctxMenu.colId!]: { ...(prev.colNames[ctxMenu.colId!]||{}) } };
                      delete colNames[ctxMenu.colId!].title;
                      const next = { ...prev, colNames }; schedSave(next); return next;
                    });
                  }} />
                )}
              </>
            );
          })()}

          {ctxMenu.type === "nav" && ctxMenu.navId && (() => {
            const nid = ctxMenu.navId!;
            const isGroup = nid.startsWith("grp_");
            const node = orderedNav.find(n => n.id === nid);
            const label = node?.label ?? nid;
            const icon  = node?.type === "item" ? node.icon : "▾";
            const hasCustomLabel = !!st.navLabels?.[nid];
            const isItemCustom = node?.type === "item" && node.isCustom;
            const PROTECTED_IDS = ["habits", "timer", "control"];
            const isDeletable = !isGroup && !PROTECTED_IDS.includes(nid);
            const Div = () => <div style={{ height:1, background:"var(--border)", margin:"3px 6px" }} />;
            return (
              <>
                <div style={{ padding:"6px 14px 4px", fontSize:".58rem", color:"var(--text-dim)", fontFamily:"'Space Mono',monospace", letterSpacing:".08em", textTransform:"uppercase" }}>
                  {icon} {label}
                </div>
                <Div />
                <CtxItem icon="✏️" label="Přejmenovat" onClick={() => { setCtxMenu(null); setNavRenameId(nid); }} />
                <CtxItem icon="↑" label="Přesunout nahoru" onClick={() => { moveNavItem(nid, -1); setCtxMenu(null); }} />
                <CtxItem icon="↓" label="Přesunout dolů" onClick={() => { moveNavItem(nid, 1); setCtxMenu(null); }} />
                <Div />
                <CtxItem icon="＋" label="Přidat sekci" onClick={() => { setCtxMenu(null); addNavItem(); }} />
                <Div />
                {isGroup && (
                  <CtxItem icon="🗑" label="Rozpustit skupinu" danger onClick={() => { setCtxMenu(null); deleteNavGroup(nid); }} />
                )}
                {!isGroup && hasCustomLabel && (
                  <CtxItem icon="🔄" label="Obnovit výchozí název" onClick={() => {
                    setSt(prev => { const nl = { ...prev.navLabels }; delete nl[nid]; const next = { ...prev, navLabels: nl }; schedSave(next); return next; });
                    setCtxMenu(null);
                  }} />
                )}
                {isDeletable && (
                  <CtxItem icon="🗑" label="Smazat sekci" danger onClick={() => { setCtxMenu(null); deleteNavItem(nid); }} />
                )}
              </>
            );
          })()}
          {ctxMenu.type === "nav-bg" && (() => {
            const Div = () => <div style={{ height:1, background:"var(--border)", margin:"3px 6px" }} />;
            return (
              <>
                <div style={{ padding:"6px 14px 4px", fontSize:".58rem", color:"var(--text-dim)", fontFamily:"'Space Mono',monospace", letterSpacing:".08em", textTransform:"uppercase" }}>
                  Levý panel
                </div>
                <Div />
                <CtxItem icon="＋" label="Přidat sekci" onClick={() => { setCtxMenu(null); addNavItem(); }} />
              </>
            );
          })()}
        </div>
      )}

      {/* Calendar Modal */}
      {calModal && (
        <div className="overlay open" onClick={() => setCalModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="m-header">
              <div className="m-icon">{calHabit?.icon}</div>
              <div>
                <div className="m-title">{calHabit?.name}</div>
                <div className="m-sub">{calColMeta?.title}</div>
              </div>
              <button className="m-close" onClick={() => setCalModal(null)}>✕</button>
            </div>
            {calHabit && (
              <div className="m-stats">
                <div className="m-stat"><div className="m-stat-val">{habitStreak(calHabit.id)}</div><div className="m-stat-lbl">Streak</div></div>
                <div className="m-stat"><div className="m-stat-val">{habitTotal(calHabit.id)}</div><div className="m-stat-lbl">Celkem</div></div>
                <div className="m-stat"><div className="m-stat-val">+{calHabit.xp}</div><div className="m-stat-lbl">XP / den</div></div>
              </div>
            )}
            <div className="cal-nav">
              <button className="cal-nav-btn" onClick={() => setCalMonth(c => { const m=c.month===0?11:c.month-1; const y=c.month===0?c.year-1:c.year; return{year:y,month:m}; })}>←</button>
              <div className="cal-month">{CZ_MONTHS[calMonth.month]} {calMonth.year}</div>
              <button className="cal-nav-btn" onClick={() => setCalMonth(c => { const m=c.month===11?0:c.month+1; const y=c.month===11?c.year+1:c.year; return{year:y,month:m}; })}>→</button>
            </div>
            <div className="cal-wdays">{["Po","Út","St","Čt","Pá","So","Ne"].map(d => <div key={d} className="cal-wday">{d}</div>)}</div>
            <div className="cal-grid">{renderCalGrid()}</div>
            <div className="cal-legend">
              <div className="cal-leg-item"><div className="cal-leg-dot" style={{ background:"var(--green-dim)", border:"1px solid var(--green)" }} />Splněno</div>
              <div className="cal-leg-item"><div className="cal-leg-dot" style={{ background:"var(--red-dim)", border:"1px solid #5a2020" }} />Přeskočeno</div>
              <div className="cal-leg-item"><div className="cal-leg-dot" style={{ background:"var(--surface2)", border:"1px solid var(--border)" }} />Nevyplněno</div>
            </div>
            <div className="cal-hint">Klikni na den pro změnu stavu · Zpětně editovatelné</div>
          </div>
        </div>
      )}

      {/* ===== MAIN AREA ===== */}
      <div id="mainArea">

          {/* HEADER */}
          <header>
            <div className="header-inner">
              <div />
              <div className="header-center">
                {page === "habits" ? (<>
                  <button className="day-nav-btn" disabled={viewOffset <= -30} onClick={() => navDay(-1)}>←</button>
                  <div style={{ display:"flex", flexDirection:"column", alignItems:"center", minWidth:260 }}>
                    <div className="date-big">{dateFmt.toUpperCase()}</div>
                    {isReadonly && <div style={{ fontSize:".6rem", color:"#facc15", opacity:.8, letterSpacing:".05em", marginTop:2 }}>📅 historický den — editace se ukládá</div>}
                  </div>
                  <button className="day-nav-btn" disabled={viewOffset >= 0} onClick={() => navDay(1)}>→</button>
                  <button className="day-nav-today-btn" style={{ visibility: isReadonly?"visible":"hidden" }} onClick={() => setViewOffset(0)} title="Dnes">⊙</button>
                </>) : (
                  (() => {
                    const staticDef = STATIC_NAV_DEFS.find(d => d.id === page);
                    const navNode   = orderedNav.find(n => n.id === page);
                    const icon  = st.navIcons?.[page] ?? staticDef?.icon ?? (navNode?.type === "item" ? navNode.icon : "") ?? "";
                    const PAGE_LABELS: Record<string,string> = { changelog:"Co je nového", landing:"Přehled" };
                    const label = st.navLabels?.[page] ?? staticDef?.defaultLabel ?? navNode?.label ?? PAGE_LABELS[page] ?? page;
                    const pageIcon = page === "changelog" ? "🆕" : icon;
                    const subtitle = PAGE_SUBTITLES[page];
                    return (
                      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:2 }}>
                        <div style={{ display:"flex", alignItems:"center", gap:9 }}>
                          {pageIcon && <span style={{ fontSize:"1.2rem", lineHeight:1, display:"flex", alignItems:"center" }}>{renderNavIcon(pageIcon, 20)}</span>}
                          <span style={{ fontFamily:"'Lexend',sans-serif", fontWeight:800, fontSize:"1.35rem", letterSpacing:".02em", lineHeight:1.1, color: page==="changelog" ? "var(--gold)" : "var(--text)" }}>{label}</span>
                          {page==="changelog" && <span className="nav-badge">v{TRADING_CL_VERSION}</span>}
                          {(page==="wf_masaze" || page==="wf_vyvoj" || page==="wf_beta1" || page==="wf_trading" || page==="wf_personal") && <span className="nav-badge" style={{ cursor:"pointer" }} onClick={() => setWorkflowyChangelog(true)}>v{WORKFLOWY_CL_VERSION}</span>}
                        </div>
                        {subtitle && <div style={{ fontSize:".6rem", color:"var(--text-dim)", letterSpacing:".03em" }}>{subtitle}</div>}
                      </div>
                    );
                  })()
                )}
              </div>
              <div className="player-bar">
                {page === "habits" && (
                  <button
                    onClick={() => { const n = !showXp; setShowXp(n); localStorage.setItem("te_showXp", String(n)); }}
                    title={showXp ? "Skrýt XP" : "Zobrazit XP"}
                    style={{ background: showXp ? "rgba(200,168,75,.15)" : "var(--surface2)",
                      border: "1px solid " + (showXp ? "var(--gold-dim)" : "var(--border)"),
                      color: showXp ? "var(--gold)" : "var(--text-dim)",
                      borderRadius:7, padding:"4px 9px", fontSize:".6rem", fontFamily:"'Space Mono',monospace",
                      fontWeight:700, cursor:"pointer", letterSpacing:".05em", transition:"all .15s" }}
                  >XP</button>
                )}
                <div className="header-stats">
                  <div className="tier-name" style={{ color: SUB_COLORS[ld.subKey] }}>{TIER_DEFS[ld.tier].name}</div>
                  <div className="xp-wrap">
                    <div className="xp-bg">
                      <div ref={xpBarRef} className="xp-fill" style={{ width: ld.needed>0 ? Math.min(100, Math.round((ld.prog/ld.needed)*100))+"%" : "0%" }} />
                    </div>
                    <div className="xp-nums">{ld.prog} / {ld.needed} XP</div>
                  </div>
                </div>
                <div className={`avatar sub-${ld.subKey}`}>{ld.level}</div>
              </div>
            </div>
          </header>

          {/* PAGE: LANDING */}
          <div className={`page${page==="landing"?" active":""}`} style={{ overflowY:"auto" }}>
            <Prehled ld={ld} st={st} orderedCols={orderedCols} habitMap={habitMap} todayDone={todayDone} todayCount={todayCount} isReadonly={isReadonly} seedTestData={seedTestData} />
          </div>

          {/* PAGE: HABITS */}
          <div className={`page${page==="habits"?" active":""}`} style={{ overflow:"hidden", position:"relative" }} onContextMenu={e => e.preventDefault()}>
            <Navyky
              st={st} setSt={setSt} orderedCols={orderedCols} habitMap={habitMap}
              todayDone={todayDone} todayCount={todayCount}
              viewOffset={viewOffset} isReadonly={isReadonly} showXp={showXp}
              highlightHabitId={highlightHabitId}
              editForm={editForm} setEditForm={setEditForm}
              addForm={addForm} setAddForm={setAddForm}
              colRenameId={colRenameId} setColRenameId={setColRenameId}
              colRenameVal={colRenameVal} setColRenameVal={setColRenameVal}
              colRenameRef={colRenameRef}
              pendingNewColId={pendingNewColId} setPendingNewColId={setPendingNewColId}
              floatPicker={floatPicker} setFloatPicker={setFloatPicker}
              viewOffsetRef={viewOffsetRef} blockNextContextMenuRef={blockNextContextMenuRef}
              historyEditWarnedRef={historyEditWarnedRef}
              onCardMouseDown={onCardMouseDown} onCardContextMenu={onCardContextMenu}
              toggleHabit={toggleHabit} repAdd={repAdd} repReset={repReset}
              deactivateHabit={deactivateHabit} saveEdit={saveEdit} saveNewHabit={saveNewHabit}
              onIconClick={onIconClick} onShowCalendar={onShowCalendar}
              toggleHabitHistory={toggleHabitHistory}
              onColHeaderMouseDown={onColHeaderMouseDown} onColContextMenu={onColContextMenu}
              saveColRename={saveColRename} deleteCustomPanel={deleteCustomPanel}
              setConfirmDialog={setConfirmDialog} setFloatColorPicker={setFloatColorPicker}
              setCtxMenu={setCtxMenu} schedSave={schedSave} showToast={showToast}
            />
          </div>

          {/* PAGE: KNOWLEDGE BASE */}
          <div className={`page${page==="control"?" active":""}`} style={{ overflowY:"auto" }}>
            <KnowledgeBase />
          </div>

          {/* SKELETON PAGES — built-in (notes) */}
          {(["notes"] as const).map(pid => {
            const meta: Record<string,{icon:string;title:string;sub:string}> = {
              notes:    { icon:"🗒️", title:"Poznámky",        sub:"Rychlé poznámky, pravidla, playbook." },
            };
            const m = meta[pid];
            return (
              <div key={pid} className={`page${page===pid?" active":""}`} style={{ overflowY:"auto" }}>
                <div className="skeleton-page">
                  <div className="skeleton-page-header">
                    <div className="skeleton-page-title">{m.icon} {m.title}</div>
                    <div className="skeleton-page-sub">{m.sub}</div>
                  </div>
                  <div className="skeleton-coming">
                    <div className="skeleton-coming-icon">{m.icon}</div>
                    <div className="skeleton-coming-title">Připravujeme</div>
                    <div className="skeleton-coming-sub">Tato sekce přijde v některé z dalších verzí.</div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* PAGE: SLOVNÍK POJMŮ */}
          <div className={`page${page==="glossary"?" active":""}`} style={{ overflowY:"auto" }}>
            <Slovnik />
          </div>

          {/* PAGE: DENÍK */}
          <div className={`page${page==="journal"?" active":""}`} style={{ overflowY:"auto" }}>
            <Denik st={st} setSt={setSt} schedSave={schedSave} journalDraft={journalDraft} setJournalDraft={setJournalDraft} journalSaveRef={journalSaveRef} />
          </div>

          {/* PAGE: Q&A */}
          <div className={`page${page==="qa"?" active":""}`} style={{ overflowY:"auto" }}>
            <QaA st={st} setSt={setSt} schedSave={schedSave} />
          </div>

          {/* SKELETON PAGES — custom nav items */}
          {orderedNav.filter((n): n is NavItem => n.type === "item" && (n as NavItem).isCustom).map(item => (
            <div key={item.id} className={`page${page===item.id?" active":""}`} style={{ overflowY:"auto" }}>
              <div className="skeleton-page">
                <div className="skeleton-page-header">
                  <div className="skeleton-page-title">{item.icon} {item.label}</div>
                  <div className="skeleton-page-sub">Vlastní sekce — obsah bude doplněn.</div>
                </div>
                <div className="skeleton-coming">
                  <div className="skeleton-coming-icon">{item.icon}</div>
                  <div className="skeleton-coming-title">Prázdná sekce</div>
                  <div className="skeleton-coming-sub">Pravým klikem na název v levém panelu ji můžeš přejmenovat nebo smazat.</div>
                </div>
              </div>
            </div>
          ))}

          {/* PAGE: TIMER */}
          <div className={`page${page==="timer"?" active":""}`} style={{ overflowY:"auto" }}>
            <Timer
              timerH={timerH} timerM={timerM} timerS={timerS}
              timerName={timerName} timerSound={timerSound}
              timerRemaining={timerRemaining} timerRunning={timerRunning}
              timerInfoRef={timerInfoRef}
              setTimerH={setTimerH} setTimerM={setTimerM} setTimerS={setTimerS}
              setTimerName={setTimerName} setTimerSound={setTimerSound}
              timerStart={timerStart} timerStop={timerStop}
              playAlarm={playAlarm} stopLoopingAlarm={stopLoopingAlarm} loopingAlarmActive={loopingAlarmActive}
              ambientActive={ambientActive} startAmbient={startAmbient} stopAmbient={stopAmbient} fmtDur={fmtDur}
              st={st} setSt={setSt} schedSave={schedSave}
            />
          </div>

          {/* PAGE: WF: Vývoj */}
          <div className={`page${page==="wf_vyvoj"?" active":""}`} style={{ overflow:"auto" }}>
            <WorkflowyAdapter stateKey="wfVyvoj" isActive={page==="wf_vyvoj"} st={st} setSt={setSt} schedSave={schedSave} showChangelog={workflowyChangelog && page==="wf_vyvoj"} onChangelogClose={() => setWorkflowyChangelog(false)} />
          </div>

          {/* PAGE: WF: Beta 1 */}
          <div className={`page${page==="wf_beta1"?" active":""}`} style={{ overflow:"auto" }}>
            <WorkflowyAdapter stateKey="wfBeta1" isActive={page==="wf_beta1"} st={st} setSt={setSt} schedSave={schedSave} showChangelog={workflowyChangelog && page==="wf_beta1"} onChangelogClose={() => setWorkflowyChangelog(false)} />
          </div>

          {/* PAGE: WF: Masáže */}
          <div className={`page${page==="wf_masaze"?" active":""}`} style={{ overflow:"auto" }}>
            <WorkflowyAdapter stateKey="wfNodes" isActive={page==="wf_masaze"} st={st} setSt={setSt} schedSave={schedSave} showChangelog={workflowyChangelog && page==="wf_masaze"} onChangelogClose={() => setWorkflowyChangelog(false)} />
          </div>

          {/* PAGE: WF: Trading */}
          <div className={`page${page==="wf_trading"?" active":""}`} style={{ overflow:"auto" }}>
            <WorkflowyAdapter stateKey="wfTrading" isActive={page==="wf_trading"} st={st} setSt={setSt} schedSave={schedSave} showChangelog={workflowyChangelog && page==="wf_trading"} onChangelogClose={() => setWorkflowyChangelog(false)} />
          </div>

          {/* PAGE: WF: Osobní */}
          <div className={`page${page==="wf_personal"?" active":""}`} style={{ overflow:"auto" }}>
            <WorkflowyAdapter stateKey="wfPersonal" isActive={page==="wf_personal"} st={st} setSt={setSt} schedSave={schedSave} showChangelog={workflowyChangelog && page==="wf_personal"} onChangelogClose={() => setWorkflowyChangelog(false)} />
          </div>

          {/* CHANGELOG */}
          <div className={`page${page==="changelog"?" active":""}`} style={{ overflowY:"auto" }}>
            <CoJeNoveho clFilter={clFilter} setClFilter={setClFilter} />
          </div>

      </div>{/* /mainArea */}

      {/* ===== GLOBAL SEARCH ===== */}
      {searchOpen && (
        <div className="search-overlay" onClick={() => setSearchOpen(false)}>
          <div className="search-modal" onClick={e => e.stopPropagation()}>
            <div className="search-input-wrap">
              <span className="search-icon">🔍</span>
              <input
                ref={searchInputRef}
                className="search-input"
                value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setSearchIdx(0); }}
                placeholder="Hledat návyky..."
                onKeyDown={e => {
                  if (e.key === "Escape") { setSearchOpen(false); }
                  else if (e.key === "ArrowDown") { e.preventDefault(); setSearchIdx(i => Math.min(i + 1, searchResults.length - 1)); }
                  else if (e.key === "ArrowUp")   { e.preventDefault(); setSearchIdx(i => Math.max(i - 1, 0)); }
                  else if (e.key === "Enter") {
                    const r = searchResults.length === 1 ? searchResults[0] : searchResults[searchIdx];
                    if (r) { setPage("habits"); setHighlightHabitId(r.habit.id); setSearchOpen(false); }
                  }
                }}
              />
              <kbd className="search-esc">Esc</kbd>
            </div>
            {searchQuery.trim() && (
              <div className="search-results">
                {searchResults.length === 0 ? (
                  <div className="search-empty">Nic nenalezeno pro „{searchQuery}"</div>
                ) : (<>
                  <div className="search-section-label">NÁVYKY — {searchResults.length} výsledk{searchResults.length === 1 ? "" : searchResults.length < 5 ? "y" : "ů"}</div>
                  {searchResults.map((r, i) => (
                    <div
                      key={r.habit.id}
                      className={`search-result-item${i === searchIdx ? " active" : ""}`}
                      onMouseEnter={() => setSearchIdx(i)}
                      onClick={() => { setPage("habits"); setHighlightHabitId(r.habit.id); setSearchOpen(false); }}
                    >
                      <span className="search-result-icon">{r.habit.icon}</span>
                      <span className="search-result-name">{r.habit.name}</span>
                      <span className="search-result-meta">{r.colTitle}</span>
                    </div>
                  ))}
                </>)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== Firebase auth badge ===== */}
      {authReady && (
        <div style={{ position:"fixed", bottom:16, right:16, zIndex:9999, display:"flex", alignItems:"center", gap:8 }}>
          <button onClick={handleSyncNow} title="Synchronizovat data do cloudu"
            style={{ background: syncStatus === "done" ? "var(--gold)" : "var(--surface)", border:"1px solid var(--border)", borderRadius:8, color: syncStatus === "done" ? "#000" : "var(--text)", fontSize:".78rem", padding:"6px 14px", cursor: syncStatus === "saving" ? "wait" : "pointer", display:"flex", alignItems:"center", gap:6, transition:"background .3s" }}>
            {syncStatus === "saving" ? "⏳ Ukládám…" : syncStatus === "done" ? "✓ Uloženo" : "☁ Sync"}
          </button>
          {user ? (
            <>
              {user.photoURL && <img src={user.photoURL} alt="" style={{ width:28, height:28, borderRadius:"50%", border:"2px solid var(--gold)" }} />}
              <span style={{ fontSize:".72rem", color:"var(--text-dim)", maxWidth:140, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{user.displayName ?? user.email}</span>
              <button onClick={signOut} title="Odhlásit se"
                style={{ background:"var(--surface)", border:"1px solid var(--border)", borderRadius:8, color:"var(--text-dim)", fontSize:".72rem", padding:"4px 10px", cursor:"pointer" }}>
                Odhlásit
              </button>
            </>
          ) : (
            <button onClick={signIn} title="Přihlásit se přes Google"
              style={{ background:"var(--surface)", border:"1px solid var(--border)", borderRadius:8, color:"var(--text)", fontSize:".78rem", padding:"6px 14px", cursor:"pointer", display:"flex", alignItems:"center", gap:6 }}>
              <span>🔐</span> Přihlásit se
            </button>
          )}
        </div>
      )}
      </>
      </div>{/* siteMain */}
    </div>
  );
}
