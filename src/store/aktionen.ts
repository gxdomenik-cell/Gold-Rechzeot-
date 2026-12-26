import { KATALOG } from '../data/katalog';
import { heute, plusTage, wochenstart, wochentag } from '../domain/datum';
import { passt } from '../domain/filter';
import { planeWoche, verschiebe } from '../domain/planer';
import type { Mahlzeit, Profil, Tag } from '../domain/typen';
import { db, leererStand, type Wochenstand } from './db';
import { vergissKochstaende } from './kochstand';

const gespeicherte = (start: Tag) => db.mahlzeiten.where('tag').between(start, plusTage(start, 6), true, true).sortBy('tag');
/** Nur Gerichte, die es in der Sammlung noch gibt. Die übrigen verschwinden beim nächsten Planen. */
export const mahlzeitenDerWoche = async (start: Tag) => (await gespeicherte(start)).filter((m) => KATALOG.rezepte.has(m.rezeptId));
/** Alle Gerichte aller Wochen, für die Übersicht. */
export const alleMahlzeiten = async () => (await db.mahlzeiten.orderBy('tag').toArray()).filter((m) => KATALOG.rezepte.has(m.rezeptId));
/** Wie viele geplante Gerichte ab heute nach einer Aktualisierung der Sammlung fehlen. */
export const verschwundene = async (start: Tag, abTag: Tag) => (await gespeicherte(start)).filter((m) => m.tag >= abTag && !KATALOG.rezepte.has(m.rezeptId)).length;

async function aendereStand(start: Tag, aenderung: (s: Wochenstand) => Partial<Wochenstand>) {
  await db.transaction('rw', db.wochen, async () => {
    const stand = (await db.wochen.get(start)) ?? leererStand(start);
    await db.wochen.put({ ...stand, ...aenderung(stand) });
  });
}

async function ersetzeWoche(start: Tag, mahlzeiten: Mahlzeit[]) {
  await db.mahlzeiten.where('tag').between(start, plusTage(start, 6), true, true).delete();
  await db.mahlzeiten.bulkPut(mahlzeiten);
}

export async function speichereProfil(profil: Profil) {
  await db.transaction('rw', db.profil, db.wochen, db.artikel, async () => {
    const vorher = await db.profil.get('ich');
    await db.profil.put({ ...profil, id: 'ich' });
    // Alte Vorschläge und Meldungen gelten nach einer Änderung nicht mehr.
    await db.wochen.toCollection().modify({ loesungen: [], leereTage: [], entfernt: [] });
    if (vorher && vorher.ersterTag !== profil.ersterTag) {
      // Haken und eigene Artikel ziehen in die neue Woche um, die die meisten Tage der alten enthält.
      const neu = (start: Tag) => wochenstart(plusTage(start, 3), profil.ersterTag);
      const wochen = await db.wochen.toArray();
      await db.wochen.clear();
      await db.wochen.bulkPut(wochen.map((w) => ({ ...w, start: neu(w.start) })));
      await db.artikel.toCollection().modify((a) => { a.start = neu(a.start); });
    }
  });
  // Bittet den Browser, die Daten nicht von selbst zu löschen. Darf scheitern.
  void navigator.storage?.persist?.().catch(() => false);
}

/** Rezept → vor wie vielen Wochen zuletzt geplant. */
export async function zuletztGekocht(start: Tag): Promise<Map<string, number>> {
  const zuletzt = new Map<string, number>();
  for (let w = 4; w >= 1; w--) for (const m of await mahlzeitenDerWoche(plusTage(start, -7 * w))) zuletzt.set(m.rezeptId, w);
  return zuletzt;
}

export const ladeFavoriten = async () => new Set(await db.favoriten.toCollection().primaryKeys());
export const setzeFavorit = (rezeptId: string, an: boolean) => (an ? db.favoriten.put({ rezeptId }) : db.favoriten.delete(rezeptId));

/** Zustand einer Woche vor dem Neuplanen, zum Rückgängigmachen. */
export interface Sicherung { mahlzeiten: Mahlzeit[]; stand: Wochenstand | undefined }

/** Plan nach einer Änderung und der Stand davor. Gilt, solange der Plan noch genau so aussieht. */
export interface Rueckweg { start: Tag; text: string; plan: string; sicherung: Sicherung }
let rueckweg: Rueckweg | null = null;
/** Änderung von der Rezeptseite aus, die man in der Wochenansicht zurücknehmen kann. */
export const offenerRueckweg = () => rueckweg;
export const vergissRueckweg = () => { rueckweg = null; };

export async function stelleWiederHer(start: Tag, s: Sicherung) {
  await db.transaction('rw', db.mahlzeiten, db.wochen, async () => {
    await ersetzeWoche(start, s.mahlzeiten);
    // Haken bleiben, und der Zähler läuft weiter. Sonst käme beim nächsten Versuch wieder derselbe Plan.
    const { loesungen, leereTage, entfernt } = s.stand ?? leererStand(start);
    await aendereStand(start, () => ({ loesungen, leereTage, entfernt }));
  });
}

/**
 * Plant alles neu, was nicht festgehalten oder schon vorbei ist.
 * `nurUnpassende` ersetzt nur Gerichte, die gegen das Profil verstoßen. Freie Tage bleiben frei.
 */
export async function plane(start: Tag, optionen: { loslassen?: boolean; tage?: number; nurUnpassende?: boolean } = {}): Promise<Sicherung> {
  return db.transaction('rw', db.profil, db.mahlzeiten, db.wochen, db.favoriten, async () => {
    let profil: Profil | undefined = await db.profil.get('ich');
    if (!profil) throw new Error('Ohne Einrichtung kann nicht geplant werden.');
    const gespeichert = await db.wochen.get(start);
    const stand = gespeichert ?? leererStand(start);
    const abTag = heute() > start ? heute() : start;
    const bisher = await mahlzeitenDerWoche(start);
    const behalten = bisher.filter((m) => m.tag < abTag || optionen.nurUnpassende || (m.fest && !optionen.loslassen));

    if (optionen.nurUnpassende) {
      const p = profil;
      const unpassend = bisher.filter((m) => {
        const rezept = KATALOG.rezepte.get(m.rezeptId);
        return m.tag >= abTag && !(rezept && passt(rezept, p, KATALOG));
      });
      profil = { ...p, kochtage: unpassend.map((m) => wochentag(m.tag)) };
    }
    const zuletzt = await zuletztGekocht(start);
    const favoriten = await ladeFavoriten();

    const versuch = stand.versuch + 1;
    const plan = (p: Profil) => planeWoche({ start, profil: p, katalog: KATALOG, behalten, abTag, zuletzt, favoriten, versuch, fehltImSchrank: new Set(stand.fehlt) });
    let e = plan(profil);
    if (optionen.tage !== undefined) {
      // Weniger Tage kochen: hinten weglassen, bis die gewünschte Zahl übrig ist.
      const zuviel = e.mahlzeiten.filter((m) => !behalten.some((b) => b.tag === m.tag)).slice(Math.max(0, optionen.tage - behalten.length)).map((m) => m.tag);
      const wochentage = new Set(zuviel.map(wochentag));
      e = plan({ ...profil, kochtage: profil.kochtage.filter((t) => !wochentage.has(t)) });
    }
    await ersetzeWoche(start, e.mahlzeiten);
    await db.wochen.put({ ...stand, versuch, loesungen: e.loesungen, leereTage: e.leereTage, entfernt: e.entfernt });
    return { mahlzeiten: bisher, stand: gespeichert };
  });
}

export async function setzeFest(start: Tag, tag: Tag, fest: boolean) {
  await db.transaction('rw', db.mahlzeiten, db.wochen, async () => {
    await db.mahlzeiten.update(tag, { fest });
    await aendereStand(start, () => ({ loesungen: [] }));
  });
}

export async function setzePortionen(start: Tag, tag: Tag, portionen: number) {
  await db.transaction('rw', db.mahlzeiten, db.wochen, async () => {
    await db.mahlzeiten.update(tag, { portionen });
    await aendereStand(start, () => ({ loesungen: [] }));
  });
}

/** Legt ein selbst gewähltes Gericht auf einen Tag. Es gilt als festgehalten, sonst wäre es beim Neuplanen weg. */
export async function legeAuf(start: Tag, tag: Tag, rezeptId: string, portionen: number) {
  await db.transaction('rw', db.mahlzeiten, db.wochen, async () => {
    await db.mahlzeiten.put({ tag, rezeptId, portionen, fest: true });
    await aendereStand(start, (s) => ({ loesungen: [], leereTage: s.leereTage.filter((t) => t !== tag) }));
  });
}

/** Wie `legeAuf`, aber von der Rezeptseite aus. Die Wochenansicht bietet danach „Rückgängig“ an. */
export async function planeEin(start: Tag, tag: Tag, rezeptId: string, portionen: number) {
  const sicherung: Sicherung = { mahlzeiten: await mahlzeitenDerWoche(start), stand: await db.wochen.get(start) };
  await legeAuf(start, tag, rezeptId, portionen);
  rueckweg = { start, text: sicherung.mahlzeiten.some((m) => m.tag === tag) ? 'Ersetzt.' : 'Eingeplant.', plan: JSON.stringify(await mahlzeitenDerWoche(start)), sicherung };
}

export async function streiche(start: Tag, tag: Tag) {
  await db.transaction('rw', db.mahlzeiten, db.wochen, async () => {
    await db.mahlzeiten.delete(tag);
    await aendereStand(start, () => ({ loesungen: [] }));
  });
}

export async function verschiebeGericht(start: Tag, von: Tag, nach: Tag) {
  await db.transaction('rw', db.mahlzeiten, async () => {
    await ersetzeWoche(start, verschiebe(await mahlzeitenDerWoche(start), von, nach));
  });
}

export const hakeAb = (start: Tag, zutatId: string, gekauft: number | null) =>
  aendereStand(start, ({ erledigt }) => {
    const uebrige = Object.entries(erledigt).filter(([id]) => id !== zutatId);
    return { erledigt: Object.fromEntries(gekauft === null ? uebrige : [...uebrige, [zutatId, gekauft]]) };
  });

export const setzeFehlt = (start: Tag, zutatId: string, fehlt: boolean) =>
  aendereStand(start, (s) => ({ fehlt: fehlt ? [...new Set([...s.fehlt, zutatId])] : s.fehlt.filter((id) => id !== zutatId) }));

export const neuerArtikel = (start: Tag, name: string) => db.artikel.add({ start, name, erledigt: false });
export const hakeArtikelAb = (id: number, erledigt: boolean) => db.artikel.update(id, { erledigt });
export const loescheArtikel = (id: number) => db.artikel.delete(id);

export async function exportiere(): Promise<string> {
  const [profil, mahlzeiten, wochen, artikel, favoriten] = await Promise.all([db.profil.toArray(), db.mahlzeiten.toArray(), db.wochen.toArray(), db.artikel.toArray(), db.favoriten.toArray()]);
  return JSON.stringify({ format: 1, erstellt: new Date().toISOString(), profil, mahlzeiten, wochen, artikel, favoriten }, null, 2);
}

export async function loescheAlles() {
  vergissKochstaende();
  await db.transaction('rw', db.tables, () => Promise.all(db.tables.map((t) => t.clear())));
}
