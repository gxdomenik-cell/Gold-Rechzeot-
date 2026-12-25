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

export async function richteEin(page: Page, o: { essen?: RegExp; allergien?: (string | RegExp)[]; budgetRunter?: number } = {}) {
  for (let i = 0; i < (o.budgetRunter ?? 0); i++) await page.getByRole('button', { name: 'Budget: weniger' }).click();
  if (o.essen) await page.getByRole('button', { name: o.essen }).click();
  if (o.allergien) await page.getByRole('button', { name: 'Ja', exact: true }).click();
  for (const name of o.allergien ?? []) await page.getByRole('button', { name }).click();
  await page.getByRole('button', { name: 'Woche planen' }).click();
  await expect(page.getByRole('heading', { name: 'Diese Woche', exact: true })).toBeVisible();
}

export const titel = (page: Page) => page.locator('ol [data-titel]').allTextContents();
export const gehe = (page: Page, name: string) => page.getByRole('navigation').getByRole('link', { name }).click();
/** Öffnet „Ändern“ für ein Gericht. */
export const aendere = (page: Page, gericht: string) => page.getByRole('button', { name: `Ändern: ${gericht}`, exact: true }).click();
export const schliesse = (page: Page) => page.getByRole('button', { name: 'Schließen' }).click();
