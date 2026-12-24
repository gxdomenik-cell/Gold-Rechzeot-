# Entscheidungen

| Datum | Entscheidung | Grund |
|---|---|---|
| 24.12.2026 | Die App entsteht in diesem Repo, getrennt vom Kalorientracker. | Dein Wunsch. Der Kalorientracker bleibt unverändert. |
| 24.12.2026 | Phase 1 und 2 laufen ganz ohne Supabase. | Die App soll zuerst lokal funktionieren. So wird der freie Platz erst belegt, wenn er gebraucht wird. |
| 24.12.2026 | Datenbankname, Speicherschlüssel und Service Worker bekommen einen eigenen Namen und gelten nur für den Pfad dieser App. | Beide Apps liegen unter `gxdomenik-cell.github.io`. Der Browser teilt dort den Speicher, sie könnten sich sonst gegenseitig Daten überschreiben. |
| 24.12.2026 | Einfacher Login schon in Phase 3 statt in Phase 4. | Händlerpreise dürfen laut Bauplan nur mit Login lesbar sein. Haushalt und Einladungen bleiben in Phase 4. |
| 24.12.2026 | Vorläufig: Login mit Passwort und Einladungscode, ohne Bestätigungsmail. Wird vor Phase 3 noch einmal geprüft, siehe `KOSTEN.md`. | Supabase verschickt kostenlos keine Mails an fremde Adressen. Nachteil: Ein vergessenes Passwort lässt sich nicht per Mail zurücksetzen. |
| 24.12.2026 | Lidl, REWE, EDEKA, Netto und ALDI Süd bleiben aus. | REWE, EDEKA, Netto und ALDI Süd sperren den Zugriff. Bei Lidl ist die Suche gesperrt, und die geprüften Seiten zeigen keine Lebensmittelpreise. Siehe `PREISQUELLEN.md`. |
| 24.12.2026 | Vorläufig: täglicher Preisabruf über einen Zeitplan in Supabase statt über GitHub Actions. | Weicht vom Bauplan ab. Die GitHub-Bedingungen decken den Abruf eher nicht. Wird in Phase 3 endgültig entschieden. |
| 24.12.2026 | Preise, die nur mit App oder Kundenkarte gelten, zählen nicht als normaler Angebotspreis. | Sonst wäre die Summe an der Kasse höher als in der App. |
| 24.12.2026 | Open Prices nur über den Export, einmal pro Woche, in eigener Tabelle. | robots.txt sperrt `/api/`. Die ODbL verlangt Weitergabe unter gleicher Lizenz. |
| 24.12.2026 | Richtpreise werden von Hand geschätzt und nicht von Händlern kopiert. | Die Datei ist öffentlich. |
| 24.12.2026 | Testantworten der Händler werden mit erfundenen Daten nachgebaut. | Echte Preise dürfen nicht ins öffentliche Repo. |
| 24.12.2026 | Fehlt im Bundeslebensmittelschlüssel ein Wert, zeigt die App „unbekannt“ statt 0. | So verlangt es die Anleitung des Max Rubner-Instituts. |
| 24.12.2026 | Die App funktioniert unter jedem Repo-Namen (relative Pfade, Adressen mit `#`). | So bricht beim Umbenennen des Repos nichts. |
| 24.12.2026 | Salz, Öl, Gewürze und Brühe zählen als Grundvorrat und erst zur Summe, wenn du „Fehlt“ antippst. | Sonst wäre jede Woche eine ganze Flasche Öl eingerechnet. |
| 24.12.2026 | „Kann je nach Hersteller enthalten“ zählt bei Allergien wie „enthalten“. | Allergene sind ein harter Filter. Lieber ein Gericht weniger. |
| 24.12.2026 | „Milch“ schließt Laktose ein. | Eine eigene Auswahl für laktosefreie Produkte braucht zuerst passende Zutaten im Katalog. |
| 24.12.2026 | Low Carb, proteinreich und Ziele für Kalorien und Eiweiß kommen in Phase 2. | Dafür braucht die App berechnete Nährwerte. |
| 24.12.2026 | Tausch gegen drei Alternativen, Vorrat, Kochmodus, Favoriten, Reste-Modus, eine Liste für mehrere Wochen und das Wiederverwenden alter Wochen kommen in Phase 2. | So steht es im Bauplan, Abschnitt 11, oder es baut darauf auf. |
| 24.12.2026 | Der Einkauf funktioniert schon in Phase 1 offline. | Ohne das wäre die Liste im Supermarkt nicht verlässlich. |
| 24.12.2026 | Eine neue Version lädt erst nach Tippen auf „Neu laden“. | Die Liste soll beim Einkaufen nicht plötzlich neu starten. |
| 24.12.2026 | Tomatenrot für Schrift und Knöpfe ist `#C23823` statt `#D9432F`. Das Original bleibt im Logo. | Der Bauplan verlangt gute Kontraste (WCAG 2.2 AA). |
| 24.12.2026 | TypeScript 6 statt der neuesten Version. | Das Prüfwerkzeug für den Code unterstützt die neueste noch nicht. |
| 24.12.2026 | Hartkäse heißt im Katalog „Vegetarischer Hartkäse“, Parmesan und Grana Padano sind keine Synonyme mehr. | Beide entstehen mit tierischem Lab und passen nicht zu einem vegetarischen Gericht. |
| 24.12.2026 | Sind Artikel schon abgehakt, fragt die App vor dem Neuplanen nach. Danach gibt es „Rückgängig“. | Sonst kauft man doppelt ein, ohne es zu merken. |
| 24.12.2026 | Wer den ersten Wochentag ändert, behält Haken und eigene Artikel. | Sie ziehen in die Woche um, die die meisten Tage der alten enthält. |
