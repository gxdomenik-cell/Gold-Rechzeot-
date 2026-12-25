"""Zieht die Kochbuch-Seiten aus dem offiziellen Wikibooks-Abzug (CC BY-SA)."""
import bz2, json, sys, re
from xml.etree.ElementTree import iterparse
quelle, ziel = sys.argv[1:3]
n = 0
with bz2.open(quelle) as f, open(ziel, 'w', encoding='utf8') as aus:
    titel = id_ = text = ns = rev = None; umleitung = False; tiefe = 0
    for ereignis, e in iterparse(f, events=('end',)):
        t = e.tag.rsplit('}', 1)[-1]
        if t == 'title': titel = e.text
        elif t == 'ns': ns = e.text
        elif t == 'id' and id_ is None: id_ = e.text
        elif t == 'redirect': umleitung = True
        elif t == 'text': text = e.text or ''
        elif t == 'page':
            if ns == '0' and not umleitung and titel.startswith('Kochbuch/'):
                aus.write(json.dumps({'id': int(id_), 'titel': titel, 'text': text}, ensure_ascii=False) + '\n'); n += 1
            titel = id_ = text = ns = None; umleitung = False; e.clear()
print(n, 'Seiten')
