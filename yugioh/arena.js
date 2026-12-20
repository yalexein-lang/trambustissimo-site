/* Self-hosted duel client and local match journal. */
const Arena = (()=>{
  const key='arena-journal-v1', outcomes={win:'Vittoria',loss:'Sconfitta',draw:'Pareggio'}, clients={omega:'YGO Omega',edo:'EDOPro',nexus:'Dueling Nexus',book:'Duelingbook',master:'Master Duel',table:'Tavolo / altro'};
  let selected='', filter='', client='omega', mode='duel';
  let controls, table, frameSizeObserver, focusMode=false, bridgeListener=null, duelActive=false, frameReady=false, lastDeckMessage='', transferId=0;
  function leaveFocus(){focusMode=false;table?.classList.remove('arena-focus');document.body.classList.remove('arena-focus-active');}
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&focusMode)leaveFocus()});
  const el=(tag,cls='',str='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(str)n.textContent=str;return n};
  const button=(str,fn,cls='secondary')=>{const n=el('button',cls,str);n.type='button';n.onclick=fn;return n};
  function arenaIcon(name) {
    const paths={
      bot:'M12 8V4H8 M4 10a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z M2 14h2 M20 14h2 M9 13v2 M15 13v2',
      users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75'
    };
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');
    svg.setAttribute('stroke-width','1.7');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths[name]);svg.append(path);return svg;
  }
  const link=(str,url)=>{const a=el('a','arena-link',str);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
  function read(){try{const data=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(data)?data.filter(e=>e&&typeof e.id==='string'&&typeof e.deck==='string'&&typeof e.name==='string'&&Object.hasOwn(outcomes,e.result)&&Object.hasOwn(clients,e.client)&&Number.isFinite(e.date)):[]}catch{return []}}
  function save(entries){localStorage.setItem(key,JSON.stringify(entries))}
  function stats(entries){const win=entries.filter(e=>e.result==='win').length,loss=entries.filter(e=>e.result==='loss').length,draw=entries.filter(e=>e.result==='draw').length;return {win,loss,draw,total:entries.length,rate:win+loss?Math.round(100*win/(win+loss)):null}}
  function omegaURL(code){const url=new URL('https://omega.duelistsunite.org/deck-builder');url.searchParams.set('copy','');url.searchParams.set('d',code);return url.href}
  function selectField(label,values,current){const field=el('label','arena-field'),s=el('select');field.append(el('span','',label),s);for(const [id,name] of values){const o=el('option','',name);o.value=id;s.append(o)}s.value=current;return {field,input:s}}
  function duelService() {
    const config = document.querySelector('meta[name="duello-arena-service"]')?.content.trim();
    const local = ['127.0.0.1', 'localhost'].includes(location.hostname);
    if (!config) return local ? 'http://127.0.0.1:5185/millenniumarena/' : '';
    try {
      const url = new URL(config, location.origin);
      if (url.username || url.password || url.search || url.hash) return '';
      const sameOrigin = url.origin === location.origin && ['https:', 'http:'].includes(url.protocol);
      const hosted = url.protocol === 'https:' &&
        ['arena.trambustissimo.com', 'arena.alessandroguardascione.com'].includes(url.host);
      const localService = local && url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname);
      if (sameOrigin || hosted || localService) {
        if (!url.pathname.endsWith('/')) url.pathname += '/';
        return url.href;
      }
    } catch {}
    return '';
  }
  function renderDuel(root, decks, api) {
    const service = duelService();
    const panel = el('section', 'arena-panel arena-duel-panel');
    root.append(panel);
    if (!service) {
      panel.append(el('h2', '', 'Duelli Yu-Gi-Oh!'),
        el('p', 'arena-status', 'Il servizio duelli di Duello Teca non è ancora attivo.'));
      return;
    }

    const tools = el('div', 'arena-workspace');
    const picker = selectField('Mazzo del profilo', decks.length ? decks.map(d => [d.id, d.name]) : [['', 'Nessun mazzo']], selected);
    let deck = decks.find(d => d.id === selected);
    const status = el('p','arena-status',table.firstElementChild ? lastDeckMessage || 'Tavolo aperto.' : 'Scegli una modalità per aprire il tavolo.');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    const setStatus=message=>{lastDeckMessage=message;status.textContent=message};
    const publishOpponents = () => {
      const frame=table.querySelector('iframe');
      if(!frame)return;
      const profiles=decks.flatMap(d=>{
        try {
          const parts=api.sections(d), main=parts.main.map(Number), extra=parts.extra.map(Number), side=parts.side.map(Number);
          if(main.length<40||main.length>60||extra.length>15||side.length>15)return [];
          return [{id:String(d.id),name:String(d.name),main,extra,side}];
        } catch {return []}
      });
      frame.contentWindow?.postMessage({type:'duello-arena.opponent-decks',decks:profiles},new URL(service).origin);
    };
    const transfer = () => {
      const frame = table.querySelector('iframe');
      if (!frame) return;
      if (duelActive) {setStatus('Termina il duello prima di sincronizzare un altro mazzo.');return;}
      const target=new URL(service).origin;
      if (!deck) {
        frame.contentWindow?.postMessage({type:'duello-arena.no-deck'},target);
        setStatus('Nessun mazzo del profilo selezionato.');return;
      }
      const parts = api.sections(deck);
      const valid = Object.fromEntries(['main','extra','side'].map(zone=>[zone,parts[zone].map(Number)]));
      frame.contentWindow?.postMessage({type:'duello-arena.import-deck',version:1,requestId:++transferId,deck:{sourceId:deck.id,name:deck.name,...valid}},target);
      setStatus('Trasferimento di «'+deck.name+'» in corso…');
    };
    if (bridgeListener) window.removeEventListener('message',bridgeListener);
    bridgeListener=event=>{
      if(event.origin!==new URL(service).origin||event.source!==table.querySelector('iframe')?.contentWindow)return;
      if(event.data?.type==='duello-arena.bridge-ready'){frameReady=true;publishOpponents();transfer();}
      if(event.data?.type==='duello-arena.duel-state')duelActive=event.data.active===true;
      if(event.data?.type==='duello-arena.deck-ready'||event.data?.type==='duello-arena.deck-error'){
        if(event.data.requestId!==undefined&&event.data.requestId!==transferId)return;
        setStatus(String(event.data.message||'').slice(0,200));
      }
    };
    window.addEventListener('message',bridgeListener);
    if(frameReady)publishOpponents();
    const download = button('Esporta YDK', () => api.exportYdk(deck));
    download.disabled = !deck?.cards.length;
    picker.input.onchange = () => {
      selected = picker.input.value;
      deck = decks.find(d => d.id === selected);
      download.disabled = !deck?.cards.length;
      if(table.firstElementChild)transfer();
    };
    function enterFocus() {
      if(!table.firstElementChild)return;
      focusMode=true;table.classList.add('arena-focus');document.body.classList.add('arena-focus-active');
      table.querySelector('iframe')?.focus({preventScroll:true});
    }
    const modes = new Map([
      ['allenamento', ['Contro il bot','Allenati con il tuo mazzo','bot']],
      ['duel', ['Multigiocatore','Crea o raggiungi una stanza','users']]
    ]);
    function chooseMode(route) {
      if(table.dataset.route && table.dataset.route!==route && duelActive &&
        !confirm('Hai un duello in corso. Vuoi cambiare modalità?'))return;
      table.hidden = false;
      if (table.dataset.route !== route) {
        frameReady=false;duelActive=false;
        frameSizeObserver?.disconnect();
        const frame = el('iframe', 'arena-duel-frame');
        frame.title = 'Tavolo di Duello Teca';
        frame.referrerPolicy = 'same-origin';
        frame.allow = 'fullscreen';
        const destination = new URL(route, service);
        const sendSize = () => {
          if (!frame.clientWidth || !frame.clientHeight) return;
          frame.contentWindow?.postMessage({
            type: 'duello-arena.viewport',
            width: frame.clientWidth,
            height: frame.clientHeight
          }, destination.origin);
        };
        frame.addEventListener('load',()=>{sendSize();table.classList.remove('arena-loading')});
        table.classList.add('arena-loading');
        table.replaceChildren(frame);
        destination.searchParams.set('arenaWidth', String(frame.clientWidth));
        destination.searchParams.set('arenaHeight', String(frame.clientHeight));
        frame.src = destination.href;
        frameSizeObserver = new ResizeObserver(sendSize);
        frameSizeObserver.observe(frame);
        table.dataset.route = route;
        setStatus('Apertura del tavolo…');
      } else if(frameReady)transfer();
      fullscreen.disabled=false;
      loadDeck.hidden=false;
      actions.hidden=false;
      for (const [mode, control] of modeButtons) {
        control.setAttribute('aria-pressed', String(mode === route));
      }
      if(matchMedia('(max-width: 760px)').matches)enterFocus();
      else {table.scrollIntoView({block:'nearest',behavior:'smooth'});table.querySelector('iframe')?.focus({preventScroll:true});}
    }
    const modeButtons = Array.from(modes, ([route, [label, description, icon]]) => {
      const control = button('', () => chooseMode(route), 'arena-mode-card');
      const mark=el('span','arena-mode-icon');mark.append(arenaIcon(icon));
      const copy=el('span','arena-mode-copy');copy.append(el('strong','',label),el('small','',description));
      control.append(mark,copy,el('span','arena-mode-arrow','›'));control.lastElementChild.setAttribute('aria-hidden','true');
      control.setAttribute('aria-pressed', String(table.dataset.route === route));
      return [route, control];
    });
    const modesBar=el('div','arena-mode-switch');
    modesBar.append(...modeButtons.map(([,control])=>control));
    const deckBar=el('div','arena-export-tools');deckBar.append(picker.field,download);
    const loadDeck=button('Sincronizza mazzo',()=>transfer());
    loadDeck.hidden=!table.firstElementChild;
    loadDeck.disabled=!deck?.cards.length;
    picker.input.addEventListener('change',()=>{loadDeck.disabled=!deck?.cards.length});
    const deckDetails=el('small','arena-deck-summary');const updateDeck=()=>{const parts=deck?api.sections(deck):null;deckDetails.textContent=parts?parts.main.length+' Main · '+parts.extra.length+' Extra · '+parts.side.length+' Side':'Nessun mazzo salvato'};updateDeck();picker.input.addEventListener('change',updateDeck);picker.field.append(deckDetails);
    const fullscreen=button('Espandi tavolo',enterFocus);
    const focusBar=el('div','arena-focus-bar');
    const focusTitle=el('span','','Arena · Tavolo di gioco');
    const exitFocus=button('Torna alla pagina',()=>{
      leaveFocus();
      modesBar.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    },'secondary arena-exit-focus');
    focusBar.append(focusTitle,exitFocus);
    fullscreen.classList.add('arena-expand');
    panel.append(focusBar);
    fullscreen.disabled=!table.firstElementChild;
    const modeHeading=el('div','arena-mode-heading','Modalità di gioco');
    const actions=el('div','arena-table-actions');actions.append(loadDeck,fullscreen);actions.hidden=!table.firstElementChild;
    tools.append(deckBar,modeHeading,modesBar,actions);
    panel.append(tools,status);

  }
  function render(root,decks,api){
    if(!root)return;
    if (controls?.parentElement !== root) {
      leaveFocus();
      frameReady=false;duelActive=false;lastDeckMessage='';
      controls = el('div','arena-controls');
      table = el('div', 'arena-duel-table');
      table.hidden = true;
      root.replaceChildren(controls, table);
    }
    mode='duel';
    table.hidden = !table.firstElementChild;
    root = controls;
    root.replaceChildren();if(!decks.some(d=>d.id===selected))selected=decks[0]?.id||'';
    const hero=el('header','arena-hero'),heading=el('div');heading.append(el('h1','','Arena'),el('p','arena-subtitle','Allenamento e duelli online'));const nav=el('div','arena-actions');nav.append(button('Mazzi',api.back),button('Laboratorio',api.lab));hero.append(heading,nav);root.append(hero);
    if(mode==='duel'){renderDuel(root,decks,api);return}
    if(mode==='play'){const host=el('div','front-game');root.append(host);Frontiere.render(host);return}
    if(mode==='online'){const host=el('div','front-game');root.append(host);FrontiereOnline.render(host);return}
    const panel=el('section','arena-panel'),deckPicker=selectField('Mazzo attivo',decks.length?decks.map(d=>[d.id,d.name]):[['','Nessun mazzo']],selected),deck=decks.find(d=>d.id===selected),notice=el('p','arena-status');notice.setAttribute('role','status');deckPicker.input.onchange=()=>{selected=deckPicker.input.value;render(root,decks,api)};
    const row=el('div','arena-deck');row.append(deckPicker.field);if(deck){const s=api.sections(deck);row.append(el('span','arena-count',`${s.main.length} Main · ${s.extra.length} Extra · ${s.side.length} Side`),button('Apri mazzo',()=>api.open(deck)))}else row.append(button('Crea o importa un mazzo',api.back));panel.append(row);
    const cards=el('div','arena-clients');
    function tile(name,desc){const box=el('article','arena-client');box.append(el('h3','',name),el('p','',desc));cards.append(box);return box}
    const omega=tile('YGO Omega','Apri il mazzo nel deck builder esterno.');const launch=button('Apri in Omega ↗',()=>{try{window.open(omegaURL(api.encode(api.sections(deck))),'_blank','noopener,noreferrer')}catch(e){notice.textContent=e.message}},'secondary arena-primary');launch.disabled=!deck||!deck.cards.length;omega.append(launch,link('Scarica il client ↗','https://omega.duelistsunite.org/download'));
    const edo=tile('EDOPro','Scarica il file .ydk e importalo nel client.');const exp=button('Esporta YDK',()=>api.exportYdk(deck),'secondary arena-primary');exp.disabled=!deck||!deck.cards.length;edo.append(exp,link('Scarica EDOPro ↗','https://projectignis.github.io/download.html'));
    const master=tile('Master Duel','Gioco ufficiale. Ricostruzione del mazzo nel client.');master.append(link('Apri sito ufficiale ↗','https://www.yugioh-card.com/en/products/master_duel/'));
    const book=tile('Duelingbook','Duelli dal browser. Prepara il mazzo nel sito esterno.');book.append(link('Gioca nel browser ↗','https://www.duelingbook.com/'));
    panel.append(cards,notice);root.append(panel);
    const log=el('section','arena-panel'),logHead=el('div','arena-section-head');logHead.append(el('h2','','Registro partite'),el('small','','Solo su questo dispositivo · risultati manuali'));log.append(logHead);
    const form=el('div','arena-log-form'),clientField=selectField('Dove hai giocato',Object.entries(clients),client),resultField=selectField('Esito',Object.entries(outcomes),'win');clientField.input.onchange=()=>{client=clientField.input.value};const add=button('Registra partita',()=>{try{const e={id:globalThis.crypto?.randomUUID?.()||String(Date.now())+'-'+Math.random(),deck:deck.id,name:deck.name,client:clientField.input.value,result:resultField.input.value,date:Date.now()};save([e,...read()]);render(root,decks,api)}catch(e){noticeLog.textContent='Impossibile salvare: '+e.message}},'secondary arena-primary');add.disabled=!deck;form.append(clientField.field,resultField.field,add);const noticeLog=el('p','arena-status');noticeLog.setAttribute('role','status');log.append(form,noticeLog);
    const all=read(),known=new Map(decks.map(d=>[d.id,d.name]));for(const e of all)if(!known.has(e.deck))known.set(e.deck,e.name);if(filter&&!known.has(filter))filter='';const f=selectField('Filtra storico',[['','Tutti i mazzi'],...known],filter);f.input.onchange=()=>{filter=f.input.value;render(root,decks,api)};const filtered=all.filter(e=>!filter||e.deck===filter),s=stats(filtered),toolbar=el('div','arena-section-head');toolbar.append(f.field);const exportBtn=button('Esporta registro JSON',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({format:'arena-journal-v1',matches:filtered},null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='duello-teca-partite.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});exportBtn.disabled=!filtered.length;toolbar.append(exportBtn);log.append(toolbar);
    const metrics=el('div','arena-metrics');for(const [label,value] of [['Partite',s.total],['Vittorie',s.win],['Sconfitte',s.loss],['Pareggi',s.draw],['% vittorie (esclusi pari)',s.rate===null?'—':s.rate+'%']]){const m=el('div');m.append(el('strong','',String(value)),el('small','',label));metrics.append(m)}log.append(metrics);
    const list=el('div','arena-history');if(!filtered.length)list.append(el('p','arena-empty','Nessuna partita registrata.'));for(const e of filtered.slice(0,100)){const r=el('div','arena-match'),detail=el('div');detail.append(el('strong','',e.name),el('small','',clients[e.client]+' · '+new Date(e.date).toLocaleString('it-IT',{dateStyle:'short',timeStyle:'short'})));const result=el('span','arena-result '+e.result,outcomes[e.result]);const del=button('Elimina',()=>{if(!confirm('Eliminare questa partita dal registro?'))return;try{save(read().filter(x=>x.id!==e.id));render(root,decks,api)}catch(err){noticeLog.textContent=err.message}});r.append(detail,result,del);list.append(r)}if(filtered.length>100)list.append(el('p','arena-empty','Mostrate le ultime 100 partite; il file JSON contiene tutte quelle filtrate.'));log.append(list);root.append(log);
  }
  return {render,stats,omegaURL,read,leaveFocus};
})();
