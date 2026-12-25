// Zutatenzeilen erkennen. Grundsatz: Was nicht sicher erkannt wird, gilt als ungeprüft (`?Name`).
import { readFileSync } from 'node:fs';
import { ZUTATEN } from '../../src/data/zutaten.ts';
import { DEZIMAL, saeubere } from './text.mjs';

const { namen, gramm } = JSON.parse(readFileSync(new URL('../../data/quelle/koch-wiki.json', import.meta.url), 'utf8'));
export const KAT = new Map(ZUTATEN.map((z) => [z.id, z]));
export { gramm };

/** Der angezeigte Text entscheidet vor dem Verweisziel: [[Zutat:Paprika|Paprikapulver]] ist Pulver. */
const GENAUER = [
  [/paprikapulver|paprika.*(edels|rosensch|pulver)|(edels|rosensch).*paprika/i, 'paprikapulver'], [/chilipulver|chiliflocken|chili.*(gemahlen|pulver)/i, 'chiliflocken'],
  [/koriander.*(samen|saat|körner|gemahlen|pulver)|gemahlen\w* koriander/i, 'koriandersaat'], [/tomatenmark/i, 'tomatenmark'], [/kirschtomate|cocktailtomate|cherrytomate/i, 'kirschtomaten'],
  [/(gehackt|geschält|stückig|dose)\S*.*tomate|tomate.*(dose|stückig)|dosentomate/i, 'tomaten_gehackt'], [/passiert\S* tomate/i, 'tomaten_passiert'], [/getrocknet\S* tomate/i, 'tomaten_getrocknet'],
  [/rote zwiebel/i, 'rote_zwiebel'], [/gemüsezwiebel/i, 'gemuesezwiebel'], [/lauchzwiebel|frühlingszwiebel/i, 'fruehlingszwiebel'], [/knollensellerie|sellerieknolle/i, 'sellerie'], [/staudensellerie|stangensellerie|bleichsellerie/i, 'staudensellerie'],
  [/schweine\w*hack|rinder\w*und schweinehack|gemischtes hack/i, 'hackfleisch'], [/rinderhack|tatar/i, 'rinderhack'], [/kokosmilch/i, 'kokosmilch'], [/buttermilch/i, 'buttermilch'], [/butterschmalz/i, 'butterschmalz'],
  [/gemüsebrühe|gemüsefond/i, 'gemuesebruehe'], [/(rinder|fleisch|hühner|geflügel|kalbs)brühe/i, 'fleischbruehe'], [/tk-spinat|(tiefgekühlt|gefroren)\S* (blatt)?spinat/i, 'blattspinat_tk'],
  [/weiß\S* bohnen/i, 'weisse_bohnen'], [/kidneybohnen/i, 'kidneybohnen'], [/kidney/i, 'kidneybohnen'], [/grüne bohnen|prinzessbohnen|buschbohnen/i, 'bohnen_frisch'], [/rote linsen/i, 'rote_linsen'], [/ingwer.*(gemahlen|pulver)|ingwerpulver/i, 'ingwer'],
  [/basmati/i, 'basmatireis'], [/hartkäse|parmesan/i, 'hartkaese'], [/kräuteressig|weinessig/i, 'essig'],
];
/** Ohne Verweis nur, wenn die Zeile nichts Unbekanntes enthält. */
const SCHLICHT = [
  [/^(neutrales |pflanzen|pflanzliches |speise|sonnenblumen|raps|frittier|brat)?öl$/i, 'rapsoel'], [/^olivenöl$/i, 'olivenoel'], [/^(trockener |trockenen )?weißwein$/i, 'weisswein'], [/^(trockener |trockenen )?rotwein$/i, 'rotwein'],
  [/^frischkäse$/i, 'frischkaese'], [/^zitronenabrieb|zitronenschale$/i, 'zitrone'], [/^baguette$/i, 'baguette'], [/^butter$/i, 'butter'], [/^zimt und zucker$/i, 'zucker'], [/^salz$/i, 'salz'], [/^pfeffer$/i, 'pfeffer'], [/^zucker$/i, 'zucker'], [/^mehl$/i, 'mehl'],
  [/^crème fraîche$/i, 'creme_fraiche'], [/^semmelbrösel$/i, 'paniermehl'], [/^pizzateig$/i, 'pizzateig'], [/^blätterteig$/i, 'blaetterteig'], [/^gemüsebrühe$/i, 'gemuesebruehe'], [/^(rinder|fleisch|hühner|geflügel|kalbs)brühe$/i, 'fleischbruehe'], [/^brühe$/i, 'fleischbruehe'],
  [/^(reis|langkornreis)$/i, 'langkornreis'], [/^nudeln$/i, 'fusilli'], [/^spätzle$/i, 'spaetzle'], [/^kartoffeln$/i, 'kartoffeln'], [/^petersilie$/i, 'petersilie'], [/^bier$/i, 'bier'], [/^(brat)?fett$/i, 'rapsoel'], [/^(gemischte |frische )?kräuter$/i, 'petersilie'], [/^gewürzsalz$/i, 'salz'], [/^gekörnte brühe$/i, 'fleischbruehe'],
];
/** Zusammengesetztes, das man selbst rührt. */
const GEMISCH = { Mehlbutter: ['butter', 'mehl'], Kräuterbutter: ['butter', 'petersilie'], Béchamelsauce: ['milch', 'butter', 'mehl'], 'Bouquet garni': ['thymian', 'lorbeer', 'petersilie'] };
/** Zeilen ohne Verweis, die sonst zu ungenau erkannt würden. Das Muster muss die ganze Angabe treffen. */
const UNVERLINKT = [
  [/^(gemischtes? |gemischt\w* )?hackfleisch( gemischt| halb)?$/i, 'hackfleisch'], [/^(rinder|rinds)hack(fleisch)?$/i, 'rinderhack'], [/^rote zwiebeln?$/i, 'rote_zwiebel'], [/^paprikapulver.*$|^paprika,? (edelsüß|rosenscharf|scharf)$|^(edelsüß|rosenscharf)\w* paprika(pulver)?$/i, 'paprikapulver'],
  [/^((rote|grüne|gelbe|bunte|rot|grün|gelb)\w* )?paprika(schoten?)?$/i, 'paprika'], [/^(rote |grüne |getrocknete |frische )?(chili(e?s|schoten?)?|peperonis?)$/i, 'chili'], [/^knoblauchzehen?$|^zehen? knoblauch$|^knoblauch$/i, 'knoblauch'], [/^knoblauchpulver$/i, 'knoblauch'],
  [/^(rote |weiße )?kidney-?bohnen?$/i, 'kidneybohnen'], [/^weiße bohnen$/i, 'weisse_bohnen'], [/^grüne bohnen$/i, 'bohnen_frisch'], [/^rote linsen$/i, 'rote_linsen'], [/^(geschälte|gehackte|stückige|geschälte ganze) tomaten?$|^dosentomaten$|^pizzatomaten$/i, 'tomaten_gehackt'], [/^passierte tomaten$/i, 'tomaten_passiert'],
  [/^getrocknete tomaten$/i, 'tomaten_getrocknet'], [/^(sellerie)?stangen? sellerie$|^stangensellerie$|^staudensellerie$/i, 'staudensellerie'], [/^(instant-?|gekörnte )?gemüsebrühe( ?\(?instant\)?)?$/i, 'gemuesebruehe'], [/^(instant-?|gekörnte )?(rinder|fleisch|hühner|rinds)?(brühe|bouillon)$/i, 'fleischbruehe'],
  [/^(vanillinzucker|vanillezucker|p\.? vanill\w*zucker)$/i, 'vanillezucker'], [/^(staub|puder)zucker$/i, 'puderzucker'], [/^(braun\w* )?rohrzucker$|^braun\w* zucker$/i, 'brauner_zucker'], [/^(speise|mais)?stärke$/i, 'staerke'], [/^wacholderbeeren?$/i, 'wacholder'], [/^(frisch\w* )?(semmelmehl|semmelbrösel|paniermehl)$/i, 'paniermehl'], [/^rosenpaprika$/i, 'paprikapulver'], [/^parmesan(käse)?$/i, 'hartkaese'], [/^schale zitrone$|^abgeriebene schale zitrone$/i, 'zitrone'], [/^piment(körner)?$/i, 'piment'],
  [/^(mittel)?scharfer senf$|^senf$/i, 'senf'], [/^balsamico(-?essig)?$/i, 'balsamico'], [/^(saft|schale)( von| einer)?.*zitronen?$|^zitronen(saft|schale)$/i, 'zitrone'], [/^(durchwachsen\w* )?(räucher)?speck$/i, 'speck'], [/^schwarze oliven$|^grüne oliven$/i, 'oliven'], [/^por(r)?ee$|^lauch$/i, 'lauch'], [/^mozz?arella$/i, 'mozzarella'],
  [/^(weich)?weizengrieß$|^grieß$/i, 'griess'], [/^(kokos)(nuss)?milch$/i, 'kokosmilch'], [/^currypulver$|^curry$/i, 'currypulver'], [/^lorbeerbl(a|ä)tt(er)?$/i, 'lorbeer'], [/^(kreuzkümmel|cumin)( ?\(.*\)|samen)?$/i, 'kreuzkuemmel'],
].filter(([, id]) => KAT.has(id));
const EGAL = /^(schüssel|alufolie|backpapier|frischhaltefolie|papierförmchen|zahnstocher|holzspieße?|küchengarn|fertigprodukte?|kochendes wasser|wasser|eiswürfel|eis|sprudel|mineralwasser|leitungswasser|kochwasser|salzwasser|nudelwasser|(leicht |gut |stark )?gesalzenes wasser|wasser (zum|für) .*)$/i;
/** Verarbeitetes kann mehr enthalten als der Rohstoff im Verweis. */
const VERARBEITET = /püree|creme|sauce|soße|teig|suppe|brot|chips|likör|wurst|salat|aufstrich|kuchen|mischung|marinade|schnaps|sirup|mus$/i;
const BEIWERK = /(?<![a-zäöüß])(etwas|frisch(?:e|er|es|en|em)?|gemahlen(?:e|er|es|en|em)?|gehackt(?:e|er|es|en|em)?|gerieben(?:e|er|es|en|em)?|weich(?:e|er|es|en|em)?|kalt(?:e|er|es|en|em)?|warm(?:e|er|es|en|em)?|lauwarm(?:e|er|es|en|em)?|heiß(?:e|er|es|en|em)?|fein(?:e|er|es|en|em)?|grob(?:e|er|es|en|em)?|klein(?:e|er|es|en|em)?|kl|gr|groß(?:e|er|es|en|em)?|mittelgroß(?:e|er|es|en|em)?|mittel(?:e|er|es|en|em)?|zum (Braten|Frittieren|Anbraten|Ausbacken|Einfetten|Einreiben|Bestreichen|Abschmecken|Bestäuben|Bestreuen|Ausbraten|Garnieren|Würzen|Backen)|zur Dekoration|für (die|das|den) \w+|nach (Belieben|Geschmack|Bedarf|Wunsch)|gut(?:e|er|es|en|em)?|trocken(?:e|er|es|en|em)?|flüssig(?:e|er|es|en|em)?|geschmolzen(?:e|er|es|en|em)?|zerlassen(?:e|er|es|en|em)?|gekocht(?:e|er|es|en|em)?|gegart(?:e|er|es|en|em)?|roh(?:e|er|es|en|em)?|festkochend(?:e|er|es|en|em)?|mehligkochend(?:e|er|es|en|em)?|mehlig kochend(?:e|er|es|en|em)?|geschält(?:e|er|es|en|em)?|gewürfelt(?:e|er|es|en|em)?|ungewürzt(?:e|er|es|en|em)?|gehäuft(?:e|er|es|en|em)?|gestrichen(?:e|er|es|en|em)?|gewaschen(?:e|er|es|en|em)?|reif(?:e|er|es|en|em)?|jung(?:e|er|es|en|em)?|dick(?:e|er|es|en|em)?|dünn(?:e|er|es|en|em)?|ganz(?:e|er|es|en|em)?|halb(?:e|er|es|en|em)?|unbehandelt(?:e|er|es|en|em)?|bio|glatt(?:e|er|es|en|em)?|kraus(?:e|er|es|en|em)?|rot|rote|roter|grün|grüne|grüner|gelb|gelbe|gelber|bunte|ca|evtl|eventuell|ggf|einige|ein|eine|einen|einer|wenig|paar|und|aus der Mühle|weiß(?:e|er|es|en|em)?|schwarz(?:e|er|es|en|em)?|neutral(?:e|er|es|en|em)?|mild(?:e|er|es|en|em)?|scharf(?:e|er|es|en|em)?|mittelscharf(?:e|er|es|en|em)?|edelsüß(?:e|er|es|en|em)?|deutsch(?:e|er|es|en|em)?|x)(?![a-zäöüß])\.?/gi;
/** Nach dem Komma steht oft nur, wie die Zutat vorbereitet wird. */
const VORBEREITET = /geschnitten|gehackt|gewürfelt|gerieben|geschält|entkernt|gepresst|zerdrückt|gehobelt|geputzt|gewaschen|halbiert|geviertelt|geraspelt|gemahlen|abgetropft|aufgetaut|gequetscht|zerkleinert|gekocht|entsteint|püriert|zimmerwarm|weich|würfel|ringe|scheiben|streifen|stücke|nach (geschmack|belieben|bedarf)|zum|zur|für|je nach|optional|frisch|fein|grob|klein|groß|größe|abgezogen|geröstet|mild|scharf|edelsüß|rosenscharf|oder mehr|bio|unbehandelt|festkochend|mehlig/i;

export const gross = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const NAMEN_KLEIN = new Map(Object.entries(namen).map(([n, id]) => [n.toLowerCase().replace(/[-\s]/g, ''), id]));
export function nachName(s) {
  // „Thymianblättchen“, „Brokkoliröschen“
  const n = gross(s.trim().replace(/(?<=[a-zäöüß]{3})(blättchen|stiele?|stängel|zweige?|röschen)$/, ''));
  const k = n.toLowerCase().replace(/[-\s]/g, '');
  const flach = k.replace(/(.*)ü(?=sse|cke)/, '$1u').replace(/ä(?=pfel)/, 'a').replace(/ö(?=pfe)/, 'o');
  for (const v of [k, flach]) for (const w of [v, v.replace(/n$/, ''), v.replace(/en$/, ''), v.replace(/e$/, ''), v.replace(/s$/, ''), v.replace(/er$/, '')]) if (NAMEN_KLEIN.has(w)) return NAMEN_KLEIN.get(w);
  return namen[n] ?? namen[n.replace(/(en|n|e|s|er)$/, '')] ?? namen[n.replace(/n$/, '')] ?? namen[n.replace(/ä(\w+)$/, 'a$1')];
}
function einzelne(ziel_, anzeige, zeile) {
  // „Fertigprodukt“ meint das, worauf der Verweis zeigt.
  const text = !anzeige || /^fertigprodukte?$/i.test(anzeige) ? ziel_ : anzeige;
  // „Rinder- oder Gemüsebrühe“
  if (/-$/.test(text) && /brühe|fond|suppe/i.test(zeile)) return /gemüse/i.test(text) ? 'gemuesebruehe' : 'fleischbruehe';
  const gemisch = GEMISCH[gross(text)] ?? GEMISCH[gross(ziel_)];
  if (gemisch) return gemisch;
  if (EGAL.test(ziel_) || EGAL.test(text)) return null;
  for (const [m, id] of GENAUER) if (m.test(text)) return id;
  const direkt = nachName(text) ?? SCHLICHT.find(([m]) => m.test(text))?.[1];
  if (direkt) return direkt;
  const id = nachName(ziel_);
  if (!id) return `?${gross(ziel_)}`;
  const v = VERARBEITET.exec(text);
  if (v && !ziel_.toLowerCase().includes(v[0].toLowerCase())) return `?${gross(text)}`;
  // Zeigt der Text etwas ganz anderes als das Verweisziel, ist unklar, was gemeint ist.
  const stamm = ziel_.toLowerCase().slice(0, 4).replace('ä', 'a').replace('ü', 'u').replace('ö', 'o');
  const flach = text.toLowerCase().replaceAll('ä', 'a').replaceAll('ü', 'u').replaceAll('ö', 'o');
  return flach.includes(stamm) ? id : `?${gross(text)}`;
}

/** Der Verweis zeigt nur auf „Tomate“ oder „Bohne“. Welche gemeint ist, sagt die ganze Zeile. */
function genauer(id, zeile, anzahl) {
  if (id === 'tomaten' && !(anzahl > 1 && /oder|statt|ersatzweise/i.test(zeile))) {
    if (/(?<![a-zäöüß])(dosen?|dosenware|konserven?|stückige?|büchsen?|glas|gläser)(?![a-zäöüß])|dosentomat|pizzatomat/i.test(zeile)) return /passiert/i.test(zeile) ? 'tomaten_passiert' : 'tomaten_gehackt';
    if (/passiert/i.test(zeile)) return 'tomaten_passiert';
    if (/(sonnen)?getrocknet|in öl eingelegt/i.test(zeile) && !/oregano|thymian|basilikum/i.test(zeile)) return 'tomaten_getrocknet';
    if (/kirsch|cocktail|cherry|datteltomat/i.test(zeile)) return 'kirschtomaten';
  }
  if (id === 'bohnen_frisch' && !/grün|busch|prinzess|brech|stangen|schnippel|schneide|wachs|keniab|fisole/i.test(zeile)) {
    if (/kidney|rote|chili-?bohne/i.test(zeile)) return 'kidneybohnen';
    if (/weiß|cannellini|perlbohne|bohnenkerne/i.test(zeile)) return /getrocknet|eingeweicht/i.test(zeile) ? 'bohnen_trocken' : 'weisse_bohnen';
    if (/getrocknet|schwarz|dick|sau|borlotti|wachtel|feuer|mung|augen|baked|sojab/i.test(zeile)) return `?${gross(/(\S*bohnen?)(?![a-zäöüß])/i.exec(zeile)?.[1] ?? 'Bohnen')}`;
  }
  if (id === 'bohnen_trocken' && /dose|glas/i.test(zeile)) return 'weisse_bohnen';
  if (id === 'thunfisch' && /frisch|steak|filet/i.test(zeile) && !/dose|öl|saft/i.test(zeile)) return '?Frischer Thunfisch';
  return id;
}

const EINHEIT = [
  [/^kg(?![a-zäöüß])/i, 'kg'], [/^g(?![a-zäöüß])|^gramm(?![a-zäöüß])|^gr(?![a-zäöüß])/i, 'g'], [/^ml(?![a-zäöüß])/i, 'ml'], [/^cl(?![a-zäöüß])/i, 'cl'], [/^dl(?![a-zäöüß])/i, 'dl'], [/^l(?![a-zäöüß])|^liter(?![a-zäöüß])/i, 'l'], [/^EL(?![a-zäöüß])|^Esslöffel/i, 'el'], [/^TL(?![a-zäöüß])|^Teelöffel/i, 'tl'],
  [/^Pr\.|^Prisen?(?![a-zäöüß])|^Msp(?![a-zäöüß])|^Messerspitzen?(?![a-zäöüß])|^Tropfen(?![a-zäöüß])|^Spritzer(?![a-zäöüß])/i, 'prise'], [/^Schuss(?![a-zäöüß])/i, 'schuss'], [/^(Bd|Bund|Bunde|Bündel|Topf|Töpfchen)(?![a-zäöüß])/i, 'bund'], [/^(Zweige?|Stiele?|Stängel)(?![a-zäöüß])/i, 'zweig'], [/^(Blatt|Blätter|Blättchen)(?![a-zäöüß])/i, 'blatt'],
  [/^(\w+ )?(Dosen?|Gläser|Glas|Packung(en)?|Pakete?|Tütchen|Netze?|Pck|Pkt|Päckchen|Becher|Beutel|Tüten?|Tafeln?|Rollen?|Flaschen?|Tuben?|Kugeln?)(?![a-zäöüß])/i, 'packung'], [/^(Zehen?)(?![a-zäöüß])/i, 'zehe'], [/^(Scheiben?|Streifen|Röllchen)(?![a-zäöüß])/i, 'scheibe'], [/^(Blatt|\w*blätter)(?![a-zäöüß])/i, 'blatt'], [/^(Stangen?|Knollen?|Köpfe|Kopf|Stück(e)?|Stk|Würfel)(?![a-zäöüß])/i, 'stueck'], [/^Tassen?(?![a-zäöüß])/i, 'tasse'], [/^Handvoll(?![a-zäöüß])|^Hand voll(?![a-zäöüß])/i, 'hand'],
];
function mengeAus(text) {
  let t = text.replace(/^(ca\.?|etwa|circa|gut|knapp|jeweils|je)\s+/i, '').replace(/^(ein|eine|einen|einer|einem)\s+/i, '1 ').replace(/^(einige|mehrere)\s+/i, '3 ').replace(/^zwei\s+/i, '2 ').replace(/^drei\s+/i, '3 ');
  t = t.replace(/^([½⅓¼¾⅔⅛])/, (b) => String(DEZIMAL[b]).replace('.', ','));
  const m = /^(\d+(?:[.,]\d+)?)(?:\s*(?:[–-]|bis)\s*(\d+(?:[.,]\d+)?|[½¼¾]))?\s*/.exec(t);
  if (!m) return { n: null, einheit: null };
  const z = (s) => DEZIMAL[s] ?? Number(s.replace(',', '.'));
  const n = m[2] ? (z(m[1]) + z(m[2])) / 2 : z(m[1]);
  const rest = t.slice(m[0].length).replace(/^(tk|frische[rns]?|frisch gehackte[rns]?)\s+/i, '').replace(/^(große|kleine|großer|kleiner|großes|kleines|gehäufte|gestrichene|gestr\.|geh\.|mittelgroße|dicke|dünne|frische)\s+/i, '');
  return { n, einheit: EINHEIT.find(([e]) => e.test(rest))?.[1] ?? null };
}
/** „(ca. 300 g)“ ist genauer als jede Schätzung, „(à 150 g)“ gilt je Stück. */
function klammergewicht(roh, n) {
  const m = /\(([^)]*?)(\d+(?:,\d+)?)(?:\s*(?:[–-]|bis)\s*(\d+(?:,\d+)?))?\s*(kg|g|ml)\b[^)]*\)/i.exec(saeubere(roh));
  if (!m) return null;
  const z = (x) => Number(x.replace(',', '.'));
  const g = ((z(m[2]) + z(m[3] ?? m[2])) / 2) * (/kg/i.test(m[4]) ? 1000 : 1);
  return /(^|\s)(à|a|je|jeweils|pro)\s/i.test(` ${m[1]}`) ? g * (n ?? 1) : g;
}
/** Eine Scheibe wiegt … */
const SCHEIBE = { ingwer: 3, zitrone: 10, limette: 8, orange: 15, zwiebel: 10, tomaten: 20, salatgurke: 8, speck: 15, bacon: 12, kochschinken: 25, rohschinken: 15, salami: 6, brot: 45, weissbrot: 35, baguette: 20, toastbrot: 25, ananas: 80, sellerie: 60, haxe: 300, rinderhals: 200 };
const KRAEUTER = new Set(['petersilie', 'schnittlauch', 'basilikum', 'dill', 'koriander', 'minze', 'salbei', 'kerbel', 'estragon', 'liebstoeckel', 'kresse']);
/** Ohne Mengenangabe heißt hier „ein wenig“: 30 g oder 30 ml. */
const EIN_WENIG = new Set(['weisswein', 'rotwein', 'sherry', 'rum', 'weinbrand', 'orangensaft', 'tomatenmark', 'mayonnaise', 'rosinen', 'mandeln', 'walnuesse', 'griess', 'fischsauce', 'meerrettich', 'kokosraspel', 'ingwer', 'oliven']);
/** Menge in der Grundeinheit. `null`: nicht umrechenbar, dann wird nicht geplant. */
function umrechnen(id, n, einheit, text, roh) {
  const m = genau(id, n, einheit, text, roh);
  if (m !== null && Number.isFinite(m)) return m;
  const z = KAT.get(id);
  if (z.einheit === 'stk') return m;
  if (z.abteilung === 'gewuerze' || z.grundvorrat) return 3 * Math.min(n ?? 1, 6);
  return n === null && (z.abteilung === 'kuehlregal' || EIN_WENIG.has(id)) ? 30 : m;
}
function genau(id, n, einheit, text, roh) {
  const z = KAT.get(id);
  const g = gramm[id];
  const pack = z.packungen[0].menge;
  const gewicht = einheit === null || ['scheibe', 'stueck', 'blatt', 'packung', 'bund'].includes(einheit) ? klammergewicht(roh, n) : null;
  if (gewicht !== null && (z.einheit !== 'stk' || g)) return z.einheit === 'stk' ? gewicht / g : gewicht;
  if (n !== null && einheit === 'scheibe') { const f = SCHEIBE[id] ?? (z.abteilung === 'fleisch_fisch' ? g ?? 100 : 25); return z.einheit === 'stk' ? (g ? (n * f) / g : null) : n * f; }
  // „6 Mangoldblätter“, „4 Salatblätter“
  if (n !== null && [null, 'blatt', 'stueck'].includes(einheit) && !['lorbeer', 'gelatine', 'kaffirblatt', 'lasagneplatten'].includes(id) && !KRAEUTER.has(id) && /blätter(?!teig)|\bBlatt\b/i.test(text)) return z.einheit === 'stk' ? (g ? (n * 20) / g : null) : n * 30;
  if (n === null && /^(etwas|wenig|einige)\b/i.test(text) && z.einheit !== 'stk' && !z.grundvorrat && z.abteilung !== 'fleisch_fisch') return z.einheit === 'ml' ? 30 : 20;
  if (n === null) return z.grundvorrat ? (z.einheit === 'ml' ? 15 : z.einheit === 'stk' ? 1 : 2) : KRAEUTER.has(id) ? 0.25 : z.einheit === 'stk' ? 0.5 : id === 'butter' || id === 'schmalz' ? 20 : null;
  if (z.einheit === 'stk') {
    if (KRAEUTER.has(id)) return { bund: n, el: n * 0.15, tl: n * 0.05, zweig: n * 0.1, blatt: n * 0.03, hand: n * 0.4, prise: n * 0.03, g: n / g, stueck: n, packung: n }[einheit] ?? n * 0.2;
    if (id === 'zitrone' || id === 'limette' || id === 'orange') { const saft = id === 'orange' ? 80 : 40; const f = { el: 15, tl: 5, ml: 1, cl: 10, prise: 1, schuss: 10 }[einheit]; if (f) return (n * f) / saft; }
    if (einheit === null || einheit === 'stueck' || einheit === 'zehe') return id === 'knoblauch' && einheit === 'stueck' ? n * 10 : n;
    if (einheit === 'blatt') return ['lorbeer', 'gelatine'].includes(id) ? n : n * 0.05;
    if (einheit === 'bund' || einheit === 'packung') return n * pack;
    if (!g) return null;
    const f = { g: 1, kg: 1000, ml: 1, l: 1000, cl: 10, dl: 100, el: 12, tl: 4, prise: 0.5, tasse: 120, hand: 40, schuss: 10, zweig: 5 }[einheit];
    return f ? (n * f) / g : null;
  }
  const f = { g: 1, kg: 1000, ml: 1, l: 1000, cl: 10, dl: 100, el: id === 'fleischbruehe' || id === 'gemuesebruehe' ? 8 : 12, tl: 4, prise: 0.5, schuss: 15, tasse: 150, hand: 40, zweig: 1, blatt: g ?? 1, packung: pack, bund: Math.min(pack, 500), zehe: 4 }[einheit];
  // Brühe steht als fertige Flüssigkeit im Rezept, gekauft wird Pulver: 20 g je Liter.
  if ((id === 'fleischbruehe' || id === 'gemuesebruehe') && ['ml', 'l', 'cl', 'dl', 'tasse'].includes(einheit)) return n * f * 0.02;
  if (f) return n * f;
  return g ? n * g : null;
}

const FARBWORT = '(?:rote?|grüne?|gelbe?|orangen?|orangefarbene?|weiße?)[rsnm]?';
/** „je 1 rote, gelbe und grüne Paprika“ sind drei, „1 rote und 1 grüne“ sind zwei. Rückgabe: Faktor für die erste Zahl. */
export function farbenzahl(text, n) {
  const einzeln = new RegExp(`^\\d+ (?:\\S+ )?${FARBWORT}(?:\\s\\S+)?(?:,| und| \\+)+ (\\d+) (?:\\S+ )?${FARBWORT}(?![a-zäöüß])`, 'i').exec(text);
  if (einzeln) return (n + Number(einzeln[1])) / n;
  if (!/^(je|jeweils)(?![a-zäöüß])/i.test(text)) return 1;
  const farben = text.replace(/\(.*/, '').match(new RegExp(`(?<![a-zäöüß])${FARBWORT}(?![a-zäöüß])`, 'gi'));
  return farben && farben.length > 1 && !/oder/i.test(text) ? farben.length : 1;
}
export function zutatenAus(zeilen_) {
  const mengen = new Map();
  let sauber = true;
  const dazu = (id, m) => mengen.set(id, (mengen.get(id) ?? 0) + m);
  for (const { roh } of zeilen_) {
    const ohneTipp = roh.replace(/\((?:[^()]|\([^)]*\))*\)/g, ' ');
    const text = saeubere(ohneTipp).replace(/^\s*(ca\.|circa(?![a-z])|etwa(?![a-z]))\s*/i, '');
    const verweise = [...ohneTipp.matchAll(/\[\[\s*:?\s*([^\]|]+?)\s*(?:\|\s*([^\]]*?)\s*)?\]\]/g)].filter((m) => !/^(Zubereitung|Datei|Bild|Diskussion):/i.test(m[1]));
    const gelesen = mengeAus(text);
    const { einheit } = gelesen;
    const n = gelesen.n === null ? null : gelesen.n * (einheit === null ? farbenzahl(text, gelesen.n) : 1);
    let ids;
    // „[[Zubereitung:Semmelmehl]] oder ein [[Zutat:Fertigprodukt]]“: Der Verweis sagt nichts, der Text schon.
    if (verweise.every((m) => EGAL.test(m[1].replace(/^Zutat:/i, '')))) {
      const kern = saeubere(text.replace(/(,?\s*)?z\.\s?B\.?.*$/, '').replace(/^[\d½⅓¼¾⅔⅛,.–\-\s]+/, ''))
        .replace(/^(ein|eine|einen|einer|einige|etwas|je|jeweils|gut|knapp)\s+/i, '').split(/\s*,\s*/).filter((t, i, alle) => i === 0 || !(/^getrocknet/i.test(t) && !/tomate|pilz|bohne|erbse|obst/i.test(alle[0])) && !VORBEREITET.test(t))
        .flatMap((t) => t.split(/\s*(?:&|\/|\+|(?<![A-Za-zÄÖÜäöüß])(?:und|oder|bzw\.?|sowie|statt)(?![a-zäöüß]))\s*/))
        .map((t) => { let r = t.trim(); for (const [e] of EINHEIT) r = r.replace(e, '').replace(/^\.\s*/, '').trim(); return { ganz: r, kurz: saeubere(r.replace(BEIWERK, ' ')).replace(/^[\s,.:]+|[\s,.:]+$/g, '') }; });
      ids = kern.flatMap(({ ganz, kurz }) => {
        if (EGAL.test(kurz) || EGAL.test(ganz) || !/[a-zäöüß]{3}/i.test(ganz)) return [];
        return GEMISCH[gross(kurz)] ?? GEMISCH[gross(ganz)] ?? UNVERLINKT.find(([m]) => m.test(ganz))?.[1] ?? nachName(ganz) ?? SCHLICHT.find(([m]) => m.test(kurz))?.[1] ?? nachName(kurz) ?? (kurz ? `?${gross(kurz).slice(0, 60)}` : []);
      }).map((id) => genauer(id, saeubere(roh), 1));
      if (ids.length === 0) continue;
    } else {
      ids = verweise.map((m) => {
        const eigen = /^Zutat:/i.test(m[1]);
        const name = m[1].replace(/^(Zutat|Kategorie):/i, '').replace(/#.*$/, '').replaceAll('_', ' ').trim();
        if (eigen) return genauer(einzelne(name, saeubere(m[2] ?? ''), text), saeubere(roh), verweise.length);
        const kurz = saeubere(m[2] ?? name);
        if (GEMISCH[gross(kurz)] || /-$/.test(kurz)) return einzelne(kurz, '', text);
        if (EGAL.test(kurz)) return null;
        return SCHLICHT.find(([p]) => p.test(kurz))?.[1] ?? nachName(kurz) ?? `?${gross(kurz)}`;
      });
    }
    ids = [...new Set(ids.flat().filter(Boolean))];
    const oder = /\boder\b|\bbzw\.|\balternativ|\bstatt|\//i.test(text);
    ids.forEach((id, i) => {
      if (id.startsWith('?')) { sauber = false; dazu(id, 1); return; }
      // Bei „A oder B“ wird A gekauft. B zählt mit Menge 0 nur für Allergene und Ernährung.
      if (oder && i > 0) { dazu(id, 0); return; }
      const m = umrechnen(id, i === 0 ? n : null, einheit, text, roh);
      if (m === null || !Number.isFinite(m)) { sauber = false; dazu(id, KAT.get(id).packungen[0].menge / 2); } else dazu(id, Math.max(0.01, Math.round(m * 100) / 100));
    });
  }
  return { mengen, sauber };
}
