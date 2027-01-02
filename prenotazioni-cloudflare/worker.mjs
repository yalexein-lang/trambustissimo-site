const PREFIX = '/prenotazioni';
const UPSTREAM = 'https://agenda-lezioni-private.minihornbill16.chatgpt.site';
const FRONTEND = 'https://trambustissimo.com';
const API_METHODS = ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE', 'PUT'];
const SESSION_TOKEN = /^[a-f0-9]{64}$/;

function cors(response) {
  const headers = new Headers(response.headers);
  headers.set('Access-Control-Allow-Origin', FRONTEND);
  headers.set('Access-Control-Allow-Methods', API_METHODS.join(', '));
  headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-CSRF-Token');
  headers.set('Access-Control-Expose-Headers', 'X-Agenda-Session, Content-Disposition');
  headers.append('Vary', 'Origin');
  headers.set('Cache-Control', 'no-store');
  return new Response(response.body, {status: response.status, headers});
}

function parseToken(value) {
  const match = /^Bearer ([a-f0-9]{64})$/.exec(value || '');
  return match ? match[1] : '';
}

function apiError(message, status, external = false) {
  const response = new Response(JSON.stringify({error: message}), {
    status, headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}
  });
  return external ? cors(response) : response;
}

function rewriteAsset(text, path) {
  if (path === '/' || path === '/static/app.js' || path === '/sw.js') {
    text = text.replaceAll('href="/static/', `href="${PREFIX}/static/`)
      .replaceAll('src="/static/', `src="${PREFIX}/static/`)
      .replaceAll('href="/api/', `href="${PREFIX}/api/`)
      .replaceAll('href="/"', `href="${PREFIX}/"`);
  }
  if (path === '/static/app.js') {
    text = text.replaceAll("fetch('/api'", `fetch('${PREFIX}/api'`)
      .replaceAll("getRegistration('/')", `getRegistration('${PREFIX}/')`)
      .replaceAll("register('/sw.js')", `register('${PREFIX}/sw.js')`);
  }
  if (path === '/sw.js') {
    text = text.replaceAll("'/static/", `'${PREFIX}/static/`)
      .replaceAll("openWindow('/?", `openWindow('${PREFIX}/?`)
      .replaceAll('new URL(c.url).origin===self.location.origin',
        `new URL(c.url).origin===self.location.origin&&new URL(c.url).pathname.startsWith('${PREFIX}/')`);
  }
  if (path === '/static/manifest.webmanifest') {
    const manifest = JSON.parse(text);
    for (const key of ['start_url', 'scope']) {
      if (typeof manifest[key] === 'string' && manifest[key].startsWith('/')) manifest[key] = PREFIX + manifest[key];
    }
    for (const icon of manifest.icons || []) {
      if (typeof icon.src === 'string' && icon.src.startsWith('/')) icon.src = PREFIX + icon.src;
    }
    text = JSON.stringify(manifest);
  }
  return text;
}

function sessionCookie(headers) {
  const cookie = (headers.get('Cookie') || '').split(';').map(value => value.trim())
    .find(value => value.startsWith('agenda_session='));
  return cookie || '';
}

async function signedClient(request, secret, path) {
  const ip = request.headers.get('CF-Connecting-IP') || '';
  if (!secret || !/^[0-9a-fA-F:.]{3,45}$/.test(ip)) return null;
  const stamp = String(Math.floor(Date.now() / 1000));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret),
    {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  const message = 'v1\n' + stamp + '\n' + ip + '\n' + request.method + '\n' + path;
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message)));
  return [stamp, ip, Array.from(signature, byte => byte.toString(16).padStart(2, '0')).join('')].join(',');
}

export async function handle(request, fetchUpstream = fetch, env = {}) {
  const url = new URL(request.url);
  if (url.hostname.endsWith('.workers.dev') && url.pathname === '/') {
    url.pathname = PREFIX + '/';
    return Response.redirect(url, 308);
  }
  if (url.hostname.endsWith('.workers.dev') && url.pathname !== PREFIX && !url.pathname.startsWith(PREFIX + '/')) {
    return new Response('Pagina non trovata', {status: 404});
  }
  if (url.pathname !== PREFIX && !url.pathname.startsWith(PREFIX + '/')) return fetchUpstream(request);
  if (url.pathname === PREFIX) {
    url.pathname += '/';
    return Response.redirect(url, 308);
  }
  const origin = request.headers.get('Origin');
  const path = url.pathname.slice(PREFIX.length);
  const isCalendarFeed = /^\/calendar\/[a-f0-9]{64}\.ics$/.test(path) && ['GET', 'HEAD'].includes(request.method);
  const isApi = path.startsWith('/api/');
  const external = origin === FRONTEND && isApi;
  const oauthStart = origin === FRONTEND && path === '/oauth/start' && request.method === 'POST';
  if (request.method === 'OPTIONS' && external) {
    const method = request.headers.get('Access-Control-Request-Method');
    if (!API_METHODS.includes(method)) return apiError('Metodo non consentito', 405, true);
    return cors(new Response(null, {status: 204}));
  }
  if (!API_METHODS.includes(request.method)) return apiError('Metodo non consentito', 405, external);
  if ((isApi && origin && origin !== url.origin && !external) ||
      (!['GET', 'HEAD'].includes(request.method) && origin !== url.origin && !external && !oauthStart)) {
    return apiError('Origine non valida', 403, external);
  }
  if (path === '/oauth/start' && !oauthStart) return apiError('Origine non valida', 403);
  const target = new URL(UPSTREAM);
  target.pathname = oauthStart ? '/api/google/connect' : path;
  target.search = url.search;
  const headers = new Headers();
  for (const name of ['Accept', 'Content-Type', 'X-CSRF-Token']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  let token = external ? parseToken(request.headers.get('Authorization')) : '';
  if (external && request.headers.has('Authorization') && !token) return apiError('Sessione non valida', 401, true);
  if (oauthStart) {
    if (!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded')) return apiError('Richiesta non valida', 400);
    const raw = await request.text();
    if (raw.length > 1024) return apiError('Richiesta non valida', 400);
    const form = new URLSearchParams(raw);
    token = form.get('session') || '';
    const csrf = form.get('csrf') || '';
    if (!SESSION_TOKEN.test(token) || !SESSION_TOKEN.test(csrf)) return apiError('Sessione non valida', 401);
    headers.set('X-CSRF-Token', csrf);
    headers.set('Content-Type', 'application/json');
  }
  const cookie = external || oauthStart ? (token ? 'agenda_session=' + token : '') : sessionCookie(request.headers);
  if (cookie) headers.set('Cookie', cookie);
  if (origin === url.origin || external || oauthStart) headers.set('Origin', target.origin);
  if (!['GET', 'HEAD'].includes(request.method)) {
    const signed = await signedClient(request, env.PROXY_SHARED_SECRET, target.pathname);
    if (!signed) return apiError('Proxy non configurato', 503, external);
    headers.set('X-Agenda-Client', signed);
  }
  const options = {method: isCalendarFeed ? 'GET' : request.method, headers, redirect: 'manual'};
  if (!['GET', 'HEAD'].includes(request.method)) {
    options.body = oauthStart ? '{}' : request.body;
    options.duplex = 'half';
  }
  const upstream = await fetchUpstream(new Request(target, options));
  const output = new Headers(upstream.headers);
  output.delete('Access-Control-Allow-Origin');
  output.delete('Access-Control-Allow-Credentials');
  output.delete('X-Agenda-Session');
  const cookies = upstream.headers.getSetCookie ? upstream.headers.getSetCookie() :
    (upstream.headers.get('Set-Cookie') ? [upstream.headers.get('Set-Cookie')] : []);
  output.delete('Set-Cookie');
  for (const value of cookies) {
    if (!value.startsWith('agenda_session=')) continue;
    if (external) {
      const session = value.split(';', 1)[0].slice('agenda_session='.length);
      if (upstream.ok && (path === '/api/login' || path === '/api/setup') && SESSION_TOKEN.test(session)) {
        output.set('X-Agenda-Session', session);
      }
      continue;
    }
    const scoped = value.replace(/;\s*Domain=[^;]*/ig, '').replace(/;\s*Path=[^;]*/ig, '') + `; Path=${PREFIX}/`;
    output.append('Set-Cookie', scoped);
  }
  if (oauthStart && upstream.ok) {
    const data = await upstream.json();
    let destination;
    try { destination = new URL(data.url); } catch { return apiError('Collegamento non riuscito', 502); }
    if (destination.origin !== 'https://accounts.google.com') return apiError('Collegamento non riuscito', 502);
    const headers = new Headers({'Location': destination.href, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer'});
    const callback = PREFIX + '/oauth/google/callback';
    const attributes = '; Path=' + callback + '; HttpOnly; Secure; SameSite=Lax; Max-Age=600';
    headers.append('Set-Cookie', 'agenda_session=' + token + attributes);
    headers.append('Set-Cookie', 'agenda_frontend=1' + attributes);
    return new Response(null, {status: 303, headers});
  }
  const location = output.get('Location');
  if (location) {
    const redirect = new URL(location, target);
    if (redirect.origin === target.origin) output.set('Location', url.origin + PREFIX + redirect.pathname + redirect.search + redirect.hash);
    if (path === '/oauth/google/callback' && /(?:^|;\s*)agenda_frontend=1(?:;|$)/.test(request.headers.get('Cookie') || '') && upstream.status === 303) {
      output.set('Location', FRONTEND + PREFIX + '/' + redirect.search);
      const attributes = '; Path=' + PREFIX + '/oauth/google/callback; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
      output.append('Set-Cookie', 'agenda_session=' + attributes);
      output.append('Set-Cookie', 'agenda_frontend=' + attributes);
    }
  }
  output.set('Cache-Control', 'no-store');
  if (isCalendarFeed) {
    if (!upstream.ok) {
      return new Response(request.method === 'HEAD' ? null : upstream.body, {status: upstream.status, headers: output});
    }
    let body = await upstream.text();
    if (!/^text\/calendar(?:;|$)/i.test(output.get('Content-Type') || '') ||
        !body.startsWith('BEGIN:VCALENDAR\r\n') || !body.endsWith('END:VCALENDAR\r\n')) {
      return new Response(request.method === 'HEAD' ? null : 'Calendario non disponibile', {
        status: 502, headers: {'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store'}
      });
    }
    // RFC 5545 requires a component, even before the first booking.
    // A UTC time zone keeps an empty feed valid without adding fake events.
    if (!/\r\nBEGIN:(?:VEVENT|VTODO|VJOURNAL|VFREEBUSY|VTIMEZONE)\r\n/i.test(body)) {
      body = body.replace(/END:VCALENDAR\r\n$/, 'BEGIN:VTIMEZONE\r\nTZID:Etc/UTC\r\nBEGIN:STANDARD\r\nDTSTART:19700101T000000\r\nTZOFFSETFROM:+0000\r\nTZOFFSETTO:+0000\r\nTZNAME:UTC\r\nEND:STANDARD\r\nEND:VTIMEZONE\r\nEND:VCALENDAR\r\n');
    }
    for (const name of ['Content-Length', 'Content-Encoding', 'ETag', 'Content-MD5', 'Content-Disposition']) output.delete(name);
    output.set('Content-Type', 'text/calendar; charset=utf-8');
    output.set('Content-Length', String(new TextEncoder().encode(body).length));
    output.set('Referrer-Policy', 'no-referrer');
    return new Response(request.method === 'HEAD' ? null : body, {status: upstream.status, headers: output});
  }
  if (request.method === 'GET' && upstream.ok && ['/', '/static/app.js', '/sw.js', '/static/manifest.webmanifest'].includes(path)) {
    const contentType = output.get('Content-Type') || '';
    if (/text\/html|javascript|json|manifest/i.test(contentType)) {
      const body = rewriteAsset(await upstream.text(), path);
      for (const name of ['Content-Length', 'Content-Encoding', 'ETag', 'Content-MD5']) output.delete(name);
      return new Response(body, {status: upstream.status, headers: output});
    }
  }
  const response = new Response(upstream.body, {status: upstream.status, headers: output});
  return external ? cors(response) : response;
}

export default {
  fetch(request, env) { return handle(request, fetch, env); },
  scheduled(_event, _env, ctx) {
    // The portal processes its persistent notification queue on API requests.
    ctx.waitUntil(fetch(UPSTREAM + '/api/me', {redirect: 'error', cache: 'no-store'})
      .then(response => { if (!response.ok) throw new Error('Queue unavailable'); }));
  }
};
