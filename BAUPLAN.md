# Bauplan: „Löffelplan“ – kostenloser Wochenplaner für Abendessen

Diese Datei ist der vollständige Auftrag an Claude Code. „Löffelplan“ ist ein Arbeitstitel. Er steht nur an einer Stelle im Code (`src/config/app.ts`), damit er leicht zu ändern ist.

## 1. Auftrag

Baue eine deutschsprachige Web-App, die sich auf dem Handy wie eine App installieren lässt (PWA). Sie plant die Abendessen einer Woche passend zu Budget, Geschmack und Supermarkt und erstellt daraus eine Einkaufsliste mit Preisen und Summe.

Vorbild für den **Funktionsumfang** ist die App „Whipp“. Alles andere ist eigenständig.

- Eigener Name, eigenes Logo, eigenes Design, eigene Texte, eigene Rezepte.
- Keine Bilder, Icons, Rezepte, Texte oder Bildschirmaufbauten aus Whipp übernehmen. Die App nicht dekompilieren und ihre Server nicht abfragen.
- Alle Funktionen sind für alle Nutzer frei. Kein Abo, keine Werbung, kein Tracking.

### So arbeitest du mit mir

- Ich habe keine Programmiererfahrung und arbeite oft am Handy. Erkläre Schritte, die ich selbst machen muss, einzeln, auf Deutsch und ohne Fachwörter.
- Triff technische Entscheidungen selbst und notiere sie in `docs/ENTSCHEIDUNGEN.md`.
- Frag mich nur, wenn du einen Zugang brauchst, etwas Geld kosten würde oder etwas gelöscht würde.
- Baue in den Phasen aus Abschnitt 11. Jede Phase ist ein eigener Workflow. Danach stoppst du und zeigst mir, was ich ausprobieren kann.
- Behaupte nie, etwas funktioniere, wenn du es nicht ausgeführt hast. Nenne offen, was fehlt.

## 2. Kostenregel: 0 Euro

- Nur kostenlose Tarife ohne hinterlegte Kreditkarte. Kein Dienst darf automatisch kostenpflichtig werden.
- Prüfe vor jeder Einbindung die aktuellen Limits auf der Anbieterseite und trage sie mit Datum in `docs/KOSTEN.md` ein.
- Ist ein Limit erreicht, läuft die App eingeschränkt weiter und sagt das verständlich.
- Keine App-Store-Veröffentlichung, denn das Apple-Entwicklerkonto kostet Geld. Die PWA wird über „Zum Home-Bildschirm“ installiert.

## 3. Funktionen

### Muss in Version 1

**Einrichtung (höchstens 2 Minuten)**
- Personenzahl, Wochenbudget in Euro, Supermarkt, Kochtage, erster Tag der Woche
- Ernährung: alles, vegetarisch, vegan, pescetarisch, Low Carb, proteinreich
- Allergien und Unverträglichkeiten, Zutaten, die ich nicht mag
- Küchengeräte: Herd, Ofen, Airfryer, Mikrowelle, Mixer, Slow Cooker
- Prioritäten: günstig, schnell, proteinreich, Wohlfühlessen, abwechslungsreich
- Optional: Ziel für Kalorien und Eiweiß pro Portion

**Wochenplan**
- Plan für alle Kochtage auf Knopfdruck, mit Gesamtpreis und Restbudget
- Gericht tauschen (3 passende Alternativen mit Preisunterschied), Gericht festhalten, Rest neu planen
- Gerichte zwischen Tagen verschieben, auch ohne Ziehen per Menü
- Personenzahl je Gericht ändern
- Kommende Wochen planen, frühere Wochen ansehen und erneut verwenden
- Reste-Modus: einmal kochen, an 2 bis 4 Tagen essen (Meal Prep)

**Vorrat**
- „Habe ich schon“: Zutaten aus Kühlschrank und Schrank eintragen
- Der Plan verwendet sie bevorzugt, die Einkaufsliste zieht sie ab

**Rezepte und Kochmodus**
- Suche, Filter, Favoriten, eigene Notizen
- Zutaten rechnen sich auf die Personenzahl um
- Kalorien, Eiweiß, Kohlenhydrate und Fett pro Portion
- Kochmodus: ein Schritt pro Bildschirm, große Schrift, Timer, Bildschirm bleibt an
- Als gekocht markieren und bewerten; die Bewertung beeinflusst spätere Pläne

**Einkaufsliste**
- Nach Abteilungen sortiert, gleiche Zutaten zusammengefasst, zum Abhaken
- Mengen in echten Packungsgrößen, Rest der Packung wird angezeigt
- Preis pro Position, Summe und Datenstand
- Eine Liste für mehrere Wochen
- Supermarkt wechseln, ohne den Plan zu verlieren
- Eigene Artikel ergänzen; funktioniert offline

### Version 2

- Haushalt: bis zu 4 Personen teilen Plan, Liste und Favoriten in Echtzeit
- Rezeptimport per Link (Abschnitt 6)
- Weitere Ernährungsfilter, z. B. Low FODMAP, nur mit geprüfter Datenquelle
- Kassenbon-Eingabe zur Preiskorrektur

## 4. Technik

| Bereich | Wahl |
|---|---|
| App | React, TypeScript (strict), Vite, PWA mit Service Worker |
| Gestaltung | Tailwind CSS, eigene Design-Tokens |
| Lokale Daten | IndexedDB (z. B. Dexie), App funktioniert zuerst lokal |
| Server | Supabase Free: Datenbank, Login, Edge Functions |
| Hosting | GitHub Pages |
| Preisabruf | Geplante GitHub Actions |
| Tests | Vitest, Playwright |

Wichtige Rahmenbedingungen:

- Supabase Free: 500 MB Datenbank je Projekt, höchstens 2 aktive Projekte, Pause nach etwa einer Woche mit zu wenig Aktivität. Ich nutze Supabase schon für eine andere App. Prüfe zuerst, ob ein Platz frei ist. **Ändere oder lösche nie ein bestehendes Projekt.**
- Row Level Security ist auf jeder Tabelle aktiv. Der Service-Schlüssel liegt nur in GitHub Secrets oder Edge Functions, nie im Browser und nie im Repo.
- Ohne Login und ohne Supabase muss die App lokal nutzbar bleiben.

## 5. Preise

Es gibt in Deutschland keine offizielle, kostenlose Schnittstelle, die alle Supermarktpreise liefert. Baue deshalb ein Schichtensystem. Jeder Preis trägt Quelle, Datum, Markt und Vertrauensstufe.

**Reihenfolge, die erste passende Quelle gewinnt:**

1. **Eigener Preis**: von mir eingetragen oder korrigiert
2. **Aktuelles Angebot** des gewählten Marktes, innerhalb der Gültigkeit
3. **Regulärer Preis** aus einem Händler-Adapter, höchstens 14 Tage alt
4. **Open Prices**: Median der Preise aus Deutschland, höchstens 180 Tage alt
5. **Richtpreis**: eigene gepflegte Tabelle in `data/richtpreise.json`

Schicht 5 deckt **jede** Zutat aus dem Rezeptkatalog ab, damit immer eine Summe möglich ist. In der App heißen die Stufen „dein Preis“, „Angebot“, „Marktpreis“, „Community“ und „geschätzt“. Eine Summe mit geschätzten Anteilen beginnt mit „ca.“.

### Händler-Adapter

Start mit Märkten, die es in Dresden gibt: **Lidl, ALDI Nord, REWE**. Danach Angebote von **Kaufland, PENNY, EDEKA, Netto Marken-Discount**. ALDI Süd nur optional.

Die folgenden Hinweise stammen aus einem fremden Forschungsprojekt (Stand 31.10.2026). Prüfe sie neu:

- **Lidl:** Filialkatalog mit Kategorien, Suche und Preisen erfolgreich getestet
- **ALDI Nord:** Sortimentslisten und Aktionen mit Preisen erfolgreich getestet
- **REWE:** Suche `www.rewe.de/api/stationary-product-search/products?query=…&wwIdent=…`, 12 Treffer je Suchbegriff; Preise unterscheiden sich je Markt
- **Kaufland, PENNY, EDEKA:** Wochenangebote abrufbar, keine vollständigen Normalpreise
- **Netto:** nur Teile der Angebote zuverlässig lesbar

Regeln für jeden Adapter:

- Diese Schnittstellen sind inoffiziell und können jederzeit ausfallen. Technischer Zugriff ist **keine** Erlaubnis zur Datennutzung.
- Prüfe vor dem Einschalten robots.txt und Nutzungsbedingungen. Dokumentiere das Ergebnis in `docs/PREISQUELLEN.md`. Verbietet ein Händler den Abruf, bleibt sein Adapter aus und die unteren Schichten übernehmen.
- Keine Umgehung von Sperren, Captchas, Logins, Zertifikatsprüfungen oder Bot-Schutz. Bei 403 oder 429 abbrechen, nicht ausweichen.
- Nur Zutaten aus dem Katalog abfragen, kein komplettes Sortiment. Höchstens ein Lauf pro Tag, eine Anfrage gleichzeitig, mindestens 3 Sekunden Pause.
- Abgerufene Preise liegen nur in der geschützten Datenbank. Nicht ins öffentliche Repo, nicht als öffentlicher Download.
- Jeder Adapter hat einen eigenen Schalter, gespeicherte Testantworten und eine Plausibilitätsprüfung. Preissprünge über 60 % werden markiert statt übernommen.
- Fällt ein Adapter aus, bleibt der letzte gültige Preis mit Datum sichtbar.

### Produktzuordnung

- Zutaten haben eine feste ID, z. B. `haferflocken_zart`, mit Synonymen, Grundeinheit, Abteilung und typischen Packungsgrößen.
- Ordne Produkte über Suchbegriffe, Ausschlusswörter, Einheit und Packungsgröße zu. „Tomaten“ darf nicht „Tomatenketchup“ treffen.
- Wähle das günstigste passende Produkt nach Grundpreis und tatsächlich nötiger Packungszahl.
- Unsichere Treffer gehen in eine Prüfliste und werden nicht automatisch genutzt.

## 6. Rezepte und Nährwerte

- Erstelle mindestens **120 eigene Abendessen-Rezepte** auf Deutsch, in Paketen zu 20. Ziel danach: 250.
- Nicht aus Webseiten, Büchern oder anderen Apps kopieren oder umformulieren.
- Verteilung: mindestens 40 vegetarisch, davon 20 vegan; 40 proteinreich; 40 bis 25 Minuten; 30 für Meal Prep geeignet. Überschneidungen sind erlaubt.
- Alltagstaugliche Zutaten aus deutschen Supermärkten, möglichst höchstens 10 plus Grundvorrat.
- Jedes Rezept enthält: ID, Titel, Portionen, Zeiten, Geräte, Zutaten-IDs mit Mengen, Schritte mit Timern, Tags, Allergene, Haltbarkeit und Einfrierbarkeit.
- Für Fleisch, Fisch, Ei und Reis korrekte Gar- und Lagerhinweise angeben und gegen offizielle Quellen prüfen (BfR, BZfE).
- Nährwerte **berechnen**, nicht schätzen: über die Zutatenmengen und den Bundeslebensmittelschlüssel 4.0. Prüfe dessen Nutzungsbedingungen und nenne die Quelle in der App.
- Bilder: eigene, einfache SVG-Illustrationen nach Gerichtstyp. Keine fremden Fotos.

**Allergene sind ein harter Filter.** Sie werden aus den Zutaten abgeleitet, nie von einer KI geraten. Ist eine Zutat unklar, wird das Gericht ausgeschlossen. Die App weist darauf hin, dass die Packungsangabe zählt.

**Import per Link (Version 2):** Edge Function liest strukturierte Rezeptdaten (schema.org/Recipe) der Seite. Der Import ist privat, speichert den Link zur Quelle und erscheint nie im gemeinsamen Katalog. Interne Netzwerkadressen sperren, Größe und Zeit begrenzen. Fehlen strukturierte Daten, trage ich die Zutaten selbst ein. Testseite: bluebowlrecipes.com.

## 7. Planungslogik

Die Planung läuft im Browser mit normalem Code. Sie braucht **keine KI** und kostet nichts.

1. **Ausschließen:** Allergene, Ernährungsweise, abgelehnte Zutaten, fehlende Geräte
2. **Bewerten:** Preis, Prioritäten, Bewertungen, Vorrat, gemeinsame Zutaten, Abwechslung, Abstand zur letzten Verwendung
3. **Kombinieren:** Startplan bilden, danach durch Tausche verbessern (Beam Search oder lokale Suche)
4. **Prüfen:** Kosten der gesamten Einkaufsliste in ganzen Packungen, nicht Summe einzelner Portionen

Regeln:

- Das Wochenbudget ist eine harte Grenze. Ist es nicht erreichbar, zeigt die App den günstigsten Plan, den fehlenden Betrag und konkrete Lösungen.
- Dieselbe Hauptzutat höchstens zweimal pro Woche, außer im Reste-Modus.
- Festgehaltene Gerichte bleiben unverändert.
- Mit gleichem Startwert entsteht derselbe Plan, damit er testbar ist.
- Ziel: unter 2 Sekunden auf einem Mittelklasse-Handy.
- Geldbeträge als ganze Cent speichern. Mengen in g, ml oder Stück.

## 8. Datenmodell

- Gemeinsam lesbar: `ingredients`, `ingredient_synonyms`, `recipes`, `recipe_ingredients`, `recipe_steps`
- Nur mit Login lesbar: `stores`, `products`, `prices`, `product_matches`
- Nur für den Haushalt: `households`, `household_members`, `preferences`, `pantry_items`, `meal_plans`, `planned_meals`, `shopping_lists`, `shopping_items`, `favorites`, `ratings`, `notes`, `custom_prices`, `imported_recipes`

Preise als Verlauf speichern, alte Einträge nach 90 Tagen zu Tageswerten verdichten. Mitgliedschaft im Haushalt nur über eine einmalige, ablaufende Einladung. Export und vollständige Löschung der eigenen Daten anbieten.

## 9. Design

Eigenständig, ruhig und appetitlich, mit einer Hand bedienbar.

- **Idee:** ein Küchen-Wochenzettel. Die Woche ist ein senkrechtes Band aus sieben Tagen, das Budget läuft als Kassenbon-Leiste mit.
- **Farben:** Tomatenrot `#D9432F`, Kräutergrün `#2F6B4F`, Senf `#E3A72F`, Papier `#F7F5EF`, Tinte `#1F2421`; dazu ein eigenes dunkles Schema. Kontraste prüfen und bei Bedarf anpassen.
- **Schrift:** charaktervolle Überschriften und gut lesbarer Text aus freien Schriften, lokal eingebunden.
- **Navigation:** Woche, Rezepte, Einkauf, Vorrat, Profil
- **Bewegung:** kurz und zweckmäßig; „Bewegung reduzieren“ wird beachtet.
- **Zugänglichkeit:** WCAG 2.2 AA, Tippflächen mindestens 44 × 44 px, bedienbar mit Screenreader und großer Schrift
- Gestalte auch Lade-, Leer-, Offline- und Fehlerzustände.

## 10. Qualität

Automatisch testen:

- Keine Allergen-Verletzung bei 10.000 zufälligen Profil- und Planvarianten
- Kein Plan über Budget ohne deutlichen Hinweis
- Einheiten, Packungen, Portionen, Vorratsabzug und Summen
- Preis-Reihenfolge, veraltete Preise und ausgefallene Quellen
- Alle Zugriffsregeln: Haushalt A sieht nie Daten von Haushalt B
- Kompletter Ablauf im Handyformat: Einrichtung, Plan, Tausch, Einkauf offline, Kochmodus

Vor jeder Übergabe: Typprüfung, Linting, Tests und Build fehlerfrei; Bildschirmfotos bei 375 px und 430 px Breite selbst ansehen; Repo nach Schlüsseln durchsuchen.

## 11. Phasen

**Phase 0 – Prüfen:** Repo, Supabase-Plätze, Limits, Lizenzen, robots.txt und Preisquellen prüfen. Ergebnis: `docs/PREISQUELLEN.md`, `docs/KOSTEN.md`, kurzer Plan. Noch keine App.

**Phase 1 – Durchstich:** 20 Rezepte, Richtpreise, Einrichtung, Wochenplan, Einkaufsliste, lokal gespeichert, über GitHub Pages auf dem Handy nutzbar.

**Phase 2 – Kernfunktionen:** 120 Rezepte, Nährwerte, Tausch, Vorrat, Kochmodus, Favoriten, Reste-Modus, Offline-Betrieb.

**Phase 3 – Echte Preise:** Preisschichten, Open Prices, erlaubte Händler-Adapter, täglicher Abruf, eigene Preise.

**Phase 4 – Haushalt:** Login, Synchronisierung, Einladungen, Zugriffsregeln.

**Phase 5 – Feinschliff:** Import, Bon-Eingabe, Zugänglichkeit, Geschwindigkeit, Abschlussprüfung.

### Arbeitsteilung in den Workflows

Nutze mehrere Agenten, wo Arbeit unabhängig ist: Rezeptpakete, Händler-Adapter, Oberfläche, Planungslogik und Tests. Lege gemeinsame Datentypen zuerst fest. Zwei Agenten bearbeiten nie gleichzeitig dieselbe Datei. Ein unabhängiger Prüfagent kontrolliert jede Phase gegen diesen Bauplan und versucht, Fehler zu finden. Halte die Zahl der Agenten so klein wie sinnvoll, um mein Nutzungslimit zu schonen.

## 12. Fertig ist die App, wenn

- ich sie auf dem Handy installieren und ohne Anleitung einen Wochenplan erstellen kann
- jeder Preis Herkunft und Datum zeigt
- die Einkaufsliste offline funktioniert
- alle Tests bestehen
- laufende Kosten nachweislich 0 Euro betragen
- `README.md` auf Deutsch erklärt, wie ich die App nutze, ändere und Fehler melde

## 13. Quellen

**Funktionsvorbild**
- https://apps.apple.com/de/app/whipp-essensplaner-rezepte/id6778126199

**Preise**
- Open Prices, Schnittstelle: https://prices.openfoodfacts.org/api/docs
- Open Prices, Daten: https://huggingface.co/datasets/openfoodfacts/open-prices
- Open Prices, Lizenz ODbL, Nennung und Weitergabepflicht beachten: https://wiki.openfoodfacts.org/Prices
- Forschungsprojekt zu deutschen Händlern, nur als Hinweis, keine Lizenz erkennbar, daher keinen Code übernehmen: https://github.com/ecora2003-max/EG-Preisdaten
- ALDI-SÜD-Client, MIT-Lizenz, inoffiziell: https://github.com/ByteSizedMarius/aldiscount

**Produkte und Nährwerte**
- Open Food Facts: https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/
- Bundeslebensmittelschlüssel: https://blsdb.de

**Technik**
- Supabase-Limits: https://supabase.com/pricing
- Claude-Code-Workflows: https://code.claude.com/docs/en/workflows

**Bewusst nicht verwenden**
- TheMealDB: kostenlose Nutzung erlaubt keine Veröffentlichung in App Stores
- Kostenpflichtige Scraper-Dienste

## 14. Start

Lies diese Datei vollständig. Führe jetzt **nur Phase 0** aus. Berichte mir danach auf Deutsch in höchstens 15 Zeilen: Was geht kostenlos, welche Preisquellen sind nutzbar, was brauchst du von mir? Warte dann auf mein „Weiter mit Phase 1“.
