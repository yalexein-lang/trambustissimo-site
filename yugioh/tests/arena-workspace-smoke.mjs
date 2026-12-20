// Run with node yugioh/tests/arena-workspace-smoke.mjs on macOS, or set CHROME_BIN.
// The local table is a message bridge fixture. No account or duel is created.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
let origin;
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, origin);
    if (url.pathname.startsWith('/test-arena/')) {
      res.setHeader('Content-Type', 'text/html');
      res.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><h1>Tavolo di prova</h1>
        <script>
        parent.postMessage({type:'duello-arena.bridge-ready'}, '${origin}');
        addEventListener('message', e => {
          if (e.data.type === 'duello-arena.import-deck') parent.postMessage({type:'duello-arena.deck-ready',message:'Mazzo pronto'}, '${origin}');
          if (e.data.type === 'test-active') parent.postMessage({type:'duello-arena.duel-state',active:true}, '${origin}');
        });
        </script>`);
      return;
    }
    const requested = path.resolve(root, '.' + decodeURIComponent(url.pathname === '/yugioh/' ? '/yugioh/index.html' : url.pathname));
    if (!requested.startsWith(root + path.sep) || !(await stat(requested)).isFile()) throw Error('Not found');
    let data = await readFile(requested);
    if (requested.endsWith('/yugioh/index.html')) data = Buffer.from(data.toString().replace('https://arena.alessandroguardascione.com/millenniumarena/', origin + '/test-arena/'));
    res.setHeader('Content-Type', mime[path.extname(requested)] || 'application/octet-stream'); res.end(data);
  } catch { res.statusCode = 404; res.end('Not found'); }
});
await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
origin = `http://127.0.0.1:${server.address().port}`;
const profile = await mkdtemp(path.join(tmpdir(), 'arena-site-'));
const chrome = spawn(process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'
], { stdio: 'ignore' });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function eventually(fn) {
  let error;
  for (let i = 0; i < 150; i++) {
    try { const result = await fn(); if (result) return result; } catch (e) { error = e; }
    await sleep(100);
  }
  throw error || Error('Browser check timed out');
}
let socket;
try {
  const port = await eventually(async () => (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]);
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0; const pending = new Map(), exceptions = [];
  socket.onmessage = ({ data }) => {
    const msg = JSON.parse(data), p = pending.get(msg.id);
    if (p) { pending.delete(msg.id); msg.error ? p.reject(Error(msg.error.message)) : p.resolve(msg.result); }
    if (msg.method === 'Runtime.exceptionThrown') exceptions.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id; pending.set(n, { resolve, reject }); socket.send(JSON.stringify({ id: n, method, params }));
  });
  const evaluate = async expression => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.text);
    return r.result.value;
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    if (location.origin === '${origin}') localStorage.setItem('duello-teca.collections.v1', JSON.stringify([
      {id:'test-deck',name:'Timelord',kind:'deck',cards:['33015627','62279055']}
    ]));
  ` });
  for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1440, 900]]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 800 });
    await send('Page.navigate', { url: origin + '/yugioh/?smoke=' + width });
    await eventually(() => evaluate(`location.search === '?smoke=${width}' && !!document.querySelector('[data-view="arena"]') && document.readyState === 'complete'`));
    await evaluate(`document.querySelector('[data-view="arena"]').click()`);
    await eventually(() => evaluate(`!!document.querySelector('#arena .arena-mode-card')`));
    const layout = await evaluate(`(() => {const a=document.querySelector('#arena'), r=a.getBoundingClientRect();return {left:r.left,right:r.right,scroll:document.documentElement.scrollWidth,modes:a.querySelectorAll('.arena-mode-card').length};})()`);
    assert.ok(layout.left >= 0 && layout.right <= width + 1 && layout.scroll <= width + 1 && layout.modes === 2, `Landing ${width}: ${JSON.stringify(layout)}`);
    if (process.env.SITE_SCREENSHOT && width === 390) {
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      await writeFile(process.env.SITE_SCREENSHOT.replace(/\.png$/, '-landing.png'), Buffer.from(shot.data, 'base64'));
    }
    await evaluate(`document.querySelector('#arena .arena-mode-card').click()`);
    await evaluate(`renderArena()`);
    try { await eventually(() => evaluate(`document.querySelector('#arena .arena-status')?.textContent === 'Mazzo pronto'`)); }
    catch (error) {
      const state = await evaluate(`({status:document.querySelector('#arena .arena-status')?.textContent, frame:document.querySelector('#arena iframe')?.src})`);
      throw Error(`${error.message}: ${JSON.stringify({state,exceptions})}`);
    }
    if (width > 760) await evaluate(`document.querySelector('#arena .arena-expand').click()`);
    const focus = await evaluate(`(() => {const r=document.querySelector('#arena iframe').getBoundingClientRect(),b=document.querySelector('#arena .arena-focus-bar').getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,barBottom:b.bottom};})()`);
    assert.ok(focus.x <= 1 && focus.y >= focus.barBottom - 1 && focus.right >= width - 1 && focus.bottom >= height - 1, `Focused ${width}: ${JSON.stringify(focus)}`);
    if (process.env.SITE_SCREENSHOT && width === 390) {
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      await writeFile(process.env.SITE_SCREENSHOT, Buffer.from(shot.data, 'base64'));
    }
    await evaluate(`document.querySelector('#arena .arena-exit-focus').click()`);
    assert.equal(await evaluate(`document.body.classList.contains('arena-focus-active')`), false);
    await evaluate(`document.querySelector('#arena iframe').contentWindow.postMessage({type:'test-active'}, '${origin}')`);
    await sleep(100);
    await evaluate(`window.confirm=()=>false;document.querySelectorAll('#arena .arena-mode-card')[1].click()`);
    assert.equal(await evaluate(`document.querySelector('#arena .arena-duel-table').dataset.route`), 'allenamento');
  }
  console.log('Site Arena checks passed at four viewport sizes.');
} finally {
  socket?.close(); chrome.kill(); server.close(); await sleep(300);
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
