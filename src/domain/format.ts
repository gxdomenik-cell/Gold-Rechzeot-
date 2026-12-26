import type { Cent, Einheit, Preisquelle, Tag } from './typen';
import type { Position } from './einkauf';
import { datumVoll } from './datum';

const EURO = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const ZAHL = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });
export const euro = (c: Cent) => EURO.format(c / 100);
/** Runde Beträge ohne Nachkommastellen: „50 €“ */
export const euroKurz = (c: Cent) => (c % 100 === 0 ? `${c / 100}\u00a0€` : euro(c));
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

/** 95 → „1 Std. 35 Min.“ */
export function dauer(min: number): string {
  if (min === 0) return 'Zeit steht im Rezept';
  if (min >= 2880) return `${Math.round(min / 1440)} Tage`;
  const std = Math.floor(min / 60);
  return [std > 0 && min >= 90 ? `${std} Std.` : '', min >= 90 ? (min % 60 > 0 ? `${min % 60} Min.` : '') : `${min} Min.`].filter(Boolean).join(' ');
}

export function packungstext(p: Pick<Position, 'zutat' | 'packungen'>): string {
  const { einheit, abtropf } = p.zutat;
  if (p.packungen.length === 0) return 'Menge steht im Rezept';
  return p.packungen.map(({ anzahl, art, menge: m }) => {
    if (einheit === 'stk' && (art === 'lose' || art === 'Stück')) return `${anzahl * m} Stück`;
    if (einheit === 'stk' || /\d/.test(art)) return `${anzahl} × ${art}`;
    return `${anzahl} × ${art}, ${menge(m, einheit, true)}${abtropf ? ' abgetropft' : ''}`;
  }).join(' + ');
}

/** Rest der Packung, wenn er der Rede wert ist. */
export function resttext(p: Position): string | null {
  if (p.rest <= p.gekauft * 0.02) return null;
  const { einheit, stueckwort } = p.zutat;
  if (einheit === 'stk' && p.rest < 0.5) return null;
  return einheit === 'stk' ? `${bruch(p.rest)}${stueckwort ? ` ${stueckwort[p.rest > 1.12 ? 1 : 0]}` : ' Stück'}` : menge(p.rest, einheit);
}

export const QUELLE: Record<Preisquelle, string> = {
  eigen: 'dein Preis', angebot: 'Angebot', markt: 'Marktpreis', community: 'Community', geschaetzt: 'geschätzt',
};
export const stand = (t: Tag) => `Stand ${datumVoll(t)}`;

const ZEICHEN: Record<string, number> = { '⅛': 0.125, '¼': 0.25, '⅓': 1 / 3, '½': 0.5, '⅔': 2 / 3, '¾': 0.75, ein: 1, eine: 1, einen: 1, zwei: 2, drei: 3, vier: 4 };
const BRUCH: Record<string, string> = { '0.13': '⅛', '0.25': '¼', '0.33': '⅓', '0.5': '½', '0.67': '⅔', '0.75': '¾' };
function zahl(n: number): string {
  if (n >= 20) return String(Math.round(n / 5) * 5);
  const ganz = Math.floor(n + 0.02);
  const rest = BRUCH[String(Math.round((n - ganz) * 100) / 100)];
  if (rest) return ganz > 0 ? `${ganz} ${rest}` : rest;
  return String(Math.round(n * 10) / 10).replace('.', ',');
}
const stueck = (n: number) => (n >= 10 ? String(Math.round(n)) : n >= 4 ? bruch(Math.round(n * 2) / 2) : bruch(n));
const N = '\\d+(?:,\\d+)?|[¼⅓½⅔¾⅛]';
/** Zahl am Zeilenanfang, auch „500g“, „je 2 rote“ und „eine Zwiebel“. */
const MENGE = new RegExp(`^((?:ca\\.|etwa|je|jeweils) )?(${N}|(?:ein|eine|einen|zwei|drei|vier)(?= ))(?:([–-]| bis )(${N}))?(?!\\s[¼⅓½⅔¾⅛])(?=\\s|$|(?:g|kg|ml|cl|dl|l|EL|TL)(?![a-zäöüß]))`, 'i');
/** Weitere Mengen nach „und“, „oder“, „bis“, außerhalb von Klammern: „1 rote und 1 grüne“. Keine Maße, Zeiten oder Prozente. */
const WEITERE = new RegExp(`(?<=(?:^|\\s)(?:und|oder|bis|plus|sowie|\\+) (?:ca\\. |etwa )?)(${N})(?:([–-])(${N}))?(?![\\d,.¼⅓½⅔¾⅛])(?!\\s?(?:mm|cm|°|%|x\\s|×|Min|Std|Stunde|Tag|Prozent|Grad|Jahr|[–-]))`, 'gi');
/** Enthält die Zeile eine Menge, die nicht vorn steht? Dann bleibt sie beim Umrechnen, wie sie ist. */
export const nichtUmgerechnet = (text: string) => !MENGE.test(text) && /\d|[¼⅓½⅔¾⅛]/.test(text);

/** Rechnet die Menge am Zeilenanfang um: „2–3 EL Öl“ mal 2 → „4–6 EL Öl“. Text ohne Menge bleibt gleich. */
export function skaliereZeile(text: string, faktor: number): string {
  const m = MENGE.exec(text);
  if (!m || faktor === 1) return text;
  const mal = (von: string, strich: string | undefined, bis: string | undefined, danach: string) => {
    // Gramm und Liter genau, alles andere so, wie man es abmessen kann: „1¼ Zwiebeln“ statt „1,2“.
    const schreibe = /^\s?(?:g|kg|ml|cl|dl|l|Gramm|Liter)(?![a-zäöüß])/i.test(danach) ? zahl : stueck;
    const z = (s: string) => schreibe((ZEICHEN[s.toLowerCase()] ?? Number(s.replace(',', '.'))) * faktor);
    const a = z(von), b = bis && z(bis);
    return b && b !== a ? `${a}${strich}${b}` : a;
  };
  const rest = text.slice(m[0].length);
  // Was in Klammern steht, bleibt stehen: „(à 150 g)“ gilt je Stück.
  const weiter = rest.split(/(\([^)]*\)?)/).map((teil) => (teil.startsWith('(') ? teil
    : teil.replace(WEITERE, (_, von: string, strich: string | undefined, bis: string | undefined, stelle: number) => mal(von, strich, bis, teil.slice(stelle + _.length))))).join('');
  return `${m[1] ?? ''}${mal(m[2]!, m[3], m[4], rest)}${weiter}`;
}
