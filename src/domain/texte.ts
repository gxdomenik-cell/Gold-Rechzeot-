import type { Abteilung, Allergen, Art, Cent, Ernaehrung, Geraet, Gruppe, Herkunft, Markt, Prioritaet, Rezept, Katalog } from './typen';
import { ernaehrungsform } from './filter';

export const ALLERGEN: Record<Allergen, string> = {
  gluten: 'Gluten (Weizen, Hafer …)', milch: 'Milch und Laktose', eier: 'Eier', soja: 'Soja', erdnuesse: 'Erdnüsse',
  schalenfruechte: 'Nüsse', fisch: 'Fisch', krebstiere: 'Krebstiere', weichtiere: 'Weichtiere', sellerie: 'Sellerie',
  senf: 'Senf', sesam: 'Sesam', sulfite: 'Sulfite', lupinen: 'Lupinen',
};
export const ABTEILUNG: Record<Abteilung, string> = {
  obst_gemuese: 'Obst und Gemüse', brot: 'Brot und Wraps', kuehlregal: 'Kühlregal', fleisch_fisch: 'Fleisch und Fisch',
  tiefkuehl: 'Tiefkühl', vorrat: 'Nudeln, Reis, Konserven', gewuerze: 'Gewürze, Öl, Brühe', sonstiges: 'Weitere Zutaten',
};
export const ERNAEHRUNG: Record<Ernaehrung, { titel: string; text: string }> = {
  alles: { titel: 'Alles', text: 'mit Fleisch und Fisch' },
  pescetarisch: { titel: 'Pescetarisch', text: 'mit Fisch, ohne Fleisch' },
  vegetarisch: { titel: 'Vegetarisch', text: 'ohne Fleisch und Fisch' },
  vegan: { titel: 'Vegan', text: 'nur Pflanzliches' },
};
export const ART: Record<Art, string> = {
  haupt: 'Hauptgerichte', suppe: 'Suppen', salat: 'Salate', beilage: 'Beilagen', vorspeise: 'Snacks', suess: 'Süßes', backen: 'Backen',
  basis: 'Soßen und Basis', getraenk: 'Getränke',
};
export const GERAET: Record<Geraet, string> = {
  herd: 'Herd', ofen: 'Backofen', mikrowelle: 'Mikrowelle', grill: 'Grill',
  topf: 'Topf', pfanne: 'Pfanne', wok: 'Wok', braeter: 'Bräter', schnellkochtopf: 'Schnellkochtopf', daempfer: 'Dämpfeinsatz',
  backblech: 'Backblech', auflaufform: 'Auflaufform', springform: 'Springform', kastenform: 'Kastenform', muffinform: 'Muffinblech', tarteform: 'Tarteform', gugelhupf: 'Gugelhupfform',
  stabmixer: 'Stabmixer', handruehr: 'Handrührgerät', kuechenmaschine: 'Küchenmaschine', standmixer: 'Standmixer', toaster: 'Toaster', waffeleisen: 'Waffeleisen', fritteuse: 'Fritteuse', eismaschine: 'Eismaschine',
  reibe: 'Reibe', zitruspresse: 'Zitruspresse', nudelholz: 'Nudelholz', presse: 'Kartoffelpresse', moerser: 'Mörser', spritzbeutel: 'Spritzbeutel', shaker: 'Cocktailshaker', nudelmaschine: 'Nudelmaschine', fleischwolf: 'Fleischwolf',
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
  ['huelsenfruechte', 'Hülsenfrüchte'], ['kohl', 'Kohl und Brokkoli'], ['kokos', 'Kokos'], ['scharf', 'Scharfes'], ['alkohol', 'Alkohol'],
];

/** Kleine Zeichen vor Auswahl und Überschriften, nur zur Zierde. */
export const ZEICHEN: Record<Abteilung | Prioritaet, string> & Partial<Record<Gruppe, string>> = {
  obst_gemuese: '🥦', brot: '🍞', kuehlregal: '🧀', fleisch_fisch: '🥩', tiefkuehl: '❄️', vorrat: '🥫', gewuerze: '🧂', sonstiges: '🧺',
  guenstig: '💶', schnell: '⏱️', wohlfuehl: '🍲', abwechslung: '🌈',
  schwein: '🐷', rind: '🐮', gefluegel: '🐔', fisch: '🐟', tofu: '🥢', huelsenfruechte: '🫘', kohl: '🥬', kokos: '🥥', scharf: '🌶️', alkohol: '🍷',
};

const FORM = { vegan: 'vegan', vegetarisch: 'vegetarisch', fisch: 'mit Fisch', fleisch: 'mit Fleisch' } as const;
/** Ohne geprüfte Angaben behauptet die App nichts: Eine unbekannte Zutat ist nicht „mit Fleisch“. */
export function formText(r: Rezept, k: Katalog): string {
  const geprueft = r.zutaten.filter(({ id }) => k.zutaten.get(id)?.ungeprueft !== true);
  const form = ernaehrungsform({ ...r, zutaten: geprueft }, k);
  return geprueft.length < r.zutaten.length && form !== 'fleisch' ? 'Zutat ungeprüft' : FORM[form];
}

/** Kurze Merkmale für die Karten, das Wichtigste zuerst. */
export function merkmale(r: Rezept, k: Katalog, jePortion: Cent | null): string[] {
  const form = formText(r, k);
  return [
    form.charAt(0).toLocaleUpperCase('de') + form.slice(1),
    ...(r.minuten > 0 && r.minuten <= 30 ? ['Schnell'] : []),
    ...(jePortion !== null && jePortion <= 150 ? ['Günstig'] : []),
    ...(r.tags.includes('wohlfuehl') ? ['Wohlfühlessen'] : []),
  ];
}

/** Das Gericht wird mit rohem Fleisch oder Fisch gegessen. So ein Rezept schlägt die App nie von selbst vor. */
export const bleibtRoh = (r: Rezept) => r.zutaten.some(({ id }) => id === '!roh');
export const ROHWARNUNG = 'Nichts für Kinder, Schwangere, ältere Menschen und alle mit schwachem Immunsystem. Kauf ganz frisch und sag im Laden, dass du es roh essen willst. Lagere es kalt und iss es noch am selben Tag.';

/**
 * Hinweise zu Garen und Lagern, abgeleitet aus den Zutaten.
 * Geprüft am 24.12.2026 bei BfR und BZfE, siehe docs/KOCHSICHERHEIT.md.
 */
export function kochhinweise(r: Rezept, k: Katalog): string[] {
  const g = new Set(r.zutaten.flatMap(({ id }) => k.zutaten.get(id)?.gruppen ?? []));
  const zutaten = r.zutaten.flatMap(({ id }) => k.zutaten.get(id) ?? []);
  const roh = (h: Herkunft) => zutaten.some((z) => z.herkunft === h && !z.ungeprueft && (z.abteilung === 'fleisch_fisch' || z.abteilung === 'tiefkuehl') && !z.gruppen?.some((x) => x === 'gefluegel' || x === 'hack'));
  const h: string[] = [];
  // „Ganz durchgaren“ widerspräche einem Rezept für Tatar. Dort steht stattdessen die Rohwarnung.
  const gart = !bleibtRoh(r);
  if (!gart) h.push(`Fleisch oder Fisch bleibt hier roh. ${ROHWARNUNG}`);
  if (g.has('gefluegel')) h.push('Geflügel immer ganz durchgaren: innen mindestens 70\u00a0°C für zwei Minuten, nichts darf mehr rosa sein. Rohes Fleisch getrennt schneiden und Hände, Messer und Brett danach heiß waschen.');
  if (gart && g.has('hack')) h.push('Hackfleisch ganz durchgaren: mindestens 70\u00a0°C für zwei Minuten. Abgepacktes nur bis zum Verbrauchsdatum verwenden, lose gekauftes noch am selben Tag. Sonst gleich einfrieren, höchstens drei Monate.');
  if (gart && roh('fleisch')) h.push('Fleisch innen auf mindestens 70\u00a0°C erhitzen, zwei Minuten lang. Rosa oder rohes Fleisch ist nichts für Kinder, Schwangere und Ältere.');
  if (gart && roh('fisch')) h.push('Fisch und Meeresfrüchte ganz durchgaren, innen mindestens 70\u00a0°C für zwei Minuten.');
  if (gart && zutaten.some((z) => z.abteilung === 'tiefkuehl' && z.herkunft === 'fisch')) h.push('Tiefgekühlten Fisch bis zum Kochen gefroren lassen, also nicht schon beim Einkaufen auftauen.');
  if (zutaten.some((z) => z.id === 'eier')) h.push('Eier gekühlt lagern und so lange garen, bis Eiweiß und Eigelb fest sind. Das ist wichtig für Kinder, Schwangere und Ältere.');
  if (g.has('reis')) h.push('Übrigen Reis nicht warm stehen lassen, sondern flach ausgebreitet schnell abkühlen und in den Kühlschrank stellen.');
  const form = ernaehrungsform(r, k);
  if (form === 'vegetarisch' && g.has('kaese')) h.push('Für streng vegetarisches Essen Käse mit mikrobiellem Lab wählen. Das steht auf der Packung.');
  if (form === 'vegan') {
    const heikel = zutaten.filter((z) => z.allergeneUnklar?.some((a) => a === 'milch' || a === 'eier')).map((z) => z.name);
    if (heikel.length > 0) h.push(`Vegan nur mit einer veganen Sorte: ${heikel.join(', ')}. Manche Hersteller verwenden Milch oder Ei.`);
  }
  return h;
}
