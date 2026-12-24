# Kurzer Plan

Stand: 24.12.2026. Vollständiger Auftrag: [BAUPLAN.md](../BAUPLAN.md)

| Phase | Inhalt | Status |
|---|---|---|
| 0 | Prüfen | fertig |
| 1 | Durchstich: Einrichtung, Wochenplan, Einkaufsliste | wartet auf „Weiter mit Phase 1“ |
| 2 | 120 Rezepte, Nährwerte, Tausch, Vorrat, Kochmodus, Favoriten, Reste-Modus, Offline-Betrieb | offen |
| 3 | Echte Preise: eigene Preise, ALDI Nord, Angebote von Kaufland und PENNY, Open Prices, täglicher Abruf, einfacher Login | offen |
| 4 | Haushalt teilen | offen |
| 5 | Import, Bon-Eingabe, Feinschliff | offen |

## Ausgangslage im Repo

Das Repo ist öffentlich und war bis auf eine README leer. Es hat noch keine Lizenz, und GitHub Pages ist aus.

## Phase 1 Schritt für Schritt

1. Gemeinsame Datentypen festlegen: Zutat, Rezept, Preis, Plan, Einkaufsliste. Geld in ganzen Cent, Mengen in g, ml oder Stück.
2. Zutatenkatalog mit Abteilung, Packungsgrößen, Allergenen und Richtpreisen.
3. 20 eigene Rezepte aus den Zutaten des Katalogs. Hinweise zu Fleisch, Fisch, Ei und Reis werden gegen BfR und BZfE geprüft.
4. Planungslogik mit harten Filtern für Allergene und Budget. Gerechnet wird in ganzen Packungen.
5. Oberfläche: Einrichtung, Woche, Rezepte, Einkauf, Profil. Vorrat folgt in Phase 2.
6. Tests: Allergene mit 10.000 zufälligen Varianten, Budget, Packungen, Summen, kompletter Ablauf im Handyformat.
7. Veröffentlichung über GitHub Pages und Prüfung durch einen unabhängigen Prüfagenten.

**Danach kannst du ausprobieren:** App auf dem Handy öffnen, einrichten, Wochenplan erstellen, Einkaufsliste abhaken.

## Was von dir gebraucht wird

| Wann | Was |
|---|---|
| jetzt | „Weiter mit Phase 1“ |
| Phase 1 | Netzwerkfreigabe für BfR und BZfE, um Gar- und Lagerhinweise zu prüfen |
| Phase 1 | dein OK, die App über den Hauptzweig `main` zu veröffentlichen, und GitHub Pages einschalten |
| Phase 3 | dein OK, den zweiten kostenlosen Supabase-Platz zu belegen |

## Offene Punkte

- „Löffelplan“ ist ein Arbeitstitel. Ob der Name schon vergeben ist, wurde nicht geprüft.
- Die Adresse der App richtet sich nach dem Repo-Namen: `gxdomenik-cell.github.io/Gold-Rechzeot-/`. Wer den Repo-Namen ändern will, macht das am besten vor Phase 1. Später müsste die App neu installiert werden, und lokal gespeicherte Daten könnten verloren gehen.
