// ===== POMOCNÉ FUNKCE =====
import type { AppState, Habit } from "./typy";
import { DEFAULT_COL_META, DEFAULT_NAV, DEFAULT_ACTIVE, QUEST_LIBRARY, PANEL_COLORS, LEVELS } from "./konstanty";
import { HISTORICAL_JOURNAL } from "./denik-data";

// ===== Q&A SEED DATA =====
const QA_SEED: Record<string, { question: string; answer: string }> = {
  // ── LEDEN 2026 ──
  "2026-01-05_1736035200000": {
    question: "Co je OrderBlock a jak ho poznám na grafu?",
    answer: "OrderBlock je oblast kde instituce zanechaly stopu svých pokynů — typicky posledních N svíček před výrazným pohybem. Čekám na Pullback zpět do této zóny a vstupuji s SL těsně za hranicí bloku. Čím čistší Rally z OrderBlock vychází, tím větší RR lze čekat.",
  },
  "2026-01-07_1736208000000": {
    question: "Jak čtu VA zónu a co mi říká o ceně?",
    answer: "VA zóna zahrnuje 70 % denního objemu — vymezena VAL dole a VAH nahoře. Otevírá-li cena mimo VA zónu, mám předpoklad pro návrat dovnitř. VPOC je magnetická hladina uprostřed — trh se k ní vrací než se vydá dál.",
  },
  "2026-01-09_1736380800000": {
    question: "Proč je kombinace Timeframe klíčová pro analýzu?",
    answer: "Na vyšším Timeframe (30min, 1h) čtu kontext — kde je Trend, kde jsou OrderBlocky, kde je VA zóna. Na nižším (5min, 1min) hledám přesný Setup a vstup. Chyba nastane, když sleduji jen jeden TF — přijdu o kontext nebo o přesnost.",
  },
  "2026-01-12_1736640000000": {
    question: "Co je FVG a jak ho obchoduji?",
    answer: "FVG vzniká, když rychlý pohyb přeskočí cenovou zónu bez překryvu tří svíček. Trh má tendenci se k mezerám vracet — čekám na Pullback do FVG, vstupuji s Limitkou na okraji mezery a SL za ni. FVG kombinovaný s OrderBlock dává silnou confluence.",
  },
  "2026-01-14_1736812800000": {
    question: "Jak se rozhoduji mezi ES a MES?",
    answer: "Na ES obchoduji standardní Setup — jeden kontrakt = 50 $ na bod. Na MES testuji nové strategie nebo vstupuji v riskové fázi, jeden kontrakt = 5 $ na bod. MES používám také při Challenge s menším kapitálem, kde bych s ES překročil risk limit.",
  },
  "2026-01-16_1736985600000": {
    question: "Jak vypočítám velikost pozice?",
    answer: "Vzorec: kontrakty = (Účet × Risk%) ÷ (vzdálenost SL v bodech × hodnota bodu). Příklad: 50 000 $ účet, risk 1 %, SL = 10 bodů na ES → (500 ÷ 500) = 1 kontrakt. Na MES bych mohl jít na 10 kontraktů se stejným riskem.",
  },
  "2026-01-19_1737244800000": {
    question: "Co je VWAP a proč ho instituce sledují?",
    answer: "VWAP je průměrná cena vážená objemem od otevření relace. Pro instituce je to referenční hladina — nad VWAP nakupují, pod VWAP prodávají. Odmítnutí na VWAP při Pullbacku potvrzuje Setup, přechod přes VWAP je varování.",
  },
  "2026-01-21_1737417600000": {
    question: "Co jsou VWAP deviace a jak je využívám?",
    answer: "VWAP deviace (1. a 2. standardní odchylka) jsou pásma kolem VWAP. 2. deviace bývá statisticky přetažená zóna — tam hledám TP nebo obraty. Vstupuji od 1. deviace při Pullbacku v silném Trendu, cílím na VWAP nebo protilehlou deviaci.",
  },
  "2026-01-23_1737590400000": {
    question: "Co je Flipnutý level a jak ho obchoduji?",
    answer: "Flipnutý level je hladina, která změnila roli — dřívější support se stal resistancí nebo naopak. Po prolomení čekám na retest zpátky na tuto hladinu, pak vstupuji s SL za ni. Kombinuju ho s OrderBlock nebo FVG pro větší confluence.",
  },
  "2026-01-26_1737849600000": {
    question: "Kdy je Setup validní a kdy ne?",
    answer: "Setup je validní, když splňuje všechny podmínky strategie najednou: kontext z vyššího Timeframe souhlasí, vstupuji u key levelu (OrderBlock, FVG, Flipnutý level) a RR je minimálně 1:1,5. Pokud chybí byť jeden element, čekám — žádný Setup je lepší než špatný Setup.",
  },
  "2026-01-28_1738022400000": {
    question: "Jak obchoduji Range?",
    answer: "V Range čekám na okraje zóny a obchoduji odmítnutí — buy u spodní hranice (VAL nebo support), sell u horní (VAH nebo resistance). Používám Volume Profile k potvrzení, kde je VPOC. Breakout z Range obchoduji jen s objemovým potvrzením.",
  },
  "2026-01-30_1738195200000": {
    question: "Co je Backtesting a co z něj zjistím?",
    answer: "Backtesting je procházení historických dat a testování strategie. Zjistím průměrný RR, win rate, maximální drawdown periody a nejlepší Timeframe pro vstup. Bez Backtestingu nevím, jestli mám edge, nebo jen štěstí.",
  },
  // ── ÚNOR 2026 ──
  "2026-02-02_1738454400000": {
    question: "Jak používám Linescope v Atas?",
    answer: "Linescope pracuje v konfiguraci master/slave. Master instance na 30min Timeframe načítá klíčové levely z vyššího rámce a přenáší je do slave na 5min nebo 1min. Tak vidím OrderBlocky a VWAP reference z vyššího TF přímo na nižším grafu bez přepínání.",
  },
  "2026-02-04_1738627200000": {
    question: "Co mi říká Semaforek a kdy mu věřím?",
    answer: "Semaforek signalizuje podmínky pro vstup — zelená = buy bias, červená = sell bias, na 5min Timeframe. Věřím mu, když je v souladu s kontextem z 30min (Trend, VA zóna) a Setup sedí na key levelu (OrderBlock nebo FVG). Semaforek jako izolovaný signál nestačí.",
  },
  "2026-02-06_1738800000000": {
    question: "K čemu slouží BigOrders indikátor?",
    answer: "BigOrders zobrazuje výskyt velkých příkazů na grafu (1min a 5min TF) v Atas. Výskyt BigOrders uprostřed obchodu beru jako varovný signál — silný hráč vstupuje proti mé pozici. Posunu SL blíž a sleduji reakci.",
  },
  "2026-02-09_1739059200000": {
    question: "Co je Powerbar a kdy mě zajímá?",
    answer: "Powerbar v Atas zvýrazňuje svíčky s nadprůměrným objemem a výrazným pohybem — moment kdy instituce táhnou trh. Powerbar ve směru Trendu na OrderBlock potvrzený Semaforkem je silná confluence pro vstup. Powerbar mimo kontext ignoruju.",
  },
  "2026-02-11_1739232000000": {
    question: "Jak čtu 2HH2LL signál?",
    answer: "2HH2LL identifikuje dvojitá maxima nebo minima na 1min Timeframe. Dva Higher Highs po sobě bez nového Low = možný obrat dolů. Používám jako filtr v rámci Setupu — vstupuji v souladu s 2HH2LL signálem, ne proti němu.",
  },
  "2026-02-13_1739404800000": {
    question: "Co je Rain indikátor a jak ho čtu?",
    answer: "Rain je vizualizační nástroj v Atas, typicky na 30min nebo 5min Timeframe spolu s Linescope. Pomáhá číst charakter pohybu — agresivní vs. distribuující trh. Kombinuju ho s Volume Profile a TPO Profile pro celkový obraz aktivity.",
  },
  "2026-02-16_1739664000000": {
    question: "Co je PatternAction a jak ho interpretuji?",
    answer: "PatternAction v Atas automaticky identifikuje opakující se cenové vzory jako podklad pro rozhodnutí. Beru ho jako pomocný filtr — potvrzuje, co už vidím z kontextu (Trend, OrderBlock, FVG). Bez vlastní analýzy ho nepoužívám jako primární signál.",
  },
  "2026-02-18_1739836800000": {
    question: "Jak nastavím workspace pro denní obchodování?",
    answer: "Můj workspace v Atas obsahuje: 30min s Linescope (master), 5min s Linescope (slave) + Semaforek + Rain, 1min s 2HH2LL + BigOrders, Volume Profile denní. Workspace exportuju a zálohuji přes Discord komunitu po každé větší změně nastavení.",
  },
  "2026-02-20_1740009600000": {
    question: "Co je Prop trading a jak funguje?",
    answer: "Prop trading = obchodování se zapůjčeným kapitálem firmy. Trader prochází Challenge, splní podmínky a dostane live účet. Ze zisku si ponechá 70–90 %. Firma jako Apex nabízí různé velikosti účtů s jasně definovanými pravidly drawdownu.",
  },
  "2026-02-23_1740268800000": {
    question: "Jak procházím Challenge bez zbytečného stresu?",
    answer: "Pravidla Challenge jsou pevná: denní drawdown limit, celkový limit, profitní cíl. Obchoduji jako by Challenge byl live — stejný Setup, stejný RR, stejný risk. Snižuju risk na 0,5 % po sérii ztrát a čekám, než se vrátím do rytmu. Backtesting výsledky mi dávají klid.",
  },
  "2026-02-25_1740441600000": {
    question: "Co je Apex a jak se liší od jiných prop firem?",
    answer: "Apex (Apex Trader Funding) nabízí 25k a větší účty s transparentními podmínkami. Challengí mívají opakované výrazné slevy. Podmínky jsou jasné — denní drawdown limit, maximální drawdown a profitní cíl. Testoval jsem na MES při Challenge fázi — méně stresu díky malé hodnotě bodu.",
  },
  "2026-02-27_1740614400000": {
    question: "Jak TPO Profile doplňuje Volume Profile?",
    answer: "TPO Profile zobrazuje čas strávený na každé cenové hladině — základ Market Profile. Volume Profile ukazuje kde byl objem, TPO kde byl čas. Kde jsou oba — silný VPOC i TPO koncentrace — je nejsilnější zóna pro reakci.",
  },
  // ── BŘEZEN 2026 ──
  "2026-03-01_1740787200000": {
    question: "Proč obchoduji Limitku místo market order?",
    answer: "Limitka mi dává přesný vstup na key levelu (OrderBlock, FVG, Flipnutý level). Market order by mě vplnil za horší cenu — zhoršil by RR. Nevýhoda je nezaručené plnění, ale u likvidních trhů jako ES a NQ to většinou nevadí.",
  },
  "2026-03-03_1740960000000": {
    question: "Jak Newsy ovlivňují moje obchodování?",
    answer: "Newsy (NFP, CPI, FOMC) způsobují prudké pohyby, které nezachytí žádný Setup. Před plánovanými Newsy neotevírám nové pozice — označím je do grafu v Atas ráno. Po Newsy čekám 10–15 minut než se trh stabilizuje a Setup opět platí.",
  },
  "2026-03-05_1741132800000": {
    question: "Jak Smartegy komunita ovlivnila můj přístup?",
    answer: "Přes Smartegy a Tonyho Discord kanál jsem přestal obchodovat izolovaně. Sdílení workspace nastavení, Atas konfigurací a live komentáře mi pomohly kalibrovat, kdy je Setup opravdu validní. Komunita je zrcadlo — vidím kde se ostatní mýlí a poznám tím sám sebe.",
  },
  "2026-03-07_1741305600000": {
    question: "Co mi dal MindReboot?",
    answer: "MindReboot zpracoval to, co jiné zdroje přeskakují — psychologické bariéry tradingu: strach ze ztráty, nutkání obchodovat, přetahování SL. Pochopení těchto vzorů mi pomohlo rozeznat, kdy vstupuji z disciplíny a kdy z emocí. Backtesting strategie nestačí — musíš testovat i sebe.",
  },
  "2026-03-09_1741478400000": {
    question: "Jak obchoduji NQ vs. ES?",
    answer: "NQ je volatilnější než ES — větší pohyby, ale také hlučnější falešné signály. Na ES mi Setup funguje konzistentněji. NQ obchoduji hlavně tehdy, kdy je technologický sektor silně v pohybu (po Newsy). Oba sleduji přes Atas — workspace mám oddělený pro každý instrument.",
  },
  "2026-03-11_1741651200000": {
    question: "Kdy je Pullback příležitostí a kdy pastí?",
    answer: "Pullback ve směru Trendu je příležitost — čekám na klíčový level (OrderBlock, FVG, VAL/VAH) a vstupuji s potvrzením. Pullback je past, když jde příliš hluboko za strukturu nebo přijde bez objemového signálu. Volume Profile a Semaforek mi pomáhají rozlišit.",
  },
  "2026-03-12_1741737600000": {
    question: "Proč si uchovávám záznamy drawdown period?",
    answer: "Každá zisková strategie prochází drawdown obdobími — bez záznamu si je mozek pamatuje jako katastrofu, s daty jsou jen statistika. Záznamy mi ukáží průměrnou délku drawdownu, maximální počet ztrát za sebou, a kdy jsem se z nich vždy dostal. To dává klid v těžkých dnech Challenge.",
  },
  "2026-03-13_1741824000000": {
    question: "Co dělám před každou obchodní seancí?",
    answer: "Ráno projdu grafy: označím Newsy, identifikuji VA zónu z předchozího dne (VAH, VAL, VPOC), zobrazím VWAP a klíčové OrderBlocky přes Linescope. Pak definuji biasy — odkud a kam má smysl obchodovat. Bez přípravy reaguji z emocí, ne ze systému.",
  },
  "2026-03-14_1741910400000": {
    question: "Jak vím, kdy ukončit obchodní den?",
    answer: "Ukončím den při dosažení denního profitního cíle (1–2 R), dosažení 50 % denního drawdown limitu (Challenge pravidlo), nebo po třetím SL v řadě. Také končím pokud Setup přestane být čistý — Newsy, abnormální volatilita nebo mentální únava.",
  },
  "2026-03-15_1741996800000": {
    question: "Co je CL a proč si ho hlídám i když ho neobchoduji?",
    answer: "CL jsou Crude Oil futures — velmi volatilní, citlivé na geopolitiku a zásoby. Neobchoduji CL přímo, ale sleduji ho kvůli korelaci se sentimentem. Silný pohyb na CL může ovlivnit ES a NQ — indikátor rizikového apetitu trhu.",
  },
  "2026-03-15_1742000000000": {
    question: "Co je GC a jak ho čtu v kontextu trhu?",
    answer: "GC jsou Gold futures — korelují inverzně s dolarem a fungují jako bezpečný přístav. Když GC rychle roste, trh je v risk-off módu — pro ES to obvykle znamená tlak dolů. Sleduji ho jako doplňkový kontext, ne jako primární Backtesting podklad.",
  },
  "2026-03-15_1742010000000": {
    question: "Jak používám VAH a VAL pro ranní bias?",
    answer: "VAH a VAL z předchozího dne jsou první reference ráno. Otevírá-li ES nad VAH předchozího dne — bias je bullish, pod VAL — bearish. Breakout z VA zóny s potvrzením objemu bývá dobré momentum Setup. VPOC mezi VAH a VAL je magnetická zóna.",
  },
  "2026-03-15_1742020000000": {
    question: "Co je edge a jak vím, že ho mám?",
    answer: "Edge je statistická výhoda strategie v čase. Vím, že edge existuje když Backtesting na 100+ obchodech ukazuje kladný EV a win rate × průměrný RR > 1. Výsledky musí být konzistentní napříč různými Timeframe a trhy (ES, NQ). Bez dat je edge jen přesvědčení.",
  },
  "2026-03-15_1742030000000": {
    question: "Proč Quantower jako alternativa k Atas?",
    answer: "Quantower je charting platforma vhodná pro přehledové sledování více trhů najednou — ES, NQ, GC, CL. Používám ji pro monitoring, zatímco Atas je pro aktivní obchodování s Linescope, Semaforek a dalšími indikátory. Workspace v Quantower je jednodušší na sdílení.",
  },
  "2026-03-15_1742040000000": {
    question: "Co mi TPO tvar říká o charakteru dne?",
    answer: "TPO Profile tvar signalizuje typ dne: D-shape (symetrický) = range den, P-shape (kupující přebírají) = bullish rotace, b-shape = bearish rotace. Asymetrický TPO naznačuje Trend den — kombinuju s VPOC a Volume Profile pro výběr biasu.",
  },
  "2026-03-15_1742050000000": {
    question: "Co dělám první věc po ztrátovém dni?",
    answer: "Nejdřív zavřu Atas a počítač — žádné revenge obchodování. Pak zapíši do záznamu: byl to špatný Setup nebo dobrý Setup a smůla? Projdu každý obchod objektivně. Pokud tři nebo více ztrát z vadného Setup — snížím risk na 0,5 % a provedu Backtesting dané situace.",
  },
};

export function defaultState(): AppState {
  return {
    xp: 0, level: 1, streak: 0, lastDate: "", todayDone: [], todayCount: {},
    total: 0, perfectDays: 0, hcount: {}, unlocked: [], log: [],
    stats: { discipline: 0, analysis: 0, mindset: 0 },
    hist: {}, colPerfect: {}, colOrder: {},
    colPositions: DEFAULT_COL_META.map(c => c.id),
    activeZvyks: JSON.parse(JSON.stringify(DEFAULT_ACTIVE)),
    customZvyks: [], zvykOverrides: {}, deletedZvyks: [],
    colNames: {}, dailySnaps: {}, journalNotes: { ...HISTORICAL_JOURNAL }, qaNotes: { ...QA_SEED }, customCols: [], timerHistory: [], timerCustomSound: null, timerCustomSoundName: null,
    navOrder: DEFAULT_NAV.map(n => n.id), navLabels: {}, navIcons: {}, navGroupItems: {}, navCollapsed: [],
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem("te_v1");
    if (raw) {
      const s = JSON.parse(raw) as AppState;
      const d = defaultState();
      const result = { ...d, ...s,
        stats: { ...d.stats, ...(s.stats || {}) },
        activeZvyks: s.activeZvyks || JSON.parse(JSON.stringify(DEFAULT_ACTIVE)),
        dailySnaps: s.dailySnaps || {},
        journalNotes: { ...HISTORICAL_JOURNAL, ...(s.journalNotes || {}) },
        qaNotes: { ...QA_SEED, ...(s.qaNotes ?? {}) },
        colPositions: s.colPositions || DEFAULT_COL_META.map(c => c.id),
        customCols: s.customCols || [],
        timerHistory: s.timerHistory || [],
        timerCustomSound: s.timerCustomSound || null,
        timerCustomSoundName: s.timerCustomSoundName || null,
        navIcons: s.navIcons || {},
      };
      // Migrace: mindMaps* → wf* klíče (jednorázově)
      if (!result.wfNodes?.length && (result as any).mindMaps?.length) {
        result.wfNodes = (result as any).mindMaps;
      }
      if (!result.wfVyvoj?.length && (result as any).mindMapsVyvoj?.length) {
        result.wfVyvoj = (result as any).mindMapsVyvoj;
      }
      if (!result.wfBeta1?.length && (result as any).mindMapsBeta1?.length) {
        result.wfBeta1 = (result as any).mindMapsBeta1;
      }
      if (!result.wfTrading?.length && (result as any).mindMapsTrading?.length) {
        result.wfTrading = (result as any).mindMapsTrading;
      }
      if (!result.wfPersonal?.length && (result as any).mindMapsPersonal?.length) {
        result.wfPersonal = (result as any).mindMapsPersonal;
      }
      return result;
    }
  } catch {}
  return defaultState();
}

export function todayStr(): string {
  const now = new Date();
  if (now.getHours() < 1) now.setDate(now.getDate() - 1);
  return now.toISOString().split("T")[0];
}

export function offsetToDate(offset: number): string {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return d.toISOString().split("T")[0];
}

export function allColMeta(st: AppState) {
  return [...DEFAULT_COL_META, ...(st.customCols || []).map(c => ({ ...c, cls: "col-custom", subtitle: "", color: c.color || PANEL_COLORS[0] }))];
}

export function buildHabitMap(st: AppState): Map<string, Habit> {
  const map = new Map<string, Habit>();
  for (const col of allColMeta(st)) {
    const lib = QUEST_LIBRARY[col.id] || [];
    for (const h of lib) {
      if (st.deletedZvyks.includes(h.id)) continue;
      const override = st.zvykOverrides[h.id];
      map.set(h.id, { ...h, colId: col.id, ...(override || {}) } as Habit);
    }
    for (const q of st.customZvyks) {
      if (q.colId === col.id && !st.deletedZvyks.includes(q.id)) {
        const override = st.zvykOverrides[q.id];
        map.set(q.id, override ? { ...q, ...override } as Habit : q);
      }
    }
  }
  return map;
}

export function getActiveHabits(colId: string, st: AppState, map?: Map<string, Habit>): Habit[] {
  const habitMap = map ?? buildHabitMap(st);
  const active = st.activeZvyks[colId] || [];
  const activeSet = new Set(active);
  const order  = st.colOrder[colId] || active;
  const seen = new Set<string>();
  const result: Habit[] = [];
  for (const id of order) {
    if (!seen.has(id) && activeSet.has(id) && habitMap.has(id)) {
      result.push(habitMap.get(id)!); seen.add(id);
    }
  }
  for (const id of active) {
    if (!seen.has(id) && habitMap.has(id)) {
      result.push(habitMap.get(id)!); seen.add(id);
    }
  }
  return result;
}

export function getAllActiveHabits(st: AppState): Habit[] {
  return allColMeta(st).flatMap(c => getActiveHabits(c.id, st));
}

export function recalcFromHist(st: AppState): Pick<AppState, "xp"|"level"|"total"|"stats"|"hcount"|"streak"|"perfectDays"> {
  const habitMap = buildHabitMap(st);
  const hcount: Record<string, number> = {};
  let total = 0;
  const stats: Record<string, number> = { discipline: 0, analysis: 0, mindset: 0 };
  let xp = 0;
  for (const habitId in st.hist) {
    const h = habitMap.get(habitId);
    if (!h) continue;
    for (const ds in st.hist[habitId]) {
      if (st.hist[habitId][ds] === "done") {
        hcount[habitId] = (hcount[habitId] || 0) + 1;
        total++; stats[h.stat] = (stats[h.stat] || 0) + h.xp; xp += h.xp;
      }
    }
  }
  for (const habitId of st.todayDone) {
    const h = habitMap.get(habitId);
    if (!h) continue;
    hcount[habitId] = (hcount[habitId] || 0) + 1;
    total++; stats[h.stat] = (stats[h.stat] || 0) + h.xp; xp += h.xp;
  }
  let streak = st.todayDone.length > 0 ? 1 : 0;
  for (let i = 1; i <= 365; i++) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const ds = d.toISOString().split("T")[0];
    const snap = st.dailySnaps?.[ds];
    if (snap && snap.done.length > 0) streak++; else break;
  }
  const allActiveCount = getAllActiveHabits(st).length;
  let perfectDays = allActiveCount > 0 && st.todayDone.length >= allActiveCount ? 1 : 0;
  for (const ds in st.dailySnaps) {
    const snap = st.dailySnaps[ds];
    const checkCount = snap.activeIds?.length ?? allActiveCount;
    if (checkCount > 0 && snap.done.length >= checkCount) perfectDays++;
  }
  const level = getLvl(xp).level;
  return { xp, level, total, stats: stats as AppState["stats"], hcount, streak, perfectDays };
}

export function getLvl(xp: number) {
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (xp >= LEVELS[i].xpFrom) {
      const l = LEVELS[i];
      const nextXp = i < LEVELS.length - 1 ? LEVELS[i+1].xpFrom : l.xpFrom + l.xpNeeded;
      return { level: l.level, title: l.title, avatar: l.avatar, subKey: l.subKey,
               prog: xp - l.xpFrom, needed: nextXp - l.xpFrom, tier: l.tier };
    }
  }
  const l0 = LEVELS[0];
  return { level: 1, title: l0.title, avatar: l0.avatar, subKey: "bronze", prog: xp, needed: l0.xpNeeded, tier: 0 };
}
