import type { Cent } from './typen';

export interface Packungswahl {
  menge: number;
  art: string;
  cent: Cent;
}
export interface Einkaufsmenge {
  packungen: { menge: number; art: string; cent: Cent; anzahl: number }[];
  cent: Cent;
  /** Zusammen gekaufte Menge. */
  gekauft: number;
  rest: number;
}

/** Gleicht winzige Rechenfehler bei Kommazahlen aus. */
const EPS = 1e-6;

/**
 * Billigste Kombination ganzer Packungen, die den Bedarf deckt.
 * Bei gleichem Preis gewinnt die Kombination mit weniger Rest.
 */
export function guenstigstePackungen(bedarf: number, auswahl: readonly Packungswahl[]): Einkaufsmenge | null {
  if (bedarf <= EPS) return { packungen: [], cent: 0, gekauft: 0, rest: 0 };
  if (auswahl.length === 0) return null;
  const sorten = [...auswahl].sort((a, b) => b.menge - a.menge);
  let bestCent = Infinity;
  let bestMenge = Infinity;
  let best: number[] = [];

  const probiere = (i: number, offen: number, cent: number, menge: number, anzahl: number[]) => {
    if (cent > bestCent) return;
    if (offen <= EPS) {
      if (cent < bestCent || menge < bestMenge) {
        bestCent = cent;
        bestMenge = menge;
        best = anzahl;
      }
      return;
    }
    const sorte = sorten[i];
    if (!sorte) return;
    const max = Math.ceil((offen - EPS) / sorte.menge);
    // Bei der letzten Sorte gibt es nur noch eine Möglichkeit.
    for (let n = max; n >= (i === sorten.length - 1 ? max : 0); n--) {
      probiere(i + 1, offen - n * sorte.menge, cent + n * sorte.cent, menge + n * sorte.menge, [...anzahl, n]);
    }
  };
  probiere(0, bedarf, 0, 0, []);

  return {
    packungen: sorten.flatMap((s, i) => (best[i] ? [{ ...s, anzahl: best[i] }] : [])),
    cent: bestCent,
    gekauft: bestMenge,
    rest: Math.max(0, Math.round((bestMenge - bedarf) * 100) / 100),
  };
}
