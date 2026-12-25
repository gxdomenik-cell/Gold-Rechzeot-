import { plusTage, wochenstart, zeitraum } from '../domain/datum';
import type { Tag, Wochentag } from '../domain/typen';
import { SymbolKnopf } from './bausteine';

export interface Wochenwahl { start: Tag; heute: Tag; ersterTag: Wochentag; blaettere: (wochen: number) => void }

export function wochenname({ start, heute, ersterTag }: Omit<Wochenwahl, 'blaettere'>): string {
  const diese = wochenstart(heute, ersterTag);
  if (start === diese) return 'Diese Woche';
  if (start === plusTage(diese, 7)) return 'Nächste Woche';
  if (start === plusTage(diese, -7)) return 'Letzte Woche';
  return start > diese ? 'Spätere Woche' : 'Frühere Woche';
}

export function Wochenkopf({ titel, ...w }: Wochenwahl & { titel?: string }) {
  return (
    <header className="flex items-center gap-1 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-3">
      <div className="min-w-0 flex-1">
        <h1 className="text-[2rem] font-extrabold leading-none tracking-tight">{titel ?? wochenname(w)}</h1>
        <p className="mt-1.5 text-grau">{titel && `${wochenname(w)}, `}{zeitraum(w.start)}</p>
      </div>
      <SymbolKnopf symbol="links" titel="Eine Woche zurück" onClick={() => w.blaettere(-1)} />
      <SymbolKnopf symbol="rechts" titel="Eine Woche vor" onClick={() => w.blaettere(1)} />
    </header>
  );
}
