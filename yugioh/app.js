if(typeof document==='undefined'){
const SNAP='duello-yugioh-offline-snapshot-v1', RUNTIME='duello-yugioh-runtime-v1';
const manifest={id:'/yugioh/',name:'Duello Teca',short_name:'Duello Teca',start_url:'/yugioh/',scope:'/yugioh/',display:'standalone',background_color:'#17171b',theme_color:'#20232f',icons:[{src:'/yugioh/app.js?icon=192',sizes:'192x192',type:'image/svg+xml',purpose:'any'},{src:'/yugioh/app.js?icon=512',sizes:'512x512',type:'image/svg+xml',purpose:'any'}]};
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil((async()=>{const c=await caches.open(SNAP);const price=self.location.origin+'/yugioh/__duello_prices__';if(!await c.match(price)){const keys=await c.keys();const k=keys.find(k=>new URL(k.url).pathname==='/yugioh/catalog.js');if(k){try{const r=await c.match(k);const m=(await r.text()).match(/window\.cardmarketSnapshot\s*=\s*(\{[^\n]+\});/);if(m){const v=JSON.parse(m[1]);if(v.cards)await c.put(price,new Response(JSON.stringify(v),{headers:{'Content-Type':'application/json'}}))}}catch{}}}await self.clients.claim()})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).pathname.startsWith('/api/profile'))return;const u=new URL(e.request.url);if(u.origin===self.location.origin&&u.pathname==='/yugioh/app.js'&&u.searchParams.has('manifest')){e.respondWith(new Response(JSON.stringify(manifest),{headers:{'Content-Type':'application/manifest+json'}}));return}if(u.origin===self.location.origin&&u.pathname==='/yugioh/app.js'&&u.searchParams.has('icon')){e.respondWith(new Response('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="96" fill="#20232f"/><rect x="144" y="91" width="224" height="330" rx="18" fill="#332c42" stroke="#e6c997" stroke-width="12"/><path d="M256 150L320 256L256 362L192 256Z" fill="#e6c997"/></svg>',{headers:{'Content-Type':'image/svg+xml'}}));return}e.respondWith((async()=>{const snap=await caches.open(SNAP);const saved=e.request.cache==='reload'?null:await snap.match(e.request,{ignoreSearch:e.request.mode==='navigate'});const shell=u.origin===self.location.origin&&['/yugioh/','/yugioh/index.html','/yugioh/app.js','/yugioh/style.css','/yugioh/catalog.js','/yugioh/collection-text.js'].includes(u.pathname);if(saved&&!shell)return saved;if(!saved&&e.request.cache!=='reload'&&e.request.destination==='image'&&u.hostname==='images.ygoprodeck.com'&&/^\/images\/cards_small\/\d+\.jpg$/.test(u.pathname)){const full=new URL(u);full.pathname=full.pathname.replace('/cards_small/','/cards/');const original=await snap.match(full.href);if(original){try{if(original.type!=='opaque'&&typeof OffscreenCanvas!=='undefined'){const bitmap=await createImageBitmap(await original.clone().blob());const w=Math.min(240,bitmap.width),h=Math.round(bitmap.height*w/bitmap.width);const canvas=new OffscreenCanvas(w,h);canvas.getContext('2d').drawImage(bitmap,0,0,w,h);bitmap.close();const blob=await canvas.convertToBlob({type:'image/jpeg',quality:.85});return new Response(blob,{headers:{'Content-Type':'image/jpeg'}})}}catch{}return original;}}const cache=await caches.open(RUNTIME);try{const r=await fetch(e.request);if(r.ok&&e.request.destination!=='image'&&u.origin===self.location.origin&&shell){try{await cache.put(e.request,r.clone())}catch{}}return r}catch(err){const r=await cache.match(e.request)||saved;if(r)return r;throw err}})())});
}else{
"use strict";

const select = selector => document.querySelector(selector);
const views = [...document.querySelectorAll(".view")];
const stage = select("#stage");
const slot = select("#card-slot");
const dialog = select("#dialog");
const dialogContent = select("#dialog-content");
const query = select("#query");
const inspection = select("#inspection");
const inspectViewport = select("#inspect-viewport");
const inspectPlane = select("#inspect-plane");
const printImageCache = new Map();
const inspectPointers = new Map();
let inspectedCard;
let inspectScale = 1;
let inspectFit = 1;
let inspectX = 0;
let inspectY = 0;
let inspectTap;
let lastCardTap;
let lastInspectionTap;
const keyboardNav = [...document.querySelectorAll(".main-nav [data-view]")];
const collectionKey = "duello-teca.collections.v1";
const languageKey = "duello-teca.face-language.v1";
const editionKey = "duello-teca.editions.v1";
const editionSelections = readEditionSelections();
const favoriteKey = "duello-teca.favorites.v1";
const foilKey = "duello-teca.foil.v1";
const favorites = readFavorites();
const cardCollator = new Intl.Collator("it", { numeric: true, sensitivity: "base" });
const dateFormatter = new Intl.DateTimeFormat("it-IT", { dateStyle: "medium", timeZone: "UTC" });
const numberFormat = new Intl.NumberFormat("it");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let foilEnabled = readFoilSetting();
let tiltEnabled = false;
let tiltOrigin;
let tiltStatus;
let tiltTimer;
let lightFrame = 0;
const light = { x: .34, y: .28 };
let lightTarget = { ...light };
const pageSize = 48;

let catalog;
let deck = [];
let deckTitle = "Sfoglia le carte";
let deckKind = "";
let deckRarity = "";
let deckPool = [];
let deckPoolTitle = "";
let deckFilters = {};
let deckEditionOverrides = new Map();
let position = 0;
let view = "browse";
let type = "all";
let rarityFilter = "";
let resultLimit = pageSize;
let requestState = "loading";
let collections = readCollections();
let toastTimer;
let drag;
let focusMode = false;
let nativeFullscreen = false;
let faceLanguage = readFaceLanguage();
const copyLayouts = new WeakMap();
const titleLayouts = new WeakMap();
const pendingPendulum = new Map();
let pendulumTimer;
const faceObserver = new ResizeObserver(entries => {
  for (const { target } of entries) {
    if (target.classList.contains("card")) fitFaceGeometry(target);
    else if (target.classList.contains("face-box")) fitDescription(target);
    else fitTitle(target.closest(".face-name"));
  }
  updatePrintNote();
});


function item(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}

function control(label, className, handler) {
  const node = item("button", className, label);
  node.type = "button";
  node.addEventListener("click", handler);
  return node;
}

function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS(svg.namespaceURI, "use");
  use.setAttribute("href", "#" + name);
  svg.setAttribute("aria-hidden", "true");
  svg.append(use);
  return svg;
}

function readFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(favoriteKey));
    return new Set(Array.isArray(saved) ? saved.filter(id => typeof id === "string" && /^\d{8,9}$/.test(id)) : []);
  } catch { return new Set(); }
}

function favoriteCards() {
  return [...new Set([...favorites].reverse().map(id => catalog?.byId.get(id)).filter(Boolean))];
}

function favoriteId(card) {
  if (favorites.has(card.id)) return card.id;
  return card.printIds.find(id => favorites.has(id)) || null;
}

function updateFavorites() {
  const button = select("#favorite-card");
  const card = currentCard();
  const active = Boolean(card && favoriteId(card));
  button.disabled = !card;
  button.setAttribute("aria-pressed", String(active));
  button.setAttribute("aria-label", active ? "Rimuovi dai preferiti" : "Aggiungi ai preferiti");
  button.title = button.getAttribute("aria-label");
  select("#favorites-shelf").disabled = !catalog;
}

function markFavorite(card, add = true) {
  if (!card) return;
  const existing = favoriteId(card);
  if (add && existing) {
    announce("La carta è già nei preferiti");
    return;
  }
  if (!add && !existing) return;
  if (add) favorites.add(card.id);
  else favorites.delete(existing);
  try {
    localStorage.setItem(favoriteKey, JSON.stringify([...favorites]));
    announce(add ? "Aggiunta ai preferiti" : "Rimossa dai preferiti");
  } catch {
    announce("Preferiti aggiornati per questa sessione");
  }
  if (!add && deckKind === "favorites") {
    deck = deck.filter(entry => entry.id !== card.id);
    deckPool = deckPool.filter(entry => entry.id !== card.id);
    position = Math.max(0, Math.min(position, deck.length - 1));
    renderCard();
  } else updateFavorites();
}

function openFavorites() {
  if (!catalog) return;
  if (dialog.open) dialog.close();
  const cards = favoriteCards();
  setDeck(cards, "Preferiti", 0, { kind: "favorites" });
}

function readEditionSelections() {
  try {
    const saved = JSON.parse(localStorage.getItem(editionKey));
    if (Array.isArray(saved)) {
      return new Map(saved.filter(pair => Array.isArray(pair) &&
        /^\d{8,9}$/.test(pair[0]) && (typeof pair[1] === "string" || pair[1] === null)));
    }
  } catch { /* An unavailable preference does not affect the catalogue. */ }
  return new Map();
}

function selectedEdition(card) {
  if (deckEditionOverrides.has(card.id)) return deckEditionOverrides.get(card.id);
  const available = editionSelections.get(card.id);
  const saved = available ? card.editions.find(edition => edition.key === available) : null;
  const match = edition => (!deckRarity || edition.group === deckRarity) &&
    (!deckFilters.expansion || edition.set === deckFilters.expansion);
  if (saved && match(saved)) return saved;
  return deckRarity || deckFilters.expansion ? card.editions.find(match) || null : null;
}

const finishes = {
  rare: { pattern: "rare", ink: "silver", message: "Nome argentato. Illustrazione opaca." },
  super: { pattern: "super", marks: "modern", message: "Lamina liscia sull’illustrazione. Nome opaco." },
  ultra: { pattern: "ultra", ink: "gold", marks: "modern", message: "Nome dorato e lamina liscia sull’illustrazione." },
  secret: { pattern: "secret", ink: "iridescent", tile: "diagonal", marks: "modern",
    message: "Punti iridescenti in diagonale sull’illustrazione e lettere cangianti." },
  prismatic: { pattern: "prismatic", ink: "iridescent", tile: "grid", marks: "modern",
    message: "Griglia di riflessi orizzontali e verticali sull’illustrazione." },
  starlight: { pattern: "starlight", ink: "iridescent", tile: "grid", frame: true, marks: "modern",
    message: "Griglia prismatica su illustrazione e cornice. Riquadro del testo leggibile." },
  quarter: { pattern: "quarter", ink: "champagne", tile: "grid", frame: true, marks: "modern",
    message: "Nome oro champagne e lamina Secret su illustrazione e cornice." },
  platinum: { pattern: "platinum", ink: "silver", tile: "diagonal", frame: true,
    message: "Lamina diagonale color platino su illustrazione e cornice." },
  parallel: { pattern: "parallel", tile: "grid", frame: true,
    message: "Rivestimento a reticolo su illustrazione e cornice." },
  parallelGold: { pattern: "parallel", ink: "gold", tile: "grid", frame: true,
    message: "Nome dorato e rivestimento a reticolo su illustrazione e cornice." },
  parallelSilver: { pattern: "parallel", ink: "silver", tile: "grid", frame: true,
    message: "Nome argentato e rivestimento a reticolo su illustrazione e cornice." },
  terminal: { pattern: "terminal", tile: "terminal", frame: true,
    message: "Rivestimento Duel Terminal con punti di luce regolari." },
  terminalGold: { pattern: "terminal", ink: "gold", tile: "terminal", frame: true,
    message: "Nome dorato e punti di luce Duel Terminal sulla superficie." },
  terminalSilver: { pattern: "terminal", ink: "silver", tile: "terminal", frame: true,
    message: "Nome argentato e punti di luce Duel Terminal sulla superficie." },
  star: { pattern: "star", tile: "star", frame: true, message: "Stelle riflettenti distribuite sul fronte della carta." },
  mosaic: { pattern: "mosaic", tile: "mosaic", frame: true, message: "Tessere quadrate riflettenti distribuite sul fronte." },
  shatter: { pattern: "shatter", tile: "shatter", frame: true, message: "Schegge di lamina con riflessi a vetro infranto." },
  collector: { pattern: "collector", ink: "iridescent", tile: "fingerprint", frame: true, rim: true, marks: "always",
    message: "Superficie granulosa con riflessi sulla cornice, sull’illustrazione e sul bordo del testo." },
  collectorPrismatic: { pattern: "collector-prismatic", ink: "iridescent", tile: "dots", frame: true,
    message: "Finitura Collector’s prismatica, con micro-punti lucidi sulla cornice e sul fronte." },
  ultimate: { pattern: "ultimate", ink: "gold", tile: "relief", marks: "always",
    message: "Nome dorato e rilievo sull’illustrazione, sul suo bordo e sui simboli." },
  ultimatePrismatic: { pattern: "ultimate-prismatic", ink: "gold", tile: "etched", marks: "always",
    message: "Rilievo con effetto di vernice lucida e riflessi prismatici sull’illustrazione." },
  ghost: { pattern: "ghost", ink: "silver", message: "Illustrazione pallida a riflesso perlaceo e nome argentato." },
  ghostGold: { pattern: "ghost", ink: "gold", message: "Illustrazione pallida che recupera colore all’inclinazione, con nome dorato." },
  ghostFrame: { pattern: "ghost", ink: "gold", frame: true, rim: true,
    message: "Illustrazione a effetto Ghost con bordi e nome dorati." },
  gold: { pattern: "gold", ink: "gold", frame: true, rim: true,
    message: "Bordi, nome e cornice del testo in oro, con illustrazione foil." },
  premiumGold: { pattern: "premium-gold", ink: "gold", frame: true, rim: true, marks: "always",
    message: "Bordi metallici dorati in rilievo e dettagli lucidi. Simulazione della stampa Premium Gold." },
  goldSecret: { pattern: "gold-secret", ink: "champagne", tile: "diagonal", frame: true, rim: true,
    message: "Bordi dorati e trama diagonale Secret sull’illustrazione." },
  pharaoh: { pattern: "pharaoh", ink: "champagne", tile: "glyphs",
    message: "Lamina Ultra con un motivo inciso stilizzato nella luce." }
};

function foilFinish(edition) {
  const name = edition?.name?.toLowerCase().trim() || "";
  const newTreatment = /rarity collection|quarter century bonanza|quarter century stampede/i.test(edition?.set || "");
  if (name.includes("ghost/gold")) return finishes.ghostFrame;
  if (name.includes("ghost rare")) return edition.date && edition.date < "2009-03-03" ? finishes.ghost : finishes.ghostGold;
  if (name.includes("collector")) return newTreatment ? finishes.collectorPrismatic : finishes.collector;
  if (name.includes("ultimate")) return newTreatment ? finishes.ultimatePrismatic : finishes.ultimate;
  if (name.includes("quarter century")) return finishes.quarter;
  if (name.includes("pharaoh")) return finishes.pharaoh;
  if (name.includes("starlight")) return finishes.starlight;
  if (name.includes("platinum")) return finishes.platinum;
  if (name.includes("prismatic")) return finishes.prismatic;
  if (name.includes("gold secret")) return finishes.goldSecret;
  if (name.includes("premium gold")) return finishes.premiumGold;
  if (name.includes("gold")) return finishes.gold;
  if (name.includes("starfoil")) return finishes.star;
  if (name.includes("mosaic")) return finishes.mosaic;
  if (name.includes("shatterfoil")) return finishes.shatter;
  if (name.includes("duel terminal")) {
    if (name.includes("ultra")) return finishes.terminalGold;
    if (name.startsWith("duel terminal rare parallel")) return finishes.terminalSilver;
    return finishes.terminal;
  }
  if (name.includes("ultra parallel")) return finishes.parallelGold;
  if (name.startsWith("rare parallel")) return finishes.parallelSilver;
  if (name.includes("parallel")) return finishes.parallel;
  if (name.includes("secret")) return finishes.secret;
  if (name.startsWith("ultra rare")) return finishes.ultra;
  if (name === "super rare") return finishes.super;
  if (name === "rare") return finishes.rare;
  return null;
}

const foilTiles = new Map();

function foilTile(kind) {
  if (foilTiles.has(kind)) return foilTiles.get(kind);
  const canvas = document.createElement("canvas");
  const size = 96;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  let seed = 59;
  function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const shade = alpha => "rgba(255,255,255," + alpha + ")";
  function polygon(points, color) {
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (kind === "diagonal") {
    for (let y = -8; y < 102; y += 12) {
      for (let x = -24; x < 111; x += 16) {
        const shift = (y + 8) * .67 % 16;
        polygon([[x+shift,y], [x+shift+12,y+4], [x+shift+8,y+7], [x+shift-2,y+2]], shade(.22 + random() * .72));
      }
    }
  } else if (kind === "grid" || kind === "mosaic") {
    const pitch = kind === "mosaic" ? 16 : 12;
    for (let y = 0; y < size; y += pitch) {
      for (let x = 0; x < size; x += pitch) {
        ctx.fillStyle = shade(.22 + random() * .72);
        ctx.fillRect(x+1, y+1, pitch-(kind === "mosaic" ? 2 : 5), pitch-(kind === "mosaic" ? 2 : 5));
        if (kind === "grid") {
          ctx.fillStyle = shade(.38);
          ctx.fillRect(x, y, pitch, 1.3);
          ctx.fillRect(x, y, 1.3, pitch);
        }
      }
    }
  } else if (kind === "star") {
    for (let y = 12; y <= 84; y += 24) {
      for (let x = 12; x <= 84; x += 24) {
        const radius = 4 + random() * 5;
        const centerX = x + (random() - .5) * 7;
        const centerY = y + (random() - .5) * 7;
        const points = Array.from({ length: 10 }, (_, n) => {
          const angle = n * Math.PI / 5 - Math.PI / 2;
          const r = n % 2 ? radius * .4 : radius;
          return [centerX + Math.cos(angle) * r, centerY + Math.sin(angle) * r];
        });
        polygon(points, shade(.46 + random() * .53));
      }
    }
  } else if (kind === "shatter") {
    const pitch = 16;
    const points = Array.from({ length: 7 }, (_, y) =>
      Array.from({ length: 7 }, (_, x) => [
        x * pitch + (x && x < 6 ? (random()-.5) * 14 : 0),
        y * pitch + (y && y < 6 ? (random()-.5) * 14 : 0)
      ]));
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 6; x++) {
        const a = points[y][x], b = points[y][x+1], c = points[y+1][x], d = points[y+1][x+1];
        const cut = random() > .5 ? [[a,b,d],[a,c,d]] : [[a,b,c],[b,c,d]];
        for (const facet of cut) polygon(facet, shade(.08 + random()*.85));
      }
    }
  } else if (kind === "fingerprint") {
    for (let i = 1; i < 25; i++) {
      ctx.beginPath();
      ctx.ellipse(48, 48, i * 2.8, i * 3.9, -.52, 0, Math.PI * 2);
      ctx.strokeStyle = shade(.38 + random() * .52);
      ctx.lineWidth = .8 + random() * .6;
      ctx.stroke();
    }
  } else if (kind === "etched") {
    for (let y = 0; y < size; y += 6) {
      for (let x = 0; x < size; x += 6) {
        const a = .25 + random() * .65;
        polygon([[x,y+3],[x+3,y],[x+6,y+3],[x+3,y+6]], shade(a));
        ctx.clearRect(x+2, y+2, 2, 2);
      }
    }
  } else if (kind === "relief") {
    for (let index = 0; index < 19; index++) {
      ctx.beginPath();
      for (let x = 0; x <= size; x += 2) {
        const y = index * 6 + Math.sin(x / 14 + index * .24) * (3 + index * .14);
        if (!x) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = shade(.28 + random() * .57);
      ctx.lineWidth = index % 4 === 0 ? 2.8 : 1.1;
      ctx.stroke();
    }
  } else if (kind === "glyphs") {
    for (let y = 4; y < size; y += 17) {
      for (let x = 4; x < size; x += 16) {
        ctx.strokeStyle = shade(.32 + random() * .54);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y+4);
        ctx.lineTo(x+4, y);
        ctx.lineTo(x+9, y+4);
        ctx.moveTo(x+4, y);
        ctx.lineTo(x+4, y+10);
        ctx.lineTo(x+9, y+10);
        ctx.stroke();
      }
    }
  } else {
    const pitch = kind === "terminal" ? 9 : kind === "dots" ? 7 : 5;
    for (let y = 3; y < size - 2; y += pitch) {
      for (let x = 3; x < size - 2; x += pitch) {
        const irregular = kind === "grain" ? 2.8 : .9;
        if (kind === "grain" && random() < .18) continue;
        ctx.beginPath();
        ctx.ellipse(x + (random()-.5)*irregular, y + (random()-.5)*irregular,
          .62 + random() * (kind === "terminal" ? 2.1 : 1.6), .65 + random()*1.25, 0, 0, Math.PI*2);
        ctx.fillStyle = shade(.24 + random() * .72);
        ctx.fill();
      }
    }
  }
  const texture = "url(" + canvas.toDataURL("image/png") + ")";
  foilTiles.set(kind, texture);
  return texture;
}

// One reusable GPU surface for the active browsing card. Other views retain CSS.
let gpuFoil;
const gpuModes = {super:0,ultra:0,secret:1,prismatic:2,starlight:3,quarter:4,platinum:5,parallel:6,terminal:7,mosaic:8,collector:9,"collector-prismatic":10,ultimate:11,"ultimate-prismatic":12,star:13,shatter:14,gold:15,"premium-gold":16,"gold-secret":17,pharaoh:18};
let gpuScale=1, gpuSampleCount=0;
function renderGpuFoil(node, x, y) {
  if (!(slot.contains(node) || (inspection.open && inspection.contains(node))) || !Object.hasOwn(gpuModes,node.dataset.foil)) return false;
  try {
    if (!gpuFoil) {
      const canvas = document.createElement('canvas');
      canvas.className = 'gpu-foil'; canvas.setAttribute('aria-hidden','true');
      const gl = canvas.getContext('webgl', {alpha:true, antialias:false, powerPreference:'high-performance', premultipliedAlpha:false});
      if (!gl) return false;
      const compile = (type,source) => { const s=gl.createShader(type); gl.shaderSource(s,source); gl.compileShader(s); if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
      const program=gl.createProgram();
      gl.attachShader(program,compile(gl.VERTEX_SHADER,'attribute vec2 p; varying vec2 uv; void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}'));
      gl.attachShader(program,compile(gl.FRAGMENT_SHADER,`precision mediump float; varying vec2 uv; uniform vec2 light; uniform float mode;
      void main(){vec2 q=vec2(uv.x,1.-uv.y); float angle=(light.x-.5)*1.8; vec2 d=vec2(cos(angle),sin(angle)); float t=dot(q-light,d); float beam=exp(-t*t*24.); float phase=t*12.+light.y*3.; vec3 rgb=.5+.5*cos(phase+vec3(0.,2.094,4.188)); float grain=1.; if(mode>0.5){vec2 z=q*vec2(85.,85.); float a=pow(abs(sin((z.x+z.y)*3.14159)),10.); float b=pow(abs(sin(z.x*3.14159)*sin(z.y*3.14159)),7.); grain=mode<1.5?a:b; if(mode>2.5&&mode<4.5){vec2 k=q*vec2(125.,125.);grain=pow(abs(sin(k.x*3.14159)*sin(k.y*3.14159)),5.);if(mode>3.5)rgb=mix(rgb,vec3(1.,.88,.65),.45);} if(mode>4.5&&mode<5.5){grain=a;rgb=mix(rgb,vec3(.85,.91,1.),.7);} if(mode>5.5&&mode<6.5){grain=b;} if(mode>6.5&&mode<7.5){grain=1.-smoothstep(.12,.34,length(fract(q*24.)-.5));} if(mode>7.5&&mode<8.5){vec2 cell=floor(q*22.);grain=.2+.8*fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);rgb=.5+.5*cos(phase+grain*6.+vec3(0.,2.094,4.188));}} if(mode>8.5&&mode<12.5){vec2 k=q*vec2(95.,95.);float ridge=sin(k.x*2.+sin(k.y*.22)*4.+sin(k.x*.12)*3.);float relief=pow(max(0.,ridge*cos(angle)+.35),2.);grain=clamp(relief,.04,1.);if(mode>10.5)rgb=mix(rgb,vec3(.92,.83,.62),.65);if(mode>11.5||mode>9.5&&mode<10.5)rgb=mix(rgb,vec3(.5+.5*cos(phase),.8,.95),.45);} if(mode>12.5&&mode<13.5){vec2 k=abs(fract(q*18.)-.5);grain=1.-smoothstep(.035,.075,min(k.x,k.y)+max(k.x,k.y)*.18);rgb=mix(rgb,vec3(.9,.95,1.),.65);} if(mode>13.5&&mode<14.5){vec2 k=q*19.;float f=fract(sin(dot(floor(k),vec2(12.9898,78.233)))*43758.5453);grain=pow(abs(sin((k.x+k.y*(f+.4))*3.14159)),2.);rgb=.5+.5*cos(phase+f*6.+vec3(0.,2.094,4.188));} if(mode>14.5){rgb=mix(vec3(.78,.48,.12),vec3(1.,.92,.68),beam);grain=.65;if(mode>15.5&&mode<16.5){grain=.35+.65*pow(abs(sin(q.x*170.+sin(q.y*32.))),3.);}if(mode>16.5&&mode<17.5){grain=pow(abs(sin((q.x+q.y)*267.)),8.);rgb=mix(rgb,.5+.5*cos(phase+vec3(0.,2.094,4.188)),.35);}if(mode>17.5){vec2 k=fract(q*vec2(12.,16.));grain=max(1.-smoothstep(.035,.09,abs(k.x-.5)),1.-smoothstep(.035,.09,abs(length(k-.5)-.28)));}} float alpha=beam*(mode<.5?.38:.66*grain); gl_FragColor=vec4(mix(rgb,vec3(1.),.24),alpha);}`));
      gl.linkProgram(program); if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program)); gl.useProgram(program);
      const buffer=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buffer); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW); const p=gl.getAttribLocation(program,'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
      gpuFoil={canvas,gl,light:gl.getUniformLocation(program,'light'),mode:gl.getUniformLocation(program,'mode')};
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.closest('.card')?.removeAttribute('data-gpu-foil');gpuFoil=null;canvas.remove();});
    }
    const {canvas,gl}=gpuFoil; const art=node.querySelector('.foil-art'); if(!art) return false;
    if(canvas.parentElement!==art){canvas.closest('.card')?.removeAttribute('data-gpu-foil');art.append(canvas);}
    const w=Math.min(768,Math.max(1,Math.round(art.clientWidth*Math.min(devicePixelRatio,2)*gpuScale))); const h=Math.min(768,Math.max(1,Math.round(art.clientHeight*Math.min(devicePixelRatio,2)*gpuScale)));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}
    gl.uniform2f(gpuFoil.light,x,y); gl.uniform1f(gpuFoil.mode,gpuModes[node.dataset.foil]); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); node.setAttribute('data-gpu-foil',''); return true;
  } catch { node.removeAttribute('data-gpu-foil'); return false; }
}
function applyFinish(node, card, edition) {
  node.removeAttribute('data-gpu-foil');
  const finish = foilEnabled ? foilFinish(edition) : null;
  if (finish) node.dataset.foil = finish.pattern;
  else delete node.dataset.foil;
  if (finish?.ink) node.dataset.foilInk = finish.ink;
  else delete node.dataset.foilInk;
  node.toggleAttribute("data-foil-frame", Boolean(finish?.frame));
  node.toggleAttribute("data-foil-rim", Boolean(finish?.rim));
  if (finish?.tile) node.style.setProperty("--foil-tile", foilTile(finish.tile));
  else node.style.removeProperty("--foil-tile");

  const marks = node.querySelector(".foil-marks");
  if (!marks) return finish;
  const modernMarks = finish?.marks === "modern" && Boolean(edition?.date && edition.date >= "2017-07-07");
  if (finish?.marks === "always" || modernMarks) {
    const overlays = [];
    if (card.attribute || card.kind === "spell" || card.kind === "trap") overlays.push(item("span", "foil-attribute"));
    if (card.levelValue > 0) {
      const row = item("span", "foil-pips");
      for (let i = 0; i < Math.min(13, card.levelValue); i++) row.append(item("span", "foil-pip"));
      overlays.push(row);
    }
    marks.replaceChildren(...overlays);
  } else marks.replaceChildren();
  return finish;
}

function readFoilSetting() {
  try { return localStorage.getItem(foilKey) !== "off"; }
  catch { return true; }
}

function clampLight(value) {
  return Math.max(.03, Math.min(.97, value));
}

function resetLight() {
  queueLight(.34, .28);
}

function queueLight(x, y) {
  lightTarget = { x: clampLight(x), y: clampLight(y) };
  if (drag) return;
  if (!lightFrame && !reducedMotion.matches) lightFrame = requestAnimationFrame(paintLight);
}

let lastFoilPaint = 0;
const foilPaintCache = new WeakMap();
const frameSamples = [];
let previousFrameTime = 0;
window.duelloPerformance = () => {
  const sorted = [...frameSamples].sort((a,b)=>a-b);
  const mean = sorted.reduce((a,b)=>a+b,0)/Math.max(1,sorted.length);
  return {samples:sorted.length, fps:mean?Math.round(1000/mean):null, p95ms:sorted[Math.floor((sorted.length-1)*.95)]??null, webgl:!!gpuFoil, gpuScale};
};
function paintLight(now = performance.now()) {
  if (drag) { lightFrame = 0; return; }
  const active = inspection.open ? inspection.querySelector('.card[data-foil]') : !dialog.open && slot.querySelector('.card[data-foil]:not(.departing)');
  const gpuCandidate = active && Object.hasOwn(gpuModes,active.dataset.foil);
  if (!gpuCandidate && now - lastFoilPaint < 30) { lightFrame = requestAnimationFrame(paintLight); return; }
  if(previousFrameTime && now-previousFrameTime<100){frameSamples.push(now-previousFrameTime);if(frameSamples.length>240)frameSamples.shift();}
  previousFrameTime=now;
  if(gpuCandidate && ++gpuSampleCount%30===0 && frameSamples.length>=30){const recent=frameSamples.slice(-30);const slow=recent.filter(t=>t>22).length;if(slow>10)gpuScale=Math.max(.55,gpuScale*.85);else if(slow<2)gpuScale=Math.min(1,gpuScale+.05);}
  lastFoilPaint = now;
  const motionX = lightTarget.x - light.x;
  const motionY = lightTarget.y - light.y;
  const moving = Math.abs(motionX) + Math.abs(motionY) > .003;
  light.x = moving ? light.x + motionX * .24 : lightTarget.x;
  light.y = moving ? light.y + motionY * .24 : lightTarget.y;
  const properties = {
    "--light-x": (light.x * 100).toFixed(1) + "%",
    "--light-y": (light.y * 100).toFixed(1) + "%",
    "--foil-angle": (128 + (light.x - .5) * 112 + (light.y - .5) * 32).toFixed(1) + "deg",
    "--foil-glint": (17 + (light.x * .72 + light.y * .28) * 65).toFixed(1) + "%",
    "--foil-power": (.72 + Math.sin(light.x * Math.PI) * .15 - Math.abs(light.y - .5) * .16).toFixed(3),
    "--diffraction-phase": ((light.x - .5) * 145 + (light.y - .5) * 75).toFixed(1) + "deg",
    "--facet-angle": (45 + (light.x - .5) * 52).toFixed(1) + "deg",
    "--facet-position": (light.y * 100).toFixed(1) + "%",
    "--relief-x": ((light.x - .5) * 1.8).toFixed(2) + "px",
    "--relief-y": ((light.y - .5) * 1.8).toFixed(2) + "px",
    "--ghost-x": ((light.x - .5) * 2.8).toFixed(2),
    "--ghost-y": ((light.y - .5) * 1.4).toFixed(2),
    "--ghost-color": (.025 + .48 * Math.pow(Math.min(1, Math.abs(light.x - .5) * 2), 1.7)).toFixed(3),
    "--ghost-reveal": (.28 + .66 * Math.pow(Math.min(1, Math.hypot(light.x - .5, light.y - .5) * 1.42), 1.3)).toFixed(3),
    "--ghost-depth": ((light.x - .5) * 1.4).toFixed(2) + "cqw",
    "--shadow-x": ((.5 - light.x) * 19).toFixed(1) + "px",
    "--shadow-y": (7 + (1 - light.y) * 14).toFixed(1) + "px"
  };
  const surfaces = inspection.open ? [...inspection.querySelectorAll('.card[data-foil]')] : dialog.open && dialog.classList.contains("compare-dialog") ? [...dialog.querySelectorAll('.card[data-foil]')] : [...slot.querySelectorAll('.card[data-foil]:not(.departing)')];
  for (const surface of surfaces) {
    const gpuRendered = renderGpuFoil(surface, light.x, light.y);
    const rarity = surface.dataset.foil;
    const titleMetal=surface.hasAttribute('data-foil-ink');
    let previous = foilPaintCache.get(surface);
    if (!previous) { previous = {}; foilPaintCache.set(surface, previous); }
    for (const [name, value] of Object.entries(properties)) {
      const titleProperty=titleMetal&&['--foil-angle','--foil-glint','--light-x','--light-y','--foil-power','--diffraction-phase'].includes(name);
      if(rarity==='rare'&&!titleProperty)continue;
      if (!titleProperty && gpuRendered && !surface.hasAttribute('data-foil-frame') && !surface.hasAttribute('data-foil-rim') && !name.startsWith('--relief-')) continue;
      if (name.startsWith('--ghost-') && rarity !== 'ghost') continue;
      if (name.startsWith('--relief-') && !/ultimate|collector|pharaoh/.test(rarity)) continue;
      if (name.startsWith('--shadow-')) continue;
      if (previous[name] !== value) { surface.style.setProperty(name, value); previous[name] = value; }
    }
  }
  lightFrame = moving && !reducedMotion.matches ? requestAnimationFrame(paintLight) : 0;
  if (!lightFrame) previousFrameTime=0;
}

function orientationAngle() {
  return Number(screen.orientation?.angle ?? window.orientation ?? 0);
}

function handleTilt(event) {
  if (!tiltEnabled || !foilEnabled || document.hidden || reducedMotion.matches ||
      !Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) return;
  const angle = orientationAngle();
  if (!tiltOrigin || tiltOrigin.angle !== angle) {
    tiltOrigin = { angle, beta: event.beta, gamma: event.gamma };
    clearTimeout(tiltTimer);
    if (tiltStatus?.isConnected) tiltStatus.textContent = "Inclinazione attiva. Muovi leggermente il telefono.";
    resetLight();
  }
  if(view==='expansions'){const pack=document.querySelector('.expansion-stage .expansion-cover');if(pack&&!pack.disabled){const x=Math.max(-16,Math.min(16,event.gamma-tiltOrigin.gamma)),y=Math.max(-16,Math.min(16,event.beta-tiltOrigin.beta));pack.style.setProperty('--pack-x',x*.65+'deg');pack.style.setProperty('--pack-y',-y*.65+'deg');pack.style.setProperty('--pack-light',50+x*2+'%');pack.style.setProperty('--pack-glint',x*4+'%');}return;}
  if (view !== "browse" || dialog.open || drag) return;
  const radians = angle * Math.PI / 180;
  const delta = (value, origin) => ((value - origin + 540) % 360) - 180;
  const roll = delta(event.gamma, tiltOrigin.gamma);
  const pitch = delta(event.beta, tiltOrigin.beta);
  queueLight(.49 + (roll * Math.cos(radians) + pitch * Math.sin(radians)) / 66,
    .46 + (pitch * Math.cos(radians) - roll * Math.sin(radians)) / 68);
}

function stopTilt() {
  tiltEnabled = false;
  tiltOrigin = undefined;
  clearTimeout(tiltTimer);
  window.removeEventListener("deviceorientation", handleTilt);
  window.removeEventListener("devicemotion", handleGravityTilt);
  resetLight();
}

function handleGravityTilt(event) {
  const g = event.accelerationIncludingGravity;
  if (!g || ![g.x,g.y,g.z].every(Number.isFinite)) return;
  handleTilt({ beta: Math.atan2(-g.y, Math.hypot(g.x,g.z))*180/Math.PI,
    gamma: Math.atan2(g.x, Math.hypot(g.y,g.z))*180/Math.PI });
}

async function startTilt(status) {
  if (!window.isSecureContext || window.top !== window.self) {
    status.textContent = "Apri Duello Teca direttamente in Chrome o Safari tramite HTTPS, non nel browser interno di un’app.";
    return false;
  }
  let useGravity = false;
  try {
    const sensor = window.DeviceOrientationEvent;
    const motion = window.DeviceMotionEvent;
    // Request both sensor permissions within the original button gesture.
    const orientationRequest = typeof sensor?.requestPermission === "function" ? sensor.requestPermission() : Promise.resolve(sensor ? "granted" : "unavailable");
    const motionRequest = typeof motion?.requestPermission === "function" ? motion.requestPermission() : Promise.resolve(motion ? "granted" : "unavailable");
    const [orientationResult, motionResult] = await Promise.allSettled([orientationRequest, motionRequest]);
    if (orientationResult.value !== "granted") {
      if (motionResult.value === "granted") useGravity = true;
      else {
        status.textContent = "Sensori bloccati dal browser. In Chrome: Impostazioni sito → Sensori di movimento → Consenti. Ricarica e riprova. Su Safari apri il sito direttamente e consenti la richiesta.";
        return false;
      }
    }
  } catch {
    status.textContent = "Il sensore non è disponibile. Puoi muovere il riflesso con il dito.";
    return false;
  }
  if (!foilEnabled || reducedMotion.matches) return false;
  tiltOrigin = undefined;
  tiltEnabled = true;
  tiltStatus = status;
  status.textContent = "Inclinazione attiva. Tieni il telefono fermo un istante per centrare il riflesso.";
  if (useGravity) window.addEventListener("devicemotion", handleGravityTilt, { passive: true });
  else window.addEventListener("deviceorientation", handleTilt, { passive: true });
  tiltTimer = setTimeout(() => {
    if (!tiltOrigin && !useGravity && window.DeviceMotionEvent && typeof window.DeviceMotionEvent.requestPermission !== "function") {
      window.removeEventListener("deviceorientation", handleTilt);
      window.addEventListener("devicemotion", handleGravityTilt, { passive: true });
      tiltTimer = setTimeout(() => { if (!tiltOrigin) { stopTilt(); if(status.isConnected) status.textContent = "Nessun segnale: controlla i permessi dei sensori di movimento del browser e riapri Edizioni e rarità."; } }, 3000);
    } else if (!tiltOrigin) { stopTilt(); if(status.isConnected) status.textContent = "Nessun segnale: controlla i permessi dei sensori di movimento del browser."; }
  }, 3000);
  return true;
}

function foilControls() {
  const panel = item("div", "foil-settings");
  const label = item("label", "", "Mostra riflessi");
  const checkbox = item("input");
  checkbox.type = "checkbox";
  checkbox.checked = foilEnabled;
  label.prepend(checkbox);
  panel.append(label);
  const tiltAvailable = isSecureContext && "DeviceOrientationEvent" in window && matchMedia("(any-pointer: coarse)").matches;
  const status = item("p", "foil-feedback", tiltEnabled
    ? "Puoi inclinare il telefono per muovere il riflesso." : "Muovi il dito o il puntatore sulla carta per spostare la luce.");
  status.setAttribute("role", "status");
  const tilt = control("", "secondary", async () => {
    if (tiltEnabled) {
      stopTilt();
      status.textContent = "Inclinazione disattivata.";
    } else {
      tilt.disabled = true;
      await startTilt(status);
    }
    syncTilt();
  });

  function syncTilt() {
    tilt.textContent = tiltEnabled ? "Disattiva inclinazione" : "Usa inclinazione";
    tilt.setAttribute("aria-pressed", String(tiltEnabled));
    tilt.disabled = !foilEnabled || reducedMotion.matches;
  }

  checkbox.addEventListener("change", () => {
    foilEnabled = checkbox.checked;
    try { localStorage.setItem(foilKey, foilEnabled ? "on" : "off"); } catch { /* Keep the setting for this session. */ }
    if (!foilEnabled) stopTilt();
    status.textContent = foilEnabled ? "Riflessi attivi per le stampe che li prevedono." : "Riflessi disattivati.";
    syncTilt();
    syncEdition();
  });
  if (tiltAvailable) panel.append(tilt);
  panel.append(status);
  const diagnostic = item("p", "foil-feedback");
  const refreshDiagnostic = () => { const d=window.duelloPerformance(); diagnostic.textContent = `WebGL: ${d.webgl?"inizializzato":"non inizializzato"} · ${d.fps??"—"} aggiornamenti/s · p95 ${d.p95ms?.toFixed(1)??"—"} ms · scala ${Math.round(d.gpuScale*100)}%`; };
  panel.append(control("Aggiorna diagnostica grafica", "secondary", refreshDiagnostic),diagnostic);
  refreshDiagnostic();
  syncTilt();
  return panel;
}

function syncEdition() {
  const editionTool=document.getElementById('browse-tool-editions');const nextCard=currentCard();if(editionTool&&nextCard&&editionTool.dataset.cardId!==String(nextCard.id)){const minimized=editionTool.classList.contains('tool-minimized');openEditions(nextCard);}
  const card = currentCard();
  const bar = select("#edition-bar");
  const button = select("#editions");
  const shuffle = select("#shuffle-deck");
  shuffle.hidden = deckKind !== "deck" || deck.length < 2;
  button.hidden = !card?.editions.length;
  bar.hidden = !catalog;
  select("#browse-filter").setAttribute("aria-pressed", String(Boolean(deckFilters.query ||
    deckFilters.category || deckFilters.attribute || deckFilters.expansion ||
    (deckFilters.type && deckFilters.type !== "all") ||
    (deckFilters.order && deckFilters.order !== "featured") || deckRarity)));
  if (!card) return;
  const edition = selectedEdition(card);
  button.dataset.selected = String(Boolean(edition));
  button.querySelector("span").textContent = edition
    ? edition.name + " · " + edition.code : "Edizioni e rarità";
  const front = slot.querySelector(".card:not(.departing)");
  if (!front) return;
  const finish = applyFinish(front, card, edition);
  button.title = finish?.message || "Edizioni e rarità";
}

function chooseEdition(card, edition) {
  deckEditionOverrides.set(card.id, edition);
  editionSelections.set(card.id, edition?.key ?? null);
  try { localStorage.setItem(editionKey, JSON.stringify([...editionSelections])); } catch { /* Keep the choice for this session. */ }
  syncEdition();
  closeBrowseTool("editions");
  dialog.close();
}

function openEditions(card) {
  const content = item("div");
  content.append(item("p", "edition-source",
    "La finitura è simulata sull’immagine di riferimento."));
  const foilSettings=foilControls();
  const fontSettings=item('div','copy-font-settings');const fontLabel=item('label','','Dimensione testo');const fontRange=item('input');fontRange.type='range';fontRange.min='100';fontRange.max='200';fontRange.step='5';fontRange.value=localStorage.getItem('duello-copy-zoom')||'100';fontRange.setAttribute('aria-label','Dimensione descrizioni');const fontValue=item('output','',fontRange.value+'%');fontLabel.append(fontValue);fontSettings.append(fontLabel,fontRange,item('small','','100%: adattamento automatico · oltre: scorrimento nel riquadro'));fontRange.oninput=()=>{localStorage.setItem('duello-copy-zoom',fontRange.value);fontValue.textContent=fontRange.value+'%';document.querySelectorAll('.face-box').forEach(box=>{const state=copyLayouts.get(box.firstElementChild);if(state){state.width=0;fitDescription(box);}});};
  const label = item("label", "rarity-filter", "Filtra le stampe");
  const filter = item("select");
  filter.append(item("option", "", "Tutte le rarità"));
  filter.firstElementChild.value = "";
  const groups = new Set(card.editions.map(edition => edition.group));
  for (const [value, name] of Object.entries(Catalog.rarities)) {
    if (!groups.has(value)) continue;
    const option = item("option", "", name);
    option.value = value;
    filter.append(option);
  }
  label.append(filter);
  const list = item("div", "edition-list");
  const active = selectedEdition(card);
  const finishDescription=active?item("p", "foil-description", foilFinish(active)?.message || "Stampa senza finitura simulata."):null;
  const reference = control("Immagine di riferimento", "edition-option", () => chooseEdition(card, null));
  reference.setAttribute("aria-pressed", String(!active));
  reference.classList.add("edition-reference");reference.replaceChildren(icon("cards"),item("span","","Immagine di riferimento"));
  const prints = [...card.editions].sort((a, b) => Number(b.key === active?.key) - Number(a.key === active?.key) ||
    compareDates(a.date, b.date, false));
  for (const edition of prints) {
    const row = control("", "edition-option", () => chooseEdition(card, edition));
    row.dataset.group = edition.group;
    const name = item("strong", "rarity-name", edition.name);
    name.dataset.rarity = edition.group;
    if(desktopTools()){
      const swatch=item('span','edition-swatch');swatch.dataset.rarity=edition.group;swatch.setAttribute('aria-hidden','true');const set=catalog?.expansions.find(s=>s.name===edition.set);const packUrl=set&&(window.expansionItalian?.[set.name]||window.expansionItalian?.[set.code]||set.image);if(typeof packUrl==='string'&&/^https:\/\//.test(packUrl)){const image=item('img','edition-pack-image');image.loading='lazy';image.alt='';image.src=packUrl;image.onerror=()=>image.remove();swatch.append(image);}
      const info=item('span','edition-print-info');info.append(name,item('span','edition-set-name',edition.set),item('span','edition-code',[edition.code,formatDate(edition.date)].filter(Boolean).join(' · ')));row.append(swatch,info,item("span","edition-selection-mark",edition.key===active?.key?"✓":""));row.classList.add('edition-visual-row');
    }else row.append(name, item("span", "edition-code", [edition.set, edition.code, formatDate(edition.date)].filter(Boolean).join(" · ")));
    row.setAttribute("aria-pressed", String(edition.key === active?.key));
    list.append(row);
  }
  const editionSearch=item('input','edition-search');editionSearch.type='search';editionSearch.placeholder='Cerca espansione, codice o rarità';editionSearch.setAttribute('aria-label','Cerca edizioni');const editionCount=item('span','edition-result-count');const toolbar=item('div','edition-search-tools');const searchRow=item('div','edition-search-row');const clearSearch=control('×','edition-search-clear',()=>{editionSearch.value='';updatePrints();editionSearch.focus()});clearSearch.setAttribute('aria-label','Cancella ricerca edizioni');searchRow.append(editionSearch,clearSearch);toolbar.append(searchRow,editionCount);const empty=item('div','edition-empty','Nessuna stampa corrispondente.');const reset=control('Azzera filtri','secondary',()=>{editionSearch.value='';filter.value='';updatePrints()});empty.append(reset);list.append(empty);if(desktopTools()){editionSearch.value=localStorage.getItem('duello-edition-query')||'';const saved=localStorage.getItem('duello-edition-rarity')||'';if(Array.from(filter.options).some(o=>o.value===saved))filter.value=saved;}const updatePrints=()=>{let count=0;const q=editionSearch.value.trim().toLocaleLowerCase('it');for(const row of list.querySelectorAll('[data-group]')){row.hidden=Boolean((filter.value&&row.dataset.group!==filter.value)||(q&&!row.textContent.toLocaleLowerCase('it').includes(q)));if(!row.hidden)count++;}editionCount.textContent=count+' / '+prints.length+' stampe';empty.hidden=count!==0||!desktopTools();clearSearch.hidden=!editionSearch.value;if(desktopTools()){localStorage.setItem('duello-edition-query',editionSearch.value);localStorage.setItem('duello-edition-rarity',filter.value);}list.scrollTop=0;};filter.addEventListener('change',updatePrints);editionSearch.addEventListener('input',updatePrints);updatePrints();
  const compare=control("Confronta", "secondary edition-compare", () => openComparison(card));compare.replaceChildren(icon('layers'),item('span','','Confronta'));compare.disabled=card.editions.length<2;
  if(desktopTools()){content.classList.add('edition-inspector');const top=item('div','edition-inspector-top');const title=item('div','edition-card-heading');title.append(item('strong','',card.name),item('span','edition-total',String(prints.length)+' stampe'));const current=item('div','edition-current');current.append(item('span','edition-current-label','STAMPA ATTIVA'),item('strong','',active?active.name:'Riferimento'),item('span','',active?[active.code,active.set].filter(Boolean).join(' · '):'Immagine originale del catalogo'));const finish=item('details','edition-finish-fold');const summary=item('summary','edition-finish-summary');summary.append(icon('layers'),item('span','','Testo e finitura'));finish.append(summary,fontSettings,foilSettings);if(finishDescription)finish.append(finishDescription);const commands=item('div','edition-commands');commands.append(reference,compare);const searchLine=item('div','edition-filter-line');label.firstChild?.nodeType===3&&label.firstChild.remove();filter.setAttribute('aria-label','Filtra per rarità');searchLine.append(toolbar,label);const toolsLine=item('div','edition-tools-line');toolsLine.append(commands,finish);top.append(title,current,searchLine,toolsLine);content.append(top,list);}else{content.append(fontSettings,foilSettings);if(finishDescription)content.append(finishDescription);content.append(reference,compare,label,list);}
  openBrowseTool("editions","Edizioni e rarità",content,"layers");
  const tool=document.getElementById("browse-tool-editions");if(tool)tool.dataset.cardId=card.id;
}

function galleryMatch(code, rarityCode) {
  return code.trim().toUpperCase() + "|" + rarityCode.trim().toUpperCase();
}

async function fetchPrintImages(card) {
  const name = card.englishName || card.name;
  const url = new URL("https://yugipedia.com/api.php");
  url.search = new URLSearchParams({
    action: "parse", page: "Card Gallery:" + name, prop: "text",
    format: "json", formatversion: "2", origin: "*"
  });
  const result = new Map();
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(7200) });
    if (!response.ok) return result;
    const html = (await response.json()).parse?.text || "";
    for (const [tag] of html.matchAll(/<img\b[^>]*>/gi)) {
      const alt = tag.match(/\balt="([^"]*)"/i)?.[1];
      const codeAndRarity = alt?.match(/^([A-Z0-9][A-Z0-9-]+)\s+\(([A-Z0-9]+)\)/i);
      const source = tag.match(/\bsrc="([^"]+)"/i)?.[1];
      if (!codeAndRarity || !source) continue;
      const image = new URL(source, "https://img.yugipedia.com");
      if (image.protocol !== "https:" || image.hostname !== "img.yugipedia.com") continue;
      if (image.pathname.startsWith("/thumb/")) {
        image.pathname = image.pathname.replace(/^\/thumb/, "").split("/").slice(0, -1).join("/");
      }
      if (!/\.(png|jpe?g|webp)$/i.test(image.pathname)) continue;
      const key = galleryMatch(codeAndRarity[1], codeAndRarity[2]);
      if (!result.has(key)) result.set(key, image.href);
    }
  } catch { /* The reference image stays available if the gallery is unavailable. */ }
  return result;
}

function printImages(card) {
  if (!printImageCache.has(card.id)) {
    if (printImageCache.size >= 24) printImageCache.delete(printImageCache.keys().next().value);
    printImageCache.set(card.id, fetchPrintImages(card));
  }
  return printImageCache.get(card.id);
}

function comparisonPanel(card, name, initial) {
  const panel = item("section", "compare-panel");
  const label = item("label", "", name);
  const control = item("select");
  for (const edition of card.editions) {
    const option = item("option", "", edition.code + " · " + edition.name);
    option.value = edition.key;
    control.append(option);
  }
  label.append(control);
  const visual = item("div", "compare-image");
  const figure = item("figure", "card");
  figure.dataset.frame = card.frame;
  figure.dataset.pendulum = String(card.pendulum);
  if (card.print) figure.style.setProperty("--face-image", "url(" + JSON.stringify(card.print) + ")");
  const image = item("img", "card-print");
  image.alt = card.name;
  image.draggable = false;
  image.decoding = "async";
  const foil = item("span", "foil");
  foil.setAttribute("aria-hidden", "true");
  foil.append(item("span", "foil-frame"), item("span", "foil-art"), item("span", "foil-box-rim"), item("span", "foil-marks"));
  figure.append(image, foil);
  visual.append(figure);
  const status = item("p", "compare-status");
  status.setAttribute("role", "status");
  const rarity = item("strong", "compare-rarity rarity-name");
  const info = item("p", "compare-meta");
  panel.append(label, visual, rarity, status, info);
  let generation = 0;

  async function render() {
    const edition = card.editions.find(entry => entry.key === control.value);
    const ticket = ++generation;
    figure.dataset.edition = edition.key;
    if (card.print) image.src = card.print;
    const finish = applyFinish(figure, card, edition);
    rarity.textContent = edition.name;
    rarity.dataset.rarity = edition.group;
    info.textContent = [edition.set, formatDate(edition.date), finish?.message].filter(Boolean).join(" · ");
    status.textContent = "Ricerca della scansione della stampa…";
    const photos = await printImages(card);
    if (ticket !== generation || !panel.isConnected) return;
    const source = photos.get(galleryMatch(edition.code, edition.rarityCode));
    if (source) {
      const candidate = new Image();
      candidate.src = source;
      try {
        await candidate.decode();
        if (ticket !== generation || !panel.isConnected) return;
        image.src = source;
        applyFinish(figure, card, null);
        status.textContent = "Immagine della stampa · Yugipedia";
        return;
      } catch { /* Keep the reference image. */ }
    }
    if (ticket === generation && panel.isConnected) status.textContent = "Immagine di riferimento · scansione specifica non trovata";
  }

  control.value = initial.key;
  control.addEventListener("change", render);
  return { panel, render };
}

function openComparison(card) {
  if (!card || card.editions.length < 2) return;
  if (inspection.open) {
    inspection.close();
    finishInspection();
  }
  const first = selectedEdition(card) || card.editions[0];
  const second = card.editions.find(edition => edition.key !== first.key && edition.group !== first.group) ||
    card.editions.find(edition => edition.key !== first.key);
  const left = comparisonPanel(card, "Prima edizione", first);
  const right = comparisonPanel(card, "Seconda edizione", second);
  const content = item("div");
  content.append(item("p", "edition-source", card.name));
  const grid = item("div", "compare-view");
  grid.append(left.panel, right.panel);
  content.append(grid);
  openDialog("Confronta edizioni", content);
  dialog.classList.add("compare-dialog");
  left.render();
  right.render();
}

function readCollections() {
  try {
    const saved = JSON.parse(localStorage.getItem(collectionKey));
    if (Array.isArray(saved)) {
      return saved.filter(group => group && typeof group.id === "string" &&
        typeof group.name === "string" && Array.isArray(group.cards));
    }
  } catch {
    // The catalog stays usable when browser storage is unavailable or invalid.
  }
  return [{ id: "default", name: "Le mie carte", cards: [] }];
}

function announce(message) {
  const toast = select("#toast");
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2800);
}

function updateCollections(next, message) {
  try {
    localStorage.setItem(collectionKey, JSON.stringify(next));
  } catch {
    announce("La modifica vale per questa sessione. Il browser non può salvarla.");
    collections = next;
    renderCollections();
    updateBookmark();
    return;
  }
  collections = next;
  renderCollections();
  updateBookmark();
  if (message) announce(message);
}

function readFaceLanguage() {
  try {
    if (localStorage.getItem(languageKey) === "original") return "original";
  } catch {
    // The default still works without browser storage.
  }
  return "it";
}

function setFaceLanguage(language) {
  faceLanguage = language;
  document.body.dataset.faceLanguage = language;
  const button = select("#face-language");
  const translated = language === "it";
  button.textContent = translated ? "IT" : "Orig.";
  button.setAttribute("aria-pressed", String(translated));
  button.setAttribute("aria-label", translated ? "Mostra il fronte originale" : "Mostra il testo italiano");
  if (translated) {
    const card = slot.querySelector(".card");
    if (card) fitFaceGeometry(card);
    document.querySelectorAll(".stack-preview").forEach(fitFaceGeometry);
  }
  try { localStorage.setItem(languageKey, language); } catch { /* The current setting still applies. */ }
  updatePrintNote();
}

function makeCard(card) {
  const node = select("#card-template").content.firstElementChild.cloneNode(true);
  const image = node.querySelector("img");
  const translated = node.querySelector(".face-text");
  const fallback = node.querySelector(".print-fallback");
  const source = card.print;
  node.dataset.frame = card.frame;
  node.dataset.pendulum = String(card.pendulum);
  image.alt = "Fronte di " + card.name;
  image.decoding = "async";
  const titleClip = item("span", "face-title-clip");
  titleClip.append(item("span", "face-title-wordmark", card.name));
  const measure = item("span", "face-title-measure", card.name);
  measure.setAttribute("aria-hidden", "true");
  const title = node.querySelector(".face-name");
  title.append(titleClip, measure);
  const pendulumField = node.querySelector(".face-pendulum");
  const descriptionField = node.querySelector(".face-description");
  setupCopy(pendulumField, card.pendulumText, "Effetto Pendulum");
  setupCopy(descriptionField, card.effectText, "Descrizione");

  fallback.textContent = card.name + " · Immagine della carta non disponibile";
  if (!source) {
    image.hidden = true;
    fallback.hidden = false;
    return node;
  }
  node.style.setProperty("--face-image", "url(" + JSON.stringify(source) + ")");
  image.addEventListener("load", () => {
    translated.hidden = false;
    fitFaceGeometry(node);
    fitTitle(title);
    fitDescription(pendulumField.parentElement);
    fitDescription(descriptionField.parentElement);
  }, { once: true });
  image.addEventListener("error", () => {
    image.hidden = true;
    translated.hidden = true;
    fallback.hidden = false;
    if (slot.contains(node)) updatePrintNote();
  }, { once: true });
  image.src = source;
  return node;
}

function fitFaceGeometry(card) {
  const image = card.querySelector("img");
  if (!image.naturalWidth || !card.clientWidth || !card.clientHeight) return;
  const ratio = image.naturalWidth / image.naturalHeight;
  const width = Math.min(card.clientWidth, card.clientHeight * ratio);
  const height = Math.min(card.clientHeight, card.clientWidth / ratio);
  card.style.setProperty("--face-width", width + "px");
  card.style.setProperty("--face-height", height + "px");
  card.querySelectorAll(".face-box").forEach(fitDescription);
  fitTitle(card.querySelector(".face-name"));
}

function padding(style, axis) {
  const edges = axis === "inline" ? [style.paddingLeft, style.paddingRight] : [style.paddingTop, style.paddingBottom];
  return edges.reduce((total, edge) => total + (parseFloat(edge) || 0), 0);
}

function fitLargest(low, high, apply, fits) {
  apply(high);
  if (fits()) return;
  for (let i = 0; i < 7; i++) {
    const mid = (low + high) / 2;
    apply(mid);
    if (fits()) low = mid;
    else high = mid;
  }
  apply(low);
}

function fitTitle(field) {
  const name = field?.querySelector(".face-title-wordmark");
  const clip = field?.querySelector(".face-title-clip");
  const naturalWidth = field?.querySelector(".face-title-measure")?.offsetWidth;
  if (!name || !clip.clientWidth || !field.clientHeight || !naturalWidth) return;
  const style = getComputedStyle(clip);
  const width = Math.floor(clip.clientWidth - padding(style, "inline"));
  const height = Math.floor(field.clientHeight - padding(style, "block"));
  const last = titleLayouts.get(field);
  if (last?.width === width && last.height === height && last.naturalWidth === naturalWidth) return;
  titleLayouts.set(field, { width, height, naturalWidth });

  delete field.dataset.twoLines;
  // Preserve printed cap height; condense long titles horizontally instead.
  name.style.setProperty("--title-size", "1");
  name.style.setProperty("--title-condense", "1");
  const actual = name.offsetWidth;
  if (actual > 0) name.style.setProperty("--title-condense", Math.min(1, Math.max(0, width - .5) / actual));
}

function setupCopy(field, source, label) {
  source=String(source||"").replace(/\r\n?/g,"\n").replace(/<br\s*\/?>/gi,"\n").trim();
  const content = item("span", "face-copy-content", source);
  field.append(content);
  copyLayouts.set(field, { content, label, source: source.trim(), page: 0, pages: [] });
  field.parentElement.hidden = !source.trim();
  let scrollDrag=null;
  field.addEventListener('pointerdown',event=>{if(!field.classList.contains('copy-scrollable')||field.scrollHeight<=field.clientHeight)return;event.stopPropagation();scrollDrag={id:event.pointerId,y:event.clientY,top:field.scrollTop};field.setPointerCapture(event.pointerId);});
  field.addEventListener('pointermove',event=>{if(scrollDrag?.id!==event.pointerId)return;event.stopPropagation();field.scrollTop=scrollDrag.top-(event.clientY-scrollDrag.y);});
  for(const type of ['pointerup','pointercancel'])field.addEventListener(type,event=>{if(scrollDrag?.id===event.pointerId){event.stopPropagation();scrollDrag=null;}});
  field.addEventListener('wheel',event=>{if(!field.classList.contains('copy-scrollable')||field.scrollHeight<=field.clientHeight||event.ctrlKey||event.metaKey)return;event.stopPropagation();event.preventDefault();field.scrollTop+=event.deltaY;},{passive:false});
  field.addEventListener("keydown", event => {
    if ((event.key === "Enter" || event.key === " ") && turnPage(field)) event.preventDefault();
  });
  field.addEventListener("click", event => {
    if (event.detail === 0) turnPage(field);
  });
}

function updateCopy(field, source) {
  const state = copyLayouts.get(field);
  const next = source.trim();
  if (state.source === next) return;
  Object.assign(state, { source: next, width: 0, page: 0, pages: [] });
  state.content.textContent = next;
  field.parentElement.hidden = !next;
  fitDescription(field.parentElement);
}

function showCopyPage(field, state) {
  const page = state.pages[state.page];
  state.content.textContent = page.text;
  const paging = state.pages.length > 1;
  field.dataset.page = String(state.page + 1);
  field.dataset.totalPages = String(state.pages.length);
  field.setAttribute("aria-label", paging
    ? state.label + ", pagina " + (state.page + 1) + " di " + state.pages.length + ". " + page.text
    : state.label + ". " + page.text);
  if (paging) {
    field.tabIndex = 0;
    field.setAttribute("role", "button");
    field.title = "Pagina successiva · tocca il testo o premi Invio";
  } else {
    field.removeAttribute("tabindex");
    field.removeAttribute("role");
    field.removeAttribute("title");
  }
}

function paginateCopy(source, fits) {
  const pages = [];
  const wordEnds = Array.from(source.matchAll(/\S+\s*/gu), match => match.index + match[0].length);
  let start = 0;
  let nextWord = 0;
  while (start < source.length) {
    let low = nextWord;
    let high = wordEnds.length - 1;
    let last = nextWord - 1;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      if (fits(source.slice(start, wordEnds[mid]).trim())) {
        last = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    let end;
    if (last >= nextWord) {
      end = wordEnds[last];
      nextWord = last + 1;
    } else {
      // Split a very long unbroken token without splitting a Unicode code point.
      const word = source.slice(start, wordEnds[nextWord]);
      let length = 0;
      for (const point of word) {
        const candidate = length + point.length;
        if (length && !fits(word.slice(0, candidate))) break;
        length = candidate;
      }
      end = start + length;
      if (end === wordEnds[nextWord]) nextWord++;
    }
    pages.push({ start, text: source.slice(start, end).trim() });
    start = end;
  }
  return pages;
}

function fitDescription(box) {
  const field = box.firstElementChild;
  const state = copyLayouts.get(field);
  const width = field.clientWidth;
  const height = field.clientHeight;
  if (!state?.source || !width || !height || (state.width === width && state.height === height)) return;

  state.width = width;
  state.height = height;
  field.style.removeProperty('--copy-fit');
  field.style.removeProperty('--copy-leading');
  field.style.removeProperty('--copy-spacing');
  const style=getComputedStyle(field);
  const textHeight=Math.floor(height-padding(style,'block'));
  const textWidth=Math.floor(width-padding(style,'inline'));
  state.content.textContent=state.source;
  const fits=()=>state.content.scrollHeight<=textHeight+1 && state.content.scrollWidth<=textWidth+1;
  if(!fits()){
    field.style.setProperty('--copy-leading','1.08');
    field.style.setProperty('--copy-spacing','-.012em');
    let minimum=.25;
    field.style.setProperty('--copy-fit',minimum);
    while(!fits()&&minimum>.015){minimum/=2;field.style.setProperty('--copy-fit',minimum);}
    fitLargest(minimum,1,scale=>field.style.setProperty('--copy-fit',scale),fits);
  }
  const zoom=field.closest('#museum,#tournaments,#results')?100:Math.max(100,Math.min(200,Number(localStorage.getItem('duello-copy-zoom'))||100));
  const base=Number(field.style.getPropertyValue('--copy-fit')||1);
  field.style.setProperty('--copy-fit',base*zoom/100);
  field.classList.toggle('copy-scrollable',zoom>100);
  field.scrollTop=0;
  state.pages=[{start:0,text:state.source}];
  state.page=0;
  showCopyPage(field, state);
}


function observeFace() {
  faceObserver.disconnect();
  document.querySelectorAll(":is(.stage, .inspect-plane) :is(.card, .face-name, .face-title-measure, .face-box)")
    .forEach(element => faceObserver.observe(element));
}

function updatePrintNote() {
  const image = slot.querySelector("img");
  const note = select("#print-note");
  if (!image || image.hidden || faceLanguage === "original") {
    note.textContent = !image ? "" : image.hidden ? "Immagine assente" : "Fronte originale";
    return;
  }
  const paged = [...slot.querySelectorAll(".face-copy")].filter(field => Number(field.dataset.totalPages) > 1);
  const value = paged.length === 0 ? "Italiano sul fronte"
    : paged.length === 1 ? "Pagina " + paged[0].dataset.page + "/" + paged[0].dataset.totalPages + " · tocca il testo"
    : paged.map(field => (field.classList.contains("face-pendulum") ? "Pendulum " : "Effetto ") +
      field.dataset.page + "/" + field.dataset.totalPages).join(" · ");
  if (note.textContent !== value) note.textContent = value;
}

function turnPage(field) {
  const state = copyLayouts.get(field);
  if (!state || state.pages.length < 2) return false;
  state.page = (state.page + 1) % state.pages.length;
  showCopyPage(field, state);
  updatePrintNote();
  return true;
}

function loadPendulumText(card, node) {
  clearTimeout(pendulumTimer);
  return; // Static hosting: use catalogue Pendulum text.
  pendulumTimer = setTimeout(async () => {
    if (view !== "browse" || (!slot.contains(node) && !inspectPlane.contains(node))) return;
    if (!pendingPendulum.has(card.id)) {
      const request = fetch("/api/pendulum?id=" + card.id, { signal: AbortSignal.timeout(10000) })
        .then(response => response.ok ? response.json() : null)
        .catch(() => null)
        .finally(() => pendingPendulum.delete(card.id));
      pendingPendulum.set(card.id, request);
    }
    const translated = await pendingPendulum.get(card.id);
    if (!translated || typeof translated.pendulum !== "string" || typeof translated.effect !== "string") return;
    card.officialPendulum = true;
    card.pendulumText = translated.pendulum;
    card.effectText = translated.effect || card.effectText;
    card.description = [card.pendulumText && "Effetto Pendulum\n" + card.pendulumText,
      card.effectText && "Testo del mostro\n" + card.effectText].filter(Boolean).join("\n\n");
    if (slot.contains(node) || inspectPlane.contains(node)) {
      updateCopy(node.querySelector(".face-pendulum"), card.pendulumText);
      updateCopy(node.querySelector(".face-description"), card.effectText);
      updatePrintNote();
    }
    if (dialog.open && dialog.dataset.cardId === card.id) {
      select(".dialog-description").textContent = card.description;
      select(".description-credit").textContent = descriptionCredit(card);
    }
  }, 300);
}


let expansionPosition=0, expansionGrid=true, expansionIndex;
let expansionResume={tracks:{}};try{expansionResume=JSON.parse(localStorage.getItem('duello-expansion-resume')||'null')||expansionResume;}catch{}let expansionRestore=true;function saveExpansionResume(){try{localStorage.setItem('duello-expansion-resume',JSON.stringify(expansionResume));}catch{}}
function expansionType(s){const n=s.name.toLowerCase();if(/^duel terminal(?: |$)/.test(n))return 'terminal';if(/sweepstakes|theater distribution|duelist league demo/.test(n))return 'promo';if(/advent calendar/.test(n))return 'box';if(/: (advance|super) edition$/.test(n))return 'special';if(['battle of chaos','magic ruler',"magician's force",'pharaonic guardian'].includes(n))return 'booster';if(['duel overload','ghosts from the past'].includes(n))return 'box';if(['magnificent maestros','magnificent monsters'].includes(n))return 'box';if(/sneak peek|participation|prize|promotional|promo|tournament|championship|collaboration|jump|magazine|video game|lost art|ots tournament|demo deck/.test(n))return 'promo';if(/mega pack|mega-pack/.test(n))return 'megapack';if(/\btins?\b/.test(n))return 'tin';if(/special edition|deluxe edition|blister/.test(n))return 'special';if(/structure deck/.test(n))return 'structure';if(/starter deck|starter set/.test(n))return 'starter';if(/\bdecks?\b/.test(n))return 'deck';if(/rarity collection|battles of legend|duelist pack|battle pack|booster pack|dark revelation|dark beginning|hidden arsenal|legendary duelist|premium pack|gold series|maximum gold/.test(n))return 'booster';if(/collection|\bbox\b|ultimate kaiba set|gift set|anniversary edition/.test(n))return 'box';if(/\bpack\b|\bpack [0-9]/.test(n))return 'pack';const evidence=window.expansionProductEvidence?.[s.name];if(evidence?.type==='booster')return 'booster';if(evidence?.type==='box')return 'box';if(evidence?.type==='tin')return 'tin';if(evidence?.type==='deck')return 'deck';return 'other';}
const expansionTypeLabels={terminal:'Duel Terminal / arcade',booster:'Bustina / espansione booster',pack:'Pack speciale',megapack:'Mega Pack',tin:'Tin metallica',structure:'Structure Deck',starter:'Starter Deck / Set',deck:'Mazzo precostruito',box:'Box / cofanetto',special:'Edizione speciale',promo:'Promo / evento',other:'Tipo da verificare'};

function renderExpansions(){
 const host=select('#expansion-gallery'); if(!catalog){host.textContent='Caricamento del catalogo…';return;}
 if(!expansionIndex){expansionIndex=new Map();for(const c of catalog.cards)for(const name of new Set(c.editions.map(e=>e.set))){if(!expansionIndex.has(name))expansionIndex.set(name,[]);expansionIndex.get(name).push(c);}}
 const restoring=expansionRestore;expansionRestore=false;if(restoring){for(const [id,value] of Object.entries(expansionResume.filters||{})){const el=document.getElementById(id);if(el)el.value=value;}expansionGrid=true;select('#expansion-mode').textContent=expansionGrid?'Vista sfoglia':'Vista griglia';}const q=select('#expansion-query').value.toLowerCase();const order=select('#expansion-order').value;
 const family=select('#expansion-family').value;const era=select('#expansion-era').value;
 const imageMode=select("#expansion-images").value;const documented=s=>Boolean(s.image||window.expansionItalian?.[s.name]?.image||window.expansionProductEvidence?.[s.name]?.image);const sets=catalog.expansions.filter(s=>(imageMode==="all"||(imageMode==="missing"?!documented(s):documented(s)))&&(s.name+' '+s.code).toLowerCase().includes(q)&&(!family||expansionType(s)===family)&&(!era||(s.date&&Number(s.date.slice(0,4))>=Number(era)&&Number(s.date.slice(0,4))<Number(era)+5))).sort((a,b)=>order==='name'?a.name.localeCompare(b.name):order==='old'?(a.date||'9999').localeCompare(b.date||'9999'):(b.date||'0000').localeCompare(a.date||'0000'));
 if(restoring&&expansionResume.code){const found=sets.findIndex(s=>s.code===expansionResume.code);if(found>=0)expansionPosition=found;}expansionPosition=Math.max(0,Math.min(expansionPosition,sets.length-1));expansionResume.grid=expansionGrid;expansionResume.code=sets[expansionPosition]?.code;expansionResume.filters=Object.fromEntries(['expansion-query','expansion-order','expansion-family','expansion-era','expansion-images'].map(id=>[id,document.getElementById(id).value]));saveExpansionResume();host.replaceChildren();host.dataset.mode=expansionGrid?'grid':'single';if(!sets.length){host.textContent='Nessuna espansione trovata';return;}
 const make=s=>{const cards=expansionIndex.get(s.name)||[];const b=item('button','expansion-cover');b.type='button';b.dataset.productType=expansionType(s);const img=item('img');img.alt='Confezione '+s.name;img.loading='lazy';const fallback=item('span','expansion-placeholder','Immagine della confezione non disponibile');const source=item('small','pack-source','');fallback.hidden=true;const italian=window.expansionItalian?.[s.name];const evidence=window.expansionProductEvidence?.[s.name];const candidates=[[italian?.image,'Yugipedia · Italiano'],[evidence?.image,'Yugipedia · '+(evidence?.language==='it'?'Italiano':'Inglese')],[s.image,'YGOPRODeck · lingua non verificata'],[s.code?'https://images.ygoprodeck.com/images/sets/'+encodeURIComponent(s.code)+'.jpg':null,'YGOPRODeck · lingua non verificata']].filter((v,i,a)=>v[0]&&a.findIndex(x=>x[0]===v[0])===i);let candidate=0;function tryImage(){if(candidate>=candidates.length){img.hidden=true;fallback.hidden=false;source.textContent='Confezione non documentata';return;}const [url,label]=candidates[candidate++];img.onload=()=>{source.textContent=label;};img.onerror=tryImage;img.src=url;}tryImage();const wrapper=item('span','pack-material');wrapper.append(img,fallback);const shine=item('span','pack-shine');shine.setAttribute('aria-hidden','true');wrapper.append(shine);img.addEventListener('load',()=>{if(!img.dataset.cutoutAttempted&&!expansionGrid){img.dataset.cutoutAttempted='1';preparePackCutout(img);}wrapper.style.setProperty('--pack-ratio',img.naturalWidth/img.naturalHeight);wrapper.classList.add('pack-loaded');const type=expansionType(s);const thickness={booster:2,pack:2,megapack:3,tin:16,box:18,structure:9,starter:9,deck:10,special:6}[type]||1;wrapper.style.setProperty('--product-depth',thickness+'px');const bounds=img.getBoundingClientRect();const ratio=img.naturalWidth/img.naturalHeight;const w=Math.min(bounds.width,bounds.height*ratio),h=Math.min(bounds.height,bounds.width/ratio);wrapper.style.setProperty('--product-inset-x',Math.max(0,(bounds.width-w)/2)+'px');wrapper.style.setProperty('--product-inset-y',Math.max(0,(bounds.height-h)/2)+'px');});b.append(wrapper,source,item('span','expansion-kind',expansionTypeLabels[expansionType(s)]),item('small','product-evidence',window.expansionProductEvidence?.[s.name]?'Formato documentato da immagine Yugipedia: '+window.expansionProductEvidence[s.name].type:'Classificazione indicativa'),item('strong','',italian?.name||s.name),item('small','',[s.code,s.date?.slice(0,4),cards.length+' carte nel catalogo'].filter(Boolean).join(' · ')));b.onclick=()=>{if(b.disabled)return;b.disabled=true;const enter=()=>setDeck(sortedCards(cards,{expansion:s.name,order:'set'}),s.name,0,{pool:catalog.cards,filters:{expansion:s.name,order:'set'}});if(reducedMotion.matches||['promo','terminal','other'].includes(expansionType(s))){enter();return;}b.classList.add('opening-pack');if(navigator.vibrate)navigator.vibrate(12);const photo=wrapper.querySelector('img');if(photo&&!photo.hidden&&photo.naturalWidth&&['booster','pack','megapack'].includes(expansionType(s))){const cap=photo.cloneNode();cap.className='pack-torn-cap';cap.alt='';wrapper.append(cap);wrapper.classList.add('pack-tearing');}else if(photo&&!photo.hidden&&photo.naturalWidth){const type=expansionType(s);if(['tin','box','structure','starter','deck','special'].includes(type)){const lid=photo.cloneNode();lid.className='product-lid';lid.alt='';wrapper.append(lid);wrapper.classList.add('product-opening');}}setTimeout(()=>{if(view==='expansions'&&b.isConnected)enter();},620);};if(!expansionGrid){b.onpointermove=e=>{if(e.pointerType==='touch')return;const r=b.getBoundingClientRect();b.style.setProperty('--pack-light',((e.clientX-r.left)/r.width*100)+'%');b.style.setProperty('--pack-glint',((e.clientX-r.left)/r.width-.5)*140+'%');b.style.setProperty('--pack-x',((e.clientX-r.left)/r.width-.5)*12+'deg');b.style.setProperty('--pack-y',((e.clientY-r.top)/r.height-.5)*-12+'deg');};b.onpointerleave=()=>{b.style.removeProperty('--pack-x');b.style.removeProperty('--pack-y');};}return b;};
 if(expansionGrid){const summary=item('div','expansion-grid-summary');summary.append(item('span','',sets.length+' prodotti'));const continuous=localStorage.getItem('duello-expansion-layout')==='continuous';const toggle=control(continuous?'Scaffali':'Griglia continua','secondary',()=>{localStorage.setItem('duello-expansion-layout',continuous?'shelves':'continuous');renderExpansions();});summary.append(toggle);host.append(summary);if(continuous){const grid=item('div','expansion-continuous');host.append(grid);const positionKey=JSON.stringify([q,order,family,era,imageMode]);const resume=expansionResume.continuous?.[positionKey]||{};let loaded=0;const more=control('Mostra altri','secondary',append);function append(){const end=Math.min(sets.length,loaded+60);for(;loaded<end;loaded++){const product=sets[loaded],tile=make(product);tile.onclick=()=>{expansionPosition=sets.indexOf(product);expansionGrid=false;select('#expansion-mode').textContent='Vista griglia';renderExpansions();};grid.append(tile)}more.hidden=loaded>=sets.length;}append();while(loaded<Math.min(Number(resume.loaded)||0,sets.length))append();host.append(more);requestAnimationFrame(()=>{if(grid.isConnected)host.scrollTop=Number(resume.top)||0});let pending=false;const remember=()=>{if(!grid.isConnected){host.removeEventListener('scroll',remember);return}if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;if(!grid.isConnected)return;expansionResume.continuous??={};expansionResume.continuous[positionKey]={top:host.scrollTop,loaded};saveExpansionResume()})};host.addEventListener('scroll',remember,{passive:true});const observer=new IntersectionObserver(entries=>{if(!grid.isConnected){observer.disconnect();return}if(entries.some(e=>e.isIntersecting)&&loaded<sets.length)append();if(loaded>=sets.length)observer.disconnect()},{root:host,rootMargin:'500px'});observer.observe(more);return;}const groups=new Map();for(const s of sets){const type=expansionType(s);if(!groups.has(type))groups.set(type,[]);groups.get(type).push(s);}for(const type of ['booster','pack','megapack','tin','box','structure','starter','deck','special','promo','terminal','other']){const products=groups.get(type);if(!products?.length)continue;const section=item('section','product-shelf');const heading=item('div','shelf-heading');heading.append(item('h3','',expansionTypeLabels[type]),item('small','',products.length+' prodotti'),control('Sfoglia','secondary',()=>{select('#expansion-family').value=type;expansionGrid=false;expansionPosition=0;select('#expansion-mode').textContent='Vista griglia';renderExpansions();}));const grid=item('div','expansion-grid shelf-track');grid.tabIndex=0;grid.setAttribute('aria-label',expansionTypeLabels[type]);let loaded=0;const more=control('Mostra altri','secondary shelf-more',()=>appendBatch());function appendBatch(){const end=Math.min(products.length,loaded+24);for(;loaded<end;loaded++){const product=products[loaded],tile=make(product);tile.onclick=()=>{expansionPosition=sets.indexOf(product);expansionGrid=false;select('#expansion-mode').textContent='Vista griglia';renderExpansions();};grid.append(tile);}more.hidden=loaded>=products.length;more.textContent='Mostra altri · '+loaded+'/'+products.length;}appendBatch();const shelfKey=JSON.stringify([type,q,order,family,era,imageMode]);const saved=expansionResume.tracks?.[shelfKey];if(saved){while(loaded<Math.min(saved.loaded,products.length))appendBatch();requestAnimationFrame(()=>{grid.scrollLeft=saved.left;});}grid.addEventListener('scroll',()=>{expansionResume.tracks??={};expansionResume.tracks[shelfKey]={left:grid.scrollLeft,loaded};saveExpansionResume();if(loaded<products.length&&grid.scrollWidth-grid.clientWidth-grid.scrollLeft<160)appendBatch();},{passive:true});section.append(heading,grid,more);host.append(section);}}else{const stage=item('div','expansion-stage');const step=n=>{expansionPosition=(expansionPosition+n+sets.length)%sets.length;renderExpansions();};const left=control('‹','secondary',()=>step(-1)),right=control('›','secondary',()=>step(1));const peek=(n)=>{const s=sets[(expansionPosition+n+sets.length)%sets.length];const im=item('img','pack-peek');im.alt='';if(s.image)im.src=s.image;else if(s.code)im.src='https://images.ygoprodeck.com/images/sets/'+encodeURIComponent(s.code)+'.jpg';else im.hidden=true;im.onerror=()=>im.hidden=true;return im;};if(sets.length>1){left.prepend(peek(-1));right.prepend(peek(1));}const pile=item('div','expansion-pile');for(let i=3;i>=1;i--){if(sets.length<=i)continue;const layer=item('div','pack-layer');layer.style.setProperty('--depth',i);const next=sets[(expansionPosition+i)%sets.length];const im=item('img');im.alt='';im.src=window.expansionItalian?.[next.name]?.image||next.image||'https://images.ygoprodeck.com/images/sets/'+encodeURIComponent(next.code)+'.jpg';im.onerror=()=>im.hidden=true;layer.append(im);pile.append(layer);}pile.append(make(sets[expansionPosition]));stage.append(left,pile,right);let gesture,raf=0,dx=0,dy=0;const pack=stage.querySelector('.expansion-cover');stage.onpointerdown=e=>{if(!e.isPrimary||!pack.contains(e.target))return;pack.style.transition='none';gesture={x:e.clientX,y:e.clientY,id:e.pointerId,t:performance.now()};};stage.onpointermove=e=>{if(!gesture||e.pointerId!==gesture.id)return;dx=e.clientX-gesture.x;dy=e.clientY-gesture.y;if(!gesture.axis&&Math.max(Math.abs(dx),Math.abs(dy))>12)gesture.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';if(gesture.axis){if(!stage.hasPointerCapture(e.pointerId))stage.setPointerCapture(e.pointerId);if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(gesture?.axis==='y'){pack.style.setProperty('--opening-progress',Math.min(1,Math.max(0,-dy/100)));pack.classList.add('opening-gesture');}else pack.style.transform=`translate3d(${dx*.8}px,0,0) rotate(${dx*.035}deg)`;});}};const finish=e=>{if(!gesture)return;const delta=e.clientX-gesture.x;const speed=Math.abs(delta)/Math.max(1,performance.now()-gesture.t);const axis=gesture.axis;const vertical=e.clientY-gesture.y;gesture=null;if(raf){cancelAnimationFrame(raf);raf=0;}pack.classList.remove('opening-gesture');pack.style.removeProperty('--opening-progress');if(axis==='y'){pack.style.transition='';if(e.type==='pointerup'&&vertical < -65&&!['promo','terminal','other'].includes(pack.dataset.productType)){pack.click();}return;}if(e.type==='pointerup'&&(Math.abs(delta)>45||(Math.abs(delta)>22&&speed>.55))&&stage.hasPointerCapture(e.pointerId)){pack.disabled=true;if(navigator.vibrate)navigator.vibrate(8);const duration=Math.max(100,Math.min(230,220-speed*70));pack.style.transition=`transform ${duration}ms cubic-bezier(.15,.65,.3,1),opacity ${duration}ms`;pack.style.transform=`translate3d(${Math.sign(delta)*stage.clientWidth}px,0,0) rotate(${Math.sign(delta)*18}deg)`;pack.style.opacity='0';setTimeout(()=>{if(stage.isConnected)step(delta<0?1:-1);},reducedMotion.matches?0:duration);}else{pack.style.transition='transform .24s cubic-bezier(.2,1.5,.5,1)';pack.style.transform='';setTimeout(()=>{if(pack.isConnected)pack.style.transition='';},250);}};stage.onpointerup=finish;stage.onpointercancel=finish;const inspect=control('Osserva confezione','secondary',()=>{const original=stage.querySelector('.pack-material img');if(!original||original.hidden||!original.naturalWidth)return;const d=item('dialog','pack-inspection');const close=control('Chiudi','secondary',()=>d.close());const im=item('img');im.src=original.currentSrc||original.src;im.alt=original.alt;const zoom=item('input');zoom.type='range';zoom.min='1';zoom.max='3';zoom.step='.1';zoom.value='1';zoom.setAttribute('aria-label','Ingrandimento confezione');const viewport=item('div','pack-inspection-viewport');viewport.append(im);const scale=(v,cx=viewport.clientWidth/2,cy=viewport.clientHeight/2)=>{const old=Number(zoom.value);v=Math.max(1,Math.min(3,v));const x=(viewport.scrollLeft+cx)/old,y=(viewport.scrollTop+cy)/old;zoom.value=String(v);im.style.width=v*100+'%';im.style.maxWidth='none';viewport.scrollLeft=x*v-cx;viewport.scrollTop=y*v-cy;};zoom.oninput=()=>{im.style.width=Number(zoom.value)*100+'%';im.style.maxWidth='none';};let pinch=null,lastTap=0;viewport.addEventListener('touchstart',e=>{if(e.touches.length===2){const [a,b]=e.touches;pinch={distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),zoom:Number(zoom.value)};e.preventDefault();}},{passive:false});viewport.addEventListener('touchmove',e=>{if(pinch&&e.touches.length===2){const [a,b]=e.touches,r=viewport.getBoundingClientRect();scale(pinch.zoom*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/Math.max(1,pinch.distance),(a.clientX+b.clientX)/2-r.left,(a.clientY+b.clientY)/2-r.top);e.preventDefault();}},{passive:false});viewport.addEventListener('touchend',e=>{if(pinch){if(!e.touches.length)pinch=null;return;}if(e.touches.length)return;const now=performance.now();if(now-lastTap<280){scale(Number(zoom.value)>1?1:2);lastTap=0;}else lastTap=now;});viewport.addEventListener('touchcancel',()=>{pinch=null;});viewport.ondblclick=e=>{if(e.sourceCapabilities?.firesTouchEvents)return;const r=viewport.getBoundingClientRect();scale(Number(zoom.value)>1?1:2,e.clientX-r.left,e.clientY-r.top);};d.append(close,viewport,zoom);d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();});const counter=item('p','expansion-count',`${expansionPosition+1} / ${sets.length}`);const status=item('span','pack-tilt-status');const tilt=control(tiltEnabled?'Inclinazione attiva':'Inclina telefono','secondary',async()=>{if(tiltEnabled){stopTilt();tilt.lastChild.textContent='Tilt';status.textContent='';}else{await startTilt(status);tilt.lastChild.textContent=tiltEnabled?'Tilt attivo':'Tilt';}});const currentSet=sets[expansionPosition];const cost=control('Completamento e prezzi','secondary',()=>showExpansionCost(currentSet));const actions=item('div','expansion-actions');const tools=item('div','expansion-action-row');const collect=control('Colleziona','secondary',()=>editPhysicalProduct(currentSet)),download=control('Offline','secondary',()=>showProfile(currentSet.name));const decorate=(b,icon,label)=>{b.setAttribute('aria-label',label);b.title=label;const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),use=document.createElementNS(svg.namespaceURI,'use');use.setAttribute('href','#'+icon);svg.append(use);b.prepend(svg);};inspect.textContent='Osserva';cost.textContent='Prezzi';tilt.textContent=tiltEnabled?'Tilt attivo':'Tilt';decorate(inspect,'zoom-in','Osserva confezione');decorate(cost,'info','Completamento e prezzi');decorate(collect,'bookmark','Colleziona prodotto');decorate(download,'download-icon','Scarica offline');decorate(tilt,'tilt-icon','Inclina telefono');const open=control('Apri catalogo','secondary expansion-primary',()=>pack.click());decorate(open,'cards','Apri catalogo espansione');const more=control('Info','secondary',()=>openDialog(currentSet.name,expansionProductInfo(currentSet)));decorate(more,'info','Informazioni sul prodotto');const position=item('div','expansion-position');const progress=item('progress');progress.max=sets.length;progress.value=expansionPosition+1;progress.setAttribute('aria-label','Posizione nel catalogo');position.append(counter,progress);left.setAttribute('aria-label','Espansione precedente');right.setAttribute('aria-label','Espansione successiva');tools.append(inspect,cost,collect,download,tilt,more);actions.append(position,open,tools,status);host.append(stage,actions);const coverage=item('small','market-source','Controllo disponibilità offline…');actions.append(coverage);if(window.caches)caches.open('duello-yugioh-offline-snapshot-v1').then(c=>c.keys()).then(keys=>{const saved=new Set(keys.map(k=>k.url));const cards=expansionIndex.get(currentSet.name)||[];const count=cards.filter(c=>c.print&&saved.has(c.print)).length;coverage.textContent=`Offline: ${count}/${cards.length} immagini complete (${cards.length?Math.round(count/cards.length*100):0}%)`}).catch(()=>{coverage.textContent='Disponibilità offline non verificabile'});}
}
select('#expansion-query').addEventListener('input',()=>{expansionPosition=0;renderExpansions();});
select('#expansion-era').addEventListener('change',()=>{expansionPosition=0;renderExpansions();});
select('#expansion-family').addEventListener('change',()=>{expansionPosition=0;renderExpansions();});
select('#expansion-order').addEventListener('change',()=>{expansionPosition=0;renderExpansions();});
select('#expansion-mode').onclick=()=>{expansionGrid=!expansionGrid;select('#expansion-mode').textContent=expansionGrid?'Vista sfoglia':'Vista griglia';renderExpansions();};

function showView(next) {
  if(next!=="arena"&&view==="arena")Arena.leaveFocus?.();
  if(next!=='browse')select('#binder-return')?.remove();
  const changed = view !== next;
  if(changed&&view==="search"){try{localStorage.setItem("duello-search-position",JSON.stringify({y:window.scrollY,q:query.value,type,rarity:rarityFilter,limit:resultLimit}));}catch{}}
  if (next !== "browse" && focusMode) setFocus(false);
  view = next;
  if (changed) tiltOrigin = undefined;
  for (const section of views) section.hidden = section.id !== next;
  for (const tab of keyboardNav) {
    if (tab.dataset.view === next) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }
  select("#fullscreen").hidden = next !== "browse";
  select("#face-language").hidden = next !== "browse";
  select("#inspect-card").hidden = next !== "browse";
  select("#favorite-card").hidden = next !== "browse";
  if (changed) window.scrollTo(0, 0);
  if (next === "expansions") renderExpansions();
  if (next === "search") {let saved;try{saved=JSON.parse(localStorage.getItem("duello-search-position")||"null");}catch{}const restore=changed&&saved&&saved.q===query.value&&saved.type===type&&saved.rarity===rarityFilter;if(restore)resultLimit=Math.max(resultLimit,Math.min(catalog?.cards.length||resultLimit,saved.limit||0));renderSearch();if(restore)requestAnimationFrame(()=>{window.scrollTo(0,saved.y||0);paintSearchWindow()});}
  if (next === "collections") renderCollections();
  if (next === "museum") renderMuseum();
  if (next === "tournaments") renderTournaments();
  if (next === "studio") CardWorkspace.open();
  if (next === "lab") renderLab();
  if (next === "arena") renderArena();
}

let tournamentData=null;
async function renderTournaments(){
 const root=select("#tournaments");root.replaceChildren(item("h1","","Tornei e mazzi competitivi"),item("p","","Caricamento archivio…"));
 try{if(!tournamentData){const r=await fetch("tournaments-data.json",{cache:"no-cache"});if(!r.ok)throw Error("Archivio non disponibile");tournamentData=await r.json();const historic=await fetch("tournaments-historic.json",{cache:"no-cache"});if(historic.ok)tournamentData.push(...await historic.json())}}catch(e){root.append(item("p","",e.message));return}
 if(view!=="tournaments")return;
 root.replaceChildren(item("h1","","Tornei e mazzi competitivi"),item("p","","Archivio competitivo YGOPRODeck e Format Library: risultati dichiarati dalla fonte, non esaustivi."));
 const q=item("input");q.type="search";q.placeholder="Cerca torneo, giocatore o mazzo";const f=item("select"),w=item("select");
 for(const [v,l] of [["all","Tutti i formati"],["Tournament Meta Decks","TCG competitivo"],["Tournament Meta Decks (Genesys)","Genesys"],["Goat Format Decks","GOAT"],["Edison Format Decks","Edison"],["Master Duel Decks","Master Duel"],["Tournament Meta Decks OCG","OCG"],["Tournament Meta Decks OCG (Asian-English)","OCG Asian-English"],["Tournament Meta Decks OCG (China)","OCG Cina"],["Tournament Meta Decks Worlds","World Championship"],["Tournament Meta Decks (Genesys OCG)","Genesys OCG"],["Rush Duel","Rush Duel"]])f.append(new Option(l,v));
 w.append(new Option("Tutti i piazzamenti","all"),new Option("Solo vincitori","winner"));const bar=item("div","museum-actions");bar.append(q,f,w);root.append(bar);const body=item("div");root.append(body);let limit=24;const stats=item("div","museum-actions");root.insertBefore(stats,body);
 const draw=()=>{body.querySelectorAll(".museum-italian-face").forEach(n=>searchFaceObserver.unobserve(n));body.replaceChildren();const rows=tournamentData.filter(d=>(f.value==="all"||d.format===f.value)&&(w.value==="all"||/^(winner|1st|1)$/i.test(d.tournamentPlacement))&&Catalog.normalize([d.deck_name,d.tournamentName,d.tournamentPlayerName].join(" ")).includes(Catalog.normalize(q.value)));stats.replaceChildren();const events=new Set(rows.map(d=>d.tournamentName)),winners=rows.filter(d=>/^(winner|1st|1)$/i.test(d.tournamentPlacement));stats.append(item("span","",rows.length+" mazzi"),item("span","",winners.length+" vincitori"),item("span","",events.size+" nomi di torneo distinti"));const summary=item("details","museum-curator-note");summary.append(item("summary","","Statistiche delle carte più utilizzate"));summary.addEventListener("toggle",()=>{if(!summary.open||summary.children.length>1)return;const counts=new Map();for(const d of rows)for(const id of new Set((d.main_deck||[]).map(x=>String(x).padStart(8,"0"))))counts.set(id,(counts.get(id)||0)+1);const ranked=[...counts].sort((a,b)=>b[1]-a[1]);const cards=ranked.map(([id])=>catalog?.byId.get(id)).filter(Boolean);const tools=item("div","museum-actions"),grid=item("div","museum-imagegrid");let cols=3,shown=60,layout="grid",pinch=null,suppress=0;const zoom=n=>{cols=Math.max(1,Math.min(8,n));grid.style.setProperty("--museum-columns",cols)};zoom(cols);const render=()=>{grid.querySelectorAll(".museum-italian-face").forEach(n=>searchFaceObserver.unobserve(n));grid.replaceChildren();grid.className=layout==="grid"?"museum-imagegrid":"museum-list";for(const [i,c] of cards.slice(0,shown).entries()){const n=counts.get(c.id),label=(i+1)+". "+c.name+" · "+n+" mazzi ("+Math.round(n/rows.length*100)+"%)";const b=control("",layout==="grid"?"museum-gridcard":"secondary",()=>{if(Date.now()<suppress)return;setFaceLanguage("it");setDeck(cards,"Carte più utilizzate",i,{kind:"tournament"})});if(layout==="grid"){const face=makeCard(c);face.classList.add("museum-italian-face");face.querySelector("img").loading="lazy";searchFaceObserver.observe(face);b.append(face)}b.append(item("span","tournament-rank",label));grid.append(b)}more.hidden=shown>=cards.length};const more=control("Mostra altre carte","secondary",()=>{shown+=60;render()});tools.append(control("Griglia","secondary",()=>{layout="grid";render()}),control("Elenco","secondary",()=>{layout="list";render()}),control("Sfoglia","secondary",()=>{if(cards.length){setFaceLanguage("it");setDeck(cards,"Carte più utilizzate",0,{kind:"tournament"})}}),control("−","secondary",()=>zoom(cols+1)),control("+","secondary",()=>zoom(cols-1)));grid.addEventListener("touchstart",e=>{if(e.touches.length===2){pinch={d:Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY),cols};e.preventDefault()}},{passive:false});grid.addEventListener("touchmove",e=>{if(pinch&&e.touches.length===2){e.preventDefault();suppress=Date.now()+350;zoom(Math.round(pinch.cols*pinch.d/Math.max(1,Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY))))}},{passive:false});grid.addEventListener("touchend",()=>{pinch=null});summary.append(tools,grid,more);if(cards.length<ranked.length)summary.append(item("p","","Carte non disponibili nel catalogo italiano: "+(ranked.length-cards.length)));render()});if(rows.length)body.append(summary);if(f.value==="Goat Format Decks"||f.value==="Edison Format Decks"){const a=item("a","","Consulta l’archivio storico specializzato");a.href=f.value==="Goat Format Decks"?"https://www.goatformat.com/goatformatchampionships.html":"https://www.edisonformat.com/historic-decklists.html";a.target="_blank";a.rel="noopener noreferrer";body.append(a)}if(!rows.length)body.append(item("p","","Nessun risultato documentato nell’archivio attuale per questa selezione."));
 for(const d of rows.slice(0,limit)){const box=item("section","museum-curator-note");box.append(item("h3","",d.deck_name),item("p","", [d.tournamentName,d.tournamentPlacement,d.tournamentPlayerName].filter(Boolean).join(" · ")));const b=control("Apri mazzo","secondary",()=>detail(d));box.append(b);body.append(box)}if(rows.length>limit)body.append(control("Mostra altri","secondary",()=>{limit+=24;draw()}))};
 const detail=d=>{body.querySelectorAll(".museum-italian-face").forEach(n=>searchFaceObserver.unobserve(n));body.replaceChildren(control("← Risultati","secondary",draw),item("h2","",d.deck_name),item("p","",[d.tournamentName,d.tournamentPlacement,d.tournamentPlayerName].filter(Boolean).join(" · ")));const ydk={};for(const k of ["main","extra","side"])ydk[k]=(d[k+"_deck"]||[]).map(id=>String(id).padStart(8,"0"));const ids=[...ydk.main,...ydk.extra,...ydk.side];const source=item("a","","Fonte originale");source.href=d.source_url||"https://ygoprodeck.com/deck/"+d.pretty_url;source.target="_blank";source.rel="noopener noreferrer";body.append(source);body.append(control("Importa nel Laboratorio","primary",()=>{const group={id:crypto.randomUUID(),name:d.deck_name+" · "+d.tournamentName,kind:"deck",cards:ids,ydk};updateCollections([...collections,group],"Mazzo importato");showView("lab")}));if(!catalog){body.append(item("p","","Catalogo in caricamento"));return}for(const [k,label] of [["main","Main Deck"],["extra","Extra Deck"],["side","Side Deck"]]){const cards=ydk[k].map(id=>catalog.byId.get(id)).filter(Boolean);body.append(item("h3","",label+" · "+ydk[k].length));const grid=item("div","museum-imagegrid");for(const [i,c] of cards.entries()){const b=control("","museum-gridcard",()=>{setFaceLanguage("it");setDeck(cards,d.deck_name,i,{kind:"tournament"})});const face=makeCard(c);face.classList.add("museum-italian-face");face.querySelector("img").loading="lazy";searchFaceObserver.observe(face);b.append(face);grid.append(b)}let cols=3,start=null;grid.style.setProperty("--museum-columns",cols);const zoom=n=>{cols=Math.max(1,Math.min(8,n));grid.style.setProperty("--museum-columns",cols)};grid.addEventListener("touchstart",e=>{if(e.touches.length===2){start={d:Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY),cols};e.preventDefault()}},{passive:false});grid.addEventListener("touchmove",e=>{if(start&&e.touches.length===2){e.preventDefault();zoom(Math.round(start.cols*start.d/Math.max(1,Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY))))}},{passive:false});grid.addEventListener("touchend",()=>{start=null});const controls=item("div","museum-actions");controls.append(control("−","secondary",()=>zoom(cols+1)),control("+","secondary",()=>zoom(cols-1)));body.append(controls,grid);if(cards.length!==ydk[k].length)body.append(item("p","","Carte non disponibili nel catalogo italiano: "+(ydk[k].length-cards.length)))}};
 q.oninput=f.onchange=w.onchange=()=>{limit=24;draw()};draw();
}

function renderMuseum() {
  select("#museum").querySelectorAll(".museum-italian-face").forEach(face=>searchFaceObserver.unobserve(face));
  Museum.render(select("#museum"), catalog, {
    state: requestState,
    clearFaces: root=>root.querySelectorAll(".museum-italian-face").forEach(face=>searchFaceObserver.unobserve(face)),
    face: (card, small=false) => {const face=makeCard(small&&card.thumbnail?{...card,print:card.thumbnail}:card);face.classList.add("museum-italian-face");face.inert=true;face.querySelector("img").loading="lazy";searchFaceObserver.observe(face);return face},
    open: (cards, title, index) => {setFaceLanguage("it");setDeck(cards, title, index, {kind:"museum"})},
    save: (cards, title) => {
      title = "Museo · " + title;
      const ids = [...new Set(cards.map(card=>card.id))];
      if (!ids.length) return;
      const existing = collections.find(g=>g.kind!=="deck" && g.name===title);
      if (existing) {
        updateCollections(collections.map(g=>g.id===existing.id?{...g,cards:[...new Set([...g.cards,...ids])]}:g), "Raccolta aggiornata");
      } else {
        updateCollections([...collections,{id:typeof crypto.randomUUID==="function"?crypto.randomUUID():String(Date.now()),name:title,kind:"collection",cards:ids}], "Raccolta salvata nelle Collezioni");
      }
    }
  });
}

function renderLab() {
  Lab.render(select("#lab"), catalog, collections.filter(g=>g.kind==="deck"), {
    sections:deckSections, estimate:collectionEstimate, money:marketEuro,
    back:()=>showView("collections"), open:group=>openCollectionGrid(group)
  });
}

function renderArena() {
  Arena.render(select('#arena'), collections.filter(g=>g.kind==='deck'), {
    sections:deckSections, encode:encodeYdke, exportYdk:g=>downloadGroup(g,'ydk'),
    open:g=>openCollectionGrid(g), back:()=>showView('collections'), lab:()=>showView('lab')
  });
}

function setDeck(cards, title, index = 0, options = {}) {
  deck = cards;
  position = index;
  deckTitle = title;
  deckKind = options.kind || "";
  deckPool = options.pool || cards;
  deckPoolTitle = options.poolTitle || title;
  deckFilters = options.filters || {};
  deckRarity = options.rarity || deckFilters.rarity || "";
  deckEditionOverrides = new Map();
  showView("browse");
  renderCard();
}

const browseResumeKey = 'duello-browse-resume';
function setupToolbarDocks(){
  const expansion=select('#expansions .expansion-header');
  const button=control('','secondary toolbar-dock',()=>{});button.dataset.dock='expansions';expansion.append(button);
  for(const b of document.querySelectorAll('[data-dock]')){
    const section=select('#'+b.dataset.dock),key='duello-toolbar-position-'+b.dataset.dock;
    let bottom=false;try{bottom=localStorage.getItem(key)==='bottom'}catch{}
    function update(){section.dataset.toolbarPosition=bottom?'bottom':'top';b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="'+(bottom?'M3 8h18 M9 15l3-3 3 3':'M3 16h18 M9 9l3 3 3-3')+'"/></svg>';b.title=bottom?'Sposta toolbar in alto':'Sposta toolbar in basso';b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(bottom));}
    b.onclick=()=>{bottom=!bottom;try{localStorage.setItem(key,bottom?'bottom':'top')}catch{}update();};update();
  }
}
setupToolbarDocks();
function browseResumeIndex(cards){try{const id=localStorage.getItem(browseResumeKey);return Math.max(0,cards.findIndex(c=>String(c.id)===id));}catch{return 0;}}
function currentCard() { return deck[position]; }

function defaultSaveCollection() {
  return collections.find(group => group.kind !== "deck" && group.defaultForSave === true) ||
    collections.find(group => group.kind !== "deck" &&
      String(group.name || "").trim().toLocaleLowerCase("it-IT") === "preferite") || null;
}

function ensureDefaultSaveCollection() {
  let group = defaultSaveCollection();
  if (!group) {
    group = {
      id: typeof crypto.randomUUID === "function" ? crypto.randomUUID() : String(Date.now()),
      name: "Preferite", kind: "collection", cards: [], defaultForSave: true
    };
    const base = collections.length === 1 && collections[0].id === "default" &&
      collections[0].name === "Le mie carte" && collections[0].cards.length === 0 ? [] : collections;
    updateCollections([...base, group]);
    return group;
  }
  if (group.defaultForSave !== true || collections.some(entry =>
    entry.kind !== "deck" && entry.id !== group.id && entry.defaultForSave === true)) {
    const next = collections.map(entry => entry.kind === "deck" ? entry :
      { ...entry, defaultForSave: entry.id === group.id });
    updateCollections(next);
    group = next.find(entry => entry.id === group.id);
  }
  return group;
}

function setDefaultSaveCollection(groupId) {
  const group = collections.find(entry => entry.id === groupId && entry.kind !== "deck");
  if (!group) return;
  updateCollections(collections.map(entry => entry.kind === "deck" ? entry :
    { ...entry, defaultForSave: entry.id === groupId }), "Raccolta predefinita per Salva: " + group.name);
}

function saveToDefaultCollection(card) {
  const group = ensureDefaultSaveCollection();
  changeMembership(group.id, card, copiesOf(group, card) === 0);
}

function updateBookmark() {
  const card = currentCard();
  const group = defaultSaveCollection();
  const saved = Boolean(card && group && copiesOf(group, card) > 0);
  const save = select("#save");
  save.setAttribute("aria-pressed", String(saved));
  save.querySelector("span").textContent = saved ? "Salvata" : "Salva";
  const destination = group?.name || "Preferite";
  save.setAttribute("aria-label", saved ? "Rimuovi da " + destination : "Salva in " + destination);
  save.title = saved ? "Rimuovi da " + destination : "Salva in " + destination;
  select("#save-options").disabled = !card;
}

const decodedPrints = new Map();
let preloadGeneration = 0;
let browseDirection = 1;
let browseDeferred = 0;
let stackFitFrame = 0;
let resumeTimer = 0;
function preloadNearby() {
  const generation = ++preloadGeneration;
  const run = async () => {
    const origin = position;
    await Promise.all([browseDirection,-browseDirection,2*browseDirection,3*browseDirection].map(async offset => {
      if (generation !== preloadGeneration) return;
      const source = deck[origin + offset]?.print;
      if (!source || decodedPrints.has(source)) return;
      const image = new Image();
      image.decoding = 'async'; image.fetchPriority = 'low'; image.src = source;
      decodedPrints.set(source,image);
      while (decodedPrints.size > 10) decodedPrints.delete(decodedPrints.keys().next().value);
      try { await image.decode(); } catch { decodedPrints.delete(source); }
    }));
  };
  if ('requestIdleCallback' in window) requestIdleCallback(run,{timeout:120});
  else setTimeout(run,20);
}
function stackImage(card) {
  const node=makeCard(card);
  node.classList.add("stack-preview");
  node.setAttribute("aria-hidden","true");
  node.inert=true;
  const image=node.querySelector("img");
  image.fetchPriority="low";
  if(image.complete&&image.naturalWidth)requestAnimationFrame(()=>fitFaceGeometry(node));
  return node;
}

function renderStack() {
  const tail=select("#stack-tail");
  const reusable=new Map([...tail.children].map(layer=>[layer.dataset.previewKey,layer]));
  for (const arrow of document.querySelectorAll("[data-step]")) {
    const target = deck[position + Number(arrow.dataset.step)];
    arrow.disabled = !target;
    if (arrow.classList.contains("peek") && arrow.dataset.cardId !== String(target?.id ?? '')) {
      arrow.dataset.cardId = String(target?.id ?? '');
      arrow.replaceChildren(...(target ? [stackImage(target)] : []));
    }
  }
  const layers = [];
  const maxDepth = 3;
  for (let depth = maxDepth; depth >= 2; depth--) {
    for (const side of [-1, 1]) {
      const card = deck[position + depth * side];
      if (!card) continue;
      const key=JSON.stringify([side,card.id,card.print,card.name,card.effectText,card.pendulumText]);
      const layer = reusable.get(key)||item("div", "stack-layer");
      layer.dataset.previewKey=key;
      layer.dataset.side = side < 0 ? "previous" : "next";
      layer.style.setProperty("--depth", depth - 1);
      if(!layer.firstChild)layer.append(stackImage(card));
      layers.push(layer);
    }
  }
  tail.replaceChildren(...layers);
  cancelAnimationFrame(stackFitFrame);
  stackFitFrame=requestAnimationFrame(()=>stage.querySelectorAll(".stack-preview").forEach(fitFaceGeometry));
}

function renderCard(direction = 0, distance = 0) {
  lastCardTap = undefined;
  const card = currentCard();
  if(card && deck === catalog?.browse){clearTimeout(resumeTimer);const id=String(card.id);resumeTimer=setTimeout(()=>{try{localStorage.setItem(browseResumeKey,id);}catch{}},120);}
  stage.setAttribute("aria-busy", String(requestState === "loading"));
  select("#random-card").disabled = deck.length < 2;
  select("#inspect-card").disabled = !card?.print;
  select("#save").disabled = !card;
  select("#shelf-name").textContent = deckTitle;
  select("#shelf-caption").textContent = catalog
    ? numberFormat.format(deck.length) + (deck.length === 1 ? " carta" : " carte")
    : "Catalogo italiano";
  select("#counter").textContent = card
    ? numberFormat.format(position + 1) + " / " + numberFormat.format(deck.length) : "—";

  renderStack();

  if (!card) {
    select("#print-note").textContent = "";
    const error = requestState === "error";
    const message = error ? "Il catalogo non è raggiungibile."
      : requestState === "loading" ? "Caricamento del catalogo…"
        : deckKind === "favorites" ? "Scorri verso l’alto su una carta per aggiungerla ai preferiti." : "Qui non ci sono carte.";
    const placeholder = item("div", "stage-message", message);
    if (error) placeholder.append(control("Riprova", "secondary", loadCatalog));
    slot.replaceChildren(placeholder);
  } else {
    const next = makeCard(card);
    const frontImage=next.querySelector("img");
    if(frontImage)frontImage.fetchPriority="high";
    slot.replaceChildren(next);
    updatePrintNote();
    loadPendulumText(card, next);
    if (direction && !reducedMotion.matches) {
      const entry = (distance ? 8 : 24) * direction;
      next.animate([
        { transform: "translate(" + entry + "px, 8px) rotate(" + direction * 3 + "deg) scale(.96)" },
        { transform: "translate(0, 0) rotate(0) scale(1)" }
      ], { duration: 150, easing: "cubic-bezier(.16,.76,.26,1)" });
    }
  }
  observeFace();
  updateBookmark();
  syncEdition();
  updateFavorites();
  preloadNearby();
  clearTimeout(browseDeferred);
  if(direction) browseDeferred=setTimeout(renderMarketStrip,100);
  else renderMarketStrip();
}

function step(direction, distance = 0) {
  const next = position + direction;
  if (!deck[next]) return false;
  slot.querySelectorAll('.departing').forEach(node => node.remove());
  const outgoing = !reducedMotion.matches ? slot.querySelector(".card:not(.departing)") : null;
  const from = outgoing ? (outgoing.style.transform || "none") : "none";
  position = next;
  browseDirection = direction;
  renderCard(direction, distance);
  if (outgoing) {
    outgoing.getAnimations().forEach(animation => animation.cancel());
    outgoing.classList.add("departing");
    outgoing.setAttribute("aria-hidden", "true");
    outgoing.inert = true;
    outgoing.style.transform = "";
    slot.append(outgoing);
    const offset = -direction * slot.clientWidth * .85;
    const animation = outgoing.animate([
      { transform: from, opacity: 1 },
      { transform: "translate(" + offset + "px, 15px) rotate(" + (-direction * 17) + "deg) scale(.92)", opacity: 0 }
    ], { duration: 160, easing: "cubic-bezier(.32,.54,.35,1)" });
    animation.finished.then(() => outgoing.remove(), () => outgoing.remove());
  }
  return true;
}

function shuffleDeck() {
  if (deckKind !== "deck" || deck.length < 2) return;
  deck = [...deck];
  for (let index = deck.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  position = 0;
  renderCard();
  announce("Mazzo mescolato");
}

function aimLight(event, target = slot) {
  if (!currentCard()) return;
  const bounds = target.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  queueLight((event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height);
}

function startDrag(event) {
  if (!event.isPrimary || event.button !== 0 || !currentCard()) return;
  const node = slot.querySelector(".card:not(.departing)");
  node.getAnimations().forEach(animation => animation.cancel());
  drag = {
    id: event.pointerId, x: event.clientX, y: event.clientY, start: performance.now(), node,
    field: event.target.closest(".face-copy"), width: slot.clientWidth
  };
  stage.classList.add("is-dragging");
  stage.style.setProperty("--shadow-soft", "20px");
  slot.classList.add("dragging");
  slot.setPointerCapture(event.pointerId);
}

let dragFrame = 0, pendingDragEvent;
function moveDrag(event) {
  pendingDragEvent = event;
  if (!dragFrame) dragFrame = requestAnimationFrame(() => {
    dragFrame = 0;
    const latest = pendingDragEvent;
    pendingDragEvent = undefined;
    if (latest) paintDrag(latest);
  });
}
function paintDrag(event) {
  if (!drag && !reducedMotion.matches && !tiltEnabled) aimLight(event);
  if (event.pointerId !== drag?.id) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.axis && Math.hypot(dx, dy) >= 7) drag.axis = Math.abs(dx) >= Math.abs(dy) ? "horizontal" : "vertical";
  if (drag.axis === "vertical") {
    const progress = Math.max(0, Math.min(1, -dy / 78));
    stage.classList.toggle("favorite-swipe", dy < -12);
    stage.style.setProperty("--favorite-progress", progress);
    if (!reducedMotion.matches) drag.node.style.transform =
      "translate(" + dx * .14 + "px, " + (dy < 0 ? Math.max(-118, dy * .73) : dy * .13) + "px)";
    return;
  }
  if (drag.axis !== "horizontal" || reducedMotion.matches) return;
  let amount = dx;
  const direction = amount < 0 ? 1 : -1;
  const canStep = Boolean(deck[position + direction]);
  if (!canStep) amount *= .23;
  const progress = canStep ? Math.min(.95, Math.abs(amount) / Math.max(1, drag.width * .52)) : 0;
  stage.style.setProperty("--pull-right", direction === 1 ? progress : 0);
  stage.style.setProperty("--pull-left", direction === -1 ? progress : 0);
  const rotation = Math.max(-16, Math.min(16, amount / 9));
  drag.node.style.transform = "translate3d(" + amount * .86 + "px, " + progress * 4 + "px, 0) rotate(" + rotation + "deg) rotateY(" + (-rotation * .7) + "deg)";
}

function stopDrag(event) {
  if (event.pointerId !== drag?.id) return;
  if (dragFrame) cancelAnimationFrame(dragFrame);
  dragFrame = 0; pendingDragEvent = undefined;
  const { node, x, y, start, field, axis } = drag;
  drag = undefined;
  resetLight();
  slot.classList.remove("dragging");
  stage.classList.remove("is-dragging", "favorite-swipe");
  stage.style.removeProperty("--favorite-progress");
  stage.style.removeProperty("--shadow-soft");
  stage.style.removeProperty("--pull-right");
  stage.style.removeProperty("--pull-left");
  const delta = event.clientX - x;
  const vertical = event.clientY - y;
  const horizontal = axis !== "vertical" && Math.abs(delta) > Math.abs(vertical);
  const upward = axis !== "horizontal" && vertical < -55 && -vertical > Math.abs(delta) * 1.15;
  if (event.type === "pointerup" && upward) markFavorite(currentCard());
  const threshold = Math.min(65, slot.clientWidth * .15);
  const flick = Math.abs(delta) > 20 && Math.abs(delta) / Math.max(1, performance.now() - start) > .45;
  if (event.type === "pointerup" && horizontal && (Math.abs(delta) > threshold || flick) &&
      step(delta < 0 ? 1 : -1, delta)) return;
  if (event.type === "pointerup" && Math.hypot(delta, vertical) < 10) {
    if (field) turnPage(field);
    else if (handleCardTap(event)) return;
  } else lastCardTap = undefined;
  if (node.style.transform && !reducedMotion.matches) {
    node.animate([{ transform: node.style.transform }, { transform: "none" }], {
      duration: 120, easing: "ease-out"
    });
  }
  node.style.transform = "";
}

function handleCardTap(event) {
  const card = currentCard();
  const tap = { id: card?.id, x: event.clientX, y: event.clientY, time: performance.now() };
  const last = lastCardTap;
  lastCardTap = tap;
  if (!last || !tap.id || last.id !== tap.id || tap.time - last.time > 340 ||
      Math.hypot(tap.x - last.x, tap.y - last.y) > 27) return false;
  lastCardTap = undefined;
  return openInspection();
}

function openInspection() {
  const card = currentCard();
  const node = slot.querySelector(".card:not(.departing)");
  if (view !== "browse" || inspectedCard || dialog.open || !card?.print || !node) return false;
  const edition = selectedEdition(card);
  inspectedCard = {
    card, node, returnFocus: document.activeElement,
    width: node.clientWidth, height: node.clientHeight
  };
  node.getAnimations().forEach(animation => animation.cancel());
  node.style.transform = "";
  inspectPointers.clear();
  inspectTap = undefined;
  lastInspectionTap = undefined;
  inspectScale = 1.45;
  inspectX = inspectY = 0;
  inspectPlane.replaceChildren(node);
  select("#inspect-title").textContent = card.name;
  select("#inspect-edition").textContent = edition ? edition.name + " · " + edition.code : "";
  select("#inspect-compare").hidden = card.editions.length < 2;
  inspection.showModal();
  layoutInspection();
  observeFace();
  queueLight(light.x, light.y);
  return true;
}

function finishInspection() {
  if (!inspectedCard) return;
  const { card, node, returnFocus } = inspectedCard;
  inspectedCard = undefined;
  inspectPointers.clear();
  inspectTap = undefined;
  lastInspectionTap = undefined;
  inspectViewport.classList.remove("is-panning");
  if (currentCard() === card && view === "browse") {
    slot.prepend(node);
    fitFaceGeometry(node);
    observeFace();
    updatePrintNote();
  } else node.remove();
  if (returnFocus instanceof HTMLElement && returnFocus !== document.body && returnFocus.isConnected) {
    returnFocus.focus({ preventScroll: true });
  }
}

function layoutInspection() {
  if (!inspection.open || !inspectedCard) return;
  const { width, height } = inspectedCard;
  inspectFit = Math.min((inspectViewport.clientWidth - 20) / width, (inspectViewport.clientHeight - 20) / height, 620 / width);
  if (inspectFit <= 0) return;
  inspectPlane.style.width = width + "px";
  inspectPlane.style.height = height + "px";
  updateInspection();
  fitFaceGeometry(inspectedCard.node);
}

function updateInspection() {
  const renderedScale = inspectFit * inspectScale;
  const maxX = Math.max(0, (inspectPlane.offsetWidth * renderedScale - inspectViewport.clientWidth) / 2);
  const maxY = Math.max(0, (inspectPlane.offsetHeight * renderedScale - inspectViewport.clientHeight) / 2);
  inspectX = Math.min(maxX, Math.max(-maxX, inspectX));
  inspectY = Math.min(maxY, Math.max(-maxY, inspectY));
  inspectPlane.style.transform = "translate(-50%, -50%) translate(" + inspectX + "px," + inspectY +
    "px) scale(" + renderedScale + ")";
  select("#inspect-zoom").value = Math.round(inspectScale * 100) + "%";
  select("#inspect-less").disabled = inspectScale <= 1;
  select("#inspect-more").disabled = inspectScale >= 3.5;
}

function scaleInspection(scale, anchor) {
  const next = Math.min(3.5, Math.max(1, scale));
  if (anchor) {
    const bounds = inspectViewport.getBoundingClientRect();
    const x = anchor.x - bounds.left - bounds.width / 2;
    const y = anchor.y - bounds.top - bounds.height / 2;
    const ratio = next / inspectScale;
    inspectX = x - (x - inspectX) * ratio;
    inspectY = y - (y - inspectY) * ratio;
  }
  inspectScale = next;
  updateInspection();
}

function resetInspection() {
  inspectScale = 1;
  inspectX = inspectY = 0;
  updateInspection();
}

function captureInspectPointer(event) {
  if (event.button !== 0 || !inspectedCard || inspectPointers.size >= 2) return;
  const point = { x: event.clientX, y: event.clientY };
  inspectPointers.set(event.pointerId, point);
  if (inspectPointers.size > 1) lastInspectionTap = undefined;
  inspectViewport.setPointerCapture(event.pointerId);
  inspectTap = inspectPointers.size === 1
    ? { id: event.pointerId, ...point, onCard: !!event.target.closest(".card"), field: event.target.closest(".face-copy") } : undefined;
  inspectViewport.classList.add("is-panning");
}

function pointCenter([a, b]) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
function pointDistance([a, b]) { return Math.hypot(a.x - b.x, a.y - b.y); }

function moveInspectPointer(event) {
  if (!inspectedCard) return;
  if (!reducedMotion.matches) aimLight(event, inspectPlane);
  const old = inspectPointers.get(event.pointerId);
  if (!old) return;
  const before = [...inspectPointers.values()];
  const point = { x: event.clientX, y: event.clientY };
  inspectPointers.set(event.pointerId, point);
  if (inspectTap && Math.hypot(point.x - inspectTap.x, point.y - inspectTap.y) > 9) { inspectTap = undefined; lastInspectionTap = undefined; }
  if (before.length === 2) {
    const after = [...inspectPointers.values()];
    const distance = pointDistance(before);
    if (distance > 4) {
      const previous = pointCenter(before);
      const next = pointCenter(after);
      scaleInspection(inspectScale * pointDistance(after) / distance, previous);
      inspectX += next.x - previous.x;
      inspectY += next.y - previous.y;
    }
  } else {
    inspectX += point.x - old.x;
    inspectY += point.y - old.y;
  }
  updateInspection();
}

function releaseInspectPointer(event) {
  if (!inspectPointers.delete(event.pointerId)) return;
  if (inspectTap?.id === event.pointerId && event.type === "pointerup" && inspectTap.onCard) {
    const tap = {x:event.clientX,y:event.clientY,time:performance.now()};
    const last = lastInspectionTap;
    if (last && tap.time-last.time<=340 && Math.hypot(tap.x-last.x,tap.y-last.y)<=27) {
      lastInspectionTap=undefined; inspectTap=undefined; inspection.close(); return;
    }
    lastInspectionTap=tap;
    if (inspectTap.field) turnPage(inspectTap.field);
  } else lastInspectionTap=undefined;
  inspectTap = undefined;
  if (!inspectPointers.size) inspectViewport.classList.remove("is-panning");
}

function tile(card, open, edition = null, translatedFace = false) {
  const button = control("", "result", ()=>{if(!translatedFace||matchMedia('(prefers-reduced-motion: reduce)').matches||!document.startViewTransition){open();return;}const face=button.querySelector('.search-card-face');if(!face){open();return;}face.style.viewTransitionName='search-card-flight';const transition=document.startViewTransition(()=>{face.style.viewTransitionName='';open();const target=select('#card-slot');target.style.viewTransitionName='search-card-flight';});transition.finished.catch(()=>{}).finally(()=>{face.style.viewTransitionName='';select('#card-slot').style.viewTransitionName='';});});
  const image = item("img", "result-art");
  image.alt = "";
  image.loading = "lazy";
  image.decoding = "async";
  if (!translatedFace && (card.thumbnail || card.print)) {
    image.addEventListener("error", () => { image.hidden = true; }, { once: true });
    image.src = card.thumbnail || card.print;
    if(card.print)image.dataset.fullPrint=card.print;
  } else image.hidden = true;
  const label = item("span", "result-label");
  label.append(item("span", "result-name", card.name), item("span", "result-type", card.detailType));
  if (edition) {
    const rarity = item("span", "result-type rarity-name", edition.name);
    rarity.dataset.rarity = edition.group;
    label.append(rarity);
  }
  if(translatedFace){const face=makeCard(card);face.classList.add('search-card-face');face.inert=true;const print=face.querySelector('img');print.loading='lazy';print.fetchPriority='low';button.setAttribute('aria-label',card.name);button.append(face);}else button.append(image,label);
  return button;
}

let searchVirtual=null,searchFrame=0;
function searchGeometry(){const grid=select('#results'),css=getComputedStyle(grid),cols=css.gridTemplateColumns.split(' ').filter(x=>x.endsWith('px')).length||2,gap=parseFloat(css.rowGap)||0,w=(grid.clientWidth-gap*(cols-1))/cols;return {grid,cols,gap,row:Math.min(cols===1&&grid.dataset.zoomed?520:Infinity,w)/(parseFloat(css.getPropertyValue("--card-ratio"))||.688)+gap};}
function paintSearchWindow(forcedIndex=null){
  if(!searchVirtual||view!=='search')return;
  const {grid,cols,gap,row}=searchGeometry();if(!grid.clientWidth)return;
  const v=searchVirtual,total=Math.ceil(v.limit/cols),top=forcedIndex===null?grid.getBoundingClientRect().top:innerHeight/2-row/2-Math.floor(forcedIndex/cols)*row;
  const first=Math.min(total,Math.max(0,Math.floor((-top-1200)/row))),last=Math.min(total,Math.max(first,Math.ceil((innerHeight-top+1200)/row)));
  const start=Math.min(v.limit,first*cols),end=Math.min(v.limit,last*cols);
  if(v.start===start&&v.end===end&&v.columns===cols&&v.row===row)return;
  v.start=start;v.end=end;v.columns=cols;v.row=row;
  v.nodes??=new Map();
  const spacer=(key,h)=>{let e=v[key];if(!e){e=v[key]=item('div','search-virtual-spacer');e.style.gridColumn='1 / -1';e.setAttribute('aria-hidden','true');}e.style.height=Math.max(0,h-gap)+'px';return e;};
  const desired=[];if(start)desired.push(spacer('before',first*row));
  for(let index=start;index<end;index++){
    let el=v.nodes.get(index);
    if(!el){const card=v.matches[index];el=item('div','search-placeholder');el.dataset.searchIndex=index;el.setAttribute('aria-label',card.name);el.append(tile(card,()=>setDeck(v.matches,rarityFilter?Catalog.rarities[rarityFilter]:"Risultati di ricerca",index,{rarity:rarityFilter,filters:{query:query.value,type,rarity:rarityFilter}}),rarityFilter?card.editions.find(e=>e.group===rarityFilter):null,true));v.nodes.set(index,el);}
    desired.push(el);
  }
  if(total>last)desired.push(spacer('after',(total-last)*row));
  const keep=new Set(desired);
  for(const el of [...grid.children])if(!keep.has(el)){const face=el.querySelector('.search-card-face');if(face)searchFaceObserver.unobserve(face);el.remove();}
  let cursor=grid.firstChild;
  for(const el of desired){if(el===cursor){cursor=cursor.nextSibling;continue;}grid.insertBefore(el,cursor);const face=el.querySelector('.search-card-face');if(face)searchFaceObserver.observe(face);}
  const maxCache=Math.max(180,(end-start)*2);
  for(const [index,el] of v.nodes){if(v.nodes.size<=maxCache)break;if(!el.isConnected)v.nodes.delete(index);}
}
function jumpSearchIndex(index){const {grid,cols,row}=searchGeometry();paintSearchWindow(index);const el=grid.querySelector('[data-search-index="'+index+'"]');if(el)el.scrollIntoView({block:'center',behavior:'instant'});else window.scrollTo(0,window.scrollY+grid.getBoundingClientRect().top+Math.floor(index/cols)*row-innerHeight/2+row/2);}

function queueSearchWindow(){if(!searchFrame)searchFrame=requestAnimationFrame(()=>{searchFrame=0;paintSearchWindow()})}window.addEventListener('scroll',queueSearchWindow,{passive:true});window.addEventListener('resize',queueSearchWindow);
let searchAdvanced={};
let sharedSearchLoaded=false;
function shareSearch(){
  const url=new URL(location.pathname,location.origin);url.searchParams.set('ricerca',JSON.stringify({q:query.value,type,rarity:rarityFilter,order:select('#search-sort')?.value||'default',advanced:searchAdvanced}));
  navigator.clipboard.writeText(url.href).then(()=>{select('#share-search').textContent='Link copiato';setTimeout(()=>{select('#share-search').textContent='Condividi ricerca'},1800)}).catch(()=>prompt('Copia il link della ricerca',url.href));
}
function restoreSharedSearch(){
  if(sharedSearchLoaded||!catalog)return;sharedSearchLoaded=true;
  try{const raw=new URLSearchParams(location.search).get('ricerca');if(!raw||raw.length>24000)return;const s=JSON.parse(raw);query.value=typeof s.q==='string'?s.q.slice(0,500):'';type=['all','monster','spell','trap','skill'].includes(s.type)?s.type:'all';const rarity=select('#rarity-filter');rarity.value=typeof s.rarity==='string'?s.rarity:'';rarityFilter=rarity.value;document.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.filter===type)));restoreSearchAdvanced(s.advanced);const order=select('#search-sort');order.value=s.order||'default';if(!order.value)order.value='default';resultLimit=pageSize;showView('search')}catch(e){console.warn('Link ricerca non valido',e)}
}
function closeSearchWord(a,b){
  if(Math.abs(a.length-b.length)>1)return false;if(a===b)return true;if(a.length===b.length){const diff=[];for(let i=0;i<a.length;i++)if(a[i]!==b[i])diff.push(i);return diff.length===1||diff.length===2&&diff[1]===diff[0]+1&&a[diff[0]]===b[diff[1]]&&a[diff[1]]===b[diff[0]]}
  if(a.length>b.length)[a,b]=[b,a];let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(i)===b.slice(i+1);
}
let restoreSearchAdvanced=()=>{};
let refreshSearchFacets=()=>{};
function searchFilterPanel(count){
  if(select('#search-advanced'))return;
  const panel=item('details','search-advanced');panel.id='search-advanced';const title=item('summary','','Filtri avanzati'),body=item('div','search-advanced-fields');panel.append(title,body);count.before(panel);
  const fields=new Map(),facets=new Map(),chips=item('div','search-active-filters');panel.after(chips);const multi=new Set(['attribute','detailType','archetype','expansion','frame','race','category','printRarity']);
  const read=()=>{const f=Object.fromEntries([...fields].map(([k,e])=>[k,e.multiple?[...e.selectedOptions].map(o=>o.value):e.value]).filter(([,v])=>v.length));for(const k of Object.keys(f))if(k.startsWith('not_')&&!f[k.slice(4)])delete f[k];return f};
  const update=()=>{searchAdvanced=read();title.textContent='Filtri avanzati'+(Object.keys(searchAdvanced).length?' · '+Object.keys(searchAdvanced).length:'');resultLimit=pageSize;renderSearch()};
  const field=(key,label,values)=>{const wrap=item('label');wrap.append(item('span','',label));const el=item(values?'select':'input');if(values){el.append(new Option('Tutti',''));for(const [v,t] of values)el.append(new Option(t,v));if(multi.has(key)){el.multiple=true;el.size=4;el.options[0].remove();facets.set(key,{el,values});wrap.title='Seleziona più opzioni con Ctrl o Cmd'}}else{el.type='number';el.min='0';el.step='any';el.placeholder='—'}el.addEventListener('change',update);fields.set(key,el);wrap.append(el);body.append(wrap)};
  const unique=key=>[...new Set(catalog.cards.map(c=>c[key]).filter(Boolean))].sort((a,b)=>cardCollator.compare(a,b)).map(v=>[v,v]);
  field('attribute','Attributo',unique('attribute'));field('detailType','Tipo / sottotipo',unique('detailType'));field('archetype','Archetipo',unique('archetype'));field('expansion','Espansione',catalog.expansions.map(e=>[e.name,e.name]));
  for(const [key,label] of [['atk','ATK'],['def','DEF'],['sortLevel','Livello / rango'],['link','LINK'],['price','Prezzo €'],['year','Anno prima uscita']]){field(key+'Min',label+' min');field(key+'Max',label+' max')}
  field('ownership','Collezione',[['owned','Possedute'],['missing','Non possedute'],['favorite','Preferite'],['wish','Lista desideri']]);field('art','Illustrazioni',[['multiple','Artwork alternativi'],['single','Un solo artwork']]);
  field('frame','Famiglia carta',unique('frame'));field('race','Razza / sottotipo',unique('race'));field('category','Meccanica',[...new Set(catalog.cards.flatMap(c=>c.category||[]))].sort().map(v=>[v,v]));field('pendulum','Pendulum',[['yes','Sì'],['no','No']]);
  field('printRarity','Rarità esatta',[...new Set(catalog.cards.flatMap(c=>c.editions.map(e=>e.name)))].sort().map(v=>[v,v]));
  field('translation','Lingua nome',[['translated','Nome italiano diverso'],['same','Nome uguale / non distinto']]);field('quote','Quotazione',[['yes','Con prezzo'],['no','Senza prezzo']]);
  for(const [key,label] of [['scale','Scala Pendulum'],['prints','Numero edizioni'],['sets','Numero espansioni']]){field(key+'Min',label+' min');field(key+'Max',label+' max')}
  const textField=item('label');textField.append(item('span','','Testo effetto contiene'));const effect=item('input');effect.type='search';effect.placeholder='Es. pesca';effect.value=searchAdvanced.effect||'';effect.addEventListener('change',update);fields.set('effect',effect);textField.append(effect);body.append(textField);
  restoreSearchAdvanced=values=>{for(const [k,e] of fields){const v=values?.[k]??'';if(e.multiple){for(const o of e.options)o.selected=(Array.isArray(v)?v:[v]).includes(o.value)}else e.value=v}searchAdvanced=read();title.textContent='Filtri avanzati'+(Object.keys(searchAdvanced).length?' · '+Object.keys(searchAdvanced).length:'')};
  refreshSearchFacets=base=>{chips.replaceChildren();for(const [k,v] of Object.entries(searchAdvanced)){if(k.startsWith('not_'))continue;const e=fields.get(k);for(const value of Array.isArray(v)?v:[v]){const label=(e?.multiple?e.parentElement.nextElementSibling:e?.parentElement)?.querySelector('span')?.textContent||k;const name=[...(e?.options||[])].find(o=>o.value===value)?.dataset.label||value;chips.append(control((searchAdvanced['not_'+k]==='not'?'Escludi ':'')+label+': '+name+' ×','secondary',()=>{if(e.multiple){for(const o of e.options)if(o.value===value)o.selected=false}else e.value='';update()}))}}chips.hidden=!chips.childElementCount;if(!panel.open)return;for(const [k,{el,values}] of facets){const f={...searchAdvanced};delete f[k];delete f['not_'+k];const counts=new Map();for(const c of applySearchAdvanced(base,f)){const vals=k==='expansion'||k==='printRarity'?c.editions.filter(e=>(!rarityFilter||e.group===rarityFilter)&&(!f.expansion||f.not_expansion==='not'||[f.expansion].flat().includes(e.set))&&(!f.printRarity||f.not_printRarity==='not'||[f.printRarity].flat().includes(e.name))).map(e=>k==='expansion'?e.set:e.name):k==='category'?c.category:[c[k]];for(const v of new Set(vals))counts.set(v,(counts.get(v)||0)+1)}for(let i=0;i<values.length;i++){const [v,t]=values[i],o=el.options[i];o.dataset.label=t;o.textContent=t+' ('+(counts.get(v)||0)+')'}}};
  for(const [k,{el,values}] of facets){
    const wrap=el.parentElement,menu=item('details','facet-menu'),summary=item('summary','','Tutti'),list=item('div','facet-options'),search=item('input');search.type='search';search.placeholder='Cerca opzione…';menu.append(summary,search,list);wrap.after(menu);menu.prepend(wrap.querySelector('span'));wrap.hidden=true;
    const exclude=item('select');exclude.append(new Option('Includi selezione',''),new Option('Escludi selezione','not'));fields.set('not_'+k,exclude);menu.insertBefore(exclude,search);exclude.addEventListener('change',update);
    const rows=values.map(([v,t],i)=>{const label=item('label'),check=item('input'),caption=item('span','',t);check.type='checkbox';check.addEventListener('change',()=>{el.options[i].selected=check.checked;update()});label.append(check,caption);list.append(label);return {label,check,caption,t,i}});
    search.addEventListener('input',()=>{for(const r of rows)r.label.hidden=!Catalog.normalize(r.t).includes(Catalog.normalize(search.value))});
    const sync=()=>{let n=0;for(const r of rows){const o=el.options[r.i];r.check.checked=o.selected;r.caption.textContent=o.textContent;if(o.selected)n++}summary.textContent=n?n+(exclude.value==='not'?' esclusi':' selezionati'):'Tutti'};
    const previous=refreshSearchFacets;refreshSearchFacets=base=>{previous(base);sync()};sync();
  }
  const sections=[['Classificazione',['attribute','detailType','archetype','frame','race','category','pendulum','translation']],['Statistiche',['atk','def','sortLevel','link','scale']],['Stampe e mercato',['expansion','printRarity','price','year','prints','sets','quote','art']],['Collezione ed effetti',['ownership','effect']]];
  for(const [label,keys] of sections){const section=item('details','facet-section'),heading=item('summary','',label),grid=item('div','facet-section-grid');section.open=label==='Classificazione';section.append(heading,grid);body.append(section);for(const [k,e] of fields)if(keys.some(x=>k===x||k===x+'Min'||k===x+'Max')){const wrap=e.parentElement;if(e.multiple)grid.append(wrap,wrap.nextElementSibling);else grid.append(wrap)}}
  panel.addEventListener('toggle',()=>{if(panel.open)renderSearch()});
  body.append(control('Azzera filtri avanzati','secondary',()=>{restoreSearchAdvanced({});update()}));
}
function applySearchAdvanced(cards,f=searchAdvanced){
  if(!Object.keys(f).length)return cards;
  const has=(k,v)=>!f[k]||([f[k]].flat().includes(v)!==(f['not_'+k]==='not'));
  const owned=new Set(collections.filter(g=>g.kind!=='deck').flatMap(g=>g.cards.map(String))),wish=marketWishes();
  return cards.filter(c=>{for(const k of ['attribute','detailType','archetype','frame','race'])if(!has(k,c[k]))return false;
    for(const [k,prop] of [['expansion','set'],['printRarity','name']])if(f[k]&&f['not_'+k]==='not'&&c.editions.some(e=>[f[k]].flat().includes(e[prop])))return false;
    if((f.expansion&&f.not_expansion!=='not'||f.printRarity&&f.not_printRarity!=='not')&&!c.editions.some(e=>has('expansion',e.set)&&has('printRarity',e.name)&&(!rarityFilter||e.group===rarityFilter)))return false;
    if(f.category&&(c.category.some(v=>[f.category].flat().includes(v))===(f.not_category==='not'))||f.pendulum&&c.pendulum!==(f.pendulum==='yes'))return false;
    if(f.effect&&!Catalog.normalize(c.description||'').includes(Catalog.normalize(f.effect)))return false;
    if(f.translation){const distinct=!!c.englishName&&c.name!==c.englishName;if(distinct!==(f.translation==='translated'))return false}
    if(f.quote&&(marketEstimate(c)!==null)!==(f.quote==='yes'))return false;
    for(const k of ['scale','prints','sets']){if(f[k+'Min']===undefined&&f[k+'Max']===undefined)continue;const v=k==='scale'?c.scale:k==='prints'?c.editions.length:new Set(c.editions.map(e=>e.set)).size;if(!Number.isFinite(v)||f[k+'Min']!==undefined&&v<Number(f[k+'Min'])||f[k+'Max']!==undefined&&v>Number(f[k+'Max']))return false}
    for(const k of ['atk','def','sortLevel','link','price','year']){if(f[k+'Min']===undefined&&f[k+'Max']===undefined)continue;const v=k==='price'?marketEstimate(c):k==='year'?(c.releaseDate?Number(c.releaseDate.slice(0,4)):null):c[k];if(!Number.isFinite(v)||f[k+'Min']!==undefined&&v<Number(f[k+'Min'])||f[k+'Max']!==undefined&&v>Number(f[k+'Max']))return false}
    const id=String(c.id);if(f.ownership==='owned'&&!owned.has(id)||f.ownership==='missing'&&owned.has(id)||f.ownership==='favorite'&&!favorites.has(id)||f.ownership==='wish'&&!Object.hasOwn(wish,id))return false;
    const art=c.printImages?.length||0;return !(f.art==='multiple'&&art<2||f.art==='single'&&art!==1)});
}
function renderSearch() {
  const grid = select("#results");
  const count = select("#result-count");
  const more = select("#more");
  more.hidden = true;
  if (!catalog) {
    const failed = requestState === "error";
    count.textContent = failed ? "Il catalogo non è raggiungibile." : "Caricamento del catalogo…";
    grid.replaceChildren(...(failed ? [control("Riprova", "secondary", loadCatalog)] : []));
    return;
  }
  let history=select('#search-history');if(!history){history=item('div','search-history');history.id='search-history';query.after(history);}let recent=[];try{recent=JSON.parse(localStorage.getItem('duello-search-history')||'[]');if(!Array.isArray(recent))recent=[];}catch{}history.replaceChildren();if(recent.length){const clear=control('Cancella cronologia','secondary',()=>{localStorage.removeItem('duello-search-history');renderSearch()});for(const q of recent){history.append(control(q,'secondary',()=>{query.value=q;resultLimit=pageSize;renderSearch();rememberSearch()}));}history.append(clear);}history.hidden=!recent.length;
  const terms = Catalog.normalize(query.value.trim()).split(/\s+/).filter(Boolean);
  const source = terms.length ? catalog.cards : catalog.browse;
  let matches = source.filter(card =>
    (type === "all" || card.kind === type) && terms.every(term => card.search.includes(term)) &&
      (!rarityFilter || card.editions.some(edition => edition.group === rarityFilter)));
  let fuzzy=false;if(!matches.length&&terms.length&&terms.every(t=>t.length>=3&&!/^\d+$/.test(t))){matches=source.filter(c=>(type==='all'||c.kind===type)&&(!rarityFilter||c.editions.some(e=>e.group===rarityFilter))&&terms.every(t=>c.search.includes(t)||Catalog.normalize(c.name+' '+(c.englishName||'')).split(/\s+/).some(w=>closeSearchWord(t,w))));fuzzy=matches.length>0}
  searchFilterPanel(count);refreshSearchFacets(matches);matches=applySearchAdvanced(matches);
  let order=select('#search-sort');if(!order){order=item('select');order.id='search-sort';order.setAttribute('aria-label','Ordina risultati');for(const [label,entries] of [['Generale',[['default','Ordine catalogo'],['az','Nome A–Z'],['za','Nome Z–A'],['new','Più recenti'],['old','Più antiche'],['id','Codice carta']]],['Gioco',[['atk-high','ATK decrescente'],['atk-low','ATK crescente'],['def-high','DEF decrescente'],['def-low','DEF crescente'],['level-high','Livello / Rango decrescente'],['level-low','Livello / Rango crescente'],['link-high','LINK decrescente'],['link-low','LINK crescente'],['power-high','ATK + DEF decrescente'],['power-low','ATK + DEF crescente'],['text-long','Testo effetto più lungo'],['text-short','Testo effetto più breve'],['category','Tipo di carta'],['attribute','Attributo'],['archetype','Archetipo']]],['Collezionismo',[['price-low','Prezzo crescente'],['price-high','Prezzo decrescente'],['set','Prima espansione'],['prints-high','Più edizioni'],['prints-low','Meno edizioni'],['owned','Possedute prima'],['missing','Non possedute prima'],['copies-high','Più copie nelle raccolte'],['copies-low','Meno copie nelle raccolte'],['favorites','Preferite prima'],['wishlist','Lista desideri prima'],['art-high','Più illustrazioni alternative'],['latest-print','Ultima ristampa più recente'],['sets-high','Più espansioni'],['sets-low','Meno espansioni']]]]){const group=item('optgroup');group.label=label;for(const [v,t] of entries)group.append(new Option(t,v));order.append(group)}try{order.value=localStorage.getItem('duello-search-sort')||'default'}catch{}order.addEventListener('change',()=>{try{localStorage.setItem('duello-search-sort',order.value)}catch{}resultLimit=pageSize;renderSearch();});count.before(order);}if(order.value==='az'||order.value==='za')matches.sort((a,b)=>a.name.localeCompare(b.name,'it')*(order.value==='az'?1:-1));else if(order.value!=='default')matches=sortedCards(matches,{order:order.value});
  let presets=select('#search-presets');if(!presets){presets=item('div','search-history');presets.id='search-presets';order.after(presets);}let saved=[];try{saved=JSON.parse(localStorage.getItem('duello-search-presets')||'[]');if(!Array.isArray(saved))saved=[];}catch{}const persist=()=>{localStorage.setItem('duello-search-presets',JSON.stringify(saved));renderSearch()};presets.replaceChildren(control('Salva ricerca','secondary',()=>{const name=prompt('Nome della ricerca',query.value.trim()||'Ricerca salvata');if(!name?.trim())return;const entry={name:name.trim(),q:query.value,type,rarity:rarityFilter,order:order.value,advanced:{...searchAdvanced}};saved=[entry,...saved.filter(x=>x.name!==entry.name)].slice(0,30);persist()}));for(const entry of saved){const b=control(entry.name,'secondary',()=>{query.value=entry.q;type=entry.type;rarityFilter=entry.rarity;select('#rarity-filter').value=rarityFilter;document.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.filter===type)));restoreSearchAdvanced(entry.advanced);order.value=entry.order;localStorage.setItem('duello-search-sort',order.value);resultLimit=pageSize;renderSearch()});const del=control('×','secondary',()=>{if(confirm('Eliminare '+entry.name+'?')){saved=saved.filter(x=>x!==entry);persist()}});del.setAttribute('aria-label','Elimina ricerca '+entry.name);const group=item('span','search-preset');group.append(b,del);presets.append(group);}
  let jump=select('#search-jump');if(!jump){jump=item('input');jump.id='search-jump';jump.type='number';jump.min='1';jump.placeholder='Vai alla carta n°';jump.setAttribute('aria-label','Numero della carta nei risultati');const go=control('Vai','secondary',()=>{const n=Math.max(1,Math.min(Number(jump.max)||1,Math.floor(Number(jump.value)||1)));jump.value=String(n);resultLimit=Math.max(resultLimit,n+pageSize);renderSearch();requestAnimationFrame(()=>jumpSearchIndex(n-1));});const bar=item('div','search-jump-bar');const slider=item('input');slider.type='range';slider.id='search-jump-slider';slider.min='1';slider.value='1';slider.setAttribute('aria-label','Scorrimento rapido del catalogo');slider.addEventListener('input',()=>{jump.value=slider.value});slider.addEventListener('change',()=>go.click());bar.append(jump,go,slider);count.after(bar);}let alphabet=select('#search-alphabet');if(!alphabet){alphabet=item('div','search-alphabet');alphabet.id='search-alphabet';select('#search-jump-slider').parentElement.after(alphabet);}alphabet.replaceChildren();if(order.value==='az'||order.value==='za'){const positions=new Map();matches.forEach((c,i)=>{const first=c.name.trim().replace(/^[^\p{L}\p{N}]+/u,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').charAt(0).toUpperCase();const key=/^[A-Z]$/.test(first)?first:'#';if(!positions.has(key))positions.set(key,i+1)});for(const letter of '#ABCDEFGHIJKLMNOPQRSTUVWXYZ'){const b=control(letter,'secondary',()=>{jump.value=String(positions.get(letter));alphabet.parentElement.querySelector('.search-jump-bar button').click()});b.disabled=!positions.has(letter);alphabet.append(b);}}alphabet.hidden=order.value!=='az'&&order.value!=='za';jump.max=String(matches.length);jump.disabled=!matches.length;const slider=select('#search-jump-slider');slider.max=String(Math.max(1,matches.length));slider.disabled=!matches.length;if(jump.value)slider.value=jump.value;
  count.textContent = matches.length === 0 ? "Nessuna carta trovata."
    : numberFormat.format(matches.length) + (matches.length === 1 ? " carta" : " carte");
  if(fuzzy&&matches.length)count.textContent+=' · corrispondenze simili';
  if(!select('#share-search')){const share=control('Condividi ricerca','secondary',shareSearch);share.id='share-search';select('#search-presets').append(share)}
  searchFaceObserver.disconnect();
  searchVirtual={matches,limit:Math.min(matches.length,resultLimit),start:-1,end:-1,columns:0};grid.replaceChildren();paintSearchWindow();
  more.hidden = matches.length <= resultLimit;
}

const searchMoreObserver=new IntersectionObserver(entries=>{if(view==='search'&&searchVirtual&&entries.some(e=>e.isIntersecting)&&!select('#more').hidden&&select('#results').getBoundingClientRect().width>0){resultLimit+=pageSize;searchVirtual.limit=Math.min(searchVirtual.matches.length,resultLimit);select('#more').hidden=searchVirtual.limit>=searchVirtual.matches.length;paintSearchWindow();}},{rootMargin:'350px'});searchMoreObserver.observe(select('#more'));

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value + "T12:00:00Z");
  return Number.isNaN(date.getTime()) ? "" : dateFormatter.format(date);
}

function compareDates(a, b, newest) {
  if (!a || !b) return a ? -1 : b ? 1 : 0;
  return newest ? b.localeCompare(a) : a.localeCompare(b);
}

function screenCards(pool, options) {
  const terms = Catalog.normalize(options.query || "").trim().split(/\s+/).filter(Boolean);
  return pool.filter(card =>
    (!options.type || card.kind === options.type) &&
    (!options.category || card.category.includes(options.category)) &&
    (!options.attribute || card.attribute === options.attribute) &&
    (!options.favorites || favoriteId(card)) &&
    terms.every(term => card.search.includes(term)) &&
    (!(options.rarity || options.expansion) || card.editions.some(edition =>
      (!options.rarity || edition.group === options.rarity) &&
      (!options.expansion || edition.set === options.expansion))));
}

function sortedCards(cards, options) {
  if (!options.order) return cards;
  const firstMatchingPrint = card => card.editions
    .filter(edition => (!options.expansion || edition.set === options.expansion) &&
      (!options.rarity || edition.group === options.rarity))
    .sort((a, b) => compareDates(a.date, b.date, false))[0];
  const printById = new Map(options.expansion || options.rarity
    ? cards.map(card => [card.id, firstMatchingPrint(card)]) : []);
  const date = card => printById.has(card.id) ? printById.get(card.id)?.date : card.releaseDate;
  const expansion = card => printById.get(card.id)?.set || card.firstSet;
  const name = (a, b) => cardCollator.compare(a.name, b.name);
  const numeric=(a,b,key,descending)=>{const x=a[key],y=b[key];if(!Number.isFinite(x)||!Number.isFinite(y))return Number(!Number.isFinite(x))-Number(!Number.isFinite(y))||name(a,b);return (descending?y-x:x-y)||name(a,b)};
  const owned=new Set(['owned','missing'].includes(options.order)?collections.flatMap(g=>g.cards.map(String)):[]);
  const counts=new Map();if(options.order.startsWith('copies-'))for(const g of collections)if(g.kind!=='deck')for(const id of g.cards)counts.set(String(id),(counts.get(String(id))||0)+1);
  const fav=options.order==='favorites'?new Set(readFavorites()):new Set(),wishes=options.order==='wishlist'?marketWishes():{};
  const measures={'power-high':c=>Number.isFinite(c.atk)&&Number.isFinite(c.def)?c.atk+c.def:null,'power-low':c=>Number.isFinite(c.atk)&&Number.isFinite(c.def)?c.atk+c.def:null,'text-long':c=>c.effectText?.length||0,'text-short':c=>c.effectText?.length||0,'art-high':c=>c.printImages?.length||0,'sets-high':c=>new Set(c.editions.map(e=>e.set)).size,'sets-low':c=>new Set(c.editions.map(e=>e.set)).size,'copies-high':c=>counts.get(String(c.id))||0,'copies-low':c=>counts.get(String(c.id))||0};
  const measure=measures[options.order],values=measure?new Map(cards.map(c=>[c.id,measure(c)])):null;
  const latest=options.order==='latest-print'?new Map(cards.map(c=>[c.id,c.editions.reduce((d,e)=>e.date>d?e.date:d,'')])):null;
  return [...cards].sort((a, b) => {
    if(values){const x=values.get(a.id),y=values.get(b.id);return numeric({name:a.name,v:x},{name:b.name,v:y},'v',/high$|long$/.test(options.order))}
    if(latest)return compareDates(latest.get(a.id),latest.get(b.id),true)||name(a,b);
    if(options.order==='favorites'||options.order==='wishlist'){const has=c=>options.order==='favorites'?fav.has(String(c.id)):Object.hasOwn(wishes,String(c.id));return Number(has(b))-Number(has(a))||name(a,b)}
    if(/^(atk|def|level|link)-(high|low)$/.test(options.order)){const [key,direction]=options.order.split('-');return numeric(a,b,key==='level'?'sortLevel':key,direction==='high')}
    if(options.order==='id')return Number(a.id)-Number(b.id)||name(a,b);
    if(options.order==='attribute'||options.order==='archetype'){const x=a[options.order],y=b[options.order];return Number(!x)-Number(!y)||cardCollator.compare(x||'',y||'')||name(a,b)}
    if(options.order==='prints-high'||options.order==='prints-low')return (a.editions.length-b.editions.length)*(options.order==='prints-high'?-1:1)||name(a,b);
    if(options.order==='owned'||options.order==='missing')return (Number(owned.has(String(b.id)))-Number(owned.has(String(a.id))))*(options.order==='owned'?1:-1)||name(a,b);
    if (options.order === "price-low" || options.order === "price-high") {const x=marketEstimate(a),y=marketEstimate(b);if(x===null||y===null)return (x===null?1:0)-(y===null?1:0)||name(a,b);return (options.order==="price-low"?x-y:y-x)||name(a,b);}
    if (options.order === "new" || options.order === "old") return compareDates(date(a), date(b), options.order === "new") || name(a, b);
    if (options.order === "set") {
      const first = expansion(a);
      const second = expansion(b);
      if (!first || !second) return (first ? -1 : second ? 1 : 0) || name(a, b);
      return cardCollator.compare(first, second) || name(a, b);
    }
    if (options.order === "category") return cardCollator.compare(a.detailType, b.detailType) || name(a, b);
    return name(a, b);
  });
}

function openBrowseFilters() {
  if (!catalog) return;
  const inLibrary = ["deck", "collection", "favorites"].includes(deckKind);
  const scope = inLibrary ? deckKind : "";
  const pool = scope === "favorites" ? favoriteCards() : inLibrary ? deckPool : catalog.browse;
  const originalTitle = inLibrary ? deckPoolTitle : "Catalogo";
  const content = item("form");
  content.append(item("p", "filter-scope", inLibrary ? "Stai sfogliando " + originalTitle : "Catalogo · date delle stampe TCG conosciute"));
  const grid = item("div", "filter-fields");
  const fields = new Map();

  function field(key, label, input, wide = false) {
    const wrap = item("label", wide ? "filter-field wide" : "filter-field");
    const heading=item('span','filter-field-heading');const glyphs={query:'⌕',order:'↕',type:'◇',category:'▦',attribute:'✧',rarity:'★',expansion:'▤'};const glyph=item('span','filter-glyph',glyphs[key]||'·');glyph.setAttribute('aria-hidden','true');heading.append(glyph,item('span','',label));wrap.append(heading);
    input.name = key;
    input.value = deckFilters[key] || "";
    wrap.append(input);
    grid.append(wrap);
    fields.set(key, input);
  }

  function dropdown(key, label, options, wide = false) {
    const input = item("select");
    for (const [value, name] of options) {
      const option = item("option", "", name);
      option.value = value;
      input.append(option);
    }
    field(key, label, input, wide);
    if(desktopTools()&&['type','attribute','rarity'].includes(key)){
      const wrap=input.parentElement;wrap.classList.add('wide','visual-filter');input.classList.add('visual-filter-native');
      const chips=item('div','filter-chips');const glyphs={monster:'◆',spell:'✦',trap:'▣',skill:'⚡',DARK:'☾',LIGHT:'☀',EARTH:'▲',WATER:'≈',FIRE:'♨',WIND:'≋',DIVINE:'✧'};
      for(const [value,name] of options){const chip=control('', 'filter-chip',()=>{input.value=value;input.dispatchEvent(new Event('change',{bubbles:true}));});chip.dataset.value=value;chip.dataset.kind=key;chip.title=name;chip.append(filterChipIcon(key,value),item('span','',name));chips.append(chip);}
      const sync=()=>{for(const chip of chips.children)chip.setAttribute('aria-pressed',String(chip.dataset.value===input.value));};input.addEventListener('change',sync);content.addEventListener('input',sync);content.addEventListener('change',sync);wrap.append(chips);sync();
    }
  }

  const search = item("input");
  search.type = "search";
  search.placeholder = "Nome, archetipo o codice…";
  search.autocomplete = "off";
  field("query", "Cerca nello sfoglio", search, true);
  dropdown("order", "Ordina", [["", "Ordine attuale"], ["name", "Nome A–Z"], ["price-low", "Prezzo indicativo crescente (€)"], ["price-high", "Prezzo indicativo decrescente (€)"], ["new", "Più recenti"], ["old", "Più vecchie"],
    ["set", "Per espansione"], ["category", "Per categoria"]]);
  dropdown("type", "Tipo", [["", "Tutti"], ["monster", "Mostri"], ["spell", "Magie"], ["trap", "Trappole"], ["skill", "Abilità"]]);
  dropdown("category", "Categoria", [["", "Tutte"], ...Object.entries(Catalog.categories)]);
  dropdown("attribute", "Attributo", [["", "Tutti"], ...Object.entries(Catalog.attributes)]);
  dropdown("rarity", "Rarità", [["", "Tutte"], ...Object.entries(Catalog.rarities)]);
  dropdown("expansion", "Espansione", [["", "Tutte le espansioni"],
    ...catalog.expansions.map(set => [set.name, [set.code, set.name].filter(Boolean).join(" · ")])], true);
  if(desktopTools()){
    const sections=[['Identità','◇',['type','category','attribute'],true],['Stampe','✦',['rarity','expansion'],false]];
    for(const [title,icon,keys,initial] of sections){const section=item('details','filter-section');const pref='duello-filter-section-'+title;section.open=localStorage.getItem(pref)===null?initial:localStorage.getItem(pref)==='true';const summary=item('summary','filter-section-title');summary.append(item('span','section-symbol',icon),item('strong','',title),item('span','section-active'));const inner=item('div','filter-fields');for(const key of keys){const field=fields.get(key);if(field)inner.append(field.parentElement);}section.append(summary,inner);grid.append(section);section.addEventListener('toggle',()=>localStorage.setItem(pref,String(section.open)));const update=()=>{const count=keys.filter(key=>fields.get(key)?.value).length;summary.querySelector('.section-active').textContent=count?String(count):'';};content.addEventListener('change',update);content.addEventListener('input',update);update();}
  }
  content.append(grid);

  const status = item("p", "filter-count");
  status.setAttribute("role", "status");
  const actions = item("div", "filter-actions");
  const submit = item("button", "primary");
  submit.type = "submit";
  const reset = control("Azzera", "secondary", () => {
    for (const input of fields.values()) {input.value = "";input.dispatchEvent(new Event("change",{bubbles:true}));}
    refresh();
  });
  const favoriteShelf = control("Preferiti · " + numberFormat.format(favoriteCards().length), "secondary", openFavorites);
  actions.classList.add('browse-filter-commands');submit.classList.add('filter-apply');reset.classList.add('filter-reset');favoriteShelf.classList.add('filter-favorites');submit.append(icon('cards'),item('span','','Sfoglia'),icon('next'));reset.replaceChildren(icon('reset-filter'),item('span','','Azzera'));favoriteShelf.replaceChildren(icon('heart'),item('span','','Preferiti'),item('span','favorite-total',numberFormat.format(favoriteCards().length)));actions.append(submit, reset, favoriteShelf);
  content.append(status, actions);
  function options() { return Object.fromEntries([...fields].map(([key, input]) => [key, input.value])); }
  function refresh() {
    const count = screenCards(pool, options()).length;
    status.textContent = count ? numberFormat.format(count) + (count === 1 ? " carta" : " carte") : "Nessuna carta corrisponde ai filtri";

    submit.disabled = count === 0;
  }
  content.addEventListener("input", refresh);
  content.addEventListener("change", refresh);
  content.addEventListener("submit", event => {
    event.preventDefault();
    const settings = options();
    const matches = sortedCards(screenCards(pool, settings), settings);
    if (!matches.length) return;
    const active = settings.order === (deckFilters.order || "") ? matches.indexOf(currentCard()) : 0;
    const title = settings.expansion || (scope ? originalTitle : "Sfoglia le carte");
    closeBrowseTool("filters");
    dialog.close();
    setDeck(matches, title, Math.max(0, active), { kind: scope, pool, poolTitle: originalTitle, filters: settings });
  });
  refresh();
  openBrowseTool("filters","Filtri",content,"filter-icon");
}

function sameCard(id, card) {
  return id === card.id || catalog?.byId.get(id)?.id === card.id;
}

function copiesOf(group, card) {
  return group.cards.reduce((count, id) => count + Number(sameCard(id, card)), 0);
}

function changeMembership(groupId, card, add) {
  const group = collections.find(entry => entry.id === groupId);
  if (!group || Boolean(copiesOf(group, card)) === add) return;
  const cards = add ? [...group.cards, card.id] : group.cards.filter(id => !sameCard(id, card));
  updateCollections(collections.map(entry => entry.id === groupId ? { ...entry, cards } : entry),
    add ? "Aggiunta a " + group.name : "Rimossa da " + group.name);
}

function changeCopies(groupId, card, amount) {
  const group = collections.find(entry => entry.id === groupId && entry.kind === "deck");
  if (!group) return 0;
  let cards;
  if (amount > 0) cards = [...group.cards, card.id];
  else {
    const index = group.cards.findLastIndex(id => sameCard(id, card));
    if (index < 0) return 0;
    cards = group.cards.filter((_, position) => position !== index);
  }
  const next = { ...group, cards };
  updateCollections(collections.map(entry => entry.id === groupId ? next : entry));
  return copiesOf(next, card);
}

function quantityControl(group, card, restoreFocus = false) {
  const area = item("div", "quantity");
  const count = item("output");
  const plus = control("+", "secondary", () => change(1));
  const minus = control("−", "secondary", () => change(-1));
  plus.setAttribute("aria-label", "Aggiungi una copia di " + card.name);
  minus.setAttribute("aria-label", "Rimuovi una copia di " + card.name);
  area.dataset.deck = group.id;
  area.dataset.card = card.id;
  plus.dataset.change = "plus";
  minus.dataset.change = "minus";
  area.append(minus, count, plus);

  function display(value) {
    count.value = numberFormat.format(value);
    minus.disabled = value === 0;
  }

  function change(amount) {
    const focus = restoreFocus && area.contains(document.activeElement);
    const value = changeCopies(group.id, card, amount);
    display(value);
    if (focus) {
      const row = Array.from(document.querySelectorAll("#collection-list .quantity"))
        .find(node => node.dataset.deck === group.id && node.dataset.card === card.id);
      if (row) row.querySelector(amount > 0 ? '[data-change="plus"]' : '[data-change="minus"]')?.focus();
      else document.getElementById("group-" + group.id)?.focus();
    }
  }

  display(copiesOf(group, card));
  return area;
}

let marketAliasSource=null,marketAliases=new Map();
function marketQuote(card){if(!card)return null;const prices=window.cardmarketSnapshot?.cards;if(!prices)return null;const key=n=>String(n||'').toLowerCase().trim(),normalize=n=>key(n).normalize('NFKC').replace(/[‐‑‒–—-]/g,' ').replace(/\s+/g,' ');if(marketAliasSource!==prices){marketAliases=new Map();for(const [name,q] of Object.entries(prices)){const k=normalize(name);marketAliases.set(k,marketAliases.has(k)?null:q);}marketAliasSource=prices;}for(const name of [card.englishName,card.name]){const q=prices[key(name)]||marketAliases.get(normalize(name));if(Number.isFinite(q?.[1])&&q[1]>0)return q;}return null;}
function marketEstimate(card){return marketQuote(card)?.[1]??null;}
function marketEuro(value){return new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(value);}
function collectionEstimate(cards,total=cards.length){const quotes=cards.map(marketEstimate).filter(v=>v!==null);return {value:quotes.reduce((a,b)=>a+b,0),covered:quotes.length,total};}
function collectionMarketRows(group){
  const counts=new Map();let slots=[],prints={};try{slots=JSON.parse(localStorage.getItem('duello-binder-'+group.id)||'[]');prints=JSON.parse(localStorage.getItem('duello-binder-prints-'+group.id)||'{}')}catch{}
  for(const id of group.cards){const key=String(id);counts.set(key,(counts.get(key)||0)+1)}
  const physical=new Map(),used=new Map();if(Array.isArray(slots)&&group.kind!=='deck')for(const [i,id] of slots.entries()){const key=String(id),p=prints?.[i],seen=(used.get(key)||0)+1;used.set(key,seen);if(seen>(counts.get(key)||0)||String(p?.id)!==key)continue;const n=Math.min(999,Math.max(1,Math.floor(Number(p.quantity)||1)));physical.set(key,(physical.get(key)||0)+n-1)}
  return [...counts].map(([id,n])=>{const card=catalog?.byId.get(id)||catalog?.byId.get(id.padStart(8,'0'));return {card,id,quantity:n+(physical.get(id)||0),q:marketQuote(card)}});
}
function showCollectionMarket(group){
  const panel=item('div','market-panel collection-market-dashboard'),data=window.cardmarketSnapshot,rows=collectionMarketRows(group),counts=new Map(group.cards.map(id=>[String(id),true]));let slots=[],prints={};try{slots=JSON.parse(localStorage.getItem('duello-binder-'+group.id)||'[]');prints=JSON.parse(localStorage.getItem('duello-binder-prints-'+group.id)||'{}')}catch{}
  const totalCopies=rows.reduce((s,r)=>s+r.quantity,0);
  const quoted=rows.filter(r=>Number.isFinite(r.q?.[1])),covered=quoted.reduce((s,r)=>s+r.quantity,0),sum=i=>quoted.reduce((s,r)=>s+(Number.isFinite(r.q[i])?r.q[i]*r.quantity:0),0);
  const metrics=item('div','market-metrics');metrics.append(marketMetric('Trend minimo',covered?marketEuro(sum(1)):'—','Stima per nome'),marketMetric('Trend massimo',covered?marketEuro(sum(2)):'—','Versioni differenti'),marketMetric('Copertura',covered+' / '+totalCopies,'Copie quotate'));const coverage=item('progress','collection-coverage');coverage.max=Math.max(1,totalCopies);coverage.value=covered;coverage.setAttribute('aria-label','Copertura delle quotazioni');metrics.lastElementChild.append(coverage);
  panel.append(metrics,item('p','market-source','Cardmarket · '+(data?.date||'Data non disponibile')+' · edizioni, condizioni e lingue non verificate. Quantità integrate dal raccoglitore.'));
  const days=[...new Set(rows.flatMap(r=>(data?.history?.[(r.card?.englishName||r.card?.name||'').toLowerCase().trim()]||[]).map(h=>h[0])))].sort();
  const historical=quoted.map(r=>({quantity:r.quantity,prices:new Map(data?.history?.[(r.card.englishName||r.card.name).toLowerCase().trim()]||[])}));
  const comparable=historical.filter(r=>days.every(d=>Number.isFinite(r.prices.get(d))));
  if(days.length>=2&&comparable.length){const series=days.map(d=>comparable.reduce((s,r)=>s+r.quantity*r.prices.get(d),0));const first=series[0],last=series.at(-1),delta=last-first;const history=item('div','market-history collection-market-history');history.append(item('h4','','Andamento del valore delle carte attuali'),marketMetric('Variazione', (delta>=0?'+':'')+marketEuro(delta),first>0?((delta/first*100>=0?'+':'')+(delta/first*100).toFixed(2)+'%'):'',delta>=0?'positive':'negative'));const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 320 100');svg.setAttribute('role','img');svg.setAttribute('aria-label','Storico del valore stimato');const lo=Math.min(...series),hi=Math.max(...series),points=series.map((v,i)=>[10+i*300/(series.length-1),85-(v-lo)/Math.max(.00001,hi-lo)*70]);const line=document.createElementNS(svg.namespaceURI,'polyline');line.setAttribute('points',points.map(p=>p.join(',')).join(' '));line.setAttribute('fill','none');line.setAttribute('stroke','currentColor');line.setAttribute('stroke-width','2');svg.append(line);history.append(svg,item('p','result-count',days[0]+' · '+marketEuro(first)+' → '+days.at(-1)+' · '+marketEuro(last)),item('p','market-source',comparable.reduce((s,r)=>s+r.quantity,0)+' copie con storico completo. Composizione attuale mantenuta costante; non è lo storico delle acquisizioni.'));panel.append(history)}
  let editionUSD=0,editionCopies=0;const ownedEditions=item('div','market-history');ownedEditions.append(item('h4','','Stampe registrate nel raccoglitore'));
  if(Array.isArray(slots)&&group.kind!=='deck')for(const [i,id] of slots.entries()){const p=prints?.[i],card=catalog?.byId.get(String(id));if(!counts.has(String(id))||p?.id!==String(id)||!p.edition)continue;const e=card?.editions?.find(e=>e.key===p.edition);if(!e)continue;const n=Math.min(999,Math.max(1,Math.floor(Number(p.quantity)||1)));const row=item('div','collection-market-row');row.append(item('strong','',card.name+' · '+e.code),item('small','',n+' copie · '+(p.language||'Lingua non specificata')+' · '+(p.condition||'Condizione non specificata')),item('strong','',Number.isFinite(e.marketPrice)?new Intl.NumberFormat('it-IT',{style:'currency',currency:'USD'}).format(e.marketPrice*n):'—'));ownedEditions.append(row);if(Number.isFinite(e.marketPrice)){editionUSD+=e.marketPrice*n;editionCopies+=n}}
  if(ownedEditions.children.length>1){ownedEditions.append(item('p','market-source','YGOPRODeck · '+editionCopies+' copie con stima per stampa: '+new Intl.NumberFormat('it-IT',{style:'currency',currency:'USD'}).format(editionUSD)+' · dato separato dal totale EUR, senza correzioni per lingua o condizione.'));panel.append(ownedEditions)}
  const filter=item('input');filter.type='search';filter.placeholder='Cerca una carta nel gruppo';const order=item('select');for(const [v,t] of [['value','Valore totale decrescente'],['unit','Prezzo unitario decrescente'],['name','Nome A–Z'],['missing','Prezzi mancanti']])order.append(new Option(t,v));const tools=item('div','collection-market-tools');tools.append(filter,order);const list=item('div','collection-market-rows');panel.append(tools,list);
  function render(){const term=filter.value.trim().toLowerCase();const value=r=>Number.isFinite(r.q?.[1])?r.q[1]:-1;const filtered=rows.filter(r=>(r.card?.name||r.id).toLowerCase().includes(term)&& (order.value!=='missing'||value(r)<0));filtered.sort((a,b)=>order.value==='name'?(a.card?.name||a.id).localeCompare(b.card?.name||b.id,'it'):order.value==='unit'?value(b)-value(a):value(b)*b.quantity-value(a)*a.quantity);list.replaceChildren();for(const r of filtered){const row=item('div','collection-market-row'),name=item('div');name.append(item('strong','',r.card?.name||r.id),item('small','',r.quantity+' copie · '+(value(r)<0?'Prezzo non disponibile':marketEuro(value(r))+' / carta')));row.append(name,item('strong','',value(r)<0?'—':marketEuro(value(r)*r.quantity)));if(r.card){const link=item('a','','Cardmarket ↗');link.href='https://www.cardmarket.com/it/YuGiOh/Products/Search?searchString='+encodeURIComponent(r.card.englishName||r.card.name);link.target='_blank';link.rel='noopener noreferrer';row.append(link)}list.append(row)}if(!filtered.length)list.append(item('p','result-count','Nessuna carta corrispondente.'))}
  filter.setAttribute('aria-label','Cerca nelle quotazioni');order.setAttribute('aria-label','Ordina quotazioni');filter.oninput=render;order.onchange=render;render();openDialog('Valutazione · '+group.name,panel);
}
function openCollectionGrid(group,restore=0,focusIndex=null) {
  const cards=group.cards.map(id=>catalog?.byId.get(String(id))).filter(Boolean);
  const section=select('#binder-page'),heading=item('header','binder-heading'),grid=item('div','result-grid collection-gallery');
  const controls=item('div','collection-gallery-controls'),minus=control('−','secondary',()=>resize(columns+1)),plus=control('+','secondary',()=>resize(columns-1));
  const count=item('span','binder-count',cards.length+' carte');
  heading.append(control('‹ Collezioni','secondary',()=>showView('collections')),item('h1','',group.name),count);
  if(group.kind!=='deck')heading.append(control('Raccoglitore','secondary',()=>openBinder(group)));
  let columns=Math.max(1,Math.min(12,Number(localStorage.getItem('duello-collection-grid-columns'))||Math.max(2,Math.floor(innerWidth/160))));
  const zoomLabel=item('span','',columns+' colonne'),zoomSlider=item('input');zoomSlider.type='range';zoomSlider.min='1';zoomSlider.max='12';zoomSlider.value=String(13-columns);zoomSlider.setAttribute('aria-label','Dimensione delle carte');zoomSlider.addEventListener('input',()=>resize(13-Number(zoomSlider.value)));minus.setAttribute('aria-label','Riduci dimensione carte');plus.setAttribute('aria-label','Ingrandisci carte');controls.append(minus,zoomSlider,plus,zoomLabel);
  heading.append(controls);section.replaceChildren(heading,grid);showView('binder-page');
  const nodes=new Map();let frame=0,gesture=null,suppress=0;
  const topSpacer=item('div','search-virtual-spacer'),bottomSpacer=item('div','search-virtual-spacer');
  for(const s of [topSpacer,bottomSpacer])s.style.gridColumn='1/-1';
  function geometry(){const gap=parseFloat(getComputedStyle(grid).gap)||8;return {gap,row:(grid.clientWidth-gap*(columns-1))/columns/.688+gap};}
  function paint(){
    if(!grid.isConnected||section.hidden)return;
    const {gap,row}=geometry();if(row<=0)return;
    const total=Math.ceil(cards.length/columns),top=grid.getBoundingClientRect().top,first=Math.min(total,Math.max(0,Math.floor((-top-1000)/row))),last=Math.min(total,Math.max(first,Math.ceil((innerHeight-top+1000)/row)));
    const desired=[];if(first){topSpacer.style.height=Math.max(0,first*row-gap)+'px';desired.push(topSpacer);}
    for(let i=first*columns;i<Math.min(cards.length,last*columns);i++){
      let el=nodes.get(i);if(!el){const card=cards[i];el=item('div','collection-gallery-card');el.dataset.index=i;el.append(tile(card,()=>{if(performance.now()<suppress)return;const y=scrollY;setDeck(cards,group.name,i,{kind:group.kind==='deck'?'deck':'collection'});const back=control('‹ Griglia','secondary',()=>openCollectionGrid(group,y));back.id='binder-return';select('.edition-bar').prepend(back);},null,true));nodes.set(i,el);}desired.push(el);
    }
    if(last<total){bottomSpacer.style.height=Math.max(0,(total-last)*row-gap)+'px';desired.push(bottomSpacer);}
    const keep=new Set(desired);for(const el of [...grid.children])if(!keep.has(el)){const face=el.querySelector('.search-card-face');if(face)searchFaceObserver.unobserve(face);el.remove();}
    let cursor=grid.firstChild;for(const el of desired){if(el===cursor){cursor=cursor.nextSibling;continue;}grid.insertBefore(el,cursor);const face=el.querySelector('.search-card-face');if(face)searchFaceObserver.observe(face);}
    for(const [i,el] of nodes){if(nodes.size<=Math.max(180,desired.length*2))break;if(!el.isConnected)nodes.delete(i);}
  }
  function queue(){if(!grid.isConnected||section.hidden){window.removeEventListener('scroll',queue);window.removeEventListener('resize',queue);return;}if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint()});}
  function resize(n,anchor){n=Math.max(1,Math.min(12,n));if(n===columns)return;const before=geometry(),top=grid.getBoundingClientRect().top;const index=Number(anchor?.dataset.index??Math.min(Math.max(0,cards.length-1),Math.max(0,Math.floor(-top/before.row))*columns));const oldTop=anchor?.isConnected?anchor.getBoundingClientRect().top:top+Math.floor(index/columns)*before.row;columns=n;grid.style.setProperty('--gallery-columns',columns);zoomLabel.textContent=columns+' colonne';zoomSlider.value=String(13-columns);minus.disabled=columns===12;plus.disabled=columns===1;try{localStorage.setItem('duello-collection-grid-columns',String(columns));}catch{}const {row}=geometry();const target=Math.max(0,scrollY+grid.getBoundingClientRect().top+Math.floor(index/columns)*row-oldTop);paint();window.scrollTo(0,target);paint();}
  grid.style.setProperty('--gallery-columns',columns);
  let wheelAt=-Infinity;grid.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();if(performance.now()-wheelAt<100)return;wheelAt=performance.now();resize(columns+(e.deltaY>0?1:-1),document.elementFromPoint(e.clientX,e.clientY)?.closest('.collection-gallery-card'));},{passive:false});
  const distance=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  grid.addEventListener('touchstart',e=>{if(e.touches.length!==2)return;gesture={d:distance(e.touches),columns,anchor:document.elementFromPoint((e.touches[0].clientX+e.touches[1].clientX)/2,(e.touches[0].clientY+e.touches[1].clientY)/2)?.closest('.collection-gallery-card')};e.preventDefault();},{passive:false});
  grid.addEventListener('touchmove',e=>{if(!gesture||e.touches.length!==2)return;e.preventDefault();const n=Math.max(1,Math.min(12,Math.round(gesture.columns*gesture.d/Math.max(1,distance(e.touches)))));if(n!==columns)resize(n,gesture.anchor);},{passive:false});
  for(const event of ['touchend','touchcancel'])grid.addEventListener(event,()=>{if(gesture){gesture=null;suppress=performance.now()+350;}},{passive:true});
  let trackpad=null;
  grid.addEventListener('gesturestart',e=>{e.preventDefault();trackpad={columns,anchor:document.elementFromPoint(e.clientX,e.clientY)?.closest('.collection-gallery-card')};},{passive:false});
  grid.addEventListener('gesturechange',e=>{if(!trackpad)return;e.preventDefault();resize(Math.round(trackpad.columns/Math.max(.1,e.scale)),trackpad.anchor);},{passive:false});
  grid.addEventListener('gestureend',e=>{e.preventDefault();trackpad=null;},{passive:false});
  window.addEventListener('scroll',queue,{passive:true});window.addEventListener('resize',queue);paint();if(restore||focusIndex!==null)requestAnimationFrame(()=>{const target=focusIndex===null?restore:Math.max(0,scrollY+grid.getBoundingClientRect().top+Math.floor(focusIndex/columns)*geometry().row-100);window.scrollTo(0,target);paint();});
}

function parseYdk(text){const sections={main:[],extra:[],side:[]};let section='main';for(const raw of text.replace(/^\uFEFF/,'').split(/\r?\n/)){const line=raw.trim();if(!line)continue;if(line==='#main'||line==='#extra'||line==='!side'){section=line.slice(1);continue}if(line.startsWith('#'))continue;if(!/^\d{1,12}$/.test(line))throw Error('Riga YDK non valida: '+line.slice(0,40));sections[section].push(line)}return sections}
function deckSections(group){const result={main:[],extra:[],side:[]},remaining=new Map();for(const id of group.cards){const k=String(id);remaining.set(k,(remaining.get(k)||0)+1)}for(const section of ['side','extra','main'])for(const id of group.ydk?.[section]||[]){if(remaining.get(id)>0){result[section].push(id);remaining.set(id,remaining.get(id)-1)}}for(const [id,n] of remaining){const card=catalog?.byId.get(id);const section=/fusion|fusione|synchro|sincro|xyz|link/i.test([card?.frame,card?.detailType,...(card?.category||[])].join(' '))?'extra':'main';for(let i=0;i<n;i++)result[section].push(id)}return result}
function downloadGroup(group,format){let text;if(format==='ydk'){const s=deckSections(group);text=['#created by Duello Teca','#main',...s.main,'#extra',...s.extra,'!side',...s.side].join('\n')+'\n'}else{let slots=[],prints={};try{slots=JSON.parse(localStorage.getItem('duello-binder-'+group.id)||'[]');prints=JSON.parse(localStorage.getItem('duello-binder-prints-'+group.id)||'{}')}catch{}text=JSON.stringify({format:'duello-teca-group-v1',group,slots,prints},null,2)}const url=URL.createObjectURL(new Blob([text],{type:format==='json'?'application/json':'text/plain'}));const a=item('a');a.href=url;a.download=(group.name.replace(/[^\p{L}\p{N} _-]/gu,'_')||'mazzo')+'.'+format;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function parseYdke(text){const parts=text.trim().slice(7).split('!');if(parts.length!==4||parts[3]!=='')throw Error('URL YDKE non valido');const result={};for(const [i,k] of ['main','extra','side'].entries()){const raw=atob(parts[i]);if(raw.length%4||raw.length>40000)throw Error('Sezione YDKE non valida');const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)),view=new DataView(bytes.buffer);result[k]=[];for(let j=0;j<bytes.length;j+=4)result[k].push(String(view.getUint32(j,true)))}return result}
function encodeYdke(sections){return 'ydke://'+['main','extra','side'].map(k=>{const bytes=new Uint8Array(sections[k].length*4),view=new DataView(bytes.buffer);sections[k].forEach((id,i)=>{const n=Number(id);if(!Number.isInteger(n)||n<1||n>4294967295)throw Error('ID non compatibile con YDKE');view.setUint32(i*4,n,true)});return btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(''))}).join('!')+'!'}
function shareYdke(group){try{const panel=item('div','transfer-panel transfer-import'),value=item('textarea');value.value=encodeYdke(deckSections(group));value.readOnly=true;value.rows=4;value.setAttribute('aria-label','Codice YDKE');panel.append(item('p','transfer-intro','URL YDKE da incollare in un simulatore compatibile.'),value,control('Copia URL','primary',async()=>{try{await navigator.clipboard.writeText(value.value);announce('URL copiato')}catch{value.select()}}));openDialog('Esporta YDKE',panel)}catch(e){announce(e.message)}}
function importGroupDialog(){const panel=item('div','transfer-panel transfer-import'),file=item('input'),paste=item('textarea'),name=item('input'),kind=item('select'),status=item('p','result-count');file.type='file';file.accept='.ydk,.json,.txt';paste.placeholder='Incolla un link Omega, URL ydke:// o testo YDK';name.placeholder='Nome della raccolta (facoltativo)';kind.append(new Option('Mazzo','deck'),new Option('Collezione','collection'));const field=(label,node)=>{const wrap=item('label','transfer-field');wrap.append(item('span','',label),node);return wrap};paste.rows=3;status.setAttribute('role','status');panel.append(item('p','transfer-intro','YDK · YDKE · JSON · link Omega'),field('File',file),field('Oppure incolla un codice',paste),field('Nome facoltativo',name),field('Tipo di raccolta',kind),status,control('Importa','primary',async()=>{try{const f=file.files[0];if((!f&&!paste.value.trim())||f?.size>2000000)throw Error('Seleziona un file fino a 2 MB.');let text=paste.value.trim()||await f.text();if(text.length>2000000)throw Error('Testo troppo lungo: massimo 2 MB');if(text.startsWith('https://omega.duelistsunite.org/')){const u=new URL(text);if(u.pathname!=='/deck-builder'||!u.searchParams.get('d')?.startsWith('ydke://'))throw Error('Link Omega non supportato');text=u.searchParams.get('d')}let g,slots=[],prints={};if(text.trim().startsWith('{')){const b=JSON.parse(text);if(b.format!=='duello-teca-group-v1')throw Error('Formato JSON non riconosciuto');g=b.group;slots=b.slots;prints=b.prints}else{const ydk=text.trim().startsWith('ydke://')?parseYdke(text):parseYdk(text);g={name:f?f.name.replace(/\.[^.]+$/,''):'Mazzo importato',kind:kind.value,cards:[...ydk.main,...ydk.extra,...ydk.side],ydk}}if(!g||!Array.isArray(g.cards)||!g.cards.length||g.cards.length>10000||g.cards.some(id=>!/^\d{1,12}$/.test(String(id))))throw Error('Carte non valide');const unknown=[...new Set(g.cards.map(String))].filter(id=>!catalog?.byId.has(id));if(unknown.length&&!confirm(unknown.length+' ID non presenti nel catalogo. Conservarli comunque?'))return;const next={id:crypto.randomUUID(),name:(name.value.trim()||String(g.name||'Importazione')).slice(0,100),kind:g.kind==='deck'?'deck':'collection',cards:g.cards.map(String)};if(g.ydk&&['main','extra','side'].every(k=>Array.isArray(g.ydk[k])&&g.ydk[k].every(id=>typeof id==='string'&&/^\d{1,12}$/.test(id))))next.ydk=g.ydk;if(Array.isArray(slots)&&slots.length<=10000&&slots.every(id=>id===null||next.cards.includes(String(id)))){localStorage.setItem('duello-binder-'+next.id,JSON.stringify(slots));const safe={};for(const [i,p] of Object.entries(prints||{})){if(p&&slots[i]===p.id)safe[i]={id:p.id,edition:String(p.edition||'').slice(0,200),quantity:Math.max(1,Math.min(999,Math.floor(Number(p.quantity)||1))),condition:String(p.condition||'').slice(0,20),language:String(p.language||'').slice(0,20)}}localStorage.setItem('duello-binder-prints-'+next.id,JSON.stringify(safe))}updateCollections([...collections,next],'Raccolta importata');dialog.close()}catch(e){status.textContent=e.message}}));openDialog('Importa mazzo o collezione',panel)}
function showCollectionTextExport(group) {
  const panel = item('div', 'transfer-panel transfer-import');
  const language = item('select'), scope = item('select'), preview = item('textarea');
  const status = item('p', 'result-count'), feedback = item('p', 'result-count');
  status.setAttribute('role', 'status');
  feedback.setAttribute('role', 'status');
  language.append(new Option('Cardmarket · nomi inglesi', 'cardmarket'), new Option('Testo italiano', 'italian'));
  scope.append(new Option('Tutte le carte', 'all'), new Option('Main Deck', 'main'),
    new Option('Extra Deck', 'extra'), new Option('Side Deck', 'side'));
  preview.readOnly = true;
  preview.rows = 12;
  preview.wrap = 'off';
  preview.setAttribute('aria-label', 'Anteprima del testo da esportare');
  const field = (label, node) => {
    const wrap = item('label', 'transfer-field');
    wrap.append(item('span', '', label), node);
    return wrap;
  };
  let result = null;
  const copy = control('Copia testo', 'primary', async () => {
    if (!result || result.missing.length || !result.text) return;
    try {
      if (!navigator.clipboard?.writeText) throw Error('Appunti non disponibili');
      await navigator.clipboard.writeText(result.text);
      feedback.textContent = 'Testo copiato negli appunti.';
    } catch {
      preview.focus();
      preview.select();
      try {
        feedback.textContent = document.execCommand('copy')
          ? 'Testo copiato negli appunti.' : 'Testo selezionato. Usa Copia dal menu del browser.';
      } catch {
        feedback.textContent = 'Testo selezionato. Usa Copia dal menu del browser.';
      }
    }
  });
  const download = control('Scarica .txt', 'secondary', () => {
    if (!result || result.missing.length || !result.text) return;
    const url = URL.createObjectURL(new Blob([result.text + '\n'], { type: 'text/plain;charset=utf-8' }));
    const link = item('a');
    link.href = url;
    link.download = (group.name.replace(/[^\p{L}\p{N} _-]/gu, '_') || 'collezione') + '.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    feedback.textContent = 'File di testo preparato.';
  });
  function refresh() {
    feedback.textContent = '';
    result = null;
    try {
      if (!catalog || !window.DuelloCollectionText) throw Error('Catalogo non disponibile.');
      let slots = [], prints = {};
      if (group.kind !== 'deck') {
        slots = JSON.parse(localStorage.getItem('duello-binder-' + group.id) || '[]');
        prints = JSON.parse(localStorage.getItem('duello-binder-prints-' + group.id) || '{}');
        if (!Array.isArray(slots) || !prints || typeof prints !== 'object') throw Error('Dati del raccoglitore non leggibili.');
      }
      const ids = group.kind === 'deck' && scope.value !== 'all'
        ? deckSections(group)[scope.value] : group.cards;
      result = window.DuelloCollectionText.format({
        ids, slots, prints, language: language.value, lookup: id => catalog.byId.get(id)
      });
      preview.value = result.text;
      status.textContent = result.total + ' copie · ' + result.distinct + ' nomi' +
        (result.missing.length ? ' · ' + result.missing.reduce((n, r) => n + r.quantity, 0) +
          ' copie senza nome disponibile. Verifica il catalogo o cambia lingua.' : '');
    } catch (error) {
      preview.value = '';
      status.textContent = error.message || 'Impossibile leggere la collezione.';
    }
    copy.disabled = download.disabled = !result?.text || Boolean(result.missing.length);
  }
  language.addEventListener('change', refresh);
  scope.addEventListener('change', refresh);
  panel.append(item('p', 'transfer-intro', group.name + ' · una riga per carta con quantità'), field('Formato', language));
  if (group.kind === 'deck') panel.append(field('Sezione', scope));
  panel.append(field('Anteprima', preview), status, copy, download, feedback,
    control('Indietro', 'secondary', () => openTransferMenu(group)));
  refresh();
  openDialog('Esporta come testo', panel);
}
function openTransferMenu(group){
  const panel=item('div','transfer-panel');
  panel.append(item('p','transfer-intro',group.name+' · '+group.cards.length+' carte'));
  const add=(title,desc,tag,fn)=>{const button=control('','transfer-option',fn),copy=item('span','transfer-option-copy');copy.append(item('strong','',title),item('small','',desc));button.append(item('span','transfer-format',tag),copy,item('span','transfer-arrow','↗'));panel.append(button)};
  add('File mazzo','Omega, EDOPro, YGOPRODeck','YDK',()=>downloadGroup(group,'ydk'));
  add('Backup raccolta','Edizioni, quantità e raccoglitore','JSON',()=>downloadGroup(group,'json'));
  add('Testo / Cardmarket','Copia o scarica le carte con le quantità','TXT',()=>showCollectionTextExport(group));
  if(group.kind==='deck'){add('Codice condivisibile','Copia il mazzo negli appunti','YDKE',()=>shareYdke(group));add('Apri in Omega','Deck Builder esterno','Ω',()=>{try{const url=new URL('https://omega.duelistsunite.org/deck-builder');url.searchParams.set('copy','');url.searchParams.set('d',encodeYdke(deckSections(group)));window.open(url.href,'_blank','noopener,noreferrer')}catch(e){announce(e.message)}})}
  openDialog('Esporta raccolta',panel);
}
function physicalCollectionCounts(){
  const total=new Map();for(const g of collections){if(g.kind==='deck')continue;const counts=new Map();for(const raw of g.cards){const id=String(raw);counts.set(id,(counts.get(id)||0)+1)}try{const slots=JSON.parse(localStorage.getItem('duello-binder-'+g.id)||'[]'),prints=JSON.parse(localStorage.getItem('duello-binder-prints-'+g.id)||'{}');const used=new Map();if(Array.isArray(slots))for(const [i,raw] of slots.entries()){const id=String(raw),p=prints[i],n=(used.get(id)||0)+1;used.set(id,n);if(n>(counts.get(id)||0)||String(p?.id)!==id)continue;const extra=Math.max(0,Math.min(999,Math.floor(Number(p.quantity)||1))-1);total.set(id,(total.get(id)||0)+extra)}}catch{}for(const [id,n] of counts)total.set(id,(total.get(id)||0)+n)}return total;
}
function showAccountingAudit(){
  if(!catalog)return;const panel=item('div','market-panel'),list=item('div','atlas-list'),summary=item('p','result-count'),expected=new Map(),actual=new Map(),labels=new Map(),issues=[];let ledger=[];try{ledger=JSON.parse(localStorage.getItem('duello-print-ledger-v1')||'[]');if(!Array.isArray(ledger))throw Error()}catch{issues.push('Registro contabile non leggibile');ledger=[]}
  for(const e of ledger.filter(e=>e.integrated&&!e.voided)){const k=e.card+'|'+e.edition;expected.set(k,(expected.get(k)||0)+(e.kind==='buy'?e.n:-e.n));labels.set(k,e.name+' · '+e.code)}
  for(const g of collections.filter(g=>g.kind!=='deck')){try{const slots=JSON.parse(localStorage.getItem('duello-binder-'+g.id)||'[]'),prints=JSON.parse(localStorage.getItem('duello-binder-prints-'+g.id)||'{}'),remaining=new Map();for(const id of g.cards)remaining.set(String(id),(remaining.get(String(id))||0)+1);for(const [i,raw] of slots.entries()){const id=String(raw),p=prints[i],valid=(remaining.get(id)||0)>0;if(valid)remaining.set(id,remaining.get(id)-1);if(!p?.accounted)continue;if(!valid||String(p.id)!==id||!Number.isInteger(p.quantity)||p.quantity<1||!catalog.byId.get(id)?.editions.some(e=>e.key===p.edition)){issues.push(g.name+' · tasca '+(i+1)+' incoerente');continue}const k=id+'|'+p.edition;actual.set(k,(actual.get(k)||0)+p.quantity);labels.set(k,catalog.byId.get(id).name+' · '+p.edition)}for(const [i,p] of Object.entries(prints))if(p?.accounted&&!slots[Number(i)])issues.push(g.name+' · riferimento contabile orfano '+i)}catch{issues.push(g.name+' · archivio non leggibile')}}
  let mismatches=0;for(const k of new Set([...expected.keys(),...actual.keys()])){const a=expected.get(k)||0,b=actual.get(k)||0;if(a===b)continue;mismatches++;const row=item('div','atlas-row');row.append(item('strong','',labels.get(k)||k),item('span','result-count','Contabilità: '+a+' · Inventario: '+b+' · Scostamento: '+(b-a)));list.append(row)}for(const issue of issues)list.append(item('p','result-count',issue));summary.textContent=mismatches+issues.length===0?'Nessuna discrepanza rilevata nelle copie contabilizzate.':mismatches+' differenze di quantità · '+issues.length+' anomalie strutturali';panel.append(summary,item('p','result-count','Controllo in sola lettura. Le copie senza costo documentato e i movimenti storici non integrati sono esclusi.'),list);openDialog('Diagnostica contabile',panel);
}
function showPrintAccounting(){
  if(!catalog)return;const key='duello-print-ledger-v1';let entries=[];try{entries=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(entries))entries=[]}catch{}const panel=item('div','market-panel'),code=item('input'),pick=item('select'),kind=item('select'),qty=item('input'),price=item('input'),date=item('input'),status=item('p','result-count'),list=item('div','atlas-list');code.placeholder='Codice esatto della stampa';kind.append(new Option('Acquisto','buy'),new Option('Vendita','sell'));qty.type='number';qty.min='1';qty.value='1';price.type='number';price.min='0';price.step='0.01';date.type='date';date.value=new Date().toISOString().slice(0,10);let matches=[];const group=item('select');for(const g of collections.filter(g=>g.kind!=='deck'))group.append(new Option(g.name,g.id));
  function lookup(){matches=[];pick.replaceChildren(new Option('Seleziona stampa',''));const q=code.value.trim().toUpperCase();if(!q)return;for(const c of catalog.cards)for(const e of c.editions)if(String(e.code).toUpperCase()===q){pick.append(new Option(c.name+' · '+e.name,String(matches.length)));matches.push({c,e})}if(matches.length===1)pick.value='0'}code.oninput=lookup;
  function balances(){const map=new Map();for(const e of entries.filter(e=>e.integrated&&!e.voided)){const k=e.card+'|'+e.edition,b=map.get(k)||{n:0,cents:0,margin:0};if(e.kind==='buy'){b.n+=e.n;b.cents+=e.cents}else{b.n-=e.n;b.cents-=e.cost;b.margin+=e.cents-e.cost}map.set(k,b)}return map}
  function refresh(){const map=balances();list.replaceChildren();for(const e of [...entries].reverse()){const row=item('div','atlas-row');row.append(item('strong','',e.name+' · '+e.code),item('span','result-count',e.date+' · '+(e.kind==='buy'?'Acquisto':'Vendita')+' · '+e.n+' copie · '+marketEuro(e.cents/100)+(e.kind==='sell'?' · Margine '+marketEuro((e.cents-e.cost)/100):'')));if(e===entries[entries.length-1]&&e.integrated&&!e.voided&&e.kind==='buy'&&e.id)row.append(control('Storna ultimo acquisto','secondary',()=>{if(!confirm('Stornare questo acquisto e rimuovere le copie originali?'))return;try{const g=collections.find(g=>g.id===e.group),sk='duello-binder-'+e.group,pk='duello-binder-prints-'+e.group,slots=JSON.parse(localStorage.getItem(sk)||'[]'),prints=JSON.parse(localStorage.getItem(pk)||'{}');if(!g)throw Error('Raccoglitore non disponibile');const i=slots.findIndex((v,j)=>String(v)===e.card&&prints[j]?.transaction===e.id&&prints[j]?.quantity===e.n);if(i<0)throw Error('Storno non sicuro: copie originali non identificabili');const cards=[...g.cards],j=cards.findIndex(v=>String(v)===e.card);if(j<0)throw Error('Inventario incoerente');localStorage.setItem('duello-accounting-backup-v1',JSON.stringify({date:new Date().toISOString(),entries,collections,slots,prints,group:g.id}));cards.splice(j,1);slots[i]=null;delete prints[i];localStorage.setItem(sk,JSON.stringify(slots));localStorage.setItem(pk,JSON.stringify(prints));updateCollections(collections.map(x=>x.id===g.id?{...g,cards}:x),'Acquisto stornato');e.voided=true;localStorage.setItem(key,JSON.stringify(entries));refresh()}catch(err){status.textContent=err.message}}));if(e.voided)row.append(item('span','result-count','Stornato'));list.append(row)}const totals=[...map.values()];status.textContent='Costo residuo documentato: '+marketEuro(totals.reduce((a,b)=>a+b.cents,0)/100)+' · Margine realizzato: '+marketEuro(totals.reduce((a,b)=>a+b.margin,0)/100)}
  panel.append(item('p','result-count','Nuovi movimenti aggiornano il raccoglitore selezionato e il bilancio. Non registrare nuovamente spese già inserite manualmente.'));for(const [label,el] of [['Raccoglitore',group],['Codice',code],['Stampa',pick],['Operazione',kind],['Quantità',qty],['Importo totale EUR',price],['Data',date]]){const wrap=item('label');wrap.append(item('span','',label),el);panel.append(wrap)}
  panel.append(control('Registra movimento','primary',()=>{const x=pick.value===''?null:matches[Number(pick.value)],n=Number(qty.value),v=Number(price.value);if(!x||!date.value||!Number.isInteger(n)||n<1||n>999||price.value===''||!Number.isFinite(v)||v<0||v>1000000){status.textContent='Verifica i dati';return}const b=balances().get(String(x.c.id)+'|'+x.e.key),sell=kind.value==='sell';if(sell&&(!b||b.n<n)){status.textContent='Copie con costo documentato insufficienti';return}const cost=sell?Math.round(b.cents*n/b.n):0;try{const g=collections.find(g=>g.id===group.value&&g.kind!=='deck');if(!g)throw Error('Seleziona un raccoglitore');const id=String(x.c.id),sk='duello-binder-'+g.id,pk='duello-binder-prints-'+g.id,slots=JSON.parse(localStorage.getItem(sk)||'[]'),prints=JSON.parse(localStorage.getItem(pk)||'{}'),cards=[...g.cards];if(!Array.isArray(slots)||!prints||typeof prints!=='object')throw Error('Archivio non valido');const tx=crypto.randomUUID();if(sell){let left=n;for(let i=0;i<slots.length&&left;i++){const p=prints[i];if(String(slots[i])!==id||String(p?.id)!==id||p.edition!==x.e.key||!p.accounted)continue;const count=Math.max(1,Number(p.quantity)||1),take=Math.min(left,count);left-=take;if(take===count){const j=cards.findIndex(v=>String(v)===id);if(j<0)throw Error('Inventario incoerente');cards.splice(j,1);slots[i]=null;delete prints[i]}else prints[i]={...p,quantity:count-take}}if(left)throw Error('Copie contabilizzate insufficienti nel raccoglitore')}else{const i=slots.length;slots.push(id);cards.push(id);prints[i]={id,edition:x.e.key,quantity:n,language:'',condition:'',accounted:true,transaction:tx}}const entry={card:String(x.c.id),edition:x.e.key,code:x.e.code,name:x.c.name,kind:kind.value,n,cents:Math.round(v*100),cost,date:date.value,integrated:true,group:g.id,id:tx};localStorage.setItem(sk,JSON.stringify(slots));localStorage.setItem(pk,JSON.stringify(prints));updateCollections(collections.map(v=>v.id===g.id?{...g,cards}:v),'Inventario aggiornato');entries.push(entry);localStorage.setItem(key,JSON.stringify(entries));price.value='';refresh()}catch(err){status.textContent=err.message}}),status,list);lookup();refresh();openDialog('Contabilità per stampa',panel);
}
function showCollectionEconomics(){
  if(!catalog)return;const key='duello-sales-v1',read=k=>{try{const a=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(a)?a:[]}catch{return []}},acquisitions=read('duello-acquisitions-v1');let sales=read(key);const ledger=read('duello-print-ledger-v1').filter(e=>e.integrated&&!e.voided);const panel=item('div','market-panel'),metrics=item('div','progress-metrics'),history=item('div','atlas-list'),date=item('input'),description=item('input'),amount=item('input'),status=item('p','result-count');date.type='date';date.value=new Date().toISOString().slice(0,10);description.placeholder='Carta o lotto venduto';amount.type='number';amount.min='0';amount.step='0.01';
  const counts=physicalCollectionCounts();let value=0,covered=0,total=0;for(const [id,n] of counts){total+=n;const c=catalog.byId.get(id),q=c?marketEstimate(c):null;if(q!==null){value+=q*n;covered+=n}}
  function refresh(){const spent=[...acquisitions,...ledger.filter(e=>e.kind==='buy')].reduce((a,e)=>a+e.cents,0)/100,received=[...sales,...ledger.filter(e=>e.kind==='sell')].reduce((a,e)=>a+e.cents,0)/100;metrics.replaceChildren(marketMetric('Spese registrate',marketEuro(spent)),marketMetric('Incassi registrati',marketEuro(received)),marketMetric('Esborso netto',marketEuro(spent-received)),marketMetric('Valore indicativo',marketEuro(value),covered+'/'+total+' copie quotate'),marketMetric('Differenza teorica',marketEuro(value+received-spent),'Non è un profitto realizzato'));history.replaceChildren();let running=0;const events=[...acquisitions.map(e=>({...e,sign:-1})),...sales.map(e=>({...e,sign:1})),...ledger.map(e=>({...e,sign:e.kind==='buy'?-1:1}))].sort((a,b)=>a.date.localeCompare(b.date));for(const e of events){running+=e.sign*e.cents;const row=item('div','atlas-row');row.append(item('strong','',(e.sign<0?'Acquisto · ':'Vendita · ')+e.name),item('span','result-count',e.date+' · '+marketEuro(e.sign*e.cents/100)+' · saldo '+marketEuro(running/100)));if(e.sign===1&&!e.integrated)row.append(control('Rimuovi vendita','secondary',()=>{if(confirm('Rimuovere questa vendita dal registro?')){sales=sales.filter(x=>x.id!==e.id);localStorage.setItem(key,JSON.stringify(sales));refresh()}}));history.prepend(row)}}
  panel.append(metrics,item('p','result-count','Confronto fra registri manuali e valore corrente indicativo. I movimenti manuali non aggiornano l’inventario; quelli per stampa sono integrati; dati incompleti possono alterare la differenza.'));for(const [label,el] of [['Data vendita',date],['Descrizione',description],['Incasso netto EUR',amount]]){const wrap=item('label');wrap.append(item('span','',label),el);panel.append(wrap)}panel.append(control('Registra vendita','primary',()=>{const v=Number(amount.value);if(!date.value||!description.value.trim()||amount.value===''||!Number.isFinite(v)||v<0||v>1000000){status.textContent='Verifica i dati della vendita';return}sales.push({id:crypto.randomUUID(),date:date.value,name:description.value.trim().slice(0,200),cents:Math.round(v*100)});localStorage.setItem(key,JSON.stringify(sales));description.value=amount.value='';status.textContent='Vendita registrata';refresh()}),status,item('strong','','Movimenti economici'),history);refresh();openDialog('Bilancio collezione',panel);
}
function showAcquisitionHistory(){
  if(!catalog)return;const key='duello-acquisitions-v1';let entries=[];try{entries=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(entries))entries=[]}catch{}const panel=item('div','market-panel'),date=item('input'),name=item('input'),source=item('input'),amount=item('input'),quantity=item('input'),status=item('p','result-count'),metrics=item('div','progress-metrics'),list=item('div','atlas-list');date.type='date';date.value=new Date().toISOString().slice(0,10);name.placeholder='Carta, lotto o confezione';source.placeholder='Venditore o provenienza';amount.type='number';amount.min='0';amount.step='0.01';quantity.type='number';quantity.min='1';quantity.value='1';
  panel.append(metrics,item('p','result-count','Registro manuale delle spese in EUR. Non modifica le quantità dei raccoglitori.'));for(const [label,el] of [['Data',date],['Acquisizione',name],['Provenienza',source],['Prezzo totale EUR',amount],['Numero di carte (se noto)',quantity]]){const wrap=item('label');wrap.append(item('span','',label),el);panel.append(wrap)}
  const persist=()=>localStorage.setItem(key,JSON.stringify(entries));function refresh(){const sum=entries.reduce((a,e)=>a+e.cents,0),copies=entries.reduce((a,e)=>a+(e.quantity||0),0);metrics.replaceChildren(marketMetric('Spesa registrata',marketEuro(sum/100)),marketMetric('Acquisizioni',String(entries.length)),marketMetric('Carte dichiarate',String(copies)));list.replaceChildren();for(const e of [...entries].sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id))){const row=item('div','atlas-row');row.append(item('strong','',e.name+' · '+marketEuro(e.cents/100)),item('span','result-count',[e.date,e.source,e.quantity?e.quantity+' carte':''].filter(Boolean).join(' · ')),control('Rimuovi','secondary',()=>{if(confirm('Rimuovere questa voce dal registro delle spese?')){entries=entries.filter(x=>x.id!==e.id);persist();refresh()}}));list.append(row)}}
  panel.append(control('Registra acquisizione','primary',()=>{const v=Number(amount.value),n=quantity.value===''?0:Number(quantity.value);if(!date.value||!name.value.trim()||amount.value===''||!Number.isFinite(v)||v<0||v>1000000||!Number.isInteger(n)||n<0||n>100000){status.textContent='Verifica data, descrizione, prezzo e quantità.';return}entries.push({id:crypto.randomUUID(),date:date.value,name:name.value.trim().slice(0,200),source:source.value.trim().slice(0,200),cents:Math.round(v*100),quantity:n});persist();name.value=source.value=amount.value='';status.textContent='Acquisizione registrata';refresh()}),status,item('strong','','Storico acquisizioni'),list);refresh();openDialog('Registro acquisizioni',panel);
}
function editInventoryBatch(records){
  const panel=item('div','market-panel'),language=item('select'),condition=item('select'),destination=item('select'),status=item('p','result-count'),remove=item('input');remove.type='checkbox';
  for(const [el,values] of [[language,['','IT','EN','DE','FR','ES','PT','JP','KR']],[condition,['','MT','NM','EX','GD','LP','PL','PO']]]){el.append(new Option('Mantieni invariato','*'));for(const v of values)el.append(new Option(v||'Non specificata',v))}
  destination.append(new Option('Mantieni raccoglitore','*'));for(const g of collections.filter(g=>g.kind!=='deck'))destination.append(new Option(g.name,g.id));panel.append(item('strong','',records.length+' registrazioni selezionate'));for(const [label,el] of [['Lingua',language],['Condizioni',condition],['Destinazione',destination],['Rimuovi tutte le copie selezionate',remove]]){const wrap=item('label');wrap.append(item('span','',label),el);panel.append(wrap)}panel.append(status);
  panel.append(control('Applica modifiche','primary',()=>{if(remove.checked&&!confirm('Rimuovere definitivamente tutte le copie delle '+records.length+' registrazioni selezionate?'))return;try{const states=new Map();function load(id){if(states.has(id))return states.get(id);const g=collections.find(g=>g.id===id&&g.kind!=='deck');if(!g)throw Error('Raccoglitore non trovato');const key='duello-binder-'+id,pk='duello-binder-prints-'+id,slots=JSON.parse(localStorage.getItem(key)||'[]'),prints=JSON.parse(localStorage.getItem(pk)||'{}');if(!Array.isArray(slots)||!prints||typeof prints!=='object')throw Error('Archivio non valido');const s={g,key,pk,slots,prints,cards:[...g.cards]};states.set(id,s);return s}
  for(const r of records){const a=load(r.g.id),id=String(r.c.id),b=destination.value==='*'?a:load(destination.value);let i=r.slot;if(r.accounted&&remove.checked)throw Error('Usa la contabilità per rimuovere copie contabilizzate');const count=i===null?r.n:1;if(i!==null&&String(a.slots[i])!==id)throw Error('Inventario cambiato');const positions=a.cards.map((v,j)=>String(v)===id?j:-1).filter(j=>j>=0);if(positions.length<count)throw Error('Inventario cambiato');if(remove.checked||a!==b||i===null){for(const j of positions.slice(0,count).reverse())a.cards.splice(j,1);if(i!==null){a.slots[i]=null;delete a.prints[i]}if(remove.checked)continue;i=b.slots.length;b.slots.push(id);b.cards.push(id)}b.prints[i]={accounted:!!r.accounted,id,edition:r.e?.key||'',quantity:r.n,language:language.value==='*'?r.language:language.value,condition:condition.value==='*'?r.condition:condition.value}}
  for(const s of states.values()){localStorage.setItem(s.key,JSON.stringify(s.slots));localStorage.setItem(s.pk,JSON.stringify(s.prints))}updateCollections(collections.map(g=>states.has(g.id)?{...g,cards:states.get(g.id).cards}:g),'Inventario aggiornato');dialog.close();showPhysicalInventory()}catch(e){status.textContent=e.message}}),control('Annulla','secondary',()=>{dialog.close();showPhysicalInventory()}));openDialog('Modifica multipla',panel);
}
function editInventoryRecord(r){
  const panel=item('div','market-panel'),edition=item('select'),quantity=item('input'),language=item('select'),condition=item('select'),destination=item('select'),status=item('p','result-count');
  edition.append(new Option('Non specificata',''));for(const e of r.c.editions)edition.append(new Option([e.code,e.name,e.set].join(' · '),e.key));edition.value=r.e?.key||'';quantity.type='number';quantity.min='1';quantity.max='999';quantity.value=r.n;for(const v of new Set(['','IT','EN','DE','FR','ES','PT','JP','KR',r.language]))language.append(new Option(v||'Non specificata',v));language.value=r.language;for(const v of new Set(['','MT','NM','EX','GD','LP','PL','PO',r.condition]))condition.append(new Option(v||'Non specificate',v));condition.value=r.condition;for(const g of collections.filter(g=>g.kind!=='deck'))destination.append(new Option(g.name,g.id));destination.value=r.g.id;
  panel.append(item('strong','',r.c.name));for(const [label,el] of [['Stampa',edition],['Quantità',quantity],['Lingua',language],['Condizioni',condition],['Raccoglitore di destinazione',destination]]){const wrap=item('label');wrap.append(item('span','',label),el);panel.append(wrap)}panel.append(status);
  panel.append(control('Salva modifiche','primary',()=>{try{const n=Number(quantity.value),source=collections.find(g=>g.id===r.g.id),dest=collections.find(g=>g.id===destination.value&&g.kind!=='deck'),id=String(r.c.id);if(!source||!dest||!Number.isInteger(n)||n<1||n>999)throw Error('Quantità o raccoglitore non valido');const load=g=>{const key='duello-binder-'+g.id,pk='duello-binder-prints-'+g.id,slots=JSON.parse(localStorage.getItem(key)||'[]'),prints=JSON.parse(localStorage.getItem(pk)||'{}');if(!Array.isArray(slots)||!prints||typeof prints!=='object')throw Error('Archivio non valido');return {key,pk,slots,prints,cards:[...g.cards]}};if(r.accounted&&(n!==r.n||edition.value!==(r.e?.key||'')))throw Error('Quantità ed edizione contabilizzate: usa il registro contabile');const a=load(source),b=source.id===dest.id?a:load(dest);let i=r.slot;if(i===null){i=a.slots.length;a.slots.push(id);const positions=a.cards.map((v,j)=>String(v)===id?j:-1).filter(j=>j>=0);if(positions.length<r.n)throw Error('Inventario cambiato');for(const j of positions.slice(0,r.n-1).reverse())a.cards.splice(j,1)}else if(String(a.slots[i])!==id)throw Error('Inventario cambiato');if(a!==b){a.slots[i]=null;delete a.prints[i];const j=a.cards.findIndex(v=>String(v)===id);if(j<0)throw Error('Carta non trovata');a.cards.splice(j,1);i=b.slots.length;b.slots.push(id);b.cards.push(id)}b.prints[i]={accounted:!!r.accounted,id,edition:edition.value,quantity:n,language:language.value,condition:condition.value};for(const x of new Set([a,b])){localStorage.setItem(x.key,JSON.stringify(x.slots));localStorage.setItem(x.pk,JSON.stringify(x.prints))}updateCollections(collections.map(g=>g.id===source.id?{...g,cards:a.cards}:g.id===dest.id?{...g,cards:b.cards}:g),'Inventario aggiornato');dialog.close();showPhysicalInventory()}catch(e){status.textContent=e.message}}),control('Annulla','secondary',()=>{dialog.close();showPhysicalInventory()}));openDialog('Modifica registrazione',panel);
}
function showPhysicalInventory(){
  if(!catalog)return;const data=[];for(const g of collections){if(g.kind==='deck')continue;const remaining=new Map();for(const raw of g.cards){const id=String(raw);remaining.set(id,(remaining.get(id)||0)+1)}try{const slots=JSON.parse(localStorage.getItem('duello-binder-'+g.id)||'[]'),prints=JSON.parse(localStorage.getItem('duello-binder-prints-'+g.id)||'{}');for(const [i,raw] of slots.entries()){const id=String(raw),p=prints[i],c=catalog.byId.get(id);if(!remaining.get(id)||!c)continue;remaining.set(id,remaining.get(id)-1);const valid=String(p?.id)===id,e=valid?c.editions.find(x=>x.key===p.edition):null;data.push({c,g,e,slot:i,accounted:valid&&!!p.accounted,n:valid?Math.max(1,Math.min(999,Math.floor(Number(p.quantity)||1))):1,language:valid?p.language||'':'',condition:valid?p.condition||'':''})}}catch{}for(const [id,n] of remaining){const c=catalog.byId.get(id);if(c&&n>0)data.push({c,g,e:null,slot:null,n,language:'',condition:''})}}
  const panel=item('div','market-panel physical-inventory'),tools=item('div','atlas-tools'),q=item('input'),status=item('p','result-count'),list=item('div','atlas-list'),filters=new Map(),order=item('select');const selected=new Set(),batch=control('Modifica selezionate (0)','secondary',()=>{dialog.close();editInventoryBatch([...selected])});batch.disabled=true;const sync=()=>{batch.textContent='Modifica selezionate ('+selected.size+')';batch.disabled=!selected.size};let filtered=[],limit=60;q.type='search';q.placeholder='Nome o codice stampa';tools.append(q);
  const fields=[['g','Raccoglitore',r=>r.g.name],['set','Espansione',r=>r.e?.set||''],['rarity','Rarità',r=>r.e?.name||''],['language','Lingua',r=>r.language],['condition','Condizioni',r=>r.condition]];for(const [k,label,get] of fields){const s=item('select');s.setAttribute('aria-label',label);s.append(new Option(label+' · Tutte','*'));for(const v of [...new Set(data.map(get))].sort())s.append(new Option(v||'Non specificata',v));filters.set(k,{s,get});tools.append(s);s.onchange=()=>{limit=60;refresh()}}
  for(const [v,t] of [['name','Nome A–Z'],['quantity','Quantità decrescente'],['value','Valore indicativo decrescente']])order.append(new Option(t,v));tools.append(order);const more=control('Mostra altre','secondary',()=>{limit+=60;refresh()});
  function refresh(){const term=Catalog.normalize(q.value);filtered=data.filter(r=>Catalog.normalize(r.c.name+' '+(r.c.englishName||'')+' '+(r.e?.code||'')).includes(term)&&[...filters.values()].every(({s,get})=>s.value==='*'||s.value===get(r)));filtered.sort((a,b)=>(order.value==='quantity'?b.n-a.n:order.value==='value'?(marketEstimate(b.c)||0)*b.n-(marketEstimate(a.c)||0)*a.n:0)||cardCollator.compare(a.c.name,b.c.name));const copies=filtered.reduce((a,r)=>a+r.n,0),quoted=filtered.filter(r=>marketEstimate(r.c)!==null);status.textContent=filtered.length+' registrazioni · '+copies+' copie · '+marketEuro(quoted.reduce((a,r)=>a+marketEstimate(r.c)*r.n,0))+' indicativi ('+quoted.reduce((a,r)=>a+r.n,0)+' copie quotate)';list.replaceChildren();for(const r of filtered.slice(0,limit)){const row=item('div','atlas-row');const check=item('input');check.type='checkbox';check.checked=selected.has(r);check.setAttribute('aria-label','Seleziona '+r.c.name);check.onchange=()=>{if(check.checked)selected.add(r);else selected.delete(r);sync()};row.append(check);row.append(item('strong','',r.c.name+' · '+r.n+' copie'),item('span','result-count',[r.g.name,r.e?.code||'Stampa non specificata',r.e?.name,r.language,r.condition].filter(Boolean).join(' · ')),control('Apri carta','secondary',()=>{dialog.close();setDeck([r.c],r.c.name)}));row.append(control('Modifica','secondary',()=>{dialog.close();editInventoryRecord(r)}));list.append(row)}more.hidden=filtered.length<=limit}
  const csv=control('Esporta CSV filtrato','secondary',()=>{const escape=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';const lines=[['ID','Nome','Raccoglitore','Codice','Espansione','Rarità','Lingua','Condizioni','Quantità','Trend indicativo EUR per carta'],...filtered.map(r=>[r.c.id,r.c.name,r.g.name,r.e?.code,r.e?.set,r.e?.name,r.language,r.condition,r.n,marketEstimate(r.c)])];const url=URL.createObjectURL(new Blob(['\ufeff'+lines.map(r=>r.map(escape).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=item('a');a.href=url;a.download='duello-teca-inventario.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});q.oninput=order.onchange=()=>{limit=60;refresh()};panel.append(item('p','result-count','Valori per identità della carta, non per stampa o condizione.'),tools,status,control('Seleziona risultati','secondary',()=>{for(const r of filtered)selected.add(r);sync();refresh()}),control('Deseleziona tutto','secondary',()=>{selected.clear();sync();refresh()}),batch,csv,list,more);refresh();openDialog('Inventario fisico',panel);
}
function showBatchPrintEntry(){
  if(!catalog)return;const panel=item('div','market-panel'),group=item('select'),input=item('textarea'),preview=item('div','atlas-list'),status=item('p','result-count'),index=new Map();let plan=[];
  for(const g of collections.filter(g=>g.kind!=='deck'))group.append(new Option(g.name,g.id));for(const c of catalog.cards)for(const e of c.editions){const k=String(e.code||'').trim().toUpperCase();if(!k)continue;if(!index.has(k))index.set(k,[]);index.get(k).push({c,e})}
  input.rows=7;input.placeholder='YS15-ENY10, 2\nLOB-001, 1';panel.append(item('span','','Raccoglitore'),group,item('p','result-count','Una riga per codice, seguito facoltativamente da virgola e quantità. Massimo 500 righe.'),input,status,preview);
  const save=control('Conferma registrazione','primary',()=>{const g=collections.find(x=>x.id===group.value&&x.kind!=='deck');if(!g||!plan.length||plan.some(x=>!x.choice))return;try{const key='duello-binder-'+g.id,pk='duello-binder-prints-'+g.id,slots=JSON.parse(localStorage.getItem(key)||'[]'),prints=JSON.parse(localStorage.getItem(pk)||'{}'),cards=[...g.cards];if(!Array.isArray(slots)||!prints||typeof prints!=='object')throw Error('Archivio non valido');for(const raw of cards)if(!slots.includes(String(raw)))slots.push(String(raw));for(const {choice:{c,e},n} of plan){const id=String(c.id);let i=slots.findIndex((v,j)=>String(v)===id&&String(prints[j]?.id)===id&&prints[j]?.edition===e.key&&!prints[j]?.accounted);if(i>=0){const count=Math.max(1,Number(prints[i].quantity)||1)+n;if(count>999)throw Error('Limite copie superato: '+e.code);prints[i]={...prints[i],quantity:count}}else{i=slots.findIndex((v,j)=>String(v)===id&&!prints[j]?.edition);if(i<0){i=slots.length;slots.push(id);cards.push(id)}prints[i]={id,edition:e.key,quantity:n,condition:'',language:''}}}localStorage.setItem(key,JSON.stringify(slots));localStorage.setItem(pk,JSON.stringify(prints));updateCollections(collections.map(x=>x.id===g.id?{...g,cards}:x),'Stampe registrate');status.textContent=plan.reduce((a,x)=>a+x.n,0)+' copie registrate';plan=[];input.value='';preview.replaceChildren();save.disabled=true}catch(e){status.textContent=e.message}});save.disabled=true;
  function validate(){save.disabled=!group.value||!plan.length||plan.some(x=>!x.choice);status.textContent=plan.filter(x=>x.choice).length+' / '+plan.length+' righe risolte'}
  function inspect(){plan=[];preview.replaceChildren();const lines=input.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(lines.length>500){status.textContent='Massimo 500 righe';save.disabled=true;return}for(const line of lines){const m=line.match(/^([A-Za-z0-9-]+)(?:\s*[,;]\s*(\d+))?$/),n=Number(m?.[2]||1),matches=m&&n>=1&&n<=999?index.get(m[1].toUpperCase())||[]:[],entry={n,choice:matches.length===1?matches[0]:null};plan.push(entry);const row=item('div','atlas-row');row.append(item('strong','',line));if(!matches.length)row.append(item('span','result-count','Codice o quantità non validi'));else if(matches.length===1)row.append(item('span','',matches[0].c.name+' · '+matches[0].e.name));else{const pick=item('select');pick.append(new Option('Scegli variante',''));matches.forEach((x,i)=>pick.append(new Option(x.c.name+' · '+x.e.name+' · '+x.e.set,String(i))));pick.onchange=()=>{entry.choice=pick.value===''?null:matches[Number(pick.value)];validate()};row.append(pick)}preview.append(row)}validate()}
  input.oninput=()=>{plan=[];preview.replaceChildren();save.disabled=true;status.textContent='Verifica nuovamente le righe'};group.onchange=validate;panel.append(control('Verifica elenco','secondary',inspect),save);openDialog('Registrazione multipla',panel);
}
function showBulkPrintEntry(){
  if(!catalog)return;const panel=item('div','market-panel bulk-print-entry'),q=item('input'),results=item('div','atlas-list'),status=item('p','result-count');q.type='search';q.placeholder='Codice stampa, nome o ID carta';panel.append(q,status,results);
  const index=[];for(const c of catalog.cards)for(const e of c.editions)index.push({c,e,code:Catalog.normalize(e.code||''),name:Catalog.normalize(c.name+' '+(c.englishName||''))});
  let previous='',registered=0;function refresh(){const term=Catalog.normalize(q.value.trim());previous=q.value;results.replaceChildren();if(term.length<2){status.textContent=registered+' registrazioni · digita almeno due caratteri';return}const exact=index.filter(x=>x.code===term),matches=exact.length?exact:index.filter(x=>x.code.includes(term)||x.name.includes(term)||String(x.c.id)===term);status.textContent=registered+' registrazioni · '+matches.length+' stampe trovate';for(const {c,e} of matches.slice(0,60)){const row=item('div','atlas-row');row.append(item('strong','',c.name),item('span','result-count',[e.code,e.name,e.set].filter(Boolean).join(' · ')),control('+ Registra','secondary',()=>{dialog.close();registerAtlasPrint(c,e,(saved)=>{if(saved)registered++;open();q.value=previous;refresh();q.focus()})}));results.append(row)}if(matches.length>60)results.append(item('p','result-count','Prime 60 stampe · affina il codice'))}
  function open(){openDialog('Registrazione consecutiva',panel);q.focus()}q.addEventListener('input',refresh);q.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(results.querySelectorAll('button').length===1)results.querySelector('button').click()}});refresh();open();
}
function registerAtlasPrint(card,edition,back){
  const groups=collections.filter(g=>g.kind!=='deck'),panel=item('div','market-panel'),groupSelect=item('select'),printSelect=item('select'),quantity=item('input'),status=item('p','result-count');
  for(const g of groups)groupSelect.append(new Option(g.name,g.id));for(const e of card.editions)printSelect.append(new Option([e.code,e.name,e.set].filter(Boolean).join(' · '),e.key));printSelect.value=edition?.key||card.editions[0]?.key||'';quantity.type='number';quantity.min='1';quantity.max='999';quantity.value='1';panel.append(item('strong','',card.name),item('span','','Raccoglitore'),groupSelect,item('span','','Stampa'),printSelect,item('span','','Quantità'),quantity,status);
  const save=control('Registra stampa','primary',()=>{const g=collections.find(x=>x.id===groupSelect.value&&x.kind!=='deck'),e=card.editions.find(x=>x.key===printSelect.value),n=Number(quantity.value);if(!g||!e||!Number.isInteger(n)||n<1||n>999){status.textContent='Seleziona raccoglitore, stampa e quantità valida.';return}try{const key='duello-binder-'+g.id,pk='duello-binder-prints-'+g.id,slots=JSON.parse(localStorage.getItem(key)||'[]'),prints=JSON.parse(localStorage.getItem(pk)||'{}'),id=String(card.id);if(!Array.isArray(slots)||!prints||typeof prints!=='object')throw Error('Archivio non valido');for(const raw of g.cards)if(!slots.includes(String(raw)))slots.push(String(raw));let i=slots.findIndex((v,j)=>String(v)===id&&String(prints[j]?.id)===id&&prints[j]?.edition===e.key&&!prints[j]?.accounted);let next=g;if(i>=0){const count=Math.max(1,Number(prints[i].quantity)||1)+n;if(count>999){status.textContent='Limite di 999 copie per tasca.';return}prints[i]={...prints[i],quantity:count}}else{i=slots.findIndex((v,j)=>String(v)===id&&!prints[j]?.edition);if(i<0){i=slots.length;slots.push(id);next={...g,cards:[...g.cards,id]}}prints[i]={id,edition:e.key,quantity:n,condition:'',language:''}}localStorage.setItem(key,JSON.stringify(slots));localStorage.setItem(pk,JSON.stringify(prints));updateCollections(collections.map(x=>x.id===g.id?next:x),'Stampa registrata');dialog.close();back(true)}catch(err){status.textContent='Impossibile registrare la stampa: '+err.message}});
  save.disabled=!groups.length||!card.editions.length;if(!groups.length)status.textContent='Crea prima una collezione nella sezione Collezioni.';panel.append(save,control('Annulla','secondary',()=>{dialog.close();back()}));openDialog('Registra stampa posseduta',panel);
}
function showExpansionAtlas(){
  if(!catalog)return;const owned=physicalCollectionCounts(),sets=new Map(),verified=new Map();
  for(const g of collections){if(g.kind==='deck')continue;try{const slots=JSON.parse(localStorage.getItem('duello-binder-'+g.id)||'[]'),prints=JSON.parse(localStorage.getItem('duello-binder-prints-'+g.id)||'{}'),allowed=new Map();for(const id of g.cards)allowed.set(String(id),(allowed.get(String(id))||0)+1);for(const [i,raw] of slots.entries()){const id=String(raw),p=prints[i];if(!allowed.get(id))continue;allowed.set(id,allowed.get(id)-1);if(String(p?.id)!==id||!p.edition)continue;const c=catalog.byId.get(id);if(!c?.editions.some(e=>e.key===p.edition))continue;if(!verified.has(id))verified.set(id,new Set());verified.get(id).add(p.edition)}}catch{}}
  for(const c of catalog.cards)for(const e of c.editions){if(!e.set)continue;if(!sets.has(e.set))sets.set(e.set,new Map());const cards=sets.get(e.set);if(!cards.has(c.id))cards.set(c.id,{c,editions:new Map()});cards.get(c.id).editions.set(e.key,e)}
  const panel=item('div','market-panel expansion-atlas'),tools=item('div','atlas-tools'),search=item('input'),order=item('select'),mode=item('select'),note=item('p','result-count'),status=item('p','result-count'),list=item('div','atlas-list'),more=control('Mostra altre','secondary',()=>{limit+=40;refresh()});let limit=40,data=[];
  for(const [v,t] of [['card','Card collection · identità'],['set','Set collection · edizione'],['master','Master set · varianti catalogate']])mode.append(new Option(t,v));
  search.type='search';search.placeholder='Cerca espansione…';for(const [v,t] of [['near','Più vicine al completamento'],['owned','Più carte possedute'],['missing','Meno carte mancanti'],['cost','Costo residuo minore'],['name','Nome A–Z']])order.append(new Option(t,v));tools.append(search,order);panel.append(mode,note,tools,status,list,more);
  function rebuild(){const m=mode.value;note.textContent=m==='card'?'Conta la carta indipendentemente dalla stampa. Costi indicativi Cardmarket.':m==='set'?'Conta solo carte con una stampa di questa espansione registrata nel raccoglitore.':'Conta ogni variante di stampa catalogata (codice e rarità). Non include varianti assenti dal catalogo.';data=[...sets].map(([name,cards])=>{const s={name,total:0,done:0,missing:[],cost:0,quoted:0};for(const {c,editions} of cards.values()){const keys=verified.get(String(c.id))||new Set(),entries=[...editions.values()];const units=m==='master'?entries:[null];for(const e of units){s.total++;const has=m==='card'?owned.has(String(c.id)):m==='set'?entries.some(x=>keys.has(x.key)):keys.has(e.key);if(has){s.done++;continue}s.missing.push({c,e});if(m==='card'){const q=marketEstimate(c);if(q!==null){s.cost+=q;s.quoted++}}}}return s});}
  function refresh(){const q=Catalog.normalize(search.value),pct=s=>s.done/s.total;const filtered=data.filter(s=>Catalog.normalize(s.name).includes(q));filtered.sort((a,b)=>(order.value==='near'?pct(b)-pct(a):order.value==='owned'?b.done-a.done:order.value==='missing'?a.missing.length-b.missing.length:order.value==='cost'?Number(a.quoted!==a.missing.length)-Number(b.quoted!==b.missing.length)||a.cost-b.cost:0)||cardCollator.compare(a.name,b.name));status.textContent=filtered.length+' espansioni · '+filtered.filter(s=>!s.missing.length).length+' completate';list.replaceChildren();for(const s of filtered.slice(0,limit)){const row=item('article','atlas-row'),head=item('div','atlas-head'),bar=item('progress'),meta=item('div','atlas-meta');head.append(item('strong','',s.name),item('span','',(pct(s)*100).toFixed(1)+'%'));bar.max=s.total;bar.value=s.done;meta.append(item('span','',s.done+' / '+s.total+' · '+s.missing.length+' mancanti'),item('span','',s.missing.length?(s.quoted?marketEuro(s.cost)+' · '+s.quoted+'/'+s.missing.length+' quotate':'Costo non disponibile'):'Completata'));row.append(head,bar,meta);if(s.missing.length)row.append(control('Lista mancanti','secondary',()=>{const detail=item('div','market-panel expansion-atlas'),rows=item('div','atlas-list');for(const {c,e} of s.missing){const b=control(c.name+(e?' · '+e.code+' · '+e.name:''),'secondary',()=>{dialog.close();setDeck([c],c.name)});const line=item('div','atlas-meta');line.append(b,control('+ Registra','secondary',()=>{dialog.close();registerAtlasPrint(c,e||c.editions.find(x=>x.set===s.name),showExpansionAtlas)}));rows.append(line)}detail.append(control('‹ Atlante','secondary',()=>{dialog.close();showExpansionAtlas()}),rows);dialog.close();openDialog(s.name+' · Mancanti',detail)}));list.append(row)}more.hidden=filtered.length<=limit}
  mode.addEventListener('change',()=>{limit=40;order.querySelector('option[value=cost]').disabled=mode.value!=='card';if(order.value==='cost'&&mode.value!=='card')order.value='near';rebuild();refresh()});search.addEventListener('input',()=>{limit=40;refresh()});order.addEventListener('change',()=>{limit=40;refresh()});rebuild();refresh();openDialog('Atlante delle espansioni',panel);
}
function showCollectionProgress(){
  if(!catalog)return;const counts=physicalCollectionCounts(),owned=new Set(counts.keys()),panel=item('div','market-panel collection-progress'),metrics=item('div','progress-metrics'),scope=item('select'),target=item('select'),status=item('div','progress-status'),rows=item('div','progress-rows'),actions=item('div','progress-actions');
  const copies=[...counts.values()].reduce((a,b)=>a+b,0),known=catalog.cards.filter(c=>owned.has(String(c.id))).length;metrics.append(marketMetric('Carte uniche',String(known)),marketMetric('Copie',String(copies)),marketMetric('Doppioni',String(copies-counts.size)));
  for(const [v,t] of [['all','Catalogo completo'],['set','Espansione'],['archetype','Archetipo'],['duplicates','Doppioni']])scope.append(new Option(t,v));panel.append(metrics,scope,target,status,actions,rows);
  let goals=[];try{goals=JSON.parse(localStorage.getItem('duello-collection-goals')||'[]');if(!Array.isArray(goals))goals=[]}catch{}
  const saved=item('div','progress-goals');panel.append(saved);const persist=()=>localStorage.setItem('duello-collection-goals',JSON.stringify(goals));
  function targets(){target.replaceChildren();const values=scope.value==='set'?catalog.expansions.map(e=>e.name):scope.value==='archetype'?[...new Set(catalog.cards.map(c=>c.archetype).filter(Boolean))].sort():[];for(const v of values)target.append(new Option(v,v));target.hidden=!values.length}
  function refresh(){const pool=catalog.cards.filter(c=>scope.value==='set'?c.editions.some(e=>e.set===target.value):scope.value==='archetype'?c.archetype===target.value:scope.value==='duplicates'?(counts.get(String(c.id))||0)>1:true),missing=pool.filter(c=>!owned.has(String(c.id))),done=pool.length-missing.length,pct=pool.length?done/pool.length*100:0;status.replaceChildren(item('strong','',scope.value==='duplicates'?pool.length+' carte con doppioni':done+' / '+pool.length+' · '+pct.toFixed(1)+'%'));if(scope.value!=='duplicates'){const bar=item('progress');bar.max=100;bar.value=pct;status.append(bar)}actions.replaceChildren();const visible=scope.value==='duplicates'?pool:missing;actions.append(control(scope.value==='duplicates'?'Sfoglia doppioni':'Sfoglia mancanti','secondary',()=>{if(visible.length){dialog.close();setDeck(visible,scope.value==='duplicates'?'Doppioni':'Carte mancanti')}}));if(['set','archetype'].includes(scope.value))actions.append(control('Salva obiettivo','secondary',()=>{if(!goals.some(g=>g.scope===scope.value&&g.target===target.value)){goals.push({scope:scope.value,target:target.value});persist();refresh()}}));rows.replaceChildren();for(const c of visible.slice(0,50)){const b=control(c.name+(scope.value==='duplicates'?' · '+counts.get(String(c.id))+' copie':''),'secondary',()=>{dialog.close();setDeck([c],c.name)});rows.append(b)}if(visible.length>50)rows.append(item('p','result-count','Prime 50 di '+visible.length+' · usa Sfoglia per tutte'));saved.replaceChildren(item('strong','','Obiettivi salvati'));for(const g of goals){const row=item('div','progress-goal');row.append(control(g.target,'secondary',()=>{scope.value=g.scope;targets();target.value=g.target;refresh()}),control('×','secondary',()=>{goals=goals.filter(x=>x!==g);persist();refresh()}));saved.append(row)}}
  scope.addEventListener('change',()=>{targets();refresh()});target.addEventListener('change',refresh);targets();refresh();openDialog('Completamento collezione',panel);
}
function renderCollections() {
  const list = select("#collection-list");
  const wishButton=control("Lista desideri e prezzi","secondary",showMarketWishes);
  const physicalButton=control("Confezioni fisiche","secondary",showPhysicalProducts);
  const toolbar=select('#collection-tools');
  const summary=item('span','collections-summary',collections.filter(g=>g.kind!=='deck').length+' collezioni · '+collections.filter(g=>g.kind==='deck').length+' mazzi');
  for(const [button,symbol] of [[physicalButton,'package'],[wishButton,'heart']]){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.6');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',symbol==='package'?'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10':'M12 20S3 14 3 8a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6-9 12-9 12Z');svg.append(path);button.prepend(svg);}
  list.replaceChildren(...collections.map(group => {
    const isDeck = group.kind === "deck";
    const section = item("article", "collection");
    section.id = "group-" + group.id;
    section.tabIndex = -1;
    const header = item("header", "collection-head");
    const heading = item("div","collection-identity");
    const count = group.cards.length;
    section.dataset.kind=isDeck?'deck':'collection';
    heading.append(item("span", "group-kind", isDeck ? "Mazzo" : "Collezione"),
      item("h2", "", group.name), item("p", "", numberFormat.format(count) + (count === 1 ? " carta" : " carte")));
    const cards = group.cards.map(id => catalog?.byId.get(id)).filter(Boolean);
    const rows=collectionMarketRows(group),estimate=rows.reduce((s,r)=>({total:s.total+r.quantity,covered:s.covered+(r.q?r.quantity:0),value:s.value+(r.q?r.q[1]*r.quantity:0)}),{total:0,covered:0,value:0});if(count){heading.append(item("p","collection-value",estimate.covered?(estimate.covered<estimate.total?"Stima parziale: ":"Stima indicativa: ")+marketEuro(estimate.value):"Stima non disponibile"),item("p","result-count",estimate.covered+" / "+estimate.total+" copie quotate · trend minimo Cardmarket · "+(window.cardmarketSnapshot?.date||'data non disponibile').slice(0,10)+" · edizione non verificata"));}
    const open = index => {setDeck(cards, group.name, index, { kind: isDeck ? "deck" : "collection" });select('#binder-return')?.remove();const gridButton=control('▦ Griglia','edition-button',()=>openCollectionGrid(group,0,index));gridButton.id='binder-return';gridButton.title='Visualizza tutte le carte del mazzo o della collezione';select('.edition-bar').prepend(gridButton);};
    const actions = item("div", "collection-actions");
    if (cards.length) actions.append(control(isDeck ? "Sfoglia mazzo" : "Sfoglia", "secondary", () => open(0)));
    if(cards.length)actions.append(control("Vista griglia","secondary collection-grid-action",()=>openCollectionGrid(group)),control("Valutazione","secondary",()=>showCollectionMarket(group)));
    if(!isDeck)actions.append(control("Raccoglitore","secondary",()=>openBinder(group)));
    actions.append(control("Rinomina", "secondary", () =>
      openDialog(isDeck ? "Rinomina mazzo" : "Rinomina collezione", collectionForm({ group }))));
    for(const button of actions.querySelectorAll('button')){const name=button.textContent.trim();const paths=name.startsWith('Sfoglia')?'M4 5h12v15H4z M8 2h12v15':name==='Vista griglia'?'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z':name==='Raccoglitore'?'M12 5v15 M12 5C8 2 4 3 2 4v15c4-2 7-1 10 1 3-2 6-3 10-1V4c-2-1-6-2-10 1z':'M4 16l-1 5 5-1L20 8l-4-4z M14 6l4 4';const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.5');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths);svg.append(path);button.prepend(svg);}
    const transfer=control('Esporta','secondary transfer-trigger',()=>openTransferMenu(group));const transferIcon=document.createElementNS('http://www.w3.org/2000/svg','svg');transferIcon.setAttribute('viewBox','0 0 24 24');transferIcon.setAttribute('fill','none');transferIcon.setAttribute('stroke','currentColor');transferIcon.setAttribute('aria-hidden','true');const transferPath=document.createElementNS(transferIcon.namespaceURI,'path');transferPath.setAttribute('d','M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5');transferIcon.append(transferPath);transfer.prepend(transferIcon);actions.append(transfer);
    header.append(heading, actions);
    section.append(header);
    if (!cards.length) {
      section.append(item("p", "collection-empty", count
        ? "Le carte saranno visibili quando il catalogo sarà disponibile."
        : "Usa Salva nello sfogliatore per aggiungere una carta."));
    } else {
      const grid = item("div", "result-grid");
      const seen = new Set();
      for (const [index, card] of cards.entries()) {
        if (isDeck && seen.has(card.id)) continue;
        seen.add(card.id);
        const entry = item("div", "collection-entry");
        entry.append(tile(card, () => open(index), null, true));
        const quote=marketEstimate(card);if(quote!==null)entry.append(item("p","collection-card-value","Da "+marketEuro(quote)+" · trend"));
        if (isDeck) entry.append(quantityControl(group, card, true));
        else {
          const remove = control("Rimuovi", "remove", () => changeMembership(group.id, card, false));
          remove.setAttribute("aria-label", "Rimuovi " + card.name + " da " + group.name);
          entry.append(remove);
        }
        grid.append(entry);
      }
      section.append(grid);
    }
    return section;
  }));
  for(const face of list.querySelectorAll('.search-card-face'))searchFaceObserver.observe(face);
  const zoom=item('div','collections-zoom'),slider=item('input'),label=item('span','collections-zoom-label');
  let width=145;try{width=Math.max(55,Math.min(900,Number(localStorage.getItem('duello-collections-preview-width'))||145));}catch{}
  slider.type='range';slider.min='55';slider.max='900';slider.step='5';slider.setAttribute('aria-label','Dimensione anteprime collezioni');
  const smaller=control('−','secondary',()=>setZoom(width-15)),larger=control('+','secondary',()=>setZoom(width+15));
  smaller.setAttribute('aria-label','Riduci anteprime');larger.setAttribute('aria-label','Ingrandisci anteprime');
  function setZoom(value){width=Math.max(55,Math.min(900,value));list.style.setProperty('--collection-preview-width',width+'px');slider.value=String(width);label.textContent=Math.round(width/145*100)+'%';smaller.disabled=width===55;larger.disabled=width===900;try{localStorage.setItem('duello-collections-preview-width',String(width));}catch{}}
  slider.oninput=()=>setZoom(Number(slider.value));label.title='Dimensione delle anteprime';zoom.append(smaller,slider,larger,label);setZoom(width);
  list.onwheel=e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();setZoom(width+(e.deltaY>0?-5:5));};
  let pinch=null;list.ontouchstart=e=>{if(e.touches.length===2)pinch={width,d:Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY)};};list.ontouchmove=e=>{if(!pinch||e.touches.length!==2)return;if(e.cancelable)e.preventDefault();const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);setZoom(Math.round(pinch.width*d/Math.max(1,pinch.d)/5)*5);};list.ontouchend=list.ontouchcancel=()=>{pinch=null;};
  const importButton=control('Importa','secondary',importGroupDialog);const uploadIcon=icon('cards');importButton.prepend(uploadIcon);
  const more=item('details','collection-more'),moreLabel=item('summary','secondary','Strumenti'),moreMenu=item('div','collection-more-menu');moreLabel.setAttribute('aria-label','Strumenti collezioni');moreMenu.append(physicalButton,wishButton);more.append(moreLabel,moreMenu);moreMenu.addEventListener('click',()=>{more.open=false});
  moreMenu.append(control('Atlante espansioni','secondary',showExpansionAtlas),control('Registrazione consecutiva','secondary',showBulkPrintEntry),control('Registrazione multipla','secondary',showBatchPrintEntry),control('Inventario fisico','secondary',showPhysicalInventory),control('Registro acquisizioni','secondary',showAcquisitionHistory),control('Bilancio collezione','secondary',showCollectionEconomics),control('Contabilità per stampa','secondary',showPrintAccounting),control('Diagnostica contabile','secondary',showAccountingAudit));toolbar.replaceChildren(summary,importButton,control('Completamento','secondary',showCollectionProgress),more,zoom);
}

function filterChipIcon(key,value){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','chip-symbol');svg.setAttribute('aria-hidden','true');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.6');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');const paths={LIGHT:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2 M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10',DARK:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',WATER:'M12 3C9 8 5 11 5 15a7 7 0 0 0 14 0c0-4-4-7-7-12Z',FIRE:'M12 2c2 6 8 8 8 14a8 8 0 0 1-16 0c0-4 3-7 5-9 0 4 2 5 3 5 2-3 1-6 0-10Z',EARTH:'M2 20 9 6l4 7 3-5 6 12Z',WIND:'M3 8h13a3 3 0 1 0-3-3M2 12h18a2 2 0 1 1-2 2M4 16h9a3 3 0 1 1-3 3',DIVINE:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z',monster:'M12 3 21 8v8l-9 5-9-5V8Z M3 8l9 5 9-5M12 13v8',spell:'M12 2l2 7 7 3-7 2-2 8-2-8-7-2 7-3Z',trap:'M4 4h16v16H4Z M8 8l8 8m0-8-8 8',skill:'M13 2 4 14h7l-1 8 10-13h-7Z'};const path=document.createElementNS(ns,'path');path.setAttribute('d',paths[value]||(value?'M12 2 15 9l7 3-7 3-3 7-3-7-7-3 7-3Z':'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z'));svg.append(path);return svg;}
function updateToolIndicators(){for(const [id,key] of [['market-card','prices'],['browse-filter','filters'],['editions','editions']]){const button=document.getElementById(id);if(!button)continue;const panel=key==='prices'?document.querySelector('.market-strip'):document.getElementById('browse-tool-'+key);button.dataset.toolOpen=String(Boolean(panel&&!panel.hidden));button.setAttribute('aria-expanded',button.dataset.toolOpen);}}
function desktopTools(){return matchMedia('(min-width:1100px)').matches;}
function resetBrowseTools(){for(const key of ['prices','filters','editions']){localStorage.removeItem('duello-tool-position-'+key);localStorage.removeItem('duello-tool-width-'+key);localStorage.removeItem('duello-tool-height-'+key);}for(const panel of document.querySelectorAll('.browse-tool,.market-strip')){for(const prop of ['left','right','top','bottom','z-index','width','--tool-height'])panel.style.removeProperty(prop);}}
const resetToolsButton=control('','edition-button reset-tools',resetBrowseTools);resetToolsButton.title='Ripristina disposizione pannelli';resetToolsButton.setAttribute('aria-label',resetToolsButton.title);resetToolsButton.append(filterChipIcon('layout',''));document.querySelector('#edition-bar').append(resetToolsButton);
function closeBrowseTool(key){document.getElementById('browse-tool-'+key)?.remove();localStorage.setItem('duello-tool-open-'+key,'false');updateToolIndicators();}
function dragBrowseTool(panel,handle,key){let drag=null;const sizeKey='duello-tool-width-'+key,heightKey='duello-tool-height-'+key;const grip=item('span','browse-resize-grip');grip.title='Ridimensiona pannello';grip.setAttribute('aria-hidden','true');panel.append(grip);function restoreWidth(){if(!desktopTools())return;const w=Number(localStorage.getItem(sizeKey));if(w>=220)panel.style.width=Math.min(w,innerWidth-24)+'px';const h=Number(localStorage.getItem(heightKey));if(h>=150)panel.style.setProperty('--tool-height',Math.min(h,innerHeight-100)+'px');}panel._restoreWidth=restoreWidth;restoreWidth();let resizing=null;grip.addEventListener('pointerdown',e=>{if(!desktopTools()||e.button!==0)return;e.preventDefault();e.stopPropagation();const r=panel.getBoundingClientRect();resizing={x:e.clientX,y:e.clientY,w:r.width,h:r.height,left:r.left,top:r.top};panel.style.left=r.left+'px';panel.style.top=r.top+'px';panel.style.right='auto';panel.style.bottom='auto';grip.setPointerCapture(e.pointerId)});grip.addEventListener('pointermove',e=>{if(!resizing)return;panel.style.width=Math.max(220,Math.min(innerWidth-resizing.left-8,640,resizing.w+e.clientX-resizing.x))+'px';if(!panel.classList.contains('tool-minimized'))panel.style.setProperty('--tool-height',Math.max(150,Math.min(innerHeight-resizing.top-8,resizing.h+e.clientY-resizing.y))+'px')});grip.addEventListener('pointerup',()=>{if(resizing){localStorage.setItem(sizeKey,String(panel.offsetWidth));if(!panel.classList.contains('tool-minimized'))localStorage.setItem(heightKey,String(panel.offsetHeight));}resizing=null});grip.addEventListener('pointercancel',()=>{resizing=null});panel.addEventListener('pointerdown',()=>{for(const other of document.querySelectorAll('.browse-tool,.market-strip'))other.style.zIndex='9';panel.style.zIndex='12';});const storage='duello-tool-position-'+key;function restore(){try{const pos=JSON.parse(localStorage.getItem(storage));if(!pos||!desktopTools()||!panel.offsetWidth)return;panel.style.left=Math.max(8,Math.min(innerWidth-panel.offsetWidth-8,pos.x))+'px';panel.style.top=Math.max(76,Math.min(innerHeight-panel.offsetHeight-8,pos.y))+'px';panel.style.right='auto';panel.style.bottom='auto'}catch{}}panel._restorePosition=restore;requestAnimationFrame(restore);handle.addEventListener('pointerdown',e=>{if(e.button!==0||(e.target.closest('button')&&key!=='prices'))return;const r=panel.getBoundingClientRect();drag={x:e.clientX-r.left,y:e.clientY-r.top,original:r};handle.setPointerCapture(e.pointerId)});handle.addEventListener('pointermove',e=>{if(!drag)return;panel.style.left=Math.max(8,Math.min(innerWidth-panel.offsetWidth-8,e.clientX-drag.x))+'px';panel.style.top=Math.max(76,Math.min(innerHeight-panel.offsetHeight-8,e.clientY-drag.y))+'px';panel.style.right='auto';panel.style.bottom='auto';if(Math.abs(e.movementX)+Math.abs(e.movementY)>2)panel._draggedUntil=Date.now()+350});handle.addEventListener('pointerup',()=>{if(drag){const r=panel.getBoundingClientRect();localStorage.setItem(storage,JSON.stringify({x:r.left,y:r.top}));}drag=null});handle.addEventListener('pointercancel',()=>{drag=null});}
function openBrowseTool(key,title,content,icon){if(!desktopTools()){openDialog(title,content);return}closeBrowseTool(key);const panel=item('aside','browse-tool browse-tool-'+key);panel.id='browse-tool-'+key;panel.setAttribute('aria-label',title);const header=item('header','browse-tool-header');const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),use=document.createElementNS(svg.namespaceURI,'use');use.setAttribute('href','#'+icon);svg.append(use);const close=control('×','browse-tool-close',()=>closeBrowseTool(key));close.setAttribute('aria-label','Chiudi '+title);const minimize=control('−','browse-tool-close',()=>{const collapsed=panel.classList.toggle('tool-minimized');localStorage.setItem('duello-tool-minimized-'+key,String(collapsed));minimize.textContent=collapsed?'+':'−';minimize.setAttribute('aria-label',collapsed?'Espandi '+title:'Minimizza '+title);});minimize.setAttribute('aria-label','Minimizza '+title);header.append(svg,item('strong','',title),minimize,close);const body=item('div','browse-tool-body');body.append(content);panel.append(header,body);document.querySelector('#browse').append(panel);localStorage.setItem('duello-tool-open-'+key,'true');updateToolIndicators();dragBrowseTool(panel,header,key);if(localStorage.getItem('duello-tool-minimized-'+key)==='true')minimize.click();}
function openDialog(title, content) {
  delete dialog.dataset.cardId;
  dialog.classList.toggle('compact-dialog',content.matches?.('.transfer-panel,.collection-form,.collection-market-dashboard')||false);
  select("#dialog-title").textContent = title;
  dialogContent.replaceChildren(content);
  if (!dialog.open) dialog.showModal();
}

function collectionForm({ group, card, kind = group?.kind || "collection" } = {}) {
  const isDeck = kind === "deck";
  const form = item("form", "collection-form");
  const label = item("label", "", isDeck ? "Nome del mazzo" : "Nome della collezione");
  label.htmlFor = "collection-name";
  const input = item("input");
  input.id = "collection-name";
  input.required = true;
  input.maxLength = 60;
  input.autocomplete = "off";
  input.value = group?.name || "";
  const submit = item("button", "primary", group ? "Salva nome" : card ? "Crea e aggiungi" : "Crea");
  submit.type = "submit";
  form.append(label, input, submit);
  form.addEventListener("submit", event => {
    event.preventDefault();
    const name = input.value.trim();
    if (!name) {
      input.focus();
      return;
    }
    if (group) {
      updateCollections(collections.map(entry => entry.id === group.id ? { ...entry, name } : entry),
        isDeck ? "Mazzo rinominato" : "Collezione rinominata");
    } else {
      const id = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : String(Date.now());
      updateCollections([...collections, { id, name, kind, cards: card ? [card.id] : [] }],
        card ? "Aggiunta a " + name : isDeck ? "Mazzo creato" : "Collezione creata");
    }
    if (card) openMembership(card);
    else dialog.close();
  });
  return form;
}

function openMembership(card) {
  ensureDefaultSaveCollection();
  const content = item("div");
  content.append(item("p", "result-count", "Salva aggiunge o rimuove la carta dalla raccolta predefinita. Spunta le altre raccolte per includerla anche altrove."));
  for (const group of collections) {
    if (group.kind === "deck") {
      const row = item("div", "deck-copy-row");
      const name = item("div");
      name.append(item("span", "group-kind", "Mazzo"), item("div", "", group.name));
      row.append(name, quantityControl(group, card));
      content.append(row);
      continue;
    }
    const row = item("div", "membership-row");
    const label = item("label", "membership");
    const checkbox = item("input");
    checkbox.type = "checkbox";
    checkbox.checked = copiesOf(group, card) > 0;
    checkbox.addEventListener("change", () => changeMembership(group.id, card, checkbox.checked));
    label.append(checkbox, item("span", "", group.name));
    const defaultLabel = item("label", "membership-default");
    const radio = item("input");
    radio.type = "radio";
    radio.name = "default-save-collection";
    radio.checked = defaultSaveCollection()?.id === group.id;
    radio.setAttribute("aria-label", "Imposta " + group.name + " come raccolta predefinita per Salva");
    radio.addEventListener("change", () => setDefaultSaveCollection(group.id));
    defaultLabel.append(radio, item("span", "", "Predefinita"));
    row.append(label, defaultLabel);
    content.append(row);
  }
  const newGroups = item("div", "membership-new");
  newGroups.append(
    control("Nuova collezione", "secondary", () => openDialog("Nuova collezione", collectionForm({ card }))),
    control("Nuovo mazzo", "primary", () => openDialog("Nuovo mazzo", collectionForm({ card, kind: "deck" })))
  );
  content.append(newGroups);
  openDialog("Salva in una raccolta", content);
}


function descriptionCredit(card) {
  return card.officialPendulum ? "Testo dal database ufficiale Konami. Immagine da YGOPRODeck."
    : "Testi e immagini delle carte forniti da YGOPRODeck.";
}

function showDetails(card) {
  const content = item("div");
  const meta = [card.detailType, card.level, ...card.stats.filter(stat => stat !== card.level), card.id];
  content.append(item("p", "dialog-meta", meta.filter(Boolean).join(" · ")),
    item("p", "dialog-description", card.description));
  const link = item("a", "source-link", "Cerca nel database Konami");
  link.href = card.source;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.append(icon("external"));
  const credit = item("p", "result-count description-credit", descriptionCredit(card));
  content.append(control("Esplora relazioni nel Museo","secondary",()=>{dialog.close();Museum.selectCard(card.id);showView("museum")}),link, credit);
  openDialog(card.name, content);
  dialog.dataset.cardId = card.id;
}

async function setFocus(active) {
  focusMode = active;
  document.body.classList.toggle("immersive", active);
  const card = slot.querySelector(".card");
  if (card) fitFaceGeometry(card);
  if (active && typeof document.documentElement.requestFullscreen === "function") {
    try {
      await document.documentElement.requestFullscreen();
      nativeFullscreen = true;
    } catch {
      // iOS Safari can still use the immersive layout within the browser viewport.
    }
  }
  if (!active && document.fullscreenElement) await document.exitFullscreen().catch(() => {});
  const full=select("#fullscreen");full.replaceChildren(icon(active?"collapse":"expand"));full.setAttribute("aria-label",active?"Esci da schermo intero":"Schermo intero");full.title=full.getAttribute("aria-label");full.setAttribute("aria-pressed",String(active));full.focus({preventScroll:true});
}

async function loadCatalog() {
  requestState = "loading";
  renderCard();
  renderSearch();
  try {
    catalog = await Catalog.load();
    requestState = "ready";
    deck = catalog.browse;
    position = browseResumeIndex(deck);
  } catch (error) {
    console.warn("Catalogo Duello Teca", error);
    requestState = "error";
  }
  renderCard();
  renderSearch();
  renderCollections();
  restoreSharedSearch();
  if(view==="expansions") renderExpansions();
  if(view==="museum") renderMuseum();
  if(view==="lab") renderLab();
  if(view==="arena") renderArena();
}

const exitFocus = control("", "icon-button exit-focus", () => setFocus(false));
exitFocus.setAttribute("aria-label", "Esci da schermo intero");
exitFocus.append(icon("collapse"));
document.body.append(exitFocus);

select(".brand").addEventListener("click", () => {const cards=catalog?.browse||[];setDeck(cards,"Sfoglia le carte",browseResumeIndex(cards));});
for (const tab of keyboardNav) tab.addEventListener("click", () => showView(tab.dataset.view));
select("#deck-lab").addEventListener("click",()=>showView("lab"));
for (const button of document.querySelectorAll("[data-step]")) {
  button.addEventListener("click", () => step(Number(button.dataset.step)));
}
for (const button of document.querySelectorAll("[data-filter]")) button.addEventListener("click", () => {
  type = button.dataset.filter;
  resultLimit = pageSize;
  for (const filter of document.querySelectorAll("[data-filter]")) {
    filter.setAttribute("aria-pressed", String(filter === button));
  }
  renderSearch();
});

slot.addEventListener("pointerdown", startDrag);
slot.addEventListener("pointermove", moveDrag);
slot.addEventListener("pointerup", stopDrag);
slot.addEventListener("pointercancel", stopDrag);
slot.addEventListener("lostpointercapture", stopDrag);
slot.addEventListener("pointerleave", () => { if (!drag && !tiltEnabled) resetLight(); });
select("#fullscreen").addEventListener("click", () => setFocus(!focusMode));
select("#inspect-card").addEventListener("click", openInspection);
select("#close-inspection").addEventListener("click", () => inspection.close());
select("#inspect-more").addEventListener("click", () => scaleInspection(inspectScale + .35));
select("#inspect-less").addEventListener("click", () => scaleInspection(inspectScale - .35));
select("#inspect-fit").addEventListener("click", resetInspection);
select("#inspect-compare").addEventListener("click", () => openComparison(inspectedCard?.card));
inspection.addEventListener("close", finishInspection);
inspectViewport.addEventListener("pointerdown", captureInspectPointer);
inspectViewport.addEventListener("pointermove", moveInspectPointer);
for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
  inspectViewport.addEventListener(name, releaseInspectPointer);
}
inspectViewport.addEventListener("wheel", event => {
  event.preventDefault();
  scaleInspection(inspectScale * Math.exp(-event.deltaY * .002), { x: event.clientX, y: event.clientY });
}, { passive: false });
inspection.addEventListener("keydown", event => {
  if (event.key === "+" || event.key === "=") scaleInspection(inspectScale + .35);
  else if (event.key === "-") scaleInspection(inspectScale - .35);
  else if (event.key === "0") resetInspection();
  else if (event.key === "ArrowLeft") inspectX -= 45;
  else if (event.key === "ArrowRight") inspectX += 45;
  else if (event.key === "ArrowUp") inspectY -= 45;
  else if (event.key === "ArrowDown") inspectY += 45;
  else return;
  event.preventDefault();
  updateInspection();
});
new ResizeObserver(layoutInspection).observe(inspectViewport);
select("#face-language").addEventListener("click", () => setFaceLanguage(faceLanguage === "it" ? "original" : "it"));
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement && nativeFullscreen) {
    nativeFullscreen = false;
    if (focusMode) setFocus(false);
  }
});

let searchHistoryTimer;function rememberSearch(){const q=query.value.trim();if(q.length<2)return;try{let old=JSON.parse(localStorage.getItem('duello-search-history')||'[]');if(!Array.isArray(old))old=[];localStorage.setItem('duello-search-history',JSON.stringify([q,...old.filter(x=>x!==q)].slice(0,8)));}catch{}}
let suggestionIndex=[],suggestionCatalog=null,suggestionActive=-1;
const suggestionBox=item('div','search-suggestions');suggestionBox.id='search-suggestions';suggestionBox.hidden=true;suggestionBox.setAttribute('role','listbox');query.parentElement.append(suggestionBox);query.setAttribute('role','combobox');query.setAttribute('aria-autocomplete','list');query.setAttribute('aria-controls',suggestionBox.id);query.setAttribute('aria-expanded','false');
function closeSuggestions(){suggestionBox.hidden=true;query.setAttribute('aria-expanded','false');query.removeAttribute('aria-activedescendant');suggestionActive=-1}
function showSuggestions(){
  const q=Catalog.normalize(query.value.trim());if(!catalog||q.length<2){closeSuggestions();return}
  if(suggestionCatalog!==catalog){suggestionCatalog=catalog;suggestionIndex=catalog.cards.map(c=>({name:c.name,alt:c.englishName||'',id:String(c.id),kind:'Carta'}));for(const name of new Set(catalog.cards.map(c=>c.archetype).filter(Boolean)))suggestionIndex.push({name,kind:'Archetipo'});for(const e of catalog.expansions)suggestionIndex.push({name:e.name,kind:'Espansione'});for(const s of suggestionIndex)s.key=Catalog.normalize(s.name||'')+' '+Catalog.normalize(s.alt||'')+' '+(s.id||'')}
  const results=suggestionIndex.filter(s=>s.key.includes(q)).map(s=>({s,rank:Catalog.normalize(s.name)===q||s.id===q?0:Catalog.normalize(s.name).startsWith(q)?1:2})).sort((a,b)=>a.rank-b.rank||cardCollator.compare(a.s.name,b.s.name)).slice(0,9);
  suggestionBox.replaceChildren();suggestionActive=-1;for(const [{s},i] of results.map((r,i)=>[r,i])){const b=control('','search-suggestion',()=>{query.value=s.kind==='Carta'?s.name:'';if(s.kind!=='Carta'){const next={...searchAdvanced,[s.kind==='Archetipo'?'archetype':'expansion']:[s.name]};restoreSearchAdvanced(next)}resultLimit=pageSize;closeSuggestions();renderSearch();rememberSearch();if(s.kind==='Carta'){const card=catalog.byId.get(s.id);if(card)setDeck([card],card.name)}});b.id='search-suggestion-'+i;b.setAttribute('role','option');b.setAttribute('aria-selected','false');b.tabIndex=-1;if(s.kind==='Carta'){const card=catalog.byId.get(s.id),src=card?.thumbnail||card?.print;if(src){const img=item('img','suggestion-thumb');img.src=src;img.alt='';img.loading='lazy';b.append(img)}}const copy=item('span','suggestion-copy');copy.append(item('strong','',s.name));if(s.kind==='Carta'&&s.alt&&s.alt!==s.name)copy.append(item('small','suggestion-alt',s.alt));b.append(copy,item('small','',s.kind));b.addEventListener('pointerdown',e=>e.preventDefault());suggestionBox.append(b)}suggestionBox.hidden=!results.length;query.setAttribute('aria-expanded',String(!!results.length));
}
query.addEventListener('keydown',e=>{if(suggestionBox.hidden)return;const rows=[...suggestionBox.children];if(e.key==='Escape'){closeSuggestions();return}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();suggestionActive=(suggestionActive+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length;rows.forEach((b,i)=>b.setAttribute('aria-selected',String(i===suggestionActive)));query.setAttribute('aria-activedescendant',rows[suggestionActive].id);rows[suggestionActive].scrollIntoView({block:'nearest'})}else if(e.key==='Enter'&&suggestionActive>=0){e.preventDefault();rows[suggestionActive].click()}});
query.addEventListener('focus',showSuggestions);query.addEventListener('blur',()=>setTimeout(closeSuggestions,150));document.addEventListener('pointerdown',e=>{if(!query.parentElement.contains(e.target))closeSuggestions()});
query.addEventListener("input", () => { resultLimit = pageSize; renderSearch();showSuggestions();clearTimeout(searchHistoryTimer);searchHistoryTimer=setTimeout(()=>{rememberSearch();if(view==='search')renderSearch()},1000); });
select("#more").addEventListener("click", () => {
  const firstNew = resultLimit;
  resultLimit += pageSize;
  renderSearch();
  jumpSearchIndex(firstNew);
});
for (const [value, label] of Object.entries(Catalog.rarities)) {
  const option = item("option", "", label);
  option.value = value;
  select("#rarity-filter").append(option);
}
select("#rarity-filter").addEventListener("change", event => {
  rarityFilter = event.target.value;
  resultLimit = pageSize;
  renderSearch();
});
select("#browse-filter").addEventListener("click",()=>{if(desktopTools()&&document.getElementById("browse-tool-filters")){closeBrowseTool("filters");return;}openBrowseFilters();});
select("#favorite-card").addEventListener("click", () => {
  const card = currentCard();
  if (card) markFavorite(card, !favoriteId(card));
});
select("#favorites-shelf").addEventListener("click", openFavorites);
select("#editions").addEventListener("click", () => {if(desktopTools()&&document.getElementById("browse-tool-editions")){closeBrowseTool("editions");return;}if(currentCard())openEditions(currentCard());});
select("#shuffle-deck").addEventListener("click", shuffleDeck);
select("#save").addEventListener("click", () => { if (currentCard()) saveToDefaultCollection(currentCard()); });
select("#save-options").addEventListener("click", () => { if (currentCard()) openMembership(currentCard()); });
select("#new-collection").addEventListener("click", () => openDialog("Nuova collezione", collectionForm()));
select("#new-deck").addEventListener("click", () => openDialog("Nuovo mazzo", collectionForm({ kind: "deck" })));
select("#close-dialog").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
document.addEventListener("keydown", event => {
  if (dialog.open || inspectedCard || view !== "browse" || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key.toLowerCase() === "z" && !event.repeat && openInspection()) {
    event.preventDefault();
    return;
  }
  if (event.key === "Escape" && focusMode) setFocus(false);
  if (event.key.toLowerCase() === "f" && !event.repeat && currentCard() && !event.target.matches("input, select, textarea")) {
    markFavorite(currentCard());
    event.preventDefault();
  }
  const direction = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
  if (direction && step(direction)) event.preventDefault();
});

function refitAfterFonts() {
  document.querySelectorAll(".card .face-name").forEach(field => {
    titleLayouts.delete(field);
    fitTitle(field);
  });
  document.querySelectorAll(".card .face-box").forEach(box => {
    const state = copyLayouts.get(box.firstElementChild);
    if (state) state.width = 0;
    fitDescription(box);
  });
  updatePrintNote();
}

document.fonts?.ready.then(refitAfterFonts);
document.fonts?.addEventListener("loadingdone", refitAfterFonts);
setFaceLanguage(faceLanguage);
loadCatalog().then(()=>{if(!desktopTools()||!catalog||view!=="browse")return;if(localStorage.getItem("duello-tool-open-filters")==="true")openBrowseFilters();if(localStorage.getItem("duello-tool-open-editions")==="true"&&currentCard())openEditions(currentCard());if(localStorage.getItem("duello-tool-open-prices")==="true"){marketStripOpen=true;renderMarketStrip();}});

function marketMetric(label,value,note='',tone='neutral'){const box=item('div','market-metric');box.dataset.tone=tone;box.append(item('span','market-kicker',label),item('strong','market-number',value));if(note)box.append(item('em','market-note',note));return box;}
function showMarket(inline=false){const card=currentCard();if(!card)return;const ed=selectedEdition(card);const name=card.englishName||card.name;const data=window.cardmarketSnapshot;const q=data?.cards[name.toLowerCase().trim()];const panel=item("div","market-panel");panel.classList.add("market-dashboard");panel.append(item("span","market-kicker","Quotazione di mercato"),item("h3","market-title",card.name));if(ed)panel.append(item("p","market-edition-label",ed.code+" · "+ed.name));const euro=v=>v==null?"—":new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(v);const hist=data?.history?.[name.toLowerCase().trim()]||[];const historyPanel=item("div","market-history");historyPanel.append(item("h4","","Storico Cardmarket · trend minimo tra versioni"));if(hist.length<2){historyPanel.append(item("p","result-count",hist.length?"Prima rilevazione: "+hist[0][0]+" · "+euro(hist[0][1])+". Il grafico sarà disponibile dopo almeno due rilevazioni giornaliere.":"Nessuna rilevazione disponibile."));}else{const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 300 90");svg.setAttribute("role","img");svg.setAttribute("aria-label","Andamento del trend minimo");const vals=hist.map(h=>h[1]),lo=Math.min(...vals),hi=Math.max(...vals);const line=document.createElementNS(svg.namespaceURI,"polyline");line.setAttribute("points",hist.map((h,i)=>`${8+i*284/(hist.length-1)},${78-(h[1]-lo)/Math.max(.00001,hi-lo)*66}`).join(" "));line.setAttribute("fill","none");line.setAttribute("stroke","currentColor");line.setAttribute("stroke-width","2");svg.append(line);historyPanel.append(svg,item("p","result-count",hist[0][0]+" · "+euro(vals[0])+" → "+hist.at(-1)[0]+" · "+euro(vals.at(-1))));}panel.append(historyPanel);const editionPicker=item("select","market-edition");const all=item("option","","Tutte le edizioni");all.value="";editionPicker.append(all);for(const e of card.editions){const o=item("option","",e.code+" · "+e.name);o.value=e.key;editionPicker.append(o);}editionPicker.value=ed?.key||"";const editionQuote=item("div","market-edition-quote");panel.append(editionPicker,editionQuote);function updateQuote(){const e=card.editions.find(x=>x.key===editionPicker.value);editionQuote.replaceChildren();if(e){editionQuote.append(marketMetric("Edizione selezionata",e.marketPrice!=null?new Intl.NumberFormat("it-IT",{style:"currency",currency:"USD"}).format(e.marketPrice):"—","Stima in dollari","estimate"),item("p","result-count","YGOPRODeck · prezzo indicativo in USD; non specifico per lingua o condizione. Data del prezzo non fornita."));}linksForQuote.forEach(a=>{a.href=a.dataset.base+encodeURIComponent(name+(e?" "+e.code:""));});}const linksForQuote=[];editionPicker.addEventListener("change",updateQuote);if(q){const metrics=item("div","market-metrics");metrics.append(marketMetric("Minimo indicativo",euro(q[0]),"Tutte le versioni","estimate"),marketMetric("Trend minimo",euro(q[1])),marketMetric("Trend massimo",euro(q[2])),marketMetric("Versioni quotate",String(q[3])));panel.insertBefore(metrics,historyPanel);panel.insertBefore(item("p","market-source","CARDMARKET · "+data.date+" · tutte le lingue e condizioni; non è il prezzo della specifica edizione."),historyPanel);}else panel.append(item("p","","Prezzo non associato al catalogo Cardmarket."));for(const [label,url] of [["Cardmarket","https://www.cardmarket.com/it/YuGiOh/Products/Search?searchString="],["CardTrader","https://www.cardtrader.com/en/search?q="],["eBay","https://www.ebay.ie/sch/i.html?_nkw="]]){const a=item("a","market-link",label+" — cerca offerte");a.dataset.base=url;a.href=url+encodeURIComponent(name+(ed?" "+ed.code:""));a.target="_blank";a.rel="noopener noreferrer";linksForQuote.push(a);panel.append(a);}panel.append(item("p","result-count","Disponibilità, lingua italiana, condizioni e spedizione da verificare sul marketplace."));const wish=item("div","market-panel");const target=item("input");target.type="number";target.min="0.01";target.step="0.01";target.placeholder="Prezzo obiettivo (€)";target.setAttribute("aria-label","Prezzo obiettivo in euro");const saved=marketWishes()[card.id];if(saved)target.value=saved.target;const status=item("p","result-count");wish.append(item("h4","","Lista desideri"),target,control("Salva obiettivo","secondary",()=>{const v=Number(target.value);if(!Number.isFinite(v)||v<=0){status.textContent="Inserisci un prezzo positivo.";return;}const w=marketWishes();w[card.id]={target:v,name:card.name};try{localStorage.setItem("duello-market-wishes",JSON.stringify(w));status.textContent="Obiettivo salvato.";}catch{status.textContent="Salvataggio non disponibile.";}}),status);panel.append(wish);updateQuote();if(inline){panel.querySelector(".market-kicker")?.remove();panel.querySelector(".market-title")?.remove();panel.querySelector(".market-metrics")?.remove();return panel;}openDialog("Prezzi e acquisto",panel);}
var marketStrip=item('div','market-strip'), marketStripOpen=false;
marketStrip.hidden=true;
select('#browse').after(marketStrip);
var quoteButton=item('div','market-quote');quoteButton.tabIndex=-1;
var quoteHeader=item('div','quote-header');quoteHeader.append(item('strong','','Mercato'),item('em','','Cardmarket'));var quoteCardName=item('div','quote-card-name');
var quoteGrid=item('div','quote-grid');var quoteValues=['Minimo indicativo','Trend min.','Trend max.'].map(label=>{const cell=item('div','quote-cell');const value=item('strong','market-amount');cell.append(item('span','quote-label',label),value);quoteGrid.append(cell);return value;});
var quoteFooter=item('div','quote-footer');var quoteCount=item('span');quoteFooter.append(quoteCount);
var quoteEdition=item('div','quote-edition');var quoteEditionName=item('span');var quoteEditionValue=item('strong');quoteEdition.append(quoteEditionName,quoteEditionValue);var quoteScroll=item('div','quote-scroll');var quoteDetails=item('div','quote-details');quoteScroll.append(quoteCardName,quoteGrid,quoteEdition,quoteFooter,quoteDetails);quoteButton.append(quoteHeader,quoteScroll);
var closeQuote=control('×','market-close',()=>{marketStripOpen=false;localStorage.setItem('duello-tool-open-prices','false');renderMarketStrip();select('#market-card').focus({preventScroll:true});select('#market-card').scrollIntoView({block:'nearest'});});
closeQuote.setAttribute('aria-label','Chiudi prezzi e torna ai comandi');const minimizeQuote=control('−','market-minimize',()=>{const collapsed=marketStrip.classList.toggle('tool-minimized');localStorage.setItem('duello-tool-minimized-prices',String(collapsed));minimizeQuote.textContent=collapsed?'+':'−';minimizeQuote.setAttribute('aria-label',collapsed?'Espandi prezzi':'Minimizza prezzi');});minimizeQuote.setAttribute('aria-label','Minimizza prezzi');marketStrip.append(quoteButton,minimizeQuote,closeQuote);if(localStorage.getItem('duello-tool-minimized-prices')==='true')minimizeQuote.click();dragBrowseTool(marketStrip,quoteHeader,'prices');quoteButton.addEventListener('click',e=>{if(Date.now()<(marketStrip._draggedUntil||0)){e.preventDefault();e.stopImmediatePropagation()}},true);
function renderMarketStrip(){requestAnimationFrame(updateToolIndicators);if(!marketStrip)return;const card=currentCard();marketStrip.hidden=!marketStripOpen||!card;document.body.classList.toggle('market-visible',!marketStrip.hidden&&!desktopTools());if(marketStrip.hidden)return;if(desktopTools()){marketStrip._restoreWidth?.();marketStrip._restorePosition?.();}quoteCardName.textContent=card.name;const q=window.cardmarketSnapshot?.cards?.[(card.englishName||card.name).toLowerCase().trim()];quoteValues.forEach((v,i)=>v.textContent=q?.[i]==null?'—':marketEuro(q[i]));const ed=selectedEdition(card);quoteEditionName.textContent=ed?ed.code+' · Stima edizione':'Edizione non selezionata';quoteEditionValue.textContent=ed?.marketPrice!=null?new Intl.NumberFormat('it-IT',{style:'currency',currency:'USD'}).format(ed.marketPrice):'N/D';quoteCount.textContent=q?q[3]+' versioni · '+(window.cardmarketSnapshot.date||'').slice(0,10).split('-').reverse().join('/'):'Quotazione non disponibile';const detailKey=JSON.stringify([card.id,ed?.key,window.cardmarketSnapshot?.date]);if(quoteDetails.dataset.key!==detailKey){quoteDetails.dataset.key=detailKey;const detail=showMarket(true);const source=detail.querySelector('.market-source');const history=detail.querySelector('.market-history');const picker=detail.querySelector('.market-edition');const estimate=detail.querySelector('.market-edition-quote');const links=[...detail.querySelectorAll('a.market-link')];const wish=detail.querySelector('.market-panel');const section=(title,iconName,nodes)=>{const box=item('section','quote-section');const heading=item('h4','quote-section-heading');heading.append(icon(iconName),item('span','',title));box.append(heading,...nodes.filter(Boolean));return box;};const sourceBox=section('Dati e metodologia','info',[source]);const historyBox=section('Andamento del mercato','layers',[history]);history?.querySelector('h4')?.remove();const editionBox=section('Stampa specifica','cards',[picker,estimate]);const linkBox=section('Cerca offerte','search-icon',links);for(const link of links){link.textContent=link.textContent.split(' — ')[0];}const wishBox=section('Prezzo obiettivo','heart',[wish]);wish?.querySelector('h4')?.remove();const remaining=[...detail.children].filter(e=>e.classList.contains('result-count')||e.classList.contains('market-edition-label'));linkBox.append(...remaining.filter(e=>e.classList.contains('result-count')));const fold=(box,key,initial)=>{const d=item('details','quote-fold');const h=box.querySelector('.quote-section-heading');const summary=item('summary','quote-fold-heading');summary.append(...h.childNodes);h.remove();d.append(summary,...box.childNodes);d.open=localStorage.getItem('duello-price-section-'+key)===null?initial:localStorage.getItem('duello-price-section-'+key)==='true';d.addEventListener('toggle',()=>localStorage.setItem('duello-price-section-'+key,String(d.open)));return d;};quoteDetails.replaceChildren(fold(editionBox,'edition',true),fold(linkBox,'links',true),fold(historyBox,'history',false),fold(wishBox,'wish',false),fold(sourceBox,'source',false));quoteScroll.scrollTop=0;}quoteButton.setAttribute('aria-label','Cardmarket, '+quoteValues.map(v=>v.textContent).join(', '));}
select('#market-card').addEventListener('click',()=>{
  if(marketStripOpen){marketStripOpen=false;localStorage.setItem('duello-tool-open-prices','false');renderMarketStrip();return;}
  marketStripOpen=true;
  if(desktopTools())localStorage.setItem('duello-tool-open-prices','true');
  renderMarketStrip();
  quoteButton.focus({preventScroll:true});if(!desktopTools())marketStrip.scrollIntoView({block:'end',behavior:'instant'});
});

function showExpansionCost(set){const cards=expansionIndex.get(set.name)||[];const panel=item("div","market-panel");panel.append(item("h3","",set.name));const picker=item("select","market-edition");const all=item("option","","Tutte le mie collezioni (esclusi mazzi)");all.value="";picker.append(all);for(const g of collections.filter(g=>g.kind!=="deck")){const o=item("option","",g.name);o.value=g.id;picker.append(o);}const details=item("div","market-panel");panel.append(picker,details);function update(){const groups=collections.filter(g=>g.kind!=="deck"&&(!picker.value||g.id===picker.value));const owned=new Set(groups.flatMap(g=>g.cards.map(id=>catalog.byId.get(id)?.id||id)));const missing=cards.filter(c=>!owned.has(c.id));const estimate=collectionEstimate(missing);details.replaceChildren(item("p","","Possedute per nome: "+(cards.length-missing.length)+" / "+cards.length),item("p","market-price",estimate.covered?"Stima mancanti: "+marketEuro(estimate.value):missing.length?"Stima non disponibile":"Nessun nome mancante"),item("p","result-count",estimate.covered+" / "+missing.length+" carte mancanti quotate. Trend minimo tra tutte le versioni: non è il costo esatto di questa espansione. Le stampe possedute non sono verificate."));if(missing.length){details.append(control("Sfoglia carte mancanti","secondary",()=>{dialog.close();setDeck(missing,set.name+" · mancanti",0,{pool:missing,filters:{expansion:set.name,order:"set"}});}));}}picker.onchange=update;update();openDialog("Completamento espansione",panel);}

function marketWishes(){try{return JSON.parse(localStorage.getItem("duello-market-wishes")||"{}")||{};}catch{return {};}}
function showMarketWishes(){const panel=item("div","market-panel");const w=marketWishes();for(const [id,entry] of Object.entries(w)){const card=catalog?.byId.get(id)||catalog?.byId.get(Number(id));const quote=card?marketEstimate(card):null;const row=item("div","market-history");row.append(item("h4","market-title",entry.name),marketMetric("Obiettivo",marketEuro(entry.target)),marketMetric("Trend minimo",quote===null?"—":marketEuro(quote),quote===null?"Quotazione non disponibile":quote<=entry.target?"Obiettivo raggiunto":"Sopra obiettivo",quote===null?"neutral":quote<=entry.target?"success":"above"));if(card)row.append(control("Sfoglia carta","secondary",()=>{dialog.close();setDeck([card],card.name,0);}));row.append(control("Rimuovi","secondary",()=>{delete w[id];try{localStorage.setItem("duello-market-wishes",JSON.stringify(w));showMarketWishes();}catch{}}));panel.append(row);}if(!Object.keys(w).length)panel.append(item("p","","Nessun obiettivo salvato. Aggiungine uno dal pannello Acquista."));openDialog("Lista desideri · prezzi indicativi",panel);}

function expansionProductInfo(set){const type=expansionType(set);const panel=item("div","product-info");const booster=["booster","pack","megapack"].includes(type);if(["promo","terminal","other"].includes(type)){panel.append(item("strong","",type==="terminal"?"Distribuzione arcade":type==="promo"?"Distribuzione promozionale":"Formato non verificato"),item("small","","Tocca per consultare le carte associate. Nessuna apertura di confezione simulata."));return panel;}panel.append(item("strong","",booster?"Espansione · confezione singola":"Catalogo del prodotto"),item("small","",booster?"L’apertura mostra tutte le carte catalogate dell’espansione, non il contenuto casuale di una bustina. Il display multiplo è un prodotto distinto.":"La raccolta mostra le carte associate a questo prodotto nel catalogo; quantità e contenuto della confezione fisica non sono verificati."));if(booster)panel.append(control("Simula apertura bustina","secondary",()=>openBoosterSimulation(set)));return panel;}

function openBoosterSimulation(set){const cards=expansionIndex.get(set.name)||[];const panel=item("div","market-panel");panel.append(item("h3","",set.name),item("p","","Simulazione non ufficiale, senza carte duplicate. Scegli una distribuzione libera oppure uno slot non comune garantito."));const size=item("select");for(const n of [3,5,7,9,10]){if(n>cards.length)continue;const o=item("option","",n+" carte simulate");o.value=String(n);size.append(o);}if(!size.options.length){panel.append(item("p","","Catalogo insufficiente per la simulazione."));}else{size.value=cards.length>=9?"9":size.options[size.options.length-1].value;const mode=item("select");for(const [v,label] of [["uniform","Estrazione uniforme"],["rare","Uno slot non comune garantito"],["foil","Uno slot foil garantito"]]){const o=item("option","",label);o.value=v;mode.append(o);}const note=item("p","market-note");panel.append(size,mode,note,control("Apri bustina simulata","secondary",()=>{const result=drawSimulatedBooster(cards,set.name,Number(size.value),mode.value);if(!result){note.textContent="Nessuna stampa compatibile con lo slot scelto in questa espansione.";return;}revealSimulatedBooster(set,result.cards,result.editions);}));}openDialog("Apertura simulata",panel);}

function revealSimulatedBooster(set,cards,chosen){const editions=chosen||new Map(cards.map(c=>{const choices=c.editions.filter(e=>e.set===set.name);return [c.id,choices[Math.floor(Math.random()*choices.length)]||null];}));let index=0,revealed=false;const panel=item("div","booster-reveal");const stage=item("div","reveal-stage");const counter=item("p","result-count");const next=control("Rivela carta","primary",advance);const browse=control("Sfoglia carte estratte","secondary",()=>{dialog.close();setDeck(cards,set.name+" · bustina simulata",0,{pool:cards,filters:{expansion:set.name}});deckEditionOverrides=new Map(editions);renderCard();});browse.hidden=true;panel.append(counter,stage,next,browse);function render(){counter.textContent=(index+1)+" / "+cards.length;stage.replaceChildren();if(!revealed){const back=control("?","simulated-card-back",advance);back.setAttribute("aria-label","Rivela carta coperta");stage.append(back);next.textContent="Rivela carta";}else{const card=cards[index];const edition=editions.get(card.id);const face=makeCard(card);applyFinish(face,card,edition);stage.append(face);if(edition){const rarity=item("span","reveal-rarity",edition.name+" · "+edition.code);stage.append(rarity);if(edition.group!=="common"&&!reducedMotion.matches)face.classList.add("reveal-foil");}requestAnimationFrame(()=>fitFaceGeometry(face));next.textContent=index+1===cards.length?"Termina apertura":"Prossima carta";}}function advance(){if(!revealed){revealed=true;render();return;}if(index+1<cards.length){index++;revealed=false;render();}else{next.hidden=true;browse.hidden=false;counter.textContent="Apertura completata · "+cards.length+" carte";}}render();openDialog("Rivela le carte · simulazione",panel);}

function drawSimulatedBooster(cards,set,count,mode){const pool=[...cards],drawn=[],editions=new Map();const pick=(predicate)=>{const eligible=pool.filter(c=>c.editions.some(e=>e.set===set&&predicate(e)));if(!eligible.length)return false;const c=eligible[Math.floor(Math.random()*eligible.length)];const prints=c.editions.filter(e=>e.set===set&&predicate(e));editions.set(c.id,prints[Math.floor(Math.random()*prints.length)]);pool.splice(pool.indexOf(c),1);drawn.push(c);return true;};if(mode!=="uniform"&&!pick(e=>mode==="rare"?e.group!=="common":["super","ultra","secret"].includes(e.group)))return null;while(drawn.length<count){if(!pick(e=>mode==="uniform"||e.group==="common")&&!pick(()=>true))break;}if(mode!=="uniform"&&drawn.length>1)drawn.push(drawn.shift());return {cards:drawn,editions};}

const packCutouts=new Map();async function preparePackCutout(img){const url=img.currentSrc||img.src;if(!url||url.startsWith("blob:"))return;try{let result=packCutouts.get(url);if(result===undefined){const source=new Image();source.crossOrigin="anonymous";source.src=url;await source.decode();const scale=Math.min(1,640/Math.max(source.naturalWidth,source.naturalHeight));const w=Math.round(source.naturalWidth*scale),h=Math.round(source.naturalHeight*scale);const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(source,0,0,w,h);const data=ctx.getImageData(0,0,w,h),p=data.data,seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let head=0,tail=0;function add(i){if(seen[i])return;seen[i]=1;const j=i*4;if(p[j+3]===0||Math.min(p[j],p[j+1],p[j+2])>=244&&Math.max(p[j],p[j+1],p[j+2])-Math.min(p[j],p[j+1],p[j+2])<=8)queue[tail++]=i;}for(let x=0;x<w;x++){add(x);add((h-1)*w+x);}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1);}while(head<tail){const i=queue[head++];if(i%w)add(i-1);if(i%w<w-1)add(i+1);if(i>=w)add(i-w);if(i<w*(h-1))add(i+w);}result=null;if(tail>w*h*.025&&tail<w*h*.65){for(let i=0;i<tail;i++)p[queue[i]*4+3]=0;ctx.putImageData(data,0,0);const blob=await new Promise(r=>canvas.toBlob(r,"image/png"));if(blob)result=URL.createObjectURL(blob);}packCutouts.set(url,result);if(packCutouts.size>24){const key=packCutouts.keys().next().value;const old=packCutouts.get(key);if(old)URL.revokeObjectURL(old);packCutouts.delete(key);}}if(result&&img.isConnected&&(img.currentSrc||img.src)===url){img.dataset.originalPack=url;img.src=result;}}catch{/* CORS or decode failure: retain the original photograph. */}}

select("#expansion-images").addEventListener("change",()=>{expansionPosition=0;renderExpansions();});

function physicalProducts(){try{return JSON.parse(localStorage.getItem('duello-physical-products')||'{}');}catch{return {};}}function editPhysicalProduct(set){const all=physicalProducts(),key=set.code||set.name,old=all[key]||{};const panel=item('div','physical-product-panel');panel.append(item('h3','',set.name));const fields={};for(const [id,label] of [['sealed','Sigillate'],['opened','Aperte'],['wanted','Desiderate']]){const row=item('label','physical-product-row',label);const input=item('input');input.type='number';input.min='0';input.max='999';input.step='1';input.value=old[id]||0;fields[id]=input;row.append(input);panel.append(row);}panel.append(control('Salva','secondary',()=>{const record={name:set.name,code:set.code};for(const id of Object.keys(fields))record[id]=Math.min(999,Math.max(0,Math.floor(Number(fields[id].value)||0)));if(record.sealed||record.opened||record.wanted)all[key]=record;else delete all[key];localStorage.setItem('duello-physical-products',JSON.stringify(all));dialog.close();}));openDialog('Collezione confezioni',panel);}function showPhysicalProducts(){const panel=item('div','physical-product-panel');const entries=Object.values(physicalProducts());if(!entries.length)panel.append(item('p','','Nessuna confezione registrata. Aggiungine una dalla pagina Espansioni.'));for(const record of entries){const row=item('div','physical-product-entry');const set=catalog?.expansions.find(s=>s.code===record.code&&s.name===record.name);const image=window.expansionItalian?.[record.name]?.image||set?.image||window.expansionProductEvidence?.[record.name]?.image;if(image){const photo=item('img','physical-product-photo');photo.src=image;photo.alt=record.name;photo.loading='lazy';photo.onerror=()=>photo.remove();row.append(photo);}row.append(item('strong','',record.name),item('small','',`${record.sealed} sigillate · ${record.opened} aperte · ${record.wanted} desiderate`),control('Modifica','secondary',()=>editPhysicalProduct(record)));const link=item('a','secondary','Cerca confezione su eBay');link.href='https://www.ebay.ie/sch/i.html?_nkw='+encodeURIComponent('Yu-Gi-Oh '+record.name+' '+(record.code||'')+' sealed');link.target='_blank';link.rel='noopener noreferrer';row.append(link);panel.append(row);}openDialog('Confezioni fisiche',panel);}

function upgradeSearchImages(){const grid=select('#results');if(grid.dataset.columns!=='1')return;for(const img of grid.querySelectorAll('img[data-full-print]')){if(img.getBoundingClientRect().top>innerHeight*2||img.getBoundingClientRect().bottom< -innerHeight)continue;if(img.src!==img.dataset.fullPrint){const old=img.src;img.addEventListener('error',()=>{img.hidden=false;img.src=old;},{once:true});img.src=img.dataset.fullPrint;}}}window.addEventListener('scroll',()=>{if(view==='search')upgradeSearchImages();},{passive:true});
(()=>{const grid=select('#results');let columns=0,gesture=null,suppressUntil=0;try{columns=Math.max(0,Math.min(8,Number(localStorage.getItem('duello-search-columns'))||0));if(columns){grid.style.setProperty('--search-columns',columns);grid.dataset.zoomed='true';grid.dataset.columns=String(columns)}}catch{}const distance=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);function currentColumns(){return columns||getComputedStyle(grid).gridTemplateColumns.split(' ').length||2;}function resize(next,anchor,offset){const anchorIndex=gesture?.anchorIndex??Number(anchor?.dataset.searchIndex);columns=Math.max(1,Math.min(8,next));grid.style.setProperty('--search-columns',columns);grid.dataset.zoomed='true';grid.dataset.columns=String(columns);try{localStorage.setItem('duello-search-columns',String(columns))}catch{}if(columns===1)upgradeSearchImages();if(Number.isFinite(anchorIndex))jumpSearchIndex(anchorIndex);}let wheelTime=0;grid.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();if(performance.now()-wheelTime<110)return;wheelTime=performance.now();const anchor=document.elementFromPoint(e.clientX,e.clientY)?.closest('.search-placeholder')||grid.querySelector('.search-placeholder');resize(currentColumns()+(e.deltaY>0?1:-1),anchor,anchor?.getBoundingClientRect().top||0);},{passive:false});grid.addEventListener('touchstart',e=>{if(e.touches.length!==2)return;const [a,b]=e.touches;const x=(a.clientX+b.clientX)/2,y=(a.clientY+b.clientY)/2;const hit=document.elementFromPoint(x,y);const anchor=[...grid.querySelectorAll('.search-placeholder')].find(el=>{const r=el.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom})||[...grid.querySelectorAll('.search-placeholder')].sort((a,b)=>Math.abs(a.getBoundingClientRect().top-y)-Math.abs(b.getBoundingClientRect().top-y))[0];gesture={distance:distance(a,b),columns:currentColumns(),anchor,anchorIndex:Number(anchor?.dataset.searchIndex),offset:anchor?.getBoundingClientRect().top||0};e.preventDefault();},{passive:false});grid.addEventListener('touchmove',e=>{if(!gesture||e.touches.length!==2)return;e.preventDefault();const ratio=distance(...e.touches)/Math.max(1,gesture.distance);const next=Math.max(1,Math.min(8,Math.round(gesture.columns/ratio)));if(next!==currentColumns())resize(next,gesture.anchor,gesture.offset);},{passive:false});function end(e){if(gesture&&e.touches.length<2){const index=gesture.anchorIndex;gesture=null;suppressUntil=performance.now()+350;if(Number.isFinite(index))requestAnimationFrame(()=>jumpSearchIndex(index));}}grid.addEventListener('touchend',end);grid.addEventListener('touchcancel',end);grid.addEventListener('click',e=>{if(gesture||performance.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();}},true);})();

const searchFaceObserver=new ResizeObserver(entries=>{for(const entry of entries){const face=entry.target;if(face.querySelector('img')?.naturalWidth){fitFaceGeometry(face);fitTitle(face.querySelector('.face-name'));face.querySelectorAll('.face-box').forEach(box=>{if(box.querySelector('.face-copy'))fitDescription(box);});}}});

function openBinder(group){const cards=group.cards.map(id=>catalog?.byId.get(String(id))).filter(Boolean);let page=0,size=9,lastPage=-1,editing=false,selected=-1;const key='duello-binder-'+group.id,prefsKey='duello-binder-prefs-'+group.id,printsKey='duello-binder-prints-'+group.id;let prints={};try{prints=JSON.parse(localStorage.getItem(printsKey)||'{}')||{}}catch{};let prefs={};try{prefs=JSON.parse(localStorage.getItem(prefsKey)||'{}')||{}}catch{}size=[4,9,12].includes(prefs.size)?prefs.size:9;page=Math.max(0,Number(prefs.page)||0);let dragged=-1;let slots=[];try{slots=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(slots))slots=[];}catch{}const remaining=new Map();for(const c of cards){const id=String(c.id);remaining.set(id,(remaining.get(id)||0)+1)}slots=slots.map((raw,i)=>{const id=String(raw);if(!(remaining.get(id)>0)){if(!prints[i]?.accounted)delete prints[i];return null}remaining.set(id,remaining.get(id)-1);return id});for(const [id,n] of remaining)for(let j=0;j<n;j++)slots.push(id);const byId=new Map(cards.map(c=>[String(c.id),c]));function save(){try{localStorage.setItem(key,JSON.stringify(slots));}catch{}}function savePrints(){try{localStorage.setItem(printsKey,JSON.stringify(prints))}catch{}}function editPrint(index,card){const panel=item('div','binder-print-editor');panel.append(item('h3','',card.name));const record=prints[index]?.id===String(card.id)?prints[index]:{};const edition=item('select');edition.setAttribute('aria-label','Edizione della carta');edition.append(new Option('Edizione non specificata',''));for(const e of card.editions||[])edition.append(new Option([e.code,e.name,e.set].filter(Boolean).join(' · '),e.key));edition.value=record.edition||'';const quantity=item('input');quantity.type='number';quantity.min='1';quantity.max='999';quantity.value=record.quantity||1;quantity.setAttribute('aria-label','Numero di copie');const condition=item('select');condition.setAttribute('aria-label','Condizioni carta');for(const [v,n] of [['','Non specificate'],['MT','Mint'],['NM','Near Mint'],['EX','Excellent'],['GD','Good'],['LP','Light Played'],['PL','Played'],['PO','Poor']])condition.append(new Option(n,v));condition.value=record.condition||'';const language=item('select');language.setAttribute('aria-label','Lingua della stampa');for(const [v,n] of [['','Non specificata'],['IT','Italiano'],['EN','Inglese'],['DE','Tedesco'],['FR','Francese'],['ES','Spagnolo'],['PT','Portoghese'],['JP','Giapponese'],['KR','Coreano']])language.append(new Option(n,v));language.value=record.language||'';for(const [name,field] of [['Edizione e rarità',edition],['Copie',quantity],['Condizioni',condition],['Lingua',language]]){const label=item('label','',name);label.append(field);panel.append(label)}if(record.accounted){edition.disabled=true;quantity.disabled=true}const actions=item('div','binder-print-actions');actions.append(control('Salva stampa','secondary',()=>{prints[index]={...record,id:String(card.id),edition:edition.value,quantity:Math.max(1,Math.min(999,Math.floor(Number(quantity.value)||1))),condition:condition.value,language:language.value};savePrints();dialog.close();render();announce('Stampa salvata nel raccoglitore')}),control('Rimuovi dettagli','secondary',()=>{if(record.accounted){announce('Stampa contabilizzata: usa il registro contabile');return}delete prints[index];savePrints();dialog.close();render()}));actions.append(control('Osserva carta','secondary',()=>{dialog.close();const ed=card.editions.find(e=>e.key===record.edition);if(ed)editionSelections.set(card.id,ed.key);setDeck(cards,group.name,cards.indexOf(card),{kind:'collection'});const back=control('‹ Raccoglitore','secondary',()=>{back.remove();showView('binder-page');render();requestAnimationFrame(()=>{const spread=matchMedia('(min-width:900px)').matches?2:1;sheet.querySelectorAll('.binder-pocket')[index-page*size*spread]?.scrollIntoView({block:'nearest'});});});back.id='binder-return';select('#binder-return')?.remove();select('.edition-bar').prepend(back);}),control('Svuota tasca','secondary',()=>{if(record.accounted){announce('Stampa contabilizzata: usa il registro contabile');return}if(!confirm('Rimuovere tutti gli esemplari di questa tasca?'))return;const id=String(card.id);slots[index]=null;delete prints[index];const nextCards=[...group.cards],pos=nextCards.findIndex(v=>String(v)===id);if(pos>=0)nextCards.splice(pos,1);group={...group,cards:nextCards};const ci=cards.findIndex(c=>String(c.id)===id);if(ci>=0)cards.splice(ci,1);if(!slots.includes(id))byId.delete(id);updateCollections(collections.map(g=>g.id===group.id?group:g),'Carta rimossa dalla collezione');save();savePrints();dialog.close();render();}));panel.append(actions);openDialog('Dettagli della stampa',panel)}function pick(index){const picker=item('div','binder-picker'),input=item('input'),results=item('div','binder-picker-results');input.placeholder='Cerca una carta in italiano';input.setAttribute('aria-label','Cerca carta da inserire');picker.append(input,results);function search(){const q=Catalog.normalize(input.value.trim());results.replaceChildren();if(q.length<2){results.append(item('p','','Digita almeno due caratteri.'));return;}const matches=catalog.cards.filter(c=>Catalog.normalize(c.name).includes(q)).slice(0,30);for(const card of matches){const button=control(card.name,'secondary',()=>{const id=String(card.id);slots[index]=id;delete prints[index];savePrints();cards.push(card);byId.set(id,card);group={...group,cards:[...group.cards,id]};updateCollections(collections.map(g=>g.id===group.id?group:g),'Carta aggiunta');save();dialog.close();editPrint(index,card);render();});const img=item('img');img.src=card.thumbnail||card.print;img.loading='lazy';button.prepend(img);results.append(button);}if(!matches.length)results.append(item('p','','Nessuna carta trovata.'));}input.addEventListener('input',search);openDialog('Inserisci nella tasca '+(index+1),picker);search();input.focus();}const panel=item('div','binder-panel'),toolbar=item('div','binder-toolbar'),layout=item('select'),sheet=item('div','binder-sheet'),counter=item('span','binder-counter');for(const n of [4,9,12]){const opt=item('option','',n+' tasche');opt.value=n;layout.append(opt);}layout.value=String(size);const edit=control('Organizza','secondary',()=>{editing=!editing;selected=-1;edit.textContent=editing?'Fine':'Organizza';render();});const add=control('+ Pagina','secondary',()=>{slots.length=Math.ceil(Math.max(1,slots.length)/size)*size+size;slots=Array.from(slots,x=>x??null);save();page=Math.floor((slots.length-1)/(size*(matchMedia('(min-width:900px)').matches?2:1)));render();});const color=item('select');color.setAttribute('aria-label','Colore raccoglitore');for(const [v,n] of [['black','Nero'],['wine','Bordeaux'],['navy','Blu notte'],['forest','Verde bosco']])color.append(new Option(n,v));color.value=prefs.color||'black';color.onchange=()=>render();toolbar.append(layout,color,edit,add);const prev=control('‹','secondary',()=>{page--;render();}),next=control('›','secondary',()=>{page++;render();});const nav=item('div','binder-nav');nav.append(prev,counter,next);const valuation=item('div','binder-valuation');panel.append(toolbar,valuation,sheet,nav);function render(){const spread=matchMedia('(min-width:900px)').matches?2:1,total=Math.max(1,Math.ceil(slots.length/(size*spread)));page=Math.max(0,Math.min(page,total-1));sheet.dataset.pockets=size;sheet.dataset.cover=color.value;try{localStorage.setItem(prefsKey,JSON.stringify({page,size,color:color.value}))}catch{};const direction=page>=lastPage?1:-1;sheet.replaceChildren();if(lastPage>=0&&lastPage!==page&&!matchMedia('(prefers-reduced-motion: reduce)').matches){sheet.getAnimations().forEach(a=>a.cancel());sheet.animate([{transform:`perspective(900px) rotateY(${direction*13}deg) translateX(${direction*12}px)`,opacity:.65},{transform:'perspective(900px) rotateY(0deg) translateX(0)',opacity:1}],{duration:240,easing:'ease-out'});}lastPage=page;sheet.dataset.spread=spread;for(let side=0;side<spread;side++){const leaf=item('div','binder-leaf');leaf.dataset.pockets=size;for(let i=0;i<size;i++){const index=(page*spread+side)*size+i,card=byId.get(slots[index]);const pocket=item('div','binder-pocket');if(editing){pocket.draggable=!!card;pocket.addEventListener('dragstart',e=>{dragged=index;e.dataTransfer.setData('text/plain',String(index));e.dataTransfer.effectAllowed='move'});pocket.addEventListener('dragover',e=>{if(dragged>=0){e.preventDefault();e.dataTransfer.dropEffect='move';pocket.classList.add('binder-drop')}});pocket.addEventListener('dragleave',()=>pocket.classList.remove('binder-drop'));pocket.addEventListener('drop',e=>{e.preventDefault();if(dragged>=0&&dragged!==index){const old=slots[index]??null;slots[index]=slots[dragged];slots[dragged]=old;const detail=prints[index];if(prints[dragged])prints[index]=prints[dragged];else delete prints[index];if(detail)prints[dragged]=detail;else delete prints[dragged];save();savePrints()}dragged=-1;selected=-1;render()});pocket.addEventListener('dragend',()=>{dragged=-1;sheet.querySelectorAll('.binder-drop').forEach(e=>e.classList.remove('binder-drop'))});pocket.classList.toggle('binder-selected',selected===index);pocket.addEventListener('click',()=>{if(selected<0){if(card)selected=index;}else{const old=slots[index]??null;slots[index]=slots[selected];slots[selected]=old;const detail=prints[index];if(prints[selected])prints[index]=prints[selected];else delete prints[index];if(detail)prints[selected]=detail;else delete prints[selected];selected=-1;save();savePrints();}render();});}if(card){const button=control('','binder-card-button',()=>{if(editing)return;editPrint(index,card)});button.setAttribute('aria-label','Modifica stampa '+card.name);const face=makeCard(card);face.inert=true;face.classList.add('binder-face');const print=prints[index]?.id===String(card.id)?card.editions.find(e=>e.key===prints[index].edition):null;if(print){applyFinish(face,card,print);face.style.setProperty('--light-x','34%');face.style.setProperty('--light-y','28%');}button.append(face);pocket.append(button);const stored=prints[index]?.id===String(card.id)?prints[index]:null;if(stored){const info=item('div','binder-print-label',[card.editions?.find(e=>e.key===stored.edition)?.code||'',stored.condition||'',stored.quantity>1?'×'+stored.quantity:''].filter(Boolean).join(' · '));if(info.textContent)pocket.append(info)}}else{const plus=control('+','binder-add-pocket',()=>{if(editing&&selected>=0)return;pick(index)});plus.setAttribute('aria-label','Aggiungi carta alla tasca '+(index+1));pocket.append(plus);}leaf.append(pocket);}sheet.append(leaf);}let copies=0,covered=0,totalEUR=0,editionUSD=0,editionCovered=0;for(let i=0;i<slots.length;i++){const c=byId.get(slots[i]);if(!c)continue;const detail=prints[i]?.id===String(c.id)?prints[i]:null,n=Math.max(1,Number(detail?.quantity)||1),q=marketEstimate(c),ed=c.editions.find(e=>e.key===detail?.edition);copies+=n;if(q!==null){covered+=n;totalEUR+=q*n}if(Number.isFinite(ed?.marketPrice)){editionUSD+=ed.marketPrice*n;editionCovered+=n}}valuation.replaceChildren(item('strong','',marketEuro(totalEUR)),item('small','',`${copies} esemplari · ${new Set(slots.filter(Boolean)).size} carte uniche · ${covered}/${copies} quotati`),item('small','','Stima Cardmarket per nome, non per condizioni o stampa.'),item('small','',editionCovered?`Prezzi indicativi edizioni YGOPRODeck: ${editionUSD.toFixed(2)} · ${editionCovered}/${copies} esemplari (separati dalla stima EUR)`:'Nessuna quotazione specifica di edizione disponibile.'));heading.querySelector('.binder-count').textContent=slots.filter(Boolean).length+' tasche occupate';add.hidden=!editing;sheet.classList.toggle('binder-editing',editing);counter.textContent=(spread===2?'Pagine '+(page*2+1)+'–'+(page*2+2):'Pagina '+(page+1))+' · '+total+' '+(spread===2?'aperture':'pagine');prev.disabled=page===0;next.disabled=page===total-1;}layout.onchange=()=>{const spread=matchMedia('(min-width:900px)').matches?2:1,index=page*size*spread;size=Number(layout.value);page=Math.floor(index/(size*spread));render();};let x=0,y=0,swipedAt=-Infinity;sheet.addEventListener('click',e=>{if(performance.now()-swipedAt<350){e.preventDefault();e.stopImmediatePropagation();}},true);sheet.addEventListener('touchstart',e=>{if(e.touches.length===1){x=e.touches[0].clientX;y=e.touches[0].clientY;}},{passive:true});sheet.addEventListener('touchend',e=>{const t=e.changedTouches[0];if(!t)return;const dx=t.clientX-x,dy=t.clientY-y;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5){swipedAt=performance.now();page+=dx<0?1:-1;render();}},{passive:true});const section=select('#binder-page');const heading=item('header','binder-heading');heading.append(control('‹ Collezioni','secondary',()=>showView('collections')),item('h1','',group.name),item('span','binder-count',cards.length+' carte'));section.replaceChildren(heading,panel);showView('binder-page');render();const media=matchMedia('(min-width:900px)');media.addEventListener('change',()=>{if(section.contains(panel)&&!section.hidden){page=0;render();}});}

select("#random-card").addEventListener("click",()=>{if(deck.length<2)return;const next=Math.floor(Math.random()*(deck.length-1));step((next>=position?next+1:next)-position);});

const offlineCacheName='duello-yugioh-offline-snapshot-v1';
if(window.caches)caches.open(offlineCacheName).then(c=>c.match(location.origin+'/yugioh/__duello_prices__')).then(r=>r?.json()).then(s=>{if(s?.cards){window.cardmarketSnapshot=s;renderMarketStrip()}}).catch(console.warn);
if('serviceWorker' in navigator)navigator.serviceWorker.register('/yugioh/app.js?worker=27.2').then(async()=>{await navigator.serviceWorker.ready;const attach=()=>{if(!document.querySelector('link[rel=manifest]')){const link=document.createElement('link');link.rel='manifest';link.href='/yugioh/app.js?manifest=1';document.head.append(link)}};if(navigator.serviceWorker.controller)attach();else navigator.serviceWorker.addEventListener('controllerchange',attach,{once:true})}).catch(console.warn);
function mergeSyncValue(key,local,remote,base){
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);const merge=(a,b,c)=>{if(eq(a,b))return a;if(eq(a,c))return b;if(eq(b,c))return a;throw Error('Conflitto')};
 const sets=(a,b,c)=>{if(![a,b,c].every(Array.isArray))throw Error('Formato');const result=[];for(const id of new Set([...c,...a,...b]))if(merge(a.includes(id),b.includes(id),c.includes(id)))result.push(id);return result};
 try{const a=JSON.parse(local),b=JSON.parse(remote),c=JSON.parse(base);if(key.startsWith('duello-binder-')&&[a,b,c].every(x=>Array.isArray(x)&&x.every(v=>v===null||typeof v==='string'))){const slots=[];for(let i=0;i<Math.max(a.length,b.length,c.length);i++)slots.push(merge(a[i]??null,b[i]??null,c[i]??null));for(const id of new Set(slots.filter(Boolean))){const count=x=>x.filter(v=>v===id).length;if(count(slots)>Math.max(count(a),count(b),count(c)))throw Error('Inserimenti concorrenti della stessa carta');}return JSON.stringify(slots)}if(key.startsWith('duello-binder-prints-')&&[a,b,c].every(x=>x&&typeof x==='object'&&!Array.isArray(x))){const out={};for(const i of new Set([...Object.keys(a),...Object.keys(b),...Object.keys(c)])){const v=merge(a[i],b[i],c[i]);if(v!==undefined)out[i]=v;}return JSON.stringify(out)}if(key===favoriteKey&&[a,b,c].every(x=>Array.isArray(x)&&x.every(v=>typeof v==='string')))return JSON.stringify(sets(a,b,c));if(key===collectionKey&&[a,b,c].every(Array.isArray)){const maps=[a,b,c].map(x=>new Map(x.map(g=>[g.id,g])));const result=[];for(const id of new Set([...maps[2].keys(),...maps[0].keys(),...maps[1].keys()])){const [x,y,z]=maps.map(m=>m.get(id));let g;try{g=merge(x,y,z)}catch{if(!x||!y||!z||x.kind==='deck'||y.kind==='deck')throw Error('Conflitto');g={};for(const k of new Set([...Object.keys(x),...Object.keys(y),...Object.keys(z)]))g[k]=k==='cards'?sets(x[k],y[k],z[k]):merge(x[k],y[k],z[k]);}if(g)result.push(g)}return JSON.stringify(result)}}catch{}return undefined;
}
function syncProfileData(){return Object.fromEntries(Object.entries(profileBackup()).filter(([k])=>!k.startsWith('duello-offline')))}
function profileBackup(){return Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('duello')&&!k.startsWith('duello-sync')&&!k.startsWith('duello-auth')).map(k=>[k,localStorage.getItem(k)]));}
let installPrompt=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
function showProfile(preselectedExpansion=null){const panel=item('div','market-panel offline-panel');const name=item('input');name.placeholder='Nome del profilo';name.value=localStorage.getItem('duello-profile-name')||'';name.addEventListener('change',()=>localStorage.setItem('duello-profile-name',name.value));const status=item('p','','Profilo locale · '+(localStorage.getItem('duello-offline-date')||'Nessun archivio scaricato'));panel.append(name,status);const sync=item('div','market-panel');const key=item('input');key.type='password';key.placeholder='Chiave privata del profilo';key.value=localStorage.getItem('duello-sync-token')||'';const api=async(method,path='/api/profile',data)=>{const r=await fetch(path,{method,headers:{Authorization:'Bearer '+key.value,'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined,cache:'no-store'});const j=await r.json();if(!r.ok)throw Error(j.error||'Errore');return j};const action=(label,fn)=>control(label,'secondary',async()=>{try{await fn()}catch(e){status.textContent=e.message}});sync.append(item('strong','','Profilo remoto · sincronizzazione manuale'),key,action('Crea profilo remoto',async()=>{const r=await api('POST','/api/profile/new');key.value=r.token;localStorage.setItem('duello-sync-token',r.token);localStorage.setItem('duello-sync-revision','0');status.textContent='Profilo creato. Conserva la chiave privata.'}),action('Copia chiave privata',async()=>{if(!key.value)throw Error('Nessuna chiave');await navigator.clipboard.writeText(key.value);status.textContent='Chiave copiata'}),action('Salva sul server',async()=>{const data=syncProfileData();const r=await api('PUT','/api/profile',{revision:Number(localStorage.getItem('duello-sync-revision')||0),data});localStorage.setItem('duello-sync-token',key.value);localStorage.setItem('duello-sync-revision',r.revision);localStorage.setItem('duello-sync-last',new Date().toISOString());localStorage.setItem('duello-sync-baseline',JSON.stringify(data));localStorage.setItem('duello-sync-state','Sincronizzato');status.textContent='Profilo salvato'}),action('Ripristina dal server',async()=>{if(!confirm('Sostituire i dati locali con il profilo remoto?'))return;const r=await api('GET');for(const k of Object.keys(syncProfileData()))if(!(k in r.data))localStorage.removeItem(k);for(const [k,v] of Object.entries(r.data))if(k.startsWith('duello')&&!k.startsWith('duello-sync')&&!k.startsWith('duello-offline'))localStorage.setItem(k,v);localStorage.setItem('duello-sync-token',key.value);localStorage.setItem('duello-sync-revision',r.revision);localStorage.setItem('duello-sync-baseline',syncFingerprint());localStorage.setItem('duello-sync-state','Sincronizzato');location.reload()}));const auto=item('input');auto.type='checkbox';auto.checked=localStorage.getItem('duello-sync-auto')==='yes';const autoLabel=item('label');autoLabel.append(auto,document.createTextNode(' Sincronizza automaticamente le modifiche locali'));auto.addEventListener('change',()=>{localStorage.setItem('duello-sync-auto',auto.checked?'yes':'no');if(auto.checked)autoSyncProfile()});sync.append(autoLabel,item('p','market-source',localStorage.getItem('duello-sync-state')||'Sincronizzazione manuale'),action('Controlla aggiornamenti remoti',async()=>{const r=await api('GET');const rev=Number(localStorage.getItem('duello-sync-revision')||0);status.textContent=r.revision===rev?'Profilo remoto aggiornato':`Versione locale ${rev} · remota ${r.revision}. Esporta un backup prima di ripristinare.`;}),action('Unisci modifiche non in conflitto',async()=>{const r=await api('GET');const local=syncProfileData();const raw=localStorage.getItem('duello-sync-baseline');if(!raw)throw Error('Nessuna base comune: esporta un backup e ripristina il profilo remoto');const base=JSON.parse(raw);const merged={};const conflicts=[];for(const k of new Set([...Object.keys(base),...Object.keys(local),...Object.keys(r.data)])){const a=local[k],b=r.data[k],c=base[k];if(a!==b&&a!==c&&b!==c){const combined=mergeSyncValue(k,a,b,c);if(combined===undefined)conflicts.push(k);else merged[k]=combined;continue}const v=a===c?b:a;if(v!==undefined)merged[k]=v;}if(conflicts.length){const previous=sync.querySelector('.sync-conflicts');previous?.remove();const review=item('div','sync-conflicts');review.append(item('strong','','Risolvi i conflitti'));const choices=new Map();const describe=(v)=>{if(v===undefined)return 'Eliminato';try{const x=JSON.parse(v);if(Array.isArray(x))return x.length+' elementi';if(typeof x==='object'&&x)return Object.keys(x).length+' voci';return String(x).slice(0,120)}catch{return String(v).slice(0,120)}};for(const k of conflicts){const section=item('section','sync-conflict');section.append(item('strong','',k.replace(/^duello[-.]?/,'')));for(const [label,value] of [['Locale',local[k]],['Remoto',r.data[k]]]){const choice=control(label+' · '+describe(value),'secondary',()=>{choices.set(k,value);for(const b of section.querySelectorAll('button'))b.setAttribute('aria-pressed','false');choice.setAttribute('aria-pressed','true')});choice.setAttribute('aria-pressed','false');section.append(choice)}review.append(section)}review.append(action('Applica risoluzione',async()=>{if(choices.size!==conflicts.length)throw Error('Scegli una versione per ogni conflitto');if(syncFingerprint()!==JSON.stringify(local))throw Error('Dati locali cambiati: ripeti il confronto');if(!confirm('Applicare le versioni selezionate?'))return;for(const [k,v] of choices)if(v!==undefined)merged[k]=v;const saved=await api('PUT','/api/profile',{revision:r.revision,data:merged});for(const k of Object.keys(local))if(!(k in merged))localStorage.removeItem(k);for(const [k,v] of Object.entries(merged))localStorage.setItem(k,v);localStorage.setItem('duello-sync-revision',saved.revision);localStorage.setItem('duello-sync-baseline',syncFingerprint());location.reload()}));sync.append(review);status.textContent='Scegli la versione da conservare per ciascun conflitto';return}if(!confirm('Unire le modifiche locali e remote?'))return;const saved=await api('PUT','/api/profile',{revision:r.revision,data:merged});for(const k of Object.keys(local))if(!(k in merged))localStorage.removeItem(k);for(const [k,v] of Object.entries(merged))localStorage.setItem(k,v);localStorage.setItem('duello-sync-revision',saved.revision);localStorage.setItem('duello-sync-baseline',syncFingerprint());localStorage.setItem('duello-sync-state','Sincronizzato');location.reload()}));sync.append(action('Cronologia profilo',async()=>{const r=await api('GET','/api/profile/history');const list=item('div','sync-conflicts');list.append(item('strong','','Ultime 10 versioni'));for(const v of [...r.versions].reverse())list.append(control('Versione '+v.revision+' · '+(v.date?new Date(v.date).toLocaleString('it-IT'):'iniziale'),'secondary',async()=>{try{const current=await api('GET');const old=await api('GET','/api/profile/version?revision='+v.revision);if(!confirm('Ripristinare questa versione? La versione corrente resterà nella cronologia.'))return;const saved=await api('PUT','/api/profile',{revision:current.revision,data:old.data});for(const k of Object.keys(syncProfileData()))if(!(k in old.data))localStorage.removeItem(k);for(const [k,val] of Object.entries(old.data))localStorage.setItem(k,val);localStorage.setItem('duello-sync-revision',saved.revision);localStorage.setItem('duello-sync-baseline',syncFingerprint());location.reload()}catch(e){status.textContent=e.message}}));if(!r.versions.length)list.append(item('p','','Nessuna versione precedente'));sync.querySelector('.sync-history')?.remove();list.classList.add('sync-history');sync.append(list)}));panel.append(item('p','market-source','Profilo salvato su questo dispositivo. Usa Esporta/Importa per trasferirlo su un altro.'));panel.append(control('Installa Duello Teca','secondary',async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null}else status.textContent='Apri il menu del browser e scegli Installa app o Aggiungi alla schermata Home, se disponibile.'}));panel.append(control('Esporta profilo','secondary',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,data:profileBackup()},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='duello-profilo.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}));const input=item('input');input.type='file';input.accept='.json';input.addEventListener('change',async()=>{try{const b=JSON.parse(await input.files[0].text());if(b.version!==1||!b.data)throw Error('Formato non valido');for(const [k,v] of Object.entries(b.data))if(k.startsWith('duello')&&typeof v==='string'&&!k.startsWith('duello-offline')&&!k.startsWith('duello-auth')&&!k.startsWith('duello-sync'))localStorage.setItem(k,v);location.reload()}catch(e){status.textContent=e.message}});panel.append(item('label','','Importa backup'),input);const scope=item('select');scope.append(new Option('Intero catalogo','all'),new Option('Collezioni personali','collections'),new Option('Una o più espansioni','expansion'));for(const g of collections)scope.append(new Option(g.name,'group:'+g.id));const expansionChoice=item('select');expansionChoice.multiple=true;expansionChoice.size=6;expansionChoice.setAttribute('aria-label','Espansioni da scaricare');for(const e of catalog?.expansions||[])expansionChoice.append(new Option(e.name,e.name));expansionChoice.hidden=true;const expansionFilter=item('input');expansionFilter.placeholder='Cerca espansioni';expansionFilter.hidden=true;expansionFilter.addEventListener('input',()=>{const q=expansionFilter.value.toLowerCase();for(const o of expansionChoice.options)o.hidden=!o.selected&&!o.text.toLowerCase().includes(q)});const quality=item('select');quality.append(new Option('Immagini complete + miniature','both'),new Option('Solo immagini complete','full'));const estimate=item('p','market-source');function selectedCards(){if(!catalog)return [];if(scope.value==='all')return catalog.cards;if(scope.value==='expansion'){const names=new Set(Array.from(expansionChoice.selectedOptions,o=>o.value));return catalog.cards.filter(c=>c.editions.some(e=>names.has(e.set)))}const groups=scope.value==='collections'?collections:collections.filter(g=>'group:'+g.id===scope.value);return [...new Set(groups.flatMap(g=>g.cards))].map(id=>catalog.byId.get(String(id))).filter(Boolean)}function selectedUrls(){const cards=selectedCards();const names=new Set(Array.from(expansionChoice.selectedOptions,o=>o.value));const sets=scope.value==='all'?catalog.expansions:scope.value==='expansion'?catalog.expansions.filter(e=>names.has(e.name)):[];return [...new Set([...cards.flatMap(c=>(c.printImages?.length?c.printImages:[c]).flatMap(i=>quality.value==='both'?[i.print,i.thumbnail]:[i.print])),...sets.flatMap(e=>[e.image,window.expansionItalian?.[e.name]?.image,window.expansionProductEvidence?.[e.name]?.image])].filter(Boolean))]}function updateEstimate(){expansionChoice.hidden=expansionFilter.hidden=scope.value!=='expansion';estimate.textContent=selectedCards().length+' carte · '+selectedUrls().length+' risorse immagine previste (dimensioni effettive variabili)'}scope.addEventListener('change',updateEstimate);quality.addEventListener('change',updateEstimate);expansionChoice.addEventListener('change',updateEstimate);panel.append(item('label','','Contenuto offline'),scope,expansionFilter,expansionChoice,item('label','','Qualità archivio'),quality,estimate);panel.append(control('Stima spazio download','secondary',async()=>{try{const urls=selectedUrls();const cache=await caches.open(offlineCacheName);const existing=new Set((await cache.keys()).map(k=>k.url));const pending=urls.filter(u=>!existing.has(u));if(!pending.length){estimate.textContent='Nessuna risorsa mancante';return}const sample=Array.from({length:Math.min(8,pending.length)},(_,i)=>pending[Math.floor(i*pending.length/Math.min(8,pending.length))]);let bytes=0,n=0;for(const u of sample){try{const r=await fetch(u,{method:'HEAD',mode:'cors',signal:AbortSignal.timeout(6000)});if(r.ok){const size=Number(r.headers.get('content-length'));if(size>0){bytes+=size;n++}} }catch{}}if(!n)throw Error('Dimensioni non misurabili: server immagini non accessibile');const mb=bytes/n*pending.length/1048576;const storage=await navigator.storage?.estimate?.();estimate.textContent=`${pending.length} risorse mancanti · circa ${Math.ceil(mb)} MB di dati (campione ${n}/${sample.length}). ${storage?.quota?Math.floor((storage.quota-storage.usage)/1048576)+' MB di quota browser residua.':''} La cache può occupare più spazio.`}catch(e){estimate.textContent=e.message}}));if(typeof preselectedExpansion==='string'){scope.value='expansion';for(const o of expansionChoice.options)o.selected=o.value===preselectedExpansion;}updateEstimate();let paused=false;let damagedUrls=[];const progress=item('progress');progress.max=1;progress.value=0;progress.style.width='100%';const pause=control('Interrompi','secondary',()=>{paused=true;pause.disabled=true});pause.hidden=true;panel.append(progress,pause);const download=control('Scarica / riprendi archivio offline','secondary',async()=>{download.disabled=true;paused=false;pause.hidden=false;pause.disabled=false;try{if(!catalog)throw Error('Catalogo non pronto');if(!navigator.serviceWorker||!window.caches)throw Error('Archivio offline non supportato');await navigator.serviceWorker.ready;await navigator.storage?.persist?.();const cache=await caches.open(offlineCacheName);const priceKey=location.origin+'/yugioh/__duello_prices__';if(!await cache.match(priceKey)&&window.cardmarketSnapshot?.cards)await cache.put(priceKey,new Response(JSON.stringify(window.cardmarketSnapshot),{headers:{'Content-Type':'application/json'}}));const core=[location.origin+'/yugioh/',...Array.from(document.querySelectorAll('script[src],link[rel=stylesheet]'),e=>e.src||e.href),'https://db.ygoprodeck.com/api/v7/cardinfo.php?language=it','https://db.ygoprodeck.com/api/v7/cardsets.php'];for(const u of core){const r=await fetch(u,{cache:'reload'});if(!r.ok)throw Error('Download dati non riuscito');await cache.put(u,r)}const quota=await navigator.storage?.estimate?.();if(quota?.quota&&quota.usage/quota.quota>0.9&&!confirm('Oltre il 90% della quota browser è occupato. Continuare comunque?'))return;const urls=selectedUrls();const fullArchive=scope.value==='all'&&quality.value==='both';let done=0,failed=0;const existing=new Set((await cache.keys()).map(k=>k.url));const pending=urls.filter(u=>!existing.has(u));done=urls.length-pending.length;progress.max=urls.length;progress.value=done;status.textContent=`Già archiviate: ${done}/${urls.length}`;const started=performance.now();let transferred=0;async function fetchImage(u){for(let attempt=0;attempt<3;attempt++){if(paused)throw Error('Pausa');try{let r;try{r=await fetch(u,{mode:'cors',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('HTTP '+r.status)}catch(e){if(e.message.startsWith('HTTP'))throw e;r=await fetch(u,{mode:'no-cors',signal:AbortSignal.timeout(20000)});}if(!r.ok&&r.type!=='opaque')throw Error('HTTP');await cache.put(u,r);return}catch(e){if(attempt===2||/HTTP (404|410)/.test(e.message))throw e;await new Promise(r=>setTimeout(r,700*2**attempt))}}}for(let i=0;i<pending.length;i+=3){if(paused){status.textContent='Download interrotto. Riprendi per continuare.';return;}await Promise.all(pending.slice(i,i+3).map(async u=>{try{if(!await cache.match(u)){await fetchImage(u);transferred++}done++}catch{failed++}}));progress.value=done;const elapsed=Math.max(.1,(performance.now()-started)/1000);const rate=transferred/elapsed;const remaining=rate>0?Math.ceil(Math.max(0,pending.length-i-3)/rate):0;status.textContent=`Immagini: ${done}/${urls.length} · errori ${failed} · ${rate.toFixed(1)} img/s · ${rate>0?'circa '+Math.ceil(remaining/60)+' min rimanenti':'stima in corso'}`;await new Promise(r=>setTimeout(r,150))}if(!failed&&fullArchive)localStorage.setItem('duello-offline-date',new Date().toISOString());status.textContent=`Archivio: ${done}/${urls.length} immagini · ${failed} errori`; }catch(e){status.textContent=e.message}finally{download.disabled=false;pause.hidden=true}});panel.append(download,control('Gestisci spazio immagini','secondary',async()=>{try{const cache=await caches.open(offlineCacheName);const keys=await cache.keys();const thumbs=keys.filter(k=>new URL(k.url).hostname==='images.ygoprodeck.com'&&new URL(k.url).pathname.startsWith('/images/cards_small/'));const info=await navigator.storage?.estimate?.();status.textContent=`${thumbs.length} miniature eliminabili · ${Math.round((info?.usage||0)/1048576)} MB utilizzati`;if(!thumbs.length||!confirm('Eliminare '+thumbs.length+' miniature? Le immagini complete, i prezzi e le collezioni saranno conservati.'))return;let removed=0;for(let i=0;i<thumbs.length;i+=32){const results=await Promise.all(thumbs.slice(i,i+32).map(k=>cache.delete(k)));removed+=results.filter(Boolean).length;}localStorage.removeItem('duello-offline-date');status.textContent=`${removed} miniature eliminate. Immagini complete e dati personali conservati.`}catch(e){status.textContent=e.message}}),control('Protezione archivio locale','secondary',async()=>{try{if(!navigator.storage?.persisted)throw Error('Protezione non supportata dal browser');const before=await navigator.storage.persisted();const granted=before||await navigator.storage.persist();const info=await navigator.storage.estimate();status.textContent=(granted?'Archiviazione persistente concessa':'Archiviazione persistente non concessa dal browser')+` · ${Math.round((info.usage||0)/1048576)} MB utilizzati su ${Math.round((info.quota||0)/1048576)} MB di quota. La cancellazione manuale dei dati resta possibile.`}catch(e){status.textContent=e.message}}),control('Verifica integrità immagini','secondary',async()=>{try{const cache=await caches.open(offlineCacheName);const urls=selectedUrls();let valid=0,missing=0,invalid=0;damagedUrls=[];progress.max=Math.max(1,urls.length);progress.value=0;paused=false;pause.hidden=false;pause.disabled=false;for(let i=0;i<urls.length&&!paused;i+=4){await Promise.all(urls.slice(i,i+4).map(async u=>{if(!await cache.match(u)){missing++;return}try{const img=new Image();img.src=u;await Promise.race([img.decode(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Timeout')),8000))]);if(img.naturalWidth>0)valid++;else{invalid++;damagedUrls.push(u)}}catch{invalid++;damagedUrls.push(u)}}));progress.value=valid+missing+invalid;status.textContent=`Verifica: ${valid} leggibili · ${missing} mancanti · ${invalid} non decodificabili`;}status.textContent+=(paused?' · interrotta':' · completata');}catch(e){status.textContent=e.message}finally{pause.hidden=true}}),control('Ripara immagini danneggiate','secondary',async()=>{try{if(!navigator.onLine)throw Error('Connessione necessaria');if(!damagedUrls.length)throw Error('Esegui prima la verifica: nessuna immagine danneggiata rilevata');const cache=await caches.open(offlineCacheName);let fixed=0;for(const u of damagedUrls){try{const r=await fetch(u,{mode:'no-cors',cache:'reload'});if(!r.ok&&r.type!=='opaque')continue;await cache.put(u,r);const img=new Image();img.src=u;try{await img.decode();if(!img.naturalWidth)throw Error('Immagine non valida');fixed++}catch{await cache.delete(u)}}catch{}}status.textContent=`Riparate ${fixed}/${damagedUrls.length} immagini. Ripeti la verifica.`;}catch(e){status.textContent=e.message}}),control('Libera cache temporanea','secondary',async()=>{try{if(!confirm('Eliminare soltanto la cache temporanea? L’archivio scaricato e il profilo saranno conservati.'))return;await caches.delete('duello-yugioh-runtime-v1');status.textContent='Cache temporanea eliminata; archivio e profilo conservati.'}catch(e){status.textContent=e.message}}),control('Controlla spazio archivio','secondary',async()=>{try{const cache=await caches.open(offlineCacheName);const keys=await cache.keys();let images=0,opaque=0,bytes=0;for(let i=0;i<keys.length;i+=32)await Promise.all(keys.slice(i,i+32).map(async k=>{const r=await cache.match(k);if(!r)return;if(r.type==='opaque'){opaque++;return}if((r.headers.get('content-type')||'').startsWith('image/'))images++;const n=Number(r.headers.get('content-length'));if(n>0)bytes+=n;else bytes+=(await r.blob()).size}));const e=await navigator.storage?.estimate?.();status.textContent=`Archivio: ${keys.length} risorse · ${images} immagini verificabili · ${opaque} risposte opache · ${Math.round(bytes/1048576)} MB misurabili. Spazio browser: ${Math.round((e?.usage||0)/1048576)} MB.`}catch(e){status.textContent=e.message}}),control('Aggiorna catalogo' ,'secondary',async()=>{try{if(!navigator.onLine)throw Error('Connessione necessaria');const cache=await caches.open(offlineCacheName);const urls=['https://db.ygoprodeck.com/api/v7/cardinfo.php?language=it','https://db.ygoprodeck.com/api/v7/cardsets.php'];const responses=await Promise.all(urls.map(u=>fetch(u,{cache:'reload'})));if(responses.some(r=>!r.ok))throw Error('Aggiornamento non riuscito');const data=await responses[0].clone().json();if(!Array.isArray(data.data)||!data.data.length)throw Error('Catalogo vuoto');await Promise.all(urls.map((u,i)=>cache.put(u,responses[i])));localStorage.removeItem('duello-offline-date');status.textContent=`Catalogo aggiornato: ${data.data.length} carte. Ricarica e riprendi archivio per le nuove immagini.`;}catch(e){status.textContent=e.message}}),control('Aggiorna solo prezzi','secondary',async()=>{try{if(!navigator.onLine)throw Error('Connessione necessaria');const url=new URL('catalog.js',location.href);url.searchParams.set('prices',Date.now());const response=await fetch(url,{cache:'reload'});if(!response.ok)throw Error('HTTP '+response.status);const source=await response.text();const match=source.match(/window\.cardmarketSnapshot\s*=\s*(\{[^\n]+\});/);if(!match)throw Error('Snapshot non trovato');const snapshot=JSON.parse(match[1]);if(!snapshot.cards||!Object.keys(snapshot.cards).length)throw Error('Snapshot vuoto');const cache=await caches.open(offlineCacheName);await cache.put(location.origin+'/yugioh/__duello_prices__',new Response(JSON.stringify(snapshot),{headers:{'Content-Type':'application/json'}}));window.cardmarketSnapshot=snapshot;renderMarketStrip();status.textContent='Prezzi aggiornati · '+(snapshot.date||'data non disponibile');}catch(e){status.textContent=e.message}}),control('Verifica archivio' ,'secondary',async()=>{try{const cache=await caches.open(offlineCacheName);const keys=await cache.keys();const saved=new Set(keys.map(k=>k.url));const cards=catalog?.cards||[];const missing=cards.filter(c=>!c.print||!saved.has(c.print));status.textContent=`Carte con immagine archiviata: ${cards.length-missing.length}/${cards.length} · ${keys.length} risorse locali. Verifica presenza, non integrità delle immagini.`}catch(e){status.textContent=e.message}}));navigator.storage?.estimate?.().then(e=>{panel.append(item('p','market-source',`Spazio browser utilizzato: ${Math.round(e.usage/1048576)} MB · quota stimata ${Math.round(e.quota/1048576)} MB`))}).catch(()=>{});organizeOfflinePanel(panel,status,scope,quality,download,progress,pause);openOfflineWindow(panel);}
function openOfflineWindow(content){
  const existing=document.getElementById('offline-window');if(existing){existing.hidden=false;existing.classList.remove('offline-minimized');return}
  const win=item('aside','offline-window');win.id='offline-window';win.setAttribute('aria-label','Profilo e archivio offline');
  const head=item('header','offline-window-head'),title=item('strong','','Archivio e profilo'),min=control('−','secondary',()=>{const collapsed=win.classList.toggle('offline-minimized');min.textContent=collapsed?'+':'−';min.setAttribute('aria-expanded',String(!collapsed))}),close=control('×','secondary',()=>{win.hidden=true});min.setAttribute('aria-label','Minimizza o espandi');min.setAttribute('aria-expanded','true');close.setAttribute('aria-label','Nascondi archivio');head.append(title,min,close);const body=item('div','offline-window-body');body.append(content);win.append(head,body);document.body.append(win);
  let drag=null;const clamp=()=>{const r=win.getBoundingClientRect();win.style.left=Math.max(4,Math.min(innerWidth-r.width-4,r.left))+'px';win.style.top=Math.max(4,Math.min(innerHeight-r.height-4,r.top))+'px';win.style.right='auto'};
  try{const pos=JSON.parse(localStorage.getItem('duello-offline-window-pos'));if(pos&&Number.isFinite(pos.x)&&Number.isFinite(pos.y)){win.style.left=pos.x+'px';win.style.top=pos.y+'px';win.style.right='auto'}}catch{}clamp();
  head.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button'))return;const r=win.getBoundingClientRect();drag={x:e.clientX-r.left,y:e.clientY-r.top};head.setPointerCapture(e.pointerId)});
  head.addEventListener('pointermove',e=>{if(!drag)return;win.style.left=e.clientX-drag.x+'px';win.style.top=e.clientY-drag.y+'px';clamp()});
  const finish=()=>{if(!drag)return;drag=null;const r=win.getBoundingClientRect();localStorage.setItem('duello-offline-window-pos',JSON.stringify({x:r.left,y:r.top}))};head.addEventListener('pointerup',finish);head.addEventListener('pointercancel',finish);window.addEventListener('resize',()=>{if(!win.hidden)clamp()});
}
function organizeOfflinePanel(panel,status,scope,quality,download,progress,pause){
  const nodes=[...panel.children],heading=(title,desc)=>{const s=item('section','offline-section');s.append(item('h3','',title),item('p','offline-hint',desc));return s};
  const backup=heading('Profilo locale','Backup e trasferimento dei tuoi dati personali.');
  const archive=heading('Archivio offline','Scegli quali carte conservare sul dispositivo.');
  const advanced=item('details','offline-advanced');advanced.append(item('summary','','Manutenzione e spazio'));
  const tools=item('div','offline-tools');advanced.append(tools);
  const start=nodes.findIndex(n=>n.textContent==='Contenuto offline'),end=nodes.indexOf(download);
  for(const [i,node] of nodes.entries()){if(node===status)continue;if(i<start)backup.append(node);else if(i<=end)archive.append(node);else tools.append(node)}
  download.className='primary offline-download';download.textContent='Scarica / riprendi';progress.className='offline-progress';pause.classList.add('offline-pause');status.className='offline-status';status.setAttribute('role','status');
  const fields=item('div','offline-fields');for(const select of [scope,quality]){const label=select.previousElementSibling;if(label?.tagName==='LABEL'){const field=item('label','offline-field');field.append(item('span','',label.textContent),select);label.replaceWith(field);fields.append(field)}}archive.insertBefore(fields,archive.querySelector('h3').nextSibling.nextSibling);const estimateButton=[...archive.querySelectorAll('button')].find(b=>b.textContent==='Stima spazio download');if(estimateButton){estimateButton.textContent='Stima spazio';const actions=item('div','offline-download-actions');archive.insertBefore(actions,download);actions.append(download,estimateButton)}
  const profileDetails=item('details','offline-advanced offline-profile-details');profileDetails.append(item('summary','','Profilo locale e backup'),backup);
  const tabs=item('div','offline-section-tabs');const archiveTab=control('Archivio','secondary',()=>switchTab(false)),toolsTab=control('Manutenzione','secondary',()=>switchTab(true));tabs.append(archiveTab,toolsTab);
  function switchTab(maintenance){archive.hidden=maintenance;profileDetails.hidden=maintenance;advanced.hidden=!maintenance;advanced.open=maintenance;archiveTab.setAttribute('aria-pressed',String(!maintenance));toolsTab.setAttribute('aria-pressed',String(maintenance))}
  panel.replaceChildren(tabs,archive,status,profileDetails,advanced);switchTab(false);
}
const offlineIndicator=item('span','offline-indicator','Offline');offlineIndicator.hidden=navigator.onLine;document.querySelector('.viewer-actions').append(offlineIndicator);for(const event of ['online','offline'])window.addEventListener(event,()=>{offlineIndicator.hidden=navigator.onLine});
let syncBusy=false;
const syncFingerprint=()=>JSON.stringify(syncProfileData());
async function autoSyncProfile(){if(syncBusy||!navigator.onLine||localStorage.getItem('duello-sync-auto')!=='yes')return;const token=localStorage.getItem('duello-sync-token');if(!token)return;const data=syncProfileData(),fingerprint=JSON.stringify(data);const baseline=localStorage.getItem('duello-sync-baseline');syncBusy=true;try{if(fingerprint===baseline){const remote=await fetch('/api/profile',{headers:{Authorization:'Bearer '+token},cache:'no-store'});if(!remote.ok)throw Error('HTTP '+remote.status);const j=await remote.json();if(j.revision!==Number(localStorage.getItem('duello-sync-revision')||0)){localStorage.setItem('duello-sync-state','Aggiornamenti remoti disponibili: apri Profilo');document.querySelector('.profile-button')?.classList.add('sync-pending');}return;}const r=await fetch('/api/profile',{method:'PUT',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({revision:Number(localStorage.getItem('duello-sync-revision')||0),data}),cache:'no-store'});if(r.status===409){localStorage.setItem('duello-sync-state','Conflitto: apri Profilo e scegli come risolverlo');return}if(!r.ok)throw Error('HTTP '+r.status);const j=await r.json();localStorage.setItem('duello-sync-revision',j.revision);localStorage.setItem('duello-sync-baseline',fingerprint);localStorage.setItem('duello-sync-state','Sincronizzato');}catch{localStorage.setItem('duello-sync-state','In attesa di connessione')}finally{syncBusy=false}}
// Remote sync is not available on static hosting.
const profileButton=control('Profilo','secondary',showProfile);profileButton.classList.add('profile-button');document.querySelector('.viewer-actions').append(profileButton);
}

if(typeof document!=='undefined')(()=>{const gallery=document.querySelector('#expansion-gallery'),header=document.querySelector('.expansion-header');if(!gallery||!header)return;let scale=Math.max(0.65,Math.min(1.7,Number(localStorage.getItem('duello-expansion-zoom'))||1));const bar=document.createElement('div');bar.className='expansion-density';const minus=document.createElement('button'),plus=document.createElement('button'),value=document.createElement('button');for(const [b,t,a] of [[minus,'−','Riduci confezioni'],[plus,'+','Ingrandisci confezioni'],[value,'100%','Ripristina dimensioni']]){b.type='button';b.textContent=t;b.setAttribute('aria-label',a);bar.append(b)}header.insertBefore(bar,header.lastElementChild);function set(n){const bounds=gallery.getBoundingClientRect(),grid=gallery.querySelector('.expansion-continuous');const anchor=grid?Array.from(grid.children).find(el=>{const r=el.getBoundingClientRect();return r.bottom>bounds.top+12&&r.top<bounds.bottom}):null;const offset=anchor?anchor.getBoundingClientRect().top-bounds.top:0;scale=Math.round(Math.max(.65,Math.min(1.7,n))*100)/100;gallery.style.setProperty('--pack-zoom',scale);if(anchor&&anchor.isConnected){gallery.scrollTop+=anchor.getBoundingClientRect().top-bounds.top-offset;}value.textContent=Math.round(scale*100)+'%';minus.disabled=scale<=.65;plus.disabled=scale>=1.7;localStorage.setItem('duello-expansion-zoom',scale)}minus.onclick=()=>set(scale-.15);plus.onclick=()=>set(scale+.15);value.onclick=()=>set(1);let last=0;gallery.addEventListener('wheel',e=>{if(gallery.dataset.mode!=='grid'||!(e.ctrlKey||e.metaKey))return;e.preventDefault();if(performance.now()-last<90)return;last=performance.now();set(scale+(e.deltaY<0?.1:-.1))},{passive:false});let distance=0,start=1;gallery.addEventListener('touchstart',e=>{if(e.touches.length===2&&gallery.dataset.mode==='grid'){distance=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);start=scale}},{passive:true});gallery.addEventListener('touchmove',e=>{if(distance&&e.touches.length===2){e.preventDefault();set(start*Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY)/distance)}},{passive:false});gallery.addEventListener('touchend',()=>distance=0);gallery.addEventListener('touchcancel',()=>distance=0);set(scale)})();
