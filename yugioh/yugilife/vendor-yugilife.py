#!/usr/bin/env python3
"""Import the pinned Yugilife Pages build without recompiling Rust or installing Node packages."""

from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
from time import sleep
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
from xml.etree import ElementTree


COMMIT = '0f74647e0c838fdb2407235842baeabf5dc30a34'
UPSTREAM = 'https://alixsep.github.io/yugilife/'
SOURCE = f'https://raw.githubusercontent.com/alixsep/yugilife/{COMMIT}/'
PUBLIC_PATH = '/yugioh/yugilife/'
ENTRY = 'assets/index-RGsWxLOk.js'
BUILDER = 'assets/build-DqY_TcyF.js'
ASSET = re.compile(r'(?:assets/|\./)([\w](?:[\w.-]|%20)*-[\w-]{8}\.(?:js|css|wasm|bin|avif|gif|jpe?g|png|svg|webp|woff2?|ttf|otf))\b')
ABSOLUTE_PATH = re.compile(r'(?<=[`"\'(])/yugilife/')
TEXT_EXTENSIONS = {'.css', '.js', '.html', '.webmanifest'}
# The bundled template manifest uses these logical identifiers before mapping them to hashed URLs.
LOGICAL_ASSETS = {'assets/full-art-coverage.svg'} | {
    f'assets/link-arrow-{mode}-top-left.webp' for mode in ('active', 'inactive', 'shadow')
}
MAX_FILE_BYTES = 90 * 1024 * 1024
MAX_TOTAL_BYTES = 140 * 1024 * 1024


def get(url):
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers={'User-Agent': 'Duello-Teca/Yugilife'}), timeout=20) as response:
                if urlsplit(response.url).netloc != urlsplit(url).netloc:
                    raise ValueError(f'Unexpected host for {url}')
                payload = response.read(MAX_FILE_BYTES + 1)
                if not payload or len(payload) > MAX_FILE_BYTES:
                    raise ValueError(f'Invalid response size for {url}')
                return payload
        except OSError as error:
            if attempt == 2:
                raise RuntimeError(f'Could not import {url}: {error}') from error
            sleep(1 + attempt)


def assets(content):
    return {f'assets/{name}' for name in ASSET.findall(content.decode())} - LOGICAL_ASSETS


def rewrite_asset_paths(text):
    text = ABSOLUTE_PATH.sub(PUBLIC_PATH, text)
    return ASSET.sub(lambda match: match.group().replace('%20', '_'), text)


def replace_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f'The pinned bundle no longer matches: {old}')
    return text.replace(old, new, 1)


def patch_builder(text):
    # Equivalent change in apps/yugilife/src/pages/build/page/use-card-export.ts:
    # capture the current document's ordinary outlined SVG export for a request from Duello Teca.
    # Im is useCardExport, and O is downloadExport in this pinned Pages build.
    text = replace_once(text, 'async function O(){if(s){p(!0),l(void 0);try{let{layers:n,',
                        'async function O(printRequest){if(s){p(!0),l(void 0);try{let{layers:n,')
    text = replace_once(text, 'if(u===`svg`){let e=await zt(d,{...l,title:r});t(new Blob([e],{type:`image/svg+xml`}),`${E}.svg`);return}',
                        'if(printRequest===true||u===`svg`){let e=await zt(d,{...l,title:r});let blob=new Blob([e],{type:`image/svg+xml`});if(printRequest===true)window.DuelloYugilife.sendCard(blob,`${E}.svg`,o.dimensions);else t(blob,`${E}.svg`);return}')
    text = replace_once(text, '}catch(e){l(K(e))}finally{p(!1)}}}async function k(e){',
                        '}catch(e){l(K(e));if(printRequest===true)window.DuelloYugilife.sendError(K(e))}finally{p(!1)}}}async function k(e){')
    return replace_once(text, 'return{documentTransferBusy:w,documentTransferError:S,downloadExport:O,',
                        '(0,Q.useEffect)(()=>window.DuelloYugilife?.connect(s&&!f?()=>O(true):null));return{documentTransferBusy:w,documentTransferError:S,downloadExport:O,')


def discover_pages():
    sitemap = ElementTree.fromstring(get(UPSTREAM + 'sitemap.xml'))
    return {url.text.removeprefix(UPSTREAM) + 'index.html' for url in sitemap.findall('.//{*}loc')
            if url.text and url.text.startswith(UPSTREAM)} | {
        'index.html', 'build/index.html', 'inventory/index.html', '404.html',
    }


def rewrite_page(text, name):
    if f'/{ENTRY}"' not in text:
        raise ValueError(f'Unexpected entry module in {name}')
    return text.replace('</head>', f'    <script defer src="{PUBLIC_PATH}duello-bridge.js"></script>\n  </head>')


def patch_worker(text):
    text = text.replace('yugilife-sw-', 'duello-yugilife-sw-')
    text = re.sub(r'(const build = "[a-f0-9]+)"', r'\1-duello-2"', text)
    return replace_once(text,
                        'const response = await fetch(request.url, { cache: "no-cache", credentials: "same-origin" })',
                        '''const buildPage = new URL("build/", scope)
    const url = new URL(request.url)
    const savedCardPath = url.pathname.startsWith(buildPage.pathname) &&
      /^[0-9a-f-]{36}\\/?$/i.test(url.pathname.slice(buildPage.pathname.length))
    const resource = savedCardPath ? buildPage.href : request.url
    const response = await fetch(resource, { cache: "no-cache", credentials: "same-origin" })''')


def prepare(destination):
    if destination.exists():
        raise ValueError(f'Choose a new destination: {destination}')
    pages = discover_pages()
    manifest_path = 'card-catalog/manifest.json'
    manifest = json.loads(get(UPSTREAM + manifest_path))
    catalog_name = manifest['catalog']['file']
    if not re.fullmatch(r'catalog-[0-9a-f]{16}\.bin', catalog_name):
        raise ValueError('Unexpected catalog filename')
    catalog_path = 'card-catalog/' + catalog_name
    pending = pages | {ENTRY, BUILDER, manifest_path, catalog_path, 'sw.js', 'manifest.webmanifest',
                       'favicon.ico', 'yugilife-logo.svg', 'apple-touch-icon.png', 'icon-192.png',
                       'icon-512.png', 'icon-maskable-512.png', 'social-card.jpg'}
    destination.mkdir(parents=True)
    imported = {}
    total = 0
    with ThreadPoolExecutor(max_workers=5) as pool:
        while pending:
            batch = sorted(pending)
            pending.clear()
            for name, payload in zip(batch, pool.map(lambda name: get(UPSTREAM + name), batch)):
                total += len(payload)
                if total > MAX_TOTAL_BYTES or len(imported) > 1024:
                    raise ValueError('The Yugilife build exceeded its size limit')
                digest = sha256(payload).hexdigest()
                imported[name] = digest
                if name == catalog_path and digest != manifest['catalog']['artifactSha256']:
                    raise ValueError('The published catalog does not match its checksum')
                target = destination / name.replace('%20', '_')
                if target.suffix in TEXT_EXTENSIONS:
                    pending.update(assets(payload))
                    text = rewrite_asset_paths(payload.decode())
                    if name in pages:
                        text = rewrite_page(text, name)
                    if name == BUILDER:
                        text = patch_builder(text)
                    if name == 'sw.js':
                        text = patch_worker(text)
                    payload = text.encode()
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(payload)
            pending.difference_update(imported)
            print(f'Yugilife · {len(imported)} file · {total / 1024**2:.1f} MiB', flush=True)
    for name in ('apps/yugilife/LICENSE', 'packages/yugilife-core/LICENSE', 'packages/yugilife-templates/LICENSE'):
        target = destination / ('LICENSE-' + name.split('/')[-2] + '.txt')
        target.write_bytes(get(SOURCE + name))
    (destination / 'upstream.json').write_text(json.dumps({
        'source': 'https://github.com/alixsep/yugilife/tree/' + COMMIT,
        'commit': COMMIT,
        'originalFilesSha256': imported,
    }, indent=2) + '\n')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('usage: vendor-yugilife.py DESTINATION')
    prepare(Path(sys.argv[1]).resolve())
