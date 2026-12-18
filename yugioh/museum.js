"use strict";
const Museum = (() => {
  const exhibitions = [
    {id:"dragons",group:"Bestiario",name:"Atlante dei draghi",description:"Un confronto tra i draghi delle diverse generazioni, dalla tradizione fantastica alle forme meccaniche e cosmiche.",match:c=>c.kind==="monster"&&c.race==="Drago"},
    {id:"machines",group:"Bestiario",name:"Macchine e automi",description:"Corpi artificiali, tecnologia e mostri meccanici: una raccolta per tipo di carta.",match:c=>c.kind==="monster"&&c.race==="Macchina"},
    {id:"spirits",group:"Bestiario",name:"Spiriti e presenze",description:"Creature Spirit: un percorso dedicato a questo particolare tipo di mostro.",match:c=>c.category?.includes("spirit")},
    {id:"dinosaurs",group:"Bestiario",name:"Il mondo preistorico",description:"Dinosauri attraverso le generazioni del gioco.",match:c=>c.kind==="monster"&&c.race==="Dinosauro"},
    {id:"rituals",group:"Meccaniche",name:"Rituali",description:"Mostri Rituale e le carte Magia Rituale: due facce di una stessa meccanica.",match:c=>c.category?.includes("ritual")||(c.kind==="spell"&&c.race==="Rituale")},
    {id:"fusion",group:"Meccaniche",name:"Forme e metamorfosi",description:"Le carte Mostro Fusione, ordinate per prima pubblicazione TCG documentata.",match:c=>c.category?.includes("fusion")},
    {id:"toons",group:"Universi",name:"L'estetica Toon",description:"Una selezione basata sul tipo Toon e sul relativo archetipo.",match:c=>c.category?.includes("toon")||/toon/i.test(c.archetype||"")},
    {id:"worldlegacy",group:"Universi",name:"World Legacy",description:"Punto di partenza per esplorare i gruppi associati a questo universo narrativo; non è una cronologia canonica.",match:archetypes(["World Legacy","World Chalice","Mekk-Knight","Knightmare","Crusadia","Orcust","Guardragon"]),editorial:true},
    {id:"albaz",group:"Universi",name:"Albaz e Branded",description:"Percorso esplorativo tra famiglie associate ad Albaz; la selezione non implica che ogni carta partecipi alla stessa vicenda.",match:archetypes(["Branded","Despia","Dogmatika","Tri-Brigade","Springans","Swordsoul","Icejade","Bystial"]),editorial:true},
    {id:"gagagigo",group:"Universi",name:"Gagagigo",description:"Indice delle carte che richiamano Gagagigo nel nome inglese o italiano. Le relazioni narrative richiedono una verifica editoriale.",match:c=>/gagagigo|giga gigo|gogiga/i.test([c.name,c.englishName].join(" ")),editorial:true},
    {id:"keys",group:"Motivi",name:"Chiavi e custodi",description:"Ricerca esplorativa per parole nel titolo delle carte; non indica necessariamente la presenza di una chiave nell'illustrazione.",match:c=>/\b(chiav[ei]|keys?|keykeeper)\b/i.test([c.name,c.englishName].join(" ")),editorial:true},
    {id:"books",group:"Motivi",name:"Libri e conoscenza",description:"Carte con riferimenti nominali a libri, tomi e grimori. Un punto di partenza per una futura mostra iconografica.",match:c=>/\b(libr[oi]|books?|tomes?|grimoires?|grimor[io])\b/i.test([c.name,c.englishName].join(" ")),editorial:true},
    {id:"swords",group:"Motivi",name:"Spade e lame",description:"Oggetti e figure individuati tramite riferimenti a spade e lame nel nome.",match:c=>/\b(spad[ae]|lam[ae]|swords?|blades?)\b/i.test([c.name,c.englishName].join(" ")),editorial:true}
  ];
  function archetypes(names) { const set=new Set(names.map(s=>s.toLowerCase()));return c=>set.has((c.archetype||"").toLowerCase()); }
  const named=pattern=>c=>pattern.test([c.name,c.englishName].join(" "));
  const exactNames=names=>{const keys=new Set(names.map(s=>s.toLowerCase()));return c=>[c.name,c.englishName].some(n=>keys.has(String(n||"").toLowerCase()))};
  const trivia=name=>"https://yugipedia.com/wiki/Card_Trivia%3A"+encodeURIComponent(name.replace(/ /g,"_"));
  const journeys=[
    {id:"albaz",name:"Albaz e il mondo Branded",description:"Un itinerario tra le famiglie del catalogo, dal nucleo Albaz alle altre fazioni. I capitoli sono tematici, non una sequenza canonica di eventi.",source:"https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=1&pid=2000001544000&rp=99999",chapters:[
      ["Albaz e le Fusioni","Carte nominate Albaz e mostri Fusione con riferimenti ad Albaz nel testo.",c=>named(/albaz/i)(c)||(c.category?.includes("fusion")&&/albaz/i.test([c.effectText,c.description].join(" ")))],
      ["Dogmatika e Despia","Due famiglie da confrontare attraverso nomi, date e riferimenti testuali.",archetypes(["Dogmatika","Despia"])],
      ["Le altre fazioni","Tri-Brigade, Springans, Swordsoul e Icejade, raccolte come nuclei distinti.",archetypes(["Tri-Brigade","Springans","Swordsoul","Icejade"])],
      ["Branded e Bystial","Altre carte della famiglia Branded e i Bystial.",archetypes(["Branded","Bystial"])]
    ]},
    {id:"worldlegacy",name:"World Legacy: il mondo e le sue fazioni",description:"Una mappa per famiglie, da leggere insieme alle schede e ai riferimenti interni delle singole carte.",source:"https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=13062&ope=2&request_locale=en",chapters:[
      ["World Chalice","Il nucleo World Chalice.",archetypes(["World Chalice"])],
      ["Le reliquie","Le carte classificate World Legacy.",archetypes(["World Legacy"])],
      ["Mekk-Knight e Knightmare","Due famiglie di mostri in confronto.",archetypes(["Mekk-Knight","Knightmare"])],
      ["Crusadia, Orcust e Guardragon","Altri gruppi inclusi nel percorso esplorativo.",archetypes(["Crusadia","Orcust","Guardragon"])]
    ]},
    {id:"skystriker",name:"Sky Striker: figure, armature e supporto",description:"Distingui i personaggi nominati, le forme Link e il resto della famiglia, senza presumere una cronologia narrativa.",source:"https://img.yugioh-card.com/en/downloads/product_guides/L26D/en/Sky_Striker_guide.pdf",chapters:[
      ["Raye e Roze","Carte il cui nome richiama direttamente Raye o Roze.",c=>archetypes(["Sky Striker"])(c)&&named(/\b(raye|roze)\b/i)(c)],
      ["Le forme Link","I mostri Link dell'archetipo.",c=>archetypes(["Sky Striker"])(c)&&c.category?.includes("link")],
      ["Tecnologie e supporti","Le Magie e Trappole dell'archetipo.",c=>archetypes(["Sky Striker"])(c)&&["spell","trap"].includes(c.kind)]
    ]},
    {id:"gagagigo",name:"Gagagigo: forme e apparizioni",description:"Confronta le forme nominate e alcune apparizioni del personaggio nelle illustrazioni, documentate da una fonte comunitaria. L'ordine è tematico.",source:"https://yugipedia.com/wiki/Card_Trivia%3AOath_of_Companionship",sourceLabel:"Riferimento comunitario",chapters:[
      ["Gagagigo","La forma con il nome semplice.",c=>[c.name,c.englishName].some(n=>/^gagagigo$/i.test(n||""))],
      ["Forme Giga e Gogiga","Carte con nomi che richiamano Giga o Gogiga insieme a Gagagigo.",named(/(?:giga|gogiga)\s+gagagigo/i)],
      ["Altre forme","Altri nomi che contengono Gagagigo.",c=>named(/gagagigo/i)(c)&&![c.name,c.englishName].some(n=>/^gagagigo$/i.test(n||""))&&!named(/(?:giga|gogiga)\s+gagagigo/i)(c)],
      ["Incontri e apparizioni","Carte disponibili nel catalogo le cui illustrazioni sono associate a Gagagigo dalle fonti comunitarie.",named(/familiar-possessed\s*-\s*eria|subspace battle|oath of companionship/i)]
    ]},
    {id:"visas",name:"Visas Starfrost e i mondi spezzati",description:"Un itinerario tra le famiglie collegate al viaggio di Visas, basato sulla sintesi del Valuable Book EX 3. I capitoli organizzano le carte per ambiente, non per data degli eventi.",source:"https://yugipedia.com/wiki/The_Valuable_Book_EX_3_card_storylines",sourceLabel:"Traduzione comunitaria del lore",chapters:[
      ["Il viaggiatore","Visas, Veda e le carte che nominano Visas.",c=>archetypes(["Visas","Veda"])(c)||named(/\bvisas\b/i)(c)],
      ["Scareclaw","Le creature del primo mondo del percorso.",archetypes(["Scareclaw"])],
      ["Tearlaments","La famiglia associata al mondo acquatico.",archetypes(["Tearlaments"])],
      ["Kashtira","Una fazione distinta legata al viaggio.",archetypes(["Kashtira"])],
      ["Mannadium","Il nucleo Mannadium e le sue carte.",archetypes(["Mannadium"])]
    ]},
    {id:"duelterminal",name:"Duel Terminal: tribù e draghi",description:"Una selezione introduttiva delle famiglie del mondo Duel Terminal. Le carte dell'Ice Barrier e dei Fabled sono un punto di accesso alla storia dei tre draghi.",source:"https://yugipedia.com/wiki/The_Valuable_Book_EX_card_storylines",sourceLabel:"Traduzione comunitaria del lore",chapters:[
      ["Ice Barrier","Il gruppo Ice Barrier e le forme dei suoi draghi.",archetypes(["Ice Barrier"])],
      ["Fabled","Le carte della famiglia Fabled, citata tra gli invasori.",archetypes(["Fabled"])],
      ["Tre draghi","Brionac, Gungnir e Trishula: le figure dell'Ice Barrier e i nomi che le richiamano.",named(/\b(brionac|gungnir|trishula)\b/i)],
      ["Il sigillo","Carte che richiamano i draghi e il loro sigillo, con riferimento alla vicenda illustrata.",exactNames(["Void Trap Hole","Prior of the Ice Barrier","Magic Triangle of the Ice Barrier","Freezing Chains of the Ice Barrier"])]
    ]},
    {id:"charmers",name:"Charmers: le figure e i loro familiari",description:"Confronta le figure elementali con i piccoli mostri che le accompagnano nelle illustrazioni e con le rispettive forme successive.",source:trivia("Eria the Water Charmer"),sourceLabel:"Fonte comunitaria di partenza",chapters:[
      ["Acqua: Eria e Gigobyte","La figura dell'acqua, il suo familiare e le forme correlate.",named(/\b(eria|gigobyte|jigabyte|gagigobyte|gagagigo)\b/i)],
      ["Vento: Wynn e Petit Dragon","Wynn, il piccolo drago e i suoi richiami.",c=>named(/\b(wynn|petit dragon|ranryu|rasenryu)\b/i)(c)],
      ["Terra: Aussa","Aussa e il familiare Archfiend Marmot of Nefariousness.",named(/\b(aussa|archfiend marmot of nefariousness|nefarious archfiend|nefariouser archfiend)\b/i)],
      ["Fuoco: Hiita","Hiita, Fox Fire e Inari Fire.",named(/\b(hiita|fox fire|inari fire)\b/i)],
      ["Altri elementi e arti","Dharc, Lyna e carte della famiglia Charmer o Familiar-Possessed.",c=>named(/\b(dharc|lyna)\b/i)(c)||archetypes(["Charmer","Familiar-Possessed"])(c)]
    ]},
    {id:"sangan",name:"Sangan: un viaggio sfortunato",description:"Una breve storia raccontata attraverso scene sparse fra varie Magie e Trappole, secondo la ricostruzione comunitaria che rimanda al Master Guide 4.",source:trivia("Sangan"),sourceLabel:"Fonte comunitaria",chapters:[
      ["Il protagonista","La carta Sangan, punto di partenza del percorso.",exactNames(["Sangan"])],
      ["Un viaggio in autobus","Le due carte del bus in cui la fonte riconosce il personaggio.",exactNames(["Tour Bus From the Underworld","Tour Bus To Forbidden Realms"])],
      ["Un passaggio condiviso","La scena del viaggio in auto.",exactNames(["Shared Ride"])],
      ["Il malinteso","Tre carte legate alle disavventure successive, da confrontare come scene illustrate.",exactNames(["Mistake","Mistaken Accusation","Mistaken Arrest"])]
    ]},
    {id:"goblin",name:"Goblin of Greed: il furto e il controllo",description:"Un piccolo racconto iconografico: gli oggetti e i personaggi sono riconosciuti in una scena di furto e in quella collegata del controllo al castello.",source:trivia("Goblin Thief"),sourceLabel:"Fonte comunitaria",chapters:[
      ["Il ladro e gli oggetti","I riferimenti visivi individuati dalla fonte: il goblin, Supply e Jar of Greed.",exactNames(["Goblin of Greed","Supply","Jar of Greed"])],
      ["Il furto","La carta che riunisce i motivi della scena.",exactNames(["Goblin Thief"])],
      ["Il posto di controllo","Una scena successiva secondo la fonte comunitaria.",exactNames(["The Forceful Checkpoint"])]
    ]},
    {id:"magicians",name:"Dark Magician: maestro e allieva",description:"Una raccolta per confrontare le figure dei due maghi, le loro trasformazioni e le carte che ne riprendono l'immagine.",source:trivia("Dark Magician Girl"),sourceLabel:"Fonte comunitaria di partenza",chapters:[
      ["Le due figure","Dark Magician e Dark Magician Girl.",exactNames(["Dark Magician","Dark Magician Girl"])],
      ["Forme e reinterpretazioni","Varianti che riprendono i nomi dei due maghi.",c=>named(/\bdark magician\b/i)(c)&&!exactNames(["Dark Magician","Dark Magician Girl"])(c)],
      ["Scene condivise","Una scelta di carte che raffigurano i due maghi secondo le fonti iconografiche.",exactNames(["Magician Navigation","Dark Magic Inheritance","Magician's Salvation","The Dark Magicians"])],
      ["L'allieva nelle illustrazioni","Altre scene con Dark Magician Girl identificate dalla fonte.",exactNames(["Dark Burning Attack","Dark Burning Magic","Dark Magical Curtain","Magicians' Combination","Magicians' Defense","Bond Between Teacher and Student"])]
    ]}
  ];
  const visualLinks=[
    ["Gagagigo","Familiar-Possessed - Eria","L'apparizione è segnalata nella prima illustrazione della carta.","https://yugipedia.com/wiki/Card_Trivia%3AFamiliar-Possessed_-_Eria"],
    ["Gagagigo","Subspace Battle","La fonte individua Gagagigo tra le figure della scena.","https://yugipedia.com/wiki/Card_Artworks%3ASubspace_Battle"],
    ["Gogiga Gagagigo","Oath of Companionship","La fonte riconosce questa forma nell'illustrazione.","https://yugipedia.com/wiki/Card_Trivia%3AOath_of_Companionship"],
    ["Marauding Captain","Oath of Companionship","La fonte riconosce il capitano nella stessa scena.","https://yugipedia.com/wiki/Card_Trivia%3AOath_of_Companionship"],
    ...["Mistake","Mistaken Accusation","Mistaken Arrest","Shared Ride","Tour Bus From the Underworld","Tour Bus To Forbidden Realms"].map(name=>["Sangan",name,"Il personaggio è identificato nell'immagine dalla fonte.",trivia("Sangan")]),
    ...["Goblin of Greed","Supply","Jar of Greed"].map(name=>[name,"Goblin Thief","La figura o un suo oggetto caratteristico è riconosciuto nella scena.",trivia("Goblin Thief")]),
    ["Goblin of Greed","The Forceful Checkpoint","Il goblin compare nella scena del controllo.",trivia("Goblin Thief")],
    ["Eria the Water Charmer","Gigobyte","La creatura accompagna Eria nell'illustrazione.",trivia("Eria the Water Charmer")],
    ["Eria the Water Charmer","Spiritual Water Art - Aoi","Eria è riconosciuta nella scena.",trivia("Eria the Water Charmer")],
    ["Wynn the Wind Charmer","Petit Dragon","Il piccolo drago è il familiare raffigurato con Wynn.",trivia("Wynn the Wind Charmer")],
    ["Wynn the Wind Charmer","Spiritual Wind Art - Miyabi","La fonte riconosce Wynn nell'immagine.",trivia("Wynn the Wind Charmer")],
    ["Aussa the Earth Charmer","Archfiend Marmot of Nefariousness","Il familiare compare accanto ad Aussa.",trivia("Aussa the Earth Charmer")],
    ["Aussa the Earth Charmer","Spiritual Earth Art - Kurogane","L'immagine è associata ad Aussa.",trivia("Aussa the Earth Charmer")],
    ["Hiita the Fire Charmer","Fox Fire","Il familiare raffigurato accanto a Hiita.",trivia("Hiita the Fire Charmer")],
    ["Hiita the Fire Charmer","Spiritual Fire Art - Kurenai","La fonte riconosce Hiita nell'illustrazione.",trivia("Hiita the Fire Charmer")],
    ...["Magician Navigation","Dark Magic Inheritance","Magician's Salvation","The Dark Magicians"].flatMap(name=>["Dark Magician","Dark Magician Girl"].map(figure=>[figure,name,"La fonte identifica entrambi i maghi nella scena.",trivia(name)])),
    ...["Dark Burning Attack","Dark Burning Magic","Dark Magical Curtain","Magicians' Combination","Magicians' Defense","Bond Between Teacher and Student"].map(name=>["Dark Magician Girl",name,"La fonte identifica l'allieva nell'immagine.",trivia("Dark Magician Girl")])
  ];
  const narrativeLinks=[
    ["Goblin Thief","The Forceful Checkpoint","La fonte ricostruisce le due scene come episodi collegati.",trivia("Goblin Thief")],
    ["Tour Bus From the Underworld","Tour Bus To Forbidden Realms","Entrambe appartengono al racconto del viaggio di Sangan secondo la fonte.",trivia("Sangan")],
    ["Shared Ride","Mistaken Arrest","Due scene associate alle disavventure di Sangan.",trivia("Sangan")],
    ["Mistake","Mistaken Accusation","Scene incluse nella stessa ricostruzione narrativa comunitaria.",trivia("Sangan")],
    ["Mistaken Accusation","Mistaken Arrest","Scene collegate alla vicenda di Sangan.",trivia("Sangan")]
  ];
  // Exact, unambiguous title matches only. Quoted labels can still be ambiguous
  // between a card and an archetype; those matches are not asserted as references.
  const titleKey=s=>String(s||"").normalize("NFKC").replace(/[‘’]/g,"'").replace(/[‐‑–—]/g,"-").replace(/\s+/g," ").trim().toLowerCase();
  function relationIndex(cards){
    const titles=new Map(),byId=new Map(),archetypesByName=new Map(),out=new Map(),incoming=new Map(),firstSets=new Map();
    const add=(map,key,value)=>{if(!map.has(key))map.set(key,new Set());map.get(key).add(value)};
    for(const c of cards){
      const id=String(c.id);byId.set(id,c);
      for(const name of [c.name,c.englishName])if(name)add(titles,titleKey(name),id);
      if(c.archetype)add(archetypesByName,titleKey(c.archetype),id);
      if(c.firstSet&&c.releaseDate)add(firstSets,c.firstSet,id);
    }
    for(const c of cards){
      const id=String(c.id),text=[c.effectText,c.pendulumText,c.description].filter(Boolean).join("\n");
      for(const m of text.matchAll(/"([^"\r\n]{2,130})"|“([^”\r\n]{2,130})”|«([^»\r\n]{2,130})»/g)){
        const key=titleKey(m[1]||m[2]||m[3]),ids=titles.get(key);
        if(!ids||ids.size!==1||archetypesByName.has(key))continue;
        const target=ids.values().next().value;if(target===id)continue;
        add(out,id,target);add(incoming,target,id);
      }
    }
    function editorialIndex(links){
    const visual=new Map();
    for(const [a,b,note,url] of links){
      const aa=titles.get(titleKey(a)),bb=titles.get(titleKey(b));
      if(aa?.size!==1||bb?.size!==1)continue;
      const x=aa.values().next().value,y=bb.values().next().value;
      if(x===y)continue;
      for(const [from,to] of [[x,y],[y,x]]){if(!visual.has(from))visual.set(from,[]);visual.get(from).push({card:byId.get(to),note,url})}
    }return visual;}
    const visual=editorialIndex(visualLinks),narrative=editorialIndex(narrativeLinks);
    const resolve=ids=>[...(ids||[])].map(id=>byId.get(id)).filter(Boolean);
    const sorted=xs=>xs.sort(dateSort);
    function groups(card){
      const id=String(card.id);
      return [
        ...(narrative.has(id)?[{id:"narrative",name:"Scene narrative collegate",note:"Episodi della medesima vicenda secondo fonti secondarie. Non sono necessariamente consecutivi.",cards:narrative.get(id).map(v=>v.card),evidence:narrative.get(id)}]:[]),
        ...(visual.has(id)?[{id:"visual",name:"Presenze nelle illustrazioni",note:"Connessioni editoriali segnalate nelle fonti comunitarie, distinte dai riferimenti testuali.",cards:visual.get(id).map(v=>v.card),evidence:visual.get(id)}]:[]),
        {id:"out",name:"Titoli citati",note:"Nomi completi tra virgolette nel testo disponibile, corrispondenti a una sola carta del catalogo.",cards:sorted(resolve(out.get(id)))},
        {id:"in",name:"Carte che citano questa carta",note:"Corrispondenze nominali inverse individuate nel testo delle altre carte.",cards:sorted(resolve(incoming.get(id)))},
        {id:"family",name:"Stesso archetipo",note:"Appartenenza ricavata dal campo archetipo; non è una prova di relazione narrativa.",cards:sorted(resolve(archetypesByName.get(titleKey(card.archetype))).filter(c=>String(c.id)!==id))},
        {id:"set",name:"Stessa prima espansione",note:"Prima pubblicazione documentata nello stesso prodotto TCG; relazione storica, non narrativa.",cards:sorted(resolve(firstSets.get(card.releaseDate?card.firstSet:"")).filter(c=>String(c.id)!==id))}
      ];
    }
    return {byId,groups,edges:[...out.values()].reduce((n,s)=>n+s.size,0),visualEdges:[...visual.values()].reduce((n,s)=>n+s.length,0)/2,narrativeEdges:[...narrative.values()].reduce((n,s)=>n+s.length,0)/2};
  }
  const dateSort=(a,b)=>(a.releaseDate||"9999").localeCompare(b.releaseDate||"9999")||a.name.localeCompare(b.name,"it");
  const year=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||"")?d.slice(0,4):"";
  const promo=e=>/promo|participation|sneak peek|tournament|championship|prize|giveaway/i.test(e.set||"");
  function groupBy(items,key) { const map=new Map();for(const x of items){const k=key(x);if(!map.has(k))map.set(k,[]);map.get(k).push(x)}return map; }
  function index(catalog) {
    const cards=catalog.cards.slice().sort(dateSort), sets=new Map();
    for (const c of cards) for(const name of new Set((c.editions||[]).map(e=>e.set))) {
      if(!sets.has(name))sets.set(name,[]);sets.get(name).push(c);
    }
    return {cards,sets,years:groupBy(catalog.expansions,e=>year(e.date)),shows:exhibitions.map(e=>({...e,cards:cards.filter(e.match)})),
      variants:cards.filter(c=>new Set(c.printIds||[]).size>1),reprints:cards.filter(c=>new Set((c.editions||[]).map(e=>e.set)).size>1),promos:cards.filter(c=>(c.editions||[]).some(promo)),
      journeys:journeys.map(j=>({...j,chapters:j.chapters.map(([name,description,match])=>({name,description,cards:cards.filter(match)}))})),relations:relationIndex(cards)};
  }
  let cachedCatalog,cached,mode="shows",chosen="",filter="",limit=60;
  const num=n=>n.toLocaleString("it-IT");
  const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
  function button(txt,fn,cls="secondary"){const b=el("button",cls,txt);b.type="button";b.onclick=fn;return b}
  function link(label,url){const a=el("a","museum-source",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a}
  function render(root,catalog,actions){
    root.replaceChildren();
    const hero=el("header","museum-hero"),heading=el("div");
    heading.append(el("h1","","Museo storico"),el("p","","Esplora la storia del catalogo, i suoi universi e le tracce delle diverse epoche."));
    hero.append(heading);root.append(hero);
    if(!catalog){root.append(el("p","museum-empty",actions.state==="error"?"Catalogo non disponibile. Ricarica la pagina per riprovare.":"Caricamento del catalogo…"));return;}
    if(cachedCatalog!==catalog){cachedCatalog=catalog;cached=index(catalog)}
    const d=cached,nav=el("nav","museum-tabs");
    const reset=(next,id="")=>{mode=next;chosen=id;filter="";limit=60;render(root,catalog,actions)};
    for(const [id,title] of [["shows","Mostre"],["journeys","Percorsi"],["atlas","Atlante relazioni"],["timeline","Cronologia TCG"],["prints","Stampe e ristampe"],["families","Archetipi"]]){
      const b=button(title,()=>reset(id));b.setAttribute("aria-pressed",String(mode===id));nav.append(b);
    }
    root.append(nav);
    const content=el("div","museum-content");root.append(content);
    const toolbar=el("div","museum-toolbar");content.append(toolbar);
    const input=el("input");input.type="search";input.placeholder=mode==="timeline"&&!chosen?"Cerca un'espansione…":mode==="shows"&&!chosen?"Cerca una mostra…":mode==="families"&&!chosen?"Cerca un archetipo…":mode==="atlas"&&!chosen?"Cerca una carta per nome o ID…":mode==="journeys"&&!chosen?"Cerca un percorso…":"Cerca nei risultati…";input.value=filter;input.setAttribute("aria-label",input.placeholder);
    const body=el("div");content.append(body);
    toolbar.append(input);
    const sources=el("footer","museum-sources");sources.append(el("span","","Fonti: metadati del catalogo YGOPRODeck. Le mostre esplorative sono selezioni editoriali, non ricostruzioni ufficiali."),link("Database ufficiale TCG","https://www.db.yugioh-card.com/yugiohdb/?request_locale=it"));root.append(sources);
    function showCards(title,description,cards){
      body.append(el("h2","museum-title",title));if(description)body.append(el("p","museum-note",description));
      const matches=cards.filter(c=>norm([c.name,c.englishName,c.archetype,c.id].join(" ")).includes(norm(filter)));
      const tools=el("div","museum-actions");tools.append(el("span","",num(matches.length)+" carte"));
      if(matches.length)tools.append(button("Sfoglia",()=>actions.open(matches,title,0)),button("Salva come collezione",()=>actions.save(matches,title),"primary"));
      body.append(tools);
      const list=el("div","museum-cardlist");
      for(const [i,c] of matches.slice(0,limit).entries()){
        const row=el("div","museum-cardrow"),main=button(c.name,()=>actions.open(matches,title,i),"museum-cardname");
        const info=el("span","museum-cardmeta",[c.releaseDate||"Data non disponibile",c.firstSet,c.archetype].filter(Boolean).join(" · "));
        const identity=el("div","museum-cardidentity");
        if(c.thumbnail){const image=el("img","museum-thumb");image.src=c.thumbnail;image.alt="";image.loading="lazy";identity.append(image)}
        identity.append(main);const rowActions=el("div","museum-row-actions");rowActions.append(button("Relazioni",()=>reset("atlas",String(c.id)),"secondary"));if(c.source)rowActions.append(link("Scheda ufficiale",c.source));row.append(identity,info,rowActions);list.append(row);
      }
      if(!matches.length)list.append(el("p","museum-empty","Nessuna carta corrispondente."));
      body.append(list);
      if(matches.length>limit)body.append(button("Mostra altre carte",()=>{limit+=60;paint()}));
    }
    function tile(title,subtitle,count,click,kind,cards=[]){
      const b=button("",click,"museum-tile");if(kind)b.append(el("span","museum-category",kind));
      const previews=el("div","museum-preview");for(const c of cards.filter(c=>c.thumbnail).slice(0,3)){const image=el("img");image.src=c.thumbnail;image.alt="";image.loading="lazy";previews.append(image)}if(previews.children.length)b.append(previews);
      b.append(el("h3","",title),el("p","",subtitle),el("span","museum-count",count));return b;
    }
    const unique=cards=>[...new Map(cards.map(c=>[c.id,c])).values()];
    function relationTile(c){
      const b=button("",()=>reset("atlas",String(c.id)),"atlas-card");
      if(c.thumbnail){const img=el("img");img.src=c.thumbnail;img.alt="";img.loading="lazy";b.append(img)}
      const text=el("span","atlas-cardtext");text.append(el("strong","",c.name),el("small","",[c.archetype,c.releaseDate].filter(Boolean).join(" · ")));b.append(text);return b;
    }
    function showAtlas(){
      const card=d.relations.byId.get(chosen);
      if(!card){
        body.append(el("p","museum-note",[num(d.relations.edges)+" riferimenti nominali",num(d.relations.visualEdges)+" legami iconografici",num(d.relations.narrativeEdges)+" legami narrativi"].join(" · ")+". Seleziona una carta per esplorare i collegamenti."));
        const q=norm(filter),matches=d.cards.filter(c=>!q||norm([c.name,c.englishName,c.id,c.archetype].join(" ")).includes(q));
        const grid=el("div","atlas-grid");for(const c of matches.slice(0,limit))grid.append(relationTile(c));body.append(grid);
        if(!matches.length)body.append(el("p","museum-empty","Nessuna carta trovata."));
        if(matches.length>limit)body.append(button("Mostra altre carte",()=>{limit+=60;paint()}));
        return;
      }
      const head=el("header","atlas-focus");
      if(card.thumbnail){const image=el("img");image.src=card.thumbnail;image.alt="";head.append(image)}
      const info=el("div");info.append(el("h2","museum-title",card.name),el("p","museum-note",[card.releaseDate||"Data non documentata",card.archetype,card.firstSet].filter(Boolean).join(" · ")));
      const actionsEl=el("div","museum-actions");actionsEl.append(button("Apri carta",()=>actions.open([card],card.name,0)));if(card.source)actionsEl.append(link("Fonte ufficiale",card.source));info.append(actionsEl);head.append(info);body.append(head);
      for(const group of d.relations.groups(card)){
        const matches=group.cards.filter(c=>norm([c.name,c.englishName,c.id,c.archetype].join(" ")).includes(norm(filter)));
        const section=el("section","atlas-group"),heading=el("h3","",group.name);heading.append(el("span","",num(matches.length)));section.append(heading,el("p","museum-note",group.note));
        const grid=el("div","atlas-grid");for(const c of matches.slice(0,limit))grid.append(relationTile(c));section.append(grid);
        if(group.evidence){const evidence=el("div","atlas-evidence");for(const e of group.evidence.filter(e=>matches.includes(e.card))){const row=el("p","museum-note");row.append(el("strong","",e.card.name+" · "),el("span","",e.note+" "),link("Fonte comunitaria",e.url));evidence.append(row)}section.append(evidence)}
        if(!matches.length)section.append(el("p","museum-note","Nessun collegamento trovato."));
        if(matches.length) {const buttons=el("div","museum-actions");buttons.append(button("Sfoglia",()=>actions.open(matches,group.name+" · "+card.name,0)),button("Salva raccolta",()=>actions.save(matches,group.name+" · "+card.name)));if(matches.length>limit)buttons.append(button("Mostra altre",()=>{limit+=60;paint()}));section.append(buttons)}
        body.append(section);
      }
      const paths=d.journeys.filter(j=>j.chapters.some(ch=>ch.cards.some(c=>c.id===card.id)));
      if(paths.length){const section=el("section","atlas-group");section.append(el("h3","","Percorsi editoriali"));for(const path of paths)section.append(button(path.name,()=>reset("journeys",path.id)));body.append(section)}
    }
    function showJourneys(){
      const [pathId,chNo]=chosen.split("/"),path=d.journeys.find(j=>j.id===pathId);
      if(!path){
        const grid=el("div","museum-grid");for(const p of d.journeys.filter(p=>norm([p.name,p.description,...p.chapters.flatMap(ch=>[ch.name,ch.description,...ch.cards.map(c=>c.name+" "+(c.englishName||""))])].join(" ")).includes(norm(filter)))){const cards=unique(p.chapters.flatMap(ch=>ch.cards));grid.append(tile(p.name,p.description,p.chapters.length+" capitoli · "+num(cards.length)+" carte",()=>reset("journeys",p.id),"Percorso tematico",cards))}if(!grid.children.length)grid.append(el("p","museum-empty","Nessun percorso trovato."));body.append(grid);return;
      }
      if(chNo!==undefined&&path.chapters[Number(chNo)]){const ch=path.chapters[Number(chNo)],nav=el("div","museum-actions");nav.append(button("← "+path.name,()=>reset("journeys",path.id)));if(Number(chNo)>0)nav.append(button("Capitolo precedente",()=>reset("journeys",path.id+"/"+(Number(chNo)-1))));if(Number(chNo)<path.chapters.length-1)nav.append(button("Capitolo successivo",()=>reset("journeys",path.id+"/"+(Number(chNo)+1))));if(path.source)nav.append(link(path.sourceLabel||"Riferimento ufficiale",path.source));body.append(nav);if(!ch.cards.length){body.append(el("h2","museum-title",ch.name),el("p","museum-note",ch.description),el("p","museum-empty","Le carte di questo capitolo non sono presenti nel catalogo disponibile. Consulta la fonte del percorso per approfondire."));return}showCards(ch.name,ch.description,ch.cards);return}
      const cards=unique(path.chapters.flatMap(ch=>ch.cards));
      body.append(el("h2","museum-title",path.name),el("p","museum-note",path.description));
      const tools=el("div","museum-actions");tools.append(el("span","",num(cards.length)+" carte distinte"));if(cards.length)tools.append(button("Salva tutto il percorso",()=>actions.save(cards,path.name),"primary"));if(path.source)tools.append(link(path.sourceLabel||"Riferimento ufficiale",path.source));body.append(tools);
      const list=el("div","journey-list");for(const [i,ch] of path.chapters.entries()){if(!norm([ch.name,ch.description,...ch.cards.map(c=>c.name+" "+(c.englishName||""))].join(" ")).includes(norm(filter)))continue;const section=el("section","journey-step"),marker=el("span","journey-marker",String(i+1));section.append(marker,tile(ch.name,ch.description,ch.cards.length?num(ch.cards.length)+" carte":"Non presente nel catalogo",()=>reset("journeys",path.id+"/"+i),"Capitolo",ch.cards));list.append(section)}if(!list.children.length)list.append(el("p","museum-empty","Nessun capitolo corrispondente."));body.append(list);
    }
    function paint(){
      body.replaceChildren();let q=norm(filter);
      if(mode==="shows"){
        const show=d.shows.find(s=>s.id===chosen);
        if(show){showCards(show.name,show.description,show.cards);return}
        const grid=el("div","museum-grid");
        for(const s of d.shows.filter(s=>norm(s.name+" "+s.group+" "+s.description).includes(q)))grid.append(tile(s.name,s.description,num(s.cards.length)+" carte",()=>reset("shows",s.id),s.group+(s.editorial?" · Esplorativa":""),s.cards));
        if(!grid.children.length)grid.append(el("p","museum-empty","Nessuna mostra trovata."));body.append(grid);
      }else if(mode==="atlas"){showAtlas();
      }else if(mode==="journeys"){showJourneys();
      }else if(mode==="timeline"){
        const set=catalog.expansions.find(e=>e.name===chosen);
        if(set){showCards(set.name,set.date?"Data TCG: "+set.date:"Data non documentata",(d.sets.get(set.name)||[]));return}
        const years=[...d.years.keys()].sort((a,b)=>(b||"0000").localeCompare(a||"0000"));
        let visible=0;
        for(const y of years){const sets=d.years.get(y).filter(e=>norm(e.name+" "+e.code+" "+e.date).includes(q)).sort((a,b)=>(a.date||"").localeCompare(b.date||"")||a.name.localeCompare(b.name));if(!sets.length)continue;
          visible+=sets.length;const section=el("section","museum-year"),title=el("h2","",y||"Data non disponibile");title.append(el("span","",num(sets.length)+" prodotti"));section.append(title);
          const list=el("div","museum-setlist");for(const e of sets){const b=button("",()=>reset("timeline",e.name),"museum-set");b.append(el("span","",e.name),el("small","",[e.date,e.code,num(d.sets.get(e.name)?.length||0)+" carte"].filter(Boolean).join(" · ")));list.append(b)}section.append(list);body.append(section);
        }if(!visible)body.append(el("p","museum-empty","Nessuna espansione trovata."));
      }else if(mode==="prints"){
        const groups=[["variants","Illustrazioni e varianti","Carte con più identificativi immagine nel catalogo; non tutte le varianti sono opere alternative.",d.variants],["reprints","Ristampe","Carte presenti in almeno due prodotti distinti.",d.reprints],["promos","Carte promozionali","Selezione indicativa ricavata dai nomi dei prodotti; non costituisce un elenco ufficiale completo.",d.promos]];
        const group=groups.find(g=>g[0]===chosen);if(group){showCards(group[1],group[2],group[3]);return}
        const grid=el("div","museum-grid");for(const [id,name,desc,cards] of groups.filter(g=>norm(g[1]+" "+g[2]).includes(q)))grid.append(tile(name,desc,num(cards.length)+" carte",()=>reset("prints",id),"",cards));body.append(grid);
      }else{
        const groups=groupBy(d.cards.filter(c=>c.archetype),c=>c.archetype);
        if(groups.has(chosen)){showCards(chosen,"Appartenenza secondo il campo archetipo del catalogo.",groups.get(chosen));return}
        const matches=[...groups].filter(([name])=>norm(name).includes(q)).sort((a,b)=>a[0].localeCompare(b[0],"it"));
        const grid=el("div","museum-familylist");for(const [name,cards] of matches.slice(0,limit))grid.append(button(name+" · "+num(cards.length),()=>reset("families",name),"museum-set"));body.append(grid);if(matches.length>limit)body.append(button("Mostra altri archetipi",()=>{limit+=60;paint()}));if(!matches.length)body.append(el("p","museum-empty","Nessun archetipo trovato."));
      }
    }
    if(chosen)toolbar.prepend(button("← Indietro",()=>reset(mode)));
    if(mode==="shows"&&!chosen)toolbar.append(el("span","museum-toolbar-note",num(d.shows.length)+" mostre"));
    if(mode==="journeys"&&!chosen)toolbar.append(el("span","museum-toolbar-note",num(d.journeys.length)+" percorsi · "+num(d.journeys.reduce((n,j)=>n+j.chapters.length,0))+" capitoli"));
    input.addEventListener("input",()=>{filter=input.value;limit=60;paint()});
    paint();
  }
  function selectCard(id){mode="atlas";chosen=String(id);filter="";limit=60;}
  return {render,index,relationIndex,selectCard};
})();
