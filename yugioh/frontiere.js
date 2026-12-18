/* Frontiere — original territorial card strategy game. No external card assets. */
const Frontiere=(()=>{
  const ROUNDS=6, ENERGY=4, MAX_HAND=7;
  const regions=['Arcipelago','Osservatorio','Faglia'];
  const cards={
    scout:{name:'Ricognizione',cost:1,kind:'presence',value:2,mark:'◈',text:'+2 presenza in una regione.'},
    beacon:{name:'Faro orbitale',cost:2,kind:'presence',value:4,mark:'✦',text:'+4 presenza in una regione.'},
    convoy:{name:'Convoglio',cost:3,kind:'presence',value:7,mark:'▰',text:'+7 presenza in una regione.'},
    pulse:{name:'Impulso',cost:2,kind:'pressure',value:4,mark:'≋',text:'−4 presenza avversaria in una regione.'},
    relay:{name:'Rete di scambio',cost:2,kind:'spread',value:2,mark:'⟁',text:'+2 presenza in tutte le regioni.'},
    anchor:{name:'Ancoraggio',cost:1,kind:'shield',value:3,mark:'⬡',text:'+3 protezione contro la prossima riduzione in una regione.'},
    surge:{name:'Risonanza',cost:3,kind:'swing',value:3,mark:'◉',text:'+3 presenza propria e −3 avversaria in una regione.'},
    archive:{name:'Archivio mobile',cost:1,kind:'draw',value:2,mark:'✣',text:'Pesca 2 carte. Nessun bersaglio.'}
  };
  const decklist=['scout','scout','scout','beacon','beacon','beacon','convoy','convoy','pulse','pulse','pulse','relay','relay','anchor','anchor','surge','surge','archive','archive','archive'];
  let game=null, selection=-1, difficulty='strategic', playMode='bot', concealed=false;
  const shuffle=(a,rng)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  function draw(p,n){while(n--&&p.hand.length<MAX_HAND&&p.deck.length)p.hand.push(p.deck.pop())}
  function player(rng){const p={deck:shuffle(decklist,rng),hand:[],power:[0,0,0],shield:[0,0,0],energy:ENERGY,score:0};draw(p,5);return p}
  function create(mode='bot',level='strategic',rng=Math.random){return {mode,level,round:1,active:0,first:0,passed:[false,false],players:[player(rng),player(rng)],done:false,winner:null,history:[],log:['Primo round: scegli una carta.']}}
  function damage(p,i,n){const blocked=Math.min(p.shield[i],n);p.shield[i]-=blocked;p.power[i]=Math.max(0,p.power[i]-(n-blocked))}
  function targeted(c){return !['spread','draw'].includes(c.kind)}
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
    const utility=d=>d>0?6+Math.min(d,8)*.35:d===0?2:Math.max(-2,d*.15);
    let score=after.reduce((sum,d,i)=>sum+utility(d)-utility(before[i]),0);
    if(c.kind==='shield')score=p.power[r]>0&&before[r]>=0&&before[r]<5?1.8:0;
    if(c.kind==='draw')score=Math.min(2,p.deck.length,MAX_HAND-p.hand.length+1)*1.3;
    return score/c.cost;
  }
  function botTurn(s,rng=Math.random){if(s.mode!=='bot'||s.active!==1||s.done)return;let guard=0;while(guard++<8){const opts=actions(s,1);if(!opts.length)break;const ranked=opts.map(m=>({m,v:evaluate(s,1,m)})).sort((a,b)=>b.v-a.v);const best=s.level==='easy'?ranked[Math.floor(rng()*ranked.length)]:ranked[0];if(s.level!=='easy'&&best.v<=0)break;if(!apply(s,1,...best.m))break}pass(s,1)}
  function advance(s){let guard=0;while(!s.done&&s.mode==='bot'&&s.active===1&&guard++<3)botTurn(s)}
  const el=(tag,cls='',str='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(str!=='' )n.textContent=String(str);return n};
  const btn=(str,fn,cls='secondary')=>{const b=el('button',cls,str);b.type='button';b.onclick=fn;return b};
  function opt(label,values,current,onChange){const l=el('label','front-field'),s=el('select');l.append(el('span','',label),s);for(const [v,t] of values){const o=el('option','',t);o.value=v;s.append(o)}s.value=current;s.onchange=()=>onChange(s.value);return l}
  function rules(){const d=el('details','front-rules');d.append(el('summary','','Come si gioca'),el('p','','Controlla tre regioni per sei round. Ogni round hai 4 energia e puoi giocare carte fino a esaurirla, poi passa. Chi ha più presenza in una regione ottiene un punto; in caso di parità nessuno segna. Dopo ogni round entrambe le fazioni perdono 2 presenza per regione, le protezioni si azzerano e si pescano 2 carte. Il primo giocatore si alterna. Vince chi ha più punti dopo sei round.'));return d}
  function start(root){game=create(playMode,difficulty);selection=-1;concealed=false;render(root)}
  function render(root){
    root.replaceChildren();
    if(!game){const intro=el('section','front-intro'),copy=el('div');copy.append(el('h2','','Frontiere'),el('p','','Strategia territoriale con carte originali. Conquista tre regioni, gestisci l’energia e accumula punti in sei round.'));const opts=el('div','front-options');opts.append(opt('Modalità',[['bot','Contro il computer'],['local','Due giocatori · stesso dispositivo']],playMode,v=>{playMode=v;render(root)}));if(playMode==='bot')opts.append(opt('Avversario',[['easy','Esploratore · facile'],['strategic','Stratega · tattico']],difficulty,v=>difficulty=v));opts.append(btn('Inizia partita',()=>start(root),'front-primary'));intro.append(copy,opts,rules());root.append(intro);return}
    const s=game,p=s.players[s.active],local=s.mode==='local', names=['Giocatore A',local?'Giocatore B':'Computer'];
    const header=el('div','front-top'),label=el('div');label.append(el('h2','','Frontiere'),el('small','','Round '+s.round+' / '+ROUNDS+' · '+(local?'Due giocatori':s.level==='easy'?'Esploratore':'Stratega')));header.append(label,btn('Nuova partita',()=>{if(s.done||confirm('Abbandonare questa partita?')){game=null;selection=-1;concealed=false;render(root)}}));root.append(header);
    const score=el('div','front-score');for(let i=0;i<2;i++){const team=el('div','front-team team-'+i);team.append(el('span','',names[i]),el('strong','',s.players[i].score+' pt'),el('small','',s.players[i].deck.length+' nel mazzo · '+s.players[i].hand.length+' in mano'));score.append(team)}root.append(score);
    if(concealed&&!s.done){const cover=el('div','front-pass');cover.append(el('h3','','Passa il dispositivo a '+names[s.active]),el('p','','La mano dell’altro giocatore è nascosta.'),btn('Mostra la mia mano',()=>{concealed=false;render(root)},'front-primary'));root.append(cover);return}
    const board=el('div','front-board');
    const c=cards[p.hand[selection]],canTarget=!s.done&&c&&targeted(c)&&valid(s,s.active,selection,0);
    for(let i=0;i<3;i++){
      const zone=el('button','front-region'+(canTarget?' is-target':''));zone.type='button';zone.disabled=!canTarget;zone.title=canTarget?'Gioca '+c.name+' in '+regions[i]:regions[i];zone.append(el('span','front-region-name',regions[i]));
      for(const who of [1,0]){const row=el('div','front-presence team-'+who),bar=el('span','front-bar');bar.style.width=Math.min(100,s.players[who].power[i]*7)+'%';row.append(bar,el('strong','',s.players[who].power[i]),el('span','front-protect',s.players[who].shield[i]?'◇ '+s.players[who].shield[i]:''));zone.append(row)}
      const a=s.players[0].power[i],b=s.players[1].power[i];zone.append(el('small','front-owner',a===b?'Contesa':names[a>b?0:1]+' in vantaggio'));zone.onclick=()=>{if(apply(s,s.active,selection,i)){selection=-1;render(root)}};board.append(zone)
    }root.append(board);
    if(s.history.length){const last=s.history[s.history.length-1],recap=el('div','front-recap');recap.append(el('strong','','Round '+last.round+' · '+last.points.join(' : ')),el('span','',last.owners.map((owner,i)=>regions[i]+': '+(owner===-1?'pari':names[owner])).join(' · ')));root.append(recap)}
    if(s.mode==='bot'&&!s.done){const moves=s.log.slice(-6).filter(line=>line.startsWith('Avversario ·'));if(moves.length)root.append(el('p','front-recent','Ultime mosse del computer: '+moves.map(line=>line.slice('Avversario · '.length)).join(' / ')))}
    if(s.done){const result=el('section','front-result');result.append(el('h3','',s.winner===-1?'Pareggio':local?names[s.winner]+' vince':s.winner===0?'Vittoria!':'Sconfitta'),el('p','',s.players.map((p,i)=>names[i]+': '+p.score).join(' · ')),btn('Rigioca',()=>start(root),'front-primary'));root.append(result)}
    else {
      const toolbar=el('div','front-turn'),turn=el('div');turn.append(el('strong','',names[s.active]+' · '+p.energy+' / '+ENERGY+' energia'),el('small','',c?targeted(c)?'Scegli una regione.':'Conferma la carta.':'Scegli una carta dalla mano.'));toolbar.append(turn);
      if(c&&!targeted(c)){const use=btn('Gioca '+c.name,()=>{if(apply(s,s.active,selection,-1)){selection=-1;render(root)}},'front-primary');use.disabled=!valid(s,s.active,selection,-1);toolbar.append(use)}
      toolbar.append(btn('Passa turno',()=>{selection=-1;const before=s.active;pass(s,before);if(local&&!s.done&&s.active!==before)concealed=true;advance(s);render(root)},'front-primary'));root.append(toolbar);
      const hand=el('div','front-hand');if(!p.hand.length)hand.append(el('p','front-muted','Mano vuota. Passa il turno.'));
      p.hand.forEach((id,i)=>{const card=cards[id],b=el('button','front-card kind-'+card.kind+(i===selection?' picked':''));b.type='button';b.disabled=card.cost>p.energy;b.setAttribute('aria-pressed',String(i===selection));const title=el('div','front-cardtitle');title.append(el('span','front-cost',card.cost),el('strong','',card.name));b.append(title,el('span','front-art',card.mark),el('span','front-cardtext',card.text));b.onclick=()=>{selection=selection===i?-1:i;render(root)};hand.append(b)});root.append(hand)
    }
    const history=el('details','front-rules');history.append(el('summary','','Cronologia · '+s.history.length+' round'));for(const h of s.history)history.append(el('p','', 'Round '+h.round+': '+h.points.join(' – ')));for(const line of s.log.slice(-10).reverse())history.append(el('p','front-muted',line));root.append(history,rules());
  }
  return {render,create,apply,pass,valid,actions,botTurn,advance,cards,decklist};
})();
