// Zweite Kontrolle für Allergien: Nennt der Rezepttext etwas, das in den erkannten Zutaten fehlt?
import { KAT } from './zutaten.mjs';

/** [Kennung, Allergen oder Merkmal, Muster]. Muster laufen über kleingeschriebenen Text ohne die Ausnahmen. */
const REGELN = [
  ['milch', /milch|butter|sahne|rahm(?!en)|käse|joghurt|jogurt|quark|schmand|crème|creme fra|obers|topfen|mascarpone|parmesan|ricotta|mozzarella|(?<![a-zäöüß])feta|molke|skyr|gouda|emmentaler/],
  ['eier', /(?<![a-zäöüß])(ei|eier[a-zäöüß]*|eigelbe?|eiwei(ß|ss)e?|eiklar|eischnee|dotter|eidotter)(?![a-zäöüß])|mayonnaise|majonäse|rührei|spiegelei|baiser/],
  ['gluten', /mehl|brot|brötchen|semmel|nudel|spaghetti|pasta|teig|grieß|panade|panier|bulgur|couscous|dinkel|weizen|roggen|gerste|graupen|hafer|toast|baguette|ciabatta|zwieback|biskuit|keks|waffel|seitan|sojasauce|sojasoße|malz|tortilla/],
  ['schalenfruechte', /mandel|haselnuss|haselnüss|walnuss|walnüss|cashew|pistazi|pekan|paranuss|paranüss|macadamia|marzipan|nougat|krokant|(?<![a-zäöüß])(nuss|nüsse[n]?)(?![a-zäöüß])/],
  ['erdnuesse', /erdnuss|erdnüss/], ['fisch', /fisch(?!er)|lachs|sardell|sardine|anchovi|kabeljau|forelle|hering|makrele|garum|worcester/],
  ['krebstiere', /garnele|krabbe|shrimp|scampi|hummer|languste|krebs(?!el)|trasi/], ['weichtiere', /muschel|tintenfisch|calamar|kalmar|oktopus|austernsauce|austernsoße|schnecke/],
  ['soja', /soja|tofu|(?<![a-zäöüß])miso|tempeh|edamame/], ['sesam', /sesam|tahin/], ['sellerie', /sellerie|suppengrün|wurzelgemüse|brühe|(?<![a-zäöüß])fond(?![a-zäöüß])/], ['senf', /(?<![a-zäöüß])senf|mostrich|remoulade/],
  ['fleisch', /fleisch|speck|schinken|wurst|würst|(?<![a-zäöüß])(rind|rinder|schwein|kalb|kalbs|lamm|huhn|hähnchen|hühnchen|pute|ente|gans|hack|salami|gelatine|schmalz)(?![a-zäöüß])|hühnerb|hähnchenb/],
  ['alkohol', /\{\{\s*alkohol|(?<!sch)wein(?!traub|blatt|blätt|essig|stein|berg|sauerkraut|brand|rebe)|(?<![a-zäöüß])(bier|rum|cognac|likör|sekt|schnaps|weinbrand|wodka|whisky|sherry)(?![a-zäöüß])/],
];
/** Wörter, die wie ein Allergen klingen und keines sind. */
const AUSNAHMEN = /(kokos|mandel|soja|hafer|reis)[- ]?(milch|sahne|drink|creme)|kakaobutter|erdnussbutter|mandelbutter|butternut\w*|butterweich|butterzart|butterbirne\w*|leberkäse|fleischkäse|käsereibe\w*|buttermesser|(mais|reis|kartoffel|kichererbsen|mandel|stärke|johannisbrotkern|guarkern|tapioka|kokos|linsen)mehl|mehlig\w*|bemehl\w*|glutenfrei\w*|(reis|glas)nudel\w*|buchweizen\w*|brotmesser|brotkasten|(walnuss|haselnuss)(gro|dick)\w*|(kalbs|schweine|rinder)nuss|nussbraun\w*|muskat\w*|kokosnu\w*|lachsschinken|austernpilz\w*|austernseitling\w*|hefeschnecke\w*|(frucht|tomaten|kürbis|paprika|zitronen|orangen|melonen|mango|avocado)fleisch\w*|fleischtomate\w*|fleischklopfer|fleischwolf\w*|butterschmalz|gänseblümchen|eierschw\w*|backteig(?=schüssel)|teig(rolle|schaber|rand|spatel|karte)\w*|nudel(holz|wasser|sieb|maschine)\w*|brot(backautomat|schneide)\w*|semmelbrösel|kein\w* \w+|ohne \w+|statt \w+/g;

const FLEISCH = new Set(['fleisch']);
/** Kennungen wie `!milch` für alles, was der Text nennt, die erkannten Zutaten aber nicht abdecken. */
export function nurImText(text, ids) {
  const klein = text.toLowerCase().replace(AUSNAHMEN, ' ');
  const zutaten = ids.map((id) => KAT.get(id)).filter(Boolean);
  const offen = ids.some((id) => id[0] === '?');
  const allergene = new Set(zutaten.flatMap((z) => [...z.allergene, ...(z.allergeneUnklar ?? [])]));
  return REGELN.filter(([k, muster]) => {
    if (k === 'alkohol') return !zutaten.some((z) => z.gruppen?.includes('alkohol')) && muster.test(klein);
    // Eine ungeprüfte Zutat schließt schon alles aus.
    if (offen || !muster.test(klein)) return false;
    return FLEISCH.has(k) ? !zutaten.some((z) => z.herkunft === 'fleisch') : !allergene.has(k);
  }).map(([k]) => `!${k}`);
}
