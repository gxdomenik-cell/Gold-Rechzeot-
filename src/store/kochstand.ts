import { APP } from '../config/app';

/** Schritt und Timer beim Kochen. Bleibt erhalten, wenn man den Kochmodus kurz verlässt oder das Handy die App beendet. */
export interface Kochstand { nr: number; timer: { ende: number; schritt: number } | null }

const SCHLUESSEL = `${APP.datenbank}-kochen`;
const GILT_MS = 6 * 3_600_000;
type Alle = Record<string, Kochstand & { am: number }>;
let imSpeicher: Alle = {};

function lies(): Alle {
  try {
    imSpeicher = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? '{}') as Alle;
  } catch { /* Speichern ist gesperrt: Dann gilt, was seit dem Start gemerkt wurde. */ }
  return Object.fromEntries(Object.entries(imSpeicher).filter(([, s]) => Date.now() - s.am < GILT_MS));
}
export const ladeKochstand = (rezeptId: string): Kochstand => lies()[rezeptId] ?? { nr: 0, timer: null };
export function merkeKochstand(rezeptId: string, stand: Kochstand | null) {
  const uebrige = Object.fromEntries(Object.entries(lies()).filter(([id]) => id !== rezeptId));
  imSpeicher = stand && (stand.nr > 0 || stand.timer) ? { ...uebrige, [rezeptId]: { ...stand, am: Date.now() } } : uebrige;
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(imSpeicher)); } catch { /* siehe oben */ }
}
export function vergissKochstaende() {
  imSpeicher = {};
  try { localStorage.removeItem(SCHLUESSEL); } catch { /* siehe oben */ }
}
