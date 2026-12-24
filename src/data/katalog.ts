import richtpreise from '../../data/richtpreise.json';
import type { Katalog, Preis } from '../domain/typen';
import { ZUTATEN } from './zutaten';
import { PAKET_01 } from './rezepte/paket-01';

const PREISE = richtpreise.preise as Record<string, Record<string, number>>;

/** In Phase 1 gibt es nur Richtpreise. Weitere Preisquellen kommen in Phase 3 davor. */
function richtpreis(zutatId: string, packungMenge: number): Preis | undefined {
  const cent = PREISE[zutatId]?.[String(packungMenge)];
  return cent === undefined ? undefined : { cent, quelle: 'geschaetzt', stand: richtpreise.stand, markt: null };
}

export const KATALOG: Katalog = {
  zutaten: new Map(ZUTATEN.map((z) => [z.id, z])),
  rezepte: new Map([...PAKET_01].map((r) => [r.id, r])),
  preis: richtpreis,
};

export const PREISSTAND = richtpreise.stand;
