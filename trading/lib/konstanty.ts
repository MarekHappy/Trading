// ===== KONSTANTY =====
import type { AppState, Habit, Level } from "./typy";

export const TIER_DEFS = [
  { name: "Nováček",      icon: "🐣", xpPer: 100 },
  { name: "Pozorovatel",  icon: "🧐", xpPer: 250 },
  { name: "Analytik",     icon: "🕵️", xpPer: 500 },
  { name: "Stratég",      icon: "♞",  xpPer: 900 },
  { name: "Exekutor",     icon: "🚀", xpPer: 1500 },
  { name: "Disciplinovaný",icon:"🏰", xpPer: 2500 },
  { name: "Mistr",        icon: "🐉", xpPer: 4000 },
  { name: "Legenda",      icon: "👑", xpPer: 6000 },
  { name: "Mudrc",        icon: "☯️", xpPer: 9000 },
];

export const SUB_NAMES  = ["Bronzový", "Stříbrný", "Zlatý"];
export const SUB_KEYS   = ["bronze",   "silver",   "gold"];
export const SUB_COLORS: Record<string, string> = { bronze: "#cd7f32", silver: "#d0d0d0", gold: "#f0c040" };

export const LEVELS: Level[] = [];
let _cum = 0;
for (let ti = 0; ti < TIER_DEFS.length; ti++) {
  for (let si = 0; si < 3; si++) {
    LEVELS.push({ level: ti * 3 + si + 1, tier: ti, sub: si,
      title: TIER_DEFS[ti].name + " — " + SUB_NAMES[si],
      avatar: TIER_DEFS[ti].icon, subKey: SUB_KEYS[si],
      xpNeeded: TIER_DEFS[ti].xpPer, xpFrom: _cum });
    _cum += TIER_DEFS[ti].xpPer;
  }
}

export const STATS_CFG: Record<string, { label: string; icon: string; color: string }> = {
  discipline: { label: "Disciplína", icon: "⚔️", color: "#4a9eff" },
  analysis:   { label: "Analýza",    icon: "📊", color: "#c8a84b" },
  mindset:    { label: "Mindset",    icon: "🧘", color: "#a78bfa" },
};

// 13 barev — řada 1: oblíbené, řada 2: spektrum, řada 3: přidané
export const PANEL_COLORS = [
  "#8aff16","#67e8f9","#fb923c","#e879f9","#f6e609","#cbd5e1",
];

export const DEFAULT_COL_META = [
  { id: "personal", title: "Spánek",           subtitle: "regenerace & odpočinek", icon: "🌙", cls: "col-personal" },
  { id: "prep",     title: "Příprava",         subtitle: "před otevřením grafu", icon: "📈", cls: "col-prep" },
  { id: "exec",     title: "Exekuce",           subtitle: "disciplína v akci",   icon: "⚡", cls: "col-exec" },
];

export const DEFAULT_NAV = [
  { id:"habits",   icon:"✅", defaultLabel:"Návyky" },
  { id:"timer",    icon:"⏱️", defaultLabel:"Timer" },
  { id:"control",  icon:"📚", defaultLabel:"Knowledge base" },
  { id:"journal",  icon:"📔", defaultLabel:"Deník" },
  { id:"backtest", icon:"📊", defaultLabel:"Backtesting" },
  { id:"notes",    icon:"🗒️", defaultLabel:"Poznámky" },
] as const;

export type DefaultNavId = typeof DEFAULT_NAV[number]["id"];

export const COL_ICONS = ["🌙","🌱","📈","⚡","🎯","🧠","💡","🔥","⚔️","🛡️","📊","🚀","💎","🏆","📋","✅","🎖️","🌊","⭐","♞","🐉","👑","☯️","🐣","🧐","🕵️","🏰"];

export const EMOJI_DB = [
  { cat: "Trading",  emojis: ["📊","📈","📉","💻","🖥️","📰","🗓️","⏱️","🔍","📋","🛡️","🛑","📔","🎯","🚦","🔑","💰","💸","🔔","🔁","📓","🔎","📴"] },
  { cat: "Zdraví",   emojis: ["💧","😴","🧘","🌙","🍳","🥛","🧠","🍵","☕","💊","🩺","💆","🚶","🏃","🏋️","🤸","🏊","🚴"] },
  { cat: "Mindset",  emojis: ["🧘","🧠","🎯","📝","✍️","📖","📚","😌","💭","🪞","🔥","✅","🏆","🥇","⭐","🌟","🚀","💥","📈","⬆️"] },
  { cat: "Ostatní",  emojis: ["❤️","🌍","🕯️","☯️","🙏","💆","📱","📌","🗒️","🔁","🔔","🎉","🎊","🌊","🌈","💎","♞","🐉","👑"] },
];

export const QUEST_LIBRARY: Record<string, Omit<Habit, "colId">[]> = {
  personal: [
    { id: "water",     name: "Vypil jsem 0,5l vody",          icon: "💧", xp: 10, stat: "mindset" },
    { id: "food",      name: "Snídaně před seancí",            icon: "🍳", xp: 10, stat: "mindset" },
    { id: "sleep",     name: "Spal jsem 7+ hodin",             icon: "😴", xp: 15, stat: "mindset" },
    { id: "movement",  name: "Pohyb nebo procházka",           icon: "🚶", xp: 15, stat: "mindset" },
    { id: "breathing", name: "5 minut meditace / dýchání",     icon: "🧘", xp: 15, stat: "mindset" },
    { id: "mood",      name: "Pozamenal jsem si náladu (1–5)", icon: "🎯", xp: 10, stat: "mindset" },
    { id: "clean_eve", name: "Dodržel jsem čistý večer",       icon: "🌙", xp: 20, stat: "mindset" },
    { id: "reading",   name: "Přečetl jsem 10 minut (ne zprávy)", icon: "📚", xp: 10, stat: "mindset" },
  ],
  prep: [
    { id: "software",     name: "Spustit trading software",          icon: "💻", xp: 15, stat: "discipline" },
    { id: "daily_review", name: "Denní náhled trhu (bias zapsat)",   icon: "📰", xp: 25, stat: "analysis" },
    { id: "econ_cal",     name: "Projít ekonomický kalendář",        icon: "🗓️", xp: 15, stat: "analysis" },
    { id: "open_pos",     name: "Zkontrolovat otevřené pozice",      icon: "🔍", xp: 15, stat: "discipline" },
    { id: "alerts",       name: "Nastavit alerty na klíčové levely", icon: "🔔", xp: 15, stat: "analysis" },
    { id: "journal",      name: "Zapsat trade idea / setup",         icon: "📓", xp: 20, stat: "analysis" },
    { id: "backtest",     name: "Backtesting session (10+ barů)",    icon: "🔁", xp: 40, stat: "analysis" },
    { id: "yesterday",    name: "Projít výsledky včerejška",         icon: "📊", xp: 15, stat: "discipline" },
  ],
  exec: [
    { id: "plan",       name: "Obchodoval jsem podle plánu",           icon: "📋", xp: 30, stat: "discipline" },
    { id: "risk",       name: "Ověřil jsem risk před každým vstupem",  icon: "🛡️", xp: 20, stat: "discipline" },
    { id: "loss_limit", name: "Ukočíroval jsem denní loss limit",      icon: "🛑", xp: 35, stat: "discipline" },
    { id: "calm",       name: "Zachoval jsem klid po ztrátové pozici", icon: "🧘", xp: 30, stat: "mindset" },
    { id: "trade_log",  name: "Zapsal jsem proběhlé obchody do deníku",icon: "📔", xp: 20, stat: "discipline" },
    { id: "quality",    name: "Obchodoval jsem jen quality setupy",    icon: "🎯", xp: 25, stat: "analysis" },
    { id: "screen_off", name: "Zavřel jsem obrazovku po splnění cíle", icon: "📴", xp: 20, stat: "discipline" },
    { id: "day_review", name: "Zhodnotil jsem den (dobré / špatné)",   icon: "🔎", xp: 20, stat: "analysis" },
  ],
};

export const DEFAULT_ACTIVE: Record<string, string[]> = {
  personal: ["water", "food", "sleep"],
  prep:     ["software", "daily_review", "journal"],
  exec:     ["plan",   "risk",         "calm"],
};

export const ACHIEVEMENTS = [
  { id: "first",   name: "First Blood",  desc: "Splnět první zvyk",          icon: "⚔️", check: (s: AppState) => s.total >= 1 },
  { id: "streak3", name: "On Fire",      desc: "3 dny v řadě",               icon: "🔥", check: (s: AppState) => s.streak >= 3 },
  { id: "streak7", name: "Week Warrior", desc: "7 dní v řadě",               icon: "📅", check: (s: AppState) => s.streak >= 7 },
  { id: "bt10",    name: "Backtester",   desc: "10× backtesting zvyk",        icon: "🔁", check: (s: AppState) => (s.hcount["backtest"] || 0) >= 10 },
  { id: "lvl3",    name: "Risk Manager", desc: "Dosáhnout level 3",           icon: "🛡️", check: (s: AppState) => s.level >= 3 },
  { id: "lvl5",    name: "Edge Found",   desc: "Dosáhnout level 5",           icon: "🎯", check: (s: AppState) => s.level >= 5 },
  { id: "perfect", name: "Perfect Day",  desc: "Všechny zvyky v 1 den",      icon: "🌟", check: (s: AppState) => s.perfectDays >= 1 },
  { id: "zen5",    name: "Zen Trader",   desc: "5× zachoval klid po ztrátě", icon: "🧘", check: (s: AppState) => (s.hcount["calm"] || 0) >= 5 },
];

export const CZ_DAYS   = ["Neděle", "Pondělí", "Úterý", "Středa", "Čtvrtek", "Pátek", "Sobota"];
export const CZ_MONTHS_GEN = ["ledna","února","března","dubna","května","června","července","srpna","září","října","listopadu","prosince"];
export const CZ_MONTHS = ["Leden","Únor","Březen","Duben","Květen","Červen","Červenec","Srpen","Září","Říjen","Listopad","Prosinec"];
