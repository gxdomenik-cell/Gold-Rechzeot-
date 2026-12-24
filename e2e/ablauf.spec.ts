import { expect, test } from '@playwright/test';
import richtpreise from '../data/richtpreise.json' with { type: 'json' };
import { APP } from '../src/config/app';
import { gehe, oeffne, richteEin, titel } from './hilfe';

const STAND = richtpreise.stand.split('-').reverse().join('.');

test('Einrichten, planen, ändern, neu laden', async ({ page }) => {
  const fehler = await oeffne(page);
  await expect(page).toHaveTitle(APP.name);
  await richteEin(page);

  // Dienstag bis Freitag geplant, Montag ist vorbei.
  await expect.poll(() => titel(page)).toHaveLength(4);
  await expect(page.locator('ol > li')).toHaveCount(7);
  await expect(page.getByText(/^ca\. \d+,\d\d\s€$/)).toBeVisible();

  // Festhalten übersteht mehrere Neuplanungen, der Rest ändert sich.
  const vorher = await titel(page);
  await page.getByRole('button', { name: `Festhalten: ${vorher[1]}` }).click();
  const plaene = new Set<string>();
  for (let i = 0; i < 4; i++) {
    await page.getByRole('button', { name: 'Neu planen' }).click();
    await expect(page.locator('ol')).toHaveAttribute('aria-busy', 'false');
    const jetzt = await titel(page);
    expect(jetzt[1]).toBe(vorher[1]);
    plaene.add(jetzt.join());
  }
  expect(plaene.size).toBeGreaterThan(1);

  // Verschieben per Menü tauscht zwei Tage.
  await expect.poll(async () => (await titel(page)).length).toBe(4);
  const a = await titel(page);
  await page.getByRole('button', { name: `Ändern: ${a[0]}` }).click();
  await page.getByRole('button', { name: 'Auf einen anderen Tag legen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Freitag/ }).click();
  await expect.poll(() => titel(page)).toEqual([a[3], a[1], a[2], a[0]]);

  // Portionen je Gericht ändern.
  await page.getByRole('button', { name: `Ändern: ${a[1]}` }).click();
  await page.getByRole('button', { name: 'Portionen: mehr' }).click();
  await page.getByRole('button', { name: 'Portionen: mehr' }).click();
  await page.getByRole('button', { name: 'Schließen' }).click();
  await expect(page.getByText('4 Portionen')).toBeVisible();

  // Alles ist nach dem Neuladen noch da.
  const plan = await titel(page);
  await page.reload();
  await expect.poll(() => titel(page)).toEqual(plan);
  await expect(page.getByText('4 Portionen')).toBeVisible();
  await expect(page.getByRole('button', { name: `Festgehalten: ${a[1]}` })).toBeVisible();

  // Rezept öffnet mit den geänderten Portionen, Zurück führt zur Woche.
  await page.getByRole('link', { name: a[1] }).click();
  await expect(page.getByRole('heading', { level: 1, name: a[1] })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Portionen' })).toContainText('4 Portionen');
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page.getByRole('heading', { name: 'Diese Woche' })).toBeVisible();

  // Nächste Woche ist leer und lässt sich planen.
  await page.getByRole('button', { name: 'Eine Woche vor' }).click();
  await expect(page.getByRole('heading', { name: 'Nächste Woche' })).toBeVisible();
  await page.getByRole('button', { name: 'Woche planen' }).click();
  await expect.poll(() => titel(page)).toHaveLength(5);
  expect(fehler).toEqual([]);
});

test('Einkaufen ohne Internet', async ({ page, context }) => {
  await oeffne(page);
  await richteEin(page);
  // Wartet, bis die App für den Offline-Betrieb gespeichert ist.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await context.setOffline(true);
  await page.reload();
  await gehe(page, 'Einkauf');
  await expect(page.getByText('Du bist offline.')).toBeVisible();
  const erste = page.getByRole('checkbox').first();
  const name = await erste.innerText();
  await erste.click();
  await expect(erste).toBeChecked();
  await page.getByRole('textbox', { name: 'Eigener Artikel' }).fill('Kaffee');
  await page.getByRole('button', { name: 'Dazu' }).click();
  await page.getByRole('checkbox', { name: 'Kaffee' }).click();

  // Fehlender Grundvorrat kommt mit Preis auf die Liste und erhöht die Summe.
  const summe = async () => Number((await page.getByText(/^ca\. \d+,\d\d\s€$/).innerText()).replace(/[^\d]/g, ''));
  const vorher = await summe();
  await page.getByRole('button', { name: 'Fehlt: Rapsöl' }).click();
  await expect(page.getByRole('checkbox', { name: /Rapsöl/ })).toBeVisible();
  await expect.poll(summe).toBeGreaterThan(vorher);

  await page.reload();
  await expect(page.getByRole('checkbox', { name: name.split('\n')[0]! }).first()).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Kaffee' })).toBeChecked();

  // Jeder Preis zeigt Herkunft und Datum.
  await page.getByRole('button', { name: /Preis und Verwendung/ }).first().click();
  await expect(page.getByRole('dialog')).toContainText(new RegExp(`geschätzt.*Stand ${STAND}`, 's'));
  await page.getByRole('button', { name: 'Schließen' }).click();
  await gehe(page, 'Rezepte');
  await expect(page.getByText(/^\d+ Gerichte$/)).toBeVisible();
});

test('Neue Allergie: Plan warnt und ersetzt', async ({ page }) => {
  await oeffne(page);
  await richteEin(page, { essen: [/^Vegan/] });
  await expect.poll(() => titel(page)).toHaveLength(4);
  await gehe(page, 'Profil');
  await page.getByRole('link', { name: /Essen und Allergien/ }).click();
  await page.getByRole('button', { name: 'Soja', exact: true }).click();
  await page.getByRole('button', { name: /^Gluten/ }).click();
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
  await expect(page.getByRole('main')).not.toContainText(/Tofu|Spaghetti|Penne|Couscous/);
});

test('Zu kleines Budget: Hinweis und Lösungen helfen', async ({ page }) => {
  await oeffne(page);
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
  await expect(page.getByRole('button', { name: 'Los geht’s' })).toBeVisible();
});
