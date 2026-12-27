/**
 * Macht aus freien Rezept-Wikis die Rezeptdateien der App.
 *   node scripts/sammlung.mjs <Ordner mit kochwiki/seiten.jsonl und wikibooks/seiten.jsonl> [Zielordner]
 * Quellen: Koch-Wiki (CC BY-SA 3.0) und das Wikibooks-Kochbuch (CC BY-SA 4.0). Der Wortlaut der Rezepte bleibt.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { ARTEN, NUDELN, TYPEN, artAus, bildtyp, farben, hauptzutat, minutenAus, streue, wartezeit, zeitOffen } from './sammlung/einordnen.mjs';
import { GERAETE, geraeteAus } from './sammlung/geraete.mjs';
import { gliedere, saeubere, teileLange, vorlagen, zeilen } from './sammlung/text.mjs';
import { abgedeckt, bleibtRoh, erbe, nurImText } from './sammlung/textkontrolle.mjs';
import { KAT, gramm, gross, nachName, zutatenAus } from './sammlung/zutaten.mjs';

const [, , quelle, ziel = 'public/rezepte'] = process.argv;
const JE_PAKET = 100;
const PREISE = JSON.parse(readFileSync(new URL('../data/richtpreise.json', import.meta.url), 'utf8')).preise;

// Kopfangaben der Quellen in dieselbe Form bringen
const feldAus = (kopf) => (n) => saeubere(new RegExp(`(?:^|\\||\\n)\\s*${n}\\s*=([^\\n]*)`).exec(kopf)?.[1]?.replace(/\|\s*$/, '') ?? '');
const QUELLEN = {
  kw: {
    datei: 'kochwiki', name: 'Koch-Wiki', basis: 'https://www.kochwiki.org/wiki/', lizenz: 'CC BY-SA 3.0',
    kopf(text) {
      const m = /\{\{\s*(Rezept|Getränk)\s*\|([\s\S]*?)\}\}/i.exec(text);
      if (!m) return null;
      const feld = feldAus(m[2]);
      return { menge: feld('Menge'), zeit: feld('Zeit'), getraenk: /getränk/i.test(m[1]) };
    },
    titel: (t) => t,
  },
  wb: {
    datei: 'wikibooks', name: 'Wikibooks-Kochbuch', basis: 'https://de.wikibooks.org/wiki/Kochbuch/_', lizenz: 'CC BY-SA 4.0',
    kopf(text) {
      const feld = feldAus(/RezeptBox([\s\S]*?)\n\}\}/.exec(text)?.[1] ?? '');
      const zelle = (n) => saeubere(new RegExp(`${n}[^\\n]*\\n\\|+([^\\n]*)`).exec(text)?.[1] ?? '');
      const p = feld('Portionen');
      return { menge: (/^\d+$/.test(p) ? `${p} Personen` : p) || zelle('Rezeptmenge für') || feld('Menge'), zeit: feld('Zeit bis Servierung') || feld('Zubereitungszeit') || zelle('Zeitbedarf'), getraenk: /Kategorie:Kochbuch\/ (Getränke|Alkoholfreies Getränk)/.test(text) };
    },
    titel: (t) => t.replace(/^Kochbuch\/\s*/, ''),
  },
};

const SATT = new Set([...NUDELN, 'langkornreis', 'basmatireis', 'risottoreis', 'naturreis', 'couscous', 'bulgur', 'quinoa', 'hirse', 'graupen', 'polenta', 'tortillas', 'pizzateig', 'blaetterteig', 'griess', 'quinoa', 'kritharaki', 'gruenkern', 'haferflocken']);
const OBST = new Set(['apfel', 'birne', 'banane', 'orange', 'mandarine', 'ananas', 'mango', 'erdbeeren', 'himbeeren', 'heidelbeeren', 'brombeeren', 'johannisbeeren', 'kirschen', 'sauerkirschen', 'pflaumen', 'aprikosen', 'pfirsich', 'feigen', 'rhabarber', 'weintrauben', 'granatapfel', 'zitrone', 'limette']);
const rezepte = [];
const weg = {};
const gruende = {};
const einzige = {};
const plus = (o, k) => { o[k] = (o[k] ?? 0) + 1; };
for (const [kuerzel, q] of Object.entries(QUELLEN)) {
  const gesehen = new Set();
  for (const zeile of readFileSync(`${quelle}/${q.datei}/seiten.jsonl`, 'utf8').split('\n')) {
    if (!zeile) continue;
    const s = JSON.parse(zeile);
    if (gesehen.has(s.id)) continue;
    gesehen.add(s.id);
    const titel = q.titel(s.titel);
    const text = vorlagen(s.text);
    const kopf = q.kopf(text);
    if (!kopf || /^(Techniken|Vorlage|Navigationsleiste|Neues Rezept)\//.test(titel) || /Zutat 1/.test(text)) { plus(weg, `${kuerzel}: kein Rezept`); continue; }
    const teile = gliedere(text);
    const zz = zeilen(teile.zutaten);
    const ss = teileLange(zeilen(teile.schritte));
    // „Folgt …“ oder nur ein Verweis auf Bilder: Das Rezept ist im Original noch nicht fertig.
    const anleitung = ss.map((z) => saeubere(z.roh)).join(' ');
    if (zz.filter((z) => z.liste || /^\d/.test(z.roh)).length < 2 || anleitung.length < 15 || (ss.length === 1 && /bilderfolge/i.test(anleitung))) { plus(weg, `${kuerzel}: unvollständig`); if (process.env.WEG) console.log('unvollständig:', kuerzel, titel); continue; }
    rezepte.push(rezept(kuerzel, s, titel, text, kopf, teile, zz, ss));
  }
}

function rezept(kuerzel, s, titel, text, kopf, teile, zz, ss) {
  const kategorien = [...text.matchAll(/\[\[Kategorie:([^\]|]+)/g)].map((m) => m[1].replace(/^Kochbuch\/\s*/, '').trim());
  // Lose Zeilen ohne Menge sind Erklärungen, keine Zutaten.
  const { mengen, sauber } = zutatenAus(zz.filter((z) => z.liste || /^\d/.test(z.roh)));
  const art = kopf.getraenk ? 'getraenk' : artAus(kategorien, titel, mengen);
  const ganzerText = [titel, ...zz.map((z) => `${z.titel} ${saeubere(z.roh)}`), ...ss.map((z) => saeubere(z.roh)), saeubere(teile.rest)].join('\n');
  for (const k of nurImText(ganzerText + (/\{\{\s*alkohol/i.test(zz.map((z) => z.roh).join() + ss.map((z) => z.roh).join()) ? ' {{alkohol' : ''), [...mengen.keys()])) mengen.set(k, 0);
  const roh = bleibtRoh(titel, ss.map((z) => saeubere(z.roh)).join(' '), [...mengen].filter(([, m]) => m > 0).map(([id]) => id));
  if (roh) mengen.set('!roh', 0);
  // Verweise auf andere Rezepte. Was dort drin ist, zählt hier mit.
  const verweise = [...zz, ...ss].flatMap((z) => [...z.roh.matchAll(/\[\[([^\]|:#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]/g)].map((m) => m[1].replaceAll('_', ' ').trim())).filter((v) => !KAT.has(nachName(v))); // „Gemüsebrühe“ wird gekauft
  // „Vorspeise 8 Personen, Hauptspeise 4 Personen“: Es zählt das Hauptgericht.
  const alsHaupt = /haupt(?:speise|gericht|gang)[^\d,;]*(\d+(?:\s*[–-]\s*\d+)?)/i.exec(kopf.menge)?.[1] ?? /(\d+(?:\s*[–-]\s*\d+)?)[^\d,;]*als haupt/i.exec(kopf.menge)?.[1];
  const mengeText = (alsHaupt && `${alsHaupt} Personen`) || kopf.menge || /für\s+(\S+(\s*[-–]\s*\d+)?\s+(Personen|Portionen))/i.exec(`${teile.zutatenkopf} ${teile.zutaten[0]?.inhalt.slice(0, 200)}`)?.[1]?.replace(/^zwei/i, '2').replace(/^vier/i, '4') || '';
  const p = /(\d+)(?:\s*(?:[–-]|bis)\s*(\d+))?\s*(?:Personen|Person|Portion|Pers\b)/i.exec(mengeText);
  const portionen = p ? Math.max(1, Math.round((Number(p[1]) + Number(p[2] ?? p[1])) / 2)) : null;
  const genannt = minutenAus(kopf.zeit);
  // Steht in den Schritten eine längere Wartezeit als im Kopf, kommt sie dazu.
  const warten = genannt > 0 ? wartezeit(ss.map((z) => saeubere(z.roh))) : 0;
  const minuten = genannt + (warten > genannt ? warten : 0);

  const echte = [...mengen].filter(([id, m]) => m > 0 && KAT.has(id) && !KAT.get(id).grundvorrat);
  const jePortion = ([id, m]) => (KAT.get(id).einheit === 'stk' ? m * (gramm[id] ?? 50) : m) / (portionen ?? 4);
  const cent = echte.reduce((c, [id, m]) => { const pack = KAT.get(id).packungen[0].menge; return c + (m * PREISE[id][pack]) / pack; }, 0) / (portionen ?? 4);
  const gewicht = echte.reduce((c, e) => c + jePortion(e), 0);
  // Süßes, Soßen und Füllungen sind kein Abendessen, auch wenn sie bei den Hauptgerichten stehen.
  const suess = ['zucker', 'brauner_zucker', 'puderzucker', 'vanillezucker', 'honig'].some((id) => mengen.has(id)) && !echte.some(([id]) => ['fleisch', 'fisch'].includes(KAT.get(id).herkunft)) && !['pfeffer', 'zwiebel', 'knoblauch', 'gemuesebruehe', 'fleischbruehe'].some((id) => mengen.has(id));
  const nebenbei = /pesto|füllung|marinade|^\S*(sauce|soße)(?![a-zäöü])|chutney|kaltschale|mixed pickles|currymischung|sauce$|soße$|dip$|brühe$|fond$|^\S*teig(?![a-zäöü])|basisrezept|grundrezept|aufstrich|panade|kruste$|(sauce|soße|füllung|beilage) (für|zu|zum)|^ketchup|(?<!spargel|kohl|mit )gemüse$|paste$|milchreis|grießbrei|püree$|klöße$|knödel$|salsa/i.test(titel);
  // Ein Abendessen braucht etwas, das satt macht, je Portion in der üblichen Menge.
  const gemuese = echte.reduce((c, e) => c + (KAT.get(e[0]).abteilung === 'obst_gemuese' && !OBST.has(e[0]) ? jePortion(e) : 0), 0);
  const nudeln = echte.some((e) => SATT.has(e[0]) && jePortion(e) >= 80);
  const satt = gemuese >= (art === 'suppe' ? 300 : 400) || echte.some((e) => {
    const z = KAT.get(e[0]);
    const g = jePortion(e);
    const hat = (...gruppen) => z.gruppen?.some((x) => gruppen.includes(x));
    if (['fleisch', 'fisch'].includes(z.herkunft)) return z.abteilung !== 'vorrat' ? g >= 60 : g >= 50;
    return hat('kaese') ? g >= 45 : z.id === 'eier' ? g >= 75 : hat('tofu') ? g >= 60 : hat('huelsenfruechte') ? g >= 45 : SATT.has(z.id) ? g >= 45 : z.id === 'kartoffeln' ? g >= (art === 'suppe' ? 120 : 300) : false;
  });
  const grund = !(art === 'haupt' || art === 'suppe') ? null
    : !sauber ? ([...mengen.keys()].some((k) => k[0] === '?') ? 'Zutat ungeprüft' : 'Menge unklar')
    : roh ? 'bleibt roh' : suess || nebenbei || !satt ? 'kein Abendessen'
    : !(portionen >= 1 && portionen <= 8) ? 'Portionen' : !(minuten >= 5) || zeitOffen(kopf.zeit) ? 'Zeit fehlt' : minuten > 150 ? 'dauert über 150 Min.'
    : echte.length < (nudeln && mengen.size >= 4 ? 2 : 3) || ss.length < 2 ? 'zu knapp' : echte.some((e) => jePortion(e) > 600) || gewicht < (nudeln ? 100 : 150) || gewicht > 1300 ? 'Mengen unplausibel' : cent > 900 ? 'über 9 € je Portion' : 'planbar';
  if (grund) plus(gruende, grund);
  if (grund === 'Zutat ungeprüft') { const u = [...mengen.keys()].filter((k) => k[0] === '?'); if (u.length === 1) plus(einzige, u[0]); }
  if (process.env.PFLANZLICH && grund && !['planbar', 'Zutat ungeprüft'].includes(grund) && ![...mengen.keys()].some((k) => k[0] === '!' || ['fleisch', 'fisch'].includes(KAT.get(k)?.herkunft))) console.log(`${grund}: ${titel} (${Math.round(gewicht)} g) ${echte.map(([id, m]) => `${id} ${Math.round(m)}`).join(', ')}`);
  if (process.env.UNKLAR && grund === process.env.UNKLAR) console.log('unklar:', titel, '|', zz.map((z) => saeubere(z.roh)).join(' · ').slice(0, 300));

  const gleich = (t) => t.toLowerCase().replace(/[^a-zäöüß]/g, '') === titel.toLowerCase().replace(/[^a-zäöüß]/g, '');
  const satz = (z) => saeubere(z.roh).replace(/ oder oder /g, ' oder ').replace(/ auf vorheizen(?=[ .,]|$)/, ' vorheizen (Temperatur fehlt im Original)');
  const mitTitel = (liste, form) => liste.flatMap((z, i) => (z.titel && !gleich(z.titel) && z.titel !== liste[i - 1]?.titel ? form(z.titel, satz(z)) : [satz(z)]));
  const tipps = [];
  if (!p && mengeText && !/^X\b/.test(mengeText)) tipps.push(`Das Original ergibt: ${mengeText}.`);
  const dazu = new Map();
  for (const z of zeilen(teile.beilagen)) { const t = satz(z); const k = /(zu|für|als|mit)$/.test(z.titel) ? z.titel : 'Dazu passt'; if (t.length > 2) dazu.set(k, [...(dazu.get(k) ?? []), t]); }
  if (!kopf.getraenk) for (const [k, l] of dazu) tipps.push(`${k}: ${l.slice(0, 4).join('; ').replace(/\.$/, '')}.`);
  tipps.push(...zeilen(teile.tipps).map((z) => gross(satz(z))).slice(0, 4), ...zeilen(teile.varianten).map((z) => `Variante: ${satz(z)}`).slice(0, 3));
  return {
    id: `${kuerzel}-${s.id}`, streu: streue(s.id), titel, art, portionen: portionen && portionen <= 30 ? portionen : 4, minuten: Math.min(minuten, 99_999), haupt: hauptzutat(mengen), typ: bildtyp(art, titel, mengen), farben: farben(art, mengen),
    planbar: grund === 'planbar', mengen, verweise, geraete: geraeteAus(text, ss.map((z) => saeubere(z.roh))),
    // `§` vor einer Zeile: Zwischenüberschrift
    detail: [mitTitel(zz, (t, z) => [`§${t}`, z]), mitTitel(ss, (t, z) => [`${t}: ${gross(z)}`]).map(gross), tipps],
  };
}
// Rezepte, die auf andere verweisen, erben deren Allergene. Ketten werden bis zum Ende verfolgt.
const nachTitel = new Map(rezepte.map((r) => [r.titel.toLowerCase(), r]));
let geerbt = 0;
const erbschaft = {};
for (let runde = 0, neu = true; neu && runde < 8; runde++) {
  neu = false;
  for (const r of rezepte) {
    for (const v of r.verweise) {
      const ziel_ = nachTitel.get(v.toLowerCase());
      if (!ziel_ || ziel_ === r) continue;
      for (const k of erbe([...ziel_.mengen.keys()])) {
        if (k === '!roh' || abgedeckt(k, [...r.mengen.keys()])) continue;
        // Eine ungeprüfte Zutat im anderen Rezept macht auch dieses unsicher.
        const eigen = k[0] === '?' ? `?${ziel_.titel}` : k;
        if (r.mengen.has(eigen)) continue;
        r.mengen.set(eigen, eigen[0] === '?' ? 1 : 0);
        if (eigen[0] === '?') r.planbar = false;
        neu = true;
        geerbt++;
        if (process.env.ERBE && eigen[0] === '?') plus(erbschaft, ziel_.titel);
      }
    }
  }
}
rezepte.sort((a, b) => Number(b.planbar) - Number(a.planbar) || a.streu - b.streu);

// Fotos: data/fotos.json kommt aus scripts/fotos-bauen.py. Der Nachweis steht beim Rezepttext.
const bilder = JSON.parse(readFileSync('data/fotos.json', 'utf8'));
const foto = (id) => bilder.fotos[Math.abs(bilder.rezepte[id] ?? 0) - 1];
for (const r of rezepte) { const f = foto(r.id); if (f) r.detail.push(f.slice(1)); }
const fassung = createHash('sha256').update(JSON.stringify(rezepte.map((r) => [r.id, r.detail]))).digest('hex').slice(0, 10);
const index = new Map();
const nr = (id) => index.get(id) ?? (index.set(id, index.size), index.size - 1);
const liste = rezepte.map((r) => [r.id, r.titel, ARTEN.indexOf(r.art), r.portionen, r.minuten, nr(r.haupt), TYPEN.indexOf(r.typ), r.farben, r.planbar ? 1 : 0, r.geraete.map((b) => (b.length > 1 ? b.map((g) => GERAETE.indexOf(g)) : GERAETE.indexOf(b[0]))), [...r.mengen].flatMap(([id, m]) => [nr(id), m]), bilder.rezepte[r.id] ?? 0]);
rmSync(ziel, { recursive: true, force: true });
mkdirSync(ziel, { recursive: true });
writeFileSync(`${ziel}/index.json`, JSON.stringify({
  stand: '2026-12-27', fassung, quellen: Object.fromEntries(Object.entries(QUELLEN).map(([k, { name, basis, lizenz }]) => [k, { name, basis, lizenz }])), zutaten: [...index.keys()], typen: TYPEN, geraete: GERAETE, fotos: bilder.fotos.map((f) => f[0]), rezepte: liste,
}));
for (let i = 0; i < rezepte.length; i += JE_PAKET) writeFileSync(`${ziel}/${i / JE_PAKET}.json`, JSON.stringify(Object.fromEntries(rezepte.slice(i, i + JE_PAKET).map((r) => [r.id, r.detail]))));

const zaehle = (werte) => { const o = {}; for (const w of werte) plus(o, w); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
const zeige = (paare) => paare.map(([k, n]) => `${k} ${n}`).join(', ');
console.log(`${rezepte.length} Rezepte, davon ${rezepte.filter((r) => r.planbar).length} planbar, ${rezepte.filter((r) => ![...r.mengen.keys()].some((k) => k[0] === '?')).length} mit nur geprüften Zutaten`);
console.log('Quellen:', zeige(zaehle(rezepte.map((r) => r.id.slice(0, 2)))), '| ausgelassen:', zeige(Object.entries(weg)));
console.log('Aus verwiesenen Rezepten übernommen:', geerbt);
if (process.env.ERBE) console.log('Ungeprüfte Unterrezepte:', zeige(Object.entries(erbschaft).sort((a, b) => b[1] - a[1]).slice(0, Number(process.env.ERBE))));
console.log('Arten:', zeige(zaehle(rezepte.map((r) => r.art))));
console.log('Hauptgerichte und Suppen:', zeige(Object.entries(gruende)));
console.log('Nur im Text genannt (planbare Rezepte):', zeige(zaehle(rezepte.filter((r) => r.planbar).flatMap((r) => [...r.mengen.keys()].filter((k) => k[0] === '!')))));
console.log('Geräte:', zeige(zaehle(rezepte.flatMap((r) => r.geraete.map((b) => b.join('/'))))).slice(0, 1800));
if (process.env.OFFEN) {
  const n = Number(process.env.OFFEN);
  console.log('Einzige offene Zutat:', zeige(Object.entries(einzige).sort((a, b) => b[1] - a[1]).slice(0, n)));
  console.log('Offene Zutaten Wikibooks:', zeige(zaehle(rezepte.filter((r) => r.id.startsWith('wb')).flatMap((r) => [...r.mengen.keys()].filter((k) => k[0] === '?'))).slice(0, n)));
}
