import { describe, expect, it } from 'vitest';
import richtpreise from '../data/richtpreise.json';
import { KATALOG } from '../src/data/katalog';
import { JE_PAKET } from '../src/data/sammlung';
import { ZUTATEN } from '../src/data/zutaten';
import { allergeneImRezept, ausschluesse, ernaehrungsform, passt } from '../src/domain/filter';
import { ALLERGENE, ARTEN, GERAETE, type Allergen, type Ernaehrung } from '../src/domain/typen';
import { bleibtRoh, formText, kochhinweise } from '../src/domain/texte';
import { lies, PROFIL, SAMMLUNG, TESTKATALOG } from './hilfe';

const rezepte = [...KATALOG.rezepte.values()];
const planbar = rezepte.filter((r) => r.planbar);

describe('Zutaten', () => {
  it('haben eindeutige IDs', () => expect(new Set(ZUTATEN.map((z) => z.id)).size).toBe(ZUTATEN.length));
  it('haben für jede Packung einen Richtpreis in ganzen Cent', () => {
    for (const z of ZUTATEN) {
      expect(z.packungen.length, z.id).toBeGreaterThan(0);
      for (const p of z.packungen) {
        const preis = KATALOG.preis(z.id, p.menge);
        expect(preis, `${z.id} ${p.menge}`).toBeDefined();
        expect(Number.isInteger(preis!.cent) && preis!.cent > 0).toBe(true);
        expect(preis).toMatchObject({ quelle: 'geschaetzt', stand: richtpreise.stand });
      }
    }
  });
  it('passen genau zur Preistabelle', () => {
    expect(Object.keys(richtpreise.preise).sort()).toEqual(ZUTATEN.map((z) => z.id).sort());
    for (const z of ZUTATEN) expect(Object.keys(richtpreise.preise[z.id as keyof typeof richtpreise.preise]).map(Number).sort((a, b) => a - b)).toEqual(z.packungen.map((p) => p.menge).sort((a, b) => a - b));
  });
  it('werden alle in einem Rezept verwendet oder sind Grundvorrat', () => {
    const benutzt = new Set([...rezepte, ...TESTKATALOG.rezepte.values()].flatMap((r) => r.zutaten.map((z) => z.id)));
    expect(ZUTATEN.filter((z) => !z.grundvorrat && !benutzt.has(z.id)).map((z) => z.id)).toEqual([]);
  });
  it('nennen keinen Käse vegetarisch, der immer mit tierischem Lab entsteht', () => {
    for (const z of ZUTATEN) if (z.herkunft === 'vegetarisch') expect([z.name, ...z.synonyme].join(' ')).not.toMatch(/parmesan|parmigiano|grana|pecorino|gorgonzola/i);
  });
  it('mit heiklen Namen tragen die richtigen Allergene', () => {
    const regeln: [RegExp, Allergen][] = [
      [/milch$|butter$|sahne(?!steif)|schmand|joghurt|käse|feta/i, 'milch'], [/spaghetti|penne|couscous|spätzle|schupfnudel|(?<!buch)weizen|sojasauce/i, 'gluten'],
      [/^eier|spätzle|schupfnudel/i, 'eier'], [/tofu|soja/i, 'soja'], [/lachs|thunfisch/i, 'fisch'], [/erdnuss/i, 'erdnuesse'],
      [/senf/i, 'senf'], [/brühe/i, 'sellerie'],
    ];
    for (const z of ZUTATEN) {
      if (/kokosmilch|erdnussbutter/i.test(z.name)) {
        expect(z.allergene).not.toContain('milch');
        continue;
      }
      if (/^glutenfrei/i.test(z.name)) {
        expect([...z.allergene, ...(z.allergeneUnklar ?? [])], z.name).not.toContain('gluten');
        continue;
      }
      for (const [muster, allergen] of regeln) if (muster.test(z.name)) expect(z.allergene, z.name).toContain(allergen);
    }
  });
});

describe('Rezeptsammlung', () => {
  const pakete = Array.from({ length: Math.ceil(rezepte.length / JE_PAKET) }, (_, i) => lies<Record<string, [string[], string[], string[]]>>(`${i}.json`));

  it('hat mehr als 10.000 Rezepte mit eindeutigen IDs aus zwei Quellen', () => {
    expect(SAMMLUNG.rezepte.length).toBeGreaterThan(10_000);
    expect(rezepte.length).toBe(SAMMLUNG.rezepte.length);
    expect(Object.keys(SAMMLUNG.quellen)).toEqual(['kw', 'wb']);
  });
  it('nennt bei jedem Rezept Quelle, Adresse und Lizenz', () => {
    for (const r of rezepte) {
      expect(r.quelle.url, r.titel).toMatch(/^https:\/\/(www\.kochwiki\.org\/wiki\/|de\.wikibooks\.org\/wiki\/Kochbuch\/)\S+$/);
      expect(r.quelle.lizenz).toMatch(/^CC BY-SA [34]\.0$/);
    }
  });
  it('ist vollständig: Titel, Art, bekannte Zutaten, Texte im richtigen Paket', () => {
    for (const r of rezepte) {
      const maengel: string[] = [];
      if (!r.titel.trim()) maengel.push('Titel');
      if (!ARTEN.includes(r.art)) maengel.push('Art');
      if (!(r.portionen >= 1 && r.portionen <= 30)) maengel.push('Portionen');
      if (r.zutaten.length === 0 || r.zutaten.some((z) => !KATALOG.zutaten.has(z.id) || !(z.menge >= 0))) maengel.push('Zutaten');
      if (new Set(r.zutaten.map((z) => z.id)).size !== r.zutaten.length) maengel.push('Zutat doppelt');
      if (!r.bild.akzente.concat(r.bild.grund).every((f) => /^#[0-9A-F]{6}$/.test(f))) maengel.push('Farben');
      const d = pakete[r.paket]?.[r.id];
      if (!d || d[0].length < 2 || d[1].length < 1) maengel.push('Texte');
      expect(maengel, r.titel).toEqual([]);
    }
  });
  it('enthält keine Reste der Wiki-Schreibweise', () => {
    const treffer = pakete.flatMap((p) => Object.entries(p).flatMap(([id, d]) => d.flat().filter((t) => /\[\[|\]\]|\{\{|\}\}|<\/?[a-z]+>|'''|&[a-z]+;/.test(t)).map((t) => `${id}: ${t.slice(0, 80)}`)));
    expect(treffer.slice(0, 10)).toEqual([]);
  });
  it('hat die Ofentemperaturen aus dem Original', () => {
    const texte = pakete.flatMap((p) => Object.values(p).flatMap((d) => d[1]));
    expect(texte.filter((t) => t.includes('°C')).length).toBeGreaterThan(3_000);
    const luecke = texte.filter((t) => /(Ofen|ofen|rohr|ohr|hitze|mluft|chiene) (auf|bei|mit) (vorheizen|vorgeheizt|backen|überbacken|garen|braten|schalten|zurück|etwa \d+ Min|ca\. \d+ Min)/.test(t));
    // Ein einziges Rezept nennt schon im Original keine.
    expect(luecke.map((t) => t.slice(0, 120))).toHaveLength(1);
  });
  it('plant nur Abendessen mit geprüften Zutaten, Zeit und üblichen Portionen', () => {
    expect(planbar.length).toBeGreaterThan(500);
    for (const r of planbar) {
      expect(['haupt', 'suppe'], r.titel).toContain(r.art);
      expect(r.zutaten.some((z) => z.id.startsWith('?')), r.titel).toBe(false);
      expect(r.minuten, r.titel).toBeGreaterThanOrEqual(5);
      expect(r.minuten, r.titel).toBeLessThanOrEqual(150);
      expect(r.portionen, r.titel).toBeLessThanOrEqual(8);
    }
  });
  it.each([['vegan', 20], ['vegetarisch', 130], ['pescetarisch', 200], ['alles', 500]] as [Ernaehrung, number][])('%s: mindestens %i Abendessen', (ernaehrung, n) => {
    expect(planbar.filter((r) => passt(r, { ...PROFIL, ernaehrung }, KATALOG)).length).toBeGreaterThanOrEqual(n);
  });

  // Unabhängig vom Umwandler: einfache Wörter in den fertigen Zutatenzeilen müssen zum Allergen führen.
  const woerter: [RegExp, Allergen][] = [
    [/(^|\s)(butter|milch|sahne|schlagsahne|crème fraîche|schmand|quark|joghurt|parmesan|mozzarella|gouda|emmentaler|frischkäse|schafskäse)(?=\s|,|$)/i, 'milch'],
    [/(^|\s)(ei|eier|eigelb|eiweiß|eidotter)(?=\s|,|$)/i, 'eier'], [/(^|\s)(mehl|weizenmehl|spaghetti|nudeln|bandnudeln|semmelbrösel|brötchen|toastbrot)(?=\s|,|$)/i, 'gluten'],
    [/(^|\s)(mandeln|walnüsse|haselnüsse|cashewkerne|pistazien|pinienkerne)(?=\s|,|$)/i, 'schalenfruechte'], [/erdnüsse|erdnussbutter/i, 'erdnuesse'], [/lachs(?!schinken)|thunfisch|kabeljau|sardellen/i, 'fisch'],
    [/garnelen|shrimps/i, 'krebstiere'], [/(^|\s)muscheln|miesmuscheln/i, 'weichtiere'], [/sojasauce|(^|\s)tofu/i, 'soja'], [/sesam/i, 'sesam'], [/sellerie/i, 'sellerie'], [/(^|\s)senf(?=\s|,|$)/i, 'senf'],
  ];
  it('übersieht in den Zutatenzeilen kein Allergen', () => {
    const fehlt: string[] = [];
    let geprueft = 0;
    for (const r of rezepte) {
      const zeilen = pakete[r.paket]![r.id]![0].filter((z) => !/ohne |glutenfrei|pinienkerne|vegan|kein |muschelnudeln/i.test(z)).join(' | ');
      const gesperrt = new Set(ALLERGENE.filter((a) => !passt(r, { ernaehrung: 'alles', allergien: [a], abgelehnt: [], geraete: [...GERAETE] }, KATALOG)));
      for (const [muster, allergen] of woerter) {
        if (!muster.test(zeilen)) continue;
        geprueft++;
        if (!gesperrt.has(allergen)) fehlt.push(`${r.titel}: ${allergen} (${muster.exec(zeilen)![0].trim()})`);
      }
    }
    expect(geprueft).toBeGreaterThan(10_000);
    expect(fehlt).toEqual([]);
  });
  // Jede Zeile war einmal ein Fehler: Das Gericht ging durch, obwohl es etwas Verbotenes enthielt.
  const mitRegel = (regeln: Partial<typeof PROFIL>) => (id: string) => passt(KATALOG.rezepte.get(id)!, { ...PROFIL, ernaehrung: 'alles', allergien: [], abgelehnt: [], geraete: [...GERAETE], ...regeln }, KATALOG);
  it.each([
    ['kw-32571', 'milch', 'Muscheln in Mehlbutter'], ['kw-31110', 'fisch', 'Saiblingsfilet nur im Text'], ['kw-26664', 'milch', 'Butterschmalz'], ['kw-26246', 'schalenfruechte', 'Mandelbutter'],
    ['kw-30745', 'sulfite', 'Weißwein nur im Text'], ['kw-5132', 'eier', 'Mayonnaise aus einem anderen Rezept'], ['kw-46539', 'sulfite', 'Weißwein'],
  ] as [string, Allergen, string][])('%s enthält %s (%s)', (id, allergen) => {
    expect(mitRegel({ allergien: [allergen] })(id)).toBe(false);
  });
  it('hält Vegane von Butter fern und „kein Schwein“ von Wildschwein und Schinken', () => {
    expect(['kw-2607', 'kw-49212'].filter(mitRegel({ ernaehrung: 'vegan' }))).toEqual([]);
    expect(['kw-46539', 'kw-2699', 'kw-32652'].filter(mitRegel({ abgelehnt: ['gruppe:schwein'] }))).toEqual([]);
  });
  it('plant nie rohes Fleisch oder rohen Fisch und warnt davor', () => {
    const roh = rezepte.filter(bleibtRoh);
    expect(roh.length).toBeGreaterThan(20);
    expect(roh.filter((r) => r.planbar)).toEqual([]);
    for (const id of ['kw-23119', 'kw-11933', 'kw-36465', 'kw-55697', 'kw-29514']) {
      const r = KATALOG.rezepte.get(id)!;
      expect(bleibtRoh(r), r.titel).toBe(true);
      const text = kochhinweise(r, KATALOG).join(' ');
      expect(text, r.titel).toContain('Schwangere');
      // „Ganz durchgaren“ würde dem Rezept widersprechen.
      expect(text, r.titel).not.toMatch(/70.°C/);
    }
    // Umgekehrt: Was gegart wird, heißt nicht roh.
    expect(planbar.filter((r) => /tatar|carpaccio|sushi|ceviche|hackepeter/i.test(r.titel) && !/räucher|gemüse|rote bete/i.test(r.titel)).map((r) => r.titel)).toEqual([]);
  });
  it('nennt ungeprüfte Gerichte nicht „mit Fleisch“', () => {
    const r = rezepte.find((x) => x.zutaten.some((z) => z.id.startsWith('?')) && x.zutaten.every((z) => z.id.startsWith('?') || KATALOG.zutaten.get(z.id)?.herkunft === 'pflanzlich'))!;
    expect(formText(r, KATALOG)).toBe('Zutat ungeprüft');
  });
  it('sperrt ungeprüfte Zutaten bei jeder Allergie und Ernährungsweise', () => {
    const offen = rezepte.filter((r) => r.zutaten.some((z) => z.id.startsWith('?')));
    expect(offen.length).toBeGreaterThan(1_000);
    for (const r of offen.slice(0, 500)) {
      for (const a of ALLERGENE) expect(passt(r, { ...PROFIL, allergien: [a] }, KATALOG), r.titel).toBe(false);
      expect(passt(r, { ...PROFIL, ernaehrung: 'pescetarisch' }, KATALOG), r.titel).toBe(false);
    }
  });
});

describe('Ernährungsform', () => {
  it('folgt aus den Zutaten', () => {
    const form = (id: string) => ernaehrungsform(TESTKATALOG.rezepte.get(id)!, TESTKATALOG);
    expect(form('rote-linsen-kokos-suppe')).toBe('vegan');
    expect(form('kaesespaetzle-roestzwiebeln')).toBe('vegetarisch');
    expect(form('thunfisch-tomaten-penne')).toBe('fisch');
    expect(form('schupfnudel-sauerkraut-pfanne')).toBe('fleisch');
  });
  it('zählt auch Zutaten mit Menge 0 für Allergien, kauft sie aber nicht', () => {
    const r = { ...TESTKATALOG.rezepte.get('rote-linsen-kokos-suppe')!, zutaten: [{ id: 'butter', menge: 0 }] };
    expect(allergeneImRezept(r, KATALOG).map((a) => a.allergen)).toEqual(['milch']);
    expect(ausschluesse(r, { ...PROFIL, allergien: ['milch'] }, KATALOG)).toHaveLength(1);
  });
});
