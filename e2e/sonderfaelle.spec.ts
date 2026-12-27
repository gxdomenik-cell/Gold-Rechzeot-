import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Sammlungsdatei } from '../src/data/sammlung';
import { aendere, gehe, oeffne, richteEin, schliesse, titel, zurFrage, zurZubereitung } from './hilfe';

for (const [art, code] of Object.entries({
  gesperrt: () => { IDBFactory.prototype.open = () => { throw new DOMException('gesperrt', 'SecurityError'); }; },
  fehlt: () => { Object.defineProperty(window, 'indexedDB', { value: undefined }); },
})) {
  test(`Speicher ${art}: verständliche Meldung statt leerer Seite`, async ({ page }) => {
    await page.addInitScript(code);
    await oeffne(page);
    await expect(page.getByRole('alert')).toContainText('kein Speichern');
  });
}

test('Speichern scheitert: Die App sagt es', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  await gehe(page, 'Einkauf');
  await page.getByRole('checkbox').first().waitFor();
  await page.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new DOMException('voll', 'QuotaExceededError'); }; });
  await page.getByRole('checkbox').first().click();
  await expect(page.getByRole('alert')).toContainText('nicht gespeichert');
  await expect(page.getByRole('checkbox').first()).not.toBeChecked();
  await page.getByRole('button', { name: 'Verstanden' }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('Neu planen: Rückgängig und Nachfrage nach dem Einkauf', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  await expect.poll(() => titel(page)).toHaveLength(4);
  const vorher = await titel(page);
  await page.getByRole('button', { name: 'Neu planen' }).click();
  await expect.poll(() => titel(page)).not.toEqual(vorher);
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect.poll(() => titel(page)).toEqual(vorher);
  await expect(page.getByRole('button', { name: 'Rückgängig' })).toHaveCount(0);

  await gehe(page, 'Einkauf');
  await page.getByRole('checkbox').first().click();
  await expect(page.getByRole('checkbox').first()).toBeChecked();
  await gehe(page, 'Woche');
  await page.getByRole('button', { name: 'Neu planen' }).click();
  await expect(page.getByRole('dialog')).toContainText('1 Artikel ist schon abgehakt');
  await page.getByRole('button', { name: 'Abbrechen' }).click();
  expect(await titel(page)).toEqual(vorher);
});

test('Einplanen ersetzt ein Gericht: Rückgängig holt es zurück', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  await expect.poll(() => titel(page)).toHaveLength(4);
  const vorher = await titel(page);
  await page.goto('./#/rezepte/kw-1249');
  await page.getByRole('button', { name: 'Einplanen' }).click();
  await page.getByRole('button', { name: /^Heute/ }).click();
  await expect(page.getByText('Ersetzt.')).toBeVisible();
  expect(await titel(page)).not.toEqual(vorher);
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect.poll(() => titel(page)).toEqual(vorher);
});

test('Einplanen für nächste Woche zeigt die nächste Woche', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  await page.goto('./#/rezepte/kw-1249');
  await page.getByRole('button', { name: 'Einplanen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /noch frei/ }).last().click();
  await expect(page.getByRole('heading', { name: 'Nächste Woche' })).toBeVisible();
  await expect.poll(() => titel(page)).toHaveLength(1);
});

test('Nach dem Wechsel der Sammlung: Hinweis statt leerer Woche ohne Erklärung', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  await expect.poll(() => titel(page)).toHaveLength(4);
  // So sieht es aus, wenn die erste Version der App benutzt wurde.
  await page.evaluate(() => new Promise<void>((fertig, fehler) => {
    const auf = indexedDB.open('loeffelplan');
    auf.onerror = () => fehler(auf.error);
    auf.onsuccess = () => {
      const t = auf.result.transaction(['mahlzeiten', 'wochen'], 'readwrite');
      t.objectStore('mahlzeiten').openCursor().onsuccess = (e) => {
        const c = (e.target as IDBRequest<IDBCursorWithValue | null>).result;
        if (c) { c.update({ ...c.value, rezeptId: 'schupfnudel-sauerkraut-pfanne', fest: true }); c.continue(); }
      };
      t.objectStore('wochen').openCursor().onsuccess = (e) => {
        const c = (e.target as IDBRequest<IDBCursorWithValue | null>).result;
        if (c) { c.update({ ...c.value, entfernt: ['schupfnudel-sauerkraut-pfanne'] }); c.continue(); }
      };
      t.oncomplete = () => { auf.result.close(); fertig(); };
    };
  }));
  await page.reload();
  await expect(page.getByText('Die Rezepte wurden ausgetauscht.')).toBeVisible();
  await expect(page.getByText('schupfnudel')).toHaveCount(0);
  await page.getByRole('button', { name: 'Woche planen' }).click();
  await expect.poll(() => titel(page)).toHaveLength(4);
  await expect(page.getByText('Die Rezepte wurden ausgetauscht.')).toHaveCount(0);
  await expect(page.getByText('schupfnudel')).toHaveCount(0);
});

test('Kein Gericht passt: Hinweis statt Sackgasse', async ({ page }) => {
  await oeffne(page);
  // Ohne Geräte bleiben nur ein Lachsbrot und ein Bohnensalat mit Senf.
  await richteEin(page, { allergien: [/^Fisch/, /^Senf/] });
  await gehe(page, 'Profil');
  await page.getByRole('link', { name: /Küche und Vorlieben/ }).click();
  await page.getByRole('button', { name: 'Wenig', exact: true }).click();
  for (const name of [/^Herd/, /^Topf/, /^Pfanne/]) await page.getByRole('button', { name }).click();
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  await gehe(page, 'Woche');
  await page.getByRole('button', { name: 'Unpassende entfernen' }).click();
  await expect(page.getByText('Entfernt, weil es nicht mehr zu dir passt:')).toBeVisible();
  await expect(page.getByText('Zu deinen Angaben passt noch kein Gericht.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Woche planen' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Zum Profil' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Profil' })).toBeVisible();
});

test('Küche: Schnellauswahl, einzelne Geräte und Ersatz im Rezept', async ({ page }) => {
  await oeffne(page);
  await zurFrage(page, 'kueche');
  const anzahl = async () => Number((await page.getByText('Abendessen passen zu dir').innerText()).split(' ')[0]);
  await expect(page.getByRole('button', { name: 'Üblich', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const ueblich = await anzahl();
  await page.getByRole('button', { name: 'Wenig', exact: true }).click();
  await expect.poll(anzahl).toBeLessThan(ueblich);
  await page.getByRole('button', { name: /^Backofen/ }).click();
  await expect(page.getByRole('button', { name: 'Wenig', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Woche planen' }).click();
  await expect.poll(() => titel(page)).toHaveLength(4);
  // Kartoffelgratin: braucht eine Auflaufform, die es in dieser Küche nicht gibt.
  await page.goto('./#/rezepte/kw-32328/4');
  await expect(page.getByText('Es braucht: Auflaufform.')).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: /^Auflaufformfehlt dir$/ })).toBeVisible();
});

test('Alte Angaben zu Herd und Ofen werden ergänzt', async ({ page }) => {
  await page.goto('./icon.svg');
  await page.evaluate(() => new Promise<void>((fertig, fehler) => {
    const a = indexedDB.open('loeffelplan', 20);
    a.onupgradeneeded = () => {
      a.result.createObjectStore('profil', { keyPath: 'id' }).put({
        id: 'ich', personen: 2, budgetCent: 5000, markt: 'lidl', kochtage: [1, 2, 3], ersterTag: 1, ernaehrung: 'alles', allergien: [], abgelehnt: [], geraete: ['herd'], prioritaeten: [],
      });
      a.result.createObjectStore('mahlzeiten', { keyPath: 'tag' });
      a.result.createObjectStore('wochen', { keyPath: 'start' });
      a.result.createObjectStore('artikel', { keyPath: 'id', autoIncrement: true }).createIndex('start', 'start');
      a.result.createObjectStore('favoriten', { keyPath: 'rezeptId' });
    };
    a.onsuccess = () => { a.result.close(); fertig(); };
    a.onerror = () => fehler(a.error);
  }));
  await oeffne(page);
  await gehe(page, 'Profil');
  await page.getByRole('link', { name: /Küche und Vorlieben/ }).click();
  for (const [name, an] of [[/^Herd/, 'true'], [/^Topf/, 'true'], [/^Reibe/, 'true'], [/^Backofen/, 'false'], [/^Backblech/, 'false']] as const) await expect(page.getByRole('button', { name })).toHaveAttribute('aria-pressed', an);
});

test.describe('Ohne Service Worker, damit der Test Fotos sperren kann', () => {
  test.use({ serviceWorkers: 'block' });
  test('Fotos: Das Rezept nennt Motiv und Urheber, fehlt das Bild, steht dort die Zeichnung', async ({ page }) => {
    await page.route('**/fotos/*.webp', (r) => r.abort());
    await oeffne(page);
    await richteEin(page);
    await expect(page.locator('ol [data-titel]').first()).toBeVisible();
    await expect(page.locator('ol a svg[viewBox="0 0 100 100"]').first()).toBeVisible();
    await page.unroute('**/fotos/*.webp');
    await page.goto('./#/rezepte/kw-32328/4');
    await expect(page.locator('main img')).toBeVisible();
    await expect.poll(() => page.locator('main img').evaluate((b: HTMLImageElement) => b.naturalWidth)).toBeGreaterThan(200);
    await expect(page.getByText(/^Beispielfoto: ./)).toBeVisible();
    await expect(page.getByText(/zugeschnitten und verkleinert/)).toBeVisible();
  });
});

test('Gestrichener Tag bleibt frei, wenn nur Unpassendes ersetzt wird', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  await expect.poll(() => titel(page)).toHaveLength(4);
  const plan = await titel(page);
  await aendere(page, plan[2]!);
  await page.getByRole('button', { name: /^Gericht streichen/ }).click();
  await expect.poll(() => titel(page)).toHaveLength(3);
  await gehe(page, 'Profil');
  await page.getByRole('link', { name: /Essen und Allergien/ }).click();
  await page.getByRole('button', { name: /^Vegan/ }).click();
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  await gehe(page, 'Woche');
  await page.getByRole('button', { name: 'Unpassende ersetzen' }).click();
  await expect(page.getByText(/nicht mehr zu deinen Angaben/)).toHaveCount(0);
  await expect(page.locator('ol > li').nth(2)).toContainText('Noch nichts geplant');
});

test('Mehr Portionen nach dem Einkauf: nur das Fehlende', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  await gehe(page, 'Rezepte');
  await page.getByRole('searchbox').fill('Spaghetti Himmel und Erde');
  await page.getByRole('link', { name: /Spaghetti Himmel und Erde/ }).click();
  await page.getByRole('button', { name: 'Einplanen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Heute/ }).click();
  await expect.poll(async () => (await titel(page))[0]).toBe('Spaghetti Himmel und Erde');
  await gehe(page, 'Einkauf');
  const zeile = page.getByRole('checkbox', { name: /^Spaghetti/ });
  await zeile.click();
  await expect(zeile).toBeChecked();
  await gehe(page, 'Woche');
  await aendere(page, 'Spaghetti Himmel und Erde');
  for (let i = 0; i < 8; i++) await page.getByRole('button', { name: 'Portionen: mehr' }).click();
  await schliesse(page);
  await gehe(page, 'Einkauf');
  await expect(zeile).not.toBeChecked();
  await expect(zeile).toContainText(/Noch \d+ × .*der Rest ist im Korb/);
});

test('Erster Wochentag geändert: Haken und eigene Artikel bleiben', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  await gehe(page, 'Einkauf');
  await page.getByRole('textbox', { name: 'Eigener Artikel' }).fill('Kaffee');
  await page.getByRole('button', { name: 'Dazu' }).click();
  await page.getByRole('checkbox', { name: 'Kaffee' }).click();
  await gehe(page, 'Profil');
  await page.getByRole('link', { name: /Kochtage/ }).click();
  await page.getByRole('button', { name: 'Samstag' }).last().click();
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  await gehe(page, 'Einkauf');
  await expect(page.getByText('Diese Woche, 26. Dez. bis 1. Jan.')).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Kaffee' })).toBeChecked();
});

test('Einrichtung: Neuladen und Zurück behalten die Angaben', async ({ page }) => {
  await oeffne(page);
  await zurFrage(page, 'budget');
  await page.getByRole('button', { name: 'Personen: mehr' }).click();
  await page.getByRole('slider', { name: 'Budget pro Woche' }).fill('8000');
  await zurFrage(page, 'ernaehrung');
  await page.getByRole('button', { name: /^Vegetarisch/ }).click();
  await page.reload();
  // Dieselbe Frage ist wieder offen.
  await expect(page.getByRole('heading', { level: 1, name: 'Wie isst du?' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Vegetarisch/ })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Zurück' }).click();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'Wie isst du?' })).toBeVisible();
  await page.getByRole('button', { name: 'Zurück' }).click();
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page.getByRole('group', { name: 'Personen', exact: true })).toContainText('3');
  await expect(page.getByText('80\u00a0€')).toBeVisible();
});

test('Einrichtung: Ohne Kochtag geht es nicht weiter', async ({ page }) => {
  await oeffne(page);
  await zurFrage(page, 'tage');
  for (const tag of ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag']) await page.getByRole('button', { name: tag }).click();
  await expect(page.getByRole('alert')).toContainText('Wähle mindestens einen Tag.');
  await expect(page.getByRole('button', { name: 'Weiter' })).toBeDisabled();
  await page.getByRole('button', { name: 'Sonntag' }).click();
  await expect(page.getByRole('button', { name: 'Weiter' })).toBeEnabled();
});

test('Rezepte laden nicht: Meldung und zweiter Versuch', async ({ page }) => {
  let kaputt = true;
  await page.route('**/rezepte/index.json*', (r) => (kaputt ? r.abort() : r.continue()));
  await oeffne(page);
  await expect(page.getByRole('alert')).toContainText('Die Rezepte ließen sich nicht laden.');
  kaputt = false;
  await page.getByRole('button', { name: 'Noch einmal' }).click();
  await expect(page.getByRole('button', { name: 'Los geht’s' })).toBeVisible();
});

test('Rezepttext lädt nicht: Meldung und zweiter Versuch', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  let kaputt = true;
  await page.context().route(/rezepte\/\d+\.json/, (r) => (kaputt ? r.abort() : r.continue()));
  await gehe(page, 'Rezepte');
  await page.getByRole('searchbox').fill('Zwiebelkuchen');
  await page.getByRole('main').getByRole('listitem').first().getByRole('link').click();
  await expect(page.getByRole('alert')).toContainText('Das Rezept ließ sich nicht laden.');
  kaputt = false;
  await page.getByRole('button', { name: 'Noch einmal' }).click();
  await zurZubereitung(page);
  await expect(page.locator('ol > li').first()).toBeVisible();
});

test('Ungeprüfte Zutat: Rezept warnt und passt zu keiner Allergie', async ({ page }) => {
  await oeffne(page);
  await richteEin(page, { allergien: [/^Milch/] });
  await gehe(page, 'Rezepte');
  await page.getByRole('button', { name: 'Alle', exact: true }).click();
  const zahl = async () => Number((await page.getByText(/^[\d.]+ Rezepte$/).innerText()).replace(/\D/g, ''));
  const passend = await zahl();
  await page.getByRole('button', { name: 'Passt zu mir' }).click();
  await expect.poll(zahl).toBeGreaterThan(passend * 2);
  // Ein Rezept, bei dem nur die ungeprüfte Zutat gegen „ohne Milch“ spricht.
  const d = JSON.parse(readFileSync(new URL('../public/rezepte/index.json', import.meta.url), 'utf8')) as Sammlungsdatei;
  const harmlos = ['salz', 'pfeffer', 'zwiebel', 'knoblauch', 'olivenoel', 'rapsoel', 'tomaten', 'petersilie', 'kartoffeln', 'paprika'];
  const nurOffen = d.rezepte.find((r) => {
    const ids = r[10].filter((_, i) => i % 2 === 0).map((nr) => d.zutaten[nr]!);
    return r[2] === 0 && ids.some((id) => id.startsWith('?')) && ids.every((id) => id.startsWith('?') || harmlos.includes(id));
  })!;
  await page.getByRole('searchbox').fill(nurOffen[1]);
  await page.getByRole('link').filter({ hasText: 'Passt nicht: hat eine ungeprüfte Zutat' }).first().click();
  await expect(page.getByText('Nicht alle Zutaten sind geprüft.')).toBeVisible();
  await expect(page.getByText('Die Liste ist unvollständig, weil Zutaten ungeprüft sind.')).toBeVisible();
});

test('Mitternacht: Die gewählte Woche bleibt', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  await page.getByRole('button', { name: 'Eine Woche vor' }).click();
  await expect(page.getByText('4. Jan. bis 10. Jan.')).toBeVisible();
  await page.clock.setFixedTime(new Date('2027-01-02T08:00:00+01:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForTimeout(200);
  await expect(page.getByText('4. Jan. bis 10. Jan.')).toBeVisible();
});

test('Kaputte Adressen führen nicht in eine Sackgasse', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  for (const [hash, ueberschrift] of [['%', 'Diese Woche'], ['/profil/xyz', 'Profil'], ['/rezepte/gibtsnicht', 'Rezepte']] as const) {
    await page.goto(`./#${hash}`);
    await expect(page.getByRole('heading', { level: 1, name: ueberschrift })).toBeVisible();
  }
});
