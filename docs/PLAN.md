# Kurzer Plan

Stand: 27.12.2026. Vollständiger Auftrag: [BAUPLAN.md](../BAUPLAN.md)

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

- Einrichtung mit acht kurzen Fragen, eine pro Seite, danach steht sofort ein Wochenplan
- Woche: Gesamtpreis und Restbudget, Tausch mit fünf Vorschlägen und Preisunterschied, selbst suchen, festhalten, verschieben, Personenzahl je Gericht, Rückgängig
- Preis pro Portion, Zeit und Merkmale wie „Schnell“ oder „Vegetarisch“ an jedem geprüften Gericht
- Übersicht aller Wochen, auch der vergangenen
- Reicht das Budget nicht, zeigt die App den Fehlbetrag und Lösungen zum Antippen
- 11.775 Rezepte mit Suche, Filtern, umrechenbaren Mengen, Allergenen, Quelle und Hinweisen zu Garen und Lagern
- Kochmodus mit einem Schritt je Bildschirm und Timer, der sich beim Verlassen beides merkt
- Favoriten, die öfter geplant werden
- Ein Foto zu jedem Rezept, Beispielfotos sind als solche beschriftet
- Auswahl aus 34 Küchengeräten mit Schnellauswahl. Im Rezept steht, was du brauchst und was fehlt
- Einkaufsliste nach Abteilungen in ganzen Packungen, mit Resten, Preisen, eigenen Artikeln, Teilen und Abhaken ohne Internet
- Profil ändern, Daten herunterladen, alles löschen

## Die Rezepte in Zahlen

| | Anzahl |
|---|---|
| Rezepte insgesamt | 11.775 |
| davon Getränke | 2.001 |
| davon Hauptgerichte und Suppen | 3.545 |
| alle Zutaten geprüft | 4.936 |
| automatisch planbare Abendessen | 728 |
| davon ohne Fleisch und Fisch | 134 |

Mehr planbare Gerichte gibt es, sobald die App mehr Zutaten kennt. Bei etwa 1.700 Hauptgerichten und Suppen fehlt noch mindestens eine.

## Was von dir gebraucht wird

| Wann | Was |
|---|---|
| jetzt | Repo auf GitHub in `gute-rezepte` umbenennen und GitHub Pages einschalten |
| danach | App ausprobieren und sagen, was stört |
| Phase 3 | dein OK, den zweiten kostenlosen Supabase-Platz zu belegen |

## Offene Punkte

- „Löffelplan“ ist ein Arbeitstitel. Ob der Name schon vergeben ist, wurde nicht geprüft.
- Der Repo-Name steckt in der Adresse der App. Nach dem Installieren sollte er sich nicht mehr ändern, sonst muss die App neu installiert werden.
- Kalorien und Nährwerte fehlen noch. Sie sind der nächste sinnvolle Schritt.
- Alle 11.775 Rezepte haben ein Foto. 2.669 davon zeigen das Gericht selbst, 9.106 ein ähnliches Gericht mit dem Hinweis „Beispielfoto“. Bei den 728 automatisch geplanten Gerichten sind es 244 eigene.
- Nicht jedes Beispielfoto passt gleich gut, vor allem bei Gewürzmischungen, Soßen und Getränken.
- Airfryer, Slow Cooker und Thermomix stehen nicht zur Wahl, weil fast kein Rezept sie nennt.
- Die Geräte liest ein Programm aus der Geräteliste jedes Rezepts. Fehlt sie, zählen die Schritte.
- Alle Preise sind geschätzt. Echte Preise kommen in Phase 3.
- Die Rezepte sind nicht nachgekocht. Ein Programm hat sie übernommen, Stichproben wurden gegengelesen.
- Für vegane Küche gibt es bisher nur 27 automatisch planbare Abendessen, bei Verzicht auf Milch 94 und auf Gluten 116.
- Der Timer im Kochmodus klingelt nur, solange die Ansicht offen und das Handy wach ist.
- Auf einem echten Handy wurde noch nicht getestet, nur in einem Browser im Handyformat.
