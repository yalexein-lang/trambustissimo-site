(() => {
  const api='https://duello-teca-api.yalexein.workers.dev';
  const $=id=>document.getElementById(id), status=$('status');
  const el=(tag,value)=>{const n=document.createElement(tag);n.textContent=value??'';return n};
  let users=[];
  async function request(path,body){
    const token=localStorage.getItem('duello-auth-session');
    if(!token)throw Error('Accedi prima dal sito Duello Teca.');
    const r=await fetch(api+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store'});
    if(r.status===403)throw Error('Accesso riservato agli amministratori.');
    if(r.status===401)throw Error('Sessione non valida. Accedi nuovamente.');
    if(!r.ok)throw Error('Operazione non riuscita ('+r.status+').');return r.json();
  }
  function render(){
    $('users').replaceChildren();const term=$('filter').value.toLowerCase();
    for(const u of users.filter(u=>u.username.includes(term))){
      const tr=el('tr');for(const v of [u.username,u.suspended?'Sospeso':'Attivo',new Date(u.created_at).toLocaleDateString('it-IT'),u.revision??'—'])tr.append(el('td',v));
      const actions=el('td');for(const [action,label] of [[u.suspended?'reactivate':'suspend',u.suspended?'Riattiva':'Sospendi'],['revoke_sessions','Revoca sessioni']]){const b=el('button',label);b.onclick=async()=>{if(!confirm(label+' per '+u.username+'?'))return;b.disabled=true;try{await request('/admin/users/action',{username:u.username,action});await refresh();}catch(e){status.textContent=e.message;}finally{b.disabled=false;}};actions.append(b);}tr.append(actions);$('users').append(tr);
    }
  }
  async function refresh(){try{const [u,a]=await Promise.all([request('/admin/users'),request('/admin/audit')]);users=u.users;render();$('audit').replaceChildren(...a.events.map(e=>el('li',new Date(e.created_at).toLocaleString('it-IT')+' · '+e.actor+' · '+e.action+' · '+e.target)));$('dashboard').hidden=false;status.textContent='Utenti caricati: '+users.length;}catch(e){$('dashboard').hidden=true;status.textContent=e.message;}}
  $('filter').oninput=render;$('refresh').onclick=refresh;refresh();
})();
