import type { Cent, Einheit, Preisquelle, RezeptZutat, Tag, Zutat } from './typen';
import type { Position } from './einkauf';
import { datumVoll } from './datum';

const EURO = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const ZAHL = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });
export const euro = (c: Cent) => EURO.format(c / 100);
/** Summen mit geschätzten Anteilen beginnen mit „ca.“ */
export const summe = (c: Cent, geschaetzt: boolean) => (geschaetzt && c > 0 ? `ca. ${euro(c)}` : euro(c));

const BRUECHE: [number, string][] = [[0.25, '¼'], [0.33, '⅓'], [0.5, '½'], [0.67, '⅔'], [0.75, '¾']];

/** 1.5 → „1½“. Rundet auf übliche Küchenbrüche. */
export function bruch(n: number): string {
  const ganz = Math.floor(n + 0.12);
  const rest = n - ganz;
  if (Math.abs(rest) <= 0.12) return String(Math.max(ganz, 0)) === '0' ? '¼' : String(ganz);
  const [, zeichen] = BRUECHE.reduce((a, b) => (Math.abs(b[0] - rest) < Math.abs(a[0] - rest) ? b : a));
  return ganz === 0 ? zeichen : `${ganz}${zeichen}`;
}

/** Rundet so, wie man es abwiegt: 187 g → 185 g, 12 g → 12 g. */
const kuechenRund = (n: number) => (n >= 100 ? Math.round(n / 5) * 5 : n >= 10 ? Math.round(n) : Math.round(n * 2) / 2);

export function menge(n: number, einheit: Einheit, genau = false): string {
  if (einheit === 'stk') return bruch(n);
  const r = genau ? Math.round(n) : kuechenRund(n);
  if (r >= 1000) return `${ZAHL.format(r / 1000)}\u00a0${einheit === 'g' ? 'kg' : 'l'}`;
  return `${ZAHL.format(r)}\u00a0${einheit}`;
}

/** Menge einer Zutat im Rezept, umgerechnet mit `faktor`. */
export function rezeptmenge(rz: RezeptZutat, zutat: Zutat, faktor: number): { menge: string; name: string } {
  const n = rz.menge * faktor;
  if (rz.mass) {
    const [m, wort] = rz.mass;
    if (m === 0) return { menge: wort, name: zutat.name };
    return { menge: `${bruch(m * faktor)} ${wort === 'Prise' && m * faktor > 1.12 ? 'Prisen' : wort}`, name: zutat.name };
  }
  if (zutat.stueckwort) return { menge: `${bruch(n)} ${zutat.stueckwort[n > 1.12 ? 1 : 0]}`, name: zutat.name };
  return { menge: menge(n, zutat.einheit), name: zutat.einheit === 'stk' && n <= 1.12 ? zutat.einzahl ?? zutat.name : zutat.name };
}

/** `{600 ml}` im Text eines Schritts umrechnen. */
export const schrittText = (text: string, faktor: number) =>
  text.replace(/\{(\d+) (ml|g)\}/g, (_, n: string, e: 'ml' | 'g') => menge(Number(n) * faktor, e));

export function packungstext(p: Pick<Position, 'zutat' | 'packungen'>): string {
  const { einheit, abtropf } = p.zutat;
  return p.packungen.map(({ anzahl, art, menge: m }) => {
    if (einheit === 'stk' && (art === 'lose' || art === 'Stück')) return `${anzahl * m} Stück`;
    if (einheit === 'stk' || art.includes('etwa')) return `${anzahl} × ${art}`;
    return `${anzahl} × ${art}, ${menge(m, einheit, true)}${abtropf ? ' abgetropft' : ''}`;
  }).join(' + ');
}

/** Rest der Packung, wenn er der Rede wert ist. */
export function resttext(p: Position): string | null {
  if (p.rest <= p.gekauft * 0.02) return null;
  const { einheit, stueckwort } = p.zutat;
  return einheit === 'stk' ? `${bruch(p.rest)}${stueckwort ? ` ${stueckwort[p.rest > 1.12 ? 1 : 0]}` : ' Stück'}` : menge(p.rest, einheit);
}

export const QUELLE: Record<Preisquelle, string> = {
  eigen: 'dein Preis', angebot: 'Angebot', markt: 'Marktpreis', community: 'Community', geschaetzt: 'geschätzt',
};
export const stand = (t: Tag) => `Stand ${datumVoll(t)}`;
