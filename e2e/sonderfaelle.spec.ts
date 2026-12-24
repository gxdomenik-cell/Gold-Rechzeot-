import { expect, test } from '@playwright/test';
import { gehe, oeffne, richteEin, titel } from './hilfe';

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

test('Kein Gericht passt: Hinweis statt Sackgasse', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  await gehe(page, 'Profil');
  await page.getByRole('link', { name: /Küche und Vorlieben/ }).click();
  await page.getByRole('button', { name: 'Herd' }).click();
  await page.getByRole('button', { name: 'Ofen' }).click();
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  await gehe(page, 'Woche');
  await page.getByRole('button', { name: 'Unpassende entfernen' }).click();
  await expect(page.getByText('Entfernt, weil es nicht mehr zu dir passt:')).toBeVisible();
  await expect(page.getByText('Zu deinen Angaben passt noch kein Gericht.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Woche planen' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Zum Profil' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Profil' })).toBeVisible();
});

test('Gestrichener Tag bleibt frei, wenn nur Unpassendes ersetzt wird', async ({ page }) => {
  await oeffne(page);
  await richteEin(page, { essen: [/^Vegan/] });
  await expect.poll(() => titel(page)).toHaveLength(4);
  const plan = await titel(page);
  await page.getByRole('button', { name: `Ändern: ${plan[2]}` }).click();
  await page.getByRole('button', { name: /^Gericht streichen/ }).click();
  await expect.poll(() => titel(page)).toHaveLength(3);
  await gehe(page, 'Profil');
  await page.getByRole('link', { name: /Essen und Allergien/ }).click();
  await page.getByRole('button', { name: 'Tofu', exact: true }).click();
  await page.getByRole('button', { name: 'Hülsenfrüchte', exact: true }).click();
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  await gehe(page, 'Woche');
  await page.getByRole('button', { name: 'Unpassende ersetzen' }).click();
  await expect(page.getByText(/nicht mehr zu deinen Angaben/)).toHaveCount(0);
  await expect(page.locator('ol > li').nth(3).getByRole('link')).toHaveCount(0);
});

test('Mehr Portionen nach dem Einkauf: nur das Fehlende', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  await gehe(page, 'Einkauf');
  const zeile = page.getByRole('checkbox', { name: /Hackfleisch|Spaghetti|Penne|Couscous/ }).first();
  const name = (await zeile.innerText()).split('\n')[0]!;
  await zeile.click();
  const gericht = /Hack/.test(name) ? /Hack/ : new RegExp(name);
  await gehe(page, 'Woche');
  await page.getByRole('button', { name: new RegExp(`^Ändern: .*${gericht.source}`) }).first().click();
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Portionen: mehr' }).click();
  await page.getByRole('button', { name: 'Schließen' }).click();
  await gehe(page, 'Einkauf');
  const jetzt = page.getByRole('checkbox', { name: new RegExp(name) }).first();
  await expect(jetzt).not.toBeChecked();
  await expect(jetzt).toContainText(/Noch 1 × .*der Rest ist im Korb/);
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

test('Zurück-Taste und Neuladen in der Einrichtung behalten die Angaben', async ({ page }) => {
  await oeffne(page);
  await page.getByRole('button', { name: 'Los geht’s' }).click();
  await page.getByRole('button', { name: 'Personen: mehr' }).click();
  await page.getByRole('button', { name: 'Weiter' }).click();
  await expect(page.getByRole('heading', { name: 'Kochtage' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('group', { name: 'Personen', exact: true })).toContainText('3');
  await page.reload();
  await expect(page.getByRole('group', { name: 'Personen', exact: true })).toContainText('3');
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
