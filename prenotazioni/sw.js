self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
  event.waitUntil(self.registration.showNotification('Agenda Lezioni',{
    body:'C’è un aggiornamento alle prenotazioni. Apri il portale per i dettagli.',
    tag:'agenda-booking',icon:'/prenotazioni/static/mark.svg'
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const client=windows.find(c=>new URL(c.url).origin===self.location.origin&&new URL(c.url).pathname.startsWith('/prenotazioni/'));
    if(client){await client.focus();client.postMessage('open-notifications');return}
    await self.clients.openWindow('/prenotazioni/?view=notifications');
  })());
});
