import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from './worker.mjs';

test('il dominio del Worker apre il percorso delle prenotazioni', async () => {
  const response = await handle(new Request('https://example.workers.dev/'));
  assert.equal(response.status, 308);
  assert.equal(response.headers.get('Location'), 'https://example.workers.dev/prenotazioni/');
  assert.equal((await handle(new Request('https://example.workers.dev/altro'))).status, 404);
});

test('gli asset sono adattati al percorso', async () => {
  const response = await handle(new Request('https://example.workers.dev/prenotazioni/'), async () =>
    new Response('<script src="/static/app.js"></script><a href="/">Home</a>', {headers: {'Content-Type': 'text/html'}}));
  assert.match(await response.text(), /src="\/prenotazioni\/static\/app.js"/);
});

test('le richieste di modifica rifiutano origini estranee', async () => {
  const response = await handle(new Request('https://example.workers.dev/prenotazioni/api/login', {
    method: 'POST', headers: {Origin: 'https://example.org'}
  }));
  assert.equal(response.status, 403);
});

const feed = 'https://example.workers.dev/prenotazioni/calendar/' + 'a'.repeat(64) + '.ics';
const emptyCalendar = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Agenda Lezioni//IT\r\nEND:VCALENDAR\r\n';
const icalResponse = body => new Response(body, {headers: {'Content-Type': 'text/calendar; charset=utf-8'}});

test('il calendario vuoto ha un componente valido senza appuntamenti fittizi', async () => {
  const response = await handle(new Request(feed), async () => icalResponse(emptyCalendar));
  assert.equal(response.status, 200);
  const body = await response.text();
  assert.match(body, /BEGIN:VTIMEZONE\r\nTZID:Etc\/UTC/);
  assert.doesNotMatch(body, /BEGIN:VEVENT/);
  assert.equal(Number(response.headers.get('Content-Length')), new TextEncoder().encode(body).length);
});

test('HEAD verifica il calendario tramite GET senza restituire un corpo', async () => {
  const response = await handle(new Request(feed, {method: 'HEAD'}), async request => {
    assert.equal(request.method, 'GET');
    return icalResponse(emptyCalendar);
  });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '');
  assert.match(response.headers.get('Content-Type'), /^text\/calendar/);
});

test('un calendario con eventi rimane identico', async () => {
  const event = emptyCalendar.replace('END:VCALENDAR', 'BEGIN:VEVENT\r\nUID:test\r\nDTSTAMP:20261230T090000Z\r\nDTSTART:20270101T090000Z\r\nDTEND:20270101T100000Z\r\nEND:VEVENT\r\nEND:VCALENDAR');
  const response = await handle(new Request(feed), async () => icalResponse(event));
  assert.equal(await response.text(), event);
});

test('un token non valido non genera un calendario', async () => {
  const response = await handle(new Request(feed, {method: 'HEAD'}), async () => new Response('Not found', {status: 404}));
  assert.equal(response.status, 404);
  assert.equal(await response.text(), '');
});
