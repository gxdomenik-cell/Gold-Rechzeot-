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
