import { guenstigstePackungen, type Einkaufsmenge } from './packungen';
import { ABTEILUNGEN, type Abteilung, type Cent, type Katalog, type Mahlzeit, type Preis, type Rezept, type Tag, type Zutat } from './typen';

export interface Position extends Einkaufsmenge {
  zutat: Zutat;
  bedarf: number;
  /** Herkunft des Preises, für Anzeige von Quelle und Datum. */
  preis: Preis | null;
  /** Für welche Gerichte und Tage die Zutat gebraucht wird. */
  fuer: { tag: Tag; rezeptId: string }[];
  /** Kein Preis bekannt: Die Position fehlt in der Summe. */
  ohnePreis: boolean;
}
export interface Einkaufsliste {
  gruppen: { abteilung: Abteilung; positionen: Position[] }[];
  /** Haltbares, das man meist im Schrank hat. Nur Fehlendes wird gekauft. */
  grundvorrat: Position[];
  summe: Cent;
  geschaetzt: boolean;
  anzahlOhnePreis: number;
}

export function bedarfe(mahlzeiten: readonly Pick<Mahlzeit, 'rezeptId' | 'portionen' | 'tag'>[], katalog: Katalog) {
  const bedarf = new Map<string, { menge: number; fuer: Position['fuer'] }>();
  for (const { rezeptId, portionen, tag } of mahlzeiten) {
    const rezept = katalog.rezepte.get(rezeptId);
    if (!rezept) continue;
    for (const { id, menge } of rezept.zutaten) {
      if (menge === 0) continue;
      const b = bedarf.get(id) ?? { menge: 0, fuer: [] };
      b.menge += (menge * portionen) / rezept.portionen;
      b.fuer.push({ tag, rezeptId });
      bedarf.set(id, b);
    }
  }
  return bedarf;
}

export function position(zutat: Zutat, menge: number, fuer: Position['fuer'], katalog: Katalog): Position {
  const auswahl = zutat.packungen.flatMap((p) => {
    const preis = katalog.preis(zutat.id, p.menge);
    return preis ? [{ ...p, cent: preis.cent }] : [];
  });
  const kauf = guenstigstePackungen(menge, auswahl);
  if (kauf) {
    const erste = kauf.packungen[0];
    return { zutat, bedarf: menge, fuer, ohnePreis: false, preis: erste ? katalog.preis(zutat.id, erste.menge) ?? null : null, ...kauf };
  }
  // Ohne Preis wird mit der kleinsten Packung gerechnet, damit die Menge trotzdem stimmt.
  const klein = [...zutat.packungen].sort((a, b) => a.menge - b.menge)[0];
  if (!klein) return { zutat, bedarf: menge, fuer, ohnePreis: true, preis: null, packungen: [], cent: 0, gekauft: menge || 1, rest: 0 };
  const menge0 = guenstigstePackungen(menge, [{ ...klein, cent: 0 }])!;
  return { zutat, bedarf: menge, fuer, ohnePreis: true, preis: null, ...menge0 };
}

export function einkaufsliste(
  mahlzeiten: readonly Mahlzeit[], katalog: Katalog, fehltImSchrank: ReadonlySet<string> = new Set(),
): Einkaufsliste {
  const kaufen: Position[] = [];
  const grundvorrat: Position[] = [];
  for (const [id, { menge, fuer }] of bedarfe(mahlzeiten, katalog)) {
    const zutat = katalog.zutaten.get(id);
    if (!zutat) continue;
    const p = position(zutat, menge, fuer, katalog);
    if (zutat.grundvorrat) grundvorrat.push(p);
    if (!zutat.grundvorrat || fehltImSchrank.has(id)) kaufen.push(p);
  }
  const name = (a: Position, b: Position) => a.zutat.name.localeCompare(b.zutat.name, 'de');
  return {
    gruppen: ABTEILUNGEN.map((abteilung) => ({
      abteilung,
      positionen: kaufen.filter((p) => p.zutat.abteilung === abteilung).sort(name),
    })).filter((g) => g.positionen.length > 0),
    grundvorrat: grundvorrat.sort(name),
    summe: kaufen.reduce((s, p) => s + p.cent, 0),
    geschaetzt: kaufen.some((p) => p.preis?.quelle === 'geschaetzt'),
    anzahlOhnePreis: kaufen.filter((p) => p.ohnePreis).length,
  };
}

/**
 * Anteiliger Preis je Portion: nur was in den Topf kommt, ohne Reste und Grundvorrat.
 * `null`, wenn eine Zutat keinen Preis hat. Eine zu kleine Zahl wäre irreführend.
 */
export function preisJePortion(rezept: Rezept, portionen: number, katalog: Katalog): Cent | null {
  if (rezept.zutaten.some(({ id }) => katalog.zutaten.get(id)?.ungeprueft)) return null;
  const { gruppen } = einkaufsliste([{ tag: '', rezeptId: rezept.id, portionen, fest: false }], katalog);
  let summe = 0;
  for (const p of gruppen.flatMap((g) => g.positionen)) {
    if (p.ohnePreis) return null;
    summe += p.cent * Math.min(1, p.bedarf / p.gekauft);
  }
  return summe > 0 ? Math.round(summe / portionen) : null;
}
