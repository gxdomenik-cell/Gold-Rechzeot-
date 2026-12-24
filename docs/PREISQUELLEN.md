# Preisquellen

Geprüft am 24.12.2026. Vor dem Einschalten in Phase 3 wird jede Quelle noch einmal geprüft, denn Regeln und Seiten ändern sich.

## Ergebnis

| Quelle | Schicht im Bauplan | Status | Liefert |
|---|---|---|---|
| Eigene Preise | 1 | nutzbar | was du selbst einträgst |
| ALDI Nord | 2 und 3 | **nutzbar mit Vorbehalt** | normales Sortiment (bei Frischware fast nur Aktionspreise) und Angebote |
| Kaufland | 2 | **nutzbar mit Vorbehalt** | nur Wochenangebote |
| PENNY | 2 | **nutzbar mit Vorbehalt** | nur Wochenangebote |
| Open Prices | 4 | **nutzbar**, offene Lizenz | wenige Preise aus Deutschland |
| Richtpreise | 5 | nutzbar | eigene Schätzwerte für jede Zutat |
| Lidl | 2 und 3 | **bleibt aus** | Suche in robots.txt gesperrt, auf den geprüften Seiten keine Lebensmittelpreise |
| REWE | 2 und 3 | **bleibt aus** | Bot-Schutz, Fehler 403 |
| EDEKA | 2 | **bleibt aus** | Zugriff verweigert, Fehler 403 |
| Netto Marken-Discount | 2 | **bleibt aus** | Zugriff verweigert, Fehler 403 |
| ALDI Süd | optional | **bleibt aus** | Zugriff verweigert, Fehler 403 |

**„Mit Vorbehalt“ heißt:** Auf den unten genannten Seiten und in der robots.txt steht kein Verbot. Eine ausdrückliche Erlaubnis gibt es aber auch nicht. Nach § 87b Urheberrechtsgesetz kann auch das wiederholte, systematische Entnehmen kleiner Teile einer Datenbank unzulässig sein, wenn es berechtigte Interessen des Anbieters unzumutbar beeinträchtigt. Das ist keine Rechtsberatung. Ganz sicher wäre nur eine schriftliche Erlaubnis des Händlers.

**Folge für die App:** Für Lidl, REWE, EDEKA und Netto rechnet sie mit deinen eigenen Preisen, Open Prices und Richtpreisen. Eine Summe mit geschätzten Anteilen beginnt mit „ca.“.

## So wurde geprüft

- Je Markt wenige Einzelabrufe: robots.txt, Startseite und, wo erreichbar, Impressum und Preisseiten.
- Abrufe mit ehrlicher Kennung, ohne Browser vorzutäuschen.
- Nach einem 403 gab es je Markt noch einen weiteren Einzelabruf und danach keinen mehr. Umgangen wurde nichts.
- Zusätzlich wurde nach einem maschinenlesbaren Data-Mining-Vorbehalt gesucht (`/.well-known/tdmrep.json`): bei ALDI Nord, Kaufland und Lidl nicht vorhanden, bei PENNY nicht geprüft.
- Die Abrufe kamen von einem Server in den USA. Aus Deutschland kann eine Seite anders antworten.

## Die Quellen im Einzelnen

### ALDI Nord – nutzbar mit Vorbehalt

- robots.txt sperrt nur technische Seiten und Adressen mit `filters` oder `jobId`. `/sortiment/…` und `/angebote.html` sind frei.
- Impressum, Kundeninformationen und die Übersicht „Teilnahmebedingungen & AGB“: kein Satz zu automatischem Abruf oder Data-Mining. Verlinkt sind dort nur Bedingungen für Gewinnspiele und Ladestationen.
- Jede getestete Kategorieseite enthält alle Artikel auf einmal:

| Kategorie | Artikel | dauerhafter Preis | befristete Aktion | mit Grundpreis |
|---|---|---|---|---|
| Milch, Milchgetränke | 33 | 33 | 0 | 33 |
| Nudeln | 18 | 11 | 7 | 18 |
| Frisches Obst und Gemüse | 42 | 3 | 39 | 29 |

- Für Obst und Gemüse gibt es also kaum normale Preise. Dort springen eigene Preise, Open Prices oder Richtpreise ein.
- 13 der Aktionen bei Obst und Gemüse beginnen erst später. Sie dürfen nicht als heutiger Preis zählen.
- `/angebote.html`: Aktionspreise mit altem Preis, Packungsgröße und Grundpreis.
- Abruf in Phase 3: nur Kategorien, in denen Zutaten aus unserem Katalog liegen. Gespeichert werden nur passende Zutaten.

### Kaufland – nur Angebote, mit Vorbehalt

- robots.txt sperrt unter anderem `/angebote/aktuell/uebersicht/detail` und `/sortiment/das-sortiment`. `/angebote/uebersicht.html` ist frei.
- Impressum: kein Verbot. Eine Seite mit Nutzungsbedingungen ist nicht verlinkt.
- Test `/angebote/uebersicht.html`: mehrere hundert Angebote mit Packungsgröße, oft mit Grundpreis, und mit Gültigkeit. Angebote der laufenden und der nächsten Woche stehen gemischt.
- Ein Teil der Preise gilt **nur mit der Kaufland Card XTRA**. Sie werden gekennzeichnet und nicht als normaler Angebotspreis gerechnet.
- Die Filialsuche der Seite ist in robots.txt gesperrt (`/*.klstorefinder*`). Möglicherweise lassen sich deshalb nur die Angebote der Standardfiliale nutzen. Die App muss das dann anzeigen.

### PENNY – nur Angebote, mit Vorbehalt

- robots.txt erlaubt alles. Impressum: kein Verbot.
- Test `/angebote`: 220 Angebote, fast alle mit Packungsgröße, meist mit Grundpreis, alle mit Gültigkeit.
- 48 davon gelten **nur mit der PENNY-App**. Bei 23 steht trotzdem „Angebotspreis“ daran. Entscheidend ist der Zusatz „Nur mit App“. Diese Preise werden gekennzeichnet und nicht als normaler Angebotspreis gerechnet.

### Lidl – bleibt aus

- robots.txt sperrt die Suche (`*search?q=*`) sowie Adressen mit `offset=`, `id=`, `sort=` und `pageId=`.
- Die Kategorie „Essen & Trinken“ leitete auf eine Weihnachtsseite des Onlineshops um. Die Seite „Rund um die Filiale“ enthält keine Lebensmittelpreise.
- Der im Bauplan erwähnte Filialkatalog mit Suche wurde deshalb nicht abgerufen.
- Die Prospektseiten sind nicht gesperrt, wurden aber noch nicht geprüft. Phase 3 holt das nach.

### REWE – bleibt aus

- Startseite: Fehler 403 mit Prüfseite gegen Bots (Cloudflare).
- robots.txt nennt die im Bauplan erwähnte Such-Adresse nicht als gesperrt. Wegen des Bot-Schutzes wurde sie trotzdem nicht aufgerufen.
- Nutzungsbedingungen der Website: nicht lesbar, also ungeprüft.

### EDEKA, Netto Marken-Discount, ALDI Süd – bleiben aus

- Alle drei Startseiten antworten mit „Access Denied“ (403). Bei EDEKA und Netto gilt das sogar für die robots.txt.

### Open Prices – nutzbar

- Offizieller Export: `https://prices.openfoodfacts.org/data/prices.jsonl.gz`, 24 MB, Stand 23.12.2026.
- robots.txt sperrt `/api/` und verlangt 10 Sekunden Pause. Wir nutzen deshalb nur den Export, höchstens einmal pro Woche. Ehrlichkeitshalber: Die technische Beschreibung unter `/api/schema` wurde einmal geladen, bevor diese Regel gelesen war. Preise wurden dort nicht abgefragt.
- Lizenz ODbL: Quelle nennen. Eine öffentlich genutzte, bearbeitete Fassung muss unter derselben Lizenz angeboten werden. Diese Preise bekommen darum eine eigene Tabelle und werden nicht mit Händlerpreisen vermischt.
- Der Export enthält Nutzernamen und Belegangaben. Die übernehmen wir nicht.

| Auswertung des Exports | Anzahl |
|---|---|
| Preise weltweit | 360.809 |
| davon Deutschland | 18.583 |
| davon höchstens 180 Tage alt | 4.220 |
| verschiedene Barcodes darin | 3.345 |
| lose Ware wie Obst und Gemüse darin | 155 |
| aus Dresden darin | 3 |

Meist gibt es nur einen einzigen Preis je Produkt. Open Prices ist also eine Ergänzung und keine tragende Quelle.

Für Phase 3 wichtig:

- 843 der 4.220 Preise sind Rabattpreise. Sie und doppelte Einträge zählen nicht in den Median.
- Packungsgrößen stehen nicht im Preis-Export. Sie kommen aus dem Export `products.jsonl.gz` oder fehlen.
- „Netto“, „Netto City“ und „Netto Marken-Discount“ sind getrennt eingetragen. Die Zuordnung muss geprüft werden, denn dahinter stehen verschiedene Händler.

### Richtpreise – nutzbar

- Eigene Tabelle `data/richtpreise.json`, in der App immer als „geschätzt“ gekennzeichnet.
- Die Werte werden von Hand geschätzt und nicht aus Händlerseiten kopiert, weil die Datei öffentlich im Repo liegt.

## Regeln für Phase 3

- Das Repo ist öffentlich, damit auch die Protokolle der GitHub Actions. Abrufe schreiben deshalb nie Preise ins Protokoll und legen keine Dateien dort ab.
- Gespeicherte Testantworten werden mit erfundenen Artikeln und Preisen nachgebaut.
- Händlerpreise liegen nur in der geschützten Datenbank und sind nur mit Login lesbar.

## Quellen

- robots.txt: [Lidl](https://www.lidl.de/robots.txt), [ALDI Nord](https://www.aldi-nord.de/robots.txt), [REWE](https://www.rewe.de/robots.txt), [Kaufland](https://filiale.kaufland.de/robots.txt), [PENNY](https://www.penny.de/robots.txt), [ALDI Süd](https://www.aldi-sued.de/robots.txt), [Open Prices](https://prices.openfoodfacts.org/robots.txt)
- [Open Prices: Wege zu den Daten](https://openfoodfacts.github.io/open-prices/guides/data/)
- [Open Food Facts: Daten und ODbL](https://world.openfoodfacts.org/data)
- [§ 87b UrhG](https://www.gesetze-im-internet.de/urhg/__87b.html), [§ 44b UrhG](https://www.gesetze-im-internet.de/urhg/__44b.html) (nur über Suchergebnisse gelesen)
