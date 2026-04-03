"use client";
import React, { useState } from "react";

export const WORKFLOWY_CL_VERSION = "1.5.60"

interface Props { onClose: () => void }

export function WorkflowyChangelog({ onClose }: Props) {
  const [clFilter, setClFilter] = useState<string[]>([])

  type CL = { v?:string; date?:string; desc?:string; tags?:string[]; major?:boolean; current?:boolean; era?:number; title?:string; sub?:string }

  // Verze 1.X.Y — vlastní číslování Workflowy (nezávislé na Trading app)
  // Major milník (1.X.0) = nová velká funkce
  // Patch (1.X.Y)        = oprava nebo UX vylepšení
  const ALL: CL[] = [
    { v:"1.5.60", date:"2026-04-03", desc:"Ctrl+Z (undo) obnoví kurzor na nod, který byl editovaný v momentě změny — focus se už neztrácí.", tags:["oprava","ux"], current:true },
    { v:"1.5.59", date:"2026-04-03", desc:"Ctrl+Enter zaškrtne nod i všechny jeho potomky a přesune kurzor na dalšího nezaškrtnutého bratra. Pokud jsou všichni bratři hotovi, skočí na parenta. Odškrtnutí ponechá kurzor na místě.", tags:["novinka","ux"] },
    { v:"1.5.58", date:"2026-04-03", desc:"Ctrl+Shift+Backspace po smazání přesune kurzor na nejbližšího bratra (ne child v DFS pořadí). Smazání posledního nodu vytvoří nový prázdný — focus se nikdy neztratí.", tags:["oprava","ux"] },
    { v:"1.5.57", date:"2026-04-03", desc:"Enter na uzlu s viditelnými (rozbalenými) dětmi vytvoří nový child na prvním řádku. Na uzlu bez dětí nebo se zabalenými dětmi vytvoří sourozence pod.", tags:["novinka","ux"] },
    { v:"1.5.56", date:"2026-04-03", desc:"Šipky a navigace v zoom view plně funkční — zoom header je součástí navigačního řetězce, col rename respektuje zoom scope.", tags:["oprava","ux"] },
    { v:"1.5.55", date:"2026-04-03", desc:"Zoom in/out (klik na bullet, Alt+↑/↓, breadcrumb) zachovává kurzor — focus se přesune na zoom header nebo na uzel ze kterého jsme se vrátili.", tags:["oprava","ux"] },
    { v:"1.5.54", date:"2026-04-03", desc:"Zoom header je plnohodnotný NodeRow s bulletem, editací, drag&drop — žádný řádek ve WF není bez nodu.", tags:["oprava","ux"] },
    { v:"1.5.53", date:"2026-04-03", desc:"Přetahování panelů (column swap) se ukládá do Firebase — pořadí sloupců přežije reload.", tags:["oprava"] },
    { v:"1.5.52", date:"2026-04-03", desc:"Oprava přejmenování panelu při defocusu — název se uloží při kliknutí jinam, nevrátí se na původní.", tags:["oprava","ux"] },
    { v:"1.5.51", date:"2026-04-03", desc:"Per-panel filtr hotových nodů — zelená fajfka v hlavičce skryje/zobrazí přeškrtnuté položky. Každý panel má vlastní nastavení.", tags:["novinka","ux"] },
    { v:"1.5.50", date:"2026-03-30", desc:"Alt+↓ zoom in na aktuální uzel (zobrazí jen jeho podstrom), Alt+↑ zoom out na parenta nebo celý strom. Funguje v edit módu i mimo něj.", tags:["novinka","ux"] },
    { v:"1.5.49", date:"2026-03-30", desc:"Ctrl+↑ sbalí childs aktuálního uzlu, Ctrl+↓ rozbalí. Funguje na editovaném uzlu i na vybraném (single select). Nekoliduje s existující šipkovou navigací.", tags:["novinka","ux"] },
    { v:"1.5.48", date:"2026-03-30", desc:"Alt+Shift+↑/↓ posune aktuální uzel (nebo blok multiselect uzlů) o jednu pozici nahoru/dolů mezi sourozenci. Blok se hýbe jako celek.", tags:["novinka","ux"] },
    { v:"1.5.47", date:"2026-03-30", desc:"Strukturovaný paste — Ctrl+V při clipboard s více uzly nebo uzly s potomky vloží celou hierarchii jako sourozence za aktuální uzel (ne plochý text do textarey).", tags:["novinka","ux"] },
    { v:"1.5.46", date:"2026-03-30", desc:"Oprava cross-instance paste — každá instance (WF: Vývoj, WF: Masáže…) reaguje na Ctrl+V jen když je aktivní. Sdílený clipboard (wfClipboard) funguje napříč všemi instancemi.", tags:["oprava","ux"] },
    { v:"1.5.45", date:"2026-03-30", desc:"Oprava zmizení kurzoru na prázdném uzlu — span má nastavené minHeight (1.275em), takže textarea má vždy správnou výšku i pro prázdný text.", tags:["oprava","ux"] },
    { v:"1.5.44", date:"2026-03-26", desc:"Výraznější barevné panely — silnější rámeček, sytější pozadí hlavičky a barevný proužek nahoře. Panely lépe odlišují jednotlivé mapy na první pohled.", tags:["vzhled","ux"], current:true },
    { v:"1.5.43", date:"2026-03-25", desc:"Data Workflowy se ukládají do cloudu (Firebase) a jsou dostupná z jakéhokoli zařízení. Tlačítko ☁ Sync umožní okamžité uložení, přihlášení přes Google je v pravém dolním rohu.", tags:["novinka"] },
    { v:"1.5.42", date:"2026-03-25", desc:"Shift+↑/↓ mimo editaci rozšiřuje nebo zmenšuje výběr uzlů po jednom — plná klávesnicová práce s výběrem bez myši.", tags:["novinka","ux"] },
    { v:"1.5.41", date:"2026-03-25", desc:"Shift+↑/↓ při editaci uzlu opustí editaci a zahájí výběr klávesnicí — anchor je aktuální uzel, extent se posouvá šipkou.", tags:["novinka","ux"] },
    { v:"1.5.40", date:"2026-03-25", desc:"Tažení myší ven z editovaného uzlu ihned přepne do drag-select a označí daný uzel jako anchor výběru — není třeba nejdřív opustit editaci.", tags:["oprava","ux"] },
    { v:"1.5.39", date:"2026-03-25", desc:"Enter na začátku neprázdného řádku vytvoří nový uzel NAD aktuálním — symetrie k Enteru na konci, který přidá uzel pod.", tags:["novinka","ux"] },
    { v:"1.5.38", date:"2026-03-25", desc:"Ctrl+Enter označí uzel jako hotový (přeškrtnutý text, zašedlá odrážka) a přesune kurzor na další uzel. Druhé Ctrl+Enter odškrtne.", tags:["novinka","ux"] },
    { v:"1.5.37", date:"2026-03-25", desc:"Text uzlu se aktualizuje živě při psaní a je viditelný i v zobrazovací vrstvě bez nutnosti opustit editaci — žádné poblikávání při přepisu dlouhého textu.", tags:["oprava","ux"] },
    { v:"1.5.36", date:"2026-03-23", desc:"Kliknutí do názvu mapy umístí kurzor přesně na místo kliknutí místo označení celého textu.", tags:["oprava","ux"] },
    { v:"1.5.35", date:"2026-03-23", desc:"Při přesouvání uzlu se nezobrazuje jeho vizuální kopie — vidět je jen linka ukazující cílové místo.", tags:["oprava","ux"] },
    { v:"1.5.34", date:"2026-03-23", desc:"Tažení z uzlu ven (nahoru nebo dolů) automaticky přepne do multiselektu — uvnitř uzlu se stále vybírá text.", tags:["novinka","ux"] },
    { v:"1.5.33", date:"2026-03-23", desc:"Kurzor ručičky při přetahování uzlu se drží po celou dobu tažení i při přejezdu přes jiné prvky.", tags:["oprava","ux"] },
    { v:"1.5.32", date:"2026-03-23", desc:"Při přetahování uzlu zůstane kurzor jako ručička po celou dobu tažení.", tags:["oprava","ux"] },
    { v:"1.5.31", date:"2026-03-23", desc:"Přetažení jednoho označeného uzlu funguje stejně jako přetažení skupiny — uzel se přesouvá jako součást výběru.", tags:["oprava","ux"] },
    { v:"1.5.30", date:"2026-03-23", desc:"Při označování více uzlů tažením se už nepohybuje celá plocha — posouvání plochy a označování se navzájem neruší.", tags:["oprava","ux"] },
    { v:"1.5.29", date:"2026-03-23", desc:"Ukazatel místa přemístění při přesouvání uzlů už neodsouvá ostatní řádky — vykreslen přes ně bez narušení layoutu.", tags:["oprava","ux"] },
    { v:"1.5.28", date:"2026-03-23", desc:"Kliknutí na položku v jiném sloupci a okamžité tažení pro výběr textu funguje na první dobrou — není třeba kliknout dvakrát.", tags:["oprava","ux"] },
    { v:"1.5.27", date:"2026-03-20", desc:"Při přeskoku šipkou doprava do názvu sousední mapy se kurzor umístí na začátek názvu, ne na konec.", tags:["oprava","ux"] },
    { v:"1.5.26", date:"2026-03-20", desc:"Navigace šipkami mezi mapami prochází přes nadpis mapy — šipka doprava z poslední položky jedné mapy přeskočí nejdřív na nadpis sousední mapy, a teprve pak na její uzly.", tags:["novinka","ux"] },
    { v:"1.5.25", date:"2026-03-20", desc:"Delete na posledním prázdném uzlu přesune kurzor na předchozí uzel místo jeho ztráty. Pokud byl jediný uzel v mapě, přesune focus do názvu mapy.", tags:["oprava","ux"] },
    { v:"1.5.24", date:"2026-03-20", desc:"Kliknutí a tažení pro výběr textu uvnitř uzlu funguje okamžitě — označení více uzlů najednou se aktivuje pouze při tažení z prázdného místa.", tags:["oprava","ux"] },
    { v:"1.5.23", date:"2026-03-20", desc:"Ctrl+Shift+Backspace smaže aktuálně editovaný uzel i s jeho poduzly.", tags:["novinka","ux"] },
    { v:"1.5.22", date:"2026-03-20", desc:"Nový uzel vytvořený Enterem z názvu mapy se přidá na začátek seznamu, ne na konec.", tags:["oprava","ux"] },
    { v:"1.5.21", date:"2026-03-20", desc:"Oprava přesného umístění kurzoru při kliknutí do textu uzlu — kurzor nyní dopadne přesně tam, kde uživatel kliknul, hned napoprvé.", tags:["oprava","ux"] },
    { v:"1.5.20", date:"2026-03-20", desc:"Šipka doleva na poduzlu skočí na rodiče, ne na předchozí položku v pořadí. Teprve šipka doleva z rodiče přeskočí na poslední podpoložku předchozího uzlu.", tags:["oprava","ux"] },
    { v:"1.5.19", date:"2026-03-20", desc:"Oprava přesného umístění kurzoru při kliknutí — pozice se zachytí ihned při stisku tlačítka myši, aby ji opožděné překreslení nestihlo zneplatnit.", tags:["oprava","ux"] },
    { v:"1.5.18", date:"2026-03-20", desc:"Šipka doprava z poslední položky přeskočí na název prázdné mapy vpravo (místo zaseknutí na místě).", tags:["oprava","ux"] },
    { v:"1.5.17", date:"2026-03-20", desc:"Kliknutí na uzel umístí kurzor přesně na místo kliknutí. Klik do prázdného místa za textem umístí kurzor na konec řádku.", tags:["oprava","ux"] },
    { v:"1.5.16", date:"2026-03-20", desc:"Šipka doleva na prvním uzlu levé mapy přeskočí na název mapy. Ze názvu mapy šipkou doprava nebo dolů se vrátíte zpět na první uzel.", tags:["novinka","ux"] },
    { v:"1.5.15", date:"2026-03-20", desc:"Smazání posledního uzlu v mapě přesune kurzor do názvu mapy — odtud lze Enterem rovnou přidat nový uzel.", tags:["oprava","ux"] },
    { v:"1.5.14", date:"2026-03-20", desc:"Táhnutí pro označení uzlů funguje hned od prvního kliknutí — i při přechodu z editovaného uzlu na jiný.", tags:["oprava","ux"] },
    { v:"1.5.13", date:"2026-03-20", desc:"Kliknutí na název mapy umístí kurzor přesně na místo kliknutí, namísto označení celého textu.", tags:["oprava","ux"] },
    { v:"1.5.12", date:"2026-03-20", desc:"Navigace šipkami nahoru a dolů se drží začátku řádku — při přechodu na jiný uzel kurzor vždy začíná na prvním znaku, bez skakání na konec řádku.", tags:["oprava","ux"] },
    { v:"1.5.11", date:"2026-03-20", desc:"Oprava odkazu Ctrl+K — nabídka pro vložení URL se po zavření editace automaticky schová a znovu neotvírá.", tags:["oprava","ux"] },
    { v:"1.5.10", date:"2026-03-20", desc:"Backspace na posledním znaku prázdného uzlu přesune kurzor na konec předchozího uzlu (ne na začátek).", tags:["oprava","ux"] },
    { v:"1.5.9",  date:"2026-03-20", desc:"Ctrl+K při editaci uzlu otevře vstup pro vložení odkazu. Text uzlu se zbarví modře a kliknutím se otevře odkaz v nové záložce. Tlačítko ✕ odkaz odebere.", tags:["novinka","ux"] },
    { v:"1.5.8",  date:"2026-03-20", desc:"Přejmenování mapy přes levý klik na název (místo pravého kliku). Při přejmenování text ani název neskoční — editační pole má stejné rozměry a font jako zobrazený text.", tags:["oprava","ux"] },
    { v:"1.5.7",  date:"2026-03-20", desc:"Šipka doprava na posledním uzlu přeskočí na první uzel vedlejší mapy vpravo. Šipka doleva na prvním uzlu přeskočí na poslední uzel mapy vlevo. Celá mapa se dá procházet čistě z klávesnice.", tags:["novinka","ux"] },
    { v:"1.5.6",  date:"2026-03-20", desc:"Odrážka a text už při přepínání mezi uzly neposkakují — layout je identický v editačním i zobrazovacím módu.", tags:["oprava","ux"] },
    { v:"1.5.5",  date:"2026-03-20", desc:"Menší mezera nahoře pod oddělovací čárou — sloupce začínají blíže hornímu okraji. Drobečková navigace se nezalamuje do šířky sloupce a zobrazí celou cestu.", tags:["oprava","ux"] },
    { v:"1.5.4",  date:"2026-03-20", desc:"Editace dlouhého textu — zalamování textu v editačním poli funguje správně, pole se neukolabuje na jeden řádek. Enter přejde na nový uzel a posune zobrazení k němu.", tags:["oprava","ux"] },
    { v:"1.5.3",  date:"2026-03-20", desc:"Odrážka při kliknutí na prázdný sloupec už neposkakuje — výška editačního pole se nastaví před malováním obrazovky.", tags:["oprava"] },
    { v:"1.5.2",  date:"2026-03-20", desc:"Enter na prázdném řádku správně vytvoří nový uzel. Tlačítko + Přidat mapu odstraněno — nová mapa se přidá pravým klikem na prázdnou plochu. Při výběru uzlů tažením mizí vizuální obdélník výběru.", tags:["oprava","ux"] },
    { v:"1.5.1",  date:"2026-03-20", desc:"Při editaci dlouhého uzlu text zůstane zalamovaný do šířky sloupce — editační pole se automaticky přizpůsobí výšce textu.", tags:["oprava","ux"] },
    { v:"1.5.0",  date:"2026-03-19", desc:"Výběr uzlů tažením myší — stiskni levé tlačítko a táhni přes uzly pro jejich označení (modré ohraničení). Vybrané uzly lze přesunout tažením za odrážku nebo smazat, kopírovat, vložit.", tags:["novinka","ux"], major:true },
    { v:"1.4.1",  date:"2026-03-19", desc:"Nadpis zaměřeného uzlu (v přiblíženém pohledu) lze editovat kliknutím — kurzor se umístí přesně tam, kde kliknete. Šipka dolů přeskočí na první položku.", tags:["oprava","ux"] },
    { v:"1.4.0",  date:"2026-03-19", desc:"Zoom do uzlu — kliknutím na tečku (●) se panel zaměří na daný uzel a zobrazí jen jeho větev. Nahoře se zobrazí drobečková navigace (⌂ › rodič › aktuální uzel).", tags:["novinka","ux"], major:true },
    { v:"1.3.0",  date:"2026-03-18", desc:"Multi-select — Ctrl+klik vybírá více uzlů najednou (modré zvýraznění). Plovoucí lišta dole nabízí Smazat, Kopírovat (Ctrl+C) a Vložit (Ctrl+V). Ctrl+A vybere vše.", tags:["novinka","ux"], major:true },
    { v:"1.2.19", date:"2026-03-18", desc:"Vertikální linka propojující potomky nyní vychází ze středu odrážky rodičovského uzlu.", tags:["oprava","vzhled"] },
    { v:"1.2.18", date:"2026-03-18", desc:"Ručička pro posun mapy a kliknutí pro posun fungují v celé výšce obrazovky — dříve pod sloupci posun nefungoval.", tags:["oprava","ux"] },
    { v:"1.2.17", date:"2026-03-18", desc:"Odstraněn červený zákazový symbol při rychlém pohybu myší nad plochou — způsoboval ho prohlížeč spouštějící nativní drag místo posouvání mapy.", tags:["oprava","ux"] },
    { v:"1.2.16", date:"2026-03-18", desc:"Přetažením uzlu na pravou stranu jiného uzlu ho vložíte jako jeho potomka — jednoduchý způsob, jak přesunout celou větev do hierarchie jiného uzlu.", tags:["novinka","ux"] },
    { v:"1.2.15", date:"2026-03-18", desc:"Modrá linka při přetahování začíná u odrážky uzlu, nikoliv u levého okraje sloupce.", tags:["oprava","ux"] },
    { v:"1.2.14", date:"2026-03-18", desc:"Při přetahování uzlu nelze vložit otce mezi jeho vlastní potomky — modrá linka se v zakázané oblasti nezobrazí.", tags:["oprava","ux"] },
    { v:"1.2.13", date:"2026-03-18", desc:"Přetahovaný uzel zůstává na místě se zvýrazněním — plovoucí klon sledující kurzor byl odstraněn.", tags:["oprava","ux"] },
    { v:"1.2.12", date:"2026-03-18", desc:"Uzel bez názvu zobrazuje prázdné místo — odstraněn italický text s popisem chybějícího názvu.", tags:["oprava","ux"] },
    { v:"1.2.11", date:"2026-03-18", desc:"Prázdná mapa zobrazuje výzvu ke kliknutí ve stejné pozici, kde se skutečně vytvoří první položka.", tags:["oprava","ux"] },
    { v:"1.2.10", date:"2026-03-18", desc:"Ghost při přetahování uzlu zobrazí celý podstrom — vidíte, co přesouváte, včetně všech rozbalených dětí.", tags:["ux"] },
    { v:"1.2.9",  date:"2026-03-18", desc:"Přetahovaný uzel nyní zůstává viditelný se zvýrazněným pozadím — přesně jak to dělá WorkFlowy.", tags:["oprava","ux"] },
    { v:"1.2.8",  date:"2026-03-18", desc:"Kruhovité zvýraznění odrážky při najetí myší zmenšeno na polovinu — méně rušivé, vizuálně čistší.", tags:["ux","vzhled"] },
    { v:"1.2.7",  date:"2026-03-18", desc:"Opraveno přetahování uzlů — uzel se nyní skutečně přesune na cílové místo. Chyba spočívala ve čtení cílové pozice z asynchronního React stavu.", tags:["oprava"] },
    { v:"1.2.6",  date:"2026-03-18", desc:"Backspace na prázdném uzlu přesune kurzor na předchozí uzel — lze mazat celý seznam postupně nahoru. Ctrl+Z vrátí libovolnou změnu v mapě.", tags:["novinka","ux"] },
    { v:"1.2.5",  date:"2026-03-18", desc:"Backspace na prázdném řádku smaže celý uzel — stačí smazat název a stisknout Backspace znovu.", tags:["novinka","ux"] },
    { v:"1.2.4",  date:"2026-03-18", desc:"Přetahování uzlů ve stylu WorkFlowy — při tažení jen modrá čára na cílové pozici a prázdné místo po přetahovaném uzlu. Odrážky (●) jsou větší a lépe uchopitelné.", tags:["oprava","ux"] },
    { v:"1.2.3",  date:"2026-03-18", desc:"Prázdný sloupec zobrazuje centrované tlačítko + Nová položka. Kliknutím kamkoli na plochu se rovnou vytvoří nová položka připravená k zapsání.", tags:["ux"] },
    { v:"1.2.2",  date:"2026-03-17", desc:"Kliknutí na uzel ho již nezmenší. Plochu mapy lze přetáhnout levým tlačítkem myši — chyť prázdné místo a posuň mapu doleva nebo doprava.", tags:["oprava","ux"] },
    { v:"1.2.1",  date:"2026-03-17", desc:"Přetahování sloupců nyní správně zobrazuje čárkovaný obrys na původním místě a pohyblivý duplikát sledující kurzor.", tags:["oprava","ux"] },
    { v:"1.2.0",  date:"2026-03-17", desc:"Přetahování uzlů — chytni odrážku (●) a přesuň uzel i s celým podstromem na jiné místo, a to i do jiné mapy. Při tažení se zobrazí modrá linka jako cílová pozice.", tags:["novinka","ux"], major:true },
    { v:"1.1.0",  date:"2026-03-17", desc:"Nový čistý vizuál ve stylu WorkFlowy — uzly jsou prosté řádky s odrážkou a šipkou pro rozbalení. Levý klik zobrazí jen holý textový kurzor bez tlačítek.", tags:["novinka","ux","vzhled"], major:true },
    { v:"1.0.4",  date:"2026-03-17", desc:"Levý klik na uzel rovnou otevře editaci — kurzor se umístí přímo do názvu. Tab a Shift+Tab nyní skutečně fungují pro přesun uzlu v hierarchii.", tags:["oprava","ux"] },
    { v:"1.0.3",  date:"2026-03-17", desc:"Klávesové zkratky ve stylu WorkFlowy — Enter uloží uzel a ihned otevře prázdného sourozence, Tab přesune uzel o úroveň níž, Shift+Tab vrátí uzel o úroveň výš.", tags:["novinka","ux"] },
    { v:"1.0.2",  date:"2026-03-17", desc:"Vylepšené přesouvání sloupců — vlastní drag bez závislosti na HTML5 rozhraní. Při tažení se zobrazí průhledný duplikát sloupce sledující kurzor, ostatní sloupce se průběžně přeskupují.", tags:["oprava","ux"] },
    { v:"1.0.1",  date:"2026-03-17", desc:"Až šest map vedle sebe — každá mapa je samostatný sloupec s vlastním stromem odkazů. Mapy lze přesouvat tažením za záhlaví, pravý klik na název mapy ho přejmenuje.", tags:["novinka","ux"] },
    { v:"1.0.0",  date:"2026-03-17", desc:"Vznik Workflowy — hierarchický strom odkazů a kategorií s až čtyřmi úrovněmi zanoření. Pravý klik upraví název i URL přímo na místě, tlačítkem + přidáš potomka.", tags:["novinka","ux"], major:true },
    { era:1, title:"Verze 1 — Vznik Workflowy", sub:"Hierarchický strom · od 17. 3. 2026" },
  ]

  const TAG_LIST = ["novinka","oprava","ux","vzhled"]
  const TAG_LABELS: Record<string,string> = { novinka:"novinka", oprava:"oprava", ux:"UX", vzhled:"vzhled" }
  const tagCounts: Record<string,number> = {}
  TAG_LIST.forEach(t => { tagCounts[t] = ALL.filter(e => e.era === undefined && (e.tags||[]).includes(t)).length })

  const filtered = clFilter.length > 0
    ? ALL.filter((item, i) => {
        if (item.era !== undefined) {
          let j = i - 1
          while (j >= 0 && ALL[j].era === undefined) j--
          return ALL.slice(j + 1, i).some(e => clFilter.every(f => (e.tags||[]).includes(f)))
        }
        return clFilter.every(f => (item.tags||[]).includes(f))
      })
    : ALL

  return (
    <div className="changelog-wrap">

      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:20, gap:16 }}>
        <div>
          <div style={{ fontSize:".65rem", fontFamily:"'Space Mono',monospace", textTransform:"uppercase", letterSpacing:".12em", color:"var(--gold)", marginBottom:6 }}>
            Workflowy · Historie verzí
          </div>
          <div style={{ fontSize:"1.4rem", fontWeight:700, color:"var(--text)", lineHeight:1.2 }}>
            Co je nového
          </div>
          <div style={{ fontSize:".78rem", color:"var(--text-dim)", marginTop:4 }}>
            Každá změna, každé vylepšení · aktuální verze <span style={{ color:"var(--gold)" }}>v{WORKFLOWY_CL_VERSION}</span>
          </div>
        </div>
        <button
          onClick={onClose}
          style={{ background:"var(--surface2)", border:"1px solid var(--border)", color:"var(--text-dim)", borderRadius:6, padding:"5px 12px", fontSize:".75rem", cursor:"pointer", fontFamily:"inherit", flexShrink:0, marginTop:2 }}
        >← Zpět</button>
      </div>

      <div className="cl-tag-picker">
        {TAG_LIST.map(t => (
          <span key={t}
            className={`cl-tag cl-picker-tag ${t}${clFilter.includes(t) ? " cl-filter-active" : ""}`}
            onClick={() => setClFilter(prev => prev.includes(t) ? prev.filter(f => f !== t) : [...prev, t])}
          >
            {TAG_LABELS[t]}<span className="cl-pick-count">{tagCounts[t]}</span>
          </span>
        ))}
        {clFilter.length > 0 && (
          <span className="cl-tag cl-filter-clear-all" style={{ cursor:"pointer" }} onClick={() => setClFilter([])}>vše ✕</span>
        )}
      </div>

      <div className="changelog-list">
        {filtered.map((item, i, arr) => {
          if (item.era !== undefined) {
            return (
              <div key={`era${item.era}`} className={`cl-era-banner era-${item.era}`}>
                <div className="cl-era-title">{item.title}</div>
                <div className="cl-era-sub">{item.sub}</div>
              </div>
            )
          }
          const next = arr[i + 1]
          const hasLine = next !== undefined && next.era === undefined
          return (
            <div key={item.v} className="changelog-entry">
              <div className="cl-left">
                <div className={`cl-dot${item.major ? " major" : ""}`} />
                {hasLine && <div className="cl-line" />}
              </div>
              <div className="cl-right">
                <div className="cl-version-row">
                  <span className="cl-version">v{item.v}</span>
                  <span className="cl-date">{item.date}</span>
                  {item.current && <span className="cl-current-badge">● AKTUÁLNÍ</span>}
                </div>
                <div className="cl-desc">{item.desc}</div>
                <div className="cl-tags">
                  {(item.tags||[]).map(t => (
                    <span key={t}
                      className={`cl-tag ${t}${clFilter.includes(t) ? " cl-filter-active" : ""}`}
                      style={{ cursor:"pointer" }}
                      onClick={() => setClFilter(prev => prev.includes(t) ? prev.filter(f => f !== t) : [...prev, t])}
                    >{TAG_LABELS[t]||t}</span>
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
