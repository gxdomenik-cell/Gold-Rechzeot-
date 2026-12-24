import { KATALOG } from '../src/data/katalog';
import { ALLERGENE, ERNAEHRUNGEN, GERAETE, PRIORITAETEN, type Katalog, type Profil, type Rezept, type Wochentag, type Zutat } from '../src/domain/typen';

export const PROFIL: Profil = {
  personen: 2, budgetCent: 6000, markt: 'lidl', kochtage: [1, 2, 3, 4, 5], ersterTag: 1, ernaehrung: 'alles',
  allergien: [], abgelehnt: [], geraete: ['herd', 'ofen'], prioritaeten: ['guenstig'],
};

const teil = <T>(l: readonly T[], p: number, rnd: () => number) => l.filter(() => rnd() < p);

export function zufallsprofil(rnd: () => number): Profil {
  const ids = [...KATALOG.zutaten.keys()];
  const gruppen = ['gruppe:schwein', 'gruppe:fisch', 'gruppe:scharf', 'gruppe:tofu', 'gruppe:gefluegel'];
  return {
    personen: 1 + Math.floor(rnd() * 6),
    budgetCent: 1000 + Math.floor(rnd() * 120) * 100,
    markt: 'rewe',
    kochtage: teil([0, 1, 2, 3, 4, 5, 6] as Wochentag[], 0.6, rnd),
    ersterTag: Math.floor(rnd() * 7) as Wochentag,
    ernaehrung: ERNAEHRUNGEN[Math.floor(rnd() * ERNAEHRUNGEN.length)]!,
    allergien: teil(ALLERGENE, rnd() * 0.4, rnd),
    abgelehnt: [...teil(ids, 0.03, rnd), ...teil(gruppen, 0.1, rnd)],
    geraete: teil(GERAETE, 0.75, rnd),
    prioritaeten: teil(PRIORITAETEN, 0.4, rnd),
  };
}

/** Kleiner erfundener Katalog für nachrechenbare Beispiele. */
export function miniKatalog(zutaten: (Partial<Zutat> & { id: string; preise: Record<number, number> })[], rezepte: (Partial<Rezept> & { id: string })[]): Katalog {
  return {
    zutaten: new Map(zutaten.map(({ preise, ...z }) => [z.id, {
      name: z.id, synonyme: [], einheit: 'g', abteilung: 'vorrat', herkunft: 'pflanzlich', allergene: [],
      packungen: Object.keys(preise).map((m) => ({ menge: Number(m), art: 'Packung' })), ...z,
    } satisfies Zutat])),
    rezepte: new Map(rezepte.map((r) => [r.id, {
      titel: r.id, kurz: '', portionen: 2, zeit: { aktiv: 10, gesamt: 20 }, geraete: ['herd'], hauptzutat: r.id, zutaten: [],
      schritte: [], tags: [], haltbarTage: 2, einfrierbar: false, bild: { typ: 'pasta', grund: '#fff', akzente: [] }, ...r,
    } satisfies Rezept])),
    preis: (id, menge) => {
      const cent = zutaten.find((z) => z.id === id)?.preise[menge];
      return cent === undefined ? undefined : { cent, quelle: 'geschaetzt', stand: '2026-12-24', markt: null };
    },
  };
}
