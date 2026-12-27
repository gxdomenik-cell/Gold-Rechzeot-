"""Schneidet die geladenen Fotos zu und schreibt data/fotos.json.
   python3 -I scripts/fotos-bauen.py <Datenordner>
Braucht <Datenordner>/fotos/zuordnung.json und die Originale in <Datenordner>/fotos/roh/."""
import hashlib, json, os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageOps

ORDNER = os.path.join(sys.argv[1], 'fotos')
ZIEL = 'public/fotos'
BREITE, HOEHE = 560, 420
name = lambda k: hashlib.sha1(k.encode()).hexdigest()

def baue(k):
    quelle, ziel = f'{ORDNER}/roh/{name(k)[:16]}', f'{ZIEL}/{name(k)[:10]}.webp'
    if not os.path.exists(quelle): return k, 'fehlt'
    if os.path.exists(ziel): return k, None
    try:
        bild = ImageOps.exif_transpose(Image.open(quelle)).convert('RGB')
    except Exception as e:  # kaputte Datei: Das Rezept bekommt dann ein anderes Foto.
        return k, type(e).__name__
    # Kleine Bilder werden nicht aufgeblasen. Bei Hochformat liegt das Gericht meist etwas unter der Mitte.
    f = min(1, bild.width / BREITE, bild.height / HOEHE)
    ImageOps.fit(bild, (round(BREITE * f), round(HOEHE * f)), Image.LANCZOS, centering=(0.5, 0.55)).save(ziel, 'WEBP', quality=58, method=6)
    return k, None

if __name__ == '__main__':
    z = json.load(open(f'{ORDNER}/zuordnung.json'))
    os.makedirs(ZIEL, exist_ok=True)
    with ProcessPoolExecutor(4) as pool: ergebnis = dict(pool.map(baue, z['fotos'], chunksize=16))
    probleme = {k: v for k, v in ergebnis.items() if v}
    fotos, nummer = [], {}
    for k, f in z['fotos'].items():
        if k in probleme: continue
        nummer[k] = len(fotos) + 1
        fotos.append([name(k)[:10], f['zeigt'], f['urheber'], f['lizenz'], f['seite']])
    # Negativ heißt: Das Foto zeigt ein ähnliches Gericht.
    rezepte = {r: nummer[x[0]] * (1 if x[1] else -1) for r, x in z['rezepte'].items() if x[0] in nummer}
    with open('data/fotos.json', 'w') as f:
        f.write('{"fotos":[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in fotos) + '\n],"rezepte":' + json.dumps(rezepte, separators=(',', ':')) + '}\n')
    with open('public/fotos-lizenz.txt', 'w') as f:
        f.write('Fotos im Ordner „fotos“\n\nJedes Foto wurde zugeschnitten und verkleinert. Es steht weiter unter der Lizenz des Originals.\n'
                'CC BY-SA 3.0: https://creativecommons.org/licenses/by-sa/3.0/deed.de\nCC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/deed.de\n\n'
                'Datei | zeigt | Urheber | Lizenz | Seite des Originals\n\n' + ''.join(f'{x[0]}.webp | {x[1]} | {x[2]} | {x[3]} | {x[4]}\n' for x in fotos))
    gebraucht = {f'{x[0]}.webp' for x in fotos}
    for d in os.listdir(ZIEL):
        if d not in gebraucht: os.remove(f'{ZIEL}/{d}')
    print(len(fotos), 'Fotos,', sum(v > 0 for v in rezepte.values()), 'Rezepte mit eigenem Foto,', sum(v < 0 for v in rezepte.values()), 'mit Beispielfoto,', len(z['rezepte']) - len(rezepte), 'ohne,',
          round(sum(os.path.getsize(f'{ZIEL}/{d}') for d in gebraucht) / 1e6, 1), 'MB,', 'Probleme:', probleme if len(probleme) < 30 else len(probleme))
