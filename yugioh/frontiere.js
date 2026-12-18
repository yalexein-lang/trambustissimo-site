/* Frontiere — original territorial card strategy game. No external card assets. */
const Frontiere=(()=>{
  const ROUNDS=6, ENERGY=4, MAX_HAND=7, DECK_SIZE=20, COPY_LIMIT=4;
  const storageKeys={decks:'frontiere-decks-v1',game:'frontiere-match-v1',history:'frontiere-results-v1'};
  const regions=['Arcipelago','Osservatorio','Faglia'];
  const cards={
    scout:{name:'Ricognizione',cost:1,kind:'presence',value:2,mark:'◈',text:'+2 presenza in una regione.'},
    beacon:{name:'Faro orbitale',cost:2,kind:'presence',value:4,mark:'✦',text:'+4 presenza in una regione.'},
    convoy:{name:'Convoglio',cost:3,kind:'presence',value:7,mark:'▰',text:'+7 presenza in una regione.'},
    pulse:{name:'Impulso',cost:2,kind:'pressure',value:4,mark:'≋',text:'−4 presenza avversaria in una regione.'},
    relay:{name:'Rete di scambio',cost:2,kind:'spread',value:2,mark:'⟁',text:'+2 presenza in tutte le regioni.'},
    anchor:{name:'Ancoraggio',cost:1,kind:'shield',value:3,mark:'⬡',text:'+3 protezione contro la prossima riduzione in una regione.'},
    surge:{name:'Risonanza',cost:3,kind:'swing',value:3,mark:'◉',text:'+3 presenza propria e −3 avversaria in una regione.'},
    archive:{name:'Archivio mobile',cost:1,kind:'draw',value:2,mark:'✣',text:'Pesca 2 carte. Nessun bersaglio.'},
    citadel:{name:'Cittadella solare',cost:3,kind:'fortify',value:4,mark:'▣',text:'+4 presenza e +3 protezione in una regione.'},
    breach:{name:'Varco',cost:1,kind:'breach',value:1,mark:'⟐',text:'Rimuovi la protezione avversaria e −1 presenza.'},
    signal:{name:'Segnale diffuso',cost:2,kind:'signal',value:1,mark:'✺',text:'+1 presenza in tutte le regioni e pesca 1 carta.'}
  };
  const decklist=['scout','scout','scout','beacon','beacon','beacon','convoy','convoy','pulse','pulse','pulse','relay','relay','anchor','anchor','surge','surge','archive','archive','archive'];
  const presets=[
    {id:'balanced',name:'Equilibrio',cards:decklist},
    {id:'offense',name:'Espansione',cards:expand({scout:4,beacon:4,convoy:4,pulse:2,relay:3,surge:2,archive:1})},
    {id:'defense',name:'Bastione',cards:expand({scout:2,beacon:3,pulse:2,anchor:4,citadel:4,breach:2,signal:3})}
  ];
  let game=null, selection=-1, difficulty='strategic', playMode='bot', concealed=false, initialized=false, storageWarning='', custom=[], deckA='balanced',deckB='balanced',editor=null;
  function expand(counts){return Object.entries(counts).flatMap(([id,n])=>Array.from({length:n},()=>id))}
  function countDeck(list){const counts={};for(const id of list)counts[id]=(counts[id]||0)+1;return counts}
  function deckValid(list){return Array.isArray(list)&&list.length===DECK_SIZE&&list.every(id=>typeof id==='string'&&Object.hasOwn(cards,id))&&Object.values(countDeck(list)).every(n=>n<=COPY_LIMIT)}
  function allDecks(){return [...presets,...custom]}
  function getDeck(id){return allDecks().find(d=>d.id===id)||presets[0]}
  function uid(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}
  function readLocal(key,fallback){try{const raw=localStorage.getItem(key);return raw===null?fallback:JSON.parse(raw)}catch{storageWarning='Archivio locale non leggibile. Le partite restano giocabili.';return fallback}}
  function writeLocal(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{storageWarning='Salvataggio locale non riuscito: non chiudere la pagina se vuoi conservare la partita.';return false}}
  function validState(s){
    const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max, vec=(v,max)=>Array.isArray(v)&&v.length===3&&v.every(n=>int(n,max));
    if(!s||!['bot','local'].includes(s.mode)||!['easy','strategic'].includes(s.level)||typeof s.id!=='string'||!int(s.round,ROUNDS)||s.round<1||!int(s.active,1)||!int(s.first,1)||typeof s.done!=='boolean'||(s.done?![-1,0,1].includes(s.winner)||s.round!==ROUNDS:s.winner!==null)||!Array.isArray(s.passed)||s.passed.length!==2||!s.passed.every(x=>typeof x==='boolean')||(!s.done&&s.passed[s.active]))return false;
    if(!Array.isArray(s.players)||s.players.length!==2||!s.players.every(p=>p&&Array.isArray(p.deck)&&Array.isArray(p.hand)&&p.hand.length<=MAX_HAND&&p.deck.length+p.hand.length<=DECK_SIZE&&[...p.deck,...p.hand].every(id=>typeof id==='string'&&Object.hasOwn(cards,id))&&Object.values(countDeck([...p.deck,...p.hand])).every(n=>n<=COPY_LIMIT)&&vec(p.power,200)&&vec(p.shield,100)&&int(p.energy,ENERGY)&&int(p.score,ROUNDS*3)))return false;
    if(!Array.isArray(s.deckNames)||s.deckNames.length!==2||!s.deckNames.every(n=>typeof n==='string'&&n.length<=60)||!Array.isArray(s.deckIds)||s.deckIds.length!==2||!s.deckIds.every(id=>typeof id==='string')||!Array.isArray(s.startDecks)||s.startDecks.length!==2||!s.startDecks.every(deckValid)||!Array.isArray(s.log)||s.log.length>30||!s.log.every(x=>typeof x==='string'&&x.length<300)||!Array.isArray(s.history)||s.history.length!==(s.done?ROUNDS:s.round-1))return false;
    const scores=[0,0];for(let i=0;i<s.history.length;i++){const h=s.history[i];if(!h||h.round!==i+1||!Array.isArray(h.points)||h.points.length!==2||!h.points.every(n=>int(n,3))||!Array.isArray(h.owners)||h.owners.length!==3||!h.owners.every(o=>[-1,0,1].includes(o))||h.points.some((p,j)=>p!==h.owners.filter(o=>o===j).length))return false;h.points.forEach((p,j)=>scores[j]+=p)}
    return scores.every((v,i)=>v===s.players[i].score)&&(!s.done||s.winner===(scores[0]===scores[1]?-1:scores[0]>scores[1]?0:1));
  }
  function loadResults(){const rows=readLocal(storageKeys.history,[]);return Array.isArray(rows)?rows.filter(r=>r&&typeof r.id==='string'&&typeof r.date==='number'&&Number.isFinite(r.date)&&['bot','local'].includes(r.mode)&&['easy','strategic'].includes(r.level)&&Array.isArray(r.names)&&r.names.length===2&&r.names.every(n=>typeof n==='string')&&Array.isArray(r.score)&&r.score.length===2&&r.score.every(n=>Number.isInteger(n)&&n>=0&&n<=18)&&[-1,0,1].includes(r.winner)):[]}
  function persist(){if(!game)return;writeLocal(storageKeys.game,game);if(game.done){const results=loadResults();if(!results.some(r=>r.id===game.id))writeLocal(storageKeys.history,[{id:game.id,date:Date.now(),mode:game.mode,level:game.level,names:game.deckNames,score:game.players.map(p=>p.score),winner:game.winner},...results])}}
  function initialize(){if(initialized)return;initialized=true;const savedDecks=readLocal(storageKeys.decks,[]);if(Array.isArray(savedDecks)){const seen=new Set(presets.map(d=>d.id));custom=savedDecks.filter(d=>{if(!d||typeof d.id!=='string'||seen.has(d.id)||typeof d.name!=='string'||!d.name.trim()||d.name.length>60||!deckValid(d.cards))return false;seen.add(d.id);return true})}const saved=readLocal(storageKeys.game,null);if(validState(saved)){game=saved;playMode=saved.mode;difficulty=saved.level;deckA=saved.deckIds[0];deckB=saved.deckIds[1];concealed=saved.mode==='local'&&!saved.done;advance(game);persist()}else if(saved!==null)storageWarning='La partita precedente non è compatibile o è danneggiata.'}
  const shuffle=(a,rng)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  function draw(p,n){while(n--&&p.hand.length<MAX_HAND&&p.deck.length)p.hand.push(p.deck.pop())}
  function player(rng,list){const p={deck:shuffle(list,rng),hand:[],power:[0,0,0],shield:[0,0,0],energy:ENERGY,score:0};draw(p,5);return p}
  function create(mode='bot',level='strategic',rng=Math.random,decks=[presets[0],presets[0]]){if(!decks.every(d=>deckValid(d.cards)))throw Error('Mazzo non valido');return {id:uid(),mode,level,round:1,active:0,first:0,passed:[false,false],deckNames:decks.map(d=>d.name),deckIds:decks.map(d=>d.id),startDecks:decks.map(d=>d.cards.slice()),players:decks.map(d=>player(rng,d.cards)),done:false,winner:null,history:[],log:['Primo round: scegli una carta.']}}
  function damage(p,i,n){const blocked=Math.min(p.shield[i],n);p.shield[i]-=blocked;p.power[i]=Math.max(0,p.power[i]-(n-blocked))}
  function targeted(c){return !['spread','draw','signal'].includes(c.kind)}
  function valid(s,who,index,region){if(s.done||s.active!==who||s.passed[who]||!Number.isInteger(index))return false;const p=s.players[who],c=cards[p.hand[index]];return !!c&&p.energy>=c.cost&&(!targeted(c)||(Number.isInteger(region)&&region>=0&&region<3))}
  function note(s,text){s.log.push(text);if(s.log.length>30)s.log.shift()}
  function apply(s,who,index,region){
    if(!valid(s,who,index,region))return false;
    const p=s.players[who],q=s.players[1-who],id=p.hand.splice(index,1)[0],c=cards[id];p.energy-=c.cost;
    if(c.kind==='presence')p.power[region]+=c.value;
    if(c.kind==='pressure')damage(q,region,c.value);
    if(c.kind==='spread')p.power=p.power.map(n=>n+c.value);
    if(c.kind==='shield')p.shield[region]+=c.value;
    if(c.kind==='swing'){p.power[region]+=c.value;damage(q,region,c.value)}
    if(c.kind==='draw')draw(p,c.value);
    if(c.kind==='fortify'){p.power[region]+=c.value;p.shield[region]+=3}
    if(c.kind==='breach'){q.shield[region]=0;damage(q,region,c.value)}
    if(c.kind==='signal'){p.power=p.power.map(n=>n+c.value);draw(p,1)}
    note(s,(who===0?'Giocatore A':s.mode==='bot'?'Avversario':'Giocatore B')+' · '+c.name+(targeted(c)?' → '+regions[region]:''));
    return true;
  }
  function pass(s,who){
    if(s.done||s.active!==who||s.passed[who])return false;s.passed[who]=true;
    if(!s.passed[1-who]){s.active=1-who;return true}
    const points=[0,0],owners=[];
    for(let i=0;i<3;i++){const a=s.players[0].power[i],b=s.players[1].power[i],win=a===b?-1:a>b?0:1;owners.push(win);if(win>=0)points[win]++}
    s.players.forEach((p,i)=>{p.score+=points[i]});s.history.push({round:s.round,points,owners});
    note(s,'Round '+s.round+' · '+points.join(' : '));
    if(s.round===ROUNDS){s.done=true;const [a,b]=s.players.map(p=>p.score);s.winner=a===b?-1:a>b?0:1;return true}
    s.round++;s.first=1-s.first;s.active=s.first;s.passed=[false,false];
    for(const p of s.players){p.energy=ENERGY;p.power=p.power.map(n=>Math.max(0,n-2));p.shield=[0,0,0];draw(p,2)}
    return true;
  }
  function actions(s,who){return s.players[who].hand.flatMap((id,i)=>(targeted(cards[id])?[0,1,2]:[-1]).filter(r=>valid(s,who,i,r)).map(r=>[i,r]))}
  function evaluate(s,who,move){
    const p=s.players[who],q=s.players[1-who],c=cards[p.hand[move[0]]],r=move[1],before=p.power.map((v,i)=>v-q.power[i]),after=before.slice();
    if(c.kind==='presence')after[r]+=c.value;
    if(c.kind==='pressure')after[r]+=Math.min(q.power[r],Math.max(0,c.value-q.shield[r]));
    if(c.kind==='spread')for(let i=0;i<3;i++)after[i]+=c.value;
    if(c.kind==='swing')after[r]+=c.value+Math.min(q.power[r],Math.max(0,c.value-q.shield[r]));
    if(c.kind==='fortify')after[r]+=c.value;
    if(c.kind==='breach')after[r]+=Math.min(q.power[r],c.value);
    if(c.kind==='signal')for(let i=0;i<3;i++)after[i]+=c.value;
    const utility=d=>d>0?6+Math.min(d,8)*.35:d===0?2:Math.max(-2,d*.15);
    let score=after.reduce((sum,d,i)=>sum+utility(d)-utility(before[i]),0);
    if(c.kind==='shield')score=p.power[r]>0&&before[r]>=0&&before[r]<5?1.8:0;
    if(c.kind==='draw')score=Math.min(2,p.deck.length,MAX_HAND-p.hand.length+1)*1.3;
    if(c.kind==='fortify')score+=before[r]+c.value>0?1:0;
    if(c.kind==='breach')score+=Math.min(3,q.shield[r])*.45;
    if(c.kind==='signal')score+=p.deck.length?1:0;
    return score/c.cost;
  }
  function botTurn(s,rng=Math.random){if(s.mode!=='bot'||s.active!==1||s.done)return;let guard=0;while(guard++<8){const opts=actions(s,1);if(!opts.length)break;const ranked=opts.map(m=>({m,v:evaluate(s,1,m)})).sort((a,b)=>b.v-a.v);const best=s.level==='easy'?ranked[Math.floor(rng()*ranked.length)]:ranked[0];if(s.level!=='easy'&&best.v<=0)break;if(!apply(s,1,...best.m))break}pass(s,1)}
  function advance(s){let guard=0;while(!s.done&&s.mode==='bot'&&s.active===1&&guard++<3)botTurn(s)}
  const el=(tag,cls='',str='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(str!=='' )n.textContent=String(str);return n};
  const btn=(str,fn,cls='secondary')=>{const b=el('button',cls,str);b.type='button';b.onclick=fn;return b};
  function opt(label,values,current,onChange){const l=el('label','front-field'),s=el('select');l.append(el('span','',label),s);for(const [v,t] of values){const o=el('option','',t);o.value=v;s.append(o)}s.value=current;s.onchange=()=>onChange(s.value);return l}
  function rules(){const d=el('details','front-rules');d.append(el('summary','','Come si gioca'),el('p','','Controlla tre regioni per sei round. Ogni round hai 4 energia e puoi giocare carte fino a esaurirla, poi passa. Chi ha più presenza in una regione ottiene un punto; in caso di parità nessuno segna. Dopo ogni round entrambe le fazioni perdono 2 presenza per regione, le protezioni si azzerano e si pescano 2 carte. Il primo giocatore si alterna. Vince chi ha più punti dopo sei round.'));return d}
  function start(root,replay=false){const decks=replay&&game?game.startDecks.map((list,i)=>({id:game.deckIds[i],name:game.deckNames[i],cards:list})):[getDeck(deckA),getDeck(deckB)];game=create(playMode,difficulty,Math.random,decks);selection=-1;concealed=false;persist();render(root)}
  function abandon(root){game=null;selection=-1;concealed=false;try{localStorage.removeItem(storageKeys.game)}catch{storageWarning='Impossibile rimuovere il salvataggio locale.'}render(root)}
  function deckEditor(root){
    const panel=el('section','front-deckeditor');panel.append(el('h3','','Mazzi di Frontiere'));
    const bar=el('div','front-editbar');bar.append(btn('Nuovo mazzo',()=>{editor={id:uid(),name:'',counts:countDeck(decklist),fresh:true};render(root)}));for(const d of custom){const b=btn(d.name,()=>{editor={id:d.id,name:d.name,counts:countDeck(d.cards),fresh:false};render(root)});if(editor?.id===d.id)b.setAttribute('aria-pressed','true');bar.append(b)}panel.append(bar);
    if(!editor){panel.append(el('p','front-muted','Crea un mazzo di 20 carte, massimo 4 copie per carta. Puoi usarlo contro il computer o in due.'));return panel}
    const e=editor, total=()=>Object.values(e.counts).reduce((a,b)=>a+b,0), name=el('input');name.type='text';name.maxLength=60;name.placeholder='Nome del mazzo';name.value=e.name;name.setAttribute('aria-label','Nome del mazzo');name.oninput=()=>{e.name=name.value;update()};
    const info=el('div','front-editinfo'), error=el('p','front-muted'), controls=el('div','front-editbar'), list=el('div','front-pool'), rows=[];
    const saveBtn=btn('Salva mazzo',()=>{const d={id:e.id,name:e.name.trim(),cards:expand(e.counts)};if(!d.name||!deckValid(d.cards))return;const next=[...custom.filter(d=>d.id!==e.id),d];if(writeLocal(storageKeys.decks,next)){custom=next;deckA=d.id;editor=null;render(root)}else error.textContent=storageWarning},'front-primary');
    controls.append(saveBtn,btn('Annulla',()=>{editor=null;render(root)}));if(!e.fresh)controls.append(btn('Elimina',()=>{if(!confirm('Eliminare il mazzo '+e.name+'?'))return;const next=custom.filter(d=>d.id!==e.id);if(writeLocal(storageKeys.decks,next)){custom=next;if(deckA===e.id)deckA='balanced';if(deckB===e.id)deckB='balanced';editor=null;render(root)}else error.textContent=storageWarning}));
    function update(){const n=total(),cost=Object.entries(e.counts).reduce((sum,[id,q])=>sum+cards[id].cost*q,0);info.textContent=n+' / '+DECK_SIZE+' carte · Energia media '+(n?(cost/n).toFixed(1):'—');saveBtn.disabled=n!==DECK_SIZE||!e.name.trim();for(const r of rows){const q=e.counts[r.id]||0;r.num.textContent=q;r.minus.disabled=q===0;r.plus.disabled=q>=COPY_LIMIT||n>=DECK_SIZE}}
    for(const [id,c] of Object.entries(cards)){const row=el('div','front-pool-row'),copy=el('div'),num=el('strong','front-quantity');copy.append(el('strong','',c.name+' · '+c.cost+' energia'),el('small','',c.text));const minus=btn('−',()=>{e.counts[id]=Math.max(0,(e.counts[id]||0)-1);update()}),plus=btn('+',()=>{e.counts[id]=Math.min(COPY_LIMIT,(e.counts[id]||0)+1);update()});minus.setAttribute('aria-label','Rimuovi '+c.name);plus.setAttribute('aria-label','Aggiungi '+c.name);row.append(copy,minus,num,plus);list.append(row);rows.push({id,num,minus,plus})}
    const quick=el('div','front-editbar');for(const d of presets)quick.append(btn(d.name,()=>{e.counts=countDeck(d.cards);update()}));quick.append(btn('Svuota',()=>{e.counts={};update()}));
    panel.append(name,info,quick,list,controls,error);update();return panel;
  }
  function resultsPanel(){const data=loadResults(),panel=el('details','front-rules');panel.append(el('summary','','Storico locale · '+data.length+' partite'));const bot=data.filter(r=>r.mode==='bot'),wins=bot.filter(r=>r.winner===0).length,loss=bot.filter(r=>r.winner===1).length;panel.append(el('p','',wins+' vittorie · '+loss+' sconfitte · '+(bot.length-wins-loss)+' pareggi contro il computer'));for(const r of data.slice(0,12)){const row=el('div','front-resultrow');row.append(el('span','',r.names.join(' / ')+' · '+r.score.join(' : ')),el('small','',new Date(r.date).toLocaleDateString('it-IT')+' · '+(r.mode==='bot'?'Computer':'Due giocatori')));panel.append(row)}return panel}
  function render(root){
    initialize();root.replaceChildren();if(storageWarning)root.append(el('p','front-warning',storageWarning));
    if(!game){const intro=el('section','front-intro'),copy=el('div');copy.append(el('h2','','Frontiere'),el('p','','Strategia territoriale con carte originali. Conquista tre regioni in sei round.'));const opts=el('div','front-options');opts.append(opt('Modalità',[['bot','Contro il computer'],['local','Due giocatori · stesso dispositivo']],playMode,v=>{playMode=v;render(root)}));if(playMode==='bot')opts.append(opt('Avversario',[['easy','Esploratore · facile'],['strategic','Stratega · tattico']],difficulty,v=>difficulty=v));const choices=allDecks().map(d=>[d.id,d.name]);deckA=getDeck(deckA).id;deckB=getDeck(deckB).id;opts.append(opt('Mazzo giocatore A',choices,deckA,v=>deckA=v),opt(playMode==='bot'?'Mazzo computer':'Mazzo giocatore B',choices,deckB,v=>deckB=v),btn('Inizia partita',()=>start(root),'front-primary'));intro.append(copy,opts,rules());root.append(intro,deckEditor(root),resultsPanel());return}
    const s=game,p=s.players[s.active],local=s.mode==='local', names=['Giocatore A',local?'Giocatore B':'Computer'];
    const header=el('div','front-top'),label=el('div');label.append(el('h2','','Frontiere'),el('small','','Round '+s.round+' / '+ROUNDS+' · '+(local?'Due giocatori':s.level==='easy'?'Esploratore':'Stratega')+' · salvataggio locale'));header.append(label,btn('Nuova partita',()=>{if(s.done||confirm('Abbandonare questa partita?'))abandon(root)}));root.append(header);
    const score=el('div','front-score');for(let i=0;i<2;i++){const team=el('div','front-team team-'+i);team.append(el('span','',names[i]),el('strong','',s.players[i].score+' pt'),el('small','',s.deckNames[i]+' · '+s.players[i].deck.length+' nel mazzo · '+s.players[i].hand.length+' in mano'));score.append(team)}root.append(score);
    if(concealed&&!s.done){const cover=el('div','front-pass');cover.append(el('h3','','Passa il dispositivo a '+names[s.active]),el('p','','La mano dell’altro giocatore è nascosta.'),btn('Mostra la mia mano',()=>{concealed=false;render(root)},'front-primary'));root.append(cover);return}
    const board=el('div','front-board');
    const c=cards[p.hand[selection]],canTarget=!s.done&&c&&targeted(c)&&valid(s,s.active,selection,0);
    for(let i=0;i<3;i++){
      const zone=el('button','front-region'+(canTarget?' is-target':''));zone.type='button';zone.disabled=!canTarget;zone.title=canTarget?'Gioca '+c.name+' in '+regions[i]:regions[i];zone.append(el('span','front-region-name',regions[i]));
      for(const who of [1,0]){const row=el('div','front-presence team-'+who),bar=el('span','front-bar');bar.style.width=Math.min(100,s.players[who].power[i]*7)+'%';row.append(bar,el('strong','',s.players[who].power[i]),el('span','front-protect',s.players[who].shield[i]?'◇ '+s.players[who].shield[i]:''));zone.append(row)}
      const a=s.players[0].power[i],b=s.players[1].power[i];zone.append(el('small','front-owner',a===b?'Contesa':names[a>b?0:1]+' in vantaggio'));zone.onclick=()=>{if(apply(s,s.active,selection,i)){selection=-1;persist();render(root)}};board.append(zone)
    }root.append(board);
    if(s.history.length){const last=s.history[s.history.length-1],recap=el('div','front-recap');recap.append(el('strong','','Round '+last.round+' · '+last.points.join(' : ')),el('span','',last.owners.map((owner,i)=>regions[i]+': '+(owner===-1?'pari':names[owner])).join(' · ')));root.append(recap)}
    if(s.mode==='bot'&&!s.done){const moves=s.log.slice(-6).filter(line=>line.startsWith('Avversario ·'));if(moves.length)root.append(el('p','front-recent','Ultime mosse del computer: '+moves.map(line=>line.slice('Avversario · '.length)).join(' / ')))}
    if(s.done){const result=el('section','front-result');result.append(el('h3','',s.winner===-1?'Pareggio':local?names[s.winner]+' vince':s.winner===0?'Vittoria!':'Sconfitta'),el('p','',s.players.map((p,i)=>names[i]+': '+p.score).join(' · ')),btn('Rigioca',()=>start(root,true),'front-primary'));root.append(result,resultsPanel())}
    else {
      const toolbar=el('div','front-turn'),turn=el('div');turn.append(el('strong','',names[s.active]+' · '+p.energy+' / '+ENERGY+' energia'),el('small','',c?targeted(c)?'Scegli una regione.':'Conferma la carta.':'Scegli una carta dalla mano.'));toolbar.append(turn);
      if(c&&!targeted(c)){const use=btn('Gioca '+c.name,()=>{if(apply(s,s.active,selection,-1)){selection=-1;persist();render(root)}},'front-primary');use.disabled=!valid(s,s.active,selection,-1);toolbar.append(use)}
      toolbar.append(btn('Passa turno',()=>{selection=-1;const before=s.active;pass(s,before);if(local&&!s.done&&s.active!==before)concealed=true;advance(s);persist();render(root)},'front-primary'));root.append(toolbar);
      const hand=el('div','front-hand');if(!p.hand.length)hand.append(el('p','front-muted','Mano vuota. Passa il turno.'));
      p.hand.forEach((id,i)=>{const card=cards[id],b=el('button','front-card kind-'+card.kind+(i===selection?' picked':''));b.type='button';b.disabled=card.cost>p.energy;b.setAttribute('aria-pressed',String(i===selection));const title=el('div','front-cardtitle');title.append(el('span','front-cost',card.cost),el('strong','',card.name));b.append(title,el('span','front-art',card.mark),el('span','front-cardtext',card.text));b.onclick=()=>{selection=selection===i?-1:i;render(root)};hand.append(b)});root.append(hand)
    }
    const history=el('details','front-rules');history.append(el('summary','','Cronologia · '+s.history.length+' round'));for(const h of s.history)history.append(el('p','', 'Round '+h.round+': '+h.points.join(' – ')));for(const line of s.log.slice(-10).reverse())history.append(el('p','front-muted',line));root.append(history,rules());
  }
  function listDecks(){initialize();return allDecks().map(d=>({id:d.id,name:d.name,cards:d.cards.slice()}))}
  return {render,create,apply,pass,valid,actions,botTurn,advance,cards,decklist,presets,deckValid,validState,listDecks};
})();
// Shared by the browser and the server; DOM methods are only called in the browser.
globalThis.Frontiere=Frontiere;
