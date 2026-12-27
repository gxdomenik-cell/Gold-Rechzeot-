import Dexie, { type EntityTable } from 'dexie';
import { APP } from '../config/app';
import type { Mahlzeit, Profil, Tag } from '../domain/typen';
import { ergaenze } from '../domain/kueche';
import type { Loesung } from '../domain/planer';

export interface Wochenstand {
  start: Tag;
  versuch: number;
  /** Zutat → beim Abhaken gekaufte Menge. Wird später mehr gebraucht, ist sie wieder offen. */
  erledigt: Record<string, number>;
  /** Grundvorrat, der gekauft werden muss. */
  fehlt: string[];
  /** Ergebnis der letzten Planung, für Hinweise. */
  loesungen: Loesung[];
  leereTage: Tag[];
  entfernt: string[];
}
export interface EigenerArtikel {
  id: number;
  start: Tag;
  name: string;
  erledigt: boolean;
}

/** Alles bleibt auf diesem Gerät. Gerichte hängen am Datum, nicht an der Woche. */
export const db = new Dexie(APP.datenbank) as Dexie & {
  profil: EntityTable<Profil & { id: 'ich' }, 'id'>;
  mahlzeiten: EntityTable<Mahlzeit, 'tag'>;
  wochen: EntityTable<Wochenstand, 'start'>;
  artikel: EntityTable<EigenerArtikel, 'id'>;
  favoriten: EntityTable<{ rezeptId: string }, 'rezeptId'>;
};
db.version(1).stores({ profil: 'id', mahlzeiten: 'tag', wochen: 'start', artikel: '++id, start' });
db.version(2).stores({ favoriten: 'rezeptId' });
// Früher fragte die App nur nach Herd und Ofen. Der Rest gilt als vorhanden, bis jemand etwas anderes sagt.
db.version(3).stores({}).upgrade((tx) => tx.table<Profil>('profil').toCollection().modify((p) => { p.geraete = ergaenze(p.geraete); }));

export const leererStand = (start: Tag): Wochenstand => ({
  start, versuch: -1, erledigt: {}, fehlt: [], loesungen: [], leereTage: [], entfernt: [],
});
