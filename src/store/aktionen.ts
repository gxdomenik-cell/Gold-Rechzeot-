import { KATALOG } from '../data/katalog';
import { heute, plusTage } from '../domain/datum';
import { planeWoche, verschiebe } from '../domain/planer';
import type { Mahlzeit, Profil, Tag } from '../domain/typen';
import { db, leererStand, type Wochenstand } from './db';

export const mahlzeitenDerWoche = (start: Tag) =>
  db.mahlzeiten.where('tag').between(start, plusTage(start, 6), true, true).sortBy('tag');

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
  await db.transaction('rw', db.profil, db.wochen, async () => {
    await db.profil.put({ ...profil, id: 'ich' });
    // Alte Lösungsvorschläge gelten nach einer Änderung nicht mehr.
    await db.wochen.toCollection().modify({ loesungen: [] });
  });
  // Bittet den Browser, die Daten nicht von selbst zu löschen. Darf scheitern.
  void navigator.storage?.persist?.().catch(() => false);
}

/**
 * Plant alles neu, was nicht festgehalten oder schon vorbei ist.
 * `nurUnpassende` ersetzt nur Gerichte, die gegen das Profil verstoßen. Der Planer sortiert sie selbst aus.
 */
export async function plane(start: Tag, optionen: { loslassen?: boolean; tage?: number; nurUnpassende?: boolean } = {}) {
  await db.transaction('rw', db.profil, db.mahlzeiten, db.wochen, async () => {
    const profil = await db.profil.get('ich');
    if (!profil) throw new Error('Ohne Einrichtung kann nicht geplant werden.');
    const stand = (await db.wochen.get(start)) ?? leererStand(start);
    const abTag = heute() > start ? heute() : start;
    const bisher = await mahlzeitenDerWoche(start);
    const behalten = bisher.filter((m) => m.tag < abTag || optionen.nurUnpassende || (m.fest && !optionen.loslassen));

    const zuletzt = new Map<string, number>();
    for (let w = 4; w >= 1; w--) for (const m of await mahlzeitenDerWoche(plusTage(start, -7 * w))) zuletzt.set(m.rezeptId, w);

    const versuch = stand.versuch + 1;
    const plan = (p: Profil) => planeWoche({ start, profil: p, katalog: KATALOG, behalten, abTag, zuletzt, versuch, fehltImSchrank: new Set(stand.fehlt) });
    let e = plan(profil);
    if (optionen.tage !== undefined) {
      // Weniger Tage kochen: hinten weglassen, bis die gewünschte Zahl übrig ist.
      const zuviel = e.mahlzeiten.filter((m) => !behalten.some((b) => b.tag === m.tag)).slice(optionen.tage - behalten.length).map((m) => m.tag);
      const wochentage = new Set(zuviel.map((t) => new Date(`${t}T12:00:00Z`).getUTCDay()));
      e = plan({ ...profil, kochtage: profil.kochtage.filter((t) => !wochentage.has(t)) });
    }
    await ersetzeWoche(start, e.mahlzeiten);
    await db.wochen.put({ ...stand, versuch, loesungen: e.loesungen, leereTage: e.leereTage, entfernt: e.entfernt });
  });
}

export const setzeFest = (tag: Tag, fest: boolean) => db.mahlzeiten.update(tag, { fest });

export async function setzePortionen(start: Tag, tag: Tag, portionen: number) {
  await db.transaction('rw', db.mahlzeiten, db.wochen, async () => {
    await db.mahlzeiten.update(tag, { portionen });
    await aendereStand(start, () => ({ loesungen: [] }));
  });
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
  const [profil, mahlzeiten, wochen, artikel] = await Promise.all([db.profil.toArray(), db.mahlzeiten.toArray(), db.wochen.toArray(), db.artikel.toArray()]);
  return JSON.stringify({ format: 1, erstellt: new Date().toISOString(), profil, mahlzeiten, wochen, artikel }, null, 2);
}

export async function loescheAlles() {
  await db.transaction('rw', db.tables, () => Promise.all(db.tables.map((t) => t.clear())));
}
