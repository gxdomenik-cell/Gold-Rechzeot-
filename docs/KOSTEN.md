# Kosten: 0 Euro

Geprüft am 24.12.2026 auf den Seiten der Anbieter. Für keinen Dienst wird eine Kreditkarte hinterlegt.

| Dienst | Kostenlos enthalten | Was passiert am Limit? | Quelle |
|---|---|---|---|
| GitHub Pages (App ausliefern) | öffentliche Repos; Seite bis 1 GB; 100 GB Datenverkehr im Monat (weiche Grenze) | Seite kann ausfallen oder GitHub meldet sich, keine Rechnung | [Limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) |
| GitHub Actions (bauen, Preise abrufen) | normale Läufe in öffentlichen Repos kostenlos | größere Rechner kosten immer Geld und werden nie genutzt | [Abrechnung](https://docs.github.com/en/billing/concepts/product-billing/github-actions) |
| Supabase Free | 2 aktive Projekte; 500 MB Datenbank je Projekt; 5 GB Datenverkehr; 50.000 Nutzer im Monat; 500.000 Funktionsaufrufe; 200 gleichzeitige Echtzeit-Verbindungen; 2 Mio. Echtzeit-Nachrichten | erst Warnung, dann Einschränkung, keine Rechnung | [Preise](https://supabase.com/pricing), [Quoten](https://supabase.com/docs/guides/platform/billing-on-supabase), [Kostenkontrolle](https://supabase.com/docs/guides/platform/cost-control) |
| Bundeslebensmittelschlüssel 4.0 (Nährwerte) | 7.140 Lebensmittel, Lizenz CC BY 4.0 | kein Limit, Quelle nennen | [BLS-Daten](https://blsdb.de/bls), Dokumentation Abschnitt 9.3 |
| Open Prices (Preise) | Export, Lizenz ODbL | höchstens einmal pro Woche laden | [Daten](https://openfoodfacts.github.io/open-prices/guides/data/) |

## Supabase: ein Platz ist frei

- Im verbundenen Konto läuft genau ein Projekt: `kalorienzaehler`, Tarif Free. Es wurde nur aufgelistet und nicht verändert.
- Damit ist einer von zwei Plätzen frei. Die Grenze zählt je Person über alle ihre kostenlosen Organisationen. Andere Konten sind von hier aus nicht sichtbar.
- **Risiko:** Überschreitet eine Organisation dauerhaft ihre Grenzen, schränkt Supabase in der Regel alle ihre Projekte ein, also auch den Kalorienzähler ([Quelle](https://supabase.com/docs/guides/platform/billing-faq)). Vor Phase 3 entscheiden wir, ob das neue Projekt eine eigene kostenlose Organisation bekommt.
- **Pause:** Nach etwa 7 Tagen mit zu wenig Nutzung hält Supabase ein Projekt an. Es lässt sich bis zu 1 Jahr lang wieder starten. Die App läuft solange lokal weiter. ([Quelle](https://supabase.com/docs/guides/platform/free-project-pausing))
- **E-Mails:** Der eingebaute Versand schickt nur 2 Mails pro Stunde und nur an Mitglieder des Supabase-Teams. Der Login darf deshalb nicht von E-Mails abhängen. ([Quelle](https://supabase.com/docs/guides/auth/auth-smtp))

## GitHub: drei Dinge für Phase 3

- **Preisabruf:** Die Bedingungen erlauben Actions nur zum Entwickeln und Testen der eigenen App, nicht als Teil einer „serverless“-Anwendung. Ein täglicher Preisabruf ist davon nach dem Wortlaut eher nicht gedeckt. Vorgesehen ist deshalb ein Zeitplan in Supabase. ([Quelle](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features))
- **Abschaltung:** Geplante Abläufe schaltet GitHub in öffentlichen Repos nach 60 Tagen ohne Aktivität ab. Auch das spricht für Supabase. ([Quelle](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows))
- **Login:** GitHub schreibt, Pages-Seiten sollen nicht für heikle Vorgänge wie das Senden von Passwörtern genutzt werden. Das Passwort ginge zwar an Supabase und nicht an GitHub, die Anmeldeart wird aber vor Phase 3 noch einmal geprüft. ([Quelle](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits))

## Pflichtangaben in der App

- Nährwerte: „Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0 – Deutsche Nährstoffdatenbank. Karlsruhe. DOI: 10.25826/Data20251217-134202-0. Lizenz: CC BY 4.0. Daten gekürzt und umgerechnet.“
- Open Prices: „Enthält Daten von Open Prices / Open Food Facts, verfügbar unter der Open Database License (ODbL).“

## Nicht im Betrieb enthalten

Dein Claude-Tarif läuft getrennt davon. Eine Veröffentlichung im App Store ist nicht geplant.
