// Wikitext in einfachen Text verwandeln und in Abschnitte zerlegen.
const BRUCH = { '1/2': '½', '1/3': '⅓', '1/4': '¼', '3/4': '¾', '2/3': '⅔', '1/8': '⅛' };
export const DEZIMAL = { '½': 0.5, '⅓': 0.33, '¼': 0.25, '¾': 0.75, '⅔': 0.67, '⅛': 0.125 };
const HITZE = { oberunterhitze: 'Ober-/Unterhitze', umluft: 'Umluft', grill: 'Grill', oberhitze: 'Oberhitze', unterhitze: 'Unterhitze' };
/** Kürzel des Koch-Wikis, die etwas bedeuten. Gehen sie verloren, fehlt im Rezept die Temperatur. */
const kuerzel = (t) => t
  .replace(/\{\{\s*(?:Grad|G)\s*\|\s*(etwa )?\+?(-?\d+)(?:\s*(?:[–/-]|bis)\s*(\d+))?[ß\s|]*\}\}(?:\s*°?C(?![a-zäöü]))?/gi, (_, e, a, b) => `${e ?? ''}${a}${b ? `–${b}` : ''}\u00a0°C`)
  .replace(/(\d)\s*\{\{\s*(?:Grad|G)\s*\|?\s*(?:C|Celsius)?\s*\}\}/gi, '$1\u00a0°C')
  .replace(/\{\{\s*(?:Grad|G)\s*\|\s*(\[\[[^\]]*\]\])\s*\}\}/gi, '$1')
  .replace(/(.{0,24})\{\{\s*(?:Vorlage:)?(OberUnterhitze|Umluft|Grill|Oberhitze|Unterhitze)\s*(?:\}\}|\)\))/gi, (_, davor, was) => (davor.toLowerCase().includes(HITZE[was.toLowerCase()].toLowerCase()) ? davor : `${davor}${HITZE[was.toLowerCase()]}`))
  .replace(/\{\{\s*M\s*\}\}/g, ' Minuten ').replace(/\{\{\s*Ø\s*\}\}/g, 'Ø ').replace(/\{\{\s*Umbruch\s*\}\}/g, ' ');
export const vorlagen = (t) => kuerzel(t.replace(/[\u2212\u2012\u2011\u2010]/g, '–'))
  .replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '')
  .replace(/\{\{\s*B\s*\|\s*(\d+)\s*\|\s*(\d+)\s*(?:\}\}|\]\])/g, (_, a, b) => BRUCH[`${a}/${b}`] ?? `${a}/${b}`)
  .replace(/(?<![\d/.,])([123])\s*[/∕⁄]\s*([2348])(?![\d/])/g, (m, a, b) => BRUCH[`${a}/${b}`] ?? m)
  .replace(/(\d)\s*([½⅓¼¾⅔⅛])/g, (_, g, b) => String(Math.round((Number(g) + DEZIMAL[b]) * 100) / 100).replace('.', ','));
export const saeubere = (t) => t
  .replace(/\{\{[^{}]*\}\}/g, '').replace(/\{\{[^{}]*\}\}/g, '')
  .replace(/\[\[(?:Datei|Bild|File|Kategorie):[^\]]*\]\]/gi, '')
  .replace(/\[\[:?([^\]|]*)\|([^\]]*)\]\]/g, '$2').replace(/\[\[:?([^\]]*)\]\]/g, (_, s) => s.replace(/^(Zutat|Zubereitung|Kategorie):/i, ''))
  .replace(/\[https?:\S+\s*([^\]]*)\]/g, '$1').replace(/<[^>]+>/g, ' ').replace(/'{2,}/g, '')
  .replace(/&#(\d+);/g, (_, n) => ([8239, 160, 8201].includes(Number(n)) ? ' ' : String.fromCodePoint(Number(n)))).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z]+;/g, ' ')
  // Tippfehler im Original: einzelne Klammern ohne Gegenstück.
  .replace(/\{+(?:OberUnterhitze|Umluft|Ober-\/Unterhitze)[)}\]]*/g, 'Ober-/Unterhitze').replace(/\[*(?:Zutat|Zubereitung|Kategorie|Zutaten):[^\]|[]*\|/g, '').replace(/\[+(?=Zutat:|Zubereitung:)|(?:Zutat|Zubereitung):(?=[A-Za-zÄÖÜäöü])/g, '').replace(/\[\[|\]\]|\{\{|\}\}/g, '')
  .replace(/\s+/g, ' ').replace(/\s+([,.;:!?)])/g, '$1').replace(/\(\s+/g, '(').replace(/\(\s*\)/g, '').trim();

/** Alle Überschriften mit Ebene und Inhalt bis zur nächsten Überschrift. */
function kapitel(text) {
  const treffer = [...text.matchAll(/^(=+)\s*(.+?)\s*=+\s*$/gm)];
  return treffer.map((m, i) => ({ ebene: m[1].length, titel: saeubere(m[2]).replace(/:$/, ''), inhalt: text.slice(m.index + m[0].length, treffer[i + 1]?.index ?? text.length) }));
}
const ABSCHNITT = [
  ['zutaten', /^(Zutat|Menge und Zutaten)/i], ['schritte', /^(Zubereitung|Vorbereitung|Herstellung|Zubereiten|Anleitung|Durchführung)/i], ['varianten', /^Varia/i],
  ['beilagen', /^(Beilage|Alternative Beilage|Passend|Dazu passt|Getränketipp|Getränkeempf|Weinempf|Weintipp|Empfehlung|Empfohlen|Solo(?![a-zäöüß]))|(?<![a-zäöüß])(zu|für|als|passt)( …)?$/i],
  ['tipps', /^(Tipps?|Haltbarkeit|Lagerung|Aufbewahr|Hinweise?|Anmerkung|Warnung|Achtung|Gesundheitshinweis)/i],
  [null, /^(Kochgesch|Siehe auch|Weblink|Quelle|Einzelnachweis|Links|Nährwert|Literatur|Galerie|Servier|Geschichte|Einleitung|Beschreibung|Allgemein|Information|Verwendung|Geräte|Utensilien|Werkzeug|Bilder|Bezugsquelle|Übersicht)/i],
];
/** Liste, die fast nur auf andere Seiten verweist, etwa „Saucen zu Spargel“: Vorschläge, keine Schritte. */
const nurVerweise = (inhalt) => {
  const l = inhalt.split('\n').filter((z) => /^\s*[*#]/.test(z));
  return l.length > 0 && l.filter((z) => /^\s*[*#]+\s*(?:[A-ZÄÖÜa-zäöüß]+ )?(?:\[\[[^\]]+\]\][\s,.]*(?:oder|und)?\s*)+(?:\([^)]*\)|''.*'')?\s*$/.test(z) && !/\[\[(Zutat|Zubereitung):/.test(z)).length >= l.length * 0.6;
};
/** Gehört nie zu Zutaten oder Schritten, auch nicht als Unterpunkt. */
const RANDTHEMA = /^(Kochgesch|Siehe auch|Weblink|Quelle|Einzelnachweis|Links|Nährwert|Literatur|Galerie|Geschichte|Geräte|Utensilien|Werkzeug|Bilder|Bezugsquelle)/i;
/**
 * Teilt eine Seite in Zutaten, Schritte, Beilagen, Varianten und Tipps.
 * Unbekannte Überschriften wie „Soße“ gehören zum laufenden Abschnitt, ebenso Unterpunkte wie „Beilagen“ innerhalb der Zutaten.
 * So geht keine Zutat verloren, die für Allergien wichtig ist.
 */
export function gliedere(text) {
  const teile = { zutaten: [], schritte: [], beilagen: [], varianten: [], tipps: [], zutatenkopf: '', rest: '' };
  const alle = kapitel(text);
  const inZutaten = new Set();
  let haupt = { wo: null, ebene: 0 };
  let unter = null;
  for (const [i, k] of alle.entries()) {
    // Eine Bildergalerie mitten in der Zubereitung beendet sie nicht: Danach geht es oft mit „Fertigstellung“ weiter.
    if (haupt.wo === 'schritte' && /^(Galerie|Bilder)/i.test(k.titel)) continue;
    const neu = ABSCHNITT.find(([, m]) => m.test(k.titel)) ?? (haupt.wo === 'schritte' && k.ebene <= haupt.ebene && nurVerweise(k.inhalt) ? ['beilagen'] : undefined);
    const drin = (haupt.wo === 'zutaten' || haupt.wo === 'schritte') && k.ebene > haupt.ebene;
    // Ein zweites Rezept auf derselben Seite beginnt: aufhören. Der Rest zählt noch für die Allergiekontrolle.
    if (neu?.[0] === 'zutaten' && teile.schritte.length > 0 && k.ebene <= haupt.ebene) { teile.rest = text.slice(text.indexOf(k.inhalt)); break; }
    if (unter && k.ebene <= unter.ebene) unter = null;
    if (drin && neu) {
      if (neu[0] === 'schritte' && haupt.wo === 'zutaten') haupt = { wo: 'schritte', ebene: k.ebene };
      // Besteht die Zubereitung nur aus Varianten, ist die erste das Rezept.
      else if (neu[0] === 'varianten' && !teile[haupt.wo].some((t) => /^\s*[*#]/m.test(t.inhalt))) unter = null;
      else if (['tipps', 'varianten'].includes(neu[0]) || RANDTHEMA.test(k.titel)) unter = { wo: neu[0], ebene: k.ebene };
    } else if (neu) { haupt = { wo: neu[0], ebene: k.ebene }; unter = null; }
    const eigen = neu && !drin;
    let wo = unter ? unter.wo : haupt.wo;
    // „Beilagen: Basmatireis“ mit eigenen Zutaten oben ist ein Teil des Rezepts und kein Vorschlag.
    if (wo === 'beilagen' && !eigen && inZutaten.has(k.titel.toLowerCase())) wo = 'schritte';
    if (wo === 'zutaten') { inZutaten.add(k.titel.toLowerCase()); if (eigen) teile.zutatenkopf ||= k.titel; }
    if (wo) teile[wo].push({ titel: (eigen || (unter && neu)) && !/(zu|für|als|mit)$/.test(k.titel) ? '' : k.titel, inhalt: k.inhalt, nr: i });
  }
  return teile;
}

const KEIN_TEXT = /^\s*(\{\||\||!|__|\[\[(Datei|Bild|Image|File|Kategorie):[^\]]*(\[\[[^\]]*\]\][^\]]*)*\]\]\s*$|\[\[[a-z-]{2,8}:|<\/?(gallery|noinclude|div|br)|\{\{|\}\}|-{4,})/i;
/** Listenzeilen und lose Zeilen, jeweils mit Zwischenüberschrift. */
export function zeilen(stuecke) {
  const aus = [];
  for (const { titel: start, inhalt } of stuecke) {
    let titel = start;
    for (const roh of inhalt.replace(/\{\|[\s\S]*?\n\|\}/g, '\n').replace(/<gallery[\s\S]*?<\/gallery>/g, '\n').split('\n')) {
      const kopf = /^\s*(?:;|'{2,3})\s*([^']+?)\s*(?:'{2,3})?\s*:?\s*$/.exec(roh);
      if (kopf && kopf[1].length < 60 && !/^\d/.test(kopf[1])) { titel = saeubere(kopf[1]).replace(/:$/, ''); continue; }
      const m = /^\s*[*#:]+\s*(.+)$/.exec(roh);
      if (!m && KEIN_TEXT.test(roh)) continue;
      const text = m ? m[1] : roh;
      const sauber = saeubere(text);
      if (!sauber.replace(/[….\s\-–*:]/g, '')) continue;
      if (/:$/.test(sauber) && sauber.length < 60 && !/^\d/.test(sauber)) { titel = sauber.replace(/:$/, ''); continue; }
      aus.push({ roh: text, titel, liste: Boolean(m) });
    }
  }
  return aus;
}
/** Lange Absätze in handliche Schritte teilen, ohne ein Wort zu ändern. */
export function teileLange(liste) {
  return liste.flatMap((z) => {
    const t = saeubere(z.roh);
    if (z.liste || t.length < 280) return [z];
    const teile = [];
    for (const satz of t.split(/(?<=[a-zäöüß)]{2}[.!?])\s+(?=[A-ZÄÖÜ])/)) {
      if (teile.length && (teile.at(-1) + satz).length < 240) teile[teile.length - 1] += ` ${satz}`; else teile.push(satz);
    }
    return teile.map((roh) => ({ ...z, roh }));
  });
}
