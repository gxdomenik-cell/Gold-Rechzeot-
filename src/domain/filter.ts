import type { Allergen, Ernaehrung, Geraet, Herkunft, Katalog, Profil, Rezept, Zutat } from './typen';

export type Ausschluss =
  | { art: 'unbekannt'; zutatId: string }
  | { art: 'allergen'; allergen: Allergen; zutat: Zutat; sicher: boolean }
  | { art: 'ernaehrung'; zutat: Zutat }
  | { art: 'abgelehnt'; zutat: Zutat }
  | { art: 'geraet'; geraet: Geraet };

const ERLAUBT: Record<Ernaehrung, readonly Herkunft[]> = {
  alles: ['pflanzlich', 'vegetarisch', 'fisch', 'fleisch'],
  pescetarisch: ['pflanzlich', 'vegetarisch', 'fisch'],
  vegetarisch: ['pflanzlich', 'vegetarisch'],
  vegan: ['pflanzlich'],
};

type Regeln = Pick<Profil, 'ernaehrung' | 'allergien' | 'abgelehnt' | 'geraete'>;

/**
 * Harte Regeln. Alles hier Gefundene schließt das Gericht aus.
 * Unbekannte Zutaten schließen immer aus, denn ihre Allergene sind unklar.
 */
export function ausschluesse(rezept: Rezept, regeln: Regeln, katalog: Katalog): Ausschluss[] {
  const gefunden: Ausschluss[] = [];
  const allergien = new Set(regeln.allergien);
  const abgelehnt = new Set(regeln.abgelehnt);
  for (const { id } of rezept.zutaten) {
    const zutat = katalog.zutaten.get(id);
    if (!zutat) {
      gefunden.push({ art: 'unbekannt', zutatId: id });
      continue;
    }
    for (const allergen of zutat.allergene) if (allergien.has(allergen)) gefunden.push({ art: 'allergen', allergen, zutat, sicher: true });
    for (const allergen of zutat.allergeneUnklar ?? []) if (allergien.has(allergen)) gefunden.push({ art: 'allergen', allergen, zutat, sicher: false });
    if (!ERLAUBT[regeln.ernaehrung].includes(zutat.herkunft)) gefunden.push({ art: 'ernaehrung', zutat });
    if (abgelehnt.has(id) || zutat.gruppen?.some((g) => abgelehnt.has(`gruppe:${g}`))) gefunden.push({ art: 'abgelehnt', zutat });
  }
  for (const eintrag of rezept.geraete) {
    const moeglich = Array.isArray(eintrag) ? eintrag : [eintrag];
    if (!moeglich.some((g) => regeln.geraete.includes(g))) gefunden.push({ art: 'geraet', geraet: moeglich[0]! });
  }
  return gefunden;
}

export const passt = (rezept: Rezept, regeln: Regeln, katalog: Katalog): boolean =>
  ausschluesse(rezept, regeln, katalog).length === 0;

export interface AllergenAngabe {
  allergen: Allergen;
  /** false: je nach Hersteller */
  sicher: boolean;
  zutaten: string[];
}

export function allergeneImRezept(rezept: Rezept, katalog: Katalog): AllergenAngabe[] {
  const map = new Map<Allergen, AllergenAngabe>();
  const merke = (allergen: Allergen, sicher: boolean, name: string) => {
    const a = map.get(allergen) ?? { allergen, sicher, zutaten: [] };
    a.sicher ||= sicher;
    a.zutaten.push(sicher ? name : `evtl. ${name}`);
    map.set(allergen, a);
  };
  for (const { id } of rezept.zutaten) {
    const zutat = katalog.zutaten.get(id);
    zutat?.allergene.forEach((a) => merke(a, true, zutat.name));
    zutat?.allergeneUnklar?.forEach((a) => merke(a, false, zutat.name));
  }
  return [...map.values()].sort((a, b) => Number(b.sicher) - Number(a.sicher));
}

/** Leitet die Ernährungsweise aus den Zutaten ab. */
export function ernaehrungsform(rezept: Rezept, katalog: Katalog): 'vegan' | 'vegetarisch' | 'fisch' | 'fleisch' {
  const h = new Set(rezept.zutaten.map(({ id }) => katalog.zutaten.get(id)?.herkunft ?? 'fleisch'));
  if (h.has('fleisch')) return 'fleisch';
  if (h.has('fisch')) return 'fisch';
  return h.has('vegetarisch') ? 'vegetarisch' : 'vegan';
}
