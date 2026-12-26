import { expect, type Page } from '@playwright/test';

/** Dienstagabend. So gibt es in der Woche einen vergangenen Tag und vier Kochtage. */
export const JETZT = new Date('2026-12-29T17:00:00+01:00');

export async function oeffne(page: Page) {
  await page.clock.setFixedTime(JETZT);
  const fehler: string[] = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('console', (m) => m.type() === 'error' && fehler.push(m.text()));
  await page.goto('./');
  return fehler;
}

const FRAGEN = {
  start: 'Was gibt es diese Woche zu essen?', markt: 'Wo kaufst du ein?', budget: 'Was darf die Woche kosten?', tage: 'An welchen Tagen kochst du?', ernaehrung: 'Wie isst du?',
  allergien: 'Allergien oder Unverträglichkeiten?', abgelehnt: 'Was magst du nicht?', wichtig: 'Was ist dir wichtig?', kueche: 'Was steht in deiner Küche?',
};
export type Frage = keyof typeof FRAGEN;
export const ALLE_FRAGEN = Object.keys(FRAGEN) as Frage[];

/** Tippt sich in der Einrichtung bis zu einer Frage vor. */
export async function zurFrage(page: Page, frage: Frage) {
  const ueberschrift = page.getByRole('heading', { level: 1 });
  await expect(ueberschrift).toHaveText(new RegExp(Object.values(FRAGEN).map((f) => f.replace('?', '\\?')).join('|')));
  const jetzt = await ueberschrift.innerText();
  for (let i = Object.values(FRAGEN).indexOf(jetzt); i < ALLE_FRAGEN.indexOf(frage); i++) {
    await page.getByRole('button', { name: i === 0 ? 'Los geht’s' : 'Weiter', exact: true }).click();
    await expect(ueberschrift).toHaveText(FRAGEN[ALLE_FRAGEN[i + 1]!]);
  }
}

export async function richteEin(page: Page, o: { essen?: RegExp; allergien?: (string | RegExp)[]; budgetRunter?: number } = {}) {
  if (o.budgetRunter) await zurFrage(page, 'budget');
  for (let i = 0; i < (o.budgetRunter ?? 0); i++) await page.getByRole('button', { name: 'Budget: weniger' }).click();
  if (o.essen) {
    await zurFrage(page, 'ernaehrung');
    await page.getByRole('button', { name: o.essen }).click();
  }
  if (o.allergien) {
    await zurFrage(page, 'allergien');
    await page.getByRole('button', { name: 'Ja', exact: true }).click();
  }
  for (const name of o.allergien ?? []) await page.getByRole('button', { name }).click();
  await zurFrage(page, 'kueche');
  await page.getByRole('button', { name: 'Woche planen' }).click();
  await expect(page.getByRole('heading', { name: 'Diese Woche', exact: true })).toBeVisible();
}

export const titel = (page: Page) => page.locator('ol [data-titel]').allTextContents();
export const gehe = (page: Page, name: string) => page.getByRole('navigation').getByRole('link', { name }).click();
/** Öffnet „Ändern“ für ein Gericht. */
export const aendere = (page: Page, gericht: string) => page.getByRole('button', { name: `Ändern: ${gericht}`, exact: true }).click();
export const schliesse = (page: Page) => page.getByRole('button', { name: 'Schließen' }).click();
/** Wechselt auf der Rezeptseite zu den Schritten und wartet, bis sie da sind. */
export async function zurZubereitung(page: Page) {
  await page.getByRole('button', { name: 'Zubereitung', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'So geht’s' })).toBeVisible();
}
