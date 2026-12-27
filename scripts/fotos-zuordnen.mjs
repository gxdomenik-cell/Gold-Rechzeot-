/**
 * Sucht für jedes Rezept das passende Foto: zuerst das eigene aus der Quelle,
 * sonst das Foto des ähnlichsten Rezepts. Alles außer dem eigenen gilt in der App als Beispielfoto.
 *   node scripts/fotos-zuordnen.mjs <Datenordner> [--nur-geladene]   →   <Datenordner>/fotos/zuordnung.json
 * `--nur-geladene` nach dem Laden: Was sich nicht laden ließ, wird durch ein anderes Foto ersetzt.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { KAT } from './sammlung/zutaten.mjs';
const [, , DATEN, NUR] = process.argv;
const fehlt = (s) => NUR === '--nur-geladene' && !existsSync(`${DATEN}/fotos/roh/${createHash('sha1').update(s).digest('hex').slice(0, 16)}`);
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const zeilenweise = (p) => (existsSync(p) ? readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z)) : []);
const index = json('public/rezepte/index.json');
const eigene = json(`${DATEN}/fotos/eigene.json`);
const dateien = new Map(zeilenweise(`${DATEN}/fotos/dateien.jsonl`));
/** Von Hand durchgesehen: Schlüssel → 'weg' | 'eigen' | 'fleisch' | 'fisch'. Erklärung in der Datei. */
const urteil = new Map(readFileSync('data/quelle/fotos-pruefung.txt', 'utf8').split('\n').filter((z) => z && z[0] !== '#').map((z) => z.split('\t').toReversed()));

// Lizenz und Urheber
const LIZENZEN = [[/cc[- ]?by[- ]?sa[- ]?(\d\.\d)?/i, (m) => `CC BY-SA${m[1] ? ` ${m[1]}` : ' 3.0'}`], [/cc[- ]?by[- ]?(\d\.\d)/i, (m) => `CC BY ${m[1]}`], [/cc[- ]?(zero|0)/i, () => 'CC0'], [/public domain|gemeinfrei|\{\{\s*pd\b|\{\{\s*pd-|bild-gemeinfrei/i, () => 'gemeinfrei']];
const lizenz = (d) => {
  const t = d.meta?.LicenseShortName || (/\{\{[^}]*(cc-|gfdl|pd|gemeinfrei|zero)[^}]*\}\}/gi[Symbol.match](d.text) ?? []).join(' ');
  for (const [m, f] of LIZENZEN) { const x = m.exec(t); if (x) return f(x); }
  return null;
};
export const ohneMarken = (t) => t.replace(/<[^>]*>/g, ' ').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[\S+\s+([^\]]*)\]/g, '$1').replace(/\{\{[^}]*\}\}|'''?|https?:\S+/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const urheber = (d) => {
  const t = ohneMarken(d.meta?.Artist || (/\|\s*Author\s*=\s*([^\n]*)/i.exec(d.text)?.[1] ?? '').replace(/\|\s*Permission.*/i, '')).replace(/^(Benutzer|User|Foto|Photo|Autor|Wikimedia-User)\s*:?\s+/i, '').replace(/\s*\((talk|Diskussion)\)/i, '').replace(/^\[\[(.*\|)?|[[\]{}]+/g, '').trim().slice(0, 80);
  return t.length > 1 ? t : (d.user && !/script|bot$/i.test(d.user) ? d.user : 'unbekannt');
};

// Merkmale der Rezepte
const norm = (t) => t.toLowerCase().normalize('NFC').replace(/[éèê]/g, 'e').replace(/[àâá]/g, 'a').replace(/[ôóò]/g, 'o').replace(/[ûúù]/g, 'u').replace(/[îíì]/g, 'i').replace(/ñ/g, 'n').replace(/ç/g, 'c').replace(/œ/g, 'oe').replace(/[^a-zäöüß0-9]+/g, ' ').trim();
/** „Lauchsuppe mit Speck“ → „lauchsuppe“ */
const kern = (t) => norm(t.replace(/\(.*?\)/g, ' ')).split(/ (?:mit|in|auf|an|nach|aus|von|a|im|und|vom|zu|zum|fur|für|alla|al|ohne|with|and) /)[0];
const GRUPPEN = [
  ['suppe', 'suppe|suppen|eintopf|brühe|bouillon|consomme|süppchen|gazpacho|minestrone|borschtsch|chowder|soljanka|soup'], ['salat', 'salat|salate|slaw|salad'], ['auflauf', 'auflauf|gratin|lasagne|moussaka|cannelloni|überbackene[rsn]?|überbacken'], ['pizza', 'pizza|calzone|pizzetta'], ['quiche', 'quiche|flammkuchen|zwiebelkuchen|wähe|tarte flambee'],
  ['muffin', 'muffins?|cupcakes?'], ['torte', 'torte|törtchen|cheesecake|käsekuchen'], ['kuchen', 'kuchen|küchle|cake|gugelhupf|biskuit|roulade süß|schnitten|brownies?|tarte|tartelettes?|pie|strudel|crumble'], ['keks', 'plätzchen|kekse?|cookies|kipferl|makronen|lebkuchen|sterne|taler|busserl|spekulatius|printen|kugeln|konfekt|pralinen|trüffel|bonbons?'], ['brot', 'brote?|brötchen|baguette|ciabatta|focaccia|fladen|semmeln?|zopf|bagels?|toastbrot|bread|scones?'],
  ['hefe', 'krapfen|schnecken|buchteln|donuts?|berliner|stollen|croissants?|teigtaschen'], ['waffel', 'waffeln?'], ['pfannkuchen', 'pfannkuchen|crepes?|palatschinken|schmarrn|schmarren|pancakes?|blinis?|plinsen'], ['ei', 'omelette?|rührei|spiegeleier?|eier|tortilla de patatas|frittata'], ['knoedel', 'knödel|klöße|klösse|spatzen'], ['pueree', 'püree|brei|mus|stampf|stamppot'],
  ['eis', 'eis|sorbet|granita|parfait|eiscreme|semifreddo|gelato'], ['creme', 'pudding|creme|mousse|panna cotta|tiramisu|soufflee?|flammeri|grütze|quarkspeise|kaltschale|zabaione|trifle|dessert'], ['kompott', 'kompott|marmelade|konfitüre|gelee|röster'], ['likoer', 'likör|schnaps|aufgesetzter'], ['essigoel', 'essig|öl'], ['sauce', 'sauce|soße|sosse|dip|pesto|dressing|vinaigrette|mayonnaise|aioli|salsa|chutney|relish|ketchup|sugo|jus|marinade|remoulade|raita'], ['aufstrich', 'aufstrich|butter|paste|hummus|tapenade|obatzda'],
  ['curry', 'curry|korma|masala|vindaloo|dal'], ['schmor', 'gulasch|ragout|stew|frikassee|goulash|stroganoff|pfeffer|geschnetzeltes'], ['braten', 'braten|haxe|keule|rücken|schulter|rostbraten|sauerbraten|roulade|rouladen'], ['schnitzel', 'schnitzel|kotelett|koteletts|cordon bleu|cotoletta'], ['steak', 'steak|steaks|filet|filets|medaillons?|tournedos|entrecote|rumpsteak'], ['hack', 'frikadellen|bouletten|buletten|bällchen|hackbraten|köttbullar|cevapcici|köfte|klopse|hacksteak|bratlinge?|laibchen|pflanzerl'], ['burger', 'burger|hamburger|cheeseburger|hot dog'], ['spiess', 'spieß|spieße|spiesse|sate|satay|schaschlik|kebab'],
  ['risotto', 'risotto|paella|pilaw|reispfanne|nasi goreng|reis|pilaf|biryani'], ['nudel', 'nudeln|spaghetti|pasta|penne|tagliatelle|linguine|fettuccine|bandnudeln|makkaroni|farfalle|rigatoni|fusilli|spätzle|bami goreng|vermicelli|orecchiette|bucatini|pappardelle|maccheroni'], ['gnocchi', 'gnocchi|schupfnudeln'], ['ravioli', 'ravioli|tortellini|maultaschen|pelmeni|piroggen|wan tan|dim sum|gyoza'], ['sandwich', 'sandwich|sandwiches|toast|toasts|bruschetta|crostini|canapes|schnittchen|stulle'], ['wrap', 'wraps?|tortillas?|burritos?|tacos?|enchiladas?|fajitas?|quesadillas?|frühlingsrollen?|sommerrollen'],
  ['smoothie', 'smoothie|shake|milchshake|lassi|flip'], ['kaffee', 'kaffee|coffee|espresso|cappuccino'], ['tee', 'tee|tea'], ['punsch', 'punsch|glühwein|grog|punch|bowle|sangria|toddy'], ['limo', 'limonade|lemonade|saft|schorle|sirup'], ['schokodrink', 'schokolade|kakao|trinkschokolade'], ['martini', 'martini|manhattan|cocktail'], ['lang', 'fizz|collins|cooler|highball|mule|mojito|caipirinha|sour|rickey|swizzle|julep'], ['colada', 'colada|alexander|cream'],
  ['kartoffel', 'kartoffeln|bratkartoffeln|pommes|rösti|puffer|kartoffelpuffer|kroketten|wedges|reibekuchen|chips'], ['fisch', 'welsfilet|wels|fischfilet|lachs|forelle|zander|kabeljau|dorsch|thunfisch|hering|heringe|matjes|karpfen|scholle|seezunge|dorade|makrele|aal|rotbarsch|seelachs|seeteufel|steinbutt|wels|hecht|barsch|fisch|sardinen|heilbutt|wolfsbarsch|saibling|lachsfilet'], ['meer', 'garnelen|scampi|gambas|muscheln|miesmuscheln|jakobsmuscheln|hummer|calamari|tintenfisch|krabben|oktopus|austern|krebse|languste|shrimps'],
  ['gefluegel', 'huhn|hähnchen|hühnchen|hähnchenbrust|poularde|pute|putenbrust|ente|entenbrust|gans|gänsekeule|chicken|coq|perlhuhn|wachteln?|fasan|hähnchenkeulen|hühnerbrust'], ['gemuese', 'gemüse|spargel|blumenkohl|brokkoli|rotkohl|rotkraut|sauerkraut|wirsing|rosenkohl|bohnen|linsen|erbsen|möhren|karotten|zucchini|auberginen?|paprika|tomaten|champignons|pilze|spinat|mangold|fenchel|kohlrabi|chicoree|lauch|artischocken|kürbis|ratatouille|kohl|kraut'], ['pastete', 'terrine|pastete|sülze|pate|galantine|aspik'], ['roh', 'carpaccio|tatar|tartar|sushi|ceviche|sashimi'], ['gewuerz', 'gewürz|gewürzmischung|garam masala|salz|mischung'],
].map(([name, w]) => [name, new RegExp(`(?:${w})$`), new RegExp(`(?:^|[a-zäöüß ])(?:${w})(?= |$)`)]);
export const form = (titel) => {
  const k = kern(titel);
  const woerter = k.split(' ');
  for (const w of [k, ...woerter.toReversed()]) for (const [name, ende] of GRUPPEN) if (ende.test(w)) return name;
  const t = norm(titel);
  return GRUPPEN.find(([, , drin]) => drin.test(t))?.[0] ?? '';
};
const FLEISCHWORT = /fleisch|speck|schinken|wurst|würst|salami|hack|huhn|hähnchen|hühn|pute|ente|gans|lamm|kalb|rind|schwein|bacon|hase|kaninchen|reh|hirsch|wild|leber|niere|kutteln|chorizo|gulasch|steak|schnitzel|braten|haxe|rippchen|speck|cevap|meat|beef|pork|chicken|ham\b|bolognese|carne|kebab|döner|gyros|burger|bratwurst/i;
const FISCHWORT = /fisch|lachs|forelle|garnele|scampi|muschel|hering|matjes|thunfisch|sardelle|anchov|krabbe|shrimp|tintenfisch|calamar|kabeljau|dorsch|aal\b|hummer|krebs|makrele|sardine|zander|karpfen|austern|kaviar|prawn|fish|tuna|salmon|crab|sushi/i;
const FARBE = [['blau', /blue|blaue?r? cura|bols blau/], ['kaffee', /kaffee|espresso|kahl[uú]a|tia maria/], ['creme', /sahne|milch|baileys|kokos|cream|joghurt|eierlik|eiscreme|batida/], ['braun', /cola|root beer/], ['rot', /grenadine|campari|erdbeer|himbeer|cranberry|kirsch|cassis|tomatensaft|rotwein|sloe|granatapfel|blutorange|johannisbeer|aperol/], ['orange', /orangensaft|maracuja|mango|pfirsich|aprikose|orange juice|multivitamin/], ['gruen', /melon|midori|chartreuse|minze|limette|pisang|kiwi|absinth|waldmeister|gurke/], ['gelb', /ananas|zitrone|galliano|banane|limoncello/], ['bernstein', /whisk|bourbon|cognac|brandy|rum|amaretto|weinbrand/], ['klar', /./]];

const kategorien = new Map(), glas = new Map();
for (const [k, ordner] of [['kw', 'kochwiki'], ['wb', 'wikibooks']]) for (const s of zeilenweise(`${DATEN}/${ordner}/seiten.jsonl`)) {
  kategorien.set(`${k}-${s.id}`, [...s.text.matchAll(/\[\[Kategorie:([^\]|]+)/g)].map((m) => m[1].replace(/^Kochbuch\/\s*/, '').trim().toLowerCase()));
  glas.set(`${k}-${s.id}`, [...new Set((s.text.match(/(cocktailschale|cocktailglas|longdrinkglas|shooterglas|shotglas|sektglas|sektschale|hurricaneglas|fancyglas|tumbler|old[- ]fashioned|weinglas|tasse|becher|bowle|teeglas|irish)/gi) ?? []).map((g) => g.toLowerCase()))]);
}
const ART = ['haupt', 'suppe', 'salat', 'beilage', 'vorspeise', 'suess', 'backen', 'basis', 'getraenk'];
const VERWANDT = { haupt: ['haupt', 'beilage', 'vorspeise', 'suppe', 'salat'], suppe: ['suppe', 'haupt'], salat: ['salat', 'vorspeise', 'beilage'], beilage: ['beilage', 'haupt', 'vorspeise', 'salat'], vorspeise: ['vorspeise', 'haupt', 'beilage', 'salat'], suess: ['suess', 'backen'], backen: ['backen', 'suess'], basis: ['basis', 'beilage', 'suess', 'vorspeise', 'suppe'], getraenk: ['getraenk'] };
const plus = (o, k, w = 1) => o.set(k, (o.get(k) ?? 0) + w);
const rezepte = index.rezepte.map(([id, titel, art, , , haupt, , , planbar, , mengen]) => {
  const zut = Array.from({ length: mengen.length / 2 }, (_, n) => [index.zutaten[mengen[2 * n]], mengen[2 * n + 1]]);
  const t = new Map(), z = new Map(), k = new Map();
  for (const [text, w] of [[norm(titel), 1], [kern(titel), 1.6]]) for (const wort of text.split(' ')) { const x = `_${wort}_`; for (let i = 0; i + 4 <= x.length; i++) plus(t, x.slice(i, i + 4), w); }
  for (const [i, m] of zut) if (i[0] !== '!' && !KAT.get(i)?.grundvorrat) plus(z, i.replace(/^\?/, '').toLowerCase(), m > 0 ? 1 : 0.3);
  const hz = index.zutaten[haupt]; if (hz) plus(z, hz.replace(/^\?/, '').toLowerCase(), 1.5);
  for (const x of kategorien.get(id) ?? []) if (!/^(cocktails?|getränke|rezepte?)$/.test(x)) plus(k, x);
  const text = `${norm(titel)} ${zut.filter(([i, m]) => i[0] === '?' || m > 0).map(([i]) => i).join(' ').toLowerCase()}`;
  if (ART[art] === 'getraenk') { plus(k, `farbe:${FARBE.find(([, m]) => m.test(text))[0]}`, 2.5); for (const g of glas.get(id) ?? []) plus(k, `glas:${g}`, 1); }
  const h = zut.filter(([i, m]) => KAT.has(i) && m > 0 && !KAT.get(i).grundvorrat).map(([i]) => KAT.get(i).herkunft);
  // So entscheidet auch die App. Nur wenn sie nicht sicher ist, zählen Wörter: „gebraten“ und „Wildspargel“ sind kein Fleisch.
  const fleischlos = zut.every(([i]) => (i[0] === '!' ? !['!fleisch', '!schwein', '!fisch', '!krebstiere', '!weichtiere'].includes(i) : ['pflanzlich', 'vegetarisch'].includes(KAT.get(i)?.herkunft)));
  const tier = fleischlos ? 0 : h.includes('fleisch') || FLEISCHWORT.test(text) ? 2 : h.includes('fisch') || FISCHWORT.test(text) ? 1 : 0;
  const gruppen = new Set(zut.filter(([, m]) => m > 0).flatMap(([i]) => (KAT.get(i)?.gruppen ?? []).filter((g) => ['schwein', 'rind', 'gefluegel', 'hack', 'fisch'].includes(g))));
  return { id, titel, art: ART[art], planbar, t, z, k, form: form(titel), tier, fleischlos, gruppen, haupt: hz };
});
for (const teil of ['t', 'z', 'k']) {
  const df = new Map();
  for (const r of rezepte) for (const x of r[teil].keys()) plus(df, x);
  for (const r of rezepte) {
    let l = 0;
    for (const [x, w] of r[teil]) { const v = df.get(x) > 1 ? w * Math.log(rezepte.length / df.get(x)) : 0; r[teil].set(x, v); l += v * v; }
    l = Math.sqrt(l) || 1; for (const [x, w] of r[teil]) r[teil].set(x, w / l);
  }
}
const cos = (a, b) => { if (a.size > b.size) [a, b] = [b, a]; let s = 0; for (const [x, w] of a) { const v = b.get(x); if (v) s += w * v; } return s; };

// Eigene Fotos der Quellen
const fotos = new Map(); // Schlüssel → { zeigt, lizenz, urheber, seite, url }
const abgelehnt = {};
const erg = {};
const bestand = [];
// Manche Fotos gehören zu mehreren Rezepten. Zeigt eines davon Fleisch, gilt das für das Foto.
const stufe = new Map([...urteil].map(([s, u]) => [s, { fisch: 1, fleisch: 2 }[u] ?? 0]));
for (const r of rezepte) { const s = eigene[r.id]; if (s) stufe.set(s, Math.max(stufe.get(s) ?? 0, r.tier)); }
for (const r of rezepte) {
  const s = eigene[r.id]; const d = s && dateien.get(s);
  const l = d && lizenz(d);
  const grund = !s ? null : !d ? 'Angaben fehlen' : !l ? 'Lizenz unklar' : urteil.get(s) === 'weg' ? 'aussortiert' : fehlt(s) ? 'nicht geladen' : Math.min(d.b, d.h) < 200 ? 'zu klein' : d.b / d.h > 2.6 || d.h / d.b > 2.2 ? 'Format' : null;
  if (grund) { plus2(abgelehnt, grund); continue; }
  if (!s) continue;
  if (!fotos.has(s)) fotos.set(s, { zeigt: r.titel, lizenz: l, urheber: urheber(d), seite: d.seite, url: d.url });
  // Ein vegetarisches Gericht mit Fleisch auf dem Foto bekommt ein anderes, damit niemand erschrickt oder sich irrt.
  const tier = stufe.get(s);
  if (tier === r.tier || !r.fleischlos) erg[r.id] = [s, 1];
  if (urteil.get(s) !== 'eigen') bestand.push([s, tier === r.tier ? r : { ...r, tier }]);
}
function plus2(o, k) { o[k] = (o[k] ?? 0) + 1; }

const benutzt = new Map();
const werte = [];
for (const r of rezepte) {
  if (erg[r.id]) continue;
  let best = null, wert = -1;
  for (const [s, f] of bestand) {
    if (f.art !== r.art && !VERWANDT[r.art].includes(f.art)) continue;
    if (f.tier > r.tier) continue; // Ohne Fleisch heißt auch: kein Foto mit Fleisch.
    let x = 0.36 * cos(r.t, f.t) + 0.3 * cos(r.k, f.k) + 0.34 * cos(r.z, f.z);
    x += f.art === r.art ? 0.05 : 0;
    x += r.form && f.form === r.form ? 0.22 : r.form && f.form ? -0.1 : 0;
    if (!['getraenk', 'suess', 'backen'].includes(r.art)) x += r.gruppen.size && [...r.gruppen].some((g) => f.gruppen.has(g)) ? 0.06 : r.tier !== f.tier ? -0.08 : 0;
    if (r.haupt && r.haupt === f.haupt) x += 0.08;
    x -= Math.min(0.12, 0.008 * (benutzt.get(s) ?? 0));
    if (x > wert) { wert = x; best = [s, f]; }
  }
  if (best) { erg[r.id] = [best[0], 0, +wert.toFixed(2)]; plus(benutzt, best[0]); werte.push([r, wert, 'kw', best[1].titel]); }
}
if (process.env.SCHWACH) writeFileSync(`${DATEN}/fotos/schwach.json`, JSON.stringify(werte.filter((w) => w[1] < (w[0].art === 'getraenk' ? 0.35 : w[0].planbar ? 0.6 : 0.5)).map((w) => [w[0].id, w[0].titel, kern(w[0].titel), w[0].art, w[1]])));
// Für die Durchsicht von Hand: Auf Fotos zu Rezepten ohne Fleisch darf auch keines zu sehen sein.
writeFileSync(`${DATEN}/fotos/gruppe.json`, JSON.stringify(Object.fromEntries(bestand.map(([s, r]) => [s, r.tier < 2 && !['suess', 'backen', 'getraenk'].includes(r.art) ? 'v' : 'x']))));
writeFileSync(`${DATEN}/fotos/zuordnung.json`, JSON.stringify({ rezepte: erg, fotos: Object.fromEntries(fotos) }));
const v = werte.map((w) => w[1]).sort((a, b) => a - b);
console.log('eigene', Object.values(erg).filter((e) => e[1] === 1).length, 'abgelehnt', abgelehnt, '| Beispiel', werte.length, '| Fotos', fotos.size, '| Werte p5/25/50/75', [0.05, 0.25, 0.5, 0.75].map((q) => v[Math.floor(q * v.length)]?.toFixed(2)).join(' '), '| höchstens', Math.max(...benutzt.values()), 'mal');
if (process.env.ZEIGE) {
  const [von, bis, n, a] = process.env.ZEIGE.split(','); let st = 7;
  const l = werte.filter((w) => w[1] >= +von && w[1] < +bis && (!a || w[0].art === a)); console.log(l.length);
  for (let i = 0; i < +n && l.length; i++) { st = (st * 48271) % 2147483647; const w = l[st % l.length]; console.log(w[1].toFixed(2), w[2], w[0].art.padEnd(9), w[0].titel, ' → ', w[3]); }
}
