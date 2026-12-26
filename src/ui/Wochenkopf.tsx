import type { ReactNode } from 'react';
import { plusTage, wochenstart, zeitraum } from '../domain/datum';
import type { Tag, Wochentag } from '../domain/typen';
import { SymbolKnopf } from './bausteine';
import { Schriftzug } from './Logo';
import { Symbol } from './Symbol';

export interface Wochenwahl { start: Tag; heute: Tag; ersterTag: Wochentag; blaettere: (wochen: number) => void }

export function wochenname({ start, heute, ersterTag }: Omit<Wochenwahl, 'blaettere'>): string {
  const diese = wochenstart(heute, ersterTag);
  if (start === diese) return 'Diese Woche';
  if (start === plusTage(diese, 7)) return 'Nächste Woche';
  if (start === plusTage(diese, -7)) return 'Letzte Woche';
  return start > diese ? 'Spätere Woche' : 'Frühere Woche';
}

/** Dunkler Kopf mit Wochenwechsel. `offen` lässt die Rundung weg, wenn darunter noch eine dunkle Leiste folgt. */
export function Wochenkopf({ titel, offen = false, children, ...w }: Wochenwahl & { titel?: string; offen?: boolean; children?: ReactNode }) {
  return (
    <header className={`dunkel bg-wald text-auf-wald ${offen ? '' : 'rounded-b-[2rem]'}`}>
      <div className={`mx-auto max-w-xl px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] ${offen ? '' : 'pb-4'}`}>
        <div className="flex items-center justify-between gap-3">
          <Schriftzug />
          <a href="#/wochen" aria-label="Alle Wochen" className="grid size-[max(44px,min(2.75rem,13vw))] place-items-center rounded-full bg-white/12 active:bg-white/20"><Symbol name="kalender" className="size-[min(1.25rem,6vw)]" /></a>
        </div>
        <div className="mt-3 flex items-center gap-1">
          <div className="min-w-0 flex-1">
            <h1 className="text-[1.75rem] leading-none font-extrabold">{titel ?? wochenname(w)}</h1>
            <p className="mt-1.5 text-[0.9375rem] text-wald-grau">{titel && `${wochenname(w)}, `}{zeitraum(w.start)}</p>
          </div>
          <SymbolKnopf symbol="links" titel="Eine Woche zurück" onClick={() => w.blaettere(-1)} />
          <SymbolKnopf symbol="rechts" titel="Eine Woche vor" onClick={() => w.blaettere(1)} className="-mr-2" />
        </div>
        {children}
      </div>
    </header>
  );
}
