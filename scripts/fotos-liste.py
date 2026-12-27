"""Sucht zu jedem übernommenen Rezept das eigene Foto seiner Quelle, samt Urheber und Lizenz.
   python3 scripts/fotos-liste.py <Datenordner>   →  <Datenordner>/fotos/eigene.json, dateien.jsonl
Nur die offiziellen Schnittstellen, eine Anfrage gleichzeitig, mit Pause. Bei 403 oder 429 wird abgebrochen."""
import json, os, re, subprocess, sys, time
DATEN = sys.argv[1]; AUS = os.path.join(DATEN, 'fotos'); os.makedirs(AUS, exist_ok=True)
index = json.load(open('public/rezepte/index.json', encoding='utf8'))
REZEPTE = {r[0] for r in index['rezepte']}
QUELLEN = {'kw': ('kochwiki', 'https://www.kochwiki.org/w/api.php'), 'wb': ('wikibooks', 'https://de.wikibooks.org/w/api.php')}
VERWEIS = re.compile(r'(?:\[\[|^|=|\|)\s*(?:Datei|Bild|File|Image)\s*:\s*([^|\]\n{}]+)', re.I | re.M)
KEIN = re.compile(r'kein[ _](passendes[ _])?bild|^\dv\d|symbol|icon|logo|flag|button|pfeil|stern|smiley|wappen|commons|wiki|karte|\.svg$', re.I)
def namen(text):
    feld = re.search(r'^\s*\|?\s*(?:Bild|Foto)\s*=\s*([^|\n]*)', text, re.I | re.M)
    # Das Titelbild zählt. Nur wenn es fehlt, kommen Bilder aus dem Text in Frage.
    alle = ([feld.group(1)] if feld else []) + VERWEIS.findall(text)
    for n in alle:
        n = re.sub(r'^\s*(?:Datei|Bild|File|Image)\s*:', '', n.replace('_', ' '), flags=re.I).strip()
        if re.search(r'\.(jpe?g|png|webp)$', n, re.I) and not KEIN.search(n): yield n[0].upper() + n[1:]
def frage(api, p):
    args = ['curl', '-sS', '-m', '60', '-G', '-A', 'rezept-import/1.0', '-w', '\n%{http_code}', api]
    for k, v in p.items(): args += ['--data-urlencode', f'{k}={v}']
    text, _, code = subprocess.run(args, capture_output=True, text=True).stdout.rpartition('\n')
    if code != '200': sys.exit(f'{api}: {code}, abgebrochen')
    return json.loads(text)
eigene, dateien = {}, {}
ZWISCHEN = os.path.join(AUS, 'dateien.jsonl')
if os.path.exists(ZWISCHEN): dateien = dict(json.loads(z) for z in open(ZWISCHEN, encoding='utf8'))
for kuerzel, (ordner, api) in QUELLEN.items():
    gesucht = []
    for zeile in open(os.path.join(DATEN, ordner, 'seiten.jsonl'), encoding='utf8'):
        s = json.loads(zeile); i = f"{kuerzel}-{s['id']}"
        if i not in REZEPTE: continue
        n = list(dict.fromkeys(namen(s['text'])))
        if n: eigene[i] = f'{kuerzel}:{n[0]}'; gesucht.append(n[0])
    json.dump(eigene, open(os.path.join(AUS, 'eigene.json'), 'w'), ensure_ascii=False)
    if '--nur-zuordnen' in sys.argv: continue
    gesucht = [x for x in dict.fromkeys(gesucht) if f'{kuerzel}:{x}' not in dateien]; print(kuerzel, len(gesucht), 'Bilder', flush=True)
    for a in range(0, len(gesucht), 40):
        teil = gesucht[a:a + 40]
        q = frage(api, {'action': 'query', 'format': 'json', 'formatversion': '2', 'maxlag': '5', 'titles': '|'.join('Datei:' + x for x in teil), 'redirects': '1',
                        'prop': 'imageinfo|revisions', 'iiprop': 'url|size|mime|user|extmetadata', 'iiurlwidth': '640', 'rvprop': 'content', 'rvslots': 'main'})['query']
        zu = {x['from']: x['to'] for x in q.get('normalized', []) + q.get('redirects', [])}
        seiten = {p['title']: p for p in q['pages']}
        for x in teil:
            t = 'Datei:' + x
            for _ in range(3): t = zu.get(t, t)
            p = seiten.get(t, {}); b = (p.get('imageinfo') or [None])[0]
            if not b: continue
            dateien[f'{kuerzel}:{x}'] = {'titel': t, 'url': b.get('thumburl') or b['url'], 'seite': b['descriptionurl'], 'b': b['width'], 'h': b['height'], 'mime': b['mime'], 'user': b.get('user'), 'ort': p.get('imagerepository'),
                                         'meta': {k: v.get('value') for k, v in b.get('extmetadata', {}).items() if k in ('Artist', 'LicenseShortName', 'ImageDescription', 'Credit')},
                                         'text': (p.get('revisions') or [{'slots': {'main': {'content': ''}}}])[0]['slots']['main']['content'][:3000]}
            with open(ZWISCHEN, 'a', encoding='utf8') as f: f.write(json.dumps([f'{kuerzel}:{x}', dateien[f'{kuerzel}:{x}']], ensure_ascii=False) + '\n')
        print(kuerzel, a + len(teil), len(dateien), flush=True); time.sleep(1.5)
print('Rezepte mit Bild', len(eigene), 'Dateien', len(dateien))
