import { describe, expect, it } from 'vitest';
import { guenstigstePackungen } from '../src/domain/packungen';
import { zufall } from '../src/domain/zufall';

const p = (menge: number, cent: number) => ({ menge, cent, art: 'Packung' });

describe('Packungen', () => {
  it('kauft ganze Packungen und nennt den Rest', () => {
    const k = guenstigstePackungen(620, [p(500, 95)])!;
    expect(k).toMatchObject({ cent: 190, gekauft: 1000, rest: 380 });
    expect(k.packungen).toEqual([{ menge: 500, cent: 95, art: 'Packung', anzahl: 2 }]);
  });
  it('mischt Größen, wenn das billiger ist', () => {
    expect(guenstigstePackungen(4, [p(1, 79), p(3, 189)])!.cent).toBe(268);
    expect(guenstigstePackungen(1, [p(1, 79), p(3, 189)])!.cent).toBe(79);
  });
  it('nimmt die große Packung, wenn sie billiger ist als mehrere kleine', () => {
    const k = guenstigstePackungen(7, [p(1, 20), p(10, 129)])!;
    expect(k).toMatchObject({ cent: 129, rest: 3 });
  });
  it('wählt bei gleichem Preis weniger Rest', () => {
    expect(guenstigstePackungen(100, [p(100, 50), p(400, 50)])!.gekauft).toBe(100);
  });
  it('kauft bei genau passender Menge nichts zu viel, auch mit Kommazahlen', () => {
    expect(guenstigstePackungen(0.1 + 0.2, [p(0.3, 10)])!.cent).toBe(10);
    expect(guenstigstePackungen(500 / 3 * 3, [p(500, 95)])!.cent).toBe(95);
  });
  it('braucht nichts bei Bedarf null und meldet fehlende Preise', () => {
    expect(guenstigstePackungen(0, [p(1, 1)])!.cent).toBe(0);
    expect(guenstigstePackungen(5, [])).toBeNull();
  });
  it('findet immer das Optimum (Vergleich mit Durchprobieren)', () => {
    const rnd = zufall('packungen');
    for (let i = 0; i < 2000; i++) {
      const sorten = Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => p(1 + Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 200)));
      const bedarf = 1 + Math.floor(rnd() * 30);
      const kosten = Array<number>(bedarf + 1).fill(Infinity);
      kosten[0] = 0;
      for (let b = 1; b <= bedarf; b++) for (const s of sorten) kosten[b] = Math.min(kosten[b]!, kosten[Math.max(0, b - s.menge)]! + s.cent);
      const k = guenstigstePackungen(bedarf, sorten)!;
      expect(k.cent).toBe(kosten[bedarf]);
      expect(k.gekauft).toBeGreaterThanOrEqual(bedarf);
      expect(k.packungen.reduce((s, x) => s + x.anzahl * x.cent, 0)).toBe(k.cent);
    }
  });
});
