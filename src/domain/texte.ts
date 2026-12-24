import type { Abteilung, Allergen, Ernaehrung, Geraet, Gruppe, Markt, Prioritaet, Rezept, Katalog } from './typen';
import { ernaehrungsform } from './filter';

export const ALLERGEN: Record<Allergen, string> = {
  gluten: 'Gluten (Weizen, Hafer …)', milch: 'Milch und Laktose', eier: 'Eier', soja: 'Soja', erdnuesse: 'Erdnüsse',
  schalenfruechte: 'Nüsse', fisch: 'Fisch', krebstiere: 'Krebstiere', weichtiere: 'Weichtiere', sellerie: 'Sellerie',
  senf: 'Senf', sesam: 'Sesam', sulfite: 'Sulfite', lupinen: 'Lupinen',
};
export const ABTEILUNG: Record<Abteilung, string> = {
  obst_gemuese: 'Obst und Gemüse', brot: 'Brot und Wraps', kuehlregal: 'Kühlregal', fleisch_fisch: 'Fleisch und Fisch',
  tiefkuehl: 'Tiefkühl', vorrat: 'Nudeln, Reis, Konserven', gewuerze: 'Gewürze, Öl, Brühe',
};
export const ERNAEHRUNG: Record<Ernaehrung, { titel: string; text: string }> = {
  alles: { titel: 'Alles', text: 'mit Fleisch und Fisch' },
  pescetarisch: { titel: 'Pescetarisch', text: 'mit Fisch, ohne Fleisch' },
  vegetarisch: { titel: 'Vegetarisch', text: 'ohne Fleisch und Fisch' },
  vegan: { titel: 'Vegan', text: 'nur Pflanzliches' },
};
export const GERAET: Record<Geraet, string> = {
  herd: 'Herd', ofen: 'Ofen', airfryer: 'Airfryer', mikrowelle: 'Mikrowelle', mixer: 'Mixer', slowcooker: 'Slow Cooker',
};
export const PRIORITAET: Record<Prioritaet, { titel: string; text: string }> = {
  guenstig: { titel: 'Günstig', text: 'möglichst wenig ausgeben' },
  schnell: { titel: 'Schnell', text: 'kurze Kochzeiten' },
  wohlfuehl: { titel: 'Wohlfühlessen', text: 'warm, cremig, vertraut' },
  abwechslung: { titel: 'Abwechslung', text: 'viele verschiedene Gerichte' },
};
export const MARKT: Record<Markt, string> = {
  aldi_nord: 'ALDI Nord', edeka: 'EDEKA', kaufland: 'Kaufland', lidl: 'Lidl', netto: 'Netto Marken-Discount', penny: 'PENNY', rewe: 'REWE',
};
/** Gruppen, die man in der Einrichtung auf einmal ausschließen kann. */
export const ABLEHNBAR: [Gruppe, string][] = [
  ['schwein', 'Schweinefleisch'], ['rind', 'Rindfleisch'], ['gefluegel', 'Geflügel'], ['fisch', 'Fisch'], ['tofu', 'Tofu'],
  ['huelsenfruechte', 'Hülsenfrüchte'], ['kohl', 'Kohl und Brokkoli'], ['kokos', 'Kokos'], ['scharf', 'Scharfes'],
];

const FORM = { vegan: 'vegan', vegetarisch: 'vegetarisch', fisch: 'mit Fisch', fleisch: 'mit Fleisch' } as const;
export const formText = (r: Rezept, k: Katalog) => FORM[ernaehrungsform(r, k)];

/**
 * Hinweise zu Garen und Lagern, abgeleitet aus den Zutaten.
 * Geprüft am 24.12.2026 bei BfR und BZfE, siehe docs/KOCHSICHERHEIT.md.
 */
export function kochhinweise(r: Rezept, k: Katalog): string[] {
  const g = new Set(r.zutaten.flatMap(({ id }) => k.zutaten.get(id)?.gruppen ?? []));
  const hat = (id: string) => r.zutaten.some((z) => z.id === id);
  const h: string[] = [];
  if (g.has('gefluegel')) h.push('Geflügel immer ganz durchgaren: innen mindestens 70\u00a0°C für zwei Minuten, nichts darf mehr rosa sein. Rohes Fleisch getrennt schneiden und Hände, Messer und Brett danach heiß waschen.');
  if (g.has('hack')) h.push('Hackfleisch ganz durchgaren: mindestens 70\u00a0°C für zwei Minuten. Abgepacktes nur bis zum Verbrauchsdatum verwenden, lose gekauftes noch am selben Tag. Sonst gleich einfrieren, höchstens drei Monate.');
  if (hat('lachsfilet_tk')) h.push('Fisch ganz durchgaren, innen mindestens 70\u00a0°C für zwei Minuten. Tiefgekühlten Fisch bis zum Kochen gefroren lassen.');
  if (hat('eier')) h.push('Eier gekühlt lagern und so lange garen, bis Eiweiß und Eigelb fest sind. Das ist wichtig für Kinder, Schwangere und Ältere.');
  if (g.has('reis')) h.push('Übrigen Reis nicht warm stehen lassen, sondern flach ausgebreitet schnell abkühlen und in den Kühlschrank stellen.');
  const form = ernaehrungsform(r, k);
  if (form === 'vegetarisch' && g.has('kaese')) h.push('Für streng vegetarisches Essen Käse mit mikrobiellem Lab wählen. Das steht auf der Packung.');
  if (form === 'vegan') {
    const heikel = r.zutaten.flatMap(({ id }) => k.zutaten.get(id) ?? []).filter((z) => z.allergeneUnklar?.some((a) => a === 'milch' || a === 'eier')).map((z) => z.name);
    if (heikel.length > 0) h.push(`Vegan nur mit einer veganen Sorte: ${heikel.join(', ')}. Manche Hersteller verwenden Milch oder Ei.`);
  }
  return h;
}

export function resthinweis(r: Rezept): string {
  const tage = r.haltbarTage === 1 ? 'am nächsten Tag' : `innerhalb von ${r.haltbarTage} Tagen`;
  return `Reste schnell abkühlen, bei höchstens 7\u00a0°C lagern und ${tage} aufessen. Beim Aufwärmen überall richtig heiß machen. ${r.einfrierbar ? 'Lässt sich gut einfrieren.' : 'Zum Einfrieren nicht geeignet.'}`;
}
