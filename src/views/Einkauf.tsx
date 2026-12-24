import { useLiveQuery } from 'dexie-react-hooks';
import { useState, type FormEvent, type ReactNode } from 'react';
import { KATALOG, PREISSTAND } from '../data/katalog';
import { datumVoll, tagLang } from '../domain/datum';
import { einkaufsliste, position, type Position } from '../domain/einkauf';
import { euro, menge, packungstext, QUELLE, resttext, stand as standText, summe } from '../domain/format';
import { ABTEILUNG } from '../domain/texte';
import type { Profil } from '../domain/typen';
import { hakeAb, hakeArtikelAb, loescheArtikel, mahlzeitenDerWoche, neuerArtikel, setzeFehlt } from '../store/aktionen';
import { db, leererStand } from '../store/db';
import { useOnline } from '../store/haken';
import { speichere } from '../store/melden';
import { Blatt, Hinweis, Knopf, SymbolKnopf } from '../ui/bausteine';
import { Bon } from '../ui/Bon';
import { konflikte, Konflikthinweis } from '../ui/Konflikte';
import { Symbol } from '../ui/Symbol';
import { Wochenkopf, type Wochenwahl } from '../ui/Wochenkopf';
import { Geruest } from './Woche';

const Kasten = ({ an }: { an: boolean }) => (
  <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-lg border-2 transition ${an ? 'border-kraut bg-kraut text-auf-kraut' : 'border-rand'}`}>
    {an && <Symbol name="haken" className="size-5" />}
  </span>
);

const Gruppe = ({ titel, rechts, children }: { titel: string; rechts?: string; children: ReactNode }) => (
  <section className="mt-5">
    <h2 className="flex items-baseline justify-between px-1 text-lg font-bold">{titel}{rechts && <span className="font-sans text-[0.9375rem] font-normal text-grau">{rechts}</span>}</h2>
    <ul className="mt-1.5 overflow-hidden rounded-2xl bg-blatt">{children}</ul>
  </section>
);
const REIHE = 'flex items-stretch border-t border-linie first:border-t-0';

function Posten({ p, imKorb, onHaken, onInfo }: { p: Position; imKorb: number; onHaken: () => void; onInfo: () => void }) {
  const rest = resttext(p);
  const erledigt = imKorb >= p.gekauft;
  // Nach dem Abhaken kam mehr Bedarf dazu: nur das Fehlende nennen.
  const nachkauf = !erledigt && imKorb > 0 ? packungstext(position(p.zutat, p.bedarf - imKorb, [], KATALOG)) : null;
  return (
    <li className={REIHE}>
      <button type="button" role="checkbox" aria-checked={erledigt} onClick={onHaken} className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-3 text-left active:bg-linie/40">
        <Kasten an={erledigt} />
        <span className={`min-w-0 ${erledigt ? 'text-grau' : ''}`}>
          <span className={`block text-lg leading-snug font-semibold ${erledigt ? 'line-through' : ''}`}>{p.zutat.name}</span>
          {nachkauf && <span className="block text-[0.9375rem] leading-snug font-semibold">Noch {nachkauf}, der Rest ist im Korb</span>}
          <span className="block text-[0.9375rem] leading-snug text-grau">{nachkauf && 'Insgesamt '}{packungstext(p)}{rest && <> <span className="whitespace-nowrap">({rest} übrig)</span></>}</span>
        </span>
      </button>
      <button type="button" onClick={onInfo} aria-label={`${p.ohnePreis ? 'offen ohne Preis' : `${euro(p.cent)} ${p.preis ? QUELLE[p.preis.quelle] : ''}`}: Preis und Verwendung von ${p.zutat.name}`} className="min-h-14 min-w-20 pr-3 pl-2 text-right active:bg-linie/40">
        <span className={`block font-bon tabular-nums ${erledigt ? 'text-grau' : ''}`}>{p.ohnePreis ? 'offen' : euro(p.cent)}</span>
        <span className="block text-[0.8125rem] text-grau underline decoration-rand underline-offset-2">{p.preis ? QUELLE[p.preis.quelle] : 'ohne Preis'}</span>
      </button>
    </li>
  );
}

function Details({ p }: { p: Position }) {
  const zeile = (a: string, b: ReactNode) => <div className="flex justify-between gap-4 border-t border-linie py-2.5 first:border-t-0"><dt className="text-grau">{a}</dt><dd className="text-right font-semibold">{b}</dd></div>;
  return (
    <>
      <dl>
        {zeile('Gebraucht', menge(p.bedarf, p.zutat.einheit) + (p.zutat.einheit === 'stk' ? ' Stück' : ''))}
        {zeile('Gekauft', packungstext(p))}
        {zeile('Übrig', resttext(p) ?? 'nichts')}
        {p.preis && zeile('Preis', <>{euro(p.cent)}, {QUELLE[p.preis.quelle]}<br /><span className="font-normal text-grau">{standText(p.preis.stand)}</span></>)}
      </dl>
      <h3 className="mt-3 font-bold">Dafür brauchst du es</h3>
      <ul className="mt-1 space-y-1">
        {p.fuer.map((f) => <li key={f.tag}>{tagLang(f.tag)}: {KATALOG.rezepte.get(f.rezeptId)?.titel}</li>)}
      </ul>
      {p.preis?.quelle === 'geschaetzt' && <p className="mt-4 text-[0.9375rem] text-grau">Der Preis ist ein eigener Richtwert für übliche Eigenmarken. Er stammt nicht aus deinem Markt.</p>}
    </>
  );
}

export function Einkauf({ profil, wahl }: { profil: Profil; wahl: Wochenwahl }) {
  const { start } = wahl;
  const daten = useLiveQuery(async () => ({
    mahlzeiten: await mahlzeitenDerWoche(start),
    stand: (await db.wochen.get(start)) ?? leererStand(start),
    artikel: await db.artikel.where('start').equals(start).toArray(),
  }), [start]);
  const [info, setInfo] = useState<string | null>(null);
  const [name, setName] = useState('');
  const online = useOnline();
  if (!daten) return <Geruest wahl={wahl} titel="Einkauf" />;

  const { mahlzeiten, stand, artikel } = daten;
  const fehlt = new Set(stand.fehlt);
  const liste = einkaufsliste(mahlzeiten, KATALOG, fehlt);
  const alle = liste.gruppen.flatMap((g) => g.positionen);
  const imKorb = (p: Position) => stand.erledigt[p.zutat.id] ?? 0;
  const istErledigt = (p: Position) => imKorb(p) >= p.gekauft;
  const offen = alle.filter((p) => !istErledigt(p)).length + artikel.filter((a) => !a.erledigt).length;
  const gesamt = alle.length + artikel.length;
  const infoPos = alle.find((p) => p.zutat.id === info);

  const hinzufuegen = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim().slice(0, 80);
    if (n) speichere(neuerArtikel(start, n), () => setName(''));
  };

  return (
    <main className="mx-auto max-w-xl px-4 pb-52">
      <Wochenkopf {...wahl} titel="Einkauf" />
      <div className="space-y-3">
        {!online && <Hinweis role="status" titel="Du bist offline."><p>Deine Liste funktioniert trotzdem, Haken werden gespeichert.</p></Hinweis>}
        <Konflikthinweis liste={konflikte(mahlzeiten, profil, wahl.heute)}>
          <p>Kauf dafür noch nichts ein.</p>
          <a href="#/woche" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Im Wochenplan ersetzen</a>
        </Konflikthinweis>
      </div>

      {mahlzeiten.length === 0 && (
        <div className="mt-2 rounded-2xl bg-blatt p-6 text-center">
          <p className="text-lg">Für diese Woche ist noch nichts geplant.</p>
          <a href="#/woche" className="mt-3 inline-flex min-h-12 items-center rounded-xl bg-tomate px-5 font-bold text-auf-tomate">Zum Wochenplan</a>
        </div>
      )}

      {liste.gruppen.map((g) => {
        const n = g.positionen.filter((p) => !istErledigt(p)).length;
        return (
          <Gruppe key={g.abteilung} titel={ABTEILUNG[g.abteilung]} rechts={n === 0 ? 'alles da' : `${n} offen`}>
            {g.positionen.map((p) => (
              <Posten
                key={p.zutat.id} p={p} imKorb={imKorb(p)} onInfo={() => setInfo(p.zutat.id)}
                onHaken={() => speichere(hakeAb(start, p.zutat.id, istErledigt(p) ? null : p.gekauft))}
              />
            ))}
          </Gruppe>
        );
      })}

      <Gruppe titel="Eigene Artikel" rechts={artikel.length > 0 ? 'nicht in der Summe' : undefined}>
        {artikel.map((a) => (
          <li key={a.id} className={REIHE}>
            <button type="button" role="checkbox" aria-checked={a.erledigt} onClick={() => speichere(hakeArtikelAb(a.id, !a.erledigt))} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 pl-3 text-left active:bg-linie/40">
              <Kasten an={a.erledigt} />
              <span className={`min-w-0 text-lg font-semibold ${a.erledigt ? 'text-grau line-through' : ''}`}>{a.name}</span>
            </button>
            <SymbolKnopf symbol="zu" titel={`${a.name} löschen`} onClick={() => speichere(loescheArtikel(a.id))} className="mr-1 self-center text-grau" />
          </li>
        ))}
        <li className={REIHE}>
          <form onSubmit={hinzufuegen} className="flex w-full items-center gap-2 p-2">
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} aria-label="Eigener Artikel" placeholder="z. B. Kaffee" enterKeyHint="done" className="min-h-12 min-w-0 flex-1 rounded-xl border-2 border-rand/60 bg-transparent px-3 placeholder:text-grau focus:border-kraut focus:outline-none" />
            <Knopf type="submit" art="zweit" className="!px-4">Dazu</Knopf>
          </form>
        </li>
      </Gruppe>

      {liste.grundvorrat.length > 0 && (
        <section className="mt-7">
          <h2 className="px-1 text-lg font-bold">Hast du das im Schrank?</h2>
          <p className="px-1 text-[0.9375rem] text-grau">Öl, Gewürze und Ähnliches zählen erst zur Summe, wenn du sie auf die Liste setzt.</p>
          <ul className="mt-2 overflow-hidden rounded-2xl bg-blatt">
            {liste.grundvorrat.map((p) => {
              const an = fehlt.has(p.zutat.id);
              return (
                <li key={p.zutat.id} className="flex items-center justify-between gap-3 border-t border-linie py-1.5 pr-2 pl-4 first:border-t-0">
                  <span className="min-w-0"><span className="font-semibold">{p.zutat.name}</span> <span className="text-[0.9375rem] text-grau">{menge(p.bedarf, p.zutat.einheit)}</span></span>
                  <button
                    type="button" aria-pressed={an} aria-label={`${an ? 'Auf der Liste' : 'Fehlt'}: ${p.zutat.name}`} onClick={() => speichere(setzeFehlt(start, p.zutat.id, !an))}
                    className={`min-h-11 shrink-0 rounded-xl border-2 px-3 text-[0.9375rem] font-semibold ${an ? 'border-senf bg-senf-hell' : 'border-rand/60'}`}
                  >
                    {an ? 'Auf der Liste' : 'Fehlt'}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {gesamt > 0 && (
        <Bon>
          <div role="status" className="font-bon">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span>{offen === 0 ? 'Alles im Korb' : `${offen} von ${gesamt} offen`}</span>
              <span className="text-xl font-semibold tabular-nums">{summe(liste.summe, liste.geschaetzt)}</span>
            </p>
            <p className="mt-0.5 text-[0.8125rem] text-grau">
              Preise geschätzt, Stand {datumVoll(PREISSTAND)}{liste.anzahlOhnePreis > 0 && `. ${liste.anzahlOhnePreis} ohne Preis`}
            </p>
          </div>
        </Bon>
      )}

      <Blatt titel={infoPos?.zutat.name ?? ''} offen={!!infoPos} onZu={() => setInfo(null)}>{infoPos && <Details p={infoPos} />}</Blatt>
    </main>
  );
}
