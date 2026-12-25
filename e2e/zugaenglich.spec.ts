import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { gehe, oeffne, richteEin, schliesse } from './hilfe';

async function pruefe(page: Page, ort: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${ort}: ${v.id} ${n.target.join(' ')} ${n.failureSummary ?? ''}`))).toEqual([]);
  const maengel = await page.evaluate(() => {
    const klein = [...document.querySelectorAll<HTMLElement>('button, a, input')].filter((e) => {
      // Verweise mitten im Satz dürfen so hoch sein wie die Zeile.
      if (e.matches('p a') && getComputedStyle(e).display === 'inline') return false;
      const r = e.getBoundingClientRect();
      const huelle = e.closest('label')?.getBoundingClientRect();
      return r.width > 0 && (Math.max(r.height, huelle?.height ?? 0) < 43.5 || r.width < 43.5);
    }).map((e) => `zu klein: ${e.outerHTML.slice(0, 120)}`);
    const breite = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    return breite > 0 ? [...klein, `${breite} px zu breit`] : klein;
  });
  expect(maengel.map((m) => `${ort}: ${m}`)).toEqual([]);
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(colorScheme, () => {
    test.use({ colorScheme });
    test('Kontraste, Beschriftungen und Tippflächen', async ({ page }) => {
      test.setTimeout(60_000);
      await oeffne(page);
      await page.getByRole('button', { name: 'Ja', exact: true }).click();
      await pruefe(page, 'Start');
      await page.getByRole('button', { name: 'Nein', exact: true }).click();
      for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Personen: mehr' }).click();
      await richteEin(page, { budgetRunter: 8 });
      await page.getByRole('button', { name: /^Ändern/ }).nth(1).click();
      await page.getByRole('button', { name: /^Festhalten/ }).click();
      await pruefe(page, 'Tagesblatt');
      await schliesse(page);
      await pruefe(page, 'Woche');
      await page.locator('ol > li').first().getByRole('link').first().click();
      await expect(page.getByRole('heading', { name: 'So geht’s' })).toBeVisible();
      await expect(page.locator('ol > li').first()).toBeVisible();
      await page.getByRole('button', { name: 'Favorit' }).click();
      await pruefe(page, 'Rezept');
      await page.getByRole('button', { name: 'Einplanen' }).click();
      await pruefe(page, 'Einplanen');
      await schliesse(page);
      await page.getByRole('link', { name: 'Kochen' }).click();
      await expect(page.getByRole('heading', { name: /^Schritt 1/ })).toBeVisible();
      await pruefe(page, 'Kochen');
      await page.getByRole('button', { name: 'Kochen beenden' }).click();
      await gehe(page, 'Einkauf');
      await page.getByRole('checkbox').first().click();
      await page.getByText('Hast du das im Schrank?').click();
      await page.getByRole('button', { name: /^Fehlt:/ }).first().click();
      await pruefe(page, 'Einkauf');
      await gehe(page, 'Rezepte');
      await page.getByRole('button', { name: 'Passt zu mir' }).click();
      await pruefe(page, 'Rezepte');
      await gehe(page, 'Profil');
      await pruefe(page, 'Profil');
      for (const bereich of ['Haushalt und Budget', 'Kochtage', 'Essen und Allergien', 'Küche und Vorlieben']) {
        await page.getByRole('link', { name: new RegExp(bereich) }).click();
        await pruefe(page, bereich);
        await page.getByRole('button', { name: 'Zurück ohne Speichern' }).click();
      }
    });
  });
}

test('Große Schrift: nichts wird abgeschnitten', async ({ page }) => {
  await oeffne(page);
  await page.addStyleTag({ content: 'html{font-size:200%}' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'Start').toBeLessThanOrEqual(0);
  await richteEin(page);
  const zuBreit = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  for (const ort of ['Woche', 'Einkauf', 'Rezepte', 'Profil']) {
    await gehe(page, ort);
    await expect(page.locator('h1')).toBeVisible();
    expect(await zuBreit(), ort).toBeLessThanOrEqual(0);
  }
  for (const weg of ['profil/haushalt', 'profil/tage', 'profil/essen', 'profil/kueche']) {
    await page.evaluate((w) => { location.hash = `#/${w}`; }, weg);
    await expect(page.getByRole('button', { name: 'Speichern', exact: true })).toBeVisible();
    expect(await zuBreit(), weg).toBeLessThanOrEqual(0);
  }
  await gehe(page, 'Woche');
  await page.locator('ol > li').first().getByRole('link').first().click();
  await expect(page.getByRole('heading', { name: 'So geht’s' })).toBeVisible();
  await expect(page.locator('ol > li').first()).toBeVisible();
  expect(await zuBreit(), 'Rezept').toBeLessThanOrEqual(0);
});
