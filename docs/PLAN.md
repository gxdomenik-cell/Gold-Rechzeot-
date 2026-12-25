# Kurzer Plan

Stand: 25.12.2026. Vollständiger Auftrag: [BAUPLAN.md](../BAUPLAN.md)

| Phase | Inhalt | Status |
|---|---|---|
| 0 | Prüfen | fertig |
| 1 | Durchstich: Einrichtung, Wochenplan, Einkaufsliste | fertig |
| 2 | Über 10.000 Rezepte, neues Design, Tausch, Kochmodus, Favoriten, Offline-Betrieb | gebaut und geprüft |
| 2b | Nährwerte, Vorrat, Notizen und Bewertungen, Reste-Modus | offen |
| 3 | Echte Preise: eigene Preise, ALDI Nord, Angebote von Kaufland und PENNY, Open Prices, täglicher Abruf, einfacher Login | offen |
| 4 | Haushalt teilen | offen |
| 5 | Import, Bon-Eingabe, Feinschliff | offen |

## Was die App jetzt kann

- Einrichtung auf einer Seite, danach steht sofort ein Wochenplan
- Woche: Gesamtpreis und Restbudget, Tausch mit fünf Vorschlägen und Preisunterschied, selbst suchen, festhalten, verschieben, Personenzahl je Gericht, Rückgängig
- Reicht das Budget nicht, zeigt die App den Fehlbetrag und Lösungen zum Antippen
- 11.735 Rezepte mit Suche, Filtern, umrechenbaren Mengen, Allergenen, Quelle und Hinweisen zu Garen und Lagern
- Kochmodus mit einem Schritt je Bildschirm und Timer
- Favoriten, die öfter geplant werden
- Einkaufsliste nach Abteilungen in ganzen Packungen, mit Resten, Preisen, eigenen Artikeln und Abhaken ohne Internet
- Profil ändern, Daten herunterladen, alles löschen

## Die Rezepte in Zahlen

| | Anzahl |
|---|---|
| Rezepte insgesamt | 11.735 |
| davon Getränke | 1.996 |
| davon Hauptgerichte und Suppen | 3.477 |
| alle Zutaten geprüft | 5.070 |
| automatisch planbare Abendessen | 771 |

Mehr planbare Gerichte gibt es, sobald die App mehr Zutaten kennt. Bei etwa 1.670 Hauptgerichten und Suppen fehlt noch mindestens eine.

## Was von dir gebraucht wird

| Wann | Was |
|---|---|
| jetzt | Repo auf GitHub in `gute-rezepte` umbenennen und GitHub Pages einschalten |
| danach | App ausprobieren und sagen, was stört |
| Phase 3 | dein OK, den zweiten kostenlosen Supabase-Platz zu belegen |

## Offene Punkte

- „Löffelplan“ ist ein Arbeitstitel. Ob der Name schon vergeben ist, wurde nicht geprüft.
- Der Repo-Name steckt in der Adresse der App. Nach dem Installieren sollte er sich nicht mehr ändern, sonst muss die App neu installiert werden.
- Alle Preise sind geschätzt. Echte Preise kommen in Phase 3.
- Die Rezepte sind nicht nachgekocht. Ein Programm hat sie übernommen, Stichproben wurden gegengelesen.
- Für vegane Küche gibt es bisher nur 28 automatisch planbare Abendessen.
- Auf einem echten Handy wurde noch nicht getestet, nur in einem Browser im Handyformat.
