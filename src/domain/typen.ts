/** Gemeinsame Datentypen. Geld immer in ganzen Cent, Mengen in g, ml oder Stück. */

export type Cent = number;
export type Einheit = 'g' | 'ml' | 'stk';
/** Datum als JJJJ-MM-TT in Ortszeit. */
export type Tag = string;

export const ALLERGENE = [
  'gluten', 'krebstiere', 'eier', 'fisch', 'erdnuesse', 'soja', 'milch',
  'schalenfruechte', 'sellerie', 'senf', 'sesam', 'sulfite', 'lupinen', 'weichtiere',
] as const;
export type Allergen = (typeof ALLERGENE)[number];

export const ABTEILUNGEN = [
  'obst_gemuese', 'brot', 'kuehlregal', 'fleisch_fisch', 'tiefkuehl', 'vorrat', 'gewuerze', 'sonstiges',
] as const;
export type Abteilung = (typeof ABTEILUNGEN)[number];

/** Strengste Einordnung zuerst: Was pflanzlich ist, passt überall. */
export type Herkunft = 'pflanzlich' | 'vegetarisch' | 'fisch' | 'fleisch';

export type Gruppe =
  | 'schwein' | 'rind' | 'gefluegel' | 'hack' | 'fisch' | 'ei' | 'reis'
  | 'huelsenfruechte' | 'tofu' | 'kokos' | 'scharf' | 'kohl' | 'kaese' | 'alkohol';

export interface Packung {
  /** Inhalt in der Grundeinheit der Zutat, bei Konserven das Abtropfgewicht. */
  menge: number;
  /** z. B. „Dose“, „Netz, etwa 1 kg“ */
  art: string;
}

export interface Zutat {
  id: string;
  name: string;
  /** Falls „1 Zwiebeln“ falsch klänge. */
  einzahl?: string;
  synonyme: string[];
  einheit: Einheit;
  /** Wort für die Grundeinheit „stk“, z. B. Zehe oder Stange. */
  stueckwort?: [einzahl: string, mehrzahl: string];
  abteilung: Abteilung;
  herkunft: Herkunft;
  /** Sicher enthalten. */
  allergene: Allergen[];
  /** Je nach Hersteller enthalten. Zählt beim Filtern wie enthalten. */
  allergeneUnklar?: Allergen[];
  gruppen?: Gruppe[];
  packungen: Packung[];
  /** Mengen sind Abtropfgewicht. */
  abtropf?: boolean;
  /** Herkunft und Allergene sind nicht geprüft. */
  ungeprueft?: boolean;
  /** Hat man meist zu Hause. Wird nicht automatisch gekauft. */
  grundvorrat?: boolean;
  /** So lange hält die rohe Zutat gekühlt ungefähr. Fehlt bei haltbaren Dingen. */
  frischTage?: number;
}

export const GERAETE = [
  'herd', 'ofen', 'mikrowelle', 'grill', 'topf', 'pfanne', 'wok', 'braeter', 'schnellkochtopf', 'daempfer',
  'backblech', 'auflaufform', 'springform', 'kastenform', 'muffinform', 'tarteform', 'gugelhupf',
  'stabmixer', 'handruehr', 'kuechenmaschine', 'standmixer', 'toaster', 'waffeleisen', 'fritteuse', 'eismaschine',
  'reibe', 'zitruspresse', 'nudelholz', 'presse', 'moerser', 'spritzbeutel', 'shaker', 'nudelmaschine', 'fleischwolf',
] as const;
export type Geraet = (typeof GERAETE)[number];

export type Bildtyp = 'pasta' | 'suppe' | 'curry' | 'pfanne' | 'blech' | 'topf' | 'wrap' | 'teller';

export const ARTEN = ['haupt', 'suppe', 'salat', 'beilage', 'vorspeise', 'suess', 'backen', 'basis', 'getraenk'] as const;
export type Art = (typeof ARTEN)[number];

export interface RezeptZutat {
  id: string;
  /** 0: Alternative oder nur im Text genannt. Zählt für Allergien, wird aber nicht gekauft.
   * Sonst Menge in der Grundeinheit für `Rezept.portionen` Portionen. */
  menge: number;
}

export interface Rezept {
  id: string;
  titel: string;
  portionen: number;
  /** 0: Die Quelle nennt keine Zeit. */
  minuten: number;
  /** Alle Einträge werden gebraucht. Eine Liste im Eintrag heißt: eines davon genügt. */
  geraete: (Geraet | Geraet[])[];
  hauptzutat: string;
  zutaten: RezeptZutat[];
  tags: 'wohlfuehl'[];
  bild: { typ: Bildtyp; grund: string; akzente: string[] };
  art: Art;
  /** `false`: nur zum Stöbern und Selbst-Einplanen, der Planer nimmt es nie von allein. */
  planbar: boolean;
  /** Herkunft. Wird auf der Rezeptseite genannt. */
  quelle: { name: string; url: string; lizenz: string };
  /** Datei mit Zutatentexten und Schritten, wird erst beim Öffnen geladen. */
  paket: number;
  /** `eigen: false`: Das Foto zeigt nur ein ähnliches Gericht. Ohne Foto zeichnet die App selbst. */
  foto?: { datei: string; eigen: boolean };
}

/** Texte eines übernommenen Rezepts, wie sie in der Quelle stehen. */
export interface Rezeptdetail {
  zutaten: string[];
  schritte: string[];
  tipps: string[];
  /** Was das Foto zeigt und wer es gemacht hat. */
  foto?: { zeigt: string; urheber: string; lizenz: string; seite: string };
}

export const ERNAEHRUNGEN = ['alles', 'vegetarisch', 'vegan', 'pescetarisch'] as const;
export type Ernaehrung = (typeof ERNAEHRUNGEN)[number];

export const PRIORITAETEN = ['guenstig', 'schnell', 'wohlfuehl', 'abwechslung'] as const;
export type Prioritaet = (typeof PRIORITAETEN)[number];

export const MAERKTE = ['aldi_nord', 'edeka', 'kaufland', 'lidl', 'netto', 'penny', 'rewe'] as const;
export type Markt = (typeof MAERKTE)[number];

/** 0 = Sonntag … 6 = Samstag, wie bei Date.getDay(). */
export type Wochentag = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface Profil {
  personen: number;
  budgetCent: Cent;
  markt: Markt;
  kochtage: Wochentag[];
  ersterTag: Wochentag;
  ernaehrung: Ernaehrung;
  allergien: Allergen[];
  /** Zutaten-IDs oder `gruppe:…` */
  abgelehnt: string[];
  geraete: Geraet[];
  prioritaeten: Prioritaet[];
}

export interface Mahlzeit {
  tag: Tag;
  rezeptId: string;
  portionen: number;
  fest: boolean;
}

export interface Woche {
  /** Erster Tag der Woche. */
  start: Tag;
  mahlzeiten: Mahlzeit[];
  /** Wie oft neu geplant wurde. Bestimmt zusammen mit `start` den Zufall. */
  versuch: number;
}

/** Reihenfolge entspricht der Rangfolge: Die erste passende Quelle gewinnt. */
export type Preisquelle = 'eigen' | 'angebot' | 'markt' | 'community' | 'geschaetzt';

export interface Preis {
  cent: Cent;
  quelle: Preisquelle;
  stand: Tag;
  /** `null`: gilt nicht für einen bestimmten Markt. */
  markt: Markt | null;
}

export interface Katalog {
  zutaten: ReadonlyMap<string, Zutat>;
  rezepte: ReadonlyMap<string, Rezept>;
  preis: (zutatId: string, packungMenge: number) => Preis | undefined;
}
