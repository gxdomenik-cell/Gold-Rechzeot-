// Welche Geräte braucht ein Rezept? Grundlage ist die Liste „Kochgeschirr“ der Quelle. Fehlt sie, zählen die Schritte.
import { saeubere } from './text.mjs';

/** Reihenfolge wie im Suchlauf: Das Genaue steht vor dem Allgemeinen. */
const MUSTER = [
  ['grillpfanne', /grill-?\)?pfanne/i], // zählt als Pfanne, nicht als Grill
  ['grill', /(?<!kontakt|sandwich)grill(?!zange|rost|schale|pfanne|besteck|spieß|platte|gut|en\b|t\b|funktion)|smoker/i], ['mikrowelle', /mikrowelle(?!ngeschirr)/i],
  ['schnellkochtopf', /(schnellkoch|dampfkoch|dampfdruck)-?topf/i], ['daempfer', /dampfgarer|dünsteinsatz|dämpfeinsatz|dampfeinsatz|siebeinsatz|bambusdämpfer|dämpfkorb|dampfkorb|bambuskorb/i],
  ['ofen', /backofen|backrohr|(?<![a-zäöü])ofen(?![a-zäöü])/i], ['milchtopf', /milchtopf|sauteuse|wasserbad|kasserolle|stielpfännchen|butterpfännchen/i], ['braeter', /bräter|römertopf|bratentopf|tajine|schmortopf/i],
  ['nudelmaschine', /nudelmaschine/i], ['eismaschine', /eismaschine/i], ['kuechenmaschine', /küchenmaschine|rührmaschine|knetmaschine|food ?processor|(?<!gewürz)zerkleinerer|blitzhacker|thermomix/i],
  ['handruehr', /handrühr|handmixer|(?<!ver)rührgerät|elektrischer schneebesen/i], ['stabmixer', /stabmixer|pürierstab|zauberstab|mixstab/i], ['standmixer', /standmixer|mixgerät|blender|elektromixer|(?<![a-zäöü])mixer|smoothie ?maker/i],
  ['fritteuse', /fritteuse|friteuse/i], ['toaster', /toaster/i], ['waffeleisen', /waffeleisen/i], ['fleischwolf', /fleischwolf/i],
  ['springform', /spring-?form/i], ['kastenform', /kasten-?(back)?form|königskuchenform/i], ['muffinform', /muffin-?(back)?(form|blech)|muffinförmchen/i], ['gugelhupf', /gugelhupf-?form|napfkuchenform/i],
  ['tarteform', /(tarte|quiche|tortenboden|obstboden|pie)-?(back)?form/i], ['auflaufform', /auflauf-?form|gratin-?form|(feuer|ofen|hitze)feste[nrs]? (form|schale|schüssel)|lasagneform/i], ['backblech', /back-?blech|pizzablech|fettpfanne|(?<!fett)tropfblech/i],
  ['presse', /(kartoffel|spätzle)-?(presse|stampfer|hobel|drücker)|flotte lotte|passiermühle/i], ['zitruspresse', /entsafter|(zitrus|zitronen|orangen|saft)-?presse/i],
  ['reibe', /(?<!muskat|nuss)reibe(?!n)|raspel(?!n)/i], ['moerser', /mörser/i], ['nudelholz', /nudelholz|teigrolle|wellholz|rollholz/i], ['spritzbeutel', /spritzbeutel|spritztüte|dressiersack/i], ['shaker', /shaker/i],
  ['wok', /(?<![a-zäöü])wok/i], ['pfanne', /pfanne(?!nwender|nheber)/i], ['topf', /(?<!schraub|einmach|blumen|stein|gär|ton)töpfe?(?!chen)|(?<!schraub|einmach|blumen|stein|gär|ton)topf(?!lappen)/i],
];
const EIGEN = { grillpfanne: 'pfanne', milchtopf: 'topf' };
export const GERAETE = [...new Set([...MUSTER.map(([g]) => EIGEN[g] ?? g), 'herd', 'ofen'])];
const VIELLEICHT = /evtl|ggf|eventuell|optional|nach bedarf|bei bedarf|gegebenenfalls|(?<![a-z])(falls|wenn|wer) /i;
const ODER = /\s*(?:,\s*)?(?:\boder\b|\bbzw\.?|\balternativ\b|\bersatzweise\b|\bnotfalls\b|\bzur not\b)\s*/i;

function finde(text) {
  const da = new Set();
  let rest = text;
  for (const [g, m] of MUSTER) while (m.test(rest)) { da.add(EIGEN[g] ?? g); rest = rest.replace(m, ' '); }
  return [...da];
}
/** „1 Wok oder Pfanne“ → [['wok', 'pfanne']], „1 Mixer oder 3 Teller“ → [], denn es geht auch ohne Gerät. */
function bedarf(zeile) {
  const teile = zeile.split(ODER).filter((t) => /[a-zäöü]{3}/i.test(t));
  if (teile.length < 2) return finde(zeile).map((g) => [g]);
  const je = teile.map(finde);
  return je.some((t) => !t.length) ? [] : [[...new Set(je.flat())]];
}
const HEISS = /(?<!ge|vorge)koch(en|t|end)|köchel|siede|(?<!ge)brat|anbraten|dünste|schmore|erhitz|erwärm|schwitz|simmer|blanchier|schmelze|pochier|frittier|karamellisier|aufkochen|zum kochen/i;
const OFEN = /backofen|backrohr|(?<![a-zäöü])ofen(?![a-zäöü])|ofentür|überback|umluft|unterhitze|backzeit|im rohr/i;
const GRILL = /(auf|vom|über|unter) (den|dem|einen|einem)? ?(heißen )?(holzkohle)?grill(?![a-zäöü])|(?<![a-zäöü])grillen(?![a-zäöü])/i;
const HERDSACHEN = ['topf', 'pfanne', 'wok', 'braeter', 'schnellkochtopf', 'daempfer'];
const OHNE_HERD = ['grill', 'mikrowelle', 'waffeleisen', 'fritteuse', 'toaster'];

/** Alles, was gebraucht wird. Mehrere Geräte in einem Eintrag: eines davon genügt. */
export function geraeteAus(text, schritte) {
  const liste = /^==+\s*(?:Kochgeschirr|Geräte|Utensilien|Küchengeräte)[^=\n]*==+\s*\n([\s\S]*?)(?=^==[^=]|(?![\s\S]))/im.exec(text)?.[1];
  const saetze = schritte.join('\n').split(/(?<=[a-zäöüß)]{2}[.!])\s+|\n/);
  // „Im Ofen warm halten“ geht auch ohne Ofen.
  const ofen = saetze.some((s) => OFEN.test(s) && !/warm ?(ge)?(halten|stellen)/i.test(s));
  const ganz = schritte.join(' ');
  const zeilen = liste ? liste.split('\n').map((z) => saeubere(z.replace(/^[*#:;\s]+/, ''))).filter((z) => z && !VIELLEICHT.test(z)) : saetze.filter((s) => !VIELLEICHT.test(s) && !/warm ?(ge)?(halten|stellen)/i.test(s));
  const alle = zeilen.flatMap(bedarf).filter((b) => b.length);
  const hat = (geraete) => alle.some((b) => b.some((g) => geraete.includes(g)));
  if (!ofen && !hat(['grill', 'ofen', 'pfanne']) && GRILL.test(ganz)) alle.unshift(['grill']);
  // Ein Bräter kommt oft nur in den Ofen. Sonst heißt Hitze: Herd.
  if (HEISS.test(ganz) && (hat(HERDSACHEN.filter((g) => !(ofen && g === 'braeter'))) || !(ofen || hat([...OHNE_HERD, 'ofen'])))) alle.unshift(['herd']);
  if (ofen) alle.unshift(['ofen']);
  // Doppeltes und Überflüssiges: Wer den Topf ohnehin braucht, hat auch „Topf oder Pfanne“.
  const einzeln = new Set(alle.filter((b) => b.length === 1).map((b) => b[0]));
  const gesehen = new Set();
  return alle.filter((b) => {
    const k = b.toSorted().join();
    if (gesehen.has(k) || (b.length > 1 && b.some((g) => einzeln.has(g)))) return false;
    return gesehen.add(k);
  });
}
