# Löffelplan

Plant deine Abendessen für eine Woche, bleibt im Budget und schreibt die Einkaufsliste. Kostenlos, ohne Konto, ohne Werbung und ohne Tracking. „Löffelplan“ ist ein Arbeitstitel.

**Stand: Version 0.3.** 11.775 Rezepte aus dem Koch-Wiki und dem Wikibooks-Kochbuch, davon 728 geprüfte Abendessen für den automatischen Wochenplan. Alle Preise sind geschätzt. Was noch kommt, steht in [docs/PLAN.md](docs/PLAN.md).

## App benutzen

Die Adresse lautet `https://gxdomenik-cell.github.io/NAME-DES-REPOS/`.

**Auf dem iPhone installieren:** Adresse in Safari öffnen, unten auf „Teilen“ tippen, dann „Zum Home-Bildschirm“. Öffne die App danach von dort und richte sie erst dann ein. Was du in Safari eingibst, fehlt sonst in der App.

**Auf Android installieren:** Adresse in Chrome öffnen, oben auf die drei Punkte tippen, dann „App installieren“ oder „Zum Startbildschirm hinzufügen“.

1. Beim ersten Start tippst du auf „Los geht’s“ und beantwortest acht kurze Fragen, eine pro Seite. Zum Schluss tippst du auf „Woche planen“.
2. Unter **Woche** steht dein Plan. Die zwei Pfeile an einem Gericht zeigen fünf andere Gerichte mit Preisunterschied. Dort kannst du auch selbst suchen, verschieben, festhalten oder die Personenzahl ändern. Der runde Knopf unten links plant neu und ersetzt alles, was nicht festgehalten ist. Das lässt sich rückgängig machen. Der Kalender oben rechts zeigt alle Wochen.
3. Unter **Rezepte** durchsuchst du die ganze Sammlung. Mit dem Herz merkst du dir Favoriten, sie kommen öfter in den Plan.
4. **Kochen** führt dich Schritt für Schritt mit großer Schrift und Timer durchs Rezept. Verlässt du es zwischendurch, geht es später beim selben Schritt weiter. Der Timer klingelt nur, solange die Ansicht offen ist.
5. Unter **Einkauf** hakst du ab. Das klappt auch ohne Internet. Fehlt dir Öl oder ein Gewürz, tippe unten auf „Fehlt“. „Liste teilen“ verschickt, was noch offen ist.

### Gut zu wissen

- **Preise:** Alle Preise sind eigene Schätzungen und für jeden Markt gleich. An der Kasse kann es mehr oder weniger werden.
- **Preis pro Portion:** Er zählt nur, was in den Topf kommt. Die Summe der Woche zählt ganze Packungen und ist deshalb höher.
- **Rezepte:** Sie stammen von Freiwilligen und sind nicht nachgekocht. Jedes Rezept nennt seine Quelle.
- **Fotos:** Steht „Beispielfoto“ am Bild, zeigt es ein ähnliches Gericht. Im Rezept steht, welches. Alle anderen Fotos gehören zum Rezept.
- **Küche:** Im Profil unter „Küche und Vorlieben“ wählst du deine Geräte. Die App plant nur, was damit geht. Lässt sich etwas ersetzen, etwa ein Wok durch eine Pfanne, zählt es als vorhanden. Im Rezept steht unter „Das brauchst du“, was fehlt.
- **Nur geprüfte Gerichte landen von allein im Plan.** Kennt die App eine Zutat nicht, steht das im Rezept. Du kannst es trotzdem selbst einplanen. Diese Zutat steht dann ohne Preis auf der Einkaufsliste und fehlt in der Summe.
- **Allergien:** Die App schließt Gerichte mit den gewählten Allergenen aus, ebenso alle Gerichte mit ungeprüften Zutaten. Verbindlich ist immer die Packung. Spuren kennt die App nicht.
- **Daten:** Alles liegt nur auf deinem Gerät. Löschst du die Browserdaten, sind Plan und Liste weg. Safari auf dem iPhone kann Daten nach etwa einer Woche ohne Nutzung selbst löschen. Nutze die App dort vom Home-Bildschirm.

## Fehler melden

Öffne auf GitHub den Reiter **Issues** und tippe auf **New issue**. Schreib kurz auf: Was hast du getippt? Was ist passiert? Was hättest du erwartet? Ein Bildschirmfoto hilft. Die Meldung ist öffentlich, schreib also nichts Privates hinein.

## App ändern

Am einfachsten geht es mit Claude Code: Projekt öffnen und auf Deutsch sagen, was anders sein soll.

| Was | Wo |
|---|---|
| Name der App | `src/config/app.ts` |
| Rezepte | `public/rezepte/`, erzeugt mit `scripts/sammlung.mjs` |
| Fotos | `public/fotos/`, erzeugt mit `scripts/fotos-bauen.py`, aussortierte in `data/quelle/fotos-pruefung.txt` |
| Küchengeräte und Ersatz | `src/domain/kueche.ts` |
| Zutaten, Packungen, Allergene | `src/data/zutaten.ts`, neue in `data/quelle/zutaten.txt` und dann `scripts/zutaten.py` |
| Geschätzte Preise in Cent | `data/richtpreise.json` |
| Farben und Schriften | `src/styles/app.css` |
| Planungslogik | `src/domain/planer.ts` |

Jede Änderung im Hauptzweig `main` wird automatisch geprüft und nur veröffentlicht, wenn alle Tests bestehen.

Für Leute mit Programmiererfahrung: Node 22, dann `npm ci`, `npm run dev`, `npm run check` und `npm run e2e`.

<details>
<summary>Rezepte neu erzeugen</summary>

```
mkdir -p daten/kochwiki daten/wikibooks
python3 scripts/koch-wiki-laden.py daten/kochwiki          # etwa 10 Minuten, mit Pausen
python3 scripts/wikibooks-lesen.py dewikibooks-latest-pages-articles.xml.bz2 daten/wikibooks/seiten.jsonl
python3 scripts/zutaten.py                                 # nur nach Änderungen an data/quelle
node scripts/sammlung.mjs daten

# Fotos, nur bei Bedarf (braucht Python mit Pillow)
python3 scripts/fotos-liste.py daten                       # Titelbilder, Urheber und Lizenzen suchen
node scripts/fotos-zuordnen.mjs daten                      # eigenes oder ähnlichstes Foto wählen
python3 scripts/fotos-laden.py liste.json daten/fotos/roh 0.5   # liste.json: [[Schlüssel, Adresse], …]
node scripts/fotos-zuordnen.mjs daten --nur-geladene       # was fehlt, durch andere ersetzen
python3 scripts/fotos-bauen.py daten                       # zuschneiden, schreibt data/fotos.json
node scripts/sammlung.mjs daten

npm run check
```

Die Wikibooks-Datei gibt es unter `dumps.wikimedia.org/dewikibooks/latest/`. Der Ordner `daten` gehört nicht ins Repo.
</details>

## Mehr

- [Bauplan](BAUPLAN.md), [Plan und Stand](docs/PLAN.md), [Entscheidungen](docs/ENTSCHEIDUNGEN.md)
- [Kosten](docs/KOSTEN.md), [Preisquellen](docs/PREISQUELLEN.md), [Garen und Lagern](docs/KOCHSICHERHEIT.md)

**Rezepte:** aus dem [Koch-Wiki](https://www.kochwiki.org) (CC BY-SA 3.0) und dem [Wikibooks-Kochbuch](https://de.wikibooks.org/wiki/Kochbuch) (CC BY-SA 4.0), gekürzt und umformatiert. Für die Dateien in `public/rezepte/` gelten diese Lizenzen weiter, siehe [Lizenzhinweis](public/rezepte-lizenz.txt). 

**Fotos:** aus dem Koch-Wiki, zugeschnitten und verkleinert. Urheber, Lizenz und Seite stehen in jedem Rezept und gesammelt in [`public/fotos-lizenz.txt`](public/fotos-lizenz.txt).

Logo, Zeichnungen und alle anderen Texte sind selbst erstellt. Die Schrift Inter steht unter der SIL Open Font License ([Lizenztext](public/schriften-lizenz.txt)).
