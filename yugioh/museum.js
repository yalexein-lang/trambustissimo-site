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
      variants:cards.filter(c=>new Set(c.printIds||[]).size>1),reprints:cards.filter(c=>new Set((c.editions||[]).map(e=>e.set)).size>1),promos:cards.filter(c=>(c.editions||[]).some(promo))};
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
    for(const [id,title] of [["shows","Mostre"],["timeline","Cronologia TCG"],["prints","Stampe e ristampe"],["families","Archetipi"]]){
      const b=button(title,()=>reset(id));b.setAttribute("aria-pressed",String(mode===id));nav.append(b);
    }
    root.append(nav);
    const content=el("div","museum-content");root.append(content);
    const toolbar=el("div","museum-toolbar");content.append(toolbar);
    const input=el("input");input.type="search";input.placeholder=mode==="timeline"&&!chosen?"Cerca un'espansione…":mode==="shows"&&!chosen?"Cerca una mostra…":mode==="families"&&!chosen?"Cerca un archetipo…":"Cerca nei risultati…";input.value=filter;input.setAttribute("aria-label",input.placeholder);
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
        identity.append(main);row.append(identity,info);if(c.source)row.append(link("Scheda ufficiale",c.source));list.append(row);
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
    function paint(){
      body.replaceChildren();let q=norm(filter);
      if(mode==="shows"){
        const show=d.shows.find(s=>s.id===chosen);
        if(show){showCards(show.name,show.description,show.cards);return}
        const grid=el("div","museum-grid");
        for(const s of d.shows.filter(s=>norm(s.name+" "+s.group+" "+s.description).includes(q)))grid.append(tile(s.name,s.description,num(s.cards.length)+" carte",()=>reset("shows",s.id),s.group+(s.editorial?" · Esplorativa":""),s.cards));
        if(!grid.children.length)grid.append(el("p","museum-empty","Nessuna mostra trovata."));body.append(grid);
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
    input.addEventListener("input",()=>{filter=input.value;limit=60;paint()});
    paint();
  }
  return {render,index};
})();
