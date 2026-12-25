"""Lädt alle Seiten des Koch-Wikis (CC BY-SA 3.0) über die offizielle Schnittstelle. Eine Anfrage gleichzeitig, mit Pause.
Bei 403 oder 429 wird abgebrochen, nicht ausgewichen."""
import json, os, subprocess, sys, time
ZIEL = sys.argv[1]
aus, stand = os.path.join(ZIEL, 'seiten.jsonl'), os.path.join(ZIEL, 'stand.json')
weiter = json.load(open(stand)) if os.path.exists(stand) else {}
if weiter is None: sys.exit('schon fertig')
fehler = 0
while True:
    p = {'action': 'query', 'format': 'json', 'formatversion': '2', 'maxlag': '5', 'generator': 'allpages', 'gapnamespace': '0',
         'gapfilterredir': 'nonredirects', 'gaplimit': '50', 'prop': 'revisions', 'rvprop': 'ids|content', 'rvslots': 'main', **weiter}
    args = ['curl', '-sS', '-m', '60', '-G', '-A', 'rezept-import/1.0', '-w', '\n%{http_code}', 'https://www.kochwiki.org/w/api.php']
    for k, v in p.items(): args += ['--data-urlencode', f'{k}={v}']
    r = subprocess.run(args, capture_output=True, text=True)
    text, _, code = r.stdout.rpartition('\n')
    if code in ('403', '429'): sys.exit(f'abgelehnt mit {code}, abgebrochen')
    try:
        d = json.loads(text)
        if 'error' in d: raise ValueError(d['error'].get('code'))
    except ValueError as e:
        fehler += 1
        print('Fehler', code, e, r.stderr[:200], flush=True)
        if fehler > 5: sys.exit('zu viele Fehler')
        time.sleep(20); continue
    fehler = 0
    with open(aus, 'a', encoding='utf8') as f:
        for s in d.get('query', {}).get('pages', []):
            if s.get('revisions'):
                rev = s['revisions'][0]
                f.write(json.dumps({'id': s['pageid'], 'titel': s['title'], 'rev': rev['revid'], 'text': rev['slots']['main']['content']}, ensure_ascii=False) + '\n')
    weiter = d.get('continue')
    json.dump(weiter, open(stand, 'w'))
    if not weiter: print('fertig', flush=True); break
    time.sleep(2)
