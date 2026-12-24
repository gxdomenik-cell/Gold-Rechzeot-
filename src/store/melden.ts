import { useSyncExternalStore } from 'react';

let gescheitert = false;
const hoerer = new Set<() => void>();
const setze = (wert: boolean) => {
  gescheitert = wert;
  hoerer.forEach((f) => f());
};

/** Führt eine kleine Änderung aus. Scheitert das Speichern, sagt die App es, statt so zu tun, als wäre alles gut. */
export function speichere(aktion: Promise<unknown>, danach?: () => void) {
  aktion.then(() => {
    if (gescheitert) setze(false);
    danach?.();
  }, (e: unknown) => {
    console.error(e);
    setze(true);
  });
}
export const useGescheitert = () =>
  useSyncExternalStore((f) => {
    hoerer.add(f);
    return () => hoerer.delete(f);
  }, () => gescheitert);
export const verstanden = () => setze(false);
