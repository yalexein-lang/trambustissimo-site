(()=>{
const icons = {
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  key:'<circle cx="8" cy="9" r="4"/><path d="m11 12 9 9m-4-4 3-3m-1 5 3-3"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-14 4h3m4 0h3m-10 4h3"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  shield:'<path d="m12 2 8 3v6c0 5-3.4 8.7-8 11-4.6-2.3-8-6-8-11V5l8-3Z"/><path d="m8 12 3 3 5-6"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>',
  left:'<path d="m15 6-6 6 6 6"/>',right:'<path d="m9 6 6 6-6 6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',
  settings:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h1m-1 6h1m-1 6h1"/>',
  logout:'<path d="M10 4H5v16h5m5-12 4 4-4 4m4-4H9"/>',
  check:'<path d="m4 12 5 5L20 6"/>', clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  link:'<path d="m10 13 4-4m-6 8-2 2a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m4-2 2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0"/>',
  users:'<circle cx="9" cy="8" r="3"/><path d="M2 20v-2a7 7 0 0 1 14 0v2m1-15a3 3 0 0 1 0 6m2 3a6 6 0 0 1 3 6"/>'
};
function icon(name){return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name]||''}</svg>`}
const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const main = document.querySelector('#main'), top = document.querySelector('#top-actions');
const modal = document.querySelector('#modal'), modalContent = document.querySelector('#modal-content');
let state = {role:null, csrf:'', setup:false, timezone:'Europe/Rome', tab:'calendar', date:'', view:'week', preview:false, slots:[], dayRules:[], bookings:[], unread:0, bookingSlot:null};
let toastTimer;
function toast(message){const el=document.querySelector('#toast');el.textContent=message;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3200)}
async function copyText(value,input){try{await navigator.clipboard.writeText(value);toast('Indirizzo copiato');return}catch{}const target=input||document.createElement('textarea');if(!input){target.value=value;target.style.position='fixed';target.style.opacity='0';document.body.append(target)}target.focus();target.select();target.setSelectionRange(0,value.length);let copied=false;try{copied=document.execCommand('copy')}catch{}if(!input)target.remove();if(copied)toast('Indirizzo copiato');else if(input)toast('Tieni premuto e scegli Copia.');else window.prompt('Copia il link e aprilo nel browser in modalità desktop:',value)}
const API_BASE='https://agenda-lezioni-trambustissimo.yalexein.workers.dev/prenotazioni';
const SESSION_KEY='agenda-lezioni-session-v1';
const SESSION_MODE=SESSION_KEY+'-mode';
const validSession=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
function storageGet(store,key){try{return window[store].getItem(key)||''}catch{return ''}}
function storageSet(store,key,value){try{if(value)window[store].setItem(key,value);else window[store].removeItem(key);return true}catch{return false}}
let rememberSession=storageGet('sessionStorage',SESSION_MODE)!=='temporary';
const legacyToken=storageGet('sessionStorage',SESSION_KEY);
const storedToken=storageGet('localStorage',SESSION_KEY);
let sessionToken=rememberSession?(validSession(storedToken)?storedToken:legacyToken):legacyToken;
if(!validSession(sessionToken))sessionToken='';
function setSession(value=''){
  const previous=sessionToken;
  sessionToken=validSession(value)?value:'';
  if(!sessionToken){
    const stored=storageGet('localStorage',SESSION_KEY);
    if(stored===previous||!validSession(stored))storageSet('localStorage',SESSION_KEY,'');
    storageSet('sessionStorage',SESSION_KEY,'');storageSet('sessionStorage',SESSION_MODE,'');return;
  }
  if(rememberSession&&storageSet('localStorage',SESSION_KEY,sessionToken)){
    storageSet('sessionStorage',SESSION_KEY,'');storageSet('sessionStorage',SESSION_MODE,'');
  }else{
    storageSet('sessionStorage',SESSION_KEY,sessionToken);storageSet('sessionStorage',SESSION_MODE,'temporary');
  }
}
window.addEventListener('storage',e=>{
  if(rememberSession&&e.key===SESSION_KEY&&e.newValue!==sessionToken)location.reload();
});
async function requestApi(path,method='GET',body){
  const headers={};if(body!==undefined)headers['Content-Type']='application/json';
  if(state.csrf)headers['X-CSRF-Token']=state.csrf;
  if(sessionToken)headers.Authorization='Bearer '+sessionToken;
  return fetch(API_BASE+'/api'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),credentials:'omit',cache:'no-store',redirect:'error'});
}
async function api(path,method='GET',body){
  const r=await requestApi(path,method,body);
  let data;try{data=await r.json()}catch{throw Error('Risposta del server non valida.')}
  if(!r.ok){
    if(r.status===401&&state.role){setSession();state.role=null;state.csrf='';state.setup=false;closeModal();landing();toast('Sessione scaduta. Accedi di nuovo.')}
    throw Error(data.error||'Controlla i dati inseriti e riprova.');
  }
  if(path==='/login'||path==='/setup'){
    const token=r.headers.get('X-Agenda-Session')||'';
    if(!/^[a-f0-9]{64}$/.test(token))throw Error('Impossibile inizializzare la sessione. Riprova.');
    setSession(token);
  }
  if(path==='/logout'||(path==='/me'&&!data.role))setSession();
  else if(path==='/me'&&data.role&&rememberSession&&sessionToken&&!validSession(storageGet('localStorage',SESSION_KEY)))setSession(sessionToken);
  return data;
}
async function downloadCalendar(id){
  const r=await requestApi('/bookings/'+encodeURIComponent(id)+'/calendar');
  if(!r.ok)throw Error('Calendario non disponibile. Riprova dopo aver effettuato l’accesso.');
  const url=URL.createObjectURL(await r.blob()),a=document.createElement('a');
  a.href=url;a.download='lezione.ics';document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function connectGoogle(){
  if(!sessionToken||!state.csrf)throw Error('Accedi di nuovo per collegare Google.');
  const form=document.createElement('form');form.method='POST';form.action=API_BASE+'/oauth/start';
  for(const [name,value] of [['session',sessionToken],['csrf',state.csrf]]){
    const input=document.createElement('input');input.type='hidden';input.name=name;input.value=value;form.appendChild(input);
  }
  document.body.appendChild(form);form.submit();
}
function showModal(title,content){modalContent.innerHTML=`<div class="modal-body"><div class="modal-top"><h2 class="modal-title">${esc(title)}</h2><button class="icon-btn" type="button" data-action="close" aria-label="Chiudi">${icon('close')}</button></div>${content}</div>`;if(!modal.open)modal.showModal()}
function closeModal(){if(modal.open)modal.close()}
let fieldNumber=0;
function field(label,name,type='text',extra='',placeholder=''){const id='field-'+(++fieldNumber);return `<div class="field"><label for="${id}">${esc(label)}</label><input id="${id}" name="${name}" type="${type}" placeholder="${esc(placeholder)}" ${extra}></div>`}
function keyField(label='Chiave di accesso',name='key',kind='key'){
  const password=kind==='password';
  return `<div class="field"><label for="f-${name}">${label}</label><div class="input-wrap"><input id="f-${name}" name="${name}" type="password" required maxlength="256" autocomplete="current-password" placeholder="${password?'Inserisci la password':'Inserisci la chiave'}"><button type="button" class="reveal" data-action="reveal" aria-label="${password?'Mostra o nascondi la password':'Mostra o nascondi la chiave'}">${icon('eye')}</button></div></div>`;
}
function errorBox(){return '<p class="error" role="alert"></p>'}
function rememberField(){return '<label class="check"><input type="checkbox" name="remember" checked><span>Resta connesso su questo dispositivo (fino a 30 giorni)</span></label>'}
function formError(form,message){const el=form.querySelector('.error');if(el)el.textContent=message;else toast(message)}
function primary(text,ico='arrow'){return `<button class="btn btn-primary full" type="submit">${esc(text)} ${icon(ico)}</button>`}
function dateKey(d){return d.toISOString().slice(0,10)}
function addDays(key,n){const d=new Date(key+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return dateKey(d)}
function today(){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:state.timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const get=t=>parts.find(p=>p.type===t).value;return `${get('year')}-${get('month')}-${get('day')}`}
function monday(key){const n=new Date(key+'T12:00:00Z').getUTCDay();return addDays(key,-((n+6)%7))}
function monthStart(key){return key.slice(0,7)+'-01'}
function shiftMonth(key,n){const d=new Date(monthStart(key)+'T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);const first=dateKey(d);const next=new Date(d);next.setUTCMonth(next.getUTCMonth()+1);const last=Number(addDays(dateKey(next),-1).slice(-2));return first.slice(0,8)+String(Math.min(Number(key.slice(-2)),last)).padStart(2,'0')}
function calendarRange(key,view){
  if(view==='day')return {start:key,end:addDays(key,1),days:[key]};
  if(view==='week'){const start=monday(key);return {start,end:addDays(start,7),days:Array.from({length:7},(_,i)=>addDays(start,i))}}
  const first=monthStart(key),last=addDays(shiftMonth(first,1),-1),start=monday(first);
  const length=Math.ceil(((Date.parse(last+'T12:00:00Z')-Date.parse(start+'T12:00:00Z'))/86400000+1)/7)*7;
  return {start,end:addDays(start,length),days:Array.from({length},(_,i)=>addDays(start,i))};
}
function studentView(){return state.role==='student'||state.preview}
function moveDate(n){state.date=state.view==='month'?shiftMonth(state.date,n):addDays(state.date,n*(state.view==='week'?7:1))}
function ruleLabel(rule){return !rule?'Capienza delle fasce':rule.mode==='closed'?'Giorno chiuso':rule.capacity===1?'Un solo posto':rule.capacity+' posti per fascia'}
const statusLabels={available:'Prenotabile',full:'Completo',closed:'Non prenotabile',blocked:'Docente occupato',past:'Orario passato'};
function localDateKey(s){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:state.timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(s));const g=t=>parts.find(p=>p.type===t).value;return `${g('year')}-${g('month')}-${g('day')}`}
function fmtDay(key,opts={day:'numeric',month:'long'}){return new Intl.DateTimeFormat('it-IT',{timeZone:'UTC',...opts}).format(new Date(key+'T12:00:00Z'))}
function fmtTime(s){return new Intl.DateTimeFormat('it-IT',{timeZone:state.timezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(s))}
function fmtStamp(s){return `${fmtDay(localDateKey(s),{weekday:'short',day:'numeric',month:'short',year:'numeric'})} · ${fmtTime(s)}`}
function rangeLabel(a){const b=addDays(a,6);return `${fmtDay(a,{day:'numeric',month:'short'})} – ${fmtDay(b,{day:'numeric',month:'short',year:'numeric'})}`}
function renderTop(){
  document.querySelector('#footer-zone').textContent='Fuso orario · '+state.timezone;
  if(!state.role){top.innerHTML=`<span class="pill">${icon('lock')} Spazio riservato</span><button class="btn btn-secondary" data-action="teacher-login">${icon('user')} Area docente</button>`;return}
  top.innerHTML=`${state.role==='teacher'&&!state.preview?`<button class="btn btn-secondary" data-action="tab" data-tab="notifications" aria-label="Notifiche">${icon('bell')} <span>Notifiche</span>${state.unread?`<span class="badge">${state.unread}</span>`:''}</button>`:''}<button class="btn btn-secondary" data-action="logout">${icon('logout')} Esci</button>`;
}
function landing(){renderTop();main.className='shell';main.innerHTML=`<div class="landing">
  <section class="hero"><div class="eyebrow"><span class="dot"></span> Portale studenti</div>
  <h1>Prenota la tua<br>prossima <span>lezione.</span></h1>
  <p class="hero-copy">Accedi con la chiave ricevuta dal docente, scegli un orario disponibile e conferma la tua lezione privata.</p>
  <img class="hero-art" src="/prenotazioni/static/illustration.svg" alt="Illustrazione di una lezione confermata sul calendario">
  <div class="steps"><div class="step"><span class="step-num">1</span> Accedi</div><div class="step"><span class="step-num">2</span> Scegli l’orario</div><div class="step"><span class="step-num">3</span> Conferma</div></div></section>
  <section class="card access-card"><div class="card-icon">${icon('key')}</div><h2>Accedi al calendario</h2>
  <p class="muted">Inserisci la chiave di accesso che ti ha fornito il docente.</p>
  <form data-form="student-login">${keyField()}${rememberField()}${errorBox()}${primary('Entra nel calendario')}</form>
  <div class="divider"></div><div class="privacy-note">${icon('shield')}<span>Accesso riservato agli studenti invitati. Se non hai una chiave, richiedila al docente.</span></div></section></div>`;
}
function teacherLogin(){
  showModal('Area docente',`<p class="muted">Accedi con la password che hai scelto durante la prima configurazione. Le chiavi degli studenti e di configurazione non funzionano qui.</p><form data-form="teacher-login">${keyField('Password docente','key','password')}${rememberField()}${errorBox()}${primary('Accedi','lock')}</form>${state.setup?`<div class="divider"></div><button class="btn btn-secondary full" data-action="setup">Prima configurazione</button>`:''}`);
}
function setupForm(){showModal('Configura l’area docente',`<p class="muted">Usa la chiave privata di configurazione del sito.</p><form data-form="setup">${keyField('Chiave di configurazione','setup_key')}${field('Nome docente','name','text','required maxlength="100"','Il tuo nome')}${field('Email per le notifiche','email','email','maxlength="254"','nome@esempio.it')}${field('Password docente','password','password','required minlength="12" autocomplete="new-password"','Almeno 12 caratteri')}${errorBox()}${primary('Configura account','check')}</form>`)}
async function loggedIn(data){state.role=data.role;state.csrf=data.csrf;state.setup=false;state.date=today();state.view='week';state.preview=false;state.tab='calendar';state.manageAvailability=false;state.bookingSlot=null;closeModal();await workspace();await updateUnread()}
function tabButton(id,label,ico){return `<button class="tab ${state.tab===id?'active':''}" data-action="tab" data-tab="${id}">${icon(ico)} ${label}</button>`}
async function workspace(){
  renderTop();main.className='shell workspace';
  const teacher=state.role==='teacher';
  main.innerHTML=`<div class="workspace-head"><div><div class="eyebrow"><span class="dot"></span> ${state.preview?'Anteprima docente':teacher?'Area docente':'Portale studenti'}</div><h1>${studentView()?'Le lezioni disponibili':'Agenda delle lezioni'}</h1><p class="muted">${state.preview?'Questa è la vista degli studenti invitati.':teacher?'Gestisci disponibilità e prenotazioni dal tuo spazio.':'Consulta il calendario e scegli una fascia prenotabile.'}</p></div>
  ${teacher?`<button class="btn btn-secondary" data-action="toggle-preview">${icon('eye')} ${state.preview?'Torna alla vista docente':'Anteprima studenti'}</button>`:''}</div>
  ${state.preview?'<div class="notice preview-note">Anteprima in sola lettura. Le prenotazioni si effettuano con una chiave studente.</div>':`<nav class="tabs" aria-label="Sezioni">${tabButton('calendar','Calendario','calendar')}${tabButton('bookings','Prenotazioni','list')}${teacher?tabButton('invites','Inviti','key')+tabButton('settings','Impostazioni','settings')+tabButton('notifications','Notifiche','bell'):''}</nav>`}<div id="view"></div>`;
  await renderView();
}
async function renderView(){const host=document.querySelector('#view');if(!host)return;const view=document.createElement('div');host.replaceChildren(view);view.innerHTML='<div class="panel muted">Caricamento…</div>';
  try{
    if(state.tab==='calendar')await calendarView(view);
    else if(state.tab==='bookings')await bookingsView(view);
    else if(state.tab==='invites')await invitesView(view);
    else if(state.tab==='settings')await settingsView(view);
    else if(state.tab==='notifications')await notificationsView(view);
  }catch(e){view.innerHTML=`<div class="panel"><p class="error">${esc(e.message)}</p><button class="btn btn-secondary" data-action="refresh">Riprova</button></div>`}
}
function otherStudents(s){
  if(!s.other_count)return '<span class="slot-people">Nessun altro iscritto</span>';
  const names=s.other_names||[],hidden=s.other_count-names.length;
  const label=names.length?names.join(', ')+(hidden>0?` · +${hidden} senza nome`:''):`${s.other_count} ${s.other_count===1?'altro studente':'altri studenti'}`;
  return `<span class="slot-people">${icon('users')} ${esc(label)}</span>`;
}
function slotCard(s,compact=false){
  const teacher=!studentView(),capacity=s.effective_capacity??s.capacity;
  const status=s.my_booking?'Prenotato da te':statusLabels[s.status]||'Non prenotabile';
  const left=s.remaining??Math.max(0,capacity-s.booked);const places=s.status==='available'?`${left} ${left===1?'posto libero':'posti liberi'}`:'';
  return `<button type="button" class="calendar-slot status-${esc(s.status)} ${compact?'compact':''}" data-action="slot" data-id="${s.id}">
    <strong>${fmtTime(s.start)}${s.source_id?'':'–'+fmtTime(s.end)}</strong><span class="slot-subject">${esc(s.subject)}</span>${!teacher&&s.status==='available'&&s.duration_options?.length?`<span class="slot-places">${s.duration_options.join(' / ')} min</span>`:''}
    <span class="slot-status">${esc(status)}</span>
    ${teacher?`<span class="slot-people">${s.booked}/${capacity} posti</span>`:`${places?`<span class="slot-places">${esc(places)}</span>`:''}${s.status!=='past'?otherStudents(s):''}`}
  </button>`;
}
function timeMinutes(value){const t=fmtTime(value).split(':').map(Number);return t[0]*60+t[1]}
function minuteLabel(n){return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
function daySlots(slots,rule,compact){
  if(!slots.length)return `<div class="no-slots">${rule?.mode==='closed'?'Giorno chiuso':'Nessuna fascia prenotabile'}</div>`;
  if(compact)return slots.map(s=>slotCard(s,true)).join('');
  let cursor=0,last=1440,html='';
  const gap=(a,b)=>`<div class="calendar-gap"><strong>${minuteLabel(a)}–${minuteLabel(b)}</strong><span>Non prenotabile</span></div>`;
  for(const s of slots){const a=timeMinutes(s.start),b=timeMinutes(s.end);if(a>cursor)html+=gap(cursor,a);html+=slotCard(s);cursor=Math.max(cursor,b)}
  if(cursor<last)html+=gap(cursor,last);
  return html;
}
function teacherLessonCard(b,compact){
  const name=b.anonymized?'Studente (dati rimossi)':[b.name,b.surname].filter(Boolean).join(' ');
  return `<button type="button" class="calendar-slot status-available teacher-lesson ${compact?'compact':''}" data-action="teacher-lesson" data-id="${esc(b.id)}">
    <strong>${fmtTime(b.start)}–${fmtTime(b.end)}</strong><span class="slot-subject">${esc(name)}</span><span class="slot-people">${esc(b.studies||b.subject)}</span></button>`;
}
function teacherLessonModal(id){
  const b=state.bookings.find(x=>x.id===id);if(!b)return;
  showModal('Lezione prenotata',`<div class="notice"><strong>${esc([b.name,b.surname].filter(Boolean).join(' ')||'Studente')}</strong><br>${esc(fmtStamp(b.start))}–${fmtTime(b.end)}<br>Materia: ${esc(b.studies||b.subject)}${b.notes?'<br>Note: '+esc(b.notes):''}</div><div class="row-actions"><button class="btn btn-secondary" data-action="go-bookings" data-id="${b.slot_id}">Dettagli prenotazioni</button><button class="btn btn-danger" data-action="cancel-booking" data-id="${esc(b.id)}">Annulla prenotazione</button></div>`);
}
function calendarDay(day,compact=false){
  const slots=state.slots.filter(s=>localDateKey(s.start)===day),rule=state.dayRules.find(r=>r.day===day);
  const teacher=!studentView(),showBookings=teacher&&!state.manageAvailability,bookings=showBookings?state.bookings.filter(b=>b.status==='confirmed'&&localDateKey(b.start)===day).sort((a,b)=>a.start.localeCompare(b.start)):[],outside=state.view==='month'&&day.slice(0,7)!==state.date.slice(0,7);
  const label=state.view==='month'?Number(day.slice(-2)):fmtDay(day,{weekday:'short',day:'numeric',month:state.view==='day'?'long':'short'});

  return `<section class="calendar-day ${day===today()?'is-today':''} ${outside?'outside-month':''} ${day===state.date?'selected-day':''}">
    <div class="calendar-day-head">
      <button type="button" class="day-link" data-action="calendar-day" data-day="${day}" aria-label="Apri ${esc(fmtDay(day,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}">${esc(label)}</button>
      ${teacher&&day>=today()?`<button type="button" class="day-rule-btn" data-action="day-rule" data-day="${day}" aria-label="Regola del ${esc(day)}">${icon('settings')} <span>Regola</span></button>`:''}
    </div>
    ${teacher&&!showBookings&&rule?`<div class="rule-label">${esc(ruleLabel(rule))}</div>`:''}
    ${state.view==='month'?`<div class="month-summary">${showBookings?(bookings.slice(0,3).map(b=>`<span class="mini-slot status-available">${fmtTime(b.start)} ${esc(b.name||'Lezione')}</span>`).join('')+(bookings.length>3?`<span>+${bookings.length-3}</span>`:'')||'<span>—</span>'):slots.filter(s=>s.status==='available').length?`<span class="mini-slot status-available">${slots.filter(s=>s.status==='available').length} orari</span>`:'<span>—</span>'}</div>`:''}
    <div class="calendar-day-slots">${showBookings?(bookings.map(b=>teacherLessonCard(b,compact)).join('')||'<div class="no-slots">Nessuna lezione</div>'):compact?`<button class="calendar-slot status-${slots.some(s=>s.status==='available')?'available':'closed'}" data-action="calendar-day" data-day="${day}"><strong>${slots.filter(s=>s.status==='available').length} orari disponibili</strong><span>Apri il giorno</span></button>`:daySlots(slots,rule,compact)}</div>
  </section>`;
}
function mobileWeekStrip(days,showBookings){
  return `<div class="mobile-week-strip" role="group" aria-label="Seleziona giorno della settimana">${days.map(day=>{
    const count=showBookings?state.bookings.filter(b=>b.status==='confirmed'&&localDateKey(b.start)===day).length:state.slots.filter(s=>s.status==='available'&&localDateKey(s.start)===day).length;
    const description=showBookings?`${count} lezioni confermate`:`${count} orari disponibili`;
    return `<button type="button" class="week-date ${day===state.date?'active':''} ${day===today()?'current':''}" data-action="week-day" data-day="${day}" aria-pressed="${day===state.date}" aria-label="${esc(fmtDay(day,{weekday:'long',day:'numeric',month:'long'}))}, ${description}"><span>${esc(fmtDay(day,{weekday:'short'}))}</span><strong>${Number(day.slice(-2))}</strong><small class="${count?'has-items':''}">${count||'—'}</small></button>`;
  }).join('')}</div>`;
}
async function calendarView(view){
  const date=state.date,mode=state.view,preview=state.preview,range=calendarRange(date,mode);
  const teacher=!studentView();
  const [data,bookingData]=await Promise.all([api('/slots?start='+range.start+'&end='+range.end+(preview?'&preview=1':'')+(!teacher?'&flex=1':'')),teacher&&!state.manageAvailability?api('/bookings'):Promise.resolve(null)]);
  if(!view.isConnected||state.date!==date||state.view!==mode||state.preview!==preview||state.tab!=='calendar')return;
  state.slots=data.slots;state.dayRules=data.day_rules||[];if(bookingData)state.bookings=bookingData.bookings;
  if(data.timezone&&data.timezone!==state.timezone){state.timezone=data.timezone;renderTop()}
  const title=mode==='month'?fmtDay(date,{month:'long',year:'numeric'}):mode==='day'?fmtDay(date,{weekday:'long',day:'numeric',month:'long',year:'numeric'}):rangeLabel(range.start);
  const modes=[['day','Giorno'],['week','Settimana'],['month','Mese']];
  const showBookings=teacher&&!state.manageAvailability;
  view.innerHTML=`<section class="panel calendar-panel ${showBookings?'bookings-calendar':'availability-calendar'} mode-${mode}">
    <div class="panel-head"><div><h2 class="calendar-title">${esc(title)}</h2><div class="help">Fuso orario · ${esc(state.timezone)}</div></div>
      <div class="controls calendar-controls"><div class="period-controls"><button class="icon-btn" data-action="prev" aria-label="Periodo precedente">${icon('left')}</button>
      <button class="btn btn-secondary" data-action="today">Oggi</button>
      <button class="icon-btn" data-action="next" aria-label="Periodo successivo">${icon('right')}</button>
      <button class="icon-btn" data-action="refresh" aria-label="Aggiorna calendario">↻</button></div>
      ${teacher?`<div class="admin-calendar-actions"><button class="btn btn-secondary" data-action="toggle-availability">${state.manageAvailability?'Mostra prenotazioni':'Gestisci disponibilità'}</button><button class="btn btn-secondary" data-action="weekly-availability">${icon('settings')} Orario settimanale</button><button class="btn btn-primary" data-action="new-slot">${icon('plus')} Disponibilità</button></div>`:''}</div></div>
    <div class="calendar-toolbar"><div class="view-switch" role="group" aria-label="Vista calendario">
      ${modes.map(([v,label])=>`<button type="button" data-action="calendar-view" data-view="${v}" aria-pressed="${v===mode}" class="${v===mode?'active':''}">${label}</button>`).join('')}</div>
      <div class="date-jump"><label for="calendar-date">Vai alla data</label><input id="calendar-date" type="date" value="${esc(date)}" data-calendar-date></div>
      ${teacher&&date>=today()?`<button class="btn btn-secondary" data-action="day-rule" data-day="${date}">${icon('settings')} Regola del giorno</button>`:''}
    </div>
    ${teacher&&!state.manageAvailability?'<div class="calendar-legend"><span><i class="legend-free"></i>Lezioni confermate</span></div>':'<div class="calendar-legend"><span><i class="legend-free"></i>Prenotabile</span><span><i class="legend-full"></i>Completo</span><span><i class="legend-closed"></i>Non prenotabile</span></div>'}
    <div class="calendar-layout layout-${mode}">
      ${mode==='week'?mobileWeekStrip(range.days,showBookings):''}
      ${mode==='month'?`<div class="month-weekdays">${['Lun','Mar','Mer','Gio','Ven','Sab','Dom'].map(d=>`<span>${d}</span>`).join('')}</div>`:''}
      <div class="calendar-days">${range.days.map(d=>calendarDay(d,mode==='month')).join('')}</div>
    </div>
    <p class="help calendar-help">${teacher?'Apri Regola su qualsiasi data, anche sabato e domenica, per aprire o chiudere le prenotazioni.':'Scegli l’orario di inizio (ogni 30 minuti) e la durata disponibile. Gli altri studenti vedono solo il nome condiviso o il numero di iscritti.'} ${mode==='month'?'Apri una data per vedere tutti i dettagli.':''}</p>
  </section>`;
}
function slotModal(id){
  const s=state.slots.find(x=>String(x.id)===String(id));if(!s)return;const teacher=!studentView(),capacity=s.effective_capacity??s.capacity;
  const details=`<div class="notice">${icon('calendar')} ${esc(fmtStamp(s.start))}${s.source_id?'':' – '+fmtTime(s.end)}<br><strong>${esc(s.subject)}</strong>${s.level?' · '+esc(s.level):''}<br>${s.source_id?'Scegli la durata per conoscere la disponibilità':s.booked+' di '+capacity+' posti occupati'}
    ${!teacher?`<br>${esc(s.my_booking?'Prenotato da te':statusLabels[s.status])}${otherStudents(s)}`:''}</div>`;
  if(teacher){showModal('Dettagli della fascia',`${details}<div class="divider"></div><div class="row-actions"><button class="btn btn-secondary" data-action="go-bookings" data-id="${s.id}">Prenotazioni</button><button class="btn btn-secondary" data-action="edit-slot" data-id="${s.id}">Modifica</button>${s.start>new Date().toISOString()?`<button class="btn btn-secondary" data-action="slot-availability" data-id="${s.id}" data-open="${s.booking_open===0?'1':'0'}">${s.booking_open===0?'Riapri fascia':'Chiudi fascia'}</button>`:''}${s.booked===0?`<button class="btn btn-danger" data-action="delete-slot" data-id="${s.id}">Elimina fascia</button>`:''}</div><p class="help">Chiudere una fascia blocca le nuove prenotazioni, ma conserva quelle già confermate.${s.day_rule?.mode==='closed'?' Il giorno è chiuso: riaprilo dalla regola del giorno.':''}</p>`);return}
  if(state.preview||s.status!=='available'||s.my_booking){
    showModal('Dettagli della fascia',`${details}<p class="help">${state.preview?'Anteprima in sola lettura.':s.my_booking?'Hai già una prenotazione per questa fascia.':'Questa fascia non può essere prenotata.'}</p>`);return
  }
  const choices=s.duration_options||[Math.round((Date.parse(s.end)-Date.parse(s.start))/60000)];
  showModal('Prenota la lezione',`${details}<div class="divider"></div><form data-form="book"><input type="hidden" name="slot_id" value="${s.source_id||s.id}"><input type="hidden" name="expected_start" value="${esc(s.start)}">${s.source_id?`<input type="hidden" name="flex_start" value="${esc(s.start)}">`: ''}
    <div class="field"><label for="lesson-duration">Durata della lezione</label><select id="lesson-duration" name="duration_minutes" required>${choices.map(d=>`<option value="${d}">${d===60?'1 ora':d===90?'1 ora e 30 minuti':d+' minuti'} · ${fmtTime(s.start)}–${fmtTime(new Date(Date.parse(s.start)+d*60000))}${s.duration_details?.[d]?' · '+s.duration_details[d].remaining+' posti liberi':''}</option>`).join('')}</select></div>${s.source_id?'<div id="duration-details" class="help">'+otherStudents(s.duration_details[choices[0]]||s)+'</div>':''}
    <div class="form-grid">${field('Nome','name','text','required maxlength="100" autocomplete="given-name"')}${field('Cognome','surname','text','required maxlength="100" autocomplete="family-name"')}</div>
    ${field('Materia','studies','text','required maxlength="200"','Es. Filosofia, matematica')}
    <label class="check"><input type="checkbox" name="share_first_name" checked><span>Mostra il mio nome agli altri studenti invitati. Puoi togliere la spunta per mostrare solo il numero di iscritti.</span></label>
    <label class="check"><input type="checkbox" name="consent" required><span>Confermo che cognome e materia saranno visibili soltanto al docente.</span></label>
    ${errorBox()}${primary('Conferma prenotazione','check')}</form>`);
}
function dayRuleModal(day=state.date){
  if(day<today())return;
  showModal('Regola del giorno',`<p class="muted">Apri o chiudi singolarmente la data scelta, anche nel fine settimana. Le prenotazioni esistenti vengono conservate.</p>
    <form data-form="day-rule"><div class="field"><label for="rule-day">Data</label><input id="rule-day" name="day" type="date" required min="${today()}" value="${esc(day)}"></div>
    <div class="field"><label for="rule-policy">Disponibilità e prenotazioni simultanee</label><select id="rule-policy" name="policy">
      <option value="inherit">Usa la capienza delle singole fasce</option><option value="open">Apri il giorno con l’orario settimanale</option><option value="closed">Chiudi il giorno (nessuna nuova prenotazione)</option>
      <option value="single">Una persona per fascia</option><option value="group">Più studenti per fascia</option></select></div>
    <div id="group-capacity" hidden>${field('Posti per fascia','capacity','number','min="2" max="50" value="2"')}</div>
    ${errorBox()}<button class="btn btn-primary full" type="submit" disabled>Salva regola</button><button type="button" class="btn btn-secondary full" data-action="custom-day-slots">Aggiungi orari personalizzati</button></form>`);
  loadDayRule(modalContent.querySelector('form'));
}
async function loadDayRule(form){
  const day=form.elements.day.value,button=form.querySelector('[type=submit]');button.disabled=true;
  try{
    const {rule}=await api('/day-rules?day='+encodeURIComponent(day));
    if(!form.isConnected||form.elements.day.value!==day)return;
    form.elements.policy.value=!rule?'inherit':rule.mode==='closed'?'closed':rule.capacity===1?'single':'group';
    form.elements.capacity.value=rule?.capacity>1?rule.capacity:2;updateRuleFields(form);button.disabled=false;
  }catch(e){if(form.isConnected)formError(form,e.message)}
}
function updateRuleFields(form){
  const group=form.querySelector('#group-capacity'),active=form.elements.policy.value==='group';
  group.hidden=!active;form.elements.capacity.disabled=!active;
}
async function weeklyModal(){
  const {rule}=await api('/weekly-availability');
  const days=[[1,'Lun'],[2,'Mar'],[3,'Mer'],[4,'Gio'],[5,'Ven'],[6,'Sab'],[0,'Dom']];
  showModal('Orario settimanale',`<p class="muted">Le disponibilità si ripetono automaticamente nei giorni selezionati per i prossimi 12 mesi. I giorni chiusi e le fasce già prenotate o modificate vengono rispettati.</p><form data-form="weekly-availability">
    <label class="check"><input type="checkbox" name="enabled" ${rule.enabled?'checked':''}><span>Attiva orario settimanale</span></label>
    <div class="field"><label>Giorni prenotabili</label><div class="row-actions">${days.map(([d,label])=>`<label class="check"><input type="checkbox" name="days" value="${d}" ${rule.days.includes(d)?'checked':''}>${label}</label>`).join('')}</div></div>
    <div class="form-grid">${field('Inizio','start','time',`required value="${esc(rule.start)}"`)}${field('Fine','end','time',`required value="${esc(rule.end)}"`)}${field('Durata minima (minuti)','min_duration','number',`required min="15" max="240" value="${rule.min_duration}"`)}${field('Durata massima (minuti)','max_duration','number',`required min="15" max="240" value="${rule.max_duration}"`)}${field('Posti per fascia','capacity','number',`required min="1" max="50" value="${rule.capacity}"`)}${field('Materia / attività','subject','text',`required maxlength="100" value="${esc(rule.subject)}"`)}</div>
    ${field('Livello (facoltativo)','level','text',`maxlength="100" value="${esc(rule.level)}"`)}
    <p class="help">Gli studenti indicano la materia e le note quando prenotano. Per una singola data usa Regola del giorno.</p>${errorBox()}${primary('Salva orario settimanale','check')}</form>`);
}
function newSlot(selected=state.date){let day=selected>=today()?selected:today();showModal('Aggiungi disponibilità',`<p class="muted">Crea fasce per una data, anche sabato o domenica, senza cambiare l’orario settimanale.</p><form data-form="slot"><div class="form-grid">${field('Data','day','date',`required min="${today()}" value="${day}"`)}${field('Posti per lezione','capacity','number','required min="1" max="50" value="3"')}</div><div class="form-grid">${field('Inizio disponibilità','start','time','required value="15:00"')}${field('Fine disponibilità','end','time','required value="20:30"')}</div><div class="form-grid"><div class="field"><label for="custom-duration">Durata delle fasce</label><select id="custom-duration" name="duration_minutes"><option value="flex">60–90 minuti</option><option value="60">60 minuti</option><option value="90">90 minuti</option></select></div>${field('Ripeti per N settimane','weeks','number','required min="1" max="12" value="1"')}</div>${field('Materia / attività','subject','text','required maxlength="100" value="Lezione privata"')}${field('Livello','level','text','maxlength="100"','Es. Università, liceo')}<label class="check"><input type="checkbox" name="reopen" checked><span>Riapri le prenotazioni se il giorno è chiuso.</span></label><p class="help">L’intervallo deve essere divisibile nelle durate scelte. Massimo 96 fasce per salvataggio.</p>${errorBox()}${primary('Salva disponibilità','check')}</form>`)}
function editSlot(id){const s=state.slots.find(x=>x.id===id);if(!s)return;const fixed=s.booked?'readonly':'';
  showModal('Modifica fascia',`<p class="muted">${s.booked?'La fascia ha prenotazioni. Orario e data restano invariati.':'Aggiorna i dettagli della fascia.'}</p><form data-form="edit-slot"><input type="hidden" name="id" value="${s.id}"><div class="form-grid">${field('Data','day','date',`required ${fixed} value="${localDateKey(s.start)}"`)}${field('Posti','capacity','number',`required min="1" max="50" value="${s.capacity}"`)}</div><div class="form-grid">${field('Inizio','start','time',`required ${fixed} value="${fmtTime(s.start)}"`)}${field('Fine','end','time',`required ${fixed} value="${fmtTime(s.end)}"`)}</div>${field('Materia / attività','subject','text',`required maxlength="100" value="${esc(s.subject)}"`)}${field('Livello','level','text',`maxlength="100" value="${esc(s.level)}"`)}${errorBox()}${primary('Salva modifiche','check')}</form>`)}
function bookingCode(id,booking){showModal(booking?'Prenotazione confermata':'Codice di recupero',`${booking?.start?`<div class="notice"><strong>${esc(fmtDay(localDateKey(booking.start),{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}</strong><br>${esc(fmtTime(booking.start))}–${esc(fmtTime(booking.end))}</div>`:''}<p class="muted">Conserva questo codice in privato. Permette di recuperare la prenotazione dopo l’uscita, usando lo stesso invito.</p><div class="copyline"><input id="booking-code" readonly value="${esc(id)}" aria-label="Codice di recupero"><button class="btn btn-secondary" data-action="copy" data-target="booking-code">Copia</button></div><div class="divider"></div><button class="btn btn-primary full" data-action="close">Fatto</button>`)}
function recoverModal(){showModal('Recupera prenotazione',`<p class="muted">Inserisci il codice ricevuto alla conferma e accedi con lo stesso invito usato per prenotare.</p><form data-form="recover">${field('Codice di recupero','code','text','required minlength="64" maxlength="64" autocomplete="off"','Codice di 64 caratteri')}${errorBox()}${primary('Recupera','check')}</form>`)}
async function bookingsView(view){
  const data=await api('/bookings');state.bookings=data.bookings;const teacher=state.role==='teacher';
  const rows=data.bookings.filter(b=>!state.bookingSlot||b.slot_id===state.bookingSlot).sort((a,b)=>{
    const ap=a.start<new Date().toISOString(),bp=b.start<new Date().toISOString();return ap!==bp?Number(ap)-Number(bp):ap?b.start.localeCompare(a.start):a.start.localeCompare(b.start)
  });
  const personal=b=>{
    if(b.anonymized)return '<p class="muted">Dati personali rimossi</p>';
    if(!teacher)return b.studies?`<p class="muted">${esc(b.studies)}</p>`:'';
    const name=[b.name,b.surname].filter(Boolean).join(' ');
    return `<p><strong>${esc(name)}</strong></p>${b.phone?`<p class="muted">Telefono · ${esc(b.phone)}</p>`:''}
      ${b.email?`<p class="muted">Email · ${esc(b.email)}</p>`:''}${b.studies?`<p class="muted">Materia o studi · ${esc(b.studies)}</p>`:''}
      ${b.notes?`<p class="muted">Note · ${esc(b.notes)}</p>`:''}`;
  };
  view.innerHTML=`<section class="panel"><div class="panel-head"><h2>${teacher?'Prenotazioni':'Le mie prenotazioni'}</h2>
    ${teacher&&state.bookingSlot?'<button class="btn btn-secondary" data-action="all-bookings">Mostra tutte</button>':!teacher?'<button class="btn btn-secondary" data-action="recover">Recupera prenotazione</button>':''}</div>
    <div class="list">${rows.map(b=>`<article class="list-row"><div><h3>${esc(b.subject)} ${b.status==='cancelled'?'<span class="tag off">Annullata</span>':'<span class="tag">Confermata</span>'}</h3>
      <p class="muted">${esc(fmtStamp(b.start))} – ${fmtTime(b.end)}</p>${personal(b)}</div><div class="row-actions">
      ${!b.anonymized?`<button class="btn btn-secondary" data-action="booking-code" data-id="${esc(b.id)}">Codice</button>`:''}
      ${b.status==='confirmed'?`<button class="btn btn-secondary" data-action="download-calendar" data-id="${esc(b.id)}">Calendario</button>${!b.anonymized?`<button class="btn btn-danger" data-action="cancel-booking" data-id="${esc(b.id)}">Annulla</button>`:''}`:''}
      ${teacher&&!b.anonymized&&(b.status==='cancelled'||b.end<new Date().toISOString())?`<button class="btn btn-danger" data-action="anonymize" data-id="${esc(b.id)}">Rimuovi dati</button>`:''}
      </div></article>`).join('')||'<div class="empty-state">Nessuna prenotazione presente.</div>'}</div></section>`;
}
async function invitesView(view){const data=await api('/invites');view.innerHTML=`<section class="panel"><div class="panel-head"><div><h2>Chiavi di accesso</h2><div class="help">Crea una chiave da condividere con uno o più studenti.</div></div><button class="btn btn-primary" data-action="new-invite">${icon('plus')} Crea chiave</button></div><div class="list">${data.invites.map(i=>`<article class="list-row"><div><h3>${esc(i.label)}</h3><p class="muted">Creata il ${esc(fmtStamp(i.created))}</p></div><div class="row-actions"><span class="tag ${i.active?'':'off'}">${i.active?'Attiva':'Revocata'}</span>${i.active?`<button class="btn btn-danger" data-action="revoke" data-id="${i.id}">Revoca</button>`:''}</div></article>`).join('')||'<div class="empty-state">Non hai ancora creato chiavi.</div>'}</div></section>`}
function inviteModal(){showModal('Crea una chiave',`<p class="muted">Assegna un nome riconoscibile all’invito. La chiave sarà mostrata una sola volta.</p><form data-form="invite">${field('Nome invito','label','text','required maxlength="100"','Es. Gruppo filosofia')}${errorBox()}${primary('Genera chiave','key')}</form>`)}
function zoneField(selected){let zones=['Europe/Rome','Europe/Dublin','Europe/London','UTC'];try{zones.push(...Intl.supportedValuesOf('timeZone'))}catch{}zones=[...new Set([selected,...zones])];return `<div class="field"><label for="zone-select">Fuso orario</label><select name="timezone" id="zone-select">${zones.map(z=>`<option value="${esc(z)}" ${z===selected?'selected':''}>${esc(z)}</option>`).join('')}</select><span class="help">Le prenotazioni esistenti mantengono lo stesso istante.</span></div>`}
async function settingsView(view){const s=await api('/settings');const sync=await api('/sync-status');view.innerHTML=`<div class="stack"><section class="panel"><div class="panel-head"><h2>Profilo docente</h2></div><form data-form="settings"><div class="form-grid">${field('Nome','name','text',`required maxlength="100" value="${esc(s.name)}"`)}${field('Email notifiche','email','email',`maxlength="254" value="${esc(s.email)}"`)}</div>${zoneField(s.timezone)}${errorBox()}<button class="btn btn-primary" type="submit">Salva profilo</button></form></section>
  <section class="panel"><div class="panel-head"><h2>Sincronizzazione calendario</h2></div><div class="stack"><div><strong>Google Calendar · collegamento diretto</strong><p class="muted">${s.google?'Collegato. Gli impegni di Google bloccano le fasce libere e le prenotazioni aggiornano il calendario principale. Le modifiche delle lezioni si fanno nel sito.':s.google_configured?'Accedi a Google dal browser, anche sullo smartphone, e autorizza il collegamento.':'Non ancora attivato: mancano le credenziali Google OAuth sul server. L’abbonamento qui sotto è già disponibile.'}</p>${s.google?'<div class="row-actions"><button class="btn btn-secondary" data-action="google-sync">Sincronizza ora</button><button class="btn btn-secondary" data-action="google-disconnect">Scollega Google</button></div>':s.google_configured?'<button class="btn btn-primary" data-action="google">Collega Google Calendar</button>':''}</div><div class="divider" style="margin:0"></div><div><strong>Abbonamento Google Calendar (iCal)</strong><p class="muted">Sola lettura: Google aggiorna le lezioni periodicamente; non blocca le fasce in base ai tuoi impegni personali. ${s.google?'Se usi il collegamento diretto, evita il doppio abbonamento.':''}</p>${Number.isInteger(s.feed_events)?`<p class="help">${s.feed_events===0?'Nessuna lezione ancora confermata: il calendario è valido anche vuoto.':`${s.feed_events} ${s.feed_events===1?'lezione confermata':'lezioni confermate'} nel calendario.`}</p>`:''}<div class="copyline"><input id="feed-url" readonly value="${esc(s.feed)}" aria-label="Indirizzo privato iCal"><button class="btn btn-secondary" data-action="copy" data-target="feed-url">Copia indirizzo</button></div><ol class="muted"><li>Copia l’indirizzo qui sopra.</li><li>Su smartphone apri Chrome o Safari e attiva <strong>Sito desktop</strong> prima di aprire Google Calendar. Non usare l’app Calendar per aggiungere il calendario.</li><li>In Google Calendar, scegli l’account ${esc(s.email||'desiderato')}, incolla l’indirizzo in <strong>Da URL</strong> e premi Aggiungi calendario.</li></ol><div class="row-actions"><a class="btn btn-primary" target="_blank" rel="noopener noreferrer" href="https://calendar.google.com/calendar/r/settings/addbyurl${s.email?'?authuser='+encodeURIComponent(s.email):''}">Apri impostazioni Google Calendar</a><button class="btn btn-secondary" data-action="copy-google-settings">Copia link impostazioni</button></div><p class="help">Se si apre l’app, copia invece il link delle impostazioni e incollalo nella barra del browser in modalità desktop. Conserva l’indirizzo iCal in privato.</p><button class="btn btn-ghost" data-action="rotate">Rigenera indirizzo</button></div><div class="help">Operazioni in attesa: ${sync.pending} · Con errori: ${sync.failed}</div>${sync.failed?'<button class="btn btn-secondary" data-action="retry-sync">Riprova operazioni</button>':''}</div></section>
  ${s.bridge_last_fetch?`<section class="panel"><h2 class="section-title">Sincronizzazione rapida Google</h2><p>Ultimo contatto del collegamento: <strong>${esc(fmtStamp(s.bridge_last_fetch))}</strong>.</p><p class="muted">Il collegamento Apps Script legge le lezioni e gli aggiornamenti per inserirli in un calendario Google di tua proprietà. Non legge gli impegni personali.</p></section>`:''}
  <section class="panel"><h2 class="section-title">Notifiche email</h2><p class="muted">${s.smtp?'Servizio email configurato. Le notifiche vengono inviate all’indirizzo del profilo.':s.bridge_last_fetch?'Il collegamento rapido può inviare gli avvisi tramite Google. Le notifiche nel sito funzionano sempre.':'Per ricevere email occorre configurare il servizio di invio sul server. Le notifiche nel sito funzionano già.'}</p>${s.smtp?'<button class="btn btn-secondary" data-action="test-email">Invia email di prova</button>':''}</section>
  <section class="panel"><h2 class="section-title">Password docente</h2><form data-form="password">${field('Password attuale','current','password','required autocomplete="current-password"')}${field('Nuova password','password','password','required minlength="12" maxlength="256" autocomplete="new-password"')}${errorBox()}<button class="btn btn-primary" type="submit">Cambia password</button></form></section></div>`}
function pushSupported(){return 'Notification' in window&&'serviceWorker' in navigator&&'PushManager' in window&&window.isSecureContext}
async function currentPush(){if(!pushSupported())return null;const reg=await navigator.serviceWorker.getRegistration('/prenotazioni/');return reg&&reg.scope===location.origin+'/prenotazioni/'?reg.pushManager.getSubscription():null}
function decodeKey(s){const padded=s.replace(/-/g,'+').replace(/_/g,'/');return Uint8Array.from(atob(padded),c=>c.charCodeAt(0))}
async function enableAlerts(){if(!pushSupported()){toast('Notifiche push non supportate su questo dispositivo.');return}
  const permission=await Notification.requestPermission();if(permission!=='granted'){toast('Notifiche non autorizzate. Controlla i permessi del browser.');return}
  try{
    const {key}=await api('/push/key','POST');const reg=await navigator.serviceWorker.register('/prenotazioni/sw.js',{scope:'/prenotazioni/'});
    if(!reg.active){await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Avvio notifiche non completato. Riprova.')),15000);const worker=reg.installing||reg.waiting;if(!worker){clearTimeout(timeout);reject(Error('Avvio notifiche non completato. Riprova.'));return}const ready=()=>{if(worker.state==='activated'){clearTimeout(timeout);resolve()}else if(worker.state==='redundant'){clearTimeout(timeout);reject(Error('Avvio notifiche non riuscito.'))}};worker.addEventListener('statechange',ready);ready()})}
    let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeKey(key)});
    const ua=navigator.userAgent,label=/iPhone|iPad/.test(ua)?'Apple mobile':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':/Mac/.test(ua)?'Mac':'Browser desktop';
    await api('/push/subscribe','POST',{endpoint:sub.endpoint,label});toast('Notifiche push attivate su questo dispositivo.');await renderView();
  }catch(e){toast(e.message||'Impossibile attivare le notifiche push.')}
}
async function disableAlerts(){const sub=await currentPush();if(sub){await api('/push/unsubscribe','POST',{endpoint:sub.endpoint});await sub.unsubscribe()} }
async function notificationsView(view){const [data,devices]=await Promise.all([api('/notifications'),api('/push/devices')]);let active=false,currentId='';
  try{const sub=await currentPush();if(sub){const status=await api('/push/status','POST',{endpoint:sub.endpoint});active=status.active;currentId=status.id}}catch{}
  view.innerHTML=`<section class="panel"><div class="panel-head"><h2>Notifiche</h2>${data.notifications.some(n=>!n.seen)?'<button class="btn btn-secondary" data-action="read-notifications">Segna come lette</button>':''}</div><div class="notice"><strong>Notifiche sul dispositivo</strong><p>${active?'Attive su questo browser. Restano attive anche a portale chiuso, finché non esci.':pushSupported()?'Attivale per ricevere avvisi anche a portale chiuso.':'Questo browser non supporta le notifiche push. Su iPhone può essere necessario aggiungere il sito alla schermata Home.'}</p><div class="row-actions">${active?'<button class="btn btn-secondary" data-action="test-push">Invia prova</button><button class="btn btn-ghost" data-action="disable-alerts">Disattiva</button>':pushSupported()?'<button class="btn btn-secondary" data-action="enable-alerts">Attiva notifiche push</button>':''}</div></div><div class="divider"></div><div class="list">${data.notifications.map(n=>`<article class="list-row"><div><h3>${esc(n.message)}</h3><p class="muted">${esc(fmtStamp(n.created))}</p></div>${n.seen?'':'<span class="tag">Nuova</span>'}</article>`).join('')||'<div class="empty-state">Non ci sono ancora notifiche.</div>'}</div></section>${devices.devices.length?`<section class="panel device-panel"><h2 class="section-title">Dispositivi registrati</h2><div class="list">${devices.devices.map(d=>`<article class="list-row"><div><strong>${esc(d.label)}${d.id===currentId?' · Questo dispositivo':''}</strong><p class="help">${esc(fmtStamp(d.created))}</p></div><button class="btn btn-secondary" data-action="remove-device" data-id="${esc(d.id)}" data-current="${d.id===currentId}">Rimuovi</button></article>`).join('')}</div></section>`:''}`}
async function updateUnread(){if(state.role!=='teacher')return;try{const d=await api('/notifications/summary');if(state.role!=='teacher')return;
  if(d.unread!==state.unread){state.unread=d.unread;renderTop()}
}catch{}}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action;
  try{
    if(a==='close')closeModal();
    else if(a==='reveal'){const input=b.parentElement.querySelector('input');input.type=input.type==='password'?'text':'password'}
    else if(a==='teacher-login')teacherLogin();else if(a==='setup')setupForm();
    else if(a==='logout'){if(state.role==='teacher'){try{await disableAlerts()}catch{}}await api('/logout','POST');const zone=state.timezone;state={role:null,csrf:'',setup:false,timezone:zone,tab:'calendar',date:'',view:'week',preview:false,slots:[],dayRules:[],bookings:[],unread:0,bookingSlot:null};const me=await api('/me');state.setup=me.setup;landing()}
    else if(a==='toggle-preview'){state.preview=!state.preview;state.tab='calendar';closeModal();await workspace()}
    else if(a==='tab'||a==='go-bookings'||a==='all-bookings'){state.tab=a==='go-bookings'||a==='all-bookings'?'bookings':b.dataset.tab;state.bookingSlot=a==='go-bookings'?Number(b.dataset.id):null;closeModal();await workspace()}
    else if(a==='prev'||a==='next'||a==='today'){if(a==='today')state.date=today();else moveDate(a==='prev'?-1:1);await renderView()}
    else if(a==='calendar-view'){state.view=b.dataset.view;await renderView()}
    else if(a==='calendar-day'){state.date=b.dataset.day;state.view='day';await renderView()}
    else if(a==='week-day'){state.date=b.dataset.day;await renderView()}
    else if(a==='day-rule'){dayRuleModal(b.dataset.day)}
    else if(a==='custom-day-slots'){newSlot(b.closest('form').elements.day.value)}
    else if(a==='slot-availability'){const open=b.dataset.open==='1';await api('/slots/'+b.dataset.id+'/availability','POST',{open});closeModal();toast(open?'Fascia riaperta':'Fascia chiusa');await renderView()}
    else if(a==='weekly-availability'){await weeklyModal()}
    else if(a==='toggle-availability'){state.manageAvailability=!state.manageAvailability;await renderView()}
    else if(a==='teacher-lesson')teacherLessonModal(b.dataset.id);
    else if(a==='refresh')await renderView();else if(a==='slot')slotModal(b.dataset.id);else if(a==='new-slot')newSlot();else if(a==='edit-slot')editSlot(Number(b.dataset.id));else if(a==='new-invite')inviteModal();
    else if(a==='booking-code')bookingCode(b.dataset.id);else if(a==='recover')recoverModal();
    else if(a==='delete-slot'&&confirm('Eliminare questa disponibilità?')){await api('/slots/'+b.dataset.id,'DELETE');closeModal();toast('Disponibilità eliminata');await renderView()}
    else if(a==='cancel-booking'&&confirm('Annullare questa prenotazione?')){await api('/bookings/'+b.dataset.id+'/cancel','POST');closeModal();toast('Prenotazione annullata');await renderView();await updateUnread()}
    else if(a==='anonymize'&&confirm('Rimuovere definitivamente nome, email e richieste da questa prenotazione?')){await api('/bookings/'+b.dataset.id+'/anonymize','POST');toast('Dati personali rimossi');await renderView()}
    else if(a==='revoke'&&confirm('Revocare questa chiave? Gli studenti che la usano perderanno l’accesso.')){await api('/invites/'+b.dataset.id+'/revoke','POST');toast('Chiave revocata');await renderView()}
    else if(a==='copy'){const input=document.getElementById(b.dataset.target);await copyText(input.value,input)}
    else if(a==='copy-google-settings'){await copyText(document.querySelector('a[href^="https://calendar.google.com/calendar/r/settings/addbyurl"]').href)}
    else if(a==='rotate'&&confirm('Rigenerare l’indirizzo? Gli abbonamenti esistenti smetteranno di funzionare.')){await api('/feed/rotate','POST');toast('Indirizzo rigenerato');await renderView()}
    else if(a==='download-calendar'){await downloadCalendar(b.dataset.id)}
    else if(a==='google'){connectGoogle()}
    else if(a==='google-sync'){await api('/google/sync','POST');toast('Sincronizzazione accodata');await renderView()}
    else if(a==='google-disconnect'&&confirm('Scollegare Google? Gli eventi già creati rimarranno nel calendario Google.')){await api('/google/disconnect','POST');toast('Google scollegato');await renderView()}
    else if(a==='retry-sync'){await api('/sync/retry','POST');toast('Nuovo tentativo avviato');await renderView()}
    else if(a==='test-email'){await api('/notifications/test-email','POST');toast('Email di prova accodata')}
    else if(a==='enable-alerts')await enableAlerts();
    else if(a==='disable-alerts'){await disableAlerts();toast('Notifiche push disattivate');await renderView()}
    else if(a==='test-push'){const sub=await currentPush();if(!sub)throw Error('Dispositivo non registrato.');await api('/push/test','POST',{endpoint:sub.endpoint});toast('Notifica di prova accodata')}
    else if(a==='remove-device'&&confirm('Rimuovere questo dispositivo dalle notifiche?')){if(b.dataset.current==='true')await disableAlerts();else await api('/push/remove','POST',{id:b.dataset.id});toast('Dispositivo rimosso');await renderView()}
    else if(a==='read-notifications'){await api('/notifications/read','POST');await updateUnread();await renderView()}
  }catch(err){toast(err.message)}
});
document.addEventListener('change',async e=>{
  if(e.target.matches('[data-calendar-date]')&&e.target.value){state.date=e.target.value;await renderView()}
  else if(e.target.matches('#rule-day')){const form=e.target.form;if(e.target.value)await loadDayRule(form);else form.querySelector('[type=submit]').disabled=true}
  else if(e.target.matches('#rule-policy'))updateRuleFields(e.target.form);
  else if(e.target.matches('#lesson-duration')){
    const form=e.target.form,start=form.elements.flex_start?.value;
    const slot=state.slots.find(s=>s.start===start&&String(s.source_id)===form.elements.slot_id.value);
    const info=slot?.duration_details?.[e.target.value],target=document.querySelector('#duration-details');
    if(info&&target)target.innerHTML=otherStudents(info);
  }
});
document.addEventListener('submit',async e=>{
  const form=e.target;if(!form.dataset.form)return;e.preventDefault();const kind=form.dataset.form;
  const body=Object.fromEntries(new FormData(form));const submit=form.querySelector('[type=submit]');if(submit)submit.disabled=true;
  try{
    if(kind==='student-login'||kind==='teacher-login'){rememberSession=form.elements.remember.checked;const d=await api('/login','POST',{key:body.key,role:kind==='teacher-login'?'teacher':'student'});await loggedIn(d)}
    else if(kind==='setup'){const d=await api('/setup','POST',body);await loggedIn(d);toast('Area docente configurata')}
    else if(kind==='weekly-availability'){body.enabled=form.elements.enabled.checked;body.days=new FormData(form).getAll('days').map(Number);body.capacity=Number(body.capacity);body.min_duration=Number(body.min_duration);body.max_duration=Number(body.max_duration);await api('/weekly-availability','POST',body);closeModal();toast('Orario settimanale aggiornato');await renderView()}
    else if(kind==='slot'){body.capacity=Number(body.capacity);body.weeks=Number(body.weeks);if(body.duration_minutes!=='flex')body.duration_minutes=Number(body.duration_minutes);body.reopen=form.elements.reopen.checked;const d=await api('/slots','POST',body);state.date=body.day;closeModal();toast(d.skipped?`${d.count} fasce salvate, ${d.skipped} sovrapposte saltate`:`${d.count} fasce salvate`);await renderView()}
    else if(kind==='edit-slot'){body.capacity=Number(body.capacity);await api('/slots/'+body.id,'PATCH',body);state.date=body.day;closeModal();toast('Fascia aggiornata');await renderView()}
    else if(kind==='day-rule'){const mode=['inherit','closed','open'].includes(body.policy)?body.policy:'limit';const capacity=body.policy==='group'?Number(body.capacity):1;await api('/day-rules','POST',{day:body.day,mode,capacity});state.date=body.day;closeModal();toast(mode==='open'?'Giornata aperta':'Regola del giorno salvata');await renderView()}
    else if(kind==='book'){body.slot_id=Number(body.slot_id);body.duration_minutes=Number(body.duration_minutes);body.consent=!!body.consent;body.share_first_name=!!body.share_first_name;const d=await api('/bookings','POST',body);closeModal();toast('Prenotazione confermata');state.tab='bookings';state.bookingSlot=null;await workspace();bookingCode(d.id,d)}
    else if(kind==='recover'){await api('/bookings/recover','POST',body);closeModal();toast('Prenotazione recuperata');await renderView()}
    else if(kind==='invite'){const d=await api('/invites','POST',body);showModal('Chiave creata',`<p class="muted">Copia e conserva questa chiave. Non sarà mostrata di nuovo.</p><div class="copyline"><input id="new-key" readonly value="${esc(d.key)}" aria-label="Nuova chiave"><button class="btn btn-secondary" data-action="copy" data-target="new-key">Copia</button></div><div class="divider"></div><button class="btn btn-primary full" data-action="close">Fatto</button>`);await renderView()}
    else if(kind==='settings'){await api('/settings','POST',body);state.timezone=body.timezone;state.date=today();renderTop();toast('Profilo salvato');await renderView()}
    else if(kind==='password'){await api('/password','POST',body);form.reset();toast('Password aggiornata. Le altre sessioni docente sono state chiuse.')}
  }catch(err){formError(form,err.message)}finally{if(submit)submit.disabled=false}
});
async function init(){try{const me=await api('/me');Object.assign(state,me);state.date=today();if(state.role){const params=new URLSearchParams(location.search);if(state.role==='teacher'){if(params.get('view')==='notifications')state.tab='notifications';else if(params.has('google'))state.tab='settings'}await workspace();await updateUnread();if(params.get('google')==='connected')toast('Google Calendar collegato');else if(params.get('google')==='cancelled')toast('Collegamento Google annullato')}else landing()}catch(e){landing();toast('Server non raggiungibile. Ricarica la pagina.')}}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',async e=>{if(e.data==='open-notifications'&&state.role==='teacher'){state.tab='notifications';await workspace()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateUnread()});
init();setInterval(updateUnread,30000);
})();
