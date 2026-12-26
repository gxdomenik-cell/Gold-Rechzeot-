import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Symbol, type Symbolname } from './Symbol';

const ART = {
  haupt: 'bg-limette text-auf-limette font-bold shadow-karte active:brightness-95',
  zweit: 'bg-flaeche text-tinte font-bold active:brightness-95',
  leise: 'text-tinte underline underline-offset-4 decoration-rand active:bg-linie/50',
} as const;

export function Knopf({ art = 'haupt', symbol, children, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { art?: keyof typeof ART; symbol?: Symbolname }) {
  return (
    <button type="button" className={`inline-flex min-h-13 items-center justify-center gap-2 wrap-break-word rounded-full px-5 py-2.5 text-center transition disabled:opacity-50 ${ART[art]} ${className}`} {...rest}>
      {symbol && <Symbol name={symbol} className="size-5" />}
      {children}
    </button>
  );
}

export const SymbolKnopf = ({ symbol, titel, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { symbol: Symbolname; titel: string }) => (
  <button type="button" aria-label={titel} className={`grid size-[max(44px,min(2.75rem,13vw))] shrink-0 place-items-center rounded-full transition active:bg-linie/60 disabled:opacity-30 ${className}`} {...rest}>
    <Symbol name={symbol} className="size-[min(1.5rem,7vw)]" />
  </button>
);

const Marke = ({ className = '' }: { className?: string }) => (
  <span className={`grid size-6 shrink-0 place-items-center rounded-full ${className}`}><Symbol name="haken" className="size-4 stroke-3" /></span>
);

/** Auswahl als Karte, einzeln oder mehrfach. */
export function Wahl({ an, onClick, titel, text, bild, className = '' }: { an: boolean; onClick: () => void; titel: string; text?: string; bild?: ReactNode; className?: string }) {
  return (
    <button
      type="button" aria-pressed={an} onClick={onClick}
      className={`flex min-h-15 items-center gap-3 rounded-2xl bg-blatt px-4 py-3 text-left text-tinte shadow-karte ring-inset transition ${an ? 'ring-2 ring-tinte' : 'ring-1 ring-linie'} ${className}`}
    >
      {bild}
      <span className="min-w-0 flex-1">
        <span className="block font-bold leading-tight">{titel}</span>
        {text && <span className="mt-0.5 block text-[0.9375rem] leading-snug text-grau">{text}</span>}
      </span>
      {an && <Marke className="bg-wahl text-marke" />}
    </button>
  );
}

/** Auswahl als Pille, für mehrere Antworten nebeneinander. */
export const Pille = ({ an, onClick, zeichen, children }: { an: boolean; onClick: () => void; zeichen?: string; children: string }) => (
  <button
    type="button" aria-pressed={an} onClick={onClick}
    className={`inline-flex min-h-12 items-center gap-2 rounded-full py-2 pr-4.5 text-left font-semibold transition ${zeichen || an ? 'pl-3' : 'pl-4.5'} ${an ? 'bg-wahl text-auf-wahl' : 'bg-blatt shadow-karte ring-1 ring-linie ring-inset'}`}
  >
    {an ? <Marke className="bg-marke text-auf-marke" /> : zeichen && <span aria-hidden className="grid size-6 place-items-center text-lg leading-none">{zeichen}</span>}
    {children}
  </button>
);

export function Zaehler({ wert, min, max, schritt = 1, onChange, name, anzeige, titel, symbol }: {
  wert: number; min: number; max: number; schritt?: number; onChange: (n: number) => void; name: string; anzeige: string; titel: string; symbol?: Symbolname;
}) {
  const knopf = (n: number, wort: string, zeichen: Symbolname, aus: boolean) => (
    <button type="button" aria-label={`${name}: ${wort}`} disabled={aus} onClick={() => onChange(Math.min(max, Math.max(min, n)))} className="grid size-11 place-items-center rounded-xl bg-flaeche text-tinte transition active:brightness-90 disabled:opacity-40">
      <Symbol name={zeichen} className="size-5" />
    </button>
  );
  return (
    <div role="group" aria-label={name} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-3xl bg-blatt p-3.5 shadow-karte">
      {symbol && <span className="grid size-11 place-items-center rounded-xl bg-limette text-auf-limette"><Symbol name={symbol} /></span>}
      <span aria-hidden className="min-w-0 flex-1 font-bold">{titel}</span>
      <span className="flex items-center gap-1">
        {knopf(wert - schritt, 'weniger', 'minus', wert <= min)}
        <output aria-live="polite" className="min-w-9 text-center text-xl font-extrabold tabular-nums">{anzeige}</output>
        {knopf(wert + schritt, 'mehr', 'plus', wert >= max)}
      </span>
    </div>
  );
}

/** Fortschritt in Abschnitten, z. B. in der Einrichtung und beim Kochen. */
export const Etappen = ({ nr, von }: { nr: number; von: number }) => (
  <span aria-hidden className={`flex min-w-0 flex-1 ${von > 12 ? 'gap-0.5' : 'gap-1.5'}`}>
    {Array.from({ length: von }, (_, i) => <span key={i} className={`h-1.5 min-w-0 flex-1 rounded-full transition-colors ${i < nr ? 'bg-kraut' : 'bg-flaeche'}`} />)}
  </span>
);

/** Kleine Merkmale eines Gerichts. Auf der Rezeptseite ist das erste hervorgehoben. */
export const Merkmale = ({ liste, gross = false }: { liste: string[]; gross?: boolean }) => liste.map((m, i) => (
  <span key={m} className={`rounded-full font-semibold whitespace-nowrap ${gross ? 'px-3 py-1 text-[0.9375rem]' : 'px-2 py-0.5 text-[0.8125rem]'} ${gross ? (i === 0 ? 'bg-limette text-auf-limette' : 'bg-blatt ring-1 ring-linie ring-inset') : 'bg-limette-hell'}`}>{m}</span>
));

const HINWEIS = { info: 'bg-limette-hell', achtung: 'bg-senf-hell', fehler: 'bg-tomate-hell' } as const;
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
      className="blatt-auf m-0 mx-auto mt-auto max-h-[85dvh] w-full max-w-xl overflow-y-auto rounded-t-[2rem] bg-blatt p-0 text-tinte"
    >
      {offen && (
        <div className="px-5 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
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
    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-flaeche"><Symbol name={symbol} className="size-5" /></span>
    <span className="min-w-0">
      <span className="block font-semibold">{titel}</span>
      {text && <span className="block text-[0.9375rem] leading-snug text-grau">{text}</span>}
    </span>
  </button>
);

/** Link, der wie ein Knopf aussieht. */
export const Knopflink = ({ href, art = 'haupt', symbol, children, className = '' }: { href: string; art?: 'haupt' | 'zweit'; symbol?: Symbolname; children: ReactNode; className?: string }) => (
  <a href={href} className={`inline-flex min-h-13 items-center justify-center gap-2 wrap-break-word rounded-full px-5 py-2.5 text-center transition ${ART[art]} ${className}`}>
    {symbol && <Symbol name={symbol} className="size-5" />}{children}
  </a>
);

/** Kurze Rückmeldung unten über den Knöpfen, auf Wunsch mit Rückweg. */
export const Meldung = ({ text, knopf, onClick, disabled }: { text: string; knopf?: string; onClick?: () => void; disabled?: boolean }) => (
  <div role="status" className="leiste neu fixed inset-x-3 bottom-[calc(var(--nav)+var(--knopf)+1.75rem+env(safe-area-inset-bottom))] z-30 mx-auto flex min-h-13 max-w-xl items-center justify-between gap-3 rounded-full bg-tinte py-1 pr-1 pl-5 text-papier shadow-hoch">
    <span className="font-semibold">{text}</span>
    {knopf && <button type="button" disabled={disabled} onClick={onClick} className="min-h-11 rounded-full px-4 font-bold underline underline-offset-4">{knopf}</button>}
  </div>
);
