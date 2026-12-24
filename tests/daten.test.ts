import { describe, expect, it } from 'vitest';
import richtpreise from '../data/richtpreise.json';
import { KATALOG } from '../src/data/katalog';
import { ZUTATEN } from '../src/data/zutaten';
import { PAKET_01 } from '../src/data/rezepte/paket-01';
import { ernaehrungsform, passt } from '../src/domain/filter';
import { ALLERGENE, type Ernaehrung } from '../src/domain/typen';
import { PROFIL } from './hilfe';

const rezepte = [...KATALOG.rezepte.values()];

describe('Zutaten', () => {
  it('haben eindeutige IDs', () => expect(KATALOG.zutaten.size).toBe(ZUTATEN.length));
  it('haben für jede Packung einen Richtpreis in ganzen Cent', () => {
    for (const z of ZUTATEN) {
      expect(z.packungen.length, z.id).toBeGreaterThan(0);
      for (const p of z.packungen) {
        const preis = KATALOG.preis(z.id, p.menge);
        expect(preis, `${z.id} ${p.menge}`).toBeDefined();
        expect(Number.isInteger(preis!.cent) && preis!.cent > 0).toBe(true);
        expect(preis).toMatchObject({ quelle: 'geschaetzt', stand: richtpreise.stand });
      }
    }
  });
  it('passen genau zur Preistabelle', () => {
    expect(Object.keys(richtpreise.preise).sort()).toEqual(ZUTATEN.map((z) => z.id).sort());
    for (const z of ZUTATEN) expect(Object.keys(richtpreise.preise[z.id as keyof typeof richtpreise.preise]).map(Number).sort((a, b) => a - b)).toEqual(z.packungen.map((p) => p.menge).sort((a, b) => a - b));
  });
  it('werden alle in einem Rezept verwendet oder sind Grundvorrat', () => {
    const benutzt = new Set(rezepte.flatMap((r) => r.zutaten.map((z) => z.id)));
    expect(ZUTATEN.filter((z) => !z.grundvorrat && !benutzt.has(z.id)).map((z) => z.id)).toEqual([]);
  });
  it('nennen keinen Käse vegetarisch, der immer mit tierischem Lab entsteht', () => {
    for (const z of ZUTATEN) if (z.herkunft === 'vegetarisch') expect([z.name, ...z.synonyme].join(' ')).not.toMatch(/parmesan|parmigiano|grana|pecorino|gorgonzola/i);
  });
  it('mit heiklen Namen tragen die richtigen Allergene', () => {
    const regeln: [RegExp, (typeof ALLERGENE)[number]][] = [
      [/milch$|butter$|sahne|schmand|joghurt|käse|feta/i, 'milch'], [/spaghetti|penne|couscous|spätzle|schupfnudel|weizen|sojasauce/i, 'gluten'],
      [/^eier|spätzle|schupfnudel/i, 'eier'], [/tofu|soja/i, 'soja'], [/lachs|thunfisch/i, 'fisch'], [/erdnuss/i, 'erdnuesse'],
      [/senf/i, 'senf'], [/brühe/i, 'sellerie'],
    ];
    for (const z of ZUTATEN) {
      if (/kokosmilch|erdnussbutter/i.test(z.name)) {
        expect(z.allergene).not.toContain('milch');
        continue;
      }
      for (const [muster, allergen] of regeln) if (muster.test(z.name)) expect(z.allergene, z.name).toContain(allergen);
    }
  });
});

describe('Rezepte', () => {
  it('sind mindestens 20 mit eindeutigen IDs und Titeln', () => {
    expect(PAKET_01.length).toBeGreaterThanOrEqual(20);
    expect(new Set(PAKET_01.map((r) => r.id)).size).toBe(PAKET_01.length);
    expect(new Set(PAKET_01.map((r) => r.titel)).size).toBe(PAKET_01.length);
  });
  it.each(rezepte.map((r) => [r.id, r] as const))('%s ist vollständig', (_, r) => {
    for (const z of r.zutaten) {
      expect(KATALOG.zutaten.has(z.id), z.id).toBe(true);
      expect(z.menge).toBeGreaterThan(0);
    }
    expect(new Set(r.zutaten.map((z) => z.id)).size).toBe(r.zutaten.length);
    expect(r.zutaten.some((z) => z.id === r.hauptzutat)).toBe(true);
    // Höchstens 10 Zutaten plus Grundvorrat.
    expect(r.zutaten.filter((z) => !KATALOG.zutaten.get(z.id)!.grundvorrat).length).toBeLessThanOrEqual(10);
    expect(r.schritte.length).toBeGreaterThanOrEqual(3);
    expect(r.zeit.gesamt).toBeGreaterThanOrEqual(r.zeit.aktiv);
    const laengster = Math.max(...r.schritte.map((x) => x.timerMin ?? 0));
    expect(r.zeit.gesamt).toBeGreaterThanOrEqual(laengster);
    // Reste laut BfR innerhalb von 2 bis 3 Tagen verbrauchen.
    expect(r.haltbarTage).toBeLessThanOrEqual(3);
  });
  it('nennen bei Fleisch und Fisch, wann es gar ist', () => {
    for (const r of rezepte) {
      const g = r.zutaten.flatMap((z) => KATALOG.zutaten.get(z.id)!.gruppen ?? []);
      const text = r.schritte.map((s) => s.text).join(' ');
      if (g.includes('gefluegel')) expect(text, r.id).toMatch(/nicht mehr rosa.*70 °C/);
      if (g.includes('hack')) expect(text, r.id).toMatch(/nicht(s)? mehr rosa/);
      if (r.zutaten.some((z) => z.id === 'lachsfilet_tk')) expect(text).toMatch(/70 °C/);
    }
  });
  it.each([['vegan', 7], ['vegetarisch', 12], ['pescetarisch', 14], ['alles', 20]] as [Ernaehrung, number][])('%s: mindestens %i Gerichte', (ernaehrung, n) => {
    expect(rezepte.filter((r) => passt(r, { ...PROFIL, ernaehrung }, KATALOG)).length).toBeGreaterThanOrEqual(n);
  });
  it('leiten die Ernährungsform aus den Zutaten ab', () => {
    const form = (id: string) => ernaehrungsform(KATALOG.rezepte.get(id)!, KATALOG);
    expect(form('rote-linsen-kokos-suppe')).toBe('vegan');
    expect(form('kaesespaetzle-roestzwiebeln')).toBe('vegetarisch');
    expect(form('thunfisch-tomaten-penne')).toBe('fisch');
    expect(form('schupfnudel-sauerkraut-pfanne')).toBe('fleisch');
  });
});
