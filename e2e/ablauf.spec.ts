import { expect, test } from '@playwright/test';
import richtpreise from '../data/richtpreise.json' with { type: 'json' };
import { APP } from '../src/config/app';
import { aendere, gehe, JETZT, oeffne, richteEin, schliesse, titel, zurFrage, zurZubereitung } from './hilfe';

const STAND = richtpreise.stand.split('-').reverse().join('.');

test('Einrichten, planen, ändern, neu laden', async ({ page }) => {
  const fehler = await oeffne(page);
  await expect(page).toHaveTitle(APP.name);
  await richteEin(page);

  // Dienstag bis Freitag geplant, Montag ist vorbei und steht nicht mehr da.
  await expect.poll(() => titel(page)).toHaveLength(4);
  await expect(page.locator('ol > li')).toHaveCount(6);
  await expect(page.getByText(/^ca\. \d+,\d\d\s€$/)).toBeVisible();

  // Festhalten übersteht mehrere Neuplanungen, der Rest ändert sich.
  const vorher = await titel(page);
  await aendere(page, vorher[1]!);
  await page.getByRole('button', { name: /^Festhalten/ }).click();
  await expect(page.getByRole('button', { name: /^Nicht mehr festhalten/ })).toBeVisible();
  await schliesse(page);
  await expect(page.locator('ol > li').nth(1)).toContainText('festgehalten');
  const plaene = new Set<string>();
  for (let i = 0; i < 4; i++) {
    await page.getByRole('button', { name: 'Neu planen' }).click();
    await expect(page.locator('ol')).toHaveAttribute('aria-busy', 'false');
    const jetzt = await titel(page);
    expect(jetzt[1]).toBe(vorher[1]);
    plaene.add(jetzt.join());
  }
  expect(plaene.size).toBeGreaterThan(1);

  // Verschieben tauscht zwei Tage.
  await expect.poll(async () => (await titel(page)).length).toBe(4);
  const a = await titel(page);
  await aendere(page, a[0]!);
  await page.getByRole('button', { name: 'Auf einen anderen Tag legen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Freitag/ }).click();
  await expect.poll(() => titel(page)).toEqual([a[3], a[1], a[2], a[0]]);

  // Portionen je Gericht ändern.
  await aendere(page, a[1]!);
  await page.getByRole('button', { name: 'Portionen: mehr' }).click();
  await page.getByRole('button', { name: 'Portionen: mehr' }).click();
  await schliesse(page);
  await expect(page.getByText('4 Portionen')).toBeVisible();

  // Alles ist nach dem Neuladen noch da.
  const plan = await titel(page);
  await page.reload();
  await expect.poll(() => titel(page)).toEqual(plan);
  await expect(page.getByText('4 Portionen')).toBeVisible();
  await expect(page.locator('ol > li').nth(1)).toContainText('festgehalten');

  // Rezept öffnet mit den geänderten Portionen, Zurück führt zur Woche.
  await page.locator('ol > li').nth(1).getByRole('link').click();
  await expect(page.getByRole('heading', { level: 1, name: a[1], exact: true })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Portionen' })).toContainText('4 Portionen');
  await page.getByRole('button', { name: 'Zurück', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Diese Woche', exact: true })).toBeVisible();

  // Nächste Woche ist leer und lässt sich planen.
  await page.getByRole('button', { name: 'Eine Woche vor' }).click();
  await expect(page.getByRole('heading', { name: 'Nächste Woche' })).toBeVisible();
  await page.getByRole('button', { name: 'Woche planen' }).click();
  await expect.poll(() => titel(page)).toHaveLength(5);
  expect(fehler).toEqual([]);
});

test('Gericht tauschen: Vorschlag, andere Vorschläge, selbst suchen', async ({ page }) => {
  const fehler = await oeffne(page);
  await richteEin(page);
  await expect.poll(() => titel(page)).toHaveLength(4);
  const a = await titel(page);

  // Ein Tipp auf einen Vorschlag tauscht nur diesen Tag. Der Preisunterschied stimmt.
  const summe = async () => Number((await page.getByText(/^ca\. \d+,\d\d\s€$/).innerText()).replace(/\D/g, ''));
  const vorher = await summe();
  await aendere(page, a[1]!);
  const vorschlaege = page.getByRole('dialog').getByRole('listitem');
  await expect(vorschlaege).toHaveCount(5);
  const erste = await vorschlaege.allInnerTexts();
  await page.getByRole('button', { name: 'Andere', exact: true }).click();
  await expect.poll(async () => (await vorschlaege.allInnerTexts()).filter((t) => erste.includes(t))).toEqual([]);
  const [neu = '', angaben = ''] = (await vorschlaege.first().innerText()).split('\n');
  await vorschlaege.first().getByRole('button').click();
  await expect.poll(() => titel(page)).toEqual([a[0], neu, a[2], a[3]]);
  const m = /(\d+),(\d\d)\s€ (günstiger|teurer)/.exec(angaben);
  const unterschied = m ? (Number(m[1]) * 100 + Number(m[2])) * (m[3] === 'teurer' ? 1 : -1) : 0;
  await expect.poll(async () => Math.abs((await summe()) - vorher - unterschied)).toBeLessThan(10);
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect.poll(() => titel(page)).toEqual(a);

  // Selbst suchen: Das gewählte Rezept liegt danach auf dem Tag.
  await aendere(page, a[2]!);
  await page.getByRole('button', { name: 'Selbst suchen' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Was gibt es am Donnerstag?' })).toBeVisible();
  await page.getByRole('searchbox').fill('lasagne');
  await expect(page.getByRole('status').filter({ hasText: /Rezepte?$/ })).toHaveText(/^\d+ Rezepte$/);
  const treffer = page.getByRole('main').getByRole('listitem').first();
  await expect(treffer).toContainText(/lasagne/i);
  const gericht = (await treffer.innerText()).split('\n')[0]!;
  await treffer.getByRole('link').click();
  await page.getByRole('button', { name: 'Auf Donnerstag legen' }).click();
  await expect.poll(() => titel(page)).toEqual([a[0], a[1], gericht, a[3]]);
  expect(fehler).toEqual([]);
});

test('Rezepte: suchen, Favorit, einplanen, Portionen umrechnen', async ({ page }) => {
  const fehler = await oeffne(page);
  await richteEin(page);
  await gehe(page, 'Rezepte');
  await page.getByRole('button', { name: 'Alle', exact: true }).click();
  await page.getByRole('button', { name: 'Passt zu mir' }).click();
  await expect(page.getByText(/^1\d\.\d{3} Rezepte$/)).toBeVisible();
  await page.getByRole('searchbox').fill('Spaghetti Himmel und Erde');
  await page.getByRole('link', { name: /Spaghetti Himmel und Erde/ }).click();
  await zurZubereitung(page);
  await expect(page.locator('ol > li').first()).toBeVisible();
  await page.getByRole('button', { name: 'Zutaten', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Koch-Wiki' })).toHaveAttribute('href', /^https:\/\/www\.kochwiki\.org\/wiki\//);

  // Doppelte Portionen, doppelte Menge.
  const zutat = page.getByRole('main').getByRole('listitem').filter({ hasText: /^\d+.* g Spaghetti$/ });
  await expect(zutat).toBeVisible();
  const zahl = async () => Number(/\d+/.exec(await zutat.innerText())![0]);
  const fuerZwei = await zahl();
  await page.getByRole('button', { name: 'Portionen: mehr' }).click();
  await page.getByRole('button', { name: 'Portionen: mehr' }).click();
  expect(await zahl()).toBe(fuerZwei * 2);

  await page.getByRole('button', { name: 'Favorit' }).click();
  await expect(page.getByRole('button', { name: 'Favorit' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Einplanen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Samstag/ }).click();
  await expect(page.getByRole('heading', { name: 'Diese Woche', exact: true })).toBeVisible();
  await expect.poll(() => titel(page)).toHaveLength(5);
  expect((await titel(page))[4]).toBe('Spaghetti Himmel und Erde');
  await expect(page.locator('ol > li').nth(4)).toContainText('4 Portionen');

  await gehe(page, 'Rezepte');
  await page.getByRole('searchbox').fill('');
  await page.getByRole('button', { name: 'Favoriten' }).click();
  await expect(page.getByText('1 Rezept', { exact: true })).toBeVisible();
  await page.reload();
  await gehe(page, 'Rezepte');
  await page.getByRole('button', { name: 'Alle', exact: true }).click();
  await page.getByRole('button', { name: 'Favoriten' }).click();
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);
  expect(fehler).toEqual([]);
});

test('Kochmodus: Schritt für Schritt mit Timer', async ({ page }) => {
  const fehler = await oeffne(page);
  await richteEin(page);
  await gehe(page, 'Rezepte');
  await page.getByRole('searchbox').fill('Linseneintopf mit Kürbis und Feta');
  await page.getByRole('link', { name: /Linseneintopf mit Kürbis und Feta/ }).click();
  await page.getByRole('link', { name: 'Kochen' }).click();
  await expect(page.getByRole('heading', { name: /^Schritt 1 von \d+$/ })).toBeFocused();
  await page.getByRole('button', { name: 'Zutaten' }).click();
  await expect(page.getByRole('dialog').getByRole('listitem').first()).toBeVisible();
  await schliesse(page);
  const n = Number(/von (\d+)/.exec(await page.getByRole('heading', { level: 1 }).innerText())![1]);
  let timer = 0;
  for (let i = 1; i <= n; i++) {
    await expect(page.getByRole('heading', { name: `Schritt ${i} von ${n}` })).toBeVisible();
    const knopf = page.getByRole('button', { name: /^Timer:/ });
    if (timer === 0 && await knopf.isVisible()) {
      timer = Number(/\d+/.exec(await knopf.innerText())![0]);
      await knopf.click();
      await expect(page.getByText(`${timer}:00 für Schritt ${i}`)).toBeVisible();
      await page.clock.setFixedTime(new Date(Date.parse('2026-12-29T17:00:00+01:00') + timer * 60_000 + 1000));
      await expect(page.getByRole('alert')).toContainText(`Zeit ist um (Schritt ${i})`);
      await page.getByRole('button', { name: 'Okay' }).click();
    }
    await page.getByRole('button', { name: i === n ? 'Fertig' : 'Weiter' }).click();
  }
  expect(timer).toBeGreaterThan(0);
  await expect(page.getByRole('heading', { name: 'Guten Appetit!' })).toBeVisible();
  await page.getByRole('button', { name: 'Schließen' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Linseneintopf mit Kürbis und Feta' })).toBeVisible();
  expect(fehler).toEqual([]);
});

test('Kochmodus verlassen: Schritt und Timer bleiben', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  await gehe(page, 'Rezepte');
  await page.getByRole('searchbox').fill('Linseneintopf mit Kürbis und Feta');
  await page.getByRole('link', { name: /Linseneintopf mit Kürbis und Feta/ }).click();
  await page.getByRole('link', { name: 'Kochen' }).click();
  const timer = page.getByRole('button', { name: /^Timer:/ });
  const kopf = page.getByRole('heading', { name: /^Schritt \d+ von \d+$/ });
  await expect(kopf).toBeVisible();
  while (!(await timer.isVisible())) await page.getByRole('button', { name: 'Weiter' }).click();
  const schritt = await kopf.innerText();
  await timer.click();
  await page.getByRole('button', { name: 'Kochen beenden' }).click();
  await expect(page.getByRole('heading', { name: 'Der Timer läuft noch' })).toBeVisible();
  await page.getByRole('button', { name: 'Trotzdem verlassen' }).click();
  await page.getByRole('link', { name: 'Kochen' }).click();
  await expect(page.getByRole('heading', { name: schritt })).toBeVisible();
  await expect(page.getByText(/^\d+:\d\d für Schritt/)).toBeVisible();
  // Auch nach einem Neustart der App.
  await page.reload();
  await expect(page.getByRole('heading', { name: schritt })).toBeVisible();
  await page.clock.setFixedTime(new Date(JETZT.getTime() + 7 * 3_600_000));
  await page.reload();
  await expect(page.getByRole('heading', { name: /^Schritt 1 von/ })).toBeVisible();
});

test('Rohes Hackfleisch: Warnung im Rezept und beim ersten Schritt', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  await page.goto('./#/rezepte/kw-23119');
  await expect(page.getByText('Hier bleibt Fleisch oder Fisch roh.')).toBeVisible();
  await expect(page.getByText(/mindestens 70/)).toHaveCount(0);
  await page.getByRole('link', { name: 'Kochen' }).click();
  await expect(page.getByText('Hier bleibt Fleisch oder Fisch roh.')).toBeVisible();
});

test('Einkaufen und Kochen ohne Internet', async ({ page, context }) => {
  await oeffne(page);
  await richteEin(page);
  // Wartet, bis die App für den Offline-Betrieb gespeichert ist.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await expect.poll(() => titel(page)).toHaveLength(4);
  // Die Rezepttexte und Fotos der geplanten Gerichte werden im Hintergrund geladen.
  await page.waitForFunction(async () => {
    const namen = await caches.keys();
    const adressen = (await Promise.all(namen.map(async (n) => (await (await caches.open(n)).keys()).map((r) => r.url)))).flat();
    return adressen.filter((a) => /rezepte\/\d+\.json/.test(a)).length >= 3 && adressen.filter((a) => /fotos\/\w+\.webp/.test(a)).length >= 4;
  });

  await context.setOffline(true);
  await page.reload();
  for (const nr of [0, 1, 2, 3]) {
    const foto = page.locator('ol > li:has([data-titel]) img').nth(nr);
    await foto.scrollIntoViewIfNeeded();
    await expect.poll(() => foto.evaluate((b: HTMLImageElement) => b.naturalWidth)).toBeGreaterThan(100);
  }
  for (const nr of [0, 1, 2, 3]) {
    await page.locator('ol > li:has([data-titel])').nth(nr).getByRole('link').first().click();
    await zurZubereitung(page);
    await expect(page.locator('ol > li').first()).toBeVisible();
    await expect(page.getByText('ließ sich nicht laden')).toHaveCount(0);
    await page.getByRole('button', { name: 'Zurück', exact: true }).click();
  }
  await gehe(page, 'Einkauf');
  await expect(page.getByText('Du bist offline.')).toBeVisible();
  const erste = page.getByRole('checkbox').first();
  const name = await erste.innerText();
  await erste.click();
  await expect(erste).toBeChecked();
  await page.getByRole('textbox', { name: 'Eigener Artikel' }).fill('Zahnpasta');
  await page.getByRole('button', { name: 'Dazu' }).click();
  await page.getByRole('checkbox', { name: 'Zahnpasta' }).click();

  // Fehlender Grundvorrat kommt mit Preis auf die Liste und erhöht die Summe.
  const summe = async () => Number((await page.getByRole('status').getByText(/^ca\. \d+,\d\d\s€$/).innerText()).replace(/\D/g, ''));
  const vorher = await summe();
  await page.getByText('Hast du das im Schrank?').click();
  const fehlt = page.getByRole('button', { name: /^Fehlt: / }).first();
  const vorrat = (await fehlt.getAttribute('aria-label'))!.replace('Fehlt: ', '');
  await fehlt.click();
  await expect(page.getByRole('checkbox', { name: vorrat })).toBeVisible();
  await expect.poll(summe).toBeGreaterThan(vorher);

  await page.reload();
  await expect(page.getByRole('checkbox', { name: name.split('\n')[0]! }).first()).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Zahnpasta' })).toBeChecked();

  // Jeder Preis zeigt Herkunft und Datum.
  await page.getByRole('button', { name: /Preis und Verwendung/ }).first().click();
  await expect(page.getByRole('dialog')).toContainText(new RegExp(`geschätzt.*Stand ${STAND}`, 's'));
  await schliesse(page);

  // Die Suche geht auch offline. Nur nie geöffnete Rezepte brauchen Internet, und das steht dann da.
  await gehe(page, 'Rezepte');
  await page.getByRole('searchbox').fill('Zwiebelkuchen');
  await expect(page.getByText(/^\d+ Rezepte?$/)).toBeVisible();
});

test('Neue Allergie: Plan warnt und ersetzt', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  await expect.poll(() => titel(page)).toHaveLength(4);
  await gehe(page, 'Profil');
  await page.getByRole('link', { name: /Essen und Allergien/ }).click();
  await page.getByRole('button', { name: 'Ja', exact: true }).click();
  for (const a of [/^Gluten/, /^Milch/, /^Eier/, /^Fisch/, /^Sellerie/]) await page.getByRole('button', { name: a }).first().click();
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  await expect(page.getByText('Gespeichert.')).toBeVisible();
  // Auch wer direkt einkaufen geht, wird gewarnt.
  await gehe(page, 'Einkauf');
  await expect(page.getByRole('alert')).toContainText(/nicht mehr zu deinen Angaben/);
  await page.getByRole('link', { name: 'Im Wochenplan ersetzen' }).click();
  await expect(page.getByRole('alert')).toContainText(/nicht mehr zu deinen Angaben/);
  await page.getByRole('button', { name: 'Unpassende ersetzen' }).click();
  await expect(page.getByText(/nicht mehr zu deinen Angaben/)).toHaveCount(0);
  await gehe(page, 'Einkauf');
  await expect(page.getByRole('main')).not.toContainText(/Spaghetti|Bandnudeln|Fusilli|Butter|Sahne|Eier|Käse|Brühe/);
});

test('Allergien in der Einrichtung wirken sofort', async ({ page }) => {
  await oeffne(page);
  await zurFrage(page, 'allergien');
  const anzahl = async () => Number((await page.getByRole('status').filter({ hasText: 'passen zu dir' }).innerText()).replace(/\D/g, ''));
  const alle = await anzahl();
  await page.getByRole('button', { name: 'Ja', exact: true }).click();
  await page.getByRole('button', { name: /^Milch/ }).click();
  await expect.poll(anzahl).toBeLessThan(alle);
  await expect(page.getByText('Es zählt immer die Packung.')).toBeVisible();
  // „Nein“ nimmt alles zurück.
  await page.getByRole('button', { name: 'Nein', exact: true }).click();
  await expect.poll(anzahl).toBe(alle);
});

test('Zu kleines Budget: Hinweis und Lösungen helfen', async ({ page }) => {
  await oeffne(page);
  await zurFrage(page, 'budget');
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Personen: mehr' }).click();
  await richteEin(page, { budgetRunter: 8 });
  const hinweis = page.getByRole('alert');
  await expect(hinweis).toContainText(/über deinem Budget/);
  await hinweis.getByRole('button', { name: /kochen/ }).click();
  await expect(hinweis).toHaveCount(0);
  expect((await titel(page)).length).toBeLessThan(4);
  await page.getByRole('button', { name: 'Neu planen' }).click();
  await hinweis.getByRole('button', { name: /^Budget auf/ }).click();
  await expect(hinweis).toHaveCount(0);
  await expect.poll(() => titel(page)).toHaveLength(4);
});

test('Alle Daten löschen führt zurück zur Einrichtung', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  await gehe(page, 'Profil');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Daten als Datei herunterladen' }).click();
  expect((await download).suggestedFilename()).toBe(`${APP.datenbank}-daten.json`);
  await page.getByRole('button', { name: 'Alle Daten löschen' }).click();
  await page.getByRole('button', { name: 'Alles löschen' }).click();
  await expect(page.getByRole('heading', { name: 'Was gibt es diese Woche zu essen?' })).toBeVisible();
});

test('Alle Wochen: nächste Woche planen und zurückfinden', async ({ page }) => {
  const fehler = await oeffne(page);
  await richteEin(page);
  await expect.poll(() => titel(page)).toHaveLength(4);
  const diese = await titel(page);
  await page.getByRole('link', { name: 'Alle Wochen' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Alle Wochen' })).toBeVisible();
  await page.getByRole('button', { name: 'Nächste Woche planen' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Nächste Woche' })).toBeVisible();
  await expect.poll(() => titel(page)).toHaveLength(5);
  await page.getByRole('link', { name: 'Alle Wochen' }).click();
  await expect(page.getByRole('button', { name: /^Nächste Woche.*5 Gerichte/ })).toBeVisible();
  await page.getByRole('button', { name: /^Diese Woche.*4 Gerichte/ }).click();
  await expect.poll(() => titel(page)).toEqual(diese);

  // Eine Woche später steht die alte unter „Schon gegessen“ und lässt sich noch ansehen.
  await page.clock.setFixedTime(new Date(JETZT.getTime() + 7 * 86_400_000));
  await page.reload();
  await page.getByRole('link', { name: 'Alle Wochen' }).click();
  await expect(page.getByRole('heading', { name: 'Schon gegessen' })).toBeVisible();
  await page.getByRole('button', { name: /^Letzte Woche.*4 Gerichte/ }).click();
  await expect.poll(() => titel(page)).toEqual(diese);
  expect(fehler).toEqual([]);
});

test('Tagesleiste springt zum Tag', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  await expect.poll(() => titel(page)).toHaveLength(4);
  await expect(page.getByRole('button', { name: 'Zu Montag, 28. Dezember' })).toBeDisabled();
  await page.getByRole('button', { name: 'Zu Freitag, 1. Januar' }).click();
  await expect(page.getByRole('heading', { name: /^Freitag/ })).toBeInViewport();
});

test('Liste teilen: nur was noch fehlt', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: (d: { text: string }) => { document.title = d.text; return Promise.resolve(); } }); });
  await oeffne(page);
  await richteEin(page);
  await gehe(page, 'Einkauf');
  const erste = page.getByRole('checkbox').first();
  const zeile = async (nr: number) => (await page.getByRole('checkbox').nth(nr).innerText()).split('\n')[0]!;
  const [weg, da] = [await zeile(0), await zeile(1)];
  await erste.click();
  await expect(erste).toBeChecked();
  await page.getByRole('textbox', { name: 'Eigener Artikel' }).fill('Zahnpasta');
  await page.getByRole('button', { name: 'Dazu' }).click();
  await expect(page.getByRole('checkbox', { name: 'Zahnpasta' })).toBeVisible();
  await page.getByRole('button', { name: 'Liste teilen' }).click();
  await expect.poll(() => page.title()).toContain('Einkaufsliste, 28. Dez. bis 3. Jan.');
  const text = await page.title();
  expect(text).toContain(`- ${da}: `);
  expect(text).toContain('- Zahnpasta');
  expect(text).not.toContain(`- ${weg}: `);
});

test('Liste teilen ohne Teilen-Menü: landet in der Zwischenablage', async ({ page }) => {
  await page.addInitScript(() => {
    delete (Navigator.prototype as { share?: unknown }).share;
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.resolve() } });
  });
  await oeffne(page);
  await richteEin(page);
  await gehe(page, 'Einkauf');
  await page.getByRole('button', { name: 'Liste teilen' }).click();
  await expect(page.getByText('Liste kopiert.')).toBeVisible();
});
