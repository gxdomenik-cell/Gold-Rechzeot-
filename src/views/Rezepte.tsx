import { useMemo, useState } from 'react';
import { KATALOG } from '../data/katalog';
import { einkaufsliste } from '../domain/einkauf';
import { allergeneImRezept, ausschluesse, ernaehrungsform } from '../domain/filter';
import { rezeptmenge, schrittText, summe } from '../domain/format';
import { ALLERGEN, formText, GERAET, kochhinweise, resthinweis } from '../domain/texte';
import type { Profil, Rezept } from '../domain/typen';
import { Hinweis, Knopf, SymbolKnopf, Zaehler } from '../ui/bausteine';
import { GerichtBild } from '../ui/GerichtBild';
import { Symbol } from '../ui/Symbol';
import { grundText } from '../ui/Konflikte';

const FILTER = {
  passend: 'Passt zu mir', schnell: 'Bis 25 Minuten', vegetarisch: 'Vegetarisch', vegan: 'Vegan',
} as const;
type Filter = keyof typeof FILTER;

// Bleibt erhalten, wenn man aus einem Rezept zurückkommt.
let gemerkt: { suche: string; an: Filter[] } = { suche: '', an: ['passend'] };

const klein = (s: string) => s.toLocaleLowerCase('de');
const suchtext = new Map([...KATALOG.rezepte.values()].map((r) => [
  r.id, klein([r.titel, r.kurz, ...r.zutaten.flatMap(({ id }) => [KATALOG.zutaten.get(id)?.name ?? '', ...(KATALOG.zutaten.get(id)?.synonyme ?? [])])].join(' ')),
]));

export function Rezeptliste({ profil }: { profil: Profil }) {
  const [{ suche, an }, setStand] = useState(gemerkt);
  const setze = (neu: typeof gemerkt) => {
    gemerkt = neu;
    setStand(neu);
  };
  const treffer = useMemo(() => {
    const worte = klein(suche).split(/\s+/).filter(Boolean);
    return [...KATALOG.rezepte.values()].filter((r) => {
      const form = ernaehrungsform(r, KATALOG);
      return worte.every((w) => suchtext.get(r.id)!.includes(w)) &&
        (!an.includes('passend') || ausschluesse(r, profil, KATALOG).length === 0) &&
        (!an.includes('schnell') || r.zeit.gesamt <= 25) &&
        (!an.includes('vegetarisch') || form === 'vegetarisch' || form === 'vegan') &&
        (!an.includes('vegan') || form === 'vegan');
    });
  }, [suche, an, profil]);

  return (
    <main className="mx-auto max-w-xl px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-28">
      <h1 className="text-[1.75rem] font-extrabold leading-tight">Rezepte</h1>
      <label className="mt-3 flex min-h-12 items-center gap-2 rounded-xl border-2 border-rand/60 bg-blatt px-3 focus-within:border-kraut">
        <Symbol name="suche" className="size-5 text-grau" />
        <span className="sr-only">Rezepte suchen</span>
        <input type="search" value={suche} onChange={(e) => setze({ suche: e.target.value, an })} placeholder="Gericht oder Zutat" className="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-grau" />
      </label>
      <div role="group" aria-label="Filter" className="mt-3 flex flex-wrap gap-2">
        {(Object.keys(FILTER) as Filter[]).map((f) => {
          const aktiv = an.includes(f);
          return (
            <button
              key={f} type="button" aria-pressed={aktiv} onClick={() => setze({ suche, an: aktiv ? an.filter((x) => x !== f) : [...an, f] })}
              className={`min-h-11 rounded-full border-2 px-4 text-[0.9375rem] font-semibold transition ${aktiv ? 'border-kraut bg-kraut text-auf-kraut' : 'border-rand/60 bg-blatt'}`}
            >
              {FILTER[f]}
            </button>
          );
        })}
      </div>
      <p role="status" className="mt-4 text-grau">{treffer.length === 1 ? '1 Gericht' : `${treffer.length} Gerichte`}</p>
      {treffer.length === 0 ? (
        <div className="mt-4 rounded-2xl bg-blatt p-6 text-center">
          <p className="text-lg">Dazu gibt es noch kein Gericht.</p>
          <Knopf art="zweit" className="mt-3" onClick={() => setze({ suche: '', an: [] })}>Alle zeigen</Knopf>
        </div>
      ) : (
        <ul className="mt-2 overflow-hidden rounded-2xl bg-blatt">
          {treffer.map((r) => {
            const grund = ausschluesse(r, profil, KATALOG)[0];
            return (
              <li key={r.id} className="border-t border-linie first:border-t-0">
                <a href={`#/rezepte/${r.id}`} className="flex items-center gap-4 p-3 active:bg-linie/40">
                  <GerichtBild rezept={r} className="size-20 shrink-0" />
                  <span className="min-w-0">
                    <span className="block font-titel text-lg leading-tight font-bold">{r.titel}</span>
                    <span className="mt-1 block text-[0.9375rem] text-grau">{r.zeit.gesamt} Min., {formText(r, KATALOG)}</span>
                    {grund && <span className="mt-1 block text-[0.9375rem] leading-snug font-semibold text-tomate">Passt nicht: {grundText(grund)}</span>}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

export function Rezeptseite({ rezept, profil, portionenStart }: { rezept: Rezept; profil: Profil; portionenStart: number }) {
  const [portionen, setPortionen] = useState(portionenStart);
  const faktor = portionen / rezept.portionen;
  const gruende = ausschluesse(rezept, profil, KATALOG);
  const allergene = allergeneImRezept(rezept, KATALOG);
  const einkauf = einkaufsliste([{ tag: '2026-01-01', rezeptId: rezept.id, portionen, fest: false }], KATALOG);
  const hinweise = kochhinweise(rezept, KATALOG);
  const zutaten = rezept.zutaten.map((rz) => ({ rz, zutat: KATALOG.zutaten.get(rz.id)! }));
  const block = (liste: typeof zutaten) => (
    <ul className="mt-2">
      {liste.map(({ rz, zutat }) => {
        const t = rezeptmenge(rz, zutat, faktor);
        return (
          <li key={rz.id} className="flex justify-between gap-4 border-t border-linie py-2 first:border-t-0">
            <span><span className="font-semibold">{t.name}</span>{rz.form && <span className="text-grau">, {rz.form}</span>}</span>
            <span className="shrink-0 text-right tabular-nums">{t.menge}</span>
          </li>
        );
      })}
    </ul>
  );

  return (
    <main className="mx-auto max-w-xl px-5 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-32">
      <SymbolKnopf symbol="links" titel="Zurück" onClick={() => (history.length > 1 ? history.back() : (location.hash = '/rezepte'))} className="-ml-3" />
      <GerichtBild rezept={rezept} className="mx-auto size-56" />
      <h1 className="mt-4 text-3xl font-extrabold leading-[1.1]">{rezept.titel}</h1>
      <p className="mt-2 text-lg">{rezept.kurz}</p>
      <p className="mt-2 flex items-start gap-2 text-grau">
        <Symbol name="uhr" className="mt-0.5 size-5" />
        {rezept.zeit.gesamt} Minuten, davon {rezept.zeit.aktiv} aktiv. {formText(rezept, KATALOG).replace(/^./, (c) => c.toUpperCase())}. Du brauchst: {rezept.geraete.map((g) => (Array.isArray(g) ? g : [g]).map((x) => GERAET[x]).join(' oder ')).join(', ')}.
      </p>
      {gruende.length > 0 && (
        <div className="mt-4">
          <Hinweis art="fehler" titel="Dieses Gericht passt nicht zu deinen Angaben.">
            <ul>{gruende.map((g, i) => <li key={i}>Es {grundText(g)}.</li>)}</ul>
          </Hinweis>
        </div>
      )}

      <h2 className="mt-8 text-2xl font-bold">Zutaten</h2>
      <div className="mt-3">
        <Zaehler name="Portionen" wert={portionen} min={1} max={12} onChange={setPortionen} anzeige={portionen === 1 ? '1 Portion' : `${portionen} Portionen`} />
      </div>
      {block(zutaten.filter((x) => !x.zutat.grundvorrat))}
      <h3 className="mt-5 text-lg font-bold">Aus dem Schrank</h3>
      {block(zutaten.filter((x) => x.zutat.grundvorrat))}
      <p className="mt-3 text-[0.9375rem] text-grau">Kaufst du nur für dieses Gericht ein, zahlst du {summe(einkauf.summe, einkauf.geschaetzt)} für ganze Packungen (geschätzt), ohne Zutaten aus dem Schrank.</p>

      <h2 className="mt-8 text-2xl font-bold">So geht’s</h2>
      <ol className="mt-3 space-y-5">
        {rezept.schritte.map((s, i) => (
          <li key={i} className="grid grid-cols-[2.25rem_1fr] gap-2">
            <span aria-hidden className="font-titel text-2xl leading-none font-extrabold text-tomate">{i + 1}</span>
            <p className="text-lg">{schrittText(s.text, faktor)}{s.timerMin && <span className="mt-1 flex items-center gap-1.5 text-base text-grau"><Symbol name="uhr" className="size-4" />etwa {s.timerMin} Min.</span>}</p>
          </li>
        ))}
      </ol>

      <h2 className="mt-8 text-2xl font-bold">Gut zu wissen</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-rand">
        {hinweise.map((h) => <li key={h}>{h}</li>)}
        <li>{resthinweis(rezept)}</li>
      </ul>

      <h2 className="mt-8 text-2xl font-bold">Allergene</h2>
      {allergene.length === 0 ? <p className="mt-2">In den Zutaten ist keines der 14 kennzeichnungspflichtigen Allergene bekannt.</p> : (
        <ul className="mt-2">
          {allergene.map((a) => <li key={a.allergen} className="border-t border-linie py-2 first:border-t-0"><b>{ALLERGEN[a.allergen]}</b>{!a.sicher && ', je nach Hersteller'} <span className="text-grau">({a.zutaten.map((z) => (a.sicher ? z : z.replace('evtl. ', ''))).join(', ')})</span></li>)}
        </ul>
      )}
      <p className="mt-3 text-[0.9375rem] text-grau">Aus den Zutaten abgeleitet. Verbindlich ist immer die Angabe auf der Packung, auch bei Spuren.</p>
    </main>
  );
}
