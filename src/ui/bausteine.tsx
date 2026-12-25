import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Symbol, type Symbolname } from './Symbol';

const ART = {
  haupt: 'bg-kraut text-auf-kraut font-bold active:brightness-90',
  zweit: 'bg-kraut-hell text-tinte font-bold active:brightness-95',
  leise: 'text-tinte underline underline-offset-4 decoration-rand active:bg-linie/50',
} as const;

export function Knopf({ art = 'haupt', symbol, children, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { art?: keyof typeof ART; symbol?: Symbolname }) {
  return (
    <button type="button" className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-center transition disabled:opacity-50 ${ART[art]} ${className}`} {...rest}>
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
      className={`flex min-h-12 items-center gap-2 rounded-2xl border-2 px-3.5 py-2 text-left transition ${an ? 'border-kraut bg-kraut-hell text-tinte' : 'border-linie bg-blatt text-tinte'} ${className}`}
    >
      <span className="min-w-0">
        <span className="block font-semibold leading-tight">{titel}</span>
        {text && <span className="block text-[0.9375rem] leading-snug text-grau">{text}</span>}
      </span>
      {an && <Symbol name="haken" className="ml-auto size-5 text-kraut" />}
    </button>
  );
}

export function Zaehler({ wert, min, max, schritt = 1, onChange, name, anzeige }: {
  wert: number; min: number; max: number; schritt?: number; onChange: (n: number) => void; name: string; anzeige: string;
}) {
  const setze = (n: number) => onChange(Math.min(max, Math.max(min, n)));
  return (
    <div role="group" aria-label={name} className="flex items-center justify-between gap-2 rounded-full bg-blatt p-1.5 shadow-karte">
      <button type="button" aria-label={`${name}: weniger`} disabled={wert <= min} onClick={() => setze(wert - schritt)} className="grid size-12 place-items-center rounded-full bg-kraut-hell text-tinte transition active:brightness-90 disabled:opacity-40">
        <Symbol name="minus" />
      </button>
      <output aria-live="polite" className="font-titel text-2xl font-bold tabular-nums">{anzeige}</output>
      <button type="button" aria-label={`${name}: mehr`} disabled={wert >= max} onClick={() => setze(wert + schritt)} className="grid size-12 place-items-center rounded-full bg-kraut-hell text-tinte transition active:brightness-90 disabled:opacity-40">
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

/** Link, der wie ein Knopf aussieht. */
export const Knopflink = ({ href, art = 'haupt', symbol, children, className = '' }: { href: string; art?: 'haupt' | 'zweit'; symbol?: Symbolname; children: ReactNode; className?: string }) => (
  <a href={href} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-center transition ${ART[art]} ${className}`}>
    {symbol && <Symbol name={symbol} className="size-5" />}{children}
  </a>
);

/** Kurze Rückmeldung mit Rückweg, unten über der Navigation. */
export const Meldung = ({ text, knopf, onClick, disabled }: { text: string; knopf: string; onClick: () => void; disabled?: boolean }) => (
  <div role="status" className="leiste neu fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-10 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-full bg-tinte py-1 pr-1 pl-5 text-papier shadow-lg">
    <span className="font-semibold">{text}</span>
    <button type="button" disabled={disabled} onClick={onClick} className="min-h-11 rounded-full px-4 font-bold underline underline-offset-4">{knopf}</button>
  </div>
);
