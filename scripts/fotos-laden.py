"""Lädt Fotos aus einer Liste [[schlüssel, adresse], …] in einen Ordner. Eine Anfrage gleichzeitig, mit Pause.
   python3 scripts/fotos-laden.py <liste.json> <Zielordner> <Pause in Sekunden>
Bei 403 oder 429 wird abgebrochen, nicht ausgewichen. Schon geladene Dateien bleiben liegen."""
import hashlib, json, os, subprocess, sys, time
liste, ziel, pause = json.load(open(sys.argv[1], encoding='utf8')), sys.argv[2], float(sys.argv[3]); os.makedirs(ziel, exist_ok=True)
neu = fehler = 0
for schluessel, adresse in liste:
    pfad = os.path.join(ziel, hashlib.sha1(schluessel.encode()).hexdigest()[:16])
    if os.path.exists(pfad): continue
    code = subprocess.run(['curl', '-sS', '-m', '60', '-A', 'rezept-import/1.0', '-o', pfad + '.teil', '-w', '%{http_code}', adresse], capture_output=True, text=True).stdout
    if code in ('403', '429'): print(f'{code} bei {adresse}, abgebrochen, {neu} neu', flush=True); sys.exit(1)
    if code == '200' and os.path.getsize(pfad + '.teil') > 2000: os.rename(pfad + '.teil', pfad); neu += 1; fehler = 0
    else:
        fehler += 1; print('Fehler', code, schluessel, flush=True)
        if fehler > 8: sys.exit('zu viele Fehler')
    if neu % 100 == 0: print(neu, flush=True)
    time.sleep(pause)
print('fertig', neu, flush=True)
