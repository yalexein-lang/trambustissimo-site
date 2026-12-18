"use strict";
const Lab=(()=>{
  // Sampling without replacement, over individual copies rather than unique titles.
  const valid=(N,K,n)=>[N,K,n].every(Number.isInteger)&&N>=0&&K>=0&&K<=N&&n>=0&&n<=N;
  const clamp=x=>Math.min(1,Math.max(0,x));
  function probability(N,K,n){if(!valid(N,K,n))return null;let miss=1;for(let i=0;i<n;i++)miss*=Math.max(0,N-K-i)/(N-i);return clamp(1-miss)}
  function logChoose(n,k){if(k<0||k>n)return -Infinity;k=Math.min(k,n-k);let sum=0;for(let i=1;i<=k;i++)sum+=Math.log(n-k+i)-Math.log(i);return sum}
  function distribution(N,K,n){if(!valid(N,K,n))return null;const den=logChoose(N,n);return Array.from({length:Math.min(K,n)+1},(_,x)=>Math.exp(logChoose(K,x)+logChoose(N-K,n-x)-den))}
  function atLeast(N,K,n,min){const d=distribution(N,K,n);return d&&Number.isInteger(min)&&min>=0?clamp(d.slice(min).reduce((a,b)=>a+b,0)):null}
  function joint(ids,A,B,n,minA=1,minB=1){
    const N=ids.length;if(!valid(N,0,n)||![minA,minB].every(x=>Number.isInteger(x)&&x>=0))return null;
    const c=[0,0,0,0];for(const id of ids)c[(A.has(id)?1:0)+(B.has(id)?2:0)]++;
    let both=0,onlyA=0,onlyB=0,neither=0;const den=logChoose(N,n);
    // Enumerate the four disjoint copy categories. A shared card may satisfy both groups.
    const weights=c.map(k=>Array.from({length:Math.min(k,n)+1},(_,x)=>logChoose(k,x)));
    for(let shared=0;shared<=Math.min(c[3],n);shared++)for(let a=0;a<=Math.min(c[1],n-shared);a++){
      const lo=Math.max(0,n-shared-a-c[0]),hi=Math.min(c[2],n-shared-a);
      for(let b=lo;b<=hi;b++){const other=n-shared-a-b,p=Math.exp(weights[3][shared]+weights[1][a]+weights[2][b]+weights[0][other]-den);
        const hitA=a+shared>=minA,hitB=b+shared>=minB;
        if(hitA&&hitB)both+=p;else if(hitA)onlyA+=p;else if(hitB)onlyB+=p;else neither+=p;
      }
    }
    const total=both+onlyA+onlyB+neither||1;return {both:both/total,onlyA:onlyA/total,onlyB:onlyB/total,neither:neither/total,counts:c};
  }
  function sample(ids,n,random=Math.random){const pool=ids.slice();for(let i=0;i<n&&i<pool.length;i++){const j=i+Math.floor(random()*(pool.length-i));[pool[i],pool[j]]=[pool[j],pool[i]]}return pool.slice(0,n)}
  const countsOf=ids=>{const out=new Map();for(const id of ids.map(String))out.set(id,(out.get(id)||0)+1);return out};
  function compareSections(a,b){const result={};for(const section of ["main","extra","side"]){const left=countsOf(a[section]||[]),right=countsOf(b[section]||[]);const rows=[...new Set([...left.keys(),...right.keys()])].map(id=>({id,a:left.get(id)||0,b:right.get(id)||0})).filter(x=>x.a!==x.b);result[section]={rows,added:rows.reduce((n,x)=>n+Math.max(0,x.b-x.a),0),removed:rows.reduce((n,x)=>n+Math.max(0,x.a-x.b),0),shared:[...left].reduce((n,[id,v])=>n+Math.min(v,right.get(id)||0),0)}}return result}
  let selected="",comparison="",mode="analysis",targetsA=new Set(),targetsB=new Set(),handSize=5,minA=1,minB=1;
  function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
  function btn(txt,fn,cls="secondary"){const b=el("button",cls,txt);b.type="button";b.onclick=fn;return b}
  const percent=v=>v===null||!Number.isFinite(v)?"—":(v*100).toLocaleString("it-IT",{maximumFractionDigits:2})+"%";
  const signed=n=>n>0?"+"+n:String(n);
  const labels={main:"Main",extra:"Extra",side:"Side"};
  const kinds={monster:"Mostri",spell:"Magie",trap:"Trappole",other:"Altro / sconosciute"};
  function composition(ids,resolve){const result={monster:0,spell:0,trap:0,other:0};for(const id of ids){const k=resolve(id)?.kind;result[Object.hasOwn(result,k)?k:"other"]++}return result}
  function render(root,catalog,decks,actions){
    root.replaceChildren();
    const hero=el("header","museum-hero"),heading=el("div");heading.append(el("h1","","Laboratorio dei mazzi"),el("p","","Composizione, consistenza delle pescate e confronto tra versioni."));hero.append(heading);root.append(hero,btn("← Collezioni",actions.back));
    if(!catalog||!decks.length){root.append(el("p","museum-empty",!catalog?"Catalogo in caricamento o non disponibile.":"Crea o importa un mazzo in Collezioni per iniziare."));return}
    if(!decks.some(d=>d.id===selected)){selected=decks[0].id;targetsA=new Set();targetsB=new Set()}
    if(!decks.some(d=>d.id===comparison&&d.id!==selected))comparison=decks.find(d=>d.id!==selected)?.id||"";
    const group=decks.find(d=>d.id===selected),s=actions.sections(group),main=s.main.map(String),resolve=id=>catalog.byId.get(String(id)),counts=countsOf(main);
    targetsA=new Set([...targetsA].filter(id=>counts.has(id)));targetsB=new Set([...targetsB].filter(id=>counts.has(id)));
    handSize=Math.min(handSize,main.length,15);
    const picker=el("select");picker.setAttribute("aria-label","Mazzo principale");
    for(const d of decks){const o=el("option","",d.name);o.value=d.id;picker.append(o)}picker.value=selected;
    const bar=el("div","museum-toolbar");bar.append(picker,btn("Apri mazzo",()=>actions.open(group)));root.append(bar);
    picker.onchange=()=>{selected=picker.value;targetsA=new Set();targetsB=new Set();handSize=5;render(root,catalog,decks,actions)};
    const tabs=el("nav","museum-tabs");for(const [id,title] of [["analysis","Analisi e pescate"],["compare","Confronta mazzi"],["formats","Formati e banlist"]]){const b=btn(title,()=>{mode=id;render(root,catalog,decks,actions)});b.setAttribute("aria-pressed",String(mode===id));tabs.append(b)}root.append(tabs);
    const metrics=el("div","lab-metrics");for(const [label,value] of [["Main",s.main.length],["Extra",s.extra.length],["Side",s.side.length],["Carte diverse (Main)",counts.size]]){const box=el("div","lab-metric");box.append(el("span","",label),el("strong","",String(value)));metrics.append(box)}root.append(metrics);
    if(mode==="formats"){Formats.render(root,catalog,group,s);return;}
    const all=[...s.main,...s.extra,...s.side],known=all.map(resolve).filter(Boolean),price=actions.estimate(known,all.length);
    const priceText=(p,n)=>p.covered?actions.money(p.value)+" · "+p.covered+"/"+n+" copie quotate":"Nessuna quotazione disponibile";
    function metric(label,value){const x=el("div","lab-stat");x.append(el("span","",label),el("strong","",value));return x}
    function number(label,min,max,value,change){const l=el("label","lab-handlabel",label),i=el("input");i.type="number";i.min=String(min);i.max=String(max);i.value=String(value);let last=value;i.oninput=()=>{const v=Number(i.value),ok=i.value!==""&&Number.isInteger(v)&&v>=min&&v<=max;i.setAttribute("aria-invalid",String(!ok));if(ok){last=v;change(v)}};i.onchange=()=>{i.value=String(last);i.setAttribute("aria-invalid","false")};l.append(i);return l}
    function groupCount(ids,target){return ids.reduce((n,id)=>n+Number(target.has(String(id))),0)}
    if(mode==="compare"){
      if(!comparison){root.append(el("p","museum-empty","Crea o importa almeno due mazzi per confrontarli."));return}
      const otherPicker=el("select");otherPicker.setAttribute("aria-label","Mazzo di confronto");for(const d of decks.filter(d=>d.id!==selected)){const o=el("option","",d.name);o.value=d.id;otherPicker.append(o)}otherPicker.value=comparison;
      const compareBar=el("div","museum-toolbar");compareBar.append(el("span","","Confronta con"),otherPicker);root.append(compareBar);otherPicker.onchange=()=>{comparison=otherPicker.value;render(root,catalog,decks,actions)};
      const other=decks.find(d=>d.id===comparison),t=actions.sections(other),otherAll=[...t.main,...t.extra,...t.side],otherPrice=actions.estimate(otherAll.map(resolve).filter(Boolean),otherAll.length),diff=compareSections(s,t);
      compareBar.append(btn("Apri secondo mazzo",()=>actions.open(other)));
      const stats=el("section","lab-panel"),statsGrid=el("div","lab-stat-grid");stats.append(el("h2","","Differenze di composizione"));
      for(const section of Object.keys(labels)){const d=diff[section];statsGrid.append(metric(labels[section]+" · aggiunte / rimosse","+"+d.added+" / −"+d.removed))}
      const shared=Object.values(diff).reduce((n,d)=>n+d.shared,0);statsGrid.append(metric("Copie in comune (stessa sezione)",String(shared)));stats.append(statsGrid);
      const compA=composition(main,resolve),compB=composition(t.main,resolve);
      const table=el("table","lab-compare-table"),head=el("thead"),tr=el("tr");for(const name of ["Composizione Main",group.name,other.name,"Δ"])tr.append(el("th","",name));head.append(tr);table.append(head);const tbody=el("tbody");
      for(const [kind,label] of Object.entries(kinds)){const row=el("tr");for(const val of [label,compA[kind],compB[kind],signed(compB[kind]-compA[kind])])row.append(el("td","",String(val)));tbody.append(row)}table.append(tbody);stats.append(table);
      stats.append(el("p","museum-note",group.name+": "+priceText(price,all.length)),el("p","museum-note",other.name+": "+priceText(otherPrice,otherAll.length)));
      if(price.covered===all.length&&otherPrice.covered===otherAll.length&&all.length&&otherAll.length)stats.append(el("p","museum-note","Differenza di stima: "+actions.money(otherPrice.value-price.value)));else stats.append(el("p","museum-note","Differenza di prezzo non calcolata: copertura incompleta."));
      if(targetsA.size||targetsB.size){
        const A=atLeast(main.length,groupCount(main,targetsA),handSize,minA),B=atLeast(t.main.length,groupCount(t.main,targetsA),handSize,minA);
        const ja=joint(main,targetsA,targetsB,handSize,minA,minB),jb=joint(t.main.map(String),targetsA,targetsB,handSize,minA,minB);
        const odds=el("div","lab-stat-grid");if(targetsA.size)odds.append(metric("Obiettivo A · "+group.name,percent(A)),metric("Obiettivo A · "+other.name,percent(B)));if(targetsB.size){odds.append(metric("Obiettivo B · "+group.name,percent(atLeast(main.length,groupCount(main,targetsB),handSize,minB))),metric("Obiettivo B · "+other.name,percent(atLeast(t.main.length,groupCount(t.main,targetsB),handSize,minB))));if(targetsA.size)odds.append(metric("A e B · "+group.name,percent(ja?.both??null)),metric("A e B · "+other.name,percent(jb?.both??null)))}stats.append(el("h2","","Stessi obiettivi di pescata"),el("p","museum-note","Mano di "+handSize+" carte, gruppi selezionati nell'analisi del primo mazzo."),odds)
      }else stats.append(el("p","museum-note","Seleziona obiettivi nell'analisi per confrontare anche le probabilità."));
      root.append(stats);
      for(const section of Object.keys(labels)){const d=diff[section],panel=el("section","lab-panel lab-diff");panel.append(el("h2","",labels[section]+" · variazioni ("+d.rows.length+")"));if(!d.rows.length)panel.append(el("p","museum-note","Nessuna differenza in questa sezione."));for(const row of d.rows.sort((x,y)=>(resolve(x.id)?.name||x.id).localeCompare(resolve(y.id)?.name||y.id,"it"))){const item=el("div","lab-diff-row");item.append(el("span","",resolve(row.id)?.name||row.id),el("span","",row.a+" → "+row.b),el("strong",row.b>row.a?"lab-added":"lab-removed",signed(row.b-row.a)));panel.append(item)}root.append(panel)}
      return;
    }
    const layout=el("div","lab-layout"),left=el("section","lab-panel"),right=el("section","lab-panel");layout.append(left,right);root.append(layout);
    left.append(el("h2","","Composizione Main"));const comp=composition(main,resolve);
    for(const [kind,name] of Object.entries(kinds)){if(kind==="other"&&!comp[kind])continue;const row=el("div","lab-bar-row"),track=el("div","lab-bar-track"),fill=el("div","lab-bar-fill");fill.style.width=(main.length?comp[kind]/main.length*100:0)+"%";track.append(fill);row.append(el("span","",name),track,el("strong","",String(comp[kind])));left.append(row)}
    left.append(el("p","museum-note","Stima mazzo: "+priceText(price,all.length)),el("h2","","Gruppi obiettivo"),el("p","museum-note","Assegna le carte ai gruppi A e B. La stessa copia può soddisfare entrambi."));
    const targetHead=el("div","lab-target-header"),query=el("input");query.type="search";query.placeholder="Cerca nel Main…";query.setAttribute("aria-label","Cerca carta obiettivo");targetHead.append(query,btn("Azzera",()=>{targetsA.clear();targetsB.clear();paintTargets();refresh()}));left.append(targetHead);
    const targetsLegend=el("div","lab-target-row lab-target-legend");targetsLegend.append(el("span","","Carta"),el("span","","Copie"),el("span","","A"),el("span","","B"));left.append(targetsLegend);
    const options=el("div","lab-targets");left.append(options);
    function paintTargets(){options.replaceChildren();const q=query.value?.trim().toLowerCase()||"";for(const [id,n] of [...counts].sort((a,b)=>(resolve(a[0])?.name||a[0]).localeCompare(resolve(b[0])?.name||b[0],"it"))){const name=resolve(id)?.name||id;if(!name.toLowerCase().includes(q)&&!id.includes(q))continue;const row=el("div","lab-target-row");row.append(el("span","",name),el("strong","",String(n)));for(const [set,label] of [[targetsA,"A"],[targetsB,"B"]]){const c=el("input");c.type="checkbox";c.checked=set.has(id);c.setAttribute("aria-label",name+" · gruppo "+label);c.onchange=()=>{if(c.checked)set.add(id);else set.delete(id);refresh()};row.append(c)}options.append(row)}if(!options.children.length)options.append(el("p","museum-note","Nessuna carta trovata."))}
    query.oninput=paintTargets;
    right.append(el("h2","","Consistenza delle pescate"));
    const controls=el("div","lab-inputs");controls.append(number("Carte in mano",0,Math.min(main.length,15),handSize,v=>{handSize=v;refresh()}),number("Minimo A",1,15,minA,v=>{minA=v;refresh()}),number("Minimo B",1,15,minB,v=>{minB=v;refresh()}));right.append(controls);
    const answer=el("div","lab-stat-grid"),dist=el("div","lab-distribution"),summary=el("p","museum-note");right.append(answer,summary,el("h2","","Distribuzione gruppo A"),dist);
    const draw=el("div","lab-draw"),trial=el("p","museum-note"),drawBar=el("div","museum-actions");right.append(el("h2","","Mani di prova"),drawBar,trial,draw);
    drawBar.append(btn("Pesca mano",()=>{draw.replaceChildren();const ids=sample(main,handSize);let a=0,b=0;for(const id of ids){const c=resolve(id),card=el("div","lab-drawn");if(targetsA.has(id)){a++;card.dataset.target="true"}if(targetsB.has(id)){b++;card.dataset.targetB="true"}if(c?.thumbnail){const image=el("img");image.src=c.thumbnail;image.alt="";card.append(image)}card.append(el("span","",c?.name||id));if(targetsA.has(id)||targetsB.has(id))card.append(el("strong","",(targetsA.has(id)?"A":"")+(targetsB.has(id)?" B":"")));draw.append(card)}trial.textContent="Mano estratta: "+a+" copie A · "+b+" copie B.";if(!ids.length)draw.append(el("p","museum-note","Mano vuota."))}),btn("Simula 1.000 mani",()=>{let a=0,b=0,both=0;for(let i=0;i<1000;i++){const ids=sample(main,handSize),okA=groupCount(ids,targetsA)>=minA,okB=groupCount(ids,targetsB)>=minB;if(okA)a++;if(okB)b++;if(okA&&okB)both++}trial.textContent="Su 1.000 mani: A "+percent(a/1000)+" · B "+percent(b/1000)+" · entrambi "+percent(both/1000)+". Risultato casuale, non la probabilità esatta.";draw.replaceChildren()}));
    function refresh(){const kA=groupCount(main,targetsA),kB=groupCount(main,targetsB),j=joint(main,targetsA,targetsB,handSize,minA,minB),pA=atLeast(main.length,kA,handSize,minA),pB=atLeast(main.length,kB,handSize,minB);answer.replaceChildren(metric("Almeno "+minA+" A",percent(pA)),metric("Almeno "+minB+" B",percent(pB)),metric("A e B nella stessa mano",percent(j?.both??null)),metric("Nessuna soglia raggiunta",percent(j?.neither??null)));summary.textContent=kA+" copie A · "+kB+" copie B · "+(j?.counts[3]||0)+" condivise. Calcolo esatto senza reinserimento.";dist.replaceChildren();const d=distribution(main.length,kA,handSize)||[];for(const [x,p] of d.entries()){const row=el("div","lab-bar-row"),track=el("div","lab-bar-track"),fill=el("div","lab-bar-fill");fill.style.width=p*100+"%";track.append(fill);row.append(el("span","",x+" copie"),track,el("strong","",percent(p)));dist.append(row)}draw.replaceChildren();trial.textContent=""}
    paintTargets();refresh();
    root.append(el("p","museum-sources","Analisi probabilistica, non simulazione di regole, effetti o combo. Le soglie A e B sono definite da te; i prezzi sono stime del catalogo."));
  }
  return {render,probability,distribution,atLeast,joint,sample,compareSections};
})();
