// Art, Zeit, Hauptzutat und Bild eines Rezepts bestimmen.
import { DEZIMAL } from './text.mjs';
import { KAT, gramm } from './zutaten.mjs';

export const ARTEN = ['haupt', 'suppe', 'salat', 'beilage', 'vorspeise', 'suess', 'backen', 'basis', 'getraenk'];
export const TYPEN = ['pasta', 'suppe', 'curry', 'pfanne', 'blech', 'topf', 'wrap', 'teller'];
export function minutenAus(kopf) {
  // „80 Minuten, davon 30 Minuten Vorbereitung“ sind 80.
  const t = kopf.replace(/,?\s*\(?\s*davon[^+;)]*\)?/gi, ' ');
  // „… Gesamt: 70 Minuten“ steht oft am Ende, nach allen Teilzeiten.
  const gesamt = /(?:insgesamt|gesamt(?:zeit|dauer)?)\s*:?\s*(?:ca\.?|etwa)?\s*(\d.*)$/i.exec(t);
  if (gesamt && gesamt.index > 0) return minutenAus(gesamt[1]);
  let summe = 0;
  const zahl = (s) => DEZIMAL[s] ?? Number(s.replace(',', '.'));
  for (const m of t.matchAll(/(\d+(?:[.,]\d+)?|[½¼¾⅓⅔])(?:\s*(?:[–-]|bis)\s*(\d+(?:[.,]\d+)?|[½¼¾⅓⅔]))?\s*(Min|St(?:un)?d|h\b|Tag|Woche|Monat)/gi)) {
    const z = zahl(m[2] ?? m[1]);
    summe += z * (/^min/i.test(m[3]) ? 1 : /^(st|h)/i.test(m[3]) ? 60 : /^tag/i.test(m[3]) ? 1440 : /^woche/i.test(m[3]) ? 10080 : 43200);
  }
  if (/über nacht/i.test(t)) summe += 480;
  return Math.round(summe);
}
/** Nennt der Kopf eine Zeit, die nicht mitzählt („ohne Garzeit“, „+ Marinierzeit“)? */
export const zeitOffen = (kopf) => /(ohne|zzgl\.?|zuzüglich|exkl\w*|plus|\+)\s+(die |der )?[a-zäöüß]*(zeit|nacht|ruhen|marinieren|einweichen)[^\d]*$/i.test(kopf) && !/insgesamt|gesamt/i.test(kopf);
/** Längste Wartezeit in den Schritten in Minuten: „über Nacht einweichen“, „mindestens 2 Stunden marinieren“. */
export function wartezeit(schritte) {
  let laengste = 0;
  for (const satz of schritte.join('\n').split(/(?<=[a-zäöüß)]{2}[.!])\s+|\n/)) {
    if (/wer (mag|möchte|will)|kann man auch|optional|haltbar|aufbewahren|aufheben|einfrieren|hält sich|halten sich|am nächsten tag (noch|schmeck)|im voraus/i.test(satz)) continue;
    const m = /(\d+(?:,\d+)?|[½¼¾]|ein(?:e|en|er)?|zwei|drei|vier|einige|mehrere)(?:\s*(?:[–-]|bis)\s*\d+)?\s*(St(?:un)?d|Tag)/i.exec(satz);
    const n = m && (DEZIMAL[m[1]] ?? ({ ein: 1, eine: 1, einen: 1, einer: 1, zwei: 2, drei: 3, vier: 4, einige: 2, mehrere: 3 }[m[1].toLowerCase()] ?? Number(m[1].replace(',', '.'))));
    const min = m && !/tag(e|en)? (vorher|zuvor|alt)|am tag|ein(e|en)? tag(es)? alt/i.test(satz) ? n * (/^tag/i.test(m[2]) ? 1440 : 60) : /über nacht|am vortag|am vorabend|am nächsten tag/i.test(satz) ? 480 : 0;
    laengste = Math.max(laengste, min);
  }
  return Math.round(laengste);
}
const REGELN = [
  ['getraenk', /getränk|cocktail|bowle|smoothie|likör|punsch|drinks?$|shake|limonade/i], ['haupt', /hauptspeise|hauptgericht/i], ['backen', /backwaren|kuchen|torte|plätzchen|gebäck|^brote?$|brote$|brötchen|muffin|stollen|kekse|waffel|teige$/i],
  ['suess', /nachspeise|dessert|^eis|speiseeis|pudding|konfitüre|marmelade|gelee|creme$|cremes|süß|praline|konfekt|kompott|fruchtsauce|mehlspeise|bonbon/i], ['suppe', /suppe|eintopf|eintöpfe/i], ['salat', /salat/i],
  ['basis', /basisrezept|sauce|soße|gewürzmischung|fonds?$|marinade|dips?$|pesto|dressing|würz|brotaufstrich|butter$|chutney|essig|öle?$|einlegen|eingelegt/i], ['vorspeise', /vorspeise|tapas|antipasti|fingerfood|snack|knabber|partyrezept|kanapee/i],
  ['haupt', /abendessen|gulasch|braten|auflauf|aufläufe|nudelgericht|pasta|pizza|curry|schnitzel|roulade|ragout|grill|wok|paella|risotto|lasagne|quiche|frikass|burger|gratin|pfannkuchen|omelett|flammkuchen|hausmannskost/i],
  ['beilage', /beilage|gemüse|knödel|klöße|püree/i],
];
const FLEISCHIG = (z) => ['fleisch', 'fisch'].includes(z.herkunft) && !z.grundvorrat && !['speck', 'bacon', 'schinkenwuerfel', 'anchovis', 'schmalz', 'gelatine', 'fond', 'fischsauce', 'austernsauce', 'currypaste'].includes(z.id);
export function artAus(kategorien, titel, mengen) {
  const fleischig = [...mengen].some(([id, m]) => m > 0 && KAT.has(id) && FLEISCHIG(KAT.get(id)));
  // „Seeteufel in Safrancreme“ ist nichts Süßes, „Schweinefleisch mit Gemüse“ keine Beilage.
  const falsch = (art) => fleischig && (art === 'suess' || (art === 'beilage' && !kategorien.some((k) => /beilage/i.test(k))));
  for (const [art, muster] of REGELN) if (!falsch(art) && kategorien.some((k) => muster.test(k))) return art;
  for (const [art, muster] of REGELN) if (!falsch(art) && muster.test(titel)) return art;
  if (fleischig) return 'haupt';
  if (mengen.has('zucker') && !mengen.has('pfeffer')) return 'suess';
  return 'beilage';
}
export const NUDELN = ['spaghetti', 'penne', 'fusilli', 'bandnudeln', 'mienudeln', 'reisnudeln', 'glasnudeln', 'cannelloni', 'lasagneplatten', 'gnocchi', 'spaetzle', 'schupfnudeln', 'suppennudeln', 'kritharaki'];
export function hauptzutat(mengen) {
  const rang = (id) => {
    const z = KAT.get(id);
    if (!z || z.grundvorrat || mengen.get(id) === 0) return -1;
    const g = z.einheit === 'stk' ? mengen.get(id) * (gramm[id] ?? 50) : mengen.get(id);
    const r = FLEISCHIG(z) ? 4 : z.gruppen?.some((x) => ['tofu', 'huelsenfruechte'].includes(x)) ? 3 : NUDELN.includes(id) || z.gruppen?.some((x) => ['reis', 'kaese'].includes(x)) ? 2 : ['kartoffeln', 'eier'].includes(id) || z.abteilung === 'obst_gemuese' ? 1.5 : 1;
    return r * 10_000 + Math.min(g, 9_000);
  };
  return [...mengen.keys()].sort((a, b) => rang(b) - rang(a))[0];
}
export function bildtyp(art, titel, mengen) {
  if (art === 'suppe') return /eintopf|gulasch|chili/i.test(titel) ? 'topf' : 'suppe';
  if (/curry/i.test(titel)) return 'curry';
  if (/wrap|tortilla|burrito|taco|döner|sandwich|burger|toast/i.test(titel)) return 'wrap';
  if (/auflauf|gratin|lasagne|pizza|ofen|überbacken|quiche|flammkuchen|blech|strudel|cannelloni/i.test(titel) || art === 'backen') return 'blech';
  if (NUDELN.some((n) => mengen.get(n) > 0)) return 'pasta';
  if (/gulasch|ragout|eintopf|schmor|topf|braten|roulade|risotto/i.test(titel)) return 'topf';
  if (/pfanne|pfannkuchen|omelett|gebraten|wok|rösti|puffer|spiegelei|rührei/i.test(titel)) return 'pfanne';
  return 'teller';
}
const FARBE = {
  tomaten: 'C4402A', tomaten_gehackt: 'C4402A', tomaten_passiert: 'C4402A', kirschtomaten: 'D9432F', tomatenmark: 'B23A26', paprika: 'D9432F', karotte: 'E8833A', kuerbis: 'E8963A', suesskartoffel: 'E0803C', brokkoli: '4F8A4C', blattspinat_tk: '4F8A4C', spinat_frisch: '4F8A4C',
  bohnen_frisch: '6FA35B', erbsen_tk: '7DB05C', zucchini: '7FA650', lauch: '9CC06B', salatgurke: '8DBB6A', petersilie: '5E9151', basilikum: '5E9151', koriander: '5E9151', dill: '6FA35B', kartoffeln: 'E8C76A', mais: 'F2C84B', eier: 'F2CE63', kaese_gerieben: 'F0CC5A', gouda: 'F0CC5A', bergkaese: 'E9C46A', hartkaese: 'F0D998',
  sahne: 'F7EBD0', creme_fraiche: 'F7EBD0', milch: 'F7EBD0', kokosmilch: 'F4E7CF', champignons: 'C9A980', aubergine: '6B4460', rote_bete: '8E2A4E', rotkohl: '7A3560', rotwein: '7A2E3A', speck: 'B5523C', hackfleisch: '8C4A2F', rinderhack: '8C4A2F', rinderhals: '7D4128', rindersteak: '8A4530', schweineschnitzel: 'C68A54', schweinegulasch: 'A8623E',
  haehnchenbrust: 'DDA868', haehnchenschenkel: 'C98A4B', haehnchen_ganz: 'C98A4B', lachs_frisch: 'EE9A78', lachsfilet_tk: 'EE9A78', raeucherlachs: 'EE8F70', kabeljau: 'F1E6D2', garnelen_tk: 'EFA07E', linsen: '9A6B3F', kidneybohnen: '6E2430', kichererbsen: 'E0B870', oliven: '55603A', currypulver: 'DB8A2E', kurkuma: 'E0A030', schokolade: '5A3423', kakao: '5A3423',
  erdbeeren: 'D83A4A', himbeeren: 'D2415C', heidelbeeren: '4A4E86', kirschen: 'A3243B', apfel: 'D8C25A', orange: 'EE9A3A', zitrone: 'F2D64B', banane: 'F0DB82', quark: 'F9F1DE', zwiebel: 'EAD9B0', fusilli: 'EBC565', bandnudeln: 'EBC565', spaghetti: 'EBC565', langkornreis: 'F3EAD3', basmatireis: 'F3EAD3', risottoreis: 'F1E2BC', weisskohl: 'CFDCA0', sauerkraut: 'E3D49A', wirsing: '7FA650',
};
const GRUND = { haupt: 'E2B04A', suppe: 'D98A3C', salat: 'A9C46C', beilage: 'E0C27A', vorspeise: 'E7C58E', suess: 'EBC2B4', backen: 'D9A25B', basis: 'C9773F', getraenk: 'E6A65C' };
export function farben(art, mengen) {
  const da = [...mengen.entries()].filter(([id, m]) => m > 0 && FARBE[id]).sort(([a, x], [b, y]) => (KAT.get(b).einheit === 'stk' ? y * (gramm[b] ?? 50) : y) - (KAT.get(a).einheit === 'stk' ? x * (gramm[a] ?? 50) : x)).map(([id]) => FARBE[id]);
  const f = [...new Set(da)];
  const [grund = GRUND[art], ...rest] = f;
  return [grund, ...[...rest, 'F7E7C6', '6FA35B', 'C2502E', 'E8C76A'].filter((x) => x !== grund).slice(0, 3)].join('');
}
export const streue = (id) => { let h = id * 2654435761 % 4294967296; h ^= h >>> 15; return (h * 2246822519) % 4294967296; };
