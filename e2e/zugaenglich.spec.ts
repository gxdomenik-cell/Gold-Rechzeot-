import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ALLE_FRAGEN, gehe, oeffne, richteEin, schliesse, zurFrage, zurZubereitung } from './hilfe';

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
      for (const frage of ALLE_FRAGEN) {
        await zurFrage(page, frage);
        if (frage === 'budget') {
          for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Personen: mehr' }).click();
          for (let i = 0; i < 8; i++) await page.getByRole('button', { name: 'Budget: weniger' }).click();
        }
        if (frage === 'allergien') await page.getByRole('button', { name: 'Ja', exact: true }).click();
        if (frage === 'abgelehnt') await page.getByRole('button', { name: 'Tofu' }).click();
        await pruefe(page, `Einrichtung ${frage}`);
      }
      await richteEin(page);
      await page.getByRole('button', { name: /^Ändern/ }).nth(1).click();
      await page.getByRole('button', { name: /^Festhalten/ }).click();
      await pruefe(page, 'Tagesblatt');
      await schliesse(page);
      await pruefe(page, 'Woche');
      await page.getByRole('link', { name: 'Alle Wochen' }).click();
      await expect(page.getByRole('button', { name: /^Diese Woche/ })).toBeVisible();
      await pruefe(page, 'Alle Wochen');
      await page.getByRole('button', { name: /^Diese Woche/ }).click();
      await page.locator('ol > li').first().getByRole('link').first().click();
      await page.getByRole('button', { name: 'Favorit' }).click();
      await expect(page.getByRole('main').getByRole('listitem').first()).toBeVisible();
      await pruefe(page, 'Rezept, Zutaten');
      await zurZubereitung(page);
      await expect(page.locator('ol > li').first()).toBeVisible();
      await pruefe(page, 'Rezept, Zubereitung');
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
  /** Wie viele Pixel die Seite, ein fester Knopf oder ein Merkmal zu breit ist. Feste Knöpfe zählt der Browser nicht zur Seitenbreite. */
  const zuBreit = () => page.evaluate(() => Math.max(
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ...[...document.querySelectorAll('.leiste a, .leiste button')].map((e) => e.getBoundingClientRect().right - innerWidth),
    ...[...document.querySelectorAll('ol > li')].flatMap((li) => {
      const knopf = li.querySelector('button')?.getBoundingClientRect();
      const text = [...li.querySelectorAll('[data-titel], .rounded-full.whitespace-nowrap')].map((e) => e.getBoundingClientRect());
      return knopf ? text.filter((t) => t.right > knopf.left && t.left < knopf.right && t.bottom > knopf.top && t.top < knopf.bottom).map((t) => t.right - knopf.left) : [];
    }),
  ));
  for (const frage of ALLE_FRAGEN) {
    await zurFrage(page, frage);
    expect(await zuBreit(), frage).toBeLessThanOrEqual(0);
  }
  await richteEin(page);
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
  await page.evaluate(() => { location.hash = '#/wochen'; });
  await expect(page.getByRole('heading', { level: 1, name: 'Alle Wochen' })).toBeVisible();
  expect(await zuBreit(), 'Alle Wochen').toBeLessThanOrEqual(0);
  await gehe(page, 'Woche');
  await page.locator('ol > li').first().getByRole('link').first().click();
  expect(await zuBreit(), 'Zutaten').toBeLessThanOrEqual(0);
  await zurZubereitung(page);
  await expect(page.locator('ol > li').first()).toBeVisible();
  expect(await zuBreit(), 'Rezept').toBeLessThanOrEqual(0);
});
