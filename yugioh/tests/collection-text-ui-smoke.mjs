// Run with node yugioh/tests/collection-text-ui-smoke.mjs on macOS, or set CHROME_BIN.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const filename = path.resolve(root, '.' + decodeURIComponent(url.pathname === '/yugioh/' ? '/yugioh/index.html' : url.pathname));
    if (!filename.startsWith(root + path.sep) || !(await stat(filename)).isFile()) throw Error();
    res.setHeader('Content-Type', mime[path.extname(filename)] || 'application/octet-stream');
    res.end(await readFile(filename));
  } catch { res.statusCode = 404; res.end('Not found'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
const profile = await mkdtemp(path.join(tmpdir(), 'duello-collection-text-smoke-'));
const chrome = spawn(process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', '--disable-gpu', '--disable-background-networking', '--no-first-run',
  '--no-default-browser-check', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'
], { stdio: 'ignore' });
let launchError;
chrome.on('error', error => { launchError = error; });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function eventually(fn) {
  let error;
  for (let i = 0; i < 150; i++) {
    if (launchError) throw launchError;
    try { const result = await fn(); if (result) return result; } catch (e) { error = e; }
    await sleep(100);
  }
  throw error || Error('Browser check timed out');
}
function bootstrap() {
  localStorage.setItem('duello-teca.collections.v1', JSON.stringify([
    { id: 'test-collection', name: 'Raccolta test', kind: 'collection', cards: ['46986414', '89631139', '46986414'] },
    { id: 'test-deck', name: 'Mazzo test', kind: 'deck', cards: ['46986414', '89631139', '46986414'],
      ydk: { main: ['46986414'], extra: ['89631139'], side: ['46986414'] } },
    { id: 'test-missing', name: 'Senza traduzione', kind: 'collection', cards: ['00000001'] }
  ]));
  localStorage.setItem('duello-binder-test-collection', JSON.stringify(['46986414', '89631139', '46986414']));
  localStorage.setItem('duello-binder-prints-test-collection', JSON.stringify({
    0: { id: '46986414', quantity: 3 }, 2: { id: '46986414', quantity: 2 }
  }));
  const raw = [
    { id: 46986414, name: 'Mago Nero', name_en: 'Dark Magician', frameType: 'effect', type: 'Effect Monster', race: 'Spellcaster', attribute: 'DARK', level: 7 },
    { id: 89631139, name: 'Drago Bianco Occhi Blu', name_en: 'Blue-Eyes White Dragon', frameType: 'normal', type: 'Normal Monster', race: 'Dragon', attribute: 'LIGHT', level: 8 },
    { id: 1, name: 'Carta locale', frameType: 'normal', type: 'Normal Monster', race: 'Dragon', attribute: 'LIGHT', level: 1 }
  ];
  const fetchOriginal = window.fetch.bind(window);
  window.fetch = (input, options) => {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (url.hostname === 'db.ygoprodeck.com' && url.pathname.endsWith('/cardinfo.php'))
      return Promise.resolve(new Response(JSON.stringify({ data: raw }), { headers: { 'Content-Type': 'application/json' } }));
    if (url.hostname === 'db.ygoprodeck.com' && url.pathname.endsWith('/cardsets.php') || url.pathname.endsWith('/catalog-italian-extra.json'))
      return Promise.resolve(new Response('[]', { headers: { 'Content-Type': 'application/json' } }));
    return fetchOriginal(input, options);
  };
  if ('serviceWorker' in navigator) navigator.serviceWorker.register = () => new Promise(() => {});
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.testCopied = text; } } });
  const blobs = new Map(), create = URL.createObjectURL.bind(URL), click = HTMLAnchorElement.prototype.click;
  URL.createObjectURL = blob => { const url = create(blob); blobs.set(url, blob); return url; };
  HTMLAnchorElement.prototype.click = function () {
    if (this.download) {
      window.testDownload = blobs.get(this.href)?.text().then(text => ({ name: this.download, text }));
      return;
    }
    return click.call(this);
  };
}
let socket;
try {
  const port = await eventually(async () => (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]);
  const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  socket = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map(), errors = [];
  socket.onmessage = ({ data }) => {
    const msg = JSON.parse(data), p = pending.get(msg.id);
    if (p) { pending.delete(msg.id); msg.error ? p.reject(Error(msg.error.message)) : p.resolve(msg.result); }
    if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id; pending.set(n, { resolve, reject }); socket.send(JSON.stringify({ id: n, method, params }));
  });
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + bootstrap.toString() + ')()' });
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 800 });
    await send('Page.navigate', { url: origin + '/yugioh/?test=' + width });
    try {
      await eventually(() => evaluate('document.querySelector("#stage")?.getAttribute("aria-busy") === "false" && !!window.DuelloCollectionText'));
    } catch (error) {
      const state = await evaluate('({url:location.href,ready:document.readyState,formatter:typeof window.DuelloCollectionText,stage:document.querySelector("#card-slot")?.textContent})');
      throw Error(error.message + ': ' + JSON.stringify({ state, errors }));
    }
    await evaluate('document.querySelector(\'[data-view="collections"]\').click()');
    await eventually(() => evaluate('!!document.querySelector("#group-test-collection .transfer-trigger")'));
    const openExport = group => evaluate('document.querySelector("#group-' + group + ' .transfer-trigger").click()');
    const chooseText = () => evaluate('Array.from(document.querySelectorAll(".transfer-option")).find(b=>b.textContent.includes("Testo / Cardmarket")).click()');
    await openExport('test-collection');
    await chooseText();
    assert.equal(await evaluate('document.querySelector("dialog textarea").value'), '5x Dark Magician\n1x Blue-Eyes White Dragon');
    const bounds = await evaluate('(() => {const r=document.querySelector("dialog").getBoundingClientRect();return [r.left,r.right]})()');
    assert.ok(bounds[0] >= 0 && bounds[1] <= width + 1, 'Dialog fits viewport: ' + bounds);
    await evaluate('Array.from(document.querySelectorAll("dialog button")).find(b=>b.textContent==="Copia testo").click()');
    assert.equal(await eventually(() => evaluate('window.testCopied')), '5x Dark Magician\n1x Blue-Eyes White Dragon');
    await evaluate('Array.from(document.querySelectorAll("dialog button")).find(b=>b.textContent==="Scarica .txt").click()');
    assert.deepEqual(await evaluate('window.testDownload'), { name: 'Raccolta test.txt', text: '5x Dark Magician\n1x Blue-Eyes White Dragon\n' });
    await evaluate('(() => {const s=document.querySelector("dialog select");s.value="italian";s.dispatchEvent(new Event("change"))})()');
    assert.equal(await evaluate('document.querySelector("dialog textarea").value'), '5x Mago Nero\n1x Drago Bianco Occhi Blu');
    await evaluate('document.querySelector("dialog").close()');
    await openExport('test-deck'); await chooseText();
    await evaluate('(() => {const s=document.querySelectorAll("dialog select")[1];s.value="side";s.dispatchEvent(new Event("change"))})()');
    assert.equal(await evaluate('document.querySelector("dialog textarea").value'), '1x Dark Magician');
    await evaluate('document.querySelector("dialog").close()');
    await openExport('test-missing'); await chooseText();
    assert.equal(await evaluate('Array.from(document.querySelectorAll("dialog button")).find(b=>b.textContent==="Copia testo").disabled'), true);
    await evaluate('document.querySelector("dialog").close()');
  }
  console.log('Collection text UI passed at mobile and desktop sizes.');
} finally {
  socket?.close();
  if (chrome.exitCode === null && !launchError) { chrome.kill(); await once(chrome, 'exit').catch(() => {}); }
  await new Promise(resolve => server.close(resolve));
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
