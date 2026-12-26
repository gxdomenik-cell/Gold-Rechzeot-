import type { Tag, Wochentag } from './typen';

/** Rechnet mit Mittag UTC, damit die Zeitumstellung nie einen Tag verschiebt. */
const alsDatum = (tag: Tag): Date => new Date(`${tag}T12:00:00Z`);
const alsTag = (d: Date): Tag => d.toISOString().slice(0, 10);

export function heute(jetzt = new Date()): Tag {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${jetzt.getFullYear()}-${p(jetzt.getMonth() + 1)}-${p(jetzt.getDate())}`;
}

export function plusTage(tag: Tag, n: number): Tag {
  const d = alsDatum(tag);
  d.setUTCDate(d.getUTCDate() + n);
  return alsTag(d);
}

export const wochentag = (tag: Tag): Wochentag => alsDatum(tag).getUTCDay() as Wochentag;

export function wochenstart(tag: Tag, ersterTag: Wochentag): Tag {
  return plusTage(tag, -((wochentag(tag) - ersterTag + 7) % 7));
}

export const wochentage = (start: Tag): Tag[] => Array.from({ length: 7 }, (_, i) => plusTage(start, i));

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('de-DE', { ...o, timeZone: 'UTC' });
const LANG = fmt({ weekday: 'long' });
const TAGMONAT = fmt({ day: 'numeric', month: 'long' });
const KURZ = fmt({ day: 'numeric', month: 'short' });
const VOLL = fmt({ day: '2-digit', month: '2-digit', year: 'numeric' });

export const tagLang = (t: Tag) => LANG.format(alsDatum(t));
export const tagKurz = (t: Tag) => tagLang(t).slice(0, 2);
export const tagUndMonat = (t: Tag) => TAGMONAT.format(alsDatum(t));
export const tagUndMonatKurz = (t: Tag) => KURZ.format(alsDatum(t));
export const datumVoll = (t: Tag) => VOLL.format(alsDatum(t));
export const tagImMonat = (t: Tag) => String(alsDatum(t).getUTCDate());

export function zeitraum(start: Tag): string {
  return `${KURZ.format(alsDatum(start))} bis ${KURZ.format(alsDatum(plusTage(start, 6)))}`;
}

export const WOCHENTAGE: { nr: Wochentag; kurz: string; lang: string }[] = [
  { nr: 1, kurz: 'Mo', lang: 'Montag' }, { nr: 2, kurz: 'Di', lang: 'Dienstag' }, { nr: 3, kurz: 'Mi', lang: 'Mittwoch' },
  { nr: 4, kurz: 'Do', lang: 'Donnerstag' }, { nr: 5, kurz: 'Fr', lang: 'Freitag' }, { nr: 6, kurz: 'Sa', lang: 'Samstag' },
  { nr: 0, kurz: 'So', lang: 'Sonntag' },
];
