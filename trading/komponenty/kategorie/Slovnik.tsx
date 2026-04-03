"use client";
import React from "react";

export function Slovnik() {
  return (
    <div style={{ maxWidth:740, margin:"0 auto", padding:"16px 20px" }}>
      {([
        { cat:"Instrumenty", icon:"📈", terms:[
          { term:"ES",  def:"E-mini S&P 500. Futures kontrakt sledující index S&P 500. Hodnota 1 bodu = 50 $. Nejlikvidnější futures na světě, oblíbený pro intradenní obchodování." },
          { term:"MES", def:"Micro E-mini S&P 500. Desetinová verze ES — hodnota 1 bodu = 5 $. Ideální pro testování strategie a začátečníky s menším kapitálem." },
          { term:"NQ",  def:"E-mini NASDAQ 100. Futures sledující 100 největších nefinančních společností na NASDAQ. Volatilnější než ES." },
          { term:"GC",  def:"Gold futures. Kontrakt na zlato. Koreluje s dolarem a rizikovým sentimentem — bezpečný přístav v dobách nejistoty." },
          { term:"CL",  def:"Crude Oil futures. Kontrakt na ropu WTI. Velmi volatilní, citlivý na geopolitiku, zásoby a rozhodnutí OPEC." },
        ]},
        { cat:"Cenové struktury", icon:"🧱", terms:[
          { term:"OrderBlock",         def:"Oblast na grafu, kde větší institucionální hráči zadávali výrazné pokyny. Trh se k těmto zónám vrací a reaguje — fungují jako potenciální support nebo resistance." },
          { term:"FVG — Fair Value Gap", def:"Mezera v cenové struktuře způsobená rychlým pohybem (bez překryvu tří svíček). Trh má tendenci se k mezerám vracet a vyplňovat je." },
          { term:"Flipnutý level",      def:"Cenová hladina, která změnila svou roli: dřívější support se stal resistancí nebo naopak. Časté místo pro vstup po pullbacku." },
          { term:"Range",              def:"Boční pohyb trhu ohraničený dvěma horizontálními zónami bez jasného trendu. Uvnitř range se obchodují odrazy od hranic." },
          { term:"Trend",              def:"Směrový pohyb trhu — sled vyšších maxim a minim (uptrend) nebo nižších maxim a minim (downtrend)." },
          { term:"Pullback",           def:"Dočasný pohyb proti hlavnímu trendu. Slouží k nalezení výhodnějšího vstupního bodu v rámci pokračujícího trendu." },
        ]},
        { cat:"Volume a Market Profile", icon:"📊", terms:[
          { term:"Volume Profile",  def:"Horizontální histogram zobrazující distribuci objemu obchodů na jednotlivých cenových hladinách za zvolené období." },
          { term:"TPO Profile",     def:"Time Price Opportunity. Zobrazuje čas strávený na každé cenové hladině — základ Market Profile analýzy." },
          { term:"VPOC",            def:"Volume Point of Control. Cenová hladina s nejvyšším objemem za sledované období. Silná magnetická zóna — trh se k ní vrací." },
          { term:"VA zóna",         def:"Value Area. Pásmo, ve kterém proběhlo 70 % celkového denního objemu. Vymezeno hodnotami VAL (dolní) a VAH (horní)." },
          { term:"VAH",             def:"Value Area High. Horní hranice Value Area — potenciální resistance uvnitř denní struktury." },
          { term:"VAL",             def:"Value Area Low. Dolní hranice Value Area — potenciální support uvnitř denní struktury." },
          { term:"VWAP",            def:"Volume Weighted Average Price. Průměrná cena vážená objemem od začátku dne. Klíčová intradenní referenční hladina pro institucionální hráče." },
          { term:"VWAP deviace",    def:"Pásma kolem VWAP definovaná standardní odchylkou (1. a 2. dev.). Slouží jako potenciální cíle pohybu nebo zóny obratu." },
        ]},
        { cat:"Risk management", icon:"🛡️", terms:[
          { term:"SL — Stop Loss",      def:"Předem definovaná úroveň maximální ztráty na obchod. Po jejím dosažení se pozice automaticky uzavře." },
          { term:"TP — Take Profit",     def:"Předem stanovený ziskový cíl. Uzavření pozice při dosažení plánovaného zisku." },
          { term:"RR — Risk/Reward",     def:"Poměr podstoupeného rizika k očekávanému zisku. Například 1:1,5 = riskuji 10 $, cílím na 15 $. Doporučené minimum je 1:1,5." },
          { term:"Limitka (Limit Order)", def:"Pokyn k nákupu nebo prodeji za konkrétní nebo lepší cenu. Čeká, dokud trh nedosáhne zadané ceny — nezaručuje plnění." },
          { term:"Denní SL / TP limit",  def:"Pravidlo zastavující obchodování při dosažení maximální denní ztráty nebo zisku. Chrání kapitál a psychiku před přeobchodováním." },
        ]},
        { cat:"Prop trading", icon:"🏦", terms:[
          { term:"Prop trading", def:"Proprietary trading. Obchodování se zapůjčeným kapitálem prop firmy. Trader si nechává podíl ze zisku (70–90 %), firma kryje ztráty." },
          { term:"Challenge",    def:"Hodnotící fáze prop firmy. Trader musí v daném čase dosáhnout profitního cíle při respektování denního a celkového drawdown limitu." },
        ]},
        { cat:"Obchodní koncepty", icon:"🧠", terms:[
          { term:"Setup",         def:"Konkrétní situace na grafu splňující všechny vstupní podmínky strategie. Bez validního setupu nevstupuješ do obchodu." },
          { term:"Timeframe (TF)", def:"Časový rámec grafu. Každá svíčka reprezentuje zvolený úsek (1min, 5min, 30min, 4h, weekly...). Vyšší TF = kontext, nižší TF = vstup." },
          { term:"Backtesting",   def:"Testování obchodní strategie na historických datech bez rizika reálné ztráty. Slouží k ověření edge a nastavení parametrů strategie." },
          { term:"Newsy",         def:"Makroekonomické zprávy (NFP, CPI, FOMC...) publikované v pevných termínech. Způsobují prudké pohyby — zaznamenat do grafu před obchodováním." },
        ]},
      ] as { cat:string; icon:string; terms:{term:string;def:string}[] }[]).map(section => (
        <div key={section.cat} style={{ marginBottom:32 }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:12 }}>
            <span>{section.icon}</span>
            <div style={{ fontSize:".65rem", fontWeight:700, letterSpacing:".12em", textTransform:"uppercase", color:"var(--text-dim)" }}>{section.cat}</div>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
            {section.terms.map(({ term, def }) => (
              <div key={term} style={{ display:"flex", gap:14, background:"var(--surface)", border:"1px solid var(--border)", borderRadius:10, padding:"11px 16px" }}>
                <div style={{ minWidth:190, maxWidth:190, fontWeight:700, fontSize:".82rem", color:"var(--gold)", flexShrink:0, lineHeight:1.5 }}>{term}</div>
                <div style={{ fontSize:".82rem", color:"var(--text-dim)", lineHeight:1.6 }}>{def}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
