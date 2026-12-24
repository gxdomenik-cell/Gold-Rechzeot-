# Löffelplan

Plant deine Abendessen für eine Woche, bleibt im Budget und schreibt die Einkaufsliste. Kostenlos, ohne Konto, ohne Werbung und ohne Tracking. „Löffelplan“ ist ein Arbeitstitel.

**Stand: Phase 1.** 20 Rezepte, alle Preise sind geschätzt. Was noch kommt, steht in [docs/PLAN.md](docs/PLAN.md).

## App benutzen

Die Adresse lautet `https://gxdomenik-cell.github.io/NAME-DES-REPOS/`.

**Auf dem iPhone installieren:** Adresse in Safari öffnen, unten auf „Teilen“ tippen, dann „Zum Home-Bildschirm“. Öffne die App danach von dort und richte sie erst dann ein. Was du in Safari eingibst, fehlt sonst in der App.

**Auf Android installieren:** Adresse in Chrome öffnen, oben auf die drei Punkte tippen, dann „App installieren“ oder „Zum Startbildschirm hinzufügen“.

1. Beim ersten Start beantwortest du vier kurze Seiten: Haushalt und Budget, Kochtage, Essen und Allergien, Küche.
2. Unter **Woche** steht dein Plan. „Festhalten“ schützt ein Gericht, „Neu planen“ ersetzt den Rest und lässt sich rückgängig machen. Unter „Ändern“ verschiebst du ein Gericht oder änderst die Personenzahl.
3. Unter **Einkauf** hakst du ab. Das klappt auch ohne Internet. Fehlt dir Öl oder ein Gewürz, tippe unten auf „Fehlt“.

### Gut zu wissen

- **Preise:** Alle Preise sind eigene Schätzungen und für jeden Markt gleich. An der Kasse kann es mehr oder weniger werden.
- **Allergien:** Die App schließt Gerichte mit den gewählten Allergenen aus. Verbindlich ist immer die Packung. Spuren kennt die App nicht.
- **Daten:** Alles liegt nur auf deinem Gerät. Löschst du die Browserdaten, sind Plan und Liste weg. Safari auf dem iPhone kann Daten nach etwa einer Woche ohne Nutzung selbst löschen. Nutze die App dort vom Home-Bildschirm.

## Fehler melden

Öffne auf GitHub den Reiter **Issues** und tippe auf **New issue**. Schreib kurz auf: Was hast du getippt? Was ist passiert? Was hättest du erwartet? Ein Bildschirmfoto hilft. Die Meldung ist öffentlich, schreib also nichts Privates hinein.

## App ändern

Am einfachsten geht es mit Claude Code: Projekt öffnen und auf Deutsch sagen, was anders sein soll.

| Was | Wo |
|---|---|
| Name der App | `src/config/app.ts` |
| Rezepte | `src/data/rezepte/` |
| Zutaten, Packungen, Allergene | `src/data/zutaten.ts` |
| Geschätzte Preise in Cent | `data/richtpreise.json` |
| Farben und Schriften | `src/styles/app.css` |
| Planungslogik | `src/domain/planer.ts` |

Jede Änderung im Hauptzweig `main` wird automatisch geprüft und nur veröffentlicht, wenn alle Tests bestehen.

Für Leute mit Programmiererfahrung: Node 22, dann `npm ci`, `npm run dev`, `npm run check` und `npm run e2e`.

## Mehr

- [Bauplan](BAUPLAN.md), [Plan und Stand](docs/PLAN.md), [Entscheidungen](docs/ENTSCHEIDUNGEN.md)
- [Kosten](docs/KOSTEN.md), [Preisquellen](docs/PREISQUELLEN.md), [Garen und Lagern](docs/KOCHSICHERHEIT.md)

Rezepte, Texte, Logo und Bilder sind selbst erstellt. Die Schriften stehen unter der SIL Open Font License ([Lizenztext](public/schriften-lizenz.txt)).
