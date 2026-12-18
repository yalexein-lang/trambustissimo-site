import subprocess, urllib.parse, json, os
from pathlib import Path
p=Path(__file__).resolve().parent.parent/'tournaments-data.json'
data={x['deckNum']:x for x in json.loads(p.read_text())}
formats=['Tournament Meta Decks','Tournament Meta Decks (Genesys)','Tournament Meta Decks (Genesys OCG)','Tournament Meta Decks OCG','Tournament Meta Decks OCG (Asian-English)','Tournament Meta Decks OCG (China)','Tournament Meta Decks Worlds']
pages=int(os.getenv('TOURNAMENT_PAGES','5'))
for f in formats:
 n=0
 for offset in range(0,pages*20,20):
  url='https://ygoprodeck.com/api/decks/getDecks.php?'+urllib.parse.urlencode({'format':f,'offset':offset},quote_via=urllib.parse.quote)
  try:
   rows=json.loads(subprocess.check_output(['curl','-fLsS','--max-time','20',url]))
   if not isinstance(rows,list) or not rows:break
   for x in rows:
    if not x.get('tournamentName') or not x.get('tournamentPlacement'):continue
    y={k:x.get(k) for k in ['deckNum','deck_name','format','pretty_url','tournamentName','tournamentPlayerName','tournamentPlacement','tournamentPlayerCount','submit_date']}
    for k in ['main_deck','extra_deck','side_deck']:
     v=x.get(k);y[k]=json.loads(v) if isinstance(v,str) else v or []
    if not y['main_deck']:continue
    n+=x['deckNum'] not in data
    data[x['deckNum']]=y
  except Exception as e:print(f,offset,e);break
 print(f,n,flush=True)
tmp=p.with_suffix('.tmp');tmp.write_text(json.dumps(sorted(data.values(),key=lambda x:x['deckNum'],reverse=True),ensure_ascii=False,separators=(',',':')));tmp.replace(p)
