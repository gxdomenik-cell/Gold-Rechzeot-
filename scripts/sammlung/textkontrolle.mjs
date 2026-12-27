// Zweite Kontrolle für Allergien und Ernährung: Nennt der Rezepttext etwas, das in den erkannten Zutaten fehlt?
import { KAT } from './zutaten.mjs';

const W = '(?<![a-zäöüß])';
const E = '(?![a-zäöüß])';
const r = (...teile) => new RegExp(teile.join('|'));
/** [Kennung, Muster, Ausnahmen]. Eine Ausnahme gilt nur für ihre eigene Zeile: Butterschmalz ist kein Schmalz, aber Milch. */
const REGELN = [
  ['milch', r('milch', 'butter', 'sahne', 'rahm(?!en)', 'käse', 'joghurt', 'jogurt', 'quark', 'schmand', 'crème', 'creme fra', 'obers', 'topfen', 'mascarpone', 'parmesan', 'pecorino', 'ricotta', 'mozzarella', `${W}feta`, 'molke', 'skyr', 'kefir', 'ayran', 'gouda', 'emmentaler', 'gorgonzola', 'roquefort', 'camembert', `${W}brie${E}`, 'cheddar', 'edamer', 'tilsiter', 'raclette', 'gruy', 'appenzeller', 'manchego', 'halloumi', 'paneer', 'burrata', 'grana padano', 'provolone', `${W}ghee`, 'bechamel', 'béchamel', 'hollandaise', 'béarnaise', 'nougat', 'nutella', 'vanilleeis', 'speiseeis', 'schokolade', 'kuvertüre', 'karamellbonbon'),
    /(kokos|mandel|soja|hafer|reis|dinkel)[- ]?(milch|sahne|drink|creme|cuisine)|sojajog?h?urt|kakaobutter|erdnussbutter|mandelbutter|nussbutter|butternut\w*|butternuss\w*|butterkürbis|butterweich|butterzart|butterbirne\w*|buttermesser|buttersalat|leberkäse|fleischkäse|käsereibe\w*|umrahm\w*|milchner|zartbitterschokolade|bitterschokolade/g],
  ['eier', r(`${W}(ei|eier[a-zäöüß]*|eigelbe?|eiwei(ß|ss)e?|eiklar|eischnee|dotter|eidotter|volleier?|vollei)${E}`, '[a-zäöüß](eier|eigelb|dotter|rührei|spiegelei)', 'mayonnaise', 'majonäse', `${W}mayo${E}`, 'aioli', 'baiser', 'meringue', 'omelett', 'hollandaise', 'béarnaise', 'biskuit', 'spätzle', 'eiernudel', 'palatschink', 'pfannkuchen'),
    /eierschw\w*|kräuterseitling|eierfrucht|(leier|feier|bäckerei|metzgerei|molkerei|schleier|reiher)\w*|[a-zäöüß]*(feier|schleier|leier|geier|meier|bayer)[a-zäöüß]*|eierbecher|eierschneider|eieruhr|eierkocher/g],
  ['gluten', r('mehl', 'brot', 'brötchen', 'semmel', 'brösel', 'nudel', 'spaghetti', 'pasta', 'teig', 'grieß', 'panade', 'panier', 'bulgur', 'couscous', 'dinkel', 'weizen', 'roggen', 'gerste', 'graupen', 'grünkern', 'hafer', 'toast', 'baguette', 'ciabatta', 'zwieback', 'biskuit', 'keks', 'waffel', 'seitan', 'sojasauce', 'sojasoße', 'malz', 'tortilla', 'croûton', 'crouton', 'spätzle', 'gnocchi', 'ravioli', 'tortellini', 'lasagne', 'maccheroni', 'penne', 'tagliatelle', 'fettuccine', 'linguine', 'farfalle', 'strudel', 'pizza', `${W}pita`, 'fladen', 'pfannkuchen', 'palatschink', 'omelettes?', 'knödel', 'löffelbiskuit', `${W}(weiß|weizen|dunkel|alt)?bier${E}`, 'pils', 'burger'),
    /(mais|reis|kartoffel|kichererbsen|mandel|stärke|johannisbrotkern|guarkern|tapioka|kokos|linsen|buchweizen|soja|kastanien|teff|hirse|bohnen|erbsen)mehl|johannisbrot\w*|mehlig\w*|bemehl\w*|gemehlt\w*|glutenfrei\w*|(reis|glas)nudel\w*|reismehl|buchweizen\w*|brotmesser|brotkasten|brotkorb|backteig(?=schüssel)|teig(rolle|schaber|rand|spatel|karte|rädchen)\w*|nudel(holz|sieb|maschine|topf|zange)\w*|brot(backautomat|schneide)\w*|spaghettikürbis\w*|spaghettizange|pizzastein|pizzablech|pizzaschneider|pastamaschine|kartoffelteig|malzessig|maistortilla\w*|mais-tortilla\w*|toaster|burgerpresse|(mehl)?stärke/g],
  ['schalenfruechte', r('mandel', 'haselnuss', 'haselnüss', 'walnuss', 'walnüss', 'cashew', 'pistazi', 'pekan', 'paranuss', 'paranüss', 'macadamia', 'marzipan', 'nougat', 'krokant', 'praliné', 'amaretto', 'amaretti', 'nutella', 'frangelico', `${W}(nuss|nüsse[n]?|nusse?öl|nussbutter|gemahlene nüsse)${E}`),
    /(walnuss|haselnuss|nuss)(gro|dick)\w*|(kalbs|schweine|rinder)nuss|nussbraun\w*|muskat\w*|mandelförmig\w*|gaumenmandel\w*/g],
  ['erdnuesse', /erdnuss|erdnüss|satay|saté/],
  ['fisch', r('fisch(?!er)', 'lachs', 'saibling', 'sardell', 'sardine', 'anchovi', 'anschovi', 'kabeljau', 'dorsch', 'forelle', 'hering', 'matjes', 'makrele', 'zander', 'hecht', 'karpfen', 'scholle', 'seezunge', 'steinbutt', 'heilbutt', 'butt(?![a-zäöüß])', 'seeteufel', 'dorade', 'brasse', 'wolfsbarsch', 'barsch', 'tilapia', 'pangasius', 'felchen', 'renke', `${W}äsche`, `${W}aal`, `${W}wels${E}`, `${W}stör${E}`, 'sprotte', 'kaviar', 'surimi', 'schillerlocke', 'meeresfrücht', 'garum', 'worcester', 'nuoc mam', 'dashi', 'bonito', 'caesar'),
    /lachsschinken|gemäsche|fischgrät\w*muster|\w*wäsche\w*/g],
  ['krebstiere', r('garnele', 'krabbe', 'shrimp', 'scampi', 'crevette', 'prawn', 'hummer', 'languste', 'krebs(?!el)', 'trasi', 'meeresfrücht', 'surimi', 'belacan')], ['weichtiere', r('muschel', 'tintenfisch', 'calamar', 'calamari', 'kalmar', 'oktopus', 'octopus', 'pulpo', 'sepia', `${W}austern?${E}`, 'austernsauce', 'austernsoße', 'schnecke', 'vongole', 'meeresfrücht'), /muschelnudel\w*|hefeschnecke\w*|zimtschnecke\w*|mohnschnecke\w*|nussschnecke\w*|schneckenförmig\w*|muschelförmig\w*/g],
  ['soja', r('soja', 'tofu', `${W}miso`, 'tempeh', 'edamame', 'teriyaki', 'hoisin', 'shoyu', 'tamari(?!nd)', 'ponzu')], ['sesam', r('sesam', 'tahin', 'hummus', 'humus', 'gomasio', 'dukkah')],
  ['sellerie', r('sellerie', 'suppengrün', 'suppengemüse', 'wurzelgemüse', 'wurzelwerk', 'brühe(?![a-zäöüß])', 'brühwürfel', 'brühpulver', 'bouillon', 'consommé', 'rindsuppe', 'fleischsuppe', 'hühnersuppe', `fonds?${E}`, 'maggi', 'suppenwürze'), /kochbrühe|nudelbrühe/g],
  ['senf', r(`${W}senf`, '(dijon|estragon|honig|weißwurst|trauben)-?senf', 'mostrich', 'remoulade', 'mixed pickles')],
  ['sulfite', r('(?<!sch)wein(?!traub|blatt|blätt|stein|berg|sauerkraut|rebe|en)', 'balsamico', 'aceto', 'essig(?!gurk|baum|essenz)', 'sekt(?![a-zäöüß]*ion)', 'champagner', 'prosecco', 'sherry', 'portwein', 'madeira', 'marsala', 'wermut', 'noilly', 'rosinen', 'sultanine', 'korinthen', 'trockenobst', 'dörrobst', 'trockenpflaumen', 'getrocknete[nr]? (aprikosen|pflaumen|feigen)'), /insekt\w*|weinbrand/g],
  ['lupinen', /lupin/],
  ['fleisch', r('fleisch', 'speck', 'schinken', 'wurst', 'würst', `${W}(rind|rinder|schwein|kalb|kalbs|lamm|huhn|hähnchen|hühnchen|pute|ente|gans|hack|schmalz|leber|reh|hirsch|hase|wild)${E}`, 'salami', 'gelatine', 'chorizo', 'prosciutto', 'pancetta', 'guanciale', 'mortadella', 'bresaola', `${W}bacon`, 'kassler', 'kasseler', 'eisbein', 'hühner(brust|brüh|fond|suppe|keule)', 'hähnchen(brust|brüh|keule|schenkel|filet)', 'geflügel', '(rinder|rinds|fleisch|kalbs|knochen|wild|hühner)-?(brühe|fond|bouillon|suppe)', 'rindsuppe', 'kaninchen', 'truthahn', `${W}steak`, 'leberkäse', 'leberwurst', 'schnitzel(?!werk)', 'kotelett', 'frikadelle', 'boulette', 'bulette', 'hackb', 'markknochen'),
    /(frucht|tomaten|kürbis|paprika|zitronen|orangen|melonen|mango|avocado|kokos|zucchini|auberginen|pflaumen|pfirsich|apfel|oliven)-?fleisch\w*|fleischtomate\w*|fleischklopfer|fleischwolf\w*|fleischgabel|fleischmesser|fleischig\w*|fleischlos\w*|gänseblümchen|(sellerie|kohl|gemüse|soja|blumenkohl|tofu)-?(schnitzel|steak|kotelett|wurst|hack)\w*|schnitzelgröße|\w*leberblümchen/g],
  ['schwein', r('(?<!meer)schwein', 'speck', 'schinken', 'prosciutto', 'pancetta', 'guanciale', 'salami', 'chorizo', 'mortadella', 'kassler', 'kasseler', 'eisbein', `${W}bacon`, `${W}schmalz`, 'griebenschmalz', 'mettwurst', 'mettende', 'bratwurst', 'bratwürst', 'leberkäse', 'blutwurst', 'wiener würst', 'lyoner', 'landjäger', 'cabanossi', 'krakauer'), /(puten|geflügel|rinder|hähnchen|lamm)-?(schinken|speck|salami|bacon|wurst)\w*/g],
  ['alkohol', r('\\{\\{\\s*alkohol', '(?<!sch)wein(?!traub|blatt|blätt|essig|stein|berg|sauerkraut|rebe|en)', `${W}(bier|weißbier|rum|cognac|likör|sekt|champagner|prosecco|schnaps|weinbrand|wodka|vodka|whisky|whiskey|sherry|portwein|madeira|marsala|grappa|calvados|amaretto|cointreau|ouzo|raki|sake|mirin|wermut|tequila|gin|kirschwasser|noilly)${E}`, '[a-zäöü]likör'), /alkoholfrei\w* (bier|wein|sekt)/g],
  ['honig', /honig(?!melone|tomate|gelb|farben)/],
];
/** Gilt für alle: „ohne Butter“, „statt Sahne“. */
const VERNEINT = /(?<![a-zäöüß])(kein(e|en|er|es|em)?|ohne|statt|anstatt|anstelle von) [a-zäöüß-]+/g;
/** Entscheidet über die Ernährung. Hier reicht „je nach Hersteller“ in einer anderen Zutat nicht als Abdeckung. */
const ERNAEHRUNG = new Set(['milch', 'eier', 'fisch', 'krebstiere', 'weichtiere']);
const GRUPPE = new Set(['alkohol', 'schwein']);
/** Bei Fischgerichten ist damit das Fleisch vom Fisch gemeint. Bewusst eng gefasst: Im Zweifel bleibt es Fleisch. */
const VOM_FISCH = /(fisch|krebs|hummer|krabben|muschel|garnelen|lachs|zander|hecht|karpfen|forellen)-?fleisch|(gräten|haut) (im|vom) fleisch|fleischseite|fleischtaschen|das fleisch in der unteren gehäusehälfte/g;

/** Kennungen wie `!milch` für alles, was der Text nennt, die erkannten Zutaten aber nicht abdecken. */
export function nurImText(text, ids) {
  const klein = text.toLowerCase().replace(VERNEINT, ' ');
  const zutaten = ids.map((id) => KAT.get(id)).filter(Boolean);
  const offen = ids.some((id) => id[0] === '?');
  const fisch = zutaten.some((z) => z.herkunft === 'fisch');
  const sicher = new Set(zutaten.flatMap((z) => z.allergene));
  const alle = new Set([...sicher, ...zutaten.flatMap((z) => z.allergeneUnklar ?? [])]);
  return REGELN.filter(([k, muster, ausnahmen]) => {
    const t = k === 'fleisch' && fisch ? klein.replace(VOM_FISCH, ' ') : klein;
    if (!muster.test(ausnahmen ? t.replace(ausnahmen, ' ') : t)) return false;
    // Eine Abneigung gilt nur für erkannte Gruppen, deshalb zählt sie auch bei ungeprüften Zutaten.
    if (GRUPPE.has(k)) return !zutaten.some((z) => z.gruppen?.includes(k));
    // Sonst schließt eine ungeprüfte Zutat schon alles aus.
    if (offen) return false;
    if (k === 'fleisch') return !zutaten.some((z) => z.herkunft === 'fleisch');
    if (k === 'honig') return !zutaten.some((z) => z.id === 'honig');
    return !(ERNAEHRUNG.has(k) ? sicher : alle).has(k);
  }).map(([k]) => `!${k}`);
}

/** Alles, was ein Rezept enthält, wenn es Teil eines anderen ist: Kennungen wie oben, dazu ungeprüfte Zutaten. */
export function erbe(ids) {
  const aus = new Set(ids.filter((id) => id[0] === '!' || id[0] === '?'));
  for (const id of ids) {
    const z = KAT.get(id);
    if (!z) continue;
    for (const a of z.allergene) aus.add(`!${a}`);
    for (const a of z.allergeneUnklar ?? []) aus.add(`!~${a}`); // je nach Hersteller
    if (z.herkunft === 'fleisch') aus.add('!fleisch');
    if (z.herkunft === 'fisch') aus.add('!fisch');
    if (z.id === 'honig') aus.add('!honig');
    for (const g of z.gruppen ?? []) if (GRUPPE.has(g)) aus.add(`!${g}`);
  }
  return [...aus];
}
/** Deckt das Rezept eine geerbte Kennung schon mit eigenen Zutaten ab? */
export function abgedeckt(kennung, ids) {
  if (ids.includes(kennung)) return true;
  const unklar = kennung[1] === '~';
  const k = kennung.slice(unklar ? 2 : 1);
  if (unklar && ids.includes(`!${k}`)) return true;
  return ids.some((id) => {
    const z = KAT.get(id);
    return z && (z.allergene.includes(k) || (unklar && z.allergeneUnklar?.includes(k)) || z.herkunft === k || z.gruppen?.includes(k) || z.id === k);
  });
}

const HITZE = /brat|brät|koch|back|gar(?!nier|nele|am|ten)|schmor|dünst|dämpf|grill|sied|köchel|simmer|frittier|fritier|erhitz|röst|pochier|schmelz|heiß|ofen|°c|flamm|toast|räucher|sautier|glasig|stock/i;
const ROHTITEL = /tatar|tartar|hackepeter|(?<![a-zäöüß])mett(?![a-zäöüß]|wurst|ende)|mettbrötchen|çi[ğg] ?köfte|carpaccio|sushi|sashimi|ceviche|filet américain|gravad|graved|gebeizt/i;
/** Rohes Fleisch oder roher Fisch: nichts für den automatischen Plan und mit Warnung. */
export function bleibtRoh(titel, schritte, ids) {
  const fleischOderFisch = ids.some((id) => ['fleisch', 'fisch'].includes(KAT.get(id)?.herkunft) || /fleisch|fisch|lachs/i.test(id[0] === '?' ? id : ''));
  if (fleischOderFisch && ROHTITEL.test(titel) && !/knödel/i.test(titel)) return true;
  const tier = ids.some((id) => { const z = KAT.get(id); return z && ['fleisch', 'fisch'].includes(z.herkunft) && ['fleisch_fisch', 'tiefkuehl'].includes(z.abteilung); });
  if (!tier) return false;
  // „tatar“ allein im Text ist oft nur das Fleisch, „roh essen“ nicht.
  if (/(wird|werden) roh (gegessen|verzehrt|verspeist)|roh(er|es|en)? verzehr|roh servier/i.test(schritte)) return true;
  const GEGART = new Set(['speck', 'bacon', 'kochschinken', 'rohschinken', 'chorizo', 'salami', 'mettwurst', 'wiener', 'fleischwurst', 'raeucherlachs', 'hering', 'krabben', 'schinkenwuerfel', 'blutwurst', 'bratwurst', 'garnelen_tk', 'muscheln_tk', 'kasseler']);
  return !HITZE.test(schritte) && ids.some((id) => { const z = KAT.get(id); return z && ['fleisch', 'fisch'].includes(z.herkunft) && ['fleisch_fisch', 'tiefkuehl'].includes(z.abteilung) && !GEGART.has(id); });
}
