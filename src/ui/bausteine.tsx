import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Symbol, type Symbolname } from './Symbol';

const ART = {
  haupt: 'bg-tomate text-auf-tomate font-bold active:brightness-90',
  zweit: 'border-2 border-tinte text-tinte font-bold active:bg-linie/50',
  leise: 'text-tinte underline underline-offset-4 decoration-rand active:bg-linie/50',
} as const;

export function Knopf({ art = 'haupt', symbol, children, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { art?: keyof typeof ART; symbol?: Symbolname }) {
  return (
    <button type="button" className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-center transition disabled:opacity-50 ${ART[art]} ${className}`} {...rest}>
      {symbol && <Symbol name={symbol} className="size-5" />}
      {children}
    </button>
  );
}

export const SymbolKnopf = ({ symbol, titel, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { symbol: Symbolname; titel: string }) => (
  <button type="button" aria-label={titel} className={`grid size-11 shrink-0 place-items-center rounded-full transition active:bg-linie/60 disabled:opacity-30 ${className}`} {...rest}>
    <Symbol name={symbol} />
  </button>
);

/** Auswahlknopf, einzeln oder mehrfach. */
export function Wahl({ an, onClick, titel, text, className = '' }: { an: boolean; onClick: () => void; titel: string; text?: string; className?: string }) {
  return (
    <button
      type="button" aria-pressed={an} onClick={onClick}
      className={`flex min-h-12 items-center gap-2 rounded-xl border-2 px-3.5 py-2 text-left transition ${an ? 'border-kraut bg-kraut text-auf-kraut' : 'border-rand/60 bg-blatt text-tinte'} ${className}`}
    >
      <span className="min-w-0">
        <span className="block font-semibold leading-tight">{titel}</span>
        {text && <span className={`block text-[0.9375rem] leading-snug ${an ? '' : 'text-grau'}`}>{text}</span>}
      </span>
      {an && <Symbol name="haken" className="ml-auto size-5" />}
    </button>
  );
}

export function Zaehler({ wert, min, max, schritt = 1, onChange, name, anzeige }: {
  wert: number; min: number; max: number; schritt?: number; onChange: (n: number) => void; name: string; anzeige: string;
}) {
  const setze = (n: number) => onChange(Math.min(max, Math.max(min, n)));
  return (
    <div role="group" aria-label={name} className="flex items-center justify-between gap-2 rounded-2xl border-2 border-rand/60 bg-blatt p-1.5">
      <button type="button" aria-label={`${name}: weniger`} disabled={wert <= min} onClick={() => setze(wert - schritt)} className="grid size-12 place-items-center rounded-xl bg-kraut-hell text-tinte transition active:brightness-90 disabled:opacity-40">
        <Symbol name="minus" />
      </button>
      <output aria-live="polite" className="font-titel text-2xl font-bold tabular-nums">{anzeige}</output>
      <button type="button" aria-label={`${name}: mehr`} disabled={wert >= max} onClick={() => setze(wert + schritt)} className="grid size-12 place-items-center rounded-xl bg-kraut-hell text-tinte transition active:brightness-90 disabled:opacity-40">
        <Symbol name="plus" />
      </button>
    </div>
  );
}

const HINWEIS = { info: 'bg-kraut-hell', achtung: 'bg-senf-hell', fehler: 'bg-tomate-hell' } as const;
export const Hinweis = ({ art = 'info', titel, children, role }: { art?: keyof typeof HINWEIS; titel?: string; children?: ReactNode; role?: 'alert' | 'status' }) => (
  <div role={role} className={`flex gap-3 rounded-2xl p-4 ${HINWEIS[art]}`}>
    <Symbol name={art === 'info' ? 'info' : 'achtung'} className="mt-0.5 size-5" />
    <div className="min-w-0 flex-1 space-y-2">
      {titel && <p className="font-bold leading-snug">{titel}</p>}
      {children}
    </div>
  </div>
);

/** Fenster von unten. Das <dialog>-Element kümmert sich um Fokus und Zurück-Taste. */
export function Blatt({ titel, offen, onZu, children }: { titel: string; offen: boolean; onZu: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (offen && !d.open) d.showModal();
    if (!offen && d.open) d.close();
  }, [offen]);
  return (
    <dialog
      ref={ref} aria-labelledby={id} onClose={onZu} onClick={(e) => e.target === ref.current && onZu()}
      className="blatt-auf m-0 mx-auto mt-auto max-h-[85dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-blatt p-0 text-tinte"
    >
      {offen && (
        <div className="px-5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <div className="mb-3 flex items-start justify-between gap-3">
            <h2 id={id} className="pt-1.5 text-xl font-bold leading-tight text-wrap">{titel}</h2>
            <SymbolKnopf symbol="zu" titel="Schließen" onClick={onZu} className="-mr-2" />
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

export const Zeile = ({ symbol, titel, text, onClick }: { symbol: Symbolname; titel: string; text?: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center gap-4 border-t border-linie py-2 text-left first:border-t-0 active:bg-linie/40">
    <Symbol name={symbol} />
    <span className="min-w-0">
      <span className="block font-semibold">{titel}</span>
      {text && <span className="block text-[0.9375rem] leading-snug text-grau">{text}</span>}
    </span>
  </button>
);
