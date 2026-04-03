"use client";
import React from "react";

export const TRADING_CL_VERSION = "4.23"

interface CoJeNovehoProp {
  clFilter: string[];
  setClFilter: React.Dispatch<React.SetStateAction<string[]>>;
}

export function CoJeNoveho({ clFilter, setClFilter }: CoJeNovehoProp) {
  type CL = {era?:number;title?:string;sub?:string;v?:string;build?:string;date?:string;desc?:string;tags?:string[];major?:boolean;current?:boolean;};
  const ALL: CL[] = [
    { v:"4.23", build:"0476", date:"2026-04-03", desc:"Workflowy v1.5.60: zoom view přepracován — header je plnohodnotný NodeRow, šipky a navigace fungují v zoomu, kurzor se neztrácí. Enter na uzlu s viditelnými dětmi vytvoří child. Ctrl+Enter zaškrtne rekurzivně a skáče na dalšího nezaškrtnutého bratra. Ctrl+Shift+Backspace naviguje na bratra. Ctrl+Z obnoví kurzor. Per-panel filtr hotových nodů. Column swap se ukládá.", tags:["novinka","oprava","ux"], current:true },
    { v:"4.22", build:"0475", date:"2026-03-30", desc:"Workflowy: WF: Masáže přidáno do sekce Masáže jako samostatná instance s vlastními daty (localStorage ms_wf_masaze). Sdílí komponentu s Trading sekcí, data jsou zcela oddělená.", tags:["novinka","ux"] },
    { v:"4.21", build:"0474", date:"2026-03-30", desc:"Workflowy: přejmenováno z 'Myšlenková mapa' na 'Workflowy' napříč celou aplikací — typy (WfNode, WfCol), CSS třídy (wf-*), state klíče (wfVyvoj, wfBeta1…), ID stránek (wf_vyvoj…).", tags:["ux"] },
    { v:"4.20", build:"0473", date:"2026-03-30", desc:"Workflowy: Alt+Shift+↑/↓ posune uzel nebo blok (multiselect) o jednu pozici nahoru/dolů. Ctrl+↑/↓ sbalí/rozbalí childs. Alt+↑/↓ zoom in na uzel / zoom out na parenta.", tags:["novinka","ux"] },
    { v:"4.19", build:"0472", date:"2026-03-30", desc:"Workflowy: strukturovaný paste — při Ctrl+V se uzly s potomky vloží jako sourozenci zachovávající celou stromovou hierarchii (ne jen plochý text).", tags:["novinka","ux"] },
    { v:"4.18", build:"0471", date:"2026-03-30", desc:"Workflowy: oprava cross-instance paste — Ctrl+C/V funguje správně při přepínání mezi instancemi (Vývoj, Beta 1, Masáže…). Klávesové zkratky reagují jen v aktivní (viditelné) instanci.", tags:["oprava","ux"] },
    { v:"4.17", build:"0470", date:"2026-03-30", desc:"Workflowy: 5 samostatných instancí v Trading sidebaru — WF: Vývoj, WF: Beta 1, WF: Masáže, WF: Trading, WF: Osobní. Každá má vlastní data, sdílí společný clipboard.", tags:["novinka","ux"] },
    { v:"4.16", build:"0469", date:"2026-03-26", desc:"Sidebar: kliknutí na logo 'Marek Šťastný' dojede scrollem plynule nahoru místo okamžitého skoku na začátek stránky.", tags:["ux"], current:true },
    { v:"4.15", build:"0468", date:"2026-03-26", desc:"Header navigace: tři jasně oddělené stavy — výchozí (tmavý text), hover (černé pozadí + bílý text, plná výška lišty), aktivní (černé pozadí + skupinová barva textu: zelená / oranžová / šedá). Mezery mezi položkami odstraněny. Barva zelené sjednocena s bannerem Masáží.", tags:["vzhled","ux"] },
    { v:"4.14", build:"0467", date:"2026-03-26", desc:"Masáže: zákulisní foto místnosti jako jemné pozadí celé stránky — poloprůhledný overlay zachovává čitelnost textu.", tags:["vzhled"] },
    { v:"4.13", build:"0466", date:"2026-03-26", desc:"Masáže: sekce Nabídka masáží, Co říkají klienti a Objednejte se mají jednotné zelené bannery centrované přes celou šířku. Nadpisy sekcí zvětšeny na 2,5 rem.", tags:["vzhled","ux"] },
    { v:"4.12", build:"0465", date:"2026-03-26", desc:"Masáže – Reference: každá karta má kruhový avatar. 20+ reálných fotek automaticky přiřazeno dle jména, ostatní dostávají ženskou nebo mužskou siluetu.", tags:["novinka","ux"] },
    { v:"4.11", build:"0464", date:"2026-03-26", desc:"Světlý mód jako výchozí téma celého webu — teplá bílá místo černé. Přepínač ☀/🌙 v pravém rohu headeru, preference uložena v localStorage. Trading sekce zůstává vždy tmavá.", tags:["novinka","vzhled"] },
    { v:"4.10", build:"0463", date:"2026-03-26", desc:"Separator 'Pevný' přejmenován na 'Obsah' v sidebaru Masáží i Tradingu — uživatelsky srozumitelnější označení fixních položek.", tags:["ux"] },
    { v:"4.09", build:"0462", date:"2026-03-26", desc:"Myšlenková mapa: odstraněn 1px layout shift u víceřádkových uzlů při přepínání editace — span je vždy v layout flow (visibility:hidden při editaci), textarea je vždy position:absolute.", tags:["oprava","ux"] },
    { v:"4.08", build:"0461", date:"2026-03-26", desc:"Myšlenková mapa: Ctrl+V respektuje správný cílový sloupec — při vkládání do označené skupiny uzlů se vloží do jejich sloupce, ne do posledního editovaného.", tags:["oprava","ux"] },
    { v:"4.07", build:"0460", date:"2026-03-26", desc:"Myšlenková mapa: Ctrl+C na označených uzlech zkopíruje celou strukturu (včetně poduzlů s odsazením) do systémového clipboardu.", tags:["novinka","ux"] },
    { v:"4.06", build:"0459", date:"2026-03-26", desc:"Myšlenková mapa: šipky ↑↓←→ při multi-selectu přestaly scrollovat stránku. Samotná šipka (bez Shift) výběr zruší a vrátí kurzor na uzel — nahoru na první označený, dolů na poslední.", tags:["oprava","ux"] },
    { v:"4.05", build:"0458", date:"2026-03-26", desc:"Barevné sjednocení Návyky vs. Workflowy — ikony v Návycích jsou méně křiklavé (border snížen na 60 % opacity), panely Workflowy jsou výraznější: silnější rámeček, sytější hlavička, barevný proužek nahoře.", tags:["vzhled","ux"] },
    { v:"4.04", build:"0457", date:"2026-03-25", desc:"Přihlášení + Sync: oprava race condition — data z localStorage jsou zachycena ještě před otevřením Google přihlašovacího okna, takže nemohou být přepsána vzdálenými daty z Firestore.", tags:["oprava"] },
    { v:"4.03", build:"0456", date:"2026-03-25", desc:"Tlačítko ☁ Sync — manuální okamžité uložení dat do cloudu bez čekání na auto-debounce. Zobrazí stav (Ukládám… / ✓ Uloženo). Funguje i bez přihlášení — kliknutí otevře Google přihlášení a po jeho dokončení data automaticky synchronizuje.", tags:["novinka","ux"] },
    { v:"4.02", build:"0455", date:"2026-03-25", desc:"Firebase data se ukládají do kolekce 'masaze' (odděleno od starého projektu 02_Trading). Okamžité uložení bez 2s debounce přidáno jako cloudSaveNow pro explicitní sync operace.", tags:["oprava"] },
    { v:"4.01", build:"0454", date:"2026-03-25", desc:"Nasazení na app.marekstastny.com — Trading běží na VPS s HTTPS (Let's Encrypt). Google OAuth funguje bez omezení. Data jsou sdílena napříč zařízeními přes Firebase.", tags:["novinka"] },
    { v:"4.00", build:"0453", date:"2026-03-25", desc:"Přetahování kategorií v levém panelu (Návyky, Deník…) nyní správně uloží nové pořadí okamžitě a zachová ho i po refreshi. Předchozí verze ho mohla přepsat jiným voláním.", tags:["oprava","ux"] },
    { v:"3.99", build:"0452", date:"2026-03-25", desc:"Trading sekce se zobrazí okamžitě bez blikání — stav (zvyky, deník, mapa) se načítá synchronně při prvním renderu místo zpožděně přes useEffect.", tags:["oprava","ux"] },
    { v:"3.98", build:"0451", date:"2026-03-25", desc:"Šipková navigace ↑/↓ v levém panelu respektuje vlastní pořadí kategorií po drag & drop — prochází je ve stejném pořadí, v jakém jsou vizuálně seřazeny.", tags:["novinka","ux"] },
    { v:"3.97", build:"0450", date:"2026-03-25", desc:"Navigace horního menu přepracována na jediný zdroj pravdy — přidání nebo odebrání položky stačí změnit na jednom místě a projeví se v menu i šipkové navigaci.", tags:["oprava"] },
    { v:"3.96", build:"0449", date:"2026-03-25", desc:"Root adresa / automaticky přesměruje na Masáže. Přímé odkazy /?page=o-mne a /?page=kontakt fungují nadále bez přesměrování.", tags:["novinka","ux"] },
    { v:"3.95", build:"0448", date:"2026-03-25", desc:"Sidebar se skryje na stránkách O mně a Kontakt — jsou to samostatné stránky bez sub-navigace. Obsah si zachovává stejnou šířku, jako kdyby panel byl přítomen.", tags:["ux"] },
    { v:"3.94", build:"0447", date:"2026-03-25", desc:"Odstraněna položka \u201EÚvod\u201C z horního menu — root automaticky přesměruje na Masáže, Úvod tak postrádal smysl.", tags:["ux"] },
    { v:"3.93", build:"0446", date:"2026-03-25", desc:"Položky O mně a Kontakt v horním menu se správně zvýrazní neutrální šedou barvou, když jsou aktivní.", tags:["oprava","ux"] },
    { v:"3.92", build:"0445", date:"2026-03-25", desc:"Šipková navigace ←/→ prochází celým horním menu v pořadí: Masáže → Kurzy → Masáž za masáž → Trading → O mně → Kontakt. Změna menu se automaticky projeví i v šipkách.", tags:["novinka","ux"] },
    { v:"3.91", build:"0444", date:"2026-03-25", desc:"Opraveny 3 glitche při refreshi stránky — panel se přestal blikat, menu přestalo mizet a obsah se přestal posouvat dolů. Příčinou bylo čtení nastavení z localStorage až po prvním vykreslení.", tags:["oprava","ux"] },
    { v:"3.90", build:"0443", date:"2026-03-23", desc:"Kategorie Trading (Návyky, Deník, Q&A, Knowledge base, Slovník, Timer, Myšlenková mapa, Poznámky) přesunuty do globálního sidebaru osobního webu přes page-state navigaci.", tags:["novinka","ux"] },
    { v:"3.89", build:"0442", date:"2026-03-23", desc:"Sjednocen vizuál levého panelu s ostatními sekcemi webu. Odstraněny CSS konflikty trading.css s globals.css – sidebar vypadá konzistentně napříč celým webem.", tags:["oprava","vzhled"] },
    { v:"3.88", build:"0441", date:"2026-03-23", desc:"Návyky: splněné položky jsou zašedlé s přeškrtnutým názvem — jasně oddělené od nesplněných. Nesplněné položky jsou barevně zvýrazněny a ukazují, co zbývá udělat.", tags:["ux","vzhled"] },
    { v:"3.87", build:"0440", date:"2026-03-23", desc:"Návyky: nesplněné položky jsou nyní barevně zvýrazněny — jasně ukazují, co zbývá udělat. Splněné položky se utlumí do pozadí.", tags:["ux","vzhled"] },
    { v:"3.86", build:"0439", date:"2026-03-23", desc:"Návyky: kliknutí na název panelu nyní umístí kurzor na konec textu místo výběru celého názvu.", tags:["oprava","ux"] },
    { v:"3.85", build:"0438", date:"2026-03-23", desc:"Návyky: kompaktnější karty — menší ikona, méně odsazení, menší mezery. Na stránku se vejde výrazně více položek najednou.", tags:["ux"] },
    { v:"3.84", build:"0437", date:"2026-03-23", desc:"Návyky: kliknutí mimo panel při přejmenování ho uloží a ukončí editaci.", tags:["oprava","ux"] },
    { v:"3.83", build:"0436", date:"2026-03-23", desc:"Myšlenková mapa: kliknutí do názvu mapy umístí kurzor přesně na místo kliknutí místo označení celého textu.", tags:["oprava","ux"] },
    { v:"3.82", build:"0435", date:"2026-03-23", desc:"Návyky: při přejmenování panelu se už nezobrazuje horizontální čára pod názvem, která způsobovala posunutí počítadla položek.", tags:["oprava","ux"] },
    { v:"3.81", build:"0434", date:"2026-03-23", desc:"Návyky: výběr barvy panelu lze zavřít pravým klikem — stejně jako levým klikem mimo paletu.", tags:["oprava","ux"] },
    { v:"3.80", build:"0433", date:"2026-03-23", desc:"Přihlášení přes Google: data se ukládají do cloudu a jsou dostupná z jakéhokoli zařízení. Tlačítko přihlášení je v pravém dolním rohu.", tags:["novinka"] },
    { v:"3.79", build:"0432", date:"2026-03-23", desc:"Myšlenková mapa: při přesouvání uzlu se nezobrazuje jeho vizuální kopie — vidět je jen linka ukazující cílové místo.", tags:["oprava","ux"] },
    { v:"3.78", build:"0431", date:"2026-03-23", desc:"Myšlenková mapa: tažení z uzlu ven (nahoru nebo dolů) automaticky přepne do multiselektu — uvnitř uzlu se stále vybírá text.", tags:["novinka","ux"] },
    { v:"3.77", build:"0430", date:"2026-03-23", desc:"Myšlenková mapa: kurzor ručičky při přetahování uzlu se teď drží po celou dobu tažení i při přejezdu přes jiné prvky.", tags:["oprava","ux"] },
    { v:"3.76", build:"0429", date:"2026-03-23", desc:"Myšlenková mapa: při přetahování uzlu zůstane kurzor jako ručička po celou dobu tažení.", tags:["oprava","ux"] },
    { v:"3.75", build:"0428", date:"2026-03-23", desc:"Myšlenková mapa: přetažení jednoho označeného uzlu funguje stejně jako přetažení skupiny — uzel se přesouvá jako součást výběru.", tags:["oprava","ux"] },
    { v:"3.74", build:"0427", date:"2026-03-23", desc:"Myšlenková mapa: při označování více uzlů tažením se už nepohybuje celá plocha — posouvání plochy a označování se navzájem neruší.", tags:["oprava","ux"] },
    { v:"3.73", build:"0426", date:"2026-03-23", desc:"Myšlenková mapa: ukazatel místa přemístění při přesouvání uzlů už neodsouvá ostatní řádky — vykreslen přes ně bez narušení layoutu.", tags:["oprava","ux"] },
    { v:"3.72", build:"0425", date:"2026-03-23", desc:"Myšlenková mapa: kliknutí na položku v jiném sloupci a okamžité tažení pro výběr textu teď funguje na první dobrou — není třeba kliknout dvakrát.", tags:["oprava","ux"] },
    { v:"3.71", build:"0424", date:"2026-03-22", desc:"Timer: seznam historických timerů je nyní schovaný a otevře se kliknutím na hlavičku — nezabírá místo, dokud ho nepotřebuješ.", tags:["ux"] },
    { v:"3.70", build:"0423", date:"2026-03-20", desc:"Myšlenková mapa: při přeskoku šipkou doprava do názvu sousední mapy se kurzor umístí na začátek názvu, ne na konec.", tags:["oprava","ux"] },
    { v:"3.69", build:"0422", date:"2026-03-20", desc:"Myšlenková mapa: navigace šipkami mezi mapami prochází přes nadpis mapy — šipka doprava z poslední položky jedné mapy přeskočí nejdřív na nadpis sousední mapy, a teprve pak na její uzly. Totéž platí opačně.", tags:["novinka","ux"] },
    { v:"3.68", build:"0421", date:"2026-03-20", desc:"Myšlenková mapa: Delete na posledním prázdném uzlu přesune kurzor na předchozí uzel místo jeho ztráty. Pokud byl jediný uzel v mapě, přesune focus do názvu mapy.", tags:["oprava","ux"] },
    { v:"3.67", build:"0420", date:"2026-03-20", desc:"Myšlenková mapa: kliknutí a tažení pro výběr textu uvnitř uzlu funguje okamžitě — označení více uzlů najednou se aktivuje pouze při tažení z prázdného místa.", tags:["oprava","ux"] },
    { v:"3.66", build:"0419", date:"2026-03-20", desc:"Myšlenková mapa: Ctrl+Shift+Backspace smaže aktuálně editovaný uzel i s jeho poduzly.", tags:["novinka","ux"] },
    { v:"3.65", build:"0418", date:"2026-03-20", desc:"Myšlenková mapa: nový uzel vytvořený Enterem z názvu mapy se přidá na začátek seznamu, ne na konec.", tags:["oprava","ux"] },
    { v:"3.64", build:"0417", date:"2026-03-20", desc:"Myšlenková mapa: oprava přesného umístění kurzoru při kliknutí do textu uzlu — kurzor nyní dopadne přesně tam, kde uživatel kliknul, hned napoprvé.", tags:["oprava","ux"] },
    { v:"3.63", build:"0416", date:"2026-03-20", desc:"Myšlenková mapa: šipka doleva na poduzlu skočí na rodiče, ne na předchozí položku v pořadí. Teprve šipka doleva z rodiče přeskočí na poslední podpoložku předchozího uzlu.", tags:["ux","oprava"] },
    { v:"3.62", build:"0415", date:"2026-03-20", desc:"Myšlenková mapa: oprava přesného umístění kurzoru při kliknutí — pozice se zachytí ihned při stisku tlačítka myši, aby ji opožděné překreslení nestihlo zneplatnit.", tags:["oprava","ux"] },
    { v:"3.61", build:"0414", date:"2026-03-20", desc:"Myšlenková mapa: šipka doprava z poslední položky přeskočí na název prázdné mapy vpravo (místo zaseknutí na místě).", tags:["oprava","ux"] },
    { v:"3.60", build:"0413", date:"2026-03-20", desc:"Myšlenková mapa: kliknutí na uzel umístí kurzor přesně na místo kliknutí. Klik do prázdného místa za textem umístí kurzor na konec řádku.", tags:["oprava","ux"] },
    { v:"3.59", build:"0412", date:"2026-03-20", desc:"Myšlenková mapa: šipka doleva na prvním uzlu levé mapy přeskočí na název mapy. Ze názvu mapy šipkou doprava nebo dolů se vrátíte zpět na první uzel.", tags:["ux","novinka"] },
    { v:"3.58", build:"0411", date:"2026-03-20", desc:"Myšlenková mapa: smazání posledního uzlu v mapě přesune kurzor do názvu mapy — odtud lze Enterem rovnou přidat nový uzel.", tags:["ux","oprava"] },
    { v:"3.57", build:"0410", date:"2026-03-20", desc:"Myšlenková mapa: táhnutí pro označení uzlů funguje hned od prvního kliknutí — i při přechodu z editovaného uzlu na jiný.", tags:["oprava","ux"] },
    { v:"3.56", build:"0409", date:"2026-03-20", desc:"Myšlenková mapa: kliknutí na název mapy umístí kurzor přesně na místo kliknutí, namísto označení celého textu.", tags:["oprava","ux"] },
    { v:"3.55", build:"0408", date:"2026-03-20", desc:"Myšlenková mapa: navigace šipkami nahoru a dolů se drží začátku řádku — při přechodu na jiný uzel kurzor vždy začíná na prvním znaku, bez skakání na konec řádku.", tags:["oprava","ux"] },
    { v:"3.54", build:"0407", date:"2026-03-20", desc:"Myšlenková mapa: oprava odkazu Ctrl+K — nabídka pro vložení URL se po zavření editace automaticky schová a znovu neotvírá. Vstupní pole pro URL má neutrální ohraničení, aby splývalo s modrým textem odkazu.", tags:["oprava","ux"] },
    { v:"3.53", build:"0406", date:"2026-03-20", desc:"Myšlenková mapa: Backspace na posledním znaku prázdného uzlu přesune kurzor na konec předchozího uzlu (ne na začátek).", tags:["oprava","ux"] },
    { v:"3.52", build:"0405", date:"2026-03-20", desc:"Myšlenková mapa: Ctrl+K při editaci uzlu otevře vstup pro vložení odkazu. Text uzlu se zbarví modře a kliknutím se otevře odkaz v nové záložce. Tlačítko ✕ odkaz odebere.", tags:["novinka","ux"] },
    { v:"3.51", build:"0404", date:"2026-03-20", desc:"Myšlenková mapa: přejmenování mapy přes levý klik na název (místo pravého kliku). Při přejmenování text ani název neskoční — editační pole má stejné rozměry a font jako zobrazený text.", tags:["ux","oprava"] },
    { v:"3.50", build:"0403", date:"2026-03-20", desc:"Myšlenková mapa: šipka doprava na posledním uzlu přeskočí na první uzel vedlejší mapy vpravo. Šipka doleva na prvním uzlu přeskočí na poslední uzel mapy vlevo. Celá myšlenková mapa se dá procházet čistě z klávesnice.", tags:["novinka","ux"] },
    { v:"3.49", build:"0402", date:"2026-03-20", desc:"Myšlenková mapa: odrážka a text už při přepínání mezi uzly neposkakují — layout je identický v editačním i zobrazovacím módu. Odrážka je vždy zarovnaná na první řádek textu, i u víceřádkových uzlů.", tags:["oprava","ux"] },
    { v:"3.48", build:"0401", date:"2026-03-20", desc:"Myšlenková mapa: menší mezera nahoře pod oddělovací čárou — sloupce začínají blíže hornímu okraji. Drobečková navigace se nezalamuje do šířky sloupce a zobrazí celou cestu. Ikonka domečku je správně vystředěna.", tags:["ux","oprava"] },
    { v:"3.47", build:"0400", date:"2026-03-20", desc:"Myšlenková mapa: editace dlouhého textu — zalamování textu v editačním poli funguje správně, pole se neukolabuje na jeden řádek. Enter přejde na nový uzel a posune zobrazení k němu.", tags:["oprava","ux"] },
    { v:"3.46", build:"0399", date:"2026-03-20", desc:"Myšlenková mapa: odrážka při kliknutí na prázdný sloupec už neposkakuje — výška editačního pole se nastaví před malováním obrazovky.", tags:["oprava"] },
    { v:"3.45", build:"0398", date:"2026-03-20", desc:"Myšlenková mapa: Enter na prázdném řádku správně vytvoří nový uzel. Tlačítko + Přidat mapu odstraněno — nová mapa se přidá pravým klikem na prázdnou plochu mapy. Při výběru uzlů tažením mizí vizuální obdélník výběru.", tags:["oprava","ux"] },
    { v:"3.44", build:"0397", date:"2026-03-20", desc:"Myšlenková mapa: při editaci dlouhého uzlu text zůstane zalamovaný do šířky sloupce — editační pole se automaticky přizpůsobí výšce textu.", tags:["oprava","ux"] },
    { v:"3.43", build:"0396", date:"2026-03-19", desc:"Myšlenková mapa: výběr uzlů tažením myší — stiskni levé tlačítko a táhni přes uzly pro jejich označení (modré ohraničení). Vybrané uzly lze pak přesunout tažením za odrážku nebo smazat, kopírovat, vložit.", tags:["novinka","ux"] },
    { v:"3.42", build:"0395", date:"2026-03-19", desc:"Myšlenková mapa: nadpis zaměřeného uzlu (v přiblíženém pohledu) lze editovat kliknutím — kurzor se umístí přesně tam, kde kliknete. Šipka dolů přeskočí na první položku. Kliknutí na 'Nová položka' nevyvolá záškub polohy ani tlačítko '+'. Tlačítko odrážky hover circle je menší.", tags:["ux","oprava"] },
    { v:"3.41", build:"0394", date:"2026-03-19", desc:"Myšlenková mapa: zoom do uzlu — kliknutím na tečku (●) se panel zaměří na daný uzel a zobrazí jen jeho větev. Nahoře se zobrazí drobečková navigace (⌂ › rodič › aktuální uzel) pro přepínání úrovní. Přidávání nových položek funguje v rámci zaměřené větve.", tags:["novinka","ux"] },
    { v:"3.40", build:"0393", date:"2026-03-18", desc:"Myšlenková mapa: multi-select — Ctrl+klik vybírá více uzlů najednou (modré zvýraznění). Plovoucí lišta dole nabízí Smazat (Delete), Kopírovat (Ctrl+C) a Vložit (Ctrl+V). Přetažením vybraného uzlu se přesunou všechny vybrané najednou. Ctrl+A vybere vše, Escape zruší výběr.", tags:["novinka","ux"] },
    { v:"3.39", build:"0392", date:"2026-03-18", desc:"Changelog: éra bannery přesunuty na konec své sekce — při čtení odspoda nahoru (nejstarší → nejnovější) banner označuje začátek éry. Verze 1: HTML je nyní úplně dole, Verze 2: Next.js mezi v1 a v2 záznamy.", tags:["ux","oprava"] },
    { v:"3.38", build:"0391", date:"2026-03-18", desc:"Myšlenková mapa: vertikální linka propojující potomky nyní vychází ze středu odrážky rodičovského uzlu. Tlačítko + pro přidání nové položky je zarovnáno na stejnou osu.", tags:["ux","vzhled"] },
    { v:"3.37", build:"0390", date:"2026-03-18", desc:"Myšlenková mapa: ručička pro posun mapy a kliknutí pro posun fungují v celé výšce obrazovky — dříve pod sloupci kurzor přecházel na šipku a posun nefungoval.", tags:["oprava","ux"] },
    { v:"3.36", build:"0389", date:"2026-03-18", desc:"Myšlenková mapa: odstraněn červený zákazový symbol při rychlém pohybu myší nad plochou — způsoboval ho prohlížeč spouštějící nativní drag místo posouvání mapy.", tags:["oprava","ux"] },
    { v:"3.35", build:"0388", date:"2026-03-18", desc:"Myšlenková mapa: přetažením uzlu na pravou stranu jiného uzlu ho vložíte jako jeho potomka — jednoduchý způsob, jak rychle přesunout celou větev do hierarchie jiného uzlu. Při přetahování se zobrazí plovoucí klon celého podstromu.", tags:["novinka","ux"] },
    { v:"3.34", build:"0387", date:"2026-03-18", desc:"Myšlenková mapa: modrá linka při přetahování začíná u odrážky uzlu, nikoliv u levého okraje sloupce — vizuálně přesněji ukazuje cílovou pozici.", tags:["ux","oprava"] },
    { v:"3.33", build:"0386", date:"2026-03-18", desc:"Myšlenková mapa: při přetahování uzlu nelze vložit otce mezi jeho vlastní potomky — modrá linka se v zakázané oblasti nezobrazí.", tags:["oprava","ux"] },
    { v:"3.32", build:"0385", date:"2026-03-18", desc:"Myšlenková mapa: přetahovaný uzel zůstává na místě se zvýrazněním — plovoucí klon sledující kurzor byl odstraněn.", tags:["ux","oprava"] },
    { v:"3.31", build:"0384", date:"2026-03-18", desc:"Myšlenková mapa: uzel bez názvu zobrazuje prázdné místo — odstraněn italický text s popisem chybějícího názvu.", tags:["ux"] },
    { v:"3.30", build:"0383", date:"2026-03-18", desc:"Myšlenková mapa: prázdná mapa zobrazuje výzvu ke kliknutí ve stejné pozici, kde se skutečně vytvoří první položka — vlevo nahoře v těle sloupce, nikoliv uprostřed.", tags:["ux","oprava"] },
    { v:"3.29", build:"0382", date:"2026-03-18", desc:"Myšlenková mapa: ghost při přetahování uzlu zobrazí celý podstrom — vidíte, co přesouváte, včetně všech rozbalených dětí.", tags:["ux"] },
    { v:"3.28", build:"0381", date:"2026-03-18", desc:"Myšlenková mapa: přetahovaný uzel nyní zůstává viditelný se zvýrazněným pozadím — přesně jak to dělá WorkFlowy. Dříve obsah uzlu zmizel a zůstalo jen prázdné místo.", tags:["ux","oprava"] },
    { v:"3.27", build:"0380", date:"2026-03-18", desc:"Myšlenková mapa: kruhovité zvýraznění odrážky při najetí myší zmenšeno na polovinu — méně rušivé, vizuálně čistší.", tags:["ux","vzhled"] },
    { v:"3.26", build:"0379", date:"2026-03-18", desc:"Myšlenková mapa: opraveno přetahování uzlů — uzel se nyní skutečně přesune na cílové místo. Chyba spočívala ve čtení cílové pozice z asynchronního React stavu místo ze synchronního záznamu.", tags:["oprava"] },
    { v:"3.25", build:"0378", date:"2026-03-18", desc:"Myšlenková mapa: Backspace na prázdném uzlu přesune kurzor na předchozí uzel — lze mazat celý seznam postupně nahoru. Ctrl+Z vrátí libovolnou změnu v mapě. Opravena tučnost písma při editaci položky.", tags:["ux","novinka","oprava"] },
    { v:"3.24", build:"0377", date:"2026-03-18", desc:"Myšlenková mapa: Backspace na prázdném řádku smaže celý uzel — stačí smazat název a stisknout Backspace znovu.", tags:["ux","novinka"] },
    { v:"3.23", build:"0376", date:"2026-03-18", desc:"Myšlenková mapa: přetahování uzlů ve stylu WorkFlowy — při tažení se nezobrazuje plovoucí klon, ale jen modrá čára na cílové pozici a prázdné místo po přetahovaném uzlu. Odrážky (●) jsou větší a lépe uchopitelné. Stín přetahovaného sloupce výrazně zmenšen.", tags:["ux","oprava"] },
    { v:"3.22", build:"0375", date:"2026-03-18", desc:"Myšlenková mapa: prázdný sloupec zobrazuje centrované tlačítko + Nová položka. Kliknutím kamkoli na tuto plochu se rovnou vytvoří nová položka připravená k zapsání.", tags:["ux"] },
    { v:"3.21", build:"0374", date:"2026-03-17", desc:"Myšlenková mapa: kliknutí na uzel ho již nezmenší. Plochu mapy lze přetáhnout levým tlačítkem myši — chyť prázdné místo a posuň mapu doleva nebo doprava.", tags:["oprava","ux"] },
    { v:"3.20", build:"0373", date:"2026-03-18", desc:"Myšlenková mapa: přetahování sloupců nyní správně zobrazuje čárkovaný obrys na původním místě a pohyblivý duplikát sledující kurzor — stejně jako přesouvání panelů v hlavní části aplikace.", tags:["oprava","ux"] },
    { v:"3.19", build:"0372", date:"2026-03-18", desc:"Myšlenková mapa: přetahování uzlů — chytni odrážku (●) a přesuň uzel i s celým podstromem na jiné místo, a to i do jiné mapy. Při tažení se zobrazí modrá linka jako cílová pozice.", tags:["novinka","ux"] },
    { v:"3.18", build:"0371", date:"2026-03-18", desc:"Myšlenková mapa: nový čistý vizuál ve stylu WorkFlowy — uzly jsou prosté řádky s odrážkou a šipkou pro rozbalení. Levý klik zobrazí jen holý textový kurzor bez tlačítek. Opraveno zanořování zpět (Shift+Tab) u hlubších úrovní.", tags:["ux","oprava","vzhled"] },
    { v:"3.17", build:"0370", date:"2026-03-18", desc:"Myšlenková mapa: levý klik na uzel rovnou otevře editaci — kurzor se umístí přímo do názvu. Ikonka 🔗 otevírá odkaz. Tab a Shift+Tab nyní skutečně fungují pro přesun uzlu v hierarchii.", tags:["ux","oprava"] },
    { v:"3.16", build:"0369", date:"2026-03-18", desc:"Myšlenková mapa: klávesové zkratky ve stylu WorkFlowy — Enter uloží uzel a ihned otevře prázdného sourozence, Tab přesune uzel o úroveň níž (pod předchozí), Shift+Tab vrátí uzel o úroveň výš. Tlačítko Uložit má nyní neutrální šedý styl.", tags:["novinka","ux"] },
    { v:"3.15", build:"0368", date:"2026-03-18", desc:"Myšlenková mapa: vylepšené přesouvání sloupců — vlastní drag bez závislosti na prohlížečovém HTML5 rozhraní. Při tažení se zobrazí průhledný duplikát sloupce sledující kurzor, ostatní sloupce se průběžně přeskupují. Opravena poloha posuvníku.", tags:["ux","oprava"] },
    { v:"3.14", build:"0367", date:"2026-03-18", desc:"Myšlenková mapa: až šest map vedle sebe — každá mapa je samostatný sloupec s vlastním stromem odkazů. Mapy lze přesouvat tažením za záhlaví, pravý klik na název mapy ho přejmenuje.", tags:["novinka","ux"] },
    { v:"3.13", build:"0366", date:"2026-03-18", desc:"Nová sekce Myšlenková mapa — hierarchický strom odkazů a kategorií s až čtyřmi úrovněmi zanoření. Pravý klik upraví název i URL přímo na místě, tlačítkem + přidáš potomka.", tags:["novinka","ux"] },
    { v:"3.12", build:"0365", date:"2026-03-17", desc:"Timer: ambient zvuk Říčky — tlačítko pro přehrávání říčky ve smyčce na pozadí, hraje dokud ji uživatel ručně nevypne. Nezávislé na odpočítávání.", tags:["novinka","ux"] },
    { v:"3.11", build:"0364", date:"2026-03-17", desc:"Popisky sekcí napříč aplikací jsou výraznější — světlejší barva a o něco větší písmo usnadňuje orientaci v kartách.", tags:["ux","vzhled"] },
    { v:"3.10", build:"0363", date:"2026-03-17", desc:"Zvuky alarmu v časovači — nabídka dvou přiložených zvuků: Gong (zazní jednou) a Říčka (hraje ve smyčce dokud ji uživatel nevypne). Nahrazují dříve generovaný zvuk.", tags:["novinka","ux"] },
    { v:"3.09", build:"0362", date:"2026-03-16", desc:"Barva položek v panelu (zaškrtnuté zvyky, obrys ikonky, název, XP, fajfka, tlačítka kalendáře a odkazu) se přizpůsobuje zvolené barvě panelu.", tags:["ux","vzhled"] },
    { v:"3.08", build:"0361", date:"2026-03-16", desc:"Ke každé položce návyku lze přidat odkaz — při editaci (pravý klik) se zobrazí pole pro URL. Uložený odkaz se na kartě zobrazí jako tlačítko 🔗, kliknutím se otevře v novém okně.", tags:["novinka","ux"] },
    { v:"3.07", build:"0360", date:"2026-03-16", desc:"Stránka Co je nového má zlatý nadpis s číslem aktuální verze. Při přetahování položek menu automatické posouvání sidebar nahoru/dolů při přiblížení ke kraji. Odstraněna možnost zakládat skupiny z levého panelu. Oprava názvu stránky Co je nového v záhlaví.", tags:["ux","oprava","vzhled"] },
    { v:"3.06", build:"0359", date:"2026-03-15", desc:"Přetažení položek v levém menu — kategorie lze nyní uchopit a přesunout nahoru nebo dolů. Přesunuté položky si prohodí pozice.", tags:["ux","novinka"] },
    { v:"3.05", build:"0358", date:"2026-03-15", desc:"Odstraněna sekce Backtesting z navigace.", tags:["oprava"] },
    { v:"3.04", build:"0357", date:"2026-03-15", desc:"Q&A: odpovědi zvýrazňují pojmy ze Slovníku pojmů — kliknutím na pojem se zobrazí tooltip s definicí, stejně jako v Deníku. Přidáno 40 úvodních záznamů napříč třemi měsíci.", tags:["novinka","obsah"] },
    { v:"3.03", build:"0356", date:"2026-03-15", desc:"Q&A: záznamy v archivu se zobrazují jako skládací seznam — otázka je vždy viditelná, odpověď se rozbalí kliknutím. Zlato-modrá vizuální identita Q/A.", tags:["ux","vzhled"] },
    { v:"3.02", build:"0355", date:"2026-03-15", desc:"Nová sekce Q&A — místo pro zapisování otázek a odpovědí. Každý záznam má pole Otázka a pole Odpověď s formátováním, taggováním (@/@) a archivem seřazeným po měsících.", tags:["novinka"] },
    { v:"3.01", build:"0354", date:"2026-03-14", desc:"Oprava přesouvání panelů — swap se nyní spouští až po překonání poloviny sousedního panelu, symetricky oběma směry. Dříve se panel přesouvával okamžitě doprava při sebemenším pohybu.", tags:["oprava","ux"] },
    { v:"3.00", build:"0353", date:"2026-03-14", desc:"Automatické posouvání obrazovky při přetahování položek a panelů — přiblížení kurzoru k okraji obrazovky spustí plynulý posun, takže lze přesunout položku do skrytého panelu bez nutnosti pustit a táhnout znovu.", tags:["novinka","ux"] },
    { v:"2.99", build:"0352", date:"2026-03-14", desc:"Deník: rozepsaný text se již nezobrazuje v seznamu zápisů průběžně při psaní — záznam se přidá až po kliknutí na Uložit.", tags:["oprava","ux"] },
    { v:"2.98", build:"0351", date:"2026-03-14", desc:"Changelog: popisné texty záznamů zobrazeny normální tloušťkou písma — dříve zbytečně tučné.", tags:["oprava","vzhled"] },
    { v:"2.97", build:"0350", date:"2026-03-13", desc:"Deník — velká aktualizace: okamžitý tooltip pro pojmy ze slovníku (bez čekání), kliknutím na pojem filtruje záznamy v deníku, více pojmů najednou s vlastní barvou každého, zobrazí jen záznamy obsahující všechny vybrané pojmy zároveň. Tlačítko Uložit s potvrzením, záznamy se ihned zobrazí v seznamu. Více zápisů v jeden den (záložky + Nový záznam). Formátování textu přímo v editoru — tučné, kurzíva, podtržení, přeškrtnutí bez markdown symbolů (WYSIWYG). Editace historických zápisů inline.", tags:["novinka","ux"] },
    { v:"2.96", build:"0349", date:"2026-03-13", desc:"Oprava opakovaných návyků u vlastních položek — po nastavení počtu opakování se zvyk nyní skutečně chová jako opakovatelný.", tags:["oprava"] },
    { v:"2.95", build:"0348", date:"2026-03-13", desc:"Oprava editace položky — zaškrtnutí opakovaných návyků a změna XP nyní fungují správně. Přidána tlačítka Uložit / Zrušit přímo v editačním formuláři.", tags:["oprava","ux"] },
    { v:"2.94", build:"0347", date:"2026-03-08", desc:"Filtr 'výkon' přidán do sekce Co je nového — záznamy o výkonnostních úpravách nyní lze filtrovat samostatně.", tags:["novinka","ux"] },
    { v:"2.93", build:"0346", date:"2026-03-08", desc:"Plynulejší procházení historických dní — rychlejší překreslování panelů při přepínání mezi daty.", tags:["výkon"] },
    { v:"2.92", build:"0345", date:"2026-03-08", desc:"Výkon: zvýrazňování pojmů ze Slovníku připraveno jednou při startu aplikace, ne opakovaně při každém zobrazení.", tags:["výkon"] },
    { v:"2.91", build:"0344", date:"2026-03-08", desc:"Oprava číslování panelů — čísla nyní vždy správně nad svým panelem.", tags:["oprava","ux"] },
    { v:"2.90", build:"0343", date:"2026-03-08", desc:"Zvýrazňování pojmů ze Slovníku — v Deníku (minulé záznamy) a Knowledge base jsou pojmy ze slovníku podtrženy zlatou barvou a při najetí myší zobrazí tooltip s definicí.", tags:["novinka","ux"] },
    { v:"2.89", build:"0342", date:"2026-03-08", desc:"Oprava: číslování panelů — col-wrap wrapper s position:relative, col-num absolutně nad panelem přes transform. Čísla správně vycentrovaná nad každým panelem.", tags:["oprava","ux"] },
    { v:"2.88", build:"0341", date:"2026-03-08", desc:"Slovník pojmů: plná stránka s 27 pojmy ve 6 kategoriích (Instrumenty, Cenové struktury, Volume Profile, Risk management, Prop trading, Obchodní koncepty) — sestaveno z Deníku. Číslování panelů jako diskrétní pilulka nad každým panelem.", tags:["novinka","obsah","ux"] },
    { v:"2.87", build:"0340", date:"2026-03-08", desc:"Historie: 1× upozornění při první editaci historického dne (toggle, drag položky, drag panelu) — po potvrzení se již nezobrazuje.", tags:["novinka","ux"] },
    { v:"2.86", build:"0339", date:"2026-03-07", desc:"Sidebar: přidán 'Slovník pojmů' (📖) mezi pevné sekce — za Knowledge base, placeholder stránka.", tags:["novinka","ux"] },
    { v:"2.85", build:"0338", date:"2026-03-07", desc:"Historie: drag položek i panelů povolen i v historickém dni · floating badge informuje o historickém režimu.", tags:["novinka","ux"] },
    { v:"2.84", build:"0337", date:"2026-03-07", desc:"Historie: odstraněny hlášení 'pouze pro čtení' a banner 'Prohlížíš historický den'.", tags:["ux"] },
    { v:"2.83", build:"0336", date:"2026-03-07", desc:"Sloupce: číslování nad panely opraveno — col-wrap má pevnou šířku 280px, čísla vždy správně nad svým sloupcem.", tags:["oprava","ux"] },
    { v:"2.82", build:"0335", date:"2026-03-07", desc:"Historie: lze naklikat splnění zvyku zpětně — toggle v readonly módu přepočítá XP, streak, perfectDays, hcount, level z celé historie.", tags:["novinka","ux"] },
    { v:"2.81", build:"0334", date:"2026-03-07", desc:"Deník: historické záznamy (červenec–září 2025, 20 dní) vloženy jako seed data · past entries řazeny do měsíčních sekcí s hlavičkami.", tags:["novinka","obsah"] },
    { v:"2.80", build:"0333", date:"2026-03-07", desc:"Historie: drag-to-scroll (levý klik + tažení) funguje i v readonly módu včetně oblasti sloupců.", tags:["novinka","ux"] },
    { v:"2.79", build:"0332", date:"2026-03-07", desc:"Sloupce: číslování 1–6 v pravém horním rohu headeru — absolutní badge, diskrétní, nezasahuje do layoutu.", tags:["vzhled","ux"] },
    { v:"2.78", build:"0331", date:"2026-03-07", desc:"Historie: každý den má vlastní sadu aktivních položek (activeIds v DailySnap) — jiný počet sloupců i položek per den při prohlížení.", tags:["novinka","dev"] },
    { v:"2.77", build:"0330", date:"2026-03-07", desc:"Dev: seed — náhodný počet sloupců (2–7) i zvyků (1–8 per sloupec) z poolu 30 možných návyků, každé kliknutí = nová sada.", tags:["novinka","dev"] },
    { v:"2.76", build:"0329", date:"2026-03-07", desc:"Dev: seed 20 dní testovacích dat — 4 custom sloupce (1/3/5/7 položek), variabilní denní plnění, navigace přes historii.", tags:["novinka","dev"] },
    { v:"2.75", build:"0328", date:"2026-03-07", desc:"Knowledge base: 3 sekce (Základy, Advanced, Expert) v samostatných sloupcích — každá sekce s popisem a placeholder obsahem.", tags:["novinka","ux"] },
    { v:"2.74", build:"0327", date:"2026-03-07", desc:"Deník: jednoduchý notepad pro každý den — textarea s autosave, seznam předchozích záznamů (posledních 14 dní).", tags:["novinka","ux"] },
    { v:"2.73", build:"0326", date:"2026-03-07", desc:"Vyhledávání: klik na výsledek naviguje přímo na kartu návyků — karta se zvýrazní modrou animací (3s fade) a scrolluje do pohledu.", tags:["novinka","ux"] },
    { v:"2.72", build:"0325", date:"2026-03-07", desc:"Globální vyhledávání Ctrl+F — overlay modal, prohledává návyky (název + sloupec), šipky nahoru/dolů, Enter naviguje na stránku Návyky, Escape zavírá.", tags:["novinka","ux"] },
    { v:"2.71", build:"0324", date:"2026-03-07", desc:"Levý panel: spodní část (sidebar-bottom) vizuálně symetrická s horní částí — min-height shodné s topbar (86px).", tags:["vzhled"] },
    { v:"2.70", build:"0323", date:"2026-03-07", desc:"Banner 'historický den' — absolutní pozice (overlay nad canvasem), nezabírá řádek v layoutu. Vizuálně jako pill s blur.", tags:["oprava","vzhled"] },
    { v:"2.69", build:"0322", date:"2026-03-07", desc:"Přepínání data: tlačítka se nehýbají — pevná šířka datumu (min-width 260px) + tlačítko Dnes vždy v layoutu (visibility místo conditional render).", tags:["oprava","ux"] },
    { v:"2.68", build:"0321", date:"2026-03-07", desc:"Levý panel: pouze 2 stavy (celý / jen ikonky) — stav 'úplně skrytý' odstraněn. SVG šipka v collapsed módu vrací zpět na celý panel.", tags:["ux"] },
    { v:"2.67", build:"0320", date:"2026-03-07", desc:"Levý panel: tlačítko skrytí panelu — SVG ikonka (svislá lišta + šipka vlevo/vpravo podle stavu).", tags:["vzhled"] },
    { v:"2.66", build:"0319", date:"2026-03-07", desc:"Levý panel — collapsed mód: text 'PEVNÝ'/'VLASTNÍ' už nepřetéká přes separátory (overflow: hidden).", tags:["oprava","vzhled"] },
    { v:"2.65", build:"0318", date:"2026-03-07", desc:"Karty návyků: pravý klik = název se změní na input přímo na místě (bez duplikace) · 🗑 nahrazuje checkmark při editaci · odstraněn inline formulář pod kartou · CLAUDE.md aktualizován.", tags:["ux","oprava"] },
    { v:"2.64", build:"0317", date:"2026-03-07", desc:"Karty návyků: pravý klik otevírá inline editaci přímo (bez menu) · odstraněno context menu pro karty · CLAUDE.md: UX princip — žádná kontextová menu.", tags:["ux","oprava"] },
    { v:"2.63", build:"0316", date:"2026-03-07", desc:"Levý panel: přidán separator 'Pevný' mezi Přehled a statické sekce — stejný styl jako separator 'Vlastní'.", tags:["vzhled"] },
    { v:"2.62", build:"0315", date:"2026-03-07", desc:"Levý panel: Přehled — border odstraněn, nahrazen lehkým pozadím · separator 'vlastní' 3px světlejší linka (collapsed i expanded).", tags:["vzhled"] },
    { v:"2.61", build:"0314", date:"2026-03-07", desc:"Levý panel: separator 'vlastní' výraznější — silnější linka, více marginu · collapsed mód 2px linka · Přehled silnější spodní border.", tags:["vzhled"] },
    { v:"2.60", build:"0313", date:"2026-03-07", desc:"Levý panel: Přehled vizuálně zvýrazněn (tučný, světlý, spodní linka) · v collapsed módu separator 'vlastní' zobrazen jako tenká linka.", tags:["vzhled","ux"] },
    { v:"2.59", build:"0312", date:"2026-03-07", desc:"Levý panel: statická horní sekce (Přehled, Návyky, Deník, Knowledge base, Backtesting, Timer) bez drag & drop · konfigurovatelná spodní sekce oddělena separátorem 'vlastní'.", tags:["ux","novinka"] },
    { v:"2.58", build:"0311", date:"2026-03-07", desc:"Levý panel: pravý klik na kategorii = okamžité přejmenování inline · ikonka 🗑 vpravo od inputu · chráněné sekce bez ikonky smazání.", tags:["ux"] },
    { v:"2.57", build:"0310", date:"2026-03-07", desc:"Levý panel: mazání vestavěných sekcí (Deník, Backtesting, Poznámky) přes pravý klik · drag & drop výrazně plynulejší (funkcionální setter zabraňuje zbytečným re-renderům).", tags:["novinka","výkon","ux"] },
    { v:"2.56", build:"0309", date:"2026-03-07", desc:"Levý panel: tlačítka Nová sekce/Nová skupina skryta — přístupná pouze přes pravý klik na položku nebo prázdnou plochu panelu.", tags:["ux"] },
    { v:"2.55", build:"0308", date:"2026-03-07", desc:"Panely: výběr barvy při vytváření + změna barvy z pravého kliku. Default barva neutrální šedá. Custom confirm dialog místo prohlížečového alertu.", tags:["novinka","ux"] },
    { v:"2.54", build:"0307", date:"2026-03-07", desc:"Levý panel: pojmenované skupiny (hnízda) — collapsible named groups, drag & drop s insertion line, přetahování položek mezi skupinami a na top level.", tags:["novinka","ux"] },
    { v:"2.53", build:"0306", date:"2026-03-07", desc:"Levý panel: editace sekcí — pravý klik → přejmenovat/přesunout nahoru|dolů/smazat · drag & drop pořadí · tlačítko přidat sekci · reset na výchozí název.", tags:["novinka","ux"] },
    { v:"2.52", build:"0305", date:"2026-03-07", desc:"Cleanup: odstraněn duplicitní inlineNameEdit systém. Pravý klik na kartu otevře context menu (Upravit zvyk / Historie / Odebrat). Klik na kartu = toggle.", tags:["oprava","ux"] },
    { v:"2.51", build:"0304", date:"2026-03-07", desc:"Editace položky: klik na kartu otevře editační formulář (ne toggle). Toggle ponechán pouze na checkmark tlačítku. Formulář: název, XP stepper, repeat toggle, tlačítko Odebrat vpravo nahoře.", tags:["vzhled","ux"] },
    { v:"2.50", build:"0303", date:"2026-03-07", desc:"Výkon: startTransition + fast state pro okamžitý toggle karet; sidebar useMemo; habitMap bez zbytečných buildů. Sidebar: klikatelný nadpis (reload), linka sjednocena s headerem, ikonky vycentrovány v collapsed módu, expand tab jen při skrytém panelu.", tags:["výkon","vzhled"] },
    { v:"2.49", build:"0302", date:"2026-03-07", desc:"Kalendář: stabilní výška při přepínání měsíců — vždy 6 řádků (42 buněk), trailing prázdné buňky.", tags:["oprava"] },
    { v:"2.48", build:"0301", date:"2026-03-07", desc:"Header: tlačítko XP přesunuto do pravého player baru — blíže ke statistikám, jen na stránce Návyky.", tags:["oprava","vzhled"] },
    { v:"2.47", build:"0300", date:"2026-03-07", desc:"Header: tlačítko XP zobrazeno pouze na stránce Návyky.", tags:["oprava","vzhled"] },
    { v:"2.46", build:"0299", date:"2026-03-07", desc:"Kalendář: kompaktnější modal (360px), čitelnější čísla dní (.75rem/700), odstraněny ikony ✓/✗ z buněk (status zřejmý z barvy).", tags:["vzhled","oprava"] },
    { v:"2.45", build:"0298", date:"2026-03-07", desc:"Header: přidán popisek 'cesta je cíl' pod nadpis TraderEvolution.", tags:["vzhled"] },
    { v:"2.44", build:"0297", date:"2026-03-07", desc:"Přehled: odstraněny karty Sekce a hero text · stránka nyní zobrazuje pouze Rank/XP snapshot a Dnešní log.", tags:["vzhled"] },
    { v:"2.43", build:"0296", date:"2026-03-07", desc:"Header: velký nadpis TraderEvolution (1.85rem) přesunut z Přehledu do headeru · odstraněn z landing hero · header mírně rozšířen (padding 18px).", tags:["vzhled"] },
    { v:"2.42", build:"0295", date:"2026-03-06", desc:"Header: na stránkách mimo Návyky zobrazuje název TraderEvolution uprostřed místo data · konzistentní výška headeru na všech stránkách.", tags:["vzhled"] },
    { v:"2.41", build:"0294", date:"2026-03-06", desc:"Header: datum a navigace dní zobrazeny pouze na stránce Návyky · ostatní stránky mají čistý header s pouze player barem.", tags:["vzhled"] },
    { v:"2.40", build:"0293", date:"2026-03-06", desc:"Ctrl+Z undo: vrácení posledních 20 akcí (toggle zvyku, edit, přidání, smazání, přejmenování panelu, reset opakování) · toast s počtem zbývajících kroků.", tags:["novinka"] },
    { v:"2.39", build:"0292", date:"2026-03-06", desc:"Čitelnost: zesvětlen --text-dim (#5a6070 → #8892a8) · všechny podnadpisy, popisky a sekundární texty jsou nyní čitelnější.", tags:["vzhled"] },
    { v:"2.38", build:"0291", date:"2026-03-06", desc:"Přehled: Dnešní log přesunut z Návyků na stránku Přehled · canvas Návyků má nyní plnou výšku.", tags:["oprava","vzhled"] },
    { v:"2.37", build:"0290", date:"2026-03-06", desc:"Timer: pouze Mořský příboj jako vestavěný zvuk · možnost nahrát vlastní zvuk (MP3/WAV/OGG, max 3 MB, uložen v localStorage).", tags:["novinka"] },
    { v:"2.36", build:"0289", date:"2026-03-06", desc:"Timer: přepracované ambient alarmy (Mořský příboj jako default, Šumění lesa, Potok, Vzdálený vítr, Krb) · odstraněny sekundové presety.", tags:["novinka","vzhled"] },
    { v:"2.35", build:"0288", date:"2026-03-06", desc:"Timer: ambient alarmy (Déšť, Kapky vody, Zvonkohra, Tibetská mísa, Mořský příboj) · odstraněny sekundy z nastavení.", tags:["novinka","vzhled"] },
    { v:"2.34", build:"0287", date:"2026-03-06", desc:"Timer: nová sekce v sidebaru — odpočítávání, presety, výběr zvuku alarmu, název timeru, historie timerů s mazáním.", tags:["novinka"] },
    { v:"2.33", build:"0286", date:"2026-03-06", desc:"Nový panel: popup u kurzoru (position:fixed), toast při dosažení max 6 panelů.", tags:["vzhled","chovani"] },
    { v:"2.32", build:"0285", date:"2026-03-06", desc:"Návyky: delete ikona v headeru panelu při přejmenování (pravý klik → rename + trash).", tags:["novinka","chovani"] },
    { v:"2.31", build:"0284", date:"2026-03-06", desc:"Changelog: tečky na konci všech záznamů.", tags:["vzhled"] },
    { v:"2.30", build:"0283", date:"2026-03-06", desc:"Návyky: panning plochy táhnutím levého tlačítka · nový panel pravým klikem do prázdné plochy (potlačen browser kontext menu).", tags:["novinka","chovani"] },
    { v:"2.29", build:"0282", date:"2026-03-06", desc:"Changelog: diakritika v záznamech a filtrech · filter-bar odstraněn · zesvětlení filtrů.", tags:["vzhled","oprava"] },
    { v:"2.28", build:"0281", date:"2026-03-06", desc:"Návyky: klik na ikonu otevře edit · vlastní panely (klik do prázdné plochy) · max 6 panelů · smazání vlastního panelu · fialová barva.", tags:["novinka","chovani"] },
    { v:"2.27", build:"0280", date:"2026-03-06", desc:"Návyky: emoji picker položky jako floating overlay (onMouseDown+fixed), stejný princip jako panely.", tags:["oprava","chovani"] },
    { v:"2.26", build:"0279", date:"2026-03-06", desc:"Návyky: emotikon klik jen v edit módu · reset opakování klikem na splněnou kartu · tlačítko + přidá položku na vrchol panelu.", tags:["chovani","novinka"] },
    { v:"2.25", build:"0278", date:"2026-03-06", desc:"Návyky edit: pravý klik toggluje edit · klik na ikonu otevře emoji picker · odstraněn Stat · opakování jen číslo + ×.", tags:["chovani","vzhled"] },
    { v:"2.24", build:"0277", date:"2026-03-06", desc:"Návyky: pravý klik na panel = přímý rename · pravý klik na kartu = přímý edit form · oprava drag chyby removeChild při přesunu mezi panely.", tags:["oprava","chovani"] },
    { v:"2.23", build:"0276", date:"2026-03-06", desc:"Landing design: Lexend 400 weight (lehčí popis), větší mezery (hero, karty), progress bar vyšší (8px), karty větší padding a font.", tags:["vzhled"] },
    { v:"2.22", build:"0275", date:"2026-03-06", desc:"Landing page: opraveno centrování wrapperu — align-self:center + width:700px místo min() který nefungoval ve flex kontextu.", tags:["oprava","vzhled"] },
    { v:"2.21", build:"0274", date:"2026-03-06", desc:"Landing page: centrování hero sekce, player snapshot posunut výš (menší padding), Řídící centrum přejmenováno na Knowledge base včetně ikony a popisku.", tags:["oprava","vzhled"] },
    { v:"2.20", build:"0273", date:"2026-03-06", desc:"Landing page jako výchozí stránka — hero sekce, player snapshot (level, XP, streak), dnešní progress bar, navigační karty sekcí · 'Přehled' jako první položka sidebaru.", tags:["novinka","vzhled"] },
    { v:"2.19", build:"0272", date:"2026-03-03", desc:"Changelog: tag picker nahoře — všechny štítky s počtem záznamů, kliknutím filtruješ bez hledání v záznamech · aktivní stav tagů (glow border).", tags:["novinka","vzhled"] },
    { v:"2.18", build:"0271", date:"2026-03-03", desc:"Changelog: blikající kurzor skryt přes caret-color:transparent (text zůstává označitelný) · filtrování tagů přepnuto na AND logiku (kumulativní).", tags:["oprava","chovani"] },
    { v:"2.17", build:"0270", date:"2026-03-03", desc:"Changelog: blikající kurzor opraven (user-select:none) · multi-tag filtrování (OR logika) · tlačítko 'vše ✕' pro reset všech filtrů.", tags:["oprava","novinka","chovani"] },
    { v:"2.16", build:"0269", date:"2026-03-03", desc:"Odstraněny neviditelné klikatelné buttony filtru — filtrování zůstává přes tagy v záznamech.", tags:["oprava","chovani"] },
    { v:"2.15", build:"0268", date:"2026-03-03", desc:"Changelog — kurzor změněn na šipku (cursor:default), označování textu zachováno.", tags:["oprava","vzhled"] },
    { v:"2.14", build:"0267", date:"2026-03-03", desc:"CLAUDE.md — přepsán postup před commitem jako povinný checklist (changelog + badge + commit).", tags:["chovani"] },
    { v:"2.13", build:"0266", date:"2026-03-03", desc:"Doplněny chybějící záznamy v2.08–v2.12 do changelogu · aktualizován sidebar badge.", tags:["oprava"] },
    { v:"2.12", build:"0265", date:"2026-03-03", desc:"Aktivní filtr clear button — odstraněn filter:brightness, čistší vzhled bez artefaktů.", tags:["oprava","vzhled"] },
    { v:"2.11", build:"0264", date:"2026-03-03", desc:"Sidebar badge 'Co je nového' aktualizován · CLAUDE.md doplněn o připomínku badge.", tags:["oprava"] },
    { v:"2.10", build:"0263", date:"2026-03-03", desc:"V1 datumy rozloženy 25.–28. 2. · šířka changelogu fixní při filtraci · kurzor po kliku · aktivní štítek v barvě originálního tagu.", tags:["oprava","vzhled"] },
    { v:"2.09", build:"0262", date:"2026-03-03", desc:"Aktivní štítek filtru zobrazen místo 'x vše' · bez layout shiftu (visibility místo podmíněného renderu).", tags:["vzhled","chovani"] },
    { v:"2.08", build:"0261", date:"2026-03-03", desc:"'Éra' přejmenována na 'Verze' · odstraněn mini-nadpis · datumy v2.01–v2.02 opraveny na 1. 3. 2026.", tags:["vzhled","oprava"] },
    { v:"2.07", build:"0260", date:"2026-03-03", desc:"Štítky v záznamu klikatelné jako filtr · odstraněna v2.03 (Spánek) · přečíslování Verze 2.", tags:["oprava","chovani"] },
    { v:"2.06", build:"0259", date:"2026-03-03", desc:"Changelog: 2 verze, filtrování podle štítku, doplněny všechny Verze 1 záznamy, zesvětlení metadat, číslování v1.XXX / v2.XX.", tags:["vzhled","prepracovani"], major:true },
    { v:"2.05", build:"0258", date:"2026-03-03", desc:"Redesign changelogu — sémantické verzování, vizuální oddělení verzí, datumování, badge aktuální verze.", tags:["vzhled","prepracovani"], major:true },
    { v:"2.04", build:"0257", date:"2026-03-03", desc:"Vypnut Next.js Dev Toolbar (devIndicators: false).", tags:["chovani"] },
    { v:"2.03", build:"0256", date:"2026-03-03", desc:"Přidán CLAUDE.md — separator odpovědí, workflow pravidla pro verzování.", tags:["chovani"] },
    { v:"2.02", build:"0254", date:"2026-03-01", desc:"Pravý klik na kartu: inline edit (název, ikona, XP, stat, opakování) · Pravý klik na panel: přejmenovat, změnit ikonu · Přetahování celých panelů.", tags:["novinka","chovani"], major:true },
    { v:"2.01", build:"0253", date:"2026-03-01", desc:"Next.js přepis — kompletní rewrite page.tsx + globals.css, pixel-perfect věrnost originálu.", tags:["prepracovani","novinka"], major:true },
    { era:2, title:"Verze 2 — Next.js & Claude AI", sub:"Moderní stack · AI-asistovaný vývoj · od 1. 3. 2026" },
    { v:"1.216", build:"0216", date:"2026-02-28", desc:"Drag kategorií: prostor pro vložení se otevírá až po přejetí na jinou položku.", tags:["chovani"] },
    { v:"1.215", build:"0215", date:"2026-02-28", desc:"Pravý klik v menu — přejmenovat, smazat, přidat kategorii nebo oddělovník.", tags:["novinka","chovani"], major:true },
    { v:"1.214", build:"0214", date:"2026-02-28", desc:"Odstraněno tlačítko „Upravit menu\" — vše přes pravý klik.", tags:["chovani"] },
    { v:"1.213", build:"0213", date:"2026-02-28", desc:"Oddělovníky: oprava duplikace, možnost tažení, vložení pod oddělovník.", tags:["oprava"] },
    { v:"1.212", build:"0212", date:"2026-02-28", desc:"Tažení kategorií: opraveno označování textu při pohybu myší.", tags:["oprava","chovani"] },
    { v:"1.211", build:"0211", date:"2026-02-28", desc:"Správa navigačního menu: přejmenování, mazání, nové kategorie, oddělovníky.", tags:["novinka"] },
    { v:"1.210", build:"0210", date:"2026-02-28", desc:"Drag kategorií v menu: ghost bez obsahu, slot reaguje jen na přechod přes jinou položku.", tags:["chovani","oprava"] },
    { v:"1.209", build:"0209", date:"2026-02-28", desc:"Správné číslování verze (0208 → 0209).", tags:["oprava"] },
    { v:"1.208", build:"0208", date:"2026-02-28", desc:"Drag zvyků: oprava označování textu, ghost bez duplikace obsahu.", tags:["oprava","chovani"] },
    { v:"1.207", build:"0207", date:"2026-02-28", desc:"Editační formulář přesunut dovnitř karty — nelze se odtrhnout při tažení.", tags:["oprava"] },
    { v:"1.206", build:"0206", date:"2026-02-28", desc:"Tažení položek v navigačním menu — změna pořadí přetažením.", tags:["novinka","chovani"] },
    { v:"1.205", build:"0205", date:"2026-02-28", desc:"Klik mimo picker ho zavře, aniž by aktivoval prvek pod ním.", tags:["oprava","chovani"] },
    { v:"1.204", build:"0204", date:"2026-02-28", desc:"Picker se zavře kliknutím mimo něj.", tags:["chovani"] },
    { v:"1.203", build:"0203", date:"2026-02-28", desc:"Oprava: picker se při opakovaném kliknutí správně přepíná.", tags:["oprava"] },
    { v:"1.202", build:"0202", date:"2026-02-28", desc:"Picker emoji: klik na ikonu znovu ho zavře (toggle).", tags:["chovani"] },
    { v:"1.201", build:"0201", date:"2026-02-28", desc:"Picker emoji: celá plocha ikonky je klikatelná, nejen symbol.", tags:["oprava","chovani"] },
    { v:"1.199", build:"0199", date:"2026-02-28", desc:"Tažení zvyků mezi panely (Spánek ↔ Příprava ↔ Exekuce).", tags:["novinka","chovani"], major:true },
    { v:"1.198", build:"0198", date:"2026-02-28", desc:"Levá navigační lišta + struktura sekcí aplikace.", tags:["novinka","vzhled"], major:true },
    { v:"1.183", build:"0183", date:"2026-02-27", desc:"Správné číslování verzí — dohnání nezapočítaných změn.", tags:["oprava"] },
    { v:"1.182", build:"0182", date:"2026-02-27", desc:"Emoji kategorie: srdce → Ostatní, nová kategorie Ostatní.", tags:["vzhled"] },
    { v:"1.181", build:"0181", date:"2026-02-27", desc:"Výběr emoji: odstraněny nepraktické ikony ze zdraví.", tags:["vzhled"] },
    { v:"1.180", build:"0180", date:"2026-02-27", desc:"Emoji kategorie: Mindset+Cíle sloučeny, přidáno Cvičení, odstraněna Příroda.", tags:["vzhled"] },
    { v:"1.179", build:"0179", date:"2026-02-27", desc:"Kategorie emoji vždy na jednom řádku (bez zalomení).", tags:["vzhled"] },
    { v:"1.178", build:"0178", date:"2026-02-27", desc:"Oprava: ikonka návyku se správně ukládá.", tags:["oprava"] },
    { v:"1.177", build:"0177", date:"2026-02-27", desc:"Floating picker emoji: reorganizace kategorií, bez vyhledávání.", tags:["vzhled","prepracovani"] },
    { v:"1.176", build:"0176", date:"2026-02-27", desc:"Floating picker emoji — výběr ikonky přímo z karty návyku.", tags:["novinka"], major:true },
    { v:"1.174", build:"0174", date:"2026-02-27", desc:"XP notifikace: zelené/červené, správná pozice vedle XP baru.", tags:["vzhled"] },
    { v:"1.172", build:"0172", date:"2026-02-27", desc:"Oprava blikání při opětovném otevření editačního formuláře.", tags:["oprava"] },
    { v:"1.168", build:"0168", date:"2026-02-26", desc:"Long-press 500 ms pro odebrání opakování (dříve Ctrl+klik).", tags:["novinka","chovani"] },
    { v:"1.165", build:"0165", date:"2026-02-26", desc:"Inline editace návyku přes pravý klik na kartu.", tags:["novinka","chovani"], major:true },
    { v:"1.150", build:"0150", date:"2026-02-26", desc:"Rebrand na TraderEvolution, tagline „cesta je cíl\", nový header.", tags:["vzhled","prepracovani"], major:true },
    { v:"1.130", build:"0130", date:"2026-02-26", desc:"Streak systém, tierové úrovně, achievementy.", tags:["novinka"], major:true },
    { v:"1.100", build:"0100", date:"2026-02-25", desc:"XP systém, statistiky, vizualizace pokroku.", tags:["novinka"], major:true },
    { v:"1.001", build:"0001", date:"2026-02-25", desc:"První verze — základní sledování návyků.", tags:["novinka"], major:true },
    { era:1, title:"Verze 1 — HTML", sub:"Standalone HTML aplikace · od 25. 2. 2026" },
  ];
  const filtered = clFilter.length > 0
    ? ALL.filter((item, i) => {
        if (item.era !== undefined) {
          // Banner je za záznamy své éry — hledáme zpátky
          let j = i - 1;
          while (j >= 0 && ALL[j].era === undefined) j--;
          return ALL.slice(j + 1, i).some(e => clFilter.every(f => (e.tags||[]).includes(f)));
        }
        return clFilter.every(f => (item.tags||[]).includes(f));
      })
    : ALL;
  const TAG_LIST = ['novinka','oprava','vzhled','chovani','prepracovani','výkon','ux'];
  const TAG_LABELS: Record<string,string> = { novinka:'novinka', oprava:'oprava', vzhled:'vzhled', chovani:'chování', prepracovani:'přepracování', 'výkon':'výkon', ux:'UX' };
  const tagCounts: Record<string,number> = {};
  TAG_LIST.forEach(t => { tagCounts[t] = ALL.filter(e => e.era===undefined && (e.tags||[]).includes(t)).length; });
  return (
    <div className="changelog-wrap">
      <>
        <div className="cl-tag-picker">
          {TAG_LIST.map(t => (
            <span key={t} className={`cl-tag cl-picker-tag ${t}${clFilter.includes(t)?" cl-filter-active":""}`} onClick={() => setClFilter(prev => prev.includes(t) ? prev.filter(f => f !== t) : [...prev, t])}>
              {TAG_LABELS[t]}<span className="cl-pick-count">{tagCounts[t]}</span>
            </span>
          ))}
          {clFilter.length > 0 && <span className="cl-tag cl-filter-clear-all" style={{cursor:"pointer"}} onClick={() => setClFilter([])}>vše ✕</span>}
        </div>
        <div className="changelog-list">
          {filtered.map((item, i, arr) => {
            if (item.era !== undefined) {
              return (
                <div key={`era${item.era}`} className={`cl-era-banner era-${item.era}`}>
                  <div className="cl-era-title">{item.title}</div>
                  <div className="cl-era-sub">{item.sub}</div>
                </div>
              );
            }
            const next = arr[i + 1];
            const hasLine = next !== undefined && next.era === undefined;
            return (
              <div key={item.v} className="changelog-entry">
                <div className="cl-left">
                  <div className={`cl-dot${item.major?" major":""}`} />
                  {hasLine && <div className="cl-line" />}
                </div>
                <div className="cl-right">
                  <div className="cl-version-row">
                    <span className="cl-version">v{item.v}</span>
                    <span className="cl-build">#{item.build}</span>
                    <span className="cl-date">{item.date}</span>
                    {item.current && <span className="cl-current-badge">● AKTUÁLNÍ</span>}
                  </div>
                  <div className="cl-desc">{item.desc}</div>
                  <div className="cl-tags">{(item.tags||[]).map(t => <span key={t} className={`cl-tag ${t}${clFilter.includes(t)?" cl-filter-active":""}`} style={{cursor:"pointer"}} onClick={() => setClFilter(prev => prev.includes(t) ? prev.filter(f => f !== t) : [...prev, t])}>{TAG_LABELS[t]||t}</span>)}</div>
                </div>
              </div>
            );
          })}
        </div>
      </>
    </div>
  );
}
