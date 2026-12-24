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

export async function richteEin(page: Page, o: { essen?: (string | RegExp)[]; budgetRunter?: number } = {}) {
  await page.getByRole('button', { name: 'Los geht’s' }).click();
  for (let i = 0; i < (o.budgetRunter ?? 0); i++) await page.getByRole('button', { name: 'Budget: weniger' }).click();
  await page.getByRole('button', { name: 'Weiter' }).click();
  await page.getByRole('button', { name: 'Weiter' }).click();
  for (const name of o.essen ?? []) await page.getByRole('button', { name }).click();
  await page.getByRole('button', { name: 'Weiter' }).click();
  await page.getByRole('button', { name: 'Woche planen' }).click();
  await expect(page.getByRole('heading', { name: 'Diese Woche' })).toBeVisible();
}

export const titel = (page: Page) => page.locator('ol a[href^="#/rezepte/"] .font-titel').allTextContents();
export const gehe = (page: Page, name: string) => page.getByRole('navigation').getByRole('link', { name }).click();
