import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { geraeteAus } from '../scripts/sammlung/geraete.mjs';
import { KATALOG } from '../src/data/katalog';
import { AUSSTATTUNGEN, bedarf, ergaenze, fehlendeGeraete, GERAETEGRUPPEN } from '../src/domain/kueche';
import { ernaehrungsform, passt } from '../src/domain/filter';
import { GERAETE, type Geraet } from '../src/domain/typen';
import { lies, PROFIL, SAMMLUNG } from './hilfe';

const rezepte = [...KATALOG.rezepte.values()];
const planbar = rezepte.filter((r) => r.planbar);
const passend = (geraete: readonly Geraet[]) => planbar.filter((r) => passt(r, { ...PROFIL, geraete: [...geraete] }, KATALOG)).length;

describe('Geräte aus dem Rezept lesen', () => {
  const liste = (zeilen: string[], schritte: string[] = ['Alles verrühren.']) => geraeteAus(`== Kochgeschirr ==\n${zeilen.map((z) => `* ${z}`).join('\n')}\n== Zubereitung ==\n`, schritte);
  it.each([
    [['1 Topf', '1 Reibe'], [['topf'], ['reibe']]],
    [['1 Küchenmaschine mit Rührbesen oder Handrührer mit Rührbesen'], [['kuechenmaschine', 'handruehr']]],
    [['1 [[Zutat:Wok|Wok]] oder 1 Pfanne'], [['wok', 'pfanne']]],
    [['1 Topf', '1 Topf oder 1 Pfanne'], [['topf']]],
    // Ohne Gerät geht es auch: kein Bedarf.
    [['1 Mixer oder 1 Gabel'], []],
    [['evtl. 1 Mixer', '1 Eismaschine (optional)', '1 Grillzange', '1 Mikrowellengeschirr'], []],
    [['1 Grillpfanne'], [['pfanne']]],
    [['1 Springform (ggf. mit Backpapier belegt)'], []],
  ] as [string[], string[][]][])('%j', (zeilen, erwartet) => expect(liste(zeilen)).toEqual(erwartet));
  it('erkennt Herd, Ofen und Grill an den Schritten', () => {
    expect(liste(['1 Topf'], ['Die Nudeln kochen.'])).toEqual([['herd'], ['topf']]);
    expect(liste(['1 Auflaufform'], ['Das Backrohr auf 180 Grad vorheizen.'])).toEqual([['ofen'], ['auflaufform']]);
    expect(liste(['2 Fischwender'], ['Auf dem Grill 13 Minuten garen.'])).toEqual([['grill']]);
    expect(liste(['1 Pfanne'], ['Das Fleisch braten.', 'Im Backofen warm halten.'])).toEqual([['herd'], ['pfanne']]);
  });
});

describe('Küche', () => {
  it('zeigt jedes Gerät genau einmal', () => {
    expect(GERAETEGRUPPEN.flatMap((g) => g.geraete).toSorted()).toEqual([...GERAETE].toSorted());
    expect([...SAMMLUNG.geraete].toSorted()).toEqual([...GERAETE].toSorted());
  });
  it('fragt nur nach Geräten, die ein Rezept braucht', () => {
    const benutzt = new Set(rezepte.flatMap((r) => r.geraete.flat()));
    expect(GERAETE.filter((g) => !benutzt.has(g))).toEqual([]);
  });
  it('nimmt sinnvollen Ersatz und sagt sonst, was fehlt', () => {
    const r = { geraete: ['herd', ['wok', 'topf'], 'stabmixer', 'springform'] as (Geraet | Geraet[])[] };
    expect(bedarf(r, ['herd', 'pfanne', 'standmixer']).map((b) => b.nimm)).toEqual(['herd', 'pfanne', 'standmixer', null]);
    expect(fehlendeGeraete(r, ['herd', 'pfanne', 'standmixer'])).toEqual(['springform']);
  });
  it('plant mit der üblichen Küche fast alles, mit weniger entsprechend weniger', () => {
    const [wenig, ueblich, alles] = [AUSSTATTUNGEN.noetig, AUSSTATTUNGEN.ueblich, AUSSTATTUNGEN.alles].map((a) => passend(a.geraete)) as [number, number, number];
    expect(alles).toBe(planbar.length);
    expect(ueblich).toBeGreaterThan(planbar.length * 0.95);
    expect(wenig).toBeGreaterThan(300);
    expect(wenig).toBeLessThan(ueblich);
    expect(passend([])).toBeLessThan(10);
  });
  it('übernimmt die alte Angabe „Herd und Ofen“', () => {
    expect(ergaenze(['herd', 'ofen'])).toEqual(AUSSTATTUNGEN.ueblich.geraete);
    expect(ergaenze(['herd'])).not.toContain('ofen');
    expect(ergaenze(['herd'])).not.toContain('backblech');
    expect(ergaenze(['ofen'])).not.toContain('herd');
  });
});

describe('Fotos', () => {
  const dateien = new Set(readdirSync('public/fotos'));
  const pruefung = new Map(readFileSync('data/quelle/fotos-pruefung.txt', 'utf8').split('\n').filter((z) => z && !z.startsWith('#')).map((z) => {
    const [urteil, schluessel] = z.split('\t') as [string, string];
    return [createHash('sha1').update(schluessel).digest('hex').slice(0, 10), urteil];
  }));
  it('hat jedes Rezept', () => expect(rezepte.filter((r) => !r.foto).map((r) => r.titel)).toEqual([]));
  it('liegen alle im Ordner, und keines zu viel', () => {
    expect(SAMMLUNG.fotos.filter((f) => !dateien.has(`${f}.webp`))).toEqual([]);
    expect(dateien.size).toBe(SAMMLUNG.fotos.length);
  });
  it('nennen Motiv, Urheber, Lizenz und Seite', () => {
    const { fotos } = lies<{ fotos: string[][] }>('../../data/fotos.json');
    for (const [, zeigt, urheber, lizenz, seite] of fotos) {
      expect(zeigt && urheber, seite).toBeTruthy();
      expect(lizenz, seite).toMatch(/^(CC BY(-SA)?( \d\.\d)?|CC0|gemeinfrei|Public Domain)$/i);
      expect(seite).toMatch(/^https:\/\/(www\.kochwiki\.org|de\.wikibooks\.org|commons\.wikimedia\.org)\//);
    }
  });
  it('zeigen bei Gerichten ohne Fleisch kein Fleisch und nie etwas Aussortiertes', () => {
    expect(SAMMLUNG.fotos.filter((f) => pruefung.get(f) === 'weg')).toEqual([]);
    const falsch = rezepte.filter((r) => {
      const [urteil, form] = [pruefung.get(r.foto?.datei ?? ''), ernaehrungsform(r, KATALOG)];
      return (form === 'vegetarisch' || form === 'vegan') && (urteil === 'fleisch' || urteil === 'fisch');
    });
    expect(falsch.map((r) => r.titel)).toEqual([]);
    expect(rezepte.filter((r) => r.foto && !r.foto.eigen && pruefung.get(r.foto.datei) === 'eigen').map((r) => r.titel)).toEqual([]);
  });
});
