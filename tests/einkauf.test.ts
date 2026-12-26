import { describe, expect, it } from 'vitest';
import { einkaufsliste, preisJePortion } from '../src/domain/einkauf';
import { listeAlsText } from '../src/domain/teilen';
import type { Mahlzeit } from '../src/domain/typen';
import { miniKatalog } from './hilfe';

const katalog = miniKatalog(
  [
    { id: 'nudeln', preise: { 500: 95 } },
    { id: 'paprika', einheit: 'stk', abteilung: 'obst_gemuese', preise: { 1: 79, 3: 189 } },
    { id: 'oel', einheit: 'ml', abteilung: 'gewuerze', grundvorrat: true, preise: { 1000: 189 } },
    { id: 'raetsel', preise: {}, packungen: [{ menge: 100, art: 'Tüte' }] },
  ],
  [
    { id: 'a', zutaten: [{ id: 'nudeln', menge: 250 }, { id: 'paprika', menge: 1 }, { id: 'oel', menge: 15 }] },
    { id: 'b', zutaten: [{ id: 'nudeln', menge: 300 }, { id: 'paprika', menge: 1 }] },
    { id: 'c', zutaten: [{ id: 'raetsel', menge: 150 }] },
  ],
);
const m = (rezeptId: string, portionen: number, tag = '2026-12-28'): Mahlzeit => ({ tag, rezeptId, portionen, fest: false });
const alle = (l: ReturnType<typeof einkaufsliste>) => l.gruppen.flatMap((g) => g.positionen);

describe('Einkaufsliste', () => {
  it('fasst gleiche Zutaten zusammen und rechnet erst dann Packungen', () => {
    const l = einkaufsliste([m('a', 2), m('b', 2, '2026-12-29')], katalog);
    const nudeln = alle(l).find((p) => p.zutat.id === 'nudeln')!;
    expect(nudeln).toMatchObject({ bedarf: 550, gekauft: 1000, rest: 450, cent: 190 });
    expect(nudeln.fuer).toHaveLength(2);
    expect(l.summe).toBe(190 + 158);
  });
  it('rechnet Portionen um', () => {
    const l = einkaufsliste([m('a', 5)], katalog);
    expect(alle(l).find((p) => p.zutat.id === 'nudeln')!.bedarf).toBe(625);
    const paprika = alle(l).find((p) => p.zutat.id === 'paprika')!;
    expect(paprika).toMatchObject({ bedarf: 2.5, gekauft: 3, rest: 0.5, cent: 189 });
  });
  it('zählt Grundvorrat nur, wenn er fehlt', () => {
    const ohne = einkaufsliste([m('a', 2)], katalog);
    expect(ohne.grundvorrat.map((p) => p.zutat.id)).toEqual(['oel']);
    expect(ohne.summe).toBe(95 + 79);
    expect(einkaufsliste([m('a', 2)], katalog, new Set(['oel'])).summe).toBe(95 + 79 + 189);
  });
  it('sortiert nach Abteilungen: Gemüse vor Vorrat', () => {
    expect(einkaufsliste([m('a', 2)], katalog).gruppen.map((g) => g.abteilung)).toEqual(['obst_gemuese', 'vorrat']);
  });
  it('kennzeichnet Schätzungen und fehlende Preise, statt sie zu verstecken', () => {
    const l = einkaufsliste([m('c', 2)], katalog);
    expect(l).toMatchObject({ summe: 0, anzahlOhnePreis: 1 });
    expect(alle(l)[0]).toMatchObject({ ohnePreis: true, gekauft: 200 });
    expect(einkaufsliste([m('a', 2)], katalog).geschaetzt).toBe(true);
  });
  it('ist die Summe der Positionen und immer ganze Cent', () => {
    const l = einkaufsliste([m('a', 3), m('b', 1)], katalog);
    expect(l.summe).toBe(alle(l).reduce((s, p) => s + p.cent, 0));
    expect(Number.isInteger(l.summe)).toBe(true);
  });
});

describe('Preis je Portion', () => {
  const r = (id: string) => katalog.rezepte.get(id)!;
  it('zählt nur, was in den Topf kommt', () => {
    // 250 von 500 g Nudeln (95 ct) und eine Paprika (79 ct), Öl ist Grundvorrat.
    expect(preisJePortion(r('a'), 2, katalog)).toBe(Math.round((95 / 2 + 79) / 2));
  });
  it('nennt keinen Preis, wenn eine Zutat keinen hat', () => {
    expect(preisJePortion(r('c'), 2, katalog)).toBeNull();
  });
});

describe('Liste als Text', () => {
  it('lässt Erledigtes weg und nennt eigene Artikel', () => {
    const text = listeAlsText('2026-12-28', einkaufsliste([m('a', 2)], katalog), (id) => id === 'paprika', ['Zahnpasta']);
    expect(text).toBe('Einkaufsliste, 28. Dez. bis 3. Jan.\n\nNudeln, Reis, Konserven\n- nudeln: 1 × Packung, 500\u00a0g\n\nAußerdem\n- Zahnpasta');
  });
});
