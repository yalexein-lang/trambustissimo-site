"use strict";
const Lab=(()=>{
  // Exact probability of at least one target in an unordered draw without replacement.
  function probability(N,K,n){if(!Number.isInteger(N)||!Number.isInteger(K)||!Number.isInteger(n)||K<0||K>N||n<0||n>N||N<0)return null;let miss=1;for(let i=0;i<n;i++)miss*=Math.max(0,N-K-i)/(N-i);return 1-miss;}
  function sample(ids,n,random=Math.random){const pool=ids.slice();for(let i=0;i<n&&i<pool.length;i++){const j=i+Math.floor(random()*(pool.length-i));[pool[i],pool[j]]=[pool[j],pool[i]]}return pool.slice(0,n)}
  let selected="",targets=new Set();
  function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
  function btn(txt,fn,cls="secondary"){const b=el("button",cls,txt);b.type="button";b.onclick=fn;return b}
  const percent=v=>v===null?"—":(v*100).toLocaleString("it-IT",{maximumFractionDigits:2})+"%";
  function render(root,catalog,decks,actions){
    root.replaceChildren();
    const hero=el("header","museum-hero"),heading=el("div");heading.append(el("h1","","Laboratorio dei mazzi"),el("p","","Analisi della composizione, probabilità di pescata e mani di prova."));
    hero.append(heading);root.append(hero,btn("← Collezioni",actions.back));
    if(!catalog||!decks.length){root.append(el("p","museum-empty",!catalog?"Catalogo in caricamento o non disponibile.":"Crea o importa un mazzo in Collezioni per iniziare."));return}
    if(!decks.some(d=>d.id===selected)){selected=decks[0].id;targets=new Set()}
    const picker=el("select");picker.setAttribute("aria-label","Scegli mazzo");
    for(const d of decks){const o=el("option","",d.name);o.value=d.id;picker.append(o)}picker.value=selected;
    const bar=el("div","museum-toolbar");bar.append(picker);root.append(bar);
    picker.onchange=()=>{selected=picker.value;targets=new Set();render(root,catalog,decks,actions)};
    const group=decks.find(d=>d.id===selected),s=actions.sections(group),main=s.main.map(String);
    const resolve=id=>catalog.byId.get(String(id)),counts=new Map();
    for(const id of main)counts.set(id,(counts.get(id)||0)+1);
    targets=new Set([...targets].filter(id=>counts.has(id)));
    bar.append(btn("Apri mazzo",()=>actions.open(group)));
    const metrics=el("div","lab-metrics");
    for(const [label,value] of [["Main",s.main.length],["Extra",s.extra.length],["Side",s.side.length],["Carte diverse (Main)",counts.size]]){const box=el("div","lab-metric");box.append(el("span","",label),el("strong","",String(value)));metrics.append(box)}
    root.append(metrics);
    const layout=el("div","lab-layout"),left=el("section","lab-panel"),right=el("section","lab-panel");layout.append(left,right);root.append(layout);
    left.append(el("h2","","Composizione Main"));
    const kinds={monster:0,spell:0,trap:0,other:0};
    for(const id of main){const k=resolve(id)?.kind;kinds[k in kinds?k:"other"]++}
    for(const [kind,name] of [["monster","Mostri"],["spell","Magie"],["trap","Trappole"],["other","Altro / sconosciute"]]){
      if(kind==="other"&&!kinds[kind])continue;const row=el("div","lab-bar-row"),track=el("div","lab-bar-track"),fill=el("div","lab-bar-fill");fill.style.width=(main.length?kinds[kind]/main.length*100:0)+"%";track.append(fill);row.append(el("span","",name),track,el("strong","",String(kinds[kind])));left.append(row);
    }
    const all=[...s.main,...s.extra,...s.side],known=all.map(resolve).filter(Boolean),price=actions.estimate(known,all.length);
    left.append(el("p","museum-note",price.covered?"Stima mazzo: "+actions.money(price.value)+" · "+price.covered+"/"+all.length+" copie con quotazione":"Nessuna quotazione disponibile."));
    left.append(el("h2","","Carte obiettivo"),el("p","museum-note","Seleziona le carte di cui vuoi calcolare la probabilità di pescarne almeno una."));
    const options=el("div","lab-targets");
    for(const [id,n] of [...counts].sort((a,b)=>(resolve(a[0])?.name||a[0]).localeCompare(resolve(b[0])?.name||b[0],"it"))){const label=el("label","lab-target"),check=el("input");check.type="checkbox";check.checked=targets.has(id);check.onchange=()=>{if(check.checked)targets.add(id);else targets.delete(id);refresh()};label.append(check,el("span","",resolve(id)?.name||id),el("strong","",n+"×"));options.append(label)}left.append(options);
    right.append(el("h2","","Probabilità di pescata"));
    const handLabel=el("label","lab-handlabel","Dimensione mano"),hand=el("input");hand.type="number";hand.min="0";hand.max=String(main.length);hand.value=String(Math.min(5,main.length));handLabel.append(hand);right.append(handLabel);
    const answer=el("div","lab-probability"),summary=el("p","museum-note");right.append(answer,summary);
    const draw=el("div","lab-draw");right.append(el("h2","","Mano di prova"),btn("Pesca mano casuale",()=>{const n=validN();if(n===null)return;draw.replaceChildren();for(const id of sample(main,n)){const c=resolve(id),card=el("div","lab-drawn");if(targets.has(id))card.dataset.target="true";if(c?.thumbnail){const image=el("img");image.src=c.thumbnail;image.alt="";card.append(image)}card.append(el("span","",c?.name||id));draw.append(card)}if(n===0)draw.append(el("p","museum-note","Mano vuota."))}),draw);
    function validN(){const n=Number(hand.value);return hand.value!==""&&Number.isInteger(n)&&n>=0&&n<=main.length?n:null}
    function refresh(){const n=validN(),k=[...targets].reduce((a,id)=>a+(counts.get(id)||0),0);answer.textContent=n===null?"—":percent(probability(main.length,k,n));summary.textContent=n===null?"Inserisci una dimensione valida.":k+" copie obiettivo su "+main.length+" · pescata senza reinserimento";draw.replaceChildren()}
    hand.oninput=refresh;refresh();
    root.append(el("p","museum-sources","Analisi statistica del mazzo, non simulazione delle regole o degli effetti. I prezzi sono stime del catalogo."));
  }
  return {render,probability,sample};
})();
