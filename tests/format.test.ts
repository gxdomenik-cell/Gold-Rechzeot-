import { describe, expect, it } from 'vitest';
import { KATALOG } from '../src/data/katalog';
import { position } from '../src/domain/einkauf';
import { bruch, euro, menge, packungstext, resttext, rezeptmenge, schrittText, summe } from '../src/domain/format';
import { kochhinweise, resthinweis } from '../src/domain/texte';
import { startwoche } from '../src/store/haken';

/** Zahl und Einheit bleiben in einer Zeile. */
const fest = (s: string) => s.replace(' ', '\u00a0');
const zutat = (id: string) => KATALOG.zutaten.get(id)!;
const kauf = (id: string, n: number) => position(zutat(id), n, [], KATALOG);

describe('Anzeige', () => {
  it('schreibt Geld deutsch und kennzeichnet Schätzungen', () => {
    expect(euro(123456)).toBe('1.234,56\u00a0€');
    expect(summe(500, true)).toBe('ca. 5,00\u00a0€');
    expect(summe(500, false)).toBe('5,00\u00a0€');
  });
  it('zeigt Küchenbrüche', () => {
    expect([0.25, 0.5, 1, 1.5, 2.33, 2.95, 0.05].map(bruch)).toEqual(['¼', '½', '1', '1½', '2⅓', '3', '¼']);
  });
  it('rundet Mengen wie auf der Küchenwaage', () => {
    expect([menge(187, 'g'), menge(1500, 'g'), menge(1000, 'ml'), menge(12.4, 'g'), menge(2.5, 'g')]).toEqual(['185 g', '1,5 kg', '1 l', '12 g', '2,5 g'].map(fest));
  });
  it('rechnet Zutaten und Schritte auf Portionen um', () => {
    expect(rezeptmenge({ id: 'zwiebel', menge: 1 }, zutat('zwiebel'), 1)).toEqual({ menge: '1', name: 'Zwiebel' });
    expect(rezeptmenge({ id: 'zwiebel', menge: 1 }, zutat('zwiebel'), 2)).toEqual({ menge: '2', name: 'Zwiebeln' });
    expect(rezeptmenge({ id: 'knoblauch', menge: 1 }, zutat('knoblauch'), 3).menge).toBe('3 Zehen');
    expect(rezeptmenge({ id: 'rapsoel', menge: 15, mass: [1, 'EL'] }, zutat('rapsoel'), 1.5).menge).toBe('1½ EL');
    expect(rezeptmenge({ id: 'salz', menge: 5, mass: [0, 'nach Geschmack'] }, zutat('salz'), 9).menge).toBe('nach Geschmack');
    expect(schrittText('Mit {600 ml} Wasser', 2)).toBe('Mit 1,2\u00a0l Wasser');
  });
  it('lässt nach dem Umrechnen keine Platzhalter stehen', () => {
    for (const r of KATALOG.rezepte.values()) for (const f of [0.5, 1, 3]) for (const s of r.schritte) expect(schrittText(s.text, f)).not.toMatch(/[{}]/);
  });
  it('beschreibt Packungen und Reste', () => {
    expect(packungstext(kauf('kichererbsen', 300))).toBe('2 × Dose, 240\u00a0g abgetropft');
    expect(resttext(kauf('kichererbsen', 300))).toBe('180\u00a0g');
    expect(resttext(kauf('kichererbsen', 240))).toBeNull();
    expect(packungstext(kauf('zwiebel', 2))).toBe('2 Stück');
    expect(packungstext(kauf('butter', 20))).toBe('1 × Stück, 250\u00a0g');
    for (const z of KATALOG.zutaten.values()) if (z.einheit !== 'stk') expect(packungstext(kauf(z.id, 1)), z.id).not.toMatch(/\d Stück/);
  });
});

describe('Hinweise', () => {
  it('kommen aus den Zutaten', () => {
    for (const r of KATALOG.rezepte.values()) {
      const text = kochhinweise(r, KATALOG).join(' ');
      const gruppen = r.zutaten.flatMap((z) => zutat(z.id).gruppen ?? []);
      expect(text.includes('Geflügel'), r.id).toBe(gruppen.includes('gefluegel'));
      expect(text.includes('Hackfleisch'), r.id).toBe(gruppen.includes('hack'));
      expect(resthinweis(r)).toMatch(/7\u00a0°C/);
    }
  });
  it('erinnern bei veganen Gerichten an vegane Brühe', () => {
    expect(kochhinweise(KATALOG.rezepte.get('rote-linsen-kokos-suppe')!, KATALOG).join(' ')).toMatch(/veganen Sorte: Gemüsebrühe/);
  });
});

describe('Startwoche', () => {
  const p = { ersterTag: 1, kochtage: [1, 2, 3, 4, 5] } as const;
  it('zeigt die laufende Woche, solange noch ein Kochtag kommt', () => {
    expect(startwoche({ ...p, kochtage: [...p.kochtage] }, '2027-01-01')).toBe('2026-12-28');
    expect(startwoche({ ...p, kochtage: [...p.kochtage] }, '2027-01-02')).toBe('2027-01-04');
  });
});
