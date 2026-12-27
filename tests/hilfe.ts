import { readFileSync } from 'node:fs';
import { fuelle, KATALOG } from '../src/data/katalog';
import type { Sammlungsdatei } from '../src/data/sammlung';
import { ZUTATEN } from '../src/data/zutaten';
import { AUSSTATTUNGEN } from '../src/domain/kueche';
import { ALLERGENE, ERNAEHRUNGEN, GERAETE, PRIORITAETEN, type Katalog, type Profil, type Rezept, type Wochentag, type Zutat } from '../src/domain/typen';

export const lies = <T>(datei: string) => JSON.parse(readFileSync(new URL(`../public/rezepte/${datei}`, import.meta.url), 'utf8')) as T;
export const SAMMLUNG = lies<Sammlungsdatei>('index.json');
fuelle(SAMMLUNG);

const VORLAGE = { art: 'haupt', planbar: true, paket: 0, quelle: { name: '', url: '', lizenz: '' } } as const;
type Testgericht = Omit<Rezept, keyof typeof VORLAGE>;
const gerichte = JSON.parse(readFileSync(new URL('gerichte.json', import.meta.url), 'utf8')) as Testgericht[];
/** Echte Zutaten, aber nur 20 feste Gerichte. So bleiben die Beispiele gleich, wenn sich die Sammlung ändert. */
export const TESTKATALOG: Katalog = { ...KATALOG, rezepte: new Map(gerichte.map((r) => [r.id, { ...r, ...VORLAGE }])) };

export const PROFIL: Profil = {
  personen: 2, budgetCent: 6000, markt: 'lidl', kochtage: [1, 2, 3, 4, 5], ersterTag: 1, ernaehrung: 'alles',
  allergien: [], abgelehnt: [], geraete: AUSSTATTUNGEN.ueblich.geraete, prioritaeten: ['guenstig'],
};

const teil = <T>(l: readonly T[], p: number, rnd: () => number) => l.filter(() => rnd() < p);

export function zufallsprofil(rnd: () => number): Profil {
  const ids = ZUTATEN.map((z) => z.id);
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
      ...VORLAGE, titel: r.id, portionen: 2, minuten: 20, geraete: ['herd'], hauptzutat: r.id, zutaten: [], tags: [], bild: { typ: 'pasta', grund: '#fff', akzente: [] }, ...r,
    } satisfies Rezept])),
    preis: (id, menge) => {
      const cent = zutaten.find((z) => z.id === id)?.preise[menge];
      return cent === undefined ? undefined : { cent, quelle: 'geschaetzt', stand: '2026-12-24', markt: null };
    },
  };
}
