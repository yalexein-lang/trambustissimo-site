import collections, json, pathlib, urllib.request, datetime, math

root = pathlib.Path(__file__).resolve().parents[2]
file = root / 'yugioh/catalog.js'
base = 'https://downloads.s3.cardmarket.com/productCatalog/'
def fetch(path):
    with urllib.request.urlopen(base + path, timeout=90) as response:
        return json.load(response)
products = fetch('productList/products_singles_3.json')
guide = fetch('priceGuide/price_guide_3.json')
day = datetime.date.fromisoformat(guide['createdAt'][:10])
prices = {x['idProduct']: x for x in guide['priceGuides']}
groups = collections.defaultdict(list)
def positive(v):
    return isinstance(v, (int, float)) and math.isfinite(v) and v > 0
for p in products['products']:
    q = prices.get(p['idProduct'])
    if q and positive(q.get('trend')):
        groups[p['name'].lower().strip()].append(q)
cards = {k: [min((q['low'] for q in v if positive(q.get('low'))), default=None), min(q['trend'] for q in v), max(q['trend'] for q in v), len(v)] for k, v in groups.items()}
if len(cards) < 10000:
    raise ValueError('Incomplete price guide')
source = file.read_text()
marker = '\nwindow.cardmarketSnapshot='
start = source.index(marker) + len(marker)
end = source.find('\n', start)
if end < 0: end = len(source)
old = json.loads(source[start:end].strip().rstrip(';'))
if day < datetime.date.fromisoformat(old['date'][:10]):
    raise ValueError('Price guide older than published snapshot')
history = {}
cutoff = day - datetime.timedelta(days=29)
for k in set(cards) | set(old.get('history', {})):
    series = {d: v for d, v in old.get('history', {}).get(k, []) if d >= cutoff.isoformat()}
    if k in cards: series[day.isoformat()] = cards[k][1]
    if series: history[k] = sorted(series.items())
payload = {'date': guide['createdAt'], 'cards': dict(sorted(cards.items())), 'history': dict(sorted(history.items()))}
if payload == old: print('Already current')
else:
    file.write_text(source[:start] + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';' + source[end:])
    print(day, len(cards), 'quoted card names')
