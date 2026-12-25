import richtpreise from '../../data/richtpreise.json';
import type { Katalog, Preis, Rezept } from '../domain/typen';
import { entpacke, merkeFassung, type Sammlungsdatei } from './sammlung';
import { ZUTATEN } from './zutaten';

const PREISE = richtpreise.preise as Record<string, Record<string, number>>;

/** Bisher gibt es nur Richtpreise. Weitere Preisquellen kommen in Phase 3 davor. */
function richtpreis(zutatId: string, packungMenge: number): Preis | undefined {
  const cent = PREISE[zutatId]?.[String(packungMenge)];
  return cent === undefined ? undefined : { cent, quelle: 'geschaetzt', stand: richtpreise.stand, markt: null };
}

const zutaten = new Map(ZUTATEN.map((z) => [z.id, z]));
const rezepte = new Map<string, Rezept>();
/** Die Rezepte kommen erst mit `ladeSammlung` dazu. */
export const KATALOG: Katalog = { zutaten, rezepte, preis: richtpreis };

export function fuelle(d: Sammlungsdatei) {
  const neu = entpacke(d);
  merkeFassung(d.fassung);
  for (const z of neu.zutaten) zutaten.set(z.id, z);
  for (const r of neu.rezepte) rezepte.set(r.id, r);
}

let laden: Promise<void> | undefined;
/** Lädt die Übersicht aller Rezepte. Nach einem Fehler darf man es noch einmal versuchen. */
export const ladeSammlung = () => (laden ??= (async () => {
  const antwort = await fetch('./rezepte/index.json');
  if (!antwort.ok) throw new Error(`Rezepte: ${antwort.status}`);
  fuelle((await antwort.json()) as Sammlungsdatei);
})().catch((e: unknown) => {
  laden = undefined;
  throw e;
}));

export const PREISSTAND = richtpreise.stand;
