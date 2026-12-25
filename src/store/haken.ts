import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { heute, plusTage, wochenstart, wochentag, wochentage } from '../domain/datum';
import type { Profil, Tag } from '../domain/typen';

/** Heutiges Datum. Springt weiter, wenn die App nach Mitternacht wieder geöffnet wird. */
export function useHeute(): Tag {
  const [tag, setTag] = useState(() => heute());
  useEffect(() => {
    const pruefe = () => setTag(heute());
    const uhr = setInterval(pruefe, 60_000);
    document.addEventListener('visibilitychange', pruefe);
    return () => {
      clearInterval(uhr);
      document.removeEventListener('visibilitychange', pruefe);
    };
  }, []);
  return tag;
}

const lausche = (f: () => void) => {
  addEventListener('hashchange', f);
  return () => removeEventListener('hashchange', f);
};
/** Adresse nach dem #, z. B. `#/rezepte/abc` → ['rezepte', 'abc']. */
export function useWeg(): string[] {
  const hash = useSyncExternalStore(lausche, () => location.hash);
  return hash.replace(/^#\/?/, '').split('/').filter(Boolean).map((teil) => {
    try {
      return decodeURIComponent(teil);
    } catch {
      return '';
    }
  });
}
export const gehe = (weg: string) => { location.hash = `/${weg}`; };
export const zurueck = () => { if (history.length > 1) history.back(); else gehe('woche'); };

/** Woche, mit der die App startet: die laufende, oder die nächste, wenn kein Kochtag mehr übrig ist. */
export function startwoche(profil: Pick<Profil, 'ersterTag' | 'kochtage'>, tag: Tag): Tag {
  const start = wochenstart(tag, profil.ersterTag);
  const uebrig = wochentage(start).some((t) => t >= tag && profil.kochtage.includes(wochentag(t)));
  return uebrig || profil.kochtage.length === 0 ? start : plusTage(start, 7);
}

/** Führt eine Aktion aus und meldet Speicherfehler, statt sie zu verschlucken. */
export function useAktion() {
  const [fehler, setFehler] = useState(false);
  const [laeuft, setLaeuft] = useState(false);
  const tu = useCallback(async (aktion: () => Promise<unknown>) => {
    setLaeuft(true);
    setFehler(false);
    try {
      await aktion();
      return true;
    } catch (e) {
      console.error(e);
      setFehler(true);
      return false;
    } finally {
      setLaeuft(false);
    }
  }, []);
  return { tu, fehler, laeuft };
}

export const useOnline = () =>
  useSyncExternalStore((f) => {
    addEventListener('online', f);
    addEventListener('offline', f);
    return () => {
      removeEventListener('online', f);
      removeEventListener('offline', f);
    };
  }, () => navigator.onLine);
