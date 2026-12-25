import { describe, expect, it } from 'vitest';
import { ZUTATEN } from '../src/data/zutaten';
import { position } from '../src/domain/einkauf';
import { bruch, dauer, euro, menge, packungstext, resttext, skaliereZeile, summe } from '../src/domain/format';
import { kochhinweise } from '../src/domain/texte';
import { startwoche } from '../src/store/haken';
import { dauerImText } from '../src/views/Kochen';
import { TESTKATALOG as KATALOG } from './hilfe';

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
  it.each([
    ['500 g Mehl', 0.5, '250 g Mehl'], ['2–3 EL Öl', 2, '4–6 EL Öl'], ['½ Bund Petersilie', 2, '1 Bund Petersilie'], ['1 Zwiebel', 1.5, '1½ Zwiebel'], ['1–5 Knoblauchzehen', 0.4, '⅓–2 Knoblauchzehen'], ['3 Paprika', 0.4, '1¼ Paprika'], ['12 Eier', 0.4, '5 Eier'], ['1–2 Prisen Salz', 0.1, '¼ Prisen Salz'], ['1,2 kg Mehl', 2, '2,4 kg Mehl'], ['0,5 l Milch', 0.5, '¼ l Milch'],
    ['Salz und Pfeffer', 3, 'Salz und Pfeffer'], ['Etwas Öl für 2 Pfannen', 2, 'Etwas Öl für 2 Pfannen'], ['400 g Tomaten', 1, '400 g Tomaten'], ['500g Hackfleisch', 2, '1000g Hackfleisch'], ['eine Zwiebel', 2, '2 Zwiebel'], ['je 1 rote und gelbe Paprika', 2, 'je 2 rote und gelbe Paprika'],
    ['1 ½ Tassen Milch', 2, '1 ½ Tassen Milch'], ['1 große Dose', 0.5, '½ große Dose'], ['Eier, 3 Stück', 2, 'Eier, 3 Stück'], ['Einlage nach Wahl', 2, 'Einlage nach Wahl'],
    ['250 bis 300 g Mehl', 2, '500 bis 600 g Mehl'], ['1 rote und 1 grüne Paprika', 2, '2 rote und 2 grüne Paprika'], ['2 EL Öl oder 30 g Butter', 2, '4 EL Öl oder 60 g Butter'],
    ['2 Steaks (à 150 g)', 2, '4 Steaks (à 150 g)'], ['1 Stück Ingwer, 2 bis 3 cm', 2, '2 Stück Ingwer, 2 bis 3 cm'], ['1 Kürbis und 20 Minuten Zeit', 2, '2 Kürbis und 20 Minuten Zeit'],
  ])('rechnet „%s“ mal %d um', (zeile, faktor, neu) => expect(skaliereZeile(zeile, faktor)).toBe(neu));
  it('schreibt Zeiten verständlich', () => {
    expect([20, 75, 90, 120, 150, 0, 4320].map(dauer)).toEqual(['20 Min.', '75 Min.', '1 Std. 30 Min.', '2 Std.', '2 Std. 30 Min.', 'Zeit steht im Rezept', '3 Tage']);
  });
  it('findet Zeiten für den Timer', () => {
    expect(['Etwa 20 Minuten kochen.', '10–15 Min. backen', '1 Stunde ruhen lassen', '1,5 Stunden schmoren', 'Bei 180 °C backen', '3 Tage ziehen lassen', '1 Stunde 40 Minuten garen', 'Eine halbe Stunde kochen', '1 Std. und 15 Min. backen', 'Keine Minute länger'].map(dauerImText)).toEqual([20, 10, 60, 90, undefined, undefined, 100, 30, 75, undefined]);
  });
  it('beschreibt Packungen und Reste', () => {
    expect(packungstext(kauf('kichererbsen', 300))).toBe('2 × Dose, 240\u00a0g abgetropft');
    expect(resttext(kauf('kichererbsen', 300))).toBe('180\u00a0g');
    expect(resttext(kauf('kichererbsen', 240))).toBeNull();
    expect(packungstext(kauf('zwiebel', 2))).toBe('2 Stück');
    expect(packungstext(kauf('butter', 20))).toBe('1 × Stück, 250\u00a0g');
    for (const z of ZUTATEN) if (z.einheit !== 'stk') expect(packungstext(kauf(z.id, 1)), z.id).not.toMatch(/\d Stück/);
  });
});

describe('Hinweise', () => {
  it('kommen aus den Zutaten', () => {
    for (const r of KATALOG.rezepte.values()) {
      const text = kochhinweise(r, KATALOG).join(' ');
      const gruppen = r.zutaten.flatMap((z) => zutat(z.id).gruppen ?? []);
      expect(text.includes('Geflügel'), r.id).toBe(gruppen.includes('gefluegel'));
      expect(text.includes('Hackfleisch'), r.id).toBe(gruppen.includes('hack'));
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
