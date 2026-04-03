// ===== TYPY & ROZHRANÍ =====

export interface InlineLink {
  start: number;
  end: number;
  url: string;
}

export interface WfNode {
  id: string;
  title: string;
  url?: string;       // deprecated — backward compat pro staré uzly
  links?: InlineLink[]; // inline linky na části textu
  children: WfNode[];
  collapsed?: boolean;
  done?: boolean;
}

export interface WfCol {
  id: string;
  title: string;
  nodes: WfNode[];
  focusId?: string; // ID uzlu, na který je panel zaměřen (zoom)
  color?: string;
  hideCompleted?: boolean; // skrýt přeškrtnuté nody
}

export interface Level {
  level: number; tier: number; sub: number; title: string;
  avatar: string; subKey: string; xpNeeded: number; xpFrom: number;
}

export interface Habit {
  id: string; name: string; icon: string; xp: number; stat: string;
  colId: string; repeat?: boolean; repeatTarget?: number; repeatUnit?: string; url?: string;
}

export interface LogEntry { txt: string; xp: number | null; color: string; t: string; }
export interface DailySnap { done: string[]; count: Record<string, number>; activeIds?: string[]; }

export interface AppState {
  xp: number; level: number; streak: number; lastDate: string;
  todayDone: string[]; todayCount: Record<string, number>;
  total: number; perfectDays: number;
  hcount: Record<string, number>;
  unlocked: string[];
  log: LogEntry[];
  stats: Record<string, number>;
  hist: Record<string, Record<string, string>>;
  colPerfect: Record<string, number>;
  colOrder: Record<string, string[]>;
  colPositions: string[];
  activeZvyks: Record<string, string[]>;
  customZvyks: Habit[];
  zvykOverrides: Record<string, Partial<Habit>>;
  deletedZvyks: string[];
  colNames: Record<string, { title?: string; icon?: string }>;
  customCols: { id: string; title: string; icon: string; color?: string }[];
  dailySnaps: Record<string, DailySnap>;
  journalNotes: Record<string, string>;
  journalTags?: string[];
  journalHashtags?: string[];
  qaNotes?: Record<string, { question: string; answer: string }>;
  qaTags?: string[];
  qaHashtags?: string[];
  timerHistory: { id: string; name: string; duration: number; started: string; stopped: string | null }[];
  timerCustomSound: string | null;
  timerCustomSoundName: string | null;
  navOrder: string[];
  navLabels: Record<string, string>;
  navIcons: Record<string, string>;
  navGroupItems: Record<string, string[]>;
  navCollapsed: string[];
  staticNavOrder?: string[];
  wfNodes?: WfCol[];
  wfVyvoj?: WfCol[];
  wfBeta1?: WfCol[];
  wfTrading?: WfCol[];
  wfPersonal?: WfCol[];
  wfMasaze?: WfCol[];
  wfClipboard?: WfNode[];
}

export interface CtxMenu {
  x: number; y: number;
  type: "col" | "nav" | "nav-bg";
  habitId?: string;
  colId?: string;
  navId?: string;
}

export interface EditForm {
  habitId: string;
  name: string; icon: string; xp: number; stat: string;
  repeat: boolean; repeatTarget: number; repeatUnit: string; url: string;
}
