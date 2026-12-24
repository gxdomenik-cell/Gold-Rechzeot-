import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { gehe, oeffne, richteEin } from './hilfe';

async function pruefe(page: Page, ort: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${ort}: ${v.id} ${n.target.join(' ')} ${n.failureSummary ?? ''}`))).toEqual([]);
  const maengel = await page.evaluate(() => {
    const klein = [...document.querySelectorAll<HTMLElement>('button, a, input')].filter((e) => {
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
      await pruefe(page, 'Start');
      await page.getByRole('button', { name: 'Los geht’s' }).click();
      for (const schritt of ['Haushalt', 'Tage', 'Essen']) {
        await pruefe(page, schritt);
        await page.getByRole('button', { name: 'Weiter' }).click();
      }
      await pruefe(page, 'Küche');
      await page.goto('./');
      await richteEin(page, { budgetRunter: 8 });
      await page.getByRole('button', { name: /^Festhalten/ }).first().click();
      await pruefe(page, 'Woche');
      await page.getByRole('button', { name: /^Ändern/ }).first().click();
      await pruefe(page, 'Menü');
      await page.getByRole('button', { name: 'Schließen' }).click();
      await page.getByRole('link', { name: /Min\./ }).first().click();
      await expect(page.getByRole('heading', { name: 'So geht’s' })).toBeVisible();
      await pruefe(page, 'Rezept');
      await gehe(page, 'Einkauf');
      await page.getByRole('checkbox').first().click();
      await page.getByRole('button', { name: /^Fehlt:/ }).first().click();
      await pruefe(page, 'Einkauf');
      await gehe(page, 'Rezepte');
      await pruefe(page, 'Rezepte');
      await gehe(page, 'Profil');
      await pruefe(page, 'Profil');
    });
  });
}

test('Große Schrift: nichts wird abgeschnitten', async ({ page }) => {
  await oeffne(page);
  await richteEin(page);
  await page.addStyleTag({ content: 'html{font-size:200%}' });
  for (const ort of ['Woche', 'Einkauf', 'Rezepte', 'Profil']) {
    await gehe(page, ort);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), ort).toBeLessThanOrEqual(0);
  }
});
