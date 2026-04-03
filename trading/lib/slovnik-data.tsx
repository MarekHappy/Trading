// ===== DATA SLOVNÍKU + ZVÝRAZŇOVÁNÍ POJMŮ =====
import React from "react";

export const GLOSSARY_TERMS: { key: string; def: string }[] = [
  { key:"ES",             def:"E-mini S&P 500. Futures kontrakt sledující index S&P 500. Hodnota 1 bodu = 50 $. Nejlikvidnější futures na světě, oblíbený pro intradenní obchodování." },
  { key:"MES",            def:"Micro E-mini S&P 500. Desetinová verze ES — hodnota 1 bodu = 5 $. Ideální pro testování strategie a začátečníky s menším kapitálem." },
  { key:"NQ",             def:"E-mini NASDAQ 100. Futures sledující 100 největších nefinančních společností na NASDAQ. Volatilnější než ES." },
  { key:"GC",             def:"Gold futures. Kontrakt na zlato. Koreluje s dolarem a rizikovým sentimentem — bezpečný přístav v dobách nejistoty." },
  { key:"CL",             def:"Crude Oil futures. Kontrakt na ropu WTI. Velmi volatilní, citlivý na geopolitiku, zásoby a rozhodnutí OPEC." },
  { key:"OrderBlock",     def:"Oblast na grafu, kde větší institucionální hráči zadávali výrazné pokyny. Trh se k těmto zónám vrací a reaguje — fungují jako potenciální support nebo resistance." },
  { key:"FVG",            def:"Fair Value Gap. Mezera v cenové struktuře způsobená rychlým pohybem (bez překryvu tří svíček). Trh má tendenci se k mezerám vracet a vyplňovat je." },
  { key:"Flipnutý level", def:"Cenová hladina, která změnila svou roli: dřívější support se stal resistancí nebo naopak. Časté místo pro vstup po pullbacku." },
  { key:"Range",          def:"Boční pohyb trhu ohraničený dvěma horizontálními zónami bez jasného trendu. Uvnitř range se obchodují odrazy od hranic." },
  { key:"Trend",          def:"Směrový pohyb trhu — sled vyšších maxim a minim (uptrend) nebo nižších maxim a minim (downtrend)." },
  { key:"Pullback",       def:"Dočasný pohyb proti hlavnímu trendu. Slouží k nalezení výhodnějšího vstupního bodu v rámci pokračujícího trendu." },
  { key:"Volume Profile", def:"Horizontální histogram zobrazující distribuci objemu obchodů na jednotlivých cenových hladinách za zvolené období." },
  { key:"TPO Profile",    def:"Time Price Opportunity. Zobrazuje čas strávený na každé cenové hladině — základ Market Profile analýzy." },
  { key:"VPOC",           def:"Volume Point of Control. Cenová hladina s nejvyšším objemem za sledované období. Silná magnetická zóna — trh se k ní vrací." },
  { key:"VA zóna",        def:"Value Area. Pásmo, ve kterém proběhlo 70 % celkového denního objemu. Vymezeno hodnotami VAL (dolní) a VAH (horní)." },
  { key:"VAH",            def:"Value Area High. Horní hranice Value Area — potenciální resistance uvnitř denní struktury." },
  { key:"VAL",            def:"Value Area Low. Dolní hranice Value Area — potenciální support uvnitř denní struktury." },
  { key:"VWAP deviace",   def:"Pásma kolem VWAP definovaná standardní odchylkou (1. a 2. dev.). Slouží jako potenciální cíle pohybu nebo zóny obratu." },
  { key:"VWAP",           def:"Volume Weighted Average Price. Průměrná cena vážená objemem od začátku dne. Klíčová intradenní referenční hladina pro institucionální hráče." },
  { key:"SL",             def:"Stop Loss. Předem definovaná úroveň maximální ztráty na obchod. Po jejím dosažení se pozice automaticky uzavře." },
  { key:"TP",             def:"Take Profit. Předem stanovený ziskový cíl. Uzavření pozice při dosažení plánovaného zisku." },
  { key:"RR",             def:"Risk/Reward. Poměr podstoupeného rizika k očekávanému zisku. Například 1:1,5 = riskuji 10 $, cílím na 15 $. Doporučené minimum je 1:1,5." },
  { key:"Limitka",        def:"Limit Order. Pokyn k nákupu nebo prodeji za konkrétní nebo lepší cenu. Čeká, dokud trh nedosáhne zadané ceny — nezaručuje plnění." },
  { key:"Prop trading",   def:"Proprietary trading. Obchodování se zapůjčeným kapitálem prop firmy. Trader si nechává podíl ze zisku (70–90 %), firma kryje ztráty." },
  { key:"Challenge",      def:"Hodnotící fáze prop firmy. Trader musí v daném čase dosáhnout profitního cíle při respektování denního a celkového drawdown limitu." },
  { key:"Setup",          def:"Konkrétní situace na grafu splňující všechny vstupní podmínky strategie. Bez validního setupu nevstupuješ do obchodu." },
  { key:"Timeframe",      def:"Časový rámec grafu. Každá svíčka reprezentuje zvolený úsek (1min, 5min, 30min, 4h, weekly...). Vyšší TF = kontext, nižší TF = vstup." },
  { key:"Backtesting",    def:"Testování obchodní strategie na historických datech bez rizika reálné ztráty. Slouží k ověření edge a nastavení parametrů strategie." },
  { key:"Newsy",          def:"Makroekonomické zprávy (NFP, CPI, FOMC...) publikované v pevných termínech. Způsobují prudké pohyby — zaznamenat do grafu před obchodováním." },
  // Platformy a nástroje
  { key:"Atas",           def:"Profesionální charting software pro futures trading. Umožňuje pokročilou vizualizaci trhů, vlastní indikátory a systém workspaců. Licence dostupná přes vybrané prop firmy (např. MFFU)." },
  { key:"Quantower",      def:"Charting platforma jako alternativa k Atas. Vhodná pro sledování více trhů najednou — ES, NQ, GC, CL." },
  { key:"workspace",      def:"Uložené rozložení a konfigurace grafů v Atas. Obsahuje nastavení indikátorů, timeframů a rozmístění oken. Lze exportovat, zálohovat a sdílet." },
  // Indikátory — Pavel Horák
  { key:"Linescope",      def:"Indikátor pro Atas od Pavla Horáka. Zobrazuje klíčové cenové levely v grafu. Funguje v konfiguraci master/slave — master načítá levely z vyššího timeframu, slave je zobrazuje v nižším." },
  { key:"Semaforek",      def:"Signální indikátor pro Atas od Pavla Horáka. Vizuálně signalizuje podmínky pro vstup do obchodu barevnými signály. Primárně na 5min timeframu." },
  { key:"2HH2LL",         def:"Indikátor pro Atas od Pavla Horáka. Identifikuje struktury 2 Higher Highs a 2 Lower Lows — dvojitá maxima a minima jako potenciální signál obratu nebo pokračování pohybu. Používán na 1min timeframu." },
  { key:"Rain",           def:"Indikátor pro Atas od Pavla Horáka. Doplňkový vizualizační nástroj používaný na 30min a 5min timeframu spolu s Linescope. Pomáhá číst charakter pohybu ceny." },
  { key:"Powerbar",       def:"Indikátor pro Atas od Pavla Horáka. Zvýrazňuje silné svíčky — momenty výrazného pohybu s objemem, které mohou naznačovat institucionální aktivitu." },
  { key:"BigOrders",      def:"Indikátor pro Atas od Pavla Horáka. Zobrazuje velké příkazy na grafu (1min a 5min TF). Výskyt BigOrders je signálem pro předčasné ukončení obchodu — naznačuje vstup silného hráče." },
  { key:"PatternAction",  def:"Indikátor pro Atas od Pavla Horáka. Automaticky identifikuje a signalizuje opakující se cenové vzory (patterny) jako podklad pro obchodní rozhodnutí." },
  // Komunity a zdroje
  { key:"Smartegy",       def:"Česká trading komunita vedená Tonym. Nabízí pravidelné liveroom sessiony, sdílení strategií a vzájemnou podporu traderů." },
  { key:"MindReboot",     def:"Platforma zaměřená na psychologii a mentální přípravu tradera. Obsahuje zpracované články o mindset, disciplíně a mentálních modelech obchodování." },
  { key:"Discord",        def:"Komunikační platforma pro real-time chat a komunity. V tradingu slouží ke sdílení nastavení (workspace, indikátory), live diskusi a podpoře mezi tradery." },
  // Prop firmy (rozšíření)
  { key:"Apex",           def:"Apex Trader Funding. Prop firma umožňující obchodování se zapůjčeným kapitálem. Nabízí 25k a větší účty s pravidelnými výraznými slevami na challengích." },
];

const _GLOSSARY_SORTED = [...GLOSSARY_TERMS].sort((a, b) => b.key.length - a.key.length);
// Unicode lookbehind/lookahead — \p{L} zachytí i česká písmena, \b nestačí
const _GLOSSARY_REGEX_SRC = `(?<![\\p{L}\\d])(${_GLOSSARY_SORTED.map(g => g.key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![\\p{L}\\d])`;
// Kompilace jednou při načtení modulu — ne při každém volání
const _GLOSSARY_REGEX = new RegExp(_GLOSSARY_REGEX_SRC, "giu");
// O(1) lookup místo .find() uvnitř smyčky
const _GLOSSARY_MAP = new Map(GLOSSARY_TERMS.map(g => [g.key.toLowerCase(), g]));

export function highlightGlossaryTerms(text: string, termColors?: Map<string, string> | null): React.ReactNode {
  if (!text) return text;
  _GLOSSARY_REGEX.lastIndex = 0; // reset stavu — regex sdílený, ne nový
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = _GLOSSARY_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    const matched = match[0];
    const term = _GLOSSARY_MAP.get(matched.toLowerCase());
    const activeColor = termColors?.get(matched.toLowerCase());
    parts.push(
      <span key={match.index} className="glossary-term" data-tooltip={term?.def}
        style={activeColor
          ? { borderRadius:3, padding:"0 2px", background: activeColor + "33", color: activeColor, borderBottom:`1px solid ${activeColor}`, cursor:"help" }
          : { borderRadius:3, padding:"0 2px", borderBottom:"1px dotted var(--gold)", color:"var(--gold)", cursor:"help" }}>
        {matched}
      </span>
    );
    lastIndex = match.index + matched.length;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts.length > 0 ? parts : text;
}
