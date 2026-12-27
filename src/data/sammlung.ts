import { ALLERGENE, ARTEN, type Allergen, type Bildtyp, type Geraet, type Herkunft, type Rezept, type Rezeptdetail, type Zutat } from '../domain/typen';

type Kuerzel = string;
/** Kompakte Übersicht aller übernommenen Rezepte, erzeugt von scripts/sammlung.mjs. */
export interface Sammlungsdatei {
  stand: string;
  /** Kennzahl des Inhalts. Hängt an den Paketadressen, damit alte und neue Dateien nie gemischt werden. */
  fassung: string;
  quellen: Record<Kuerzel, { name: string; basis: string; lizenz: string }>;
  /** Zutaten-ID, `?Name` für ungeprüfte Zutaten oder `!milch` für etwas, das nur im Rezepttext steht. */
  zutaten: string[];
  typen: Bildtyp[];
  geraete: Geraet[];
  /** Dateinamen der Fotos. */
  fotos: string[];
  rezepte: [
    id: string, titel: string, art: number, portionen: number, minuten: number, haupt: number, typ: number, farben: string,
    planbar: 0 | 1,
    /** Nummern in `geraete`. Eine Liste im Eintrag heißt: eines davon genügt. */
    geraete: (number | number[])[], mengen: number[],
    /** Nummer in `fotos`, ab 1 gezählt. Negativ: Beispielfoto, 0: keines. */
    foto: number,
  ][];
}
export const JE_PAKET = 100;

/**
 * Zutat ohne geprüfte Angaben. Jedes Allergen gilt als möglich und die Herkunft als Fleisch.
 * So fällt das Gericht bei jeder Allergie und jeder Ernährungsweise sicher heraus.
 */
export const ungeprueft = (id: string): Zutat => ({
  id, name: id.slice(1), einheit: 'stk', abteilung: 'sonstiges', herkunft: 'fleisch', synonyme: [], allergene: [], allergeneUnklar: [...ALLERGENE], packungen: [], ungeprueft: true,
});

const NAME: Record<string, string> = {
  milch: 'Milchprodukt', eier: 'Ei', gluten: 'Getreide', schalenfruechte: 'Nüsse', erdnuesse: 'Erdnuss', fisch: 'Fisch', krebstiere: 'Krebstiere',
  weichtiere: 'Weichtiere', soja: 'Soja', sesam: 'Sesam', sellerie: 'Sellerie oder Brühe', senf: 'Senf', fleisch: 'Fleisch', schwein: 'Schweinefleisch', alkohol: 'Alkohol',
  honig: 'Honig', sulfite: 'Wein, Essig oder Trockenobst', lupinen: 'Lupinen', roh: 'Rohes Fleisch oder roher Fisch',
};
const HERKUNFT: Record<string, Herkunft> = { milch: 'vegetarisch', eier: 'vegetarisch', fisch: 'fisch', krebstiere: 'fisch', weichtiere: 'fisch', fleisch: 'fleisch', schwein: 'fleisch', honig: 'vegetarisch' };
/** Der Rezepttext nennt etwas, das in der Zutatenliste fehlt. Zählt für Allergien und Ernährung, nicht für den Einkauf. */
export function nurImText(id: string): Zutat {
  // `!~soja`: je nach Hersteller, aus einem Rezept, auf das dieses verweist.
  const unklar = id[1] === '~';
  const was = id.slice(unklar ? 2 : 1);
  if (unklar) return { id, name: `${NAME[was] ?? was} laut Rezepttext`, einheit: 'stk', abteilung: 'sonstiges', herkunft: 'pflanzlich', synonyme: [], allergene: [], allergeneUnklar: [was as Allergen], packungen: [] };
  return {
    id, name: `${NAME[was] ?? was} laut Rezepttext`, einheit: 'stk', abteilung: 'sonstiges', herkunft: HERKUNFT[was] ?? 'pflanzlich', synonyme: [],
    allergene: (ALLERGENE as readonly string[]).includes(was) ? [was as Allergen] : [], packungen: [], ...(was === 'alkohol' && { gruppen: ['alkohol'], allergeneUnklar: ['sulfite'] }), ...(was === 'schwein' && { gruppen: ['schwein'] }),
  };
}

const WOHLFUEHL: readonly Bildtyp[] = ['blech', 'pasta', 'topf'];

export function entpacke(d: Sammlungsdatei): { zutaten: Zutat[]; rezepte: Rezept[] } {
  return {
    zutaten: d.zutaten.flatMap((id) => (id.startsWith('?') ? ungeprueft(id) : id.startsWith('!') ? nurImText(id) : [])),
    rezepte: d.rezepte.map(([id, titel, art, portionen, minuten, haupt, typ, farben, planbar, geraete, mengen, foto], i) => {
      const { name, basis, lizenz } = d.quellen[id.slice(0, 2)]!;
      const bild = d.typen[typ]!;
      return {
        id, titel, portionen, minuten, geraete: geraete.map((g) => (Array.isArray(g) ? g.map((x) => d.geraete[x]!) : d.geraete[g]!)), hauptzutat: d.zutaten[haupt] ?? '', art: ARTEN[art]!, planbar: planbar === 1, paket: Math.floor(i / JE_PAKET),
        zutaten: Array.from({ length: mengen.length / 2 }, (_, n) => ({ id: d.zutaten[mengen[2 * n]!]!, menge: mengen[2 * n + 1]! })),
        tags: WOHLFUEHL.includes(bild) ? ['wohlfuehl'] : [],
        bild: { typ: bild, grund: `#${farben.slice(0, 6)}`, akzente: [6, 12, 18].map((n) => `#${farben.slice(n, n + 6)}`) },
        ...(foto !== 0 && { foto: { datei: d.fotos[Math.abs(foto) - 1]!, eigen: foto > 0 } }),
        quelle: { name, url: basis + encodeURIComponent(titel.replaceAll(' ', '_')), lizenz },
      };
    }),
  };
}

type Paket = Record<string, [zutaten: string[], schritte: string[], tipps: string[], foto?: [zeigt: string, urheber: string, lizenz: string, seite: string]]>;
const pakete = new Map<number, Promise<Paket>>();
let fassung = '';
export const merkeFassung = (f: string) => { fassung = f; };

/** Zutatentexte, Schritte und Tipps. Liegen in Paketen zu je 100 Rezepten und werden erst bei Bedarf geladen. */
export async function ladeDetail(r: Rezept): Promise<Rezeptdetail> {
  let p = pakete.get(r.paket);
  if (!p) {
    p = fetch(`./rezepte/${r.paket}.json?v=${fassung}`).then((a) => {
      if (!a.ok) throw new Error(`Paket ${r.paket}: ${a.status}`);
      return a.json() as Promise<Paket>;
    });
    pakete.set(r.paket, p);
    // Ein Fehlversuch, etwa ohne Internet, soll den nächsten nicht verhindern.
    p.catch(() => pakete.delete(r.paket));
  }
  const d = (await p)[r.id];
  if (!d) throw new Error(`${r.id} fehlt in Paket ${r.paket}`);
  const [zutaten, schritte, tipps, f] = d;
  return { zutaten, schritte, tipps, ...(f && { foto: { zeigt: f[0], urheber: f[1], lizenz: f[2], seite: f[3] } }) };
}
