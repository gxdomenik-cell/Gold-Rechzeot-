import { describe, expect, it } from 'vitest';
import { minutenAus } from '../scripts/sammlung/einordnen.mjs';
import { gliedere, saeubere, vorlagen, zeilen } from '../scripts/sammlung/text.mjs';
import { nurImText } from '../scripts/sammlung/textkontrolle.mjs';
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
  it('übernimmt Temperatur, Heizart und Minuten aus den Kürzeln', () => {
    const t = (s) => saeubere(vorlagen(s));
    expect(t('Das Backrohr auf {{Grad|200}} [[zubereitung:Backofen#Backofen vorheizen|vorheizen]].')).toBe('Das Backrohr auf 200 °C vorheizen.');
    expect(t('Bei Ober-/Unterhitze {{OberUnterhitze}} auf {{G|150-170}}, {{Umluft}} {{Grad|140}}')).toBe('Bei Ober-/Unterhitze auf 150–170 °C, Umluft 140 °C');
    expect(t('auf 180{{G|C}} heizen, alles 10 {{M}} dünsten, mit Grillstufe {{Grill}} bräunen')).toBe('auf 180 °C heizen, alles 10 Minuten dünsten, mit Grillstufe bräunen');
  });
  it('rechnet Zeiten zusammen', () => {
    expect(['45 Minuten', 'Zubereitung: 20 Minuten + Kochzeit: 5 Minuten', '1 Stunde und 15 Minuten', '10–15 min', '1 Tag', ''].map(minutenAus)).toEqual([45, 25, 75, 15, 1440, 0]);
  });
});
