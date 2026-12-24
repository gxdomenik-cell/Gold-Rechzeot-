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
  'obst_gemuese', 'brot', 'kuehlregal', 'fleisch_fisch', 'tiefkuehl', 'vorrat', 'gewuerze',
] as const;
export type Abteilung = (typeof ABTEILUNGEN)[number];

/** Strengste Einordnung zuerst: Was pflanzlich ist, passt überall. */
export type Herkunft = 'pflanzlich' | 'vegetarisch' | 'fisch' | 'fleisch';

export type Gruppe =
  | 'schwein' | 'rind' | 'gefluegel' | 'hack' | 'fisch' | 'ei' | 'reis'
  | 'huelsenfruechte' | 'tofu' | 'kokos' | 'scharf' | 'kohl' | 'kaese';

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
  /** Hat man meist zu Hause. Wird nicht automatisch gekauft. */
  grundvorrat?: boolean;
  /** So lange hält die rohe Zutat gekühlt ungefähr. Fehlt bei haltbaren Dingen. */
  frischTage?: number;
}

export const GERAETE = ['herd', 'ofen', 'airfryer', 'mikrowelle', 'mixer', 'slowcooker'] as const;
export type Geraet = (typeof GERAETE)[number];

export type Bildtyp = 'pasta' | 'suppe' | 'curry' | 'pfanne' | 'blech' | 'topf' | 'wrap' | 'teller';

export interface RezeptZutat {
  id: string;
  /** Menge in der Grundeinheit für `Rezept.portionen` Portionen. */
  menge: number;
  /** Küchenmaß zur Anzeige, z. B. [2, 'EL']. Rechnet sich mit um. */
  mass?: [menge: number, wort: string];
  /** z. B. „fein gewürfelt“ */
  form?: string;
}

export interface Schritt {
  /** `{600 ml}` rechnet sich auf die Personenzahl um. */
  text: string;
  timerMin?: number;
}

export interface Rezept {
  id: string;
  titel: string;
  kurz: string;
  portionen: number;
  zeit: { aktiv: number; gesamt: number };
  /** Alle Einträge werden gebraucht. Eine Liste im Eintrag heißt: eines davon genügt. */
  geraete: (Geraet | Geraet[])[];
  hauptzutat: string;
  zutaten: RezeptZutat[];
  schritte: Schritt[];
  tags: ('wohlfuehl' | 'mealprep')[];
  haltbarTage: number;
  einfrierbar: boolean;
  bild: { typ: Bildtyp; grund: string; akzente: string[] };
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
