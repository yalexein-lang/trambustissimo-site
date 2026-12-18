"use strict";
const Formats=(()=>{
  // This is a deck audit only, not a simulator of card effects or historical rulings.
  const profiles={
    tcg:{name:"TCG Advanced · ottobre 2026",list:"tcg",date:"2026-10-19",mainMin:40,mainMax:60,extraMax:15,sideMax:15,extra:["fusion","synchro","xyz","link"],source:"https://www.yugioh-card.com/en/limited/list_2026-10-19/",dataset:"https://github.com/ProjectIgnis/LFLists/blob/master/0TCG.lflist.conf",note:"Banlist fotografata al 19 ottobre 2026. Non si aggiorna automaticamente; controlla la lista ufficiale prima di un torneo."},
    goat:{name:"Goat · agosto 2005",list:"goat",date:"2005-08-17",mainMin:40,mainMax:null,extraMax:null,sideMax:15,extra:["fusion"],source:"https://www.goatformat.com/cardpool.html",dataset:"https://github.com/ProjectIgnis/LFLists/blob/master/GOAT.lflist.conf",note:"April 2005 banlist e whitelist Goat della comunità. Main e Fusion Deck senza massimo moderno; Side storico da verificare se non vuoto o di 15 carte."},
    edison:{name:"Edison · aprile 2010",list:"edison",date:"2010-04-24",mainMin:40,mainMax:60,extraMax:15,sideMax:15,extra:["fusion","synchro"],source:"https://edisonformat.net/rules/banlist",dataset:"https://github.com/termitaklk/lflist/blob/main/2010.03%20Edison%28Pre%20Errata%29.lflist.conf",note:"March 2010 banlist e whitelist Edison della comunità, normalizzate per identificativo della carta. Non riproduce gli effetti pre-errata."},
    date:{name:"Data storica personalizzata",list:null,date:"2015-01-30",mainMin:40,mainMax:null,extraMax:null,sideMax:15,extra:null,source:"https://www.yugioh-card.com/eu/event/time-wizard/",note:"Controllo preliminare delle date di pubblicazione e copie. La banlist e le regole specifiche del periodo non sono applicate."}
  };
  const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||"")&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
  const numeric=id=>/^\d+$/.test(String(id))?String(Number(id)):String(id);
  const sectionNames={main:"Main",extra:"Extra / Fusion",side:"Side"};
  const dataMaps=new Map();
  function getLimits(profile){
    if(!profile.list)return null;if(dataMaps.has(profile.list))return dataMaps.get(profile.list);
    const raw=FormatData[profile.list],map=new Map();for(const [limit,ids] of raw.limits.entries())for(const id of ids)map.set(String(id),limit);
    const result={map,whitelist:raw.whitelist};dataMaps.set(profile.list,result);return result;
  }
  function audit(sections,lookup,key="tcg",cutoff=profiles.date.date){
    const profile=profiles[key]||profiles.tcg,list=getLimits(profile),errors=[],warnings=[],rows=new Map();
    const sizes={main:sections.main?.length||0,extra:sections.extra?.length||0,side:sections.side?.length||0},add=(severity,message,name="",section="")=>(severity==="error"?errors:warnings).push({name,section,message});
    if(sizes.main<profile.mainMin)add("error","Main con "+sizes.main+" carte: minimo "+profile.mainMin+".","Dimensione mazzo","Main");
    if(profile.mainMax!==null&&sizes.main>profile.mainMax)add("error","Main con "+sizes.main+" carte: massimo "+profile.mainMax+".","Dimensione mazzo","Main");
    if(profile.extraMax!==null&&sizes.extra>profile.extraMax)add("error","Extra con "+sizes.extra+" carte: massimo "+profile.extraMax+".","Dimensione mazzo","Extra");
    if(sizes.side>profile.sideMax)add("error","Side con "+sizes.side+" carte: massimo "+profile.sideMax+".","Dimensione mazzo","Side");
    if(key==="goat"&&sizes.side>0&&sizes.side<15)add("warning","Il Side storico può richiedere esattamente 15 carte; verifica il regolamento dell'evento.","Dimensione mazzo","Side");
    if(key==="date"){add("warning","Banlist specifica non inclusa: è un controllo cronologico, non una verifica di legalità.","Formato");if(!validDate(cutoff))add("warning","Data non valida: controllo cronologico sospeso.","Data");}
    for(const section of Object.keys(sectionNames))for(const raw of sections[section]||[]){
      const card=lookup(String(raw))||lookup(String(raw).padStart(8,"0")),id=numeric(card?.id??raw),name=card?.name||"ID "+raw;
      if(!rows.has(id))rows.set(id,{id,name,card,total:0,main:0,extra:0,side:0,notes:[]});const row=rows.get(id);row.total++;row[section]++;
    }
    const compareDate=key==="date"?cutoff:key==="tcg"?new Date().toISOString().slice(0,10):profile.date;
    for(const row of rows.values()){
      const {id,card,name,total}=row,limit=list?.map.get(id),inWhitelist=!!list?.whitelist&&limit!==undefined;
      function issue(severity,message,section=""){row.notes.push({severity,message,section});add(severity,message,name,section)}
      if(total>Math.min(3,limit??3))issue("error",limit===0?"Vietata: "+total+" copie presenti.":"Limite "+Math.min(3,limit??3)+" copie, trovate "+total+" (tutte le sezioni).");
      if(!card)issue("warning","Carta non risolta nel catalogo; verifica identificativo e ristampe.");
      if(list?.whitelist&&!inWhitelist){
        if(card&&validDate(card.releaseDate)&&card.releaseDate>profile.date)issue("error","Fuori dalla whitelist storica; prima data TCG registrata "+card.releaseDate+".");
        else issue("warning","Non presente nella whitelist normalizzata; verificare la disponibilità storica e gli eventuali alias.");
      }else if(!list?.whitelist){
        if(card&&validDate(card.releaseDate)&&validDate(compareDate)&&card.releaseDate>compareDate)issue("error","Prima pubblicazione TCG registrata successiva alla data: "+card.releaseDate+".");
        else if(card&&!validDate(card.releaseDate))issue("warning","Data TCG non documentata nel catalogo.");
      }
      if(card){
        const categories=new Set([card.frame,...(card.category||[])]),exType=["fusion","synchro","xyz","link"].find(t=>categories.has(t));
        if(card.kind==="skill"||categories.has("token")||card.frame==="token")issue("error","Tipo non utilizzabile come carta del mazzo.");
        if(row.main&&exType)issue("error","Tipo da Extra Deck presente nel Main.","Main");
        if(row.extra&&!exType)issue("error","Carta non classificata come mostro da Extra Deck.","Extra");
        if(exType&&profile.extra&&!profile.extra.includes(exType))issue("error","Tipo "+exType+" non disponibile in questo formato.");
      }
      row.limit=limit===undefined?(list?.whitelist?null:3):limit;
    }
    return {profile,errors,warnings,rows:[...rows.values()].sort((a,b)=>a.name.localeCompare(b.name,"it")),sizes,total:Object.values(sizes).reduce((a,b)=>a+b,0)};
  }
  let selected="tcg",customDate=profiles.date.date,showAll=false;
  function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
  function btn(txt,fn,cls="secondary"){const b=el("button",cls,txt);b.type="button";b.onclick=fn;return b}
  function link(label,url){const a=el("a","museum-source",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a}
  const fmt=d=>validDate(d)?d.split("-").reverse().join("/"):d;
  function render(root,catalog,group,sections){
    const panel=el("section","lab-panel format-panel"),bar=el("div","museum-toolbar"),select=el("select");select.setAttribute("aria-label","Formato di verifica");
    for(const [id,p] of Object.entries(profiles)){const o=el("option","",p.name);o.value=id;select.append(o)}select.value=selected;
    const date=el("input");date.type="date";date.value=customDate;date.setAttribute("aria-label","Data storica");date.hidden=selected!=="date";
    bar.append(select,date);panel.append(el("h2","","Verifica per formato"),bar);root.append(panel);
    const content=el("div","format-result");panel.append(content);
    select.onchange=()=>{selected=select.value;date.hidden=selected!=="date";paint()};date.onchange=()=>{customDate=date.value;paint()};
    function paint(){
      content.replaceChildren();const r=audit(sections,id=>catalog.byId.get(id),selected,customDate),p=r.profile;
      const intro=el("p","museum-note",p.note);content.append(intro);
      const source=el("div","museum-actions format-sources");source.append(link("Regole / banlist",p.source));if(p.dataset)source.append(link("Dati normalizzati",p.dataset));if(selected!=="date")source.append(el("span","","Riferimento: "+fmt(p.date)));content.append(source);
      const status=el("div","format-status");status.dataset.state=r.errors.length?"error":r.warnings.length?"warning":"ok";
      const headline=r.errors.length?"Incompatibilità individuate":r.warnings.length?"Controllo da completare":"Nessuna incompatibilità rilevata";
      status.append(el("strong","",headline),el("span","",r.errors.length+" problemi · "+r.warnings.length+" verifiche · "+r.total+" copie"));content.append(status);
      const metrics=el("div","lab-metrics");for(const [k,v] of Object.entries(r.sizes)){const box=el("div","lab-metric"),max=k==="main"?p.mainMax:k==="extra"?p.extraMax:p.sideMax;box.append(el("span","",sectionNames[k]+(max===null?" · senza massimo verificato":" · max "+max)),el("strong","",String(v)));metrics.append(box)}content.append(metrics);
      for(const [title,issues,cls] of [["Problemi da correggere",r.errors,"format-error"],["Da verificare",r.warnings,"format-warning"]])if(issues.length){const list=el("div","format-issues");list.append(el("h3","",title));for(const issue of issues){const row=el("div","format-issue "+cls);row.append(el("strong","",issue.name||"Mazzo"),el("span","",issue.message),el("small","",issue.section));list.append(row)}content.append(list)}
      const allBtn=btn(showAll?"Nascondi elenco carte":"Mostra tutte le carte",()=>{showAll=!showAll;paint()});content.append(allBtn);
      if(showAll){const list=el("div","format-card-list");for(const row of r.rows){const item=el("div","format-card-row"),state=row.notes.some(n=>n.severity==="error")?"Problema":row.notes.length?"Verifica":"OK";item.append(el("span","",row.name),el("span","",String(row.total)+"×"),el("span","",row.limit===null?"Non in lista":"Max "+row.limit),el("strong","",state));item.dataset.state=state;list.append(item)}if(!r.rows.length)list.append(el("p","museum-note","Nessuna carta nel mazzo."));content.append(list)}
      content.append(el("p","museum-note format-footer","Esito indicativo: non certifica la legalità, non copre errata, casi particolari o regolamenti locali. I dati del catalogo possono essere incompleti."));
    }
    paint();
  }
  return {render,audit,profiles};
})();
