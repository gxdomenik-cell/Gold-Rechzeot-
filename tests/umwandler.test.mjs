import { describe, expect, it } from 'vitest';
import { artAus, minutenAus, wartezeit, zeitOffen } from '../scripts/sammlung/einordnen.mjs';
import { gliedere, saeubere, vorlagen, zeilen } from '../scripts/sammlung/text.mjs';
import { abgedeckt, bleibtRoh, erbe, nurImText } from '../scripts/sammlung/textkontrolle.mjs';
import { zutatenAus } from '../scripts/sammlung/zutaten.mjs';

const lies = (...z) => Object.fromEntries(zutatenAus(z.map((roh) => ({ roh: vorlagen(roh) }))).mengen);

describe('Zutaten erkennen', () => {
  it.each([
    ['350 g getrocknete [[Zutat:Linse|Linsen]]', { linsen: 350 }],
    ['{{B|1|2}} l [[Zutat:Milch|Milch]]', { milch: 500 }],
    ['2–3 [[Zutat:Knoblauch|Knoblauchzehen]]', { knoblauch: 2.5 }],
    ['1 TL [[Zutat:Paprika|Paprikapulver]]', { paprikapulver: 4 }],
    ['8 Scheiben [[Zutat:Kochschinken|Kochschinken]] (ca. 300 g)', { kochschinken: 300 }],
    ['1 l [[Zutat:Gemüsebrühe|Gemüsebrühe]]', { gemuesebruehe: 20 }],
    ['2 EL Olivenöl', { olivenoel: 24 }],
    ['Salz, Pfeffer', { salz: 2, pfeffer: 2 }],
    ['1 l Wasser', {}],
    // Der Verweis zeigt auf das Gemüse, die Zeile sagt mehr.
    ['1 Dose [[Zutat:Tomate|Tomaten]] (400 g)', { tomaten_gehackt: 400 }],
    ['250 g [[Zutat:Bohne|weiße Bohnen]] aus der Dose', { weisse_bohnen: 250 }],
    ['300 g [[Zutat:Bohne|grüne Bohnen]]', { bohnen_frisch: 300 }],
    ['500 g [[Zutat:Kasseler|Kasseler]]', { kasseler: 500 }],
    ['3 EL [[Zutat:Paniermehl|Fertigprodukt]]', { paniermehl: 36 }],
    ['je 1 rote, gelbe und grüne [[Zutat:Paprika|Paprika]]', { paprika: 3 }],
    ['1 rote und 1 grüne [[Zutat:Paprika|Paprika]]', { paprika: 2 }],
    ['2\u22123 [[Zutat:Knoblauch|Knoblauchzehen]]', { knoblauch: 2.5 }],
  ])('%s', (zeile, mengen) => expect(lies(zeile)).toEqual(mengen));
  it('merkt sich Alternativen für Allergien, kauft aber nur die erste', () => {
    expect(lies('2 EL [[Zutat:Margarine|Margarine]] oder [[Zutat:Butter|Butter]]')).toEqual({ margarine: 24, butter: 0 });
  });
  it('rät nie: Unbekanntes bleibt ungeprüft', () => {
    expect(lies('100 g [[Zutat:Phantasiekraut|Phantasiekraut]]')).toEqual({ '?Phantasiekraut': 1 });
    expect(lies('3 EL Geheimpaste')).toEqual({ '?Geheimpaste': 1 });
    // Der Verweis zeigt auf Walnuss, gemeint ist etwas Verarbeitetes.
    expect(Object.keys(lies('1 [[Zutat:Kartoffel|Kartoffelsalat]]'))[0]).toMatch(/^\?/);
  });
});

describe('Zweite Kontrolle im Text', () => {
  it('findet, was in den Zutaten fehlt', () => {
    expect(nurImText('Zum Schluss mit Butter und Walnüssen servieren', ['spaghetti'])).toEqual(['!milch', '!schalenfruechte']);
    expect(nurImText('Mit einem verquirlten Ei bestreichen', ['mehl'])).toEqual(['!eier']);
  });
  it('fällt nicht auf ähnliche Wörter herein', () => {
    expect(nurImText('Kokosmilch und Muskatnuss, mehligkochende Kartoffeln, Fruchtfleisch, walnussgroße Stücke, zwei kleine Zweige', ['kokosmilch'])).toEqual([]);
  });
  it('nimmt Ausnahmen nur für ihr eigenes Allergen', () => {
    // Butterschmalz ist kein Schmalz vom Schwein, aber Milch.
    expect(nurImText('In Butterschmalz anbraten', ['mehl'])).toEqual(['!milch']);
    expect(nurImText('Erdnussbutter unterrühren', ['mehl'])).toEqual(['!erdnuesse']);
  });
  it('findet Wein, Fischarten und Schwein auch neben ungeprüften Zutaten', () => {
    expect(nurImText('Mit Weißwein ablöschen, Saiblingsfilet zugeben', ['mehl'])).toEqual(['!fisch', '!sulfite', '!alkohol']);
    expect(nurImText('Mit Parmaschinken belegen', ['?Irgendwas'])).toEqual(['!schwein']);
  });
  it('gibt Allergene an Rezepte weiter, die darauf verweisen', () => {
    const e = erbe(['butter', 'speck', '?Geheimpaste']);
    expect(e).toEqual(expect.arrayContaining(['!milch', '!fleisch', '!schwein', '?Geheimpaste']));
    expect(abgedeckt('!milch', ['sahne'])).toBe(true);
    expect(abgedeckt('!milch', ['kokosmilch'])).toBe(false);
  });
  it('erkennt, was roh gegessen wird', () => {
    expect(bleibtRoh('Rindertatar', 'Alles vermengen.', ['rinderhack'])).toBe(true);
    expect(bleibtRoh('Mettbrötchen', 'Bestreichen.', ['hackfleisch'])).toBe(true);
    expect(bleibtRoh('Frikadellen', 'In der Pfanne braten.', ['hackfleisch'])).toBe(false);
    expect(bleibtRoh('Carpaccio von Roter Bete', 'Dünn schneiden.', ['rote_bete'])).toBe(false);
  });
  it('meldet nichts doppelt', () => expect(nurImText('Butter schmelzen', ['butter'])).toEqual([]));
});

describe('Seiten zerlegen', () => {
  const seite = '== Zutaten ==\n* 1 Ei\n=== Soße ===\n* 100 g Butter\n== Kochgeschirr ==\n* 1 Topf\n== Zubereitung ==\n* Kochen.\n== Beilagen ==\n* [[Baguette]]\n== Zutaten ==\n* 1 Kuh\n';
  it('behält Zwischenüberschriften und hört beim zweiten Rezept auf', () => {
    const t = gliedere(seite);
    expect(zeilen(t.zutaten).map((z) => [z.titel, saeubere(z.roh)])).toEqual([['', '1 Ei'], ['Soße', '100 g Butter']]);
    expect(zeilen(t.schritte).map((z) => z.roh)).toEqual(['Kochen.']);
    expect(zeilen(t.beilagen).map((z) => saeubere(z.roh))).toEqual(['Baguette']);
  });
  it('verliert keine Zutaten und Schritte unter verschachtelten Überschriften', () => {
    const t = gliedere('== Zutaten ==\n* 1 Huhn\n==== Beilagen ====\n* 200 g Reis\n== Zubereitung ==\n=== Vorbereitung ===\n* Waschen.\n==== Beilagen ====\n* Reis kochen.\n== Galerie ==\n=== Fertigstellung ===\n* Bei 180 Grad backen.\n== Beilagen ==\n* Salat\n');
    expect(zeilen(t.zutaten).map((z) => z.roh)).toEqual(['1 Huhn', '200 g Reis']);
    expect(zeilen(t.schritte).map((z) => z.roh)).toEqual(['Waschen.', 'Reis kochen.', 'Bei 180 Grad backen.']);
    expect(zeilen(t.beilagen).map((z) => z.roh)).toEqual(['Salat']);
  });
  it('nimmt die erste Variante als Rezept, wenn es nur Varianten gibt', () => {
    const t = gliedere('== Zutaten ==\n* 1 Ei\n* Salz\n== Zubereitung ==\n=== Variante I ===\n* Braten.\n=== Variante II ===\n* Kochen.\n');
    expect([t.schritte, t.varianten].map((x) => zeilen(x).map((z) => z.roh))).toEqual([['Braten.'], ['Kochen.']]);
  });
  it('macht aus „Sauce zu …“ keinen Kochschritt', () => {
    const t = gliedere('== Zutaten ==\n* 1 Ei\n* Salz\n== Zubereitung ==\n* Rühren.\n== Sauce zu ==\n* [[Spargel]]\n== Getränketipp ==\n* Wein\n');
    expect(zeilen(t.schritte).map((z) => z.roh)).toEqual(['Rühren.']);
  });
  it('übernimmt Temperatur, Heizart und Minuten aus den Kürzeln', () => {
    const t = (s) => saeubere(vorlagen(s));
    expect(t('Das Backrohr auf {{Grad|200}} [[zubereitung:Backofen#Backofen vorheizen|vorheizen]].')).toBe('Das Backrohr auf 200 °C vorheizen.');
    expect(t('Bei Ober-/Unterhitze {{OberUnterhitze}} auf {{G|150-170}}, {{Umluft}} {{Grad|140}}')).toBe('Bei Ober-/Unterhitze auf 150–170 °C, Umluft 140 °C');
    expect(t('auf 180{{G|C}} heizen, alles 10 {{M}} dünsten, mit Grillstufe {{Grill}} bräunen')).toBe('auf 180 °C heizen, alles 10 Minuten dünsten, mit Grillstufe bräunen');
  });
  it('rechnet Zeiten zusammen', () => {
    expect(['45 Minuten', 'Zubereitung: 20 Minuten + Kochzeit: 5 Minuten', '1 Stunde und 15 Minuten', '10–15 min', '1 Tag', ''].map(minutenAus)).toEqual([45, 25, 75, 15, 1440, 0]);
    expect(['80 Minuten, davon 30 Minuten Vorbereitung', '½ Stunde', 'Garen: 20 Minuten Braten: 50 Minuten Gesamt: 70 Minuten'].map(minutenAus)).toEqual([80, 30, 70]);
  });
  it('merkt, wenn im Kopf die Wartezeit fehlt', () => {
    expect(wartezeit(['Das Fleisch über Nacht marinieren.'])).toBe(480);
    expect(wartezeit(['Mindestens 2 Stunden ziehen lassen.', 'Kurz braten.'])).toBe(120);
    expect(wartezeit(['Im Kühlschrank 3 Tage haltbar.'])).toBe(0);
    expect([zeitOffen('30 Minuten ohne Garzeit'), zeitOffen('30 Minuten')]).toEqual([true, false]);
  });
  it('ordnet Fleisch und Fisch nicht bei Süßem ein', () => {
    expect(artAus(['Süßspeisen'], 'Hühnchen Süß-Sauer', new Map([['haehnchenbrust', 500]]))).toBe('haupt');
    expect(artAus(['Süßspeisen'], 'Grießbrei', new Map([['griess', 100]]))).toBe('suess');
  });
});
