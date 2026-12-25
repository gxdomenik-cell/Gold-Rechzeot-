import { wochentag, wochentage } from './datum';
import { ernaehrungsform, passt } from './filter';
import { guenstigstePackungen, type Packungswahl } from './packungen';
import type { Cent, Katalog, Mahlzeit, Profil, Rezept, Tag } from './typen';
import { mischen, zufall } from './zufall';

/** Dieselbe Hauptzutat höchstens so oft pro Woche. */
export const MAX_GLEICHE_HAUPTZUTAT = 2;
/** Bei großen Sammlungen rechnet der Planer mit einer Auswahl, sonst dauert es auf dem Handy zu lange. */
/** Wie stark der Zufall mitredet, damit nicht jede Woche dieselben Gerichte gewinnen. */
const STREUUNG = 0.6;
const AUSWAHL_ZUFALL = 200;
const AUSWAHL_BILLIG = 60;
const BONUS_FAVORIT = 0.5;

export interface Planauftrag {
  start: Tag;
  profil: Profil;
  katalog: Katalog;
  /** Bleibt unverändert: Vergangenes und Festgehaltenes. */
  behalten?: readonly Mahlzeit[];
  /** Davor wird nichts mehr geplant. */
  abTag?: Tag;
  /** Rezept-ID → vor wie vielen Wochen zuletzt gekocht. */
  zuletzt?: ReadonlyMap<string, number>;
  /** Grundvorrat, der gekauft werden muss. */
  fehltImSchrank?: ReadonlySet<string>;
  /** Kommen öfter dran. */
  favoriten?: ReadonlySet<string>;
  versuch?: number;
}

export type Loesung =
  | { art: 'budget'; cent: Cent }
  | { art: 'tage'; anzahl: number; cent: Cent }
  | { art: 'loslassen'; cent: Cent };

export interface Planergebnis {
  mahlzeiten: Mahlzeit[];
  kosten: Cent;
  /** Wie viel über dem Budget. 0 heißt: passt. */
  fehlbetrag: Cent;
  loesungen: Loesung[];
  /** Kochtage, für die kein passendes Gericht übrig war. */
  leereTage: Tag[];
  /** Festgehaltene Gerichte, die nicht mehr zum Profil passen und entfernt wurden. */
  entfernt: string[];
  /** Anzahl passender Rezepte insgesamt. */
  passend: number;
}

interface Kandidat {
  rezept: Rezept;
  hauptgruppe: number;
  form: ReturnType<typeof ernaehrungsform>;
  /** [Zutatenindex, Menge] */
  bedarf: [number, number][];
  wert: number;
}

class Rechner {
  private readonly auswahl: { packungen: Packungswahl[]; frisch: boolean }[] = [];
  private readonly index = new Map<string, number>();
  private readonly merker: Map<number, [cent: number, restwert: number]>[] = [];
  private readonly menge: Float64Array;

  constructor(private readonly katalog: Katalog, private readonly fehlt: ReadonlySet<string>) {
    for (const z of katalog.zutaten.values()) {
      if (z.packungen.length === 0) continue;
      this.index.set(z.id, this.auswahl.length);
      this.auswahl.push({
        packungen: z.packungen.flatMap((p) => {
          const preis = katalog.preis(z.id, p.menge);
          return preis ? [{ ...p, cent: preis.cent }] : [];
        }),
        frisch: z.frischTage !== undefined,
      });
      this.merker.push(new Map());
    }
    this.menge = new Float64Array(this.auswahl.length);
  }

  bedarf(rezept: Rezept, portionen: number): [number, number][] {
    return rezept.zutaten.flatMap(({ id, menge }): [number, number][] => {
      const i = this.index.get(id);
      if (i === undefined || menge === 0 || (this.katalog.zutaten.get(id)?.grundvorrat && !this.fehlt.has(id))) return [];
      return [[i, (menge * portionen) / rezept.portionen]];
    });
  }

  private posten(i: number, menge: number): [number, number] {
    const schluessel = Math.round(menge * 1e4);
    const fertig = this.merker[i]!.get(schluessel);
    if (fertig) return fertig;
    const { packungen, frisch } = this.auswahl[i]!;
    const kauf = guenstigstePackungen(menge, packungen);
    const cent = kauf?.cent ?? 0;
    const neu: [number, number] = [cent, frisch && kauf && kauf.gekauft > 0 ? (cent * kauf.rest) / kauf.gekauft : 0];
    this.merker[i]!.set(schluessel, neu);
    return neu;
  }

  /** Merkt sich die Mengen einer Auswahl und rechnet dann nur noch, was ein Gericht dazu ändert. */
  basis(bedarfe: readonly (readonly [number, number][])[]): Basis {
    this.menge.fill(0);
    for (const liste of bedarfe) for (const [i, m] of liste) this.menge[i]! += m;
    let cent = 0;
    let restwert = 0;
    this.menge.forEach((m, i) => {
      if (m === 0) return;
      const [c, r] = this.posten(i, m);
      cent += c;
      restwert += r;
    });
    return { cent, restwert };
  }

  /** Gilt nur direkt nach `basis`. */
  dazu(basis: Basis, bedarf: readonly [number, number][]): Basis {
    let { cent, restwert } = basis;
    for (const [i, m] of bedarf) {
      const vorher = this.menge[i]!;
      const [c1, r1] = this.posten(i, vorher + m);
      cent += c1;
      restwert += r1;
      if (vorher > 0) {
        const [c0, r0] = this.posten(i, vorher);
        cent -= c0;
        restwert -= r0;
      }
    }
    return { cent, restwert };
  }
}

interface Basis {
  /** Kosten der ganzen Einkaufsliste in ganzen Packungen. */
  cent: number;
  /** Wert verderblicher Reste. */
  restwert: number;
}

/**
 * Plant eine Woche: ausschließen, bewerten, kombinieren, in ganzen Packungen prüfen.
 * Gleicher Auftrag ergibt immer denselben Plan.
 */
export function planeWoche(auftrag: Planauftrag): Planergebnis {
  const { start, profil, katalog, abTag = start, zuletzt = new Map<string, number>(), versuch = 0 } = auftrag;
  const rnd = zufall(`${start}|${versuch}`);
  const rechner = new Rechner(katalog, auftrag.fehltImSchrank ?? new Set());

  // 1. Ausschließen. Auch Festgehaltenes muss zu Allergien und Ernährung passen.
  const behalten: Mahlzeit[] = [];
  const entfernt: string[] = [];
  for (const m of auftrag.behalten ?? []) {
    const rezept = katalog.rezepte.get(m.rezeptId);
    if (m.tag < abTag || (rezept && passt(rezept, profil, katalog))) behalten.push(m);
    else entfernt.push(m.rezeptId);
  }
  const alleRezepte = [...katalog.rezepte.values()].filter((r) => r.planbar && passt(r, profil, katalog));
  const belegt = new Set(behalten.map((m) => m.tag));
  const freieTage = wochentage(start).filter((t) => t >= abTag && profil.kochtage.includes(wochentag(t)) && !belegt.has(t));

  const gruppen = new Map<string, number>();
  const gruppe = (id: string) => gruppen.get(id) ?? (gruppen.set(id, gruppen.size), gruppen.size - 1);
  const festIds = new Set(behalten.map((m) => m.rezeptId));
  const festBedarf = behalten.flatMap((m) => {
    const r = katalog.rezepte.get(m.rezeptId);
    return r && r.zutaten.every((z) => katalog.zutaten.has(z.id)) ? [rechner.bedarf(r, m.portionen)] : [];
  });
  const festRezepte = behalten.flatMap((m) => katalog.rezepte.get(m.rezeptId) ?? []);
  const festGruppen = festRezepte.map((r) => gruppe(r.hauptzutat));
  const festFormen = festRezepte.map((r) => ernaehrungsform(r, katalog));

  // 2. Bewerten.
  const gewicht = (p: Profil['prioritaeten'][number]) => (profil.prioritaeten.includes(p) ? 1 : 0.25);
  const favoriten = auftrag.favoriten ?? new Set<string>();
  const engere = engereWahl(mischen(alleRezepte.filter((r) => !festIds.has(r.id)), rnd), favoriten, rechner, profil, freieTage.length);
  const kandidaten: Kandidat[] = engere.map((rezept) => {
    const her = zuletzt.get(rezept.id);
    return {
      rezept,
      hauptgruppe: gruppe(rezept.hauptzutat),
      form: ernaehrungsform(rezept, katalog),
      bedarf: rechner.bedarf(rezept, profil.personen),
      wert:
        gewicht('schnell') * (1 - Math.min(rezept.minuten, 60) / 60) +
        gewicht('wohlfuehl') * (rezept.tags.includes('wohlfuehl') ? 0.5 : 0) -
        (her === undefined ? 0 : her <= 1 ? 1.2 : her === 2 ? 0.6 : 0.2) +
        (favoriten.has(rezept.id) ? BONUS_FAVORIT : 0) +
        rnd() * STREUUNG,
    };
  });
  const budget = profil.budgetCent;
  // Der Preis zählt im Verhältnis zum Budget. So bleibt bei viel Spielraum Platz für Abwechslung.
  const gewichtPreis = (profil.prioritaeten.includes('guenstig') ? 4 : 1) / Math.max(1, budget);
  const gewichtVielfalt = profil.prioritaeten.includes('abwechslung') ? 1 : 0.5;

  const basis = (wahl: readonly Kandidat[]) => rechner.basis([...festBedarf, ...wahl.map((k) => k.bedarf)]);
  const kosten = (wahl: readonly Kandidat[]) => basis(wahl).cent;
  const erlaubt = (wahl: readonly Kandidat[], neu: Kandidat) => {
    let gleich = 0;
    for (const f of festGruppen) if (f === neu.hauptgruppe) gleich++;
    for (const k of wahl) {
      if (k === neu) return false;
      if (k.hauptgruppe === neu.hauptgruppe) gleich++;
    }
    return gleich < MAX_GLEICHE_HAUPTZUTAT;
  };

  /**
   * Sucht das beste Gericht zu den übrigen dazu. Kleinerer Schaden ist besser.
   * Über Budget zählt vor allem, wie weit es darüber liegt.
   */
  const bestes = (uebrige: readonly Kandidat[], nurPreis: boolean): [Kandidat | undefined, number] => {
    const grund = basis(uebrige);
    const typen = new Set(uebrige.map((k) => k.rezept.bild.typ));
    const haupt = new Set([...festGruppen, ...uebrige.map((k) => k.hauptgruppe)]);
    const formen = new Set([...festFormen, ...uebrige.map((k) => k.form)]);
    const wert = uebrige.reduce((s, k) => s + k.wert, 0);
    let min = Infinity;
    let sieger: Kandidat | undefined;
    for (const k of kandidaten) {
      if (!erlaubt(uebrige, k)) continue;
      const { cent, restwert } = rechner.dazu(grund, k.bedarf);
      let schaden = cent;
      if (!nurPreis) {
        const vielfalt =
          (typen.size + haupt.size + Number(!typen.has(k.rezept.bild.typ)) + Number(!haupt.has(k.hauptgruppe))) / 2 +
          formen.size + Number(!formen.has(k.form));
        const ueber = Math.max(0, cent - budget);
        schaden = gewichtPreis * (cent + 0.5 * restwert) - wert - k.wert - gewichtVielfalt * vielfalt + (ueber > 0 ? 1000 + ueber : 0);
      }
      if (schaden < min - 1e-9) [min, sieger] = [schaden, k];
    }
    return [sieger, min];
  };

  // 3. Kombinieren: mehrere Startpläne, danach durch Tausche verbessern.
  const suche = (plaetze: number, nurPreis: boolean, starts: number): Kandidat[] => {
    let best: Kandidat[] = [];
    let bestSchaden = Infinity;
    for (let s = 0; s < starts; s++) {
      const wahl: Kandidat[] = [];
      // Erster Start gierig, die weiteren zufällig, damit die Suche nicht hängen bleibt.
      const reihe = s === 0 ? [] : mischen(kandidaten, rnd);
      while (wahl.length < plaetze) {
        const neu = s === 0 ? bestes(wahl, nurPreis)[0] : reihe.find((k) => erlaubt(wahl, k));
        if (!neu) break;
        wahl.push(neu);
      }
      let jetzt = Infinity;
      for (let besser = wahl.length > 0; besser; ) {
        besser = false;
        for (let i = 0; i < wahl.length; i++) {
          const [neu, schaden] = bestes(wahl.filter((_, n) => n !== i), nurPreis);
          if (neu && schaden < jetzt - 1e-9) {
            besser ||= neu !== wahl[i];
            wahl[i] = neu;
            jetzt = schaden;
          }
        }
      }
      if (wahl.length > best.length || (wahl.length === best.length && jetzt < bestSchaden)) [best, bestSchaden] = [wahl, jetzt];
    }
    return best;
  };

  const plaetze = freieTage.length;
  let wahl = suche(plaetze, false, 6);
  // 4. Prüfen: Passt es nicht, gezielt nach dem billigsten Plan suchen.
  if (kosten(wahl) > budget) {
    const billig = suche(plaetze, true, 16);
    if (billig.length > wahl.length || kosten(billig) < kosten(wahl)) wahl = billig;
  }
  const summe = kosten(wahl);
  const fehlbetrag = Math.max(0, summe - budget);

  const loesungen: Loesung[] = [];
  if (fehlbetrag > 0) {
    loesungen.push({ art: 'budget', cent: Math.ceil(summe / 100) * 100 });
    for (let n = wahl.length - 1; n >= 1; n--) {
      const cent = kosten(suche(n, true, 8));
      if (cent <= budget) {
        loesungen.push({ art: 'tage', anzahl: n + behalten.length, cent });
        break;
      }
    }
    const fest = behalten.filter((m) => m.fest && m.tag >= abTag);
    if (fest.length > 0) {
      const ohne = planeWoche({ ...auftrag, behalten: behalten.filter((m) => !fest.includes(m)) });
      if (ohne.fehlbetrag === 0) loesungen.push({ art: 'loslassen', cent: ohne.kosten });
    }
  }

  return {
    mahlzeiten: [...behalten, ...verteile(wahl.map((k) => k.rezept), freieTage, katalog, rnd).map(({ rezept, tag }) => ({
      tag, rezeptId: rezept.id, portionen: profil.personen, fest: false,
    }))].sort((a, b) => a.tag.localeCompare(b.tag)),
    kosten: summe,
    fehlbetrag,
    loesungen,
    leereTage: freieTage.slice(wahl.length),
    entfernt,
    passend: alleRezepte.length,
  };
}

/** Zufällige Auswahl und alle Favoriten. Die billigsten kommen nur dazu, wenn gespart werden soll oder muss. Sonst gäbe es jede Woche dasselbe. */
function engereWahl(gemischt: Rezept[], favoriten: ReadonlySet<string>, rechner: Rechner, profil: Profil, tage: number): Rezept[] {
  if (gemischt.length <= AUSWAHL_ZUFALL + AUSWAHL_BILLIG) return gemischt;
  const leer = rechner.basis([]);
  const wahl = new Set([...gemischt.slice(0, AUSWAHL_ZUFALL), ...gemischt.filter((r) => favoriten.has(r.id))]);
  const nachPreis = (l: Rezept[]) => l.map((r) => ({ r, cent: rechner.dazu(leer, rechner.bedarf(r, profil.personen)).cent })).sort((a, b) => a.cent - b.cent);
  const ueblich = nachPreis([...wahl])[Math.floor(wahl.size / 2)]!.cent;
  if (profil.prioritaeten.includes('guenstig') || ueblich * tage > profil.budgetCent) {
    for (const { r } of nachPreis(gemischt.filter((r) => !wahl.has(r))).slice(0, AUSWAHL_BILLIG)) wahl.add(r);
  }
  return [...wahl];
}

export interface Tauschauftrag extends Pick<Planauftrag, 'profil' | 'katalog' | 'zuletzt' | 'fehltImSchrank' | 'favoriten'> {
  /** Alle Gerichte der Woche, auch das zu tauschende. */
  mahlzeiten: readonly Mahlzeit[];
  tag: Tag;
  /** Für „andere Vorschläge“. */
  runde?: number;
  anzahl?: number;
}
export interface Vorschlag {
  rezept: Rezept;
  /** So viel teurer (oder billiger) wird die ganze Einkaufsliste. */
  unterschied: Cent;
}

/** Alternativen für einen einzelnen Tag. Der Rest der Woche bleibt, wie er ist. */
export function vorschlaege(auftrag: Tauschauftrag): Vorschlag[] {
  const { mahlzeiten, tag, profil, katalog, zuletzt, favoriten, runde = 0, anzahl = 5 } = auftrag;
  const rnd = zufall(`${tag}|tausch`);
  const rechner = new Rechner(katalog, auftrag.fehltImSchrank ?? new Set());
  const bisher = mahlzeiten.find((m) => m.tag === tag);
  const portionen = bisher?.portionen ?? profil.personen;
  const bedarf = (m: Mahlzeit) => {
    const r = katalog.rezepte.get(m.rezeptId);
    return r && r.zutaten.every((z) => katalog.zutaten.has(z.id)) ? [rechner.bedarf(r, m.portionen)] : [];
  };
  const jetzt = rechner.basis(mahlzeiten.flatMap(bedarf)).cent;
  const andere = mahlzeiten.filter((m) => m.tag !== tag);
  const grund = rechner.basis(andere.flatMap(bedarf));
  const belegt = new Set(mahlzeiten.map((m) => m.rezeptId));
  const haupt = new Map<string, number>();
  for (const m of andere) {
    const h = katalog.rezepte.get(m.rezeptId)?.hauptzutat;
    if (h) haupt.set(h, (haupt.get(h) ?? 0) + 1);
  }
  const guenstig = profil.prioritaeten.includes('guenstig') ? 4 : 1.5;
  const bewertet = [...katalog.rezepte.values()]
    .filter((r) => r.planbar && !belegt.has(r.id) && (haupt.get(r.hauptzutat) ?? 0) < MAX_GLEICHE_HAUPTZUTAT && passt(r, profil, katalog))
    .map((rezept) => {
      const { cent } = rechner.dazu(grund, rechner.bedarf(rezept, portionen));
      const punkte =
        rnd() - (guenstig * (cent - grund.cent)) / Math.max(1, profil.budgetCent) - (cent > profil.budgetCent ? 5 : 0) +
        (profil.prioritaeten.includes('schnell') ? 0.5 * (1 - Math.min(rezept.minuten, 60) / 60) : 0) +
        (favoriten?.has(rezept.id) ? BONUS_FAVORIT : 0) - (zuletzt?.has(rezept.id) ? 0.5 : 0);
      return { rezept, unterschied: cent - jetzt, punkte };
    })
    .sort((a, b) => b.punkte - a.punkte);
  // Nicht fünfmal fast dasselbe: jede Hauptzutat zuerst nur einmal.
  const gesehen = new Set<string>();
  const erste = bewertet.filter(({ rezept }) => !gesehen.has(rezept.hauptzutat) && gesehen.add(rezept.hauptzutat));
  const reihe = [...new Set([...erste, ...bewertet])];
  // Jede Runde blättert weiter. Am Ende geht es wieder von vorn los.
  const seite = runde % Math.max(1, Math.ceil(reihe.length / anzahl));
  return reihe.slice(seite * anzahl, (seite + 1) * anzahl).map(({ rezept, unterschied }) => ({ rezept, unterschied }));
}

/** Schnell Verderbliches zuerst, danach möglichst keine zwei gleichen Gerichtarten hintereinander. */
function verteile(rezepte: Rezept[], tage: Tag[], katalog: Katalog, rnd: () => number) {
  const eile = (r: Rezept) => Math.min(...r.zutaten.map((z) => katalog.zutaten.get(z.id)?.frischTage ?? 99));
  const stufe = (r: Rezept) => (eile(r) <= 2 ? 0 : eile(r) <= 4 ? 1 : 2);
  const offen = mischen(rezepte, rnd).sort((a, b) => stufe(a) - stufe(b));
  const reihe: Rezept[] = [];
  while (offen.length > 0) {
    const vorher = reihe.at(-1)?.bild.typ;
    const i = offen.findIndex((r) => stufe(r) === stufe(offen[0]!) && r.bild.typ !== vorher);
    reihe.push(offen.splice(Math.max(0, i), 1)[0]!);
  }
  return reihe.map((rezept, i) => ({ rezept, tag: tage[i]! }));
}

/** Tauscht zwei Tage. Ist der Zieltag leer, wandert das Gericht dorthin. */
export function verschiebe(mahlzeiten: readonly Mahlzeit[], von: Tag, nach: Tag): Mahlzeit[] {
  return mahlzeiten
    .map((m) => (m.tag === von ? { ...m, tag: nach } : m.tag === nach ? { ...m, tag: von } : m))
    .sort((a, b) => a.tag.localeCompare(b.tag));
}
