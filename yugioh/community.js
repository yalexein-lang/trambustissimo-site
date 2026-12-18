(() => {
  const api='https://duello-teca-api.yalexein.workers.dev';
  const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
  const dialog=document.querySelector('#collectors');dialog.classList.add('duello-community-page');
  const styles=el('style', '.duello-community-launch{position:fixed;right:16px;bottom:80px;z-index:30;padding:10px 16px;border-radius:20px;background:#252b36;color:#fff;border:1px solid #596579}.duello-community{width:min(90vw,540px);max-height:80vh;overflow:auto;padding:20px;border:1px solid #596579;border-radius:16px;background:#20242d;color:#fff}.duello-community::backdrop{background:#0009}.duello-community input,.duello-community button{margin:6px;padding:10px;border-radius:8px}.duello-community a{color:#b4d7ff}.duello-community section{margin-top:12px}');
  document.head.append(styles);
  const launch=el('button','Collezionisti');launch.type='button';launch.className='duello-community-launch';
  const close=el('button','‹ Tutti i collezionisti');close.onclick=()=>search.click();
  const input=el('input');input.type='search';input.placeholder='Cerca username';input.setAttribute('aria-label','Cerca collezionisti');
  const search=el('button','Cerca'), results=el('section');results.className='collector-content';results.setAttribute('aria-live','polite');
  const directoryHeader=el('div');directoryHeader.className='collector-directory-heading';const directoryTitle=el('div');directoryTitle.append(el('strong','Community'),el('small','Esplora le raccolte degli altri duellanti'));const directoryCount=el('span','');directoryCount.className='collector-directory-count';directoryHeader.append(directoryTitle,directoryCount);
  const zoom=el('input');zoom.type='range';zoom.min='65';zoom.max='420';zoom.step='5';zoom.setAttribute('aria-label','Dimensione carte dei collezionisti');try{zoom.value=localStorage.getItem('duello-community-zoom')||'145'}catch{zoom.value='145'}
  const zoomLabel=el('span');const zoomBox=el('div');zoomBox.className='collector-zoom';const minus=el('button','−'),plus=el('button','+');minus.title='Riduci carte';plus.title='Ingrandisci carte';function resize(v){zoom.value=String(Math.max(65,Math.min(420,v)));dialog.style.setProperty('--collector-card-width',zoom.value+'px');zoomLabel.textContent=Math.round(Number(zoom.value)/145*100)+'%';try{localStorage.setItem('duello-community-zoom',zoom.value)}catch{}}zoom.oninput=()=>resize(Number(zoom.value));minus.onclick=()=>resize(Number(zoom.value)-15);plus.onclick=()=>resize(Number(zoom.value)+15);zoomBox.append(minus,zoom,plus,zoomLabel);resize(Number(zoom.value));zoomBox.hidden=true;
  async function get(path){const r=await fetch(api+path);if(!r.ok)throw Error('Profilo non disponibile');return r.json()}
  async function profile(name){
    const current=++generation;close.hidden=false;dialog.dataset.mode='profile';
    zoomBox.hidden=false;
    results.textContent='Caricamento…';
    try {
      const p=await get('/users/'+encodeURIComponent(name));
      if(current!==generation)return;const hero=el('header');hero.className='collector-profile';const avatar=el('span',p.username.slice(0,1).toUpperCase());avatar.className='collector-avatar';const identity=el('div');identity.append(el('h2',p.username),el('p',p.bio||'Collezionista'));hero.append(avatar,identity);const metrics=el('div');metrics.className='collector-metrics';for(const [n,label] of [[p.cards.length,'Carte'],[p.binders.filter(g=>g.kind==='deck').length,'Mazzi'],[p.binders.filter(g=>g.kind!=='deck').length,'Collezioni'],[p.wishlist.length,'Wishlist']]){const cell=el('div');cell.append(el('strong',n),el('small',label));metrics.append(cell)}hero.append(metrics);results.replaceChildren(hero);
      if(p.avatar&&/^https:\/\//.test(p.avatar)){const img=el('img');img.src=p.avatar;img.alt='';img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();avatar.append(img)}
      const actions=el('div');actions.className='collector-profile-actions';const link=el('a','↗ Profilo');link.href='?user='+encodeURIComponent(p.username);const share=el('button','Copia link');share.onclick=async()=>{try{await navigator.clipboard.writeText(link.href);share.textContent='Copiato ✓'}catch{share.textContent='Usa il link'}};actions.append(link,share);identity.append(actions);
      const owned=new Set(p.cards.map(id=>typeof catalog!=='undefined'&&catalog?.byId?.get(String(id))?.id||String(id)));
      if(typeof catalog!=='undefined'&&catalog?.cards?.length){
        const stats=el('details');stats.append(el('summary','Statistiche e completamento espansioni'));
        const total=catalog.cards.length;stats.append(el('p',owned.size+' carte distinte · '+(100*owned.size/total).toFixed(1)+'% del catalogo'));
        const sets=new Map();for(const card of catalog.cards){for(const name of new Set((card.editions||[]).map(e=>e.set).filter(Boolean))){const s=sets.get(name)||{total:0,owned:0};s.total++;if(owned.has(card.id))s.owned++;sets.set(name,s);}}
        const rows=[...sets].filter(([,s])=>s.owned>0).sort((a,b)=>b[1].owned/b[1].total-a[1].owned/a[1].total);
        for(const [name,s] of rows){const row=el('div');const bar=el('progress');bar.max=s.total;bar.value=s.owned;bar.style.width='100%';row.append(el('p',name+' · '+s.owned+'/'+s.total),bar);stats.append(row);}
        stats.append(el('small','Completamento per identità della carta, non per stampa specifica.'));results.append(stats);
      }
      const tabs=el('nav');tabs.className='collector-profile-tabs';tabs.setAttribute('aria-label','Raccolte del profilo');results.append(tabs);const panels=[];
      for(const [label,items] of [['Carte salvate',p.cards],['Collezioni',p.binders.filter(g=>g.kind!=='deck')],['Mazzi',p.binders.filter(g=>g.kind==='deck')],['Wishlist',p.wishlist]]){
        const grouped=label==='Collezioni'||label==='Mazzi';
        const section=el('details');section.className='collector-tab-panel';section.append(el('summary',label+' ('+items.length+')'));const tab=el('button',label+' · '+items.length);tab.type='button';tab.setAttribute('aria-pressed','false');tabs.append(tab);panels.push({section,tab});tab.onclick=()=>{for(const x of panels){const active=x.tab===tab;x.section.hidden=!active;x.tab.setAttribute('aria-pressed',String(active));if(active)x.section.open=true}};
        const list=el('ul');if(!grouped)list.className='collector-card-grid';
        let shown=0;
        const more=el('button','Mostra altre voci');
        function appendPage(){
          for(const item of items.slice(shown,shown+50)){
            const name=typeof item==='object'&&item!==null?(item.name??item.title??item.cardId??item.id??'Voce'):item;
            const entry=el('li');
            const id=typeof item==='object'&&item!==null?(item.cardId??item.id):item;
            const card=!grouped&&typeof catalog!=='undefined'&&catalog?.byId?.get(String(id));
            if(card?.print&&typeof makeCard==='function'){
              const face=makeCard(card);face.classList.add('search-card-face');face.inert=true;const image=face.querySelector('img');if(image){image.loading='lazy';image.fetchPriority='low'}entry.append(face);if(typeof searchFaceObserver!=='undefined')searchFaceObserver.observe(face);entry.setAttribute('aria-label',card.name);
            }else entry.append(el('span',String(card?.name||name)));
            if(grouped&&Array.isArray(item.cards)){
              const binder=el('details');binder.append(el('summary',item.cards.length+' carte · Sfoglia'));
              const grid=el('div');grid.className='collector-deck-grid';
              let page=0;const nav=el('div'),prev=el('button','‹'),next=el('button','›'),count=el('span');
              function render(){grid.replaceChildren();for(const id of item.cards.slice(page*24,page*24+24)){const c=typeof catalog!=='undefined'&&catalog?.byId?.get(String(id));const cell=el('div');if(c&&typeof makeCard==='function'){const face=makeCard(c);face.classList.add('search-card-face');face.inert=true;const img=face.querySelector('img');if(img)img.loading='lazy';cell.append(face);if(typeof searchFaceObserver!=='undefined')searchFaceObserver.observe(face)}else{cell.append(el('small','Carta '+id+' non disponibile'))}grid.append(cell);}const total=Math.max(1,Math.ceil(item.cards.length/24));count.textContent=(page+1)+' / '+total;prev.disabled=page===0;next.disabled=page+1>=total;}
              prev.onclick=()=>{page--;render()};next.onclick=()=>{page++;render()};nav.className='collector-pagination';prev.setAttribute('aria-label','Pagina precedente');next.setAttribute('aria-label','Pagina successiva');nav.append(prev,count,next);binder.append(grid,nav);binder.ontoggle=()=>{if(binder.open&&!grid.children.length)render()};entry.append(binder);
            }
            list.append(entry);
          }
          shown=Math.min(shown+50,items.length);more.hidden=shown>=items.length;
        }
        more.onclick=appendPage;section.append(list,more);if(!items.length){const empty=el('p','Nessuna carta o raccolta pubblicata in questa sezione.');empty.className='collector-empty';section.append(empty)}section.ontoggle=()=>{if(section.open&&!shown)appendPage()};section.hidden=true;results.append(section);
      }
      panels[0]?.tab.click();
    }catch(e){results.textContent=e.message}
  }
  let generation=0;
  search.onclick=async()=>{close.hidden=true;dialog.dataset.mode='directory';const current=++generation;results.textContent='Caricamento…';try{const grid=el('div');grid.className='collector-directory';let offset=0;async function page(){const data=await get('/users?q='+encodeURIComponent(input.value)+'&offset='+offset);if(current!==generation)return;if(!offset)results.replaceChildren(grid);for(const u of data.users){const b=el('button');b.className='collector-card';const avatar=el('span',u.username.slice(0,1).toUpperCase());avatar.className='collector-avatar';const info=el('div');info.append(el('strong',u.username),el('p',u.bio||'Collezionista'),el('small',u.card_count+' carte · '+u.group_count+' collezioni / mazzi'));if(u.avatar&&/^https:\/\//.test(u.avatar)){const img=el('img');img.src=u.avatar;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();avatar.append(img)}const arrow=el('span','›');arrow.className='collector-arrow';b.append(avatar,info,arrow);b.onclick=()=>{generation++;profile(u.username)};grid.append(b)}offset+=data.users.length;more.hidden=data.users.length<50;if(!offset){const empty=el('div');empty.className='collector-empty';empty.append(el('strong',input.value?'Nessun risultato':'La community inizia qui'),el('p',input.value?'Prova un altro nome utente.':'I profili pubblici dei collezionisti appariranno in questa pagina.'));grid.append(empty)}}const more=el('button','Mostra altri');more.className='secondary';more.onclick=()=>page().catch(e=>{more.textContent=e.message});await page();if(current===generation)results.append(more)}catch(e){if(current===generation)results.textContent=e.message}};
  let searchTimer;input.oninput=()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>search.click(),250)};input.onkeydown=e=>{if(e.key==='Enter'){clearTimeout(searchTimer);search.click()}};close.hidden=true;
  const toolbar=el('header');toolbar.className='collector-toolbar';const heading=el('h1','Collezionisti');const searchWrap=el('div');searchWrap.className='collector-search-wrap';const searchIcon=el('span','⌕');searchIcon.setAttribute('aria-hidden','true');searchWrap.append(searchIcon,input);toolbar.append(heading,searchWrap,search,close,zoomBox);dialog.append(toolbar,directoryHeader,results);
  const updateDirectory=()=>{directoryHeader.hidden=dialog.dataset.mode==='profile';const count=results.querySelectorAll('.collector-card').length;directoryCount.textContent=count?count+' profili visualizzati':''};new MutationObserver(updateDirectory).observe(results,{childList:true,subtree:true});updateDirectory();
  search.addEventListener('click',()=>{zoomBox.hidden=true});
  let pinch=null;results.addEventListener('touchstart',e=>{if(!zoomBox.hidden&&e.touches.length===2){const [a,b]=e.touches;pinch={d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),w:Number(zoom.value)};e.preventDefault()}},{passive:false});results.addEventListener('touchmove',e=>{if(pinch&&e.touches.length===2){const [a,b]=e.touches;resize(pinch.w*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/Math.max(1,pinch.d));e.preventDefault()}},{passive:false});results.addEventListener('touchend',()=>{pinch=null});results.addEventListener('touchcancel',()=>{pinch=null});results.addEventListener('wheel',e=>{if(!zoomBox.hidden&&(e.ctrlKey||e.metaKey)){e.preventDefault();resize(Number(zoom.value)+(e.deltaY<0?5:-5))}},{passive:false});
  document.querySelector('[data-view=collectors]').addEventListener('click',()=>search.click());
  const name=new URLSearchParams(location.search).get('user');if(name){showView('collectors');profile(name)}
})();
