import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { KATALOG } from '../data/katalog';
import { plusTage, wochenstart, wochentag, wochentage, zeitraum } from '../domain/datum';
import { passt } from '../domain/filter';
import type { Mahlzeit, Profil, Tag } from '../domain/typen';
import { alleMahlzeiten, plane } from '../store/aktionen';
import { useAktion, zurueck } from '../store/haken';
import { Hinweis, Knopf, SymbolKnopf } from '../ui/bausteine';
import { Bildkachel } from '../ui/GerichtBild';
import { Symbol } from '../ui/Symbol';
import { wochenname } from '../ui/Wochenkopf';

const BILDER = 4;

/** Übersicht: was kommt, was war. */
export function Wochen({ profil, heute, onWoche }: { profil: Profil; heute: Tag; onWoche: (start: Tag) => void }) {
  const gerichte = useLiveQuery(alleMahlzeiten);
  const { tu, fehler, laeuft } = useAktion();
  const nichtsPasst = useMemo(() => ![...KATALOG.rezepte.values()].some((r) => r.planbar && passt(r, profil, KATALOG)), [profil]);
  const { ersterTag } = profil;
  const diese = wochenstart(heute, ersterTag);
  const wochen = new Map<Tag, Mahlzeit[]>();
  for (const m of gerichte ?? []) {
    const start = wochenstart(m.tag, ersterTag);
    wochen.set(start, [...(wochen.get(start) ?? []), m]);
  }
  const kannPlanen = (start: Tag) => !nichtsPasst && wochentage(start).some((t) => t >= heute && profil.kochtage.includes(wochentag(t)));
  const kommende = [...new Set([diese, plusTage(diese, 7), plusTage(diese, 14), ...[...wochen.keys()].filter((s) => s > diese)])].sort();
  const fruehere = [...wochen.keys()].filter((s) => s < diese).sort().reverse();

  const karte = (start: Tag) => {
    const liste = wochen.get(start) ?? [];
    const name = wochenname({ start, heute, ersterTag });
    // „Frühere Woche“ sagt nichts, dort steht nur das Datum.
    const eigen = /^(Diese|Nächste|Letzte)/.test(name);
    const kopf = (
      <span className="min-w-0 flex-[1_1_8rem]">
        <span className="block text-lg leading-tight font-bold tracking-tight">{eigen ? name : zeitraum(start)}</span>
        <span className="mt-0.5 block text-[0.9375rem] text-grau">{eigen && zeitraum(start)}{eigen && ', '}{liste.length === 0 ? 'noch leer' : liste.length === 1 ? '1 Gericht' : `${liste.length} Gerichte`}</span>
      </span>
    );
    if (liste.length === 0) {
      return (
        <li key={start} className="flex flex-wrap items-center gap-3 rounded-3xl border-2 border-dashed border-rand/35 p-4">
          {kopf}
          {kannPlanen(start)
            ? <Knopf disabled={laeuft} aria-label={`${eigen ? name : zeitraum(start)} planen`} onClick={() => void tu(() => plane(start)).then((ok) => ok && onWoche(start))}>Planen</Knopf>
            : <Knopf art="zweit" onClick={() => onWoche(start)}>Öffnen</Knopf>}
        </li>
      );
    }
    return (
      <li key={start}>
        <button type="button" onClick={() => onWoche(start)} className="w-full rounded-3xl bg-blatt p-4 text-left shadow-karte active:brightness-95">
          <span className="flex items-center gap-2">{kopf}<Symbol name="rechts" className="size-5 text-grau" /></span>
          <span aria-hidden className="mt-3 grid grid-cols-5 gap-2">
            {liste.slice(0, liste.length > BILDER + 1 ? BILDER : BILDER + 1).map((m) => <Bildkachel key={m.tag} rezept={KATALOG.rezepte.get(m.rezeptId)!} className="aspect-square rounded-xl" />)}
            {liste.length > BILDER + 1 && <span className="grid aspect-square place-items-center rounded-xl bg-flaeche font-bold">+{liste.length - BILDER}</span>}
          </span>
        </button>
      </li>
    );
  };
  return (
    <main className="mx-auto max-w-xl px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-32">
      <div className="flex items-center gap-3">
        <SymbolKnopf symbol="links" titel="Zurück" onClick={zurueck} className="bg-blatt shadow-karte" />
        <h1 className="text-[1.75rem] leading-none font-extrabold">Alle Wochen</h1>
      </div>
      {fehler && <div className="mt-4"><Hinweis art="fehler" role="alert" titel="Das hat nicht geklappt."><p>Versuch es noch einmal.</p></Hinweis></div>}
      {gerichte && (
        <>
          <h2 className="mt-6 px-1 font-bold text-grau">Als Nächstes</h2>
          <ul className="mt-2 grid gap-3">{kommende.map(karte)}</ul>
          {fruehere.length > 0 && <><h2 className="mt-7 px-1 font-bold text-grau">Schon gegessen</h2><ul className="mt-2 grid gap-3">{fruehere.map(karte)}</ul></>}
        </>
      )}
    </main>
  );
}
