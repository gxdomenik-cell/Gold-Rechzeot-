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
| 25.12.2026 | Rezepte kommen aus dem Internet statt aus eigener Feder. Die 20 eigenen aus Phase 1 sind nur noch Testdaten. | Dein Wunsch. Er ersetzt an dieser Stelle die Vorgabe im Bauplan. |
| 25.12.2026 | Quellen sind Koch-Wiki (11.096 Rezepte) und Wikibooks-Kochbuch (679). | Beide erlauben die Weitergabe unter CC BY-SA mit Nennung der Quelle. Das Koch-Wiki wurde über seine offizielle Schnittstelle geladen, mit Pausen und einer Anfrage gleichzeitig, Wikibooks über den offiziellen Datenauszug. |
| 25.12.2026 | Chefkoch, Lecker, Küchengötter und ähnliche Seiten bleiben draußen. | Ihre Rezepte sind geschützt, massenhaftes Kopieren ist dort nicht erlaubt. Dieses Repo ist außerdem öffentlich. |
| 25.12.2026 | RezepteWiki bleibt draußen, obwohl du es freigegeben hast. | Der Server brach jede Verbindung ab. Sperren werden nicht umgangen. |
| 25.12.2026 | TheMealDB bleibt draußen. | Nur auf Englisch, und viele Texte stammen ihrerseits von fremden Seiten. |
| 25.12.2026 | Automatisch geplant werden nur Abendessen, deren Zutaten alle geprüft sind, mit Zeit, Portionen, üblichen Mengen und etwas Sättigendem. Alles andere lässt sich suchen und selbst einplanen. | Sonst stünden Soßen, Kuchen oder Gerichte ohne Preis im Plan. |
| 25.12.2026 | Eine nicht erkannte Zutat gilt als „ungeprüft“ und schließt das Rezept bei jeder Allergie und Ernährungsweise aus. | Allergene werden nie geraten. |
| 25.12.2026 | Eine zweite Kontrolle liest den ganzen Rezepttext. Was nur dort vorkommt, zählt für Allergien und Ernährung, nicht für den Einkauf. | In manchen Rezepten steht die Butter erst im letzten Schritt. |
| 25.12.2026 | Verweist ein Rezept auf ein anderes, etwa „Mayonnaise“, gelten dessen Allergene mit. Ist dort eine Zutat ungeprüft, wird auch dieses Rezept nicht automatisch geplant. | Sonst fehlte bei gefüllten Tomaten der Hinweis auf Ei. |
| 25.12.2026 | Gerichte mit rohem Fleisch oder Fisch plant die App nie von selbst. Im Rezept und beim ersten Kochschritt steht eine Warnung. | Rohes Hackfleisch ist für Kinder, Schwangere, Ältere und Menschen mit schwachem Immunsystem gefährlich. |
| 25.12.2026 | Parmesan ist im Katalog „Vegetarischer Hartkäse, gerieben“. | Echter Parmesan enthält tierisches Lab. So bleiben die Gerichte vegetarisch, und die Liste nennt das passende Produkt. Wer alles isst, kann ihn genauso nehmen. |
| 25.12.2026 | Steht in den Schritten eine längere Wartezeit als im Kopf, etwa „über Nacht“, zählt sie zur Zeit. | Sonst stünde ein Braten, der zehn Stunden mariniert, als schnelles Abendessen im Plan. |
| 25.12.2026 | Bei „Butter oder Margarine“ wird das Erste gekauft, das Zweite zählt trotzdem für Allergien. | Sicherer Filter ohne doppelten Einkauf. |
| 25.12.2026 | Die Übersicht aller Rezepte lädt beim Start (rund 0,6 MB), die Texte in Paketen zu 100 Stück bei Bedarf. Die Texte geplanter Gerichte lädt die App gleich mit. | Schneller Start, und die geplanten Gerichte gehen auch ohne Internet. |
| 25.12.2026 | Einrichtung auf einer Seite statt auf vier. Markt, Küche und Vorlieben stehen im Profil. | Weniger Tippen bis zum ersten Plan. Der Markt ändert noch keinen Preis. |
| 25.12.2026 | Kein Kassenbon-Aussehen mehr, dafür Karten, größere Schrift und ein großes Bild für das nächste Gericht. | Dein Wunsch nach einem komplett neuen Design. |
| 25.12.2026 | Mengen in den Zutaten rechnet die App um. Steht eine Menge mitten im Text, bleibt sie und ist mit „nicht umgerechnet“ markiert. Schritte bleiben wie im Original. | Eine falsch umgerechnete Zahl wäre schlimmer als eine ehrliche Lücke. |
| 25.12.2026 | Die billigsten Gerichte kommen nur dazu, wenn du „günstig“ wählst oder das Budget knapp ist. | Sonst gäbe es jede Woche dieselben Kartoffelgerichte. |
| 26.12.2026 | Das Aussehen folgt dem Stil von Whipp: dunkles Grün, Limette, heller Hintergrund, runde weiße Karten, große Knöpfe. | Dein Wunsch. Er ersetzt an dieser Stelle die Vorgabe im Bauplan. Logo, Zeichnungen, Texte und Code sind eigen. |
| 26.12.2026 | Einrichtung wieder in einzelnen Schritten, eine Frage pro Seite. | Gehört zum gewünschten Stil. Ersetzt die Entscheidung vom 25.12. |
| 26.12.2026 | Supermärkte stehen als Name da, ohne Logo. | Die Logos sind geschützte Marken. |
| 26.12.2026 | Der Preis pro Portion zählt nur die verbrauchte Menge, ohne Grundvorrat. Fehlt ein Preis, steht keiner da. | So lassen sich Gerichte vergleichen. Die Wochensumme zählt weiter ganze Packungen. |
| 26.12.2026 | „Günstig“ heißt höchstens 1,50 € pro Portion, „Schnell“ höchstens 30 Minuten. | Von 728 planbaren Gerichten liegen 120 unter diesem Preis. |
| 26.12.2026 | Schrift Inter statt Bricolage Grotesque und Atkinson. | Passt zum gewünschten Stil, ist frei nutzbar und liegt in der App. |
| 27.12.2026 | Jedes Rezept hat ein Foto. Es kommt aus dem Koch-Wiki und nennt Urheber, Lizenz und Seite. | Dein Wunsch. Er ersetzt „Keine fremden Fotos“ im Bauplan. Übernommen sind nur Fotos mit klarer freier Lizenz, keine von Whipp. |
| 27.12.2026 | Hat ein Rezept kein eigenes Foto, zeigt die App das eines ähnlichen Gerichts und schreibt „Beispielfoto“ dazu. | Für rund drei Viertel der Rezepte gibt es kein freies Foto. Ohne Hinweis wäre das Bild irreführend. |
| 27.12.2026 | Gerichte ohne Fleisch bekommen nie ein Foto, auf dem Fleisch zu sehen ist. | Alle Fotos wurden dafür einzeln angesehen, die Ergebnisse stehen in `data/quelle/fotos-pruefung.txt`. |
| 27.12.2026 | Keine Fotos aus Wikimedia Commons und keine aus dem Wikibooks-Kochbuch, dessen Bilder dort liegen. | Der Server lehnte die Anfragen ab (429). Sperren werden nicht umgangen, und ohne Angaben zur Lizenz ist ein Foto nicht nutzbar. |
| 27.12.2026 | Die App fragt nach 34 Küchengeräten statt nach zwei. Vorausgewählt ist eine übliche Küche. | Dein Wunsch. Mit der Vorauswahl passen fast alle Abendessen, niemand muss alles antippen. |
| 27.12.2026 | Airfryer, Slow Cooker und Thermomix fehlen in der Auswahl. | In der Sammlung gibt es dafür fast keine Rezepte. Ein Knopf ohne Wirkung wäre irreführend. |
| 27.12.2026 | Manche Geräte ersetzen andere, zum Beispiel Wok und Pfanne oder Stabmixer und Standmixer. | Sonst fielen Gerichte weg, die problemlos gelingen. |
| 27.12.2026 | Bisherige Profile bekommen die übliche Küche dazu. | Sonst wäre der Wochenplan nach der Aktualisierung fast leer. |
