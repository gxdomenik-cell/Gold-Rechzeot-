import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { KATALOG, PREISSTAND } from '../data/katalog';
import { datumVoll, tagLang } from '../domain/datum';
import { einkaufsliste, position, type Position } from '../domain/einkauf';
import { euro, menge, packungstext, QUELLE, resttext, stand as standText, summe } from '../domain/format';
import { listeAlsText } from '../domain/teilen';
import { ABTEILUNG, ZEICHEN } from '../domain/texte';
import type { Profil } from '../domain/typen';
import { hakeAb, hakeArtikelAb, loescheArtikel, mahlzeitenDerWoche, neuerArtikel, setzeFehlt } from '../store/aktionen';
import { db, leererStand } from '../store/db';
import { useOnline } from '../store/haken';
import { speichere } from '../store/melden';
import { Blatt, Hinweis, Knopf, Knopflink, Meldung, SymbolKnopf } from '../ui/bausteine';
import { Leiste } from '../ui/Leiste';
import { konflikte, Konflikthinweis } from '../ui/Konflikte';
import { Symbol } from '../ui/Symbol';
import { Wochenkopf, type Wochenwahl } from '../ui/Wochenkopf';
import { Geruest } from './Woche';

const Kasten = ({ an }: { an: boolean }) => (
  <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full transition ${an ? 'bg-limette text-auf-limette' : 'border-2 border-rand/70'}`}>
    {an && <Symbol name="haken" className="size-5" />}
  </span>
);

const Gruppe = ({ titel, zeichen, rechts, children }: { titel: string; zeichen: string; rechts?: string; children: ReactNode }) => (
  <section className="mt-6">
    <h2 className="flex items-baseline gap-2 px-1 text-lg font-bold"><span aria-hidden>{zeichen}</span>{titel}{rechts && <span className="ml-auto text-[0.9375rem] font-normal tracking-normal text-grau tabular-nums">{rechts}</span>}</h2>
    <ul className="mt-2 overflow-hidden rounded-3xl bg-blatt shadow-karte">{children}</ul>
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
      <button type="button" role="checkbox" aria-checked={erledigt} onClick={onHaken} className="flex min-h-16 min-w-0 flex-1 items-center gap-3.5 py-2.5 pl-4 text-left active:bg-linie/40">
        <Kasten an={erledigt} />
        <span className={`min-w-0 ${erledigt ? 'text-grau' : ''}`}>
          <span className={`block text-[1.0625rem] leading-snug font-semibold ${erledigt ? 'line-through' : ''}`}>{p.zutat.name}</span>
          {nachkauf && <span className="block text-[0.9375rem] leading-snug font-semibold">Noch {nachkauf}, der Rest ist im Korb</span>}
          <span className="block text-[0.9375rem] leading-snug text-grau">{nachkauf && 'Insgesamt '}{packungstext(p)}{rest && <> <span className="whitespace-nowrap">({rest} übrig)</span></>}</span>
        </span>
      </button>
      <button type="button" onClick={onInfo} className="flex min-h-14 min-w-20 items-center justify-end gap-1.5 pr-3 pl-2 text-right active:bg-linie/40">
        <span className={`tabular-nums ${erledigt || p.ohnePreis ? 'text-grau' : 'font-semibold'}`}>{p.ohnePreis ? 'ohne Preis' : summe(p.cent, p.preis?.quelle === 'geschaetzt')}<span className="sr-only">: Preis und Verwendung von {p.zutat.name}</span></span>
        <Symbol name="rechts" className="size-4 text-rand" />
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

/** Teilt über das Menü des Handys. Gibt es das nicht, landet die Liste in der Zwischenablage. */
async function teile(text: string): Promise<string | null> {
  try {
    if ('share' in navigator) {
      await navigator.share({ text });
      return null;
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return null;
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'Liste kopiert.';
  } catch {
    return 'Teilen geht in diesem Browser nicht.';
  }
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
  const [meldung, setMeldung] = useState<string | null>(null);
  useEffect(() => {
    if (!meldung) return;
    const t = setTimeout(() => setMeldung(null), 4000);
    return () => clearTimeout(t);
  }, [meldung]);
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
    <main className="pb-52">
      <Wochenkopf {...wahl} titel="Einkauf" offen={gesamt > 0} />
      {gesamt > 0 && (
        <div className="dunkel sticky top-0 z-10 rounded-b-[2rem] bg-wald text-auf-wald">
          <div role="status" className="mx-auto max-w-xl px-4 pt-3 pb-4">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="font-semibold">{offen === 0 ? 'Alles im Korb' : `Noch ${offen} von ${gesamt}`}</span>
              <span className="text-[1.75rem] leading-tight font-extrabold tracking-tight tabular-nums">{summe(liste.summe, liste.geschaetzt)}</span>
            </p>
            <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-limette transition-[width]" style={{ width: `${((gesamt - offen) / gesamt) * 100}%` }} /></div>
          </div>
        </div>
      )}
      <div className="mx-auto max-w-xl px-4 pt-3">
      {gesamt > 0 && (
        <p className="mb-3 px-1 text-[0.9375rem] text-grau">
          Preise geschätzt, Stand {datumVoll(PREISSTAND)}{liste.anzahlOhnePreis > 0 && `. ${liste.anzahlOhnePreis} ohne Preis`}
        </p>
      )}
      <div className="space-y-3">
        {!online && <Hinweis role="status" titel="Du bist offline."><p>Deine Liste funktioniert trotzdem, Haken werden gespeichert.</p></Hinweis>}
        <Konflikthinweis liste={konflikte(mahlzeiten, profil, wahl.heute)}>
          <p>Kauf dafür noch nichts ein.</p>
          <a href="#/woche" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Im Wochenplan ersetzen</a>
        </Konflikthinweis>
      </div>

      {mahlzeiten.length === 0 && (
        <div className="mt-2 rounded-3xl bg-blatt p-6 text-center shadow-karte">
          <p className="text-lg">Für diese Woche ist noch nichts geplant.</p>
          <Knopflink href="#/woche" className="mt-3">Zum Wochenplan</Knopflink>
        </div>
      )}

      {liste.gruppen.map((g) => {
        const n = g.positionen.filter(istErledigt).length;
        return (
          <Gruppe key={g.abteilung} titel={ABTEILUNG[g.abteilung]} zeichen={ZEICHEN[g.abteilung]} rechts={n === g.positionen.length ? 'alles da' : `${n} von ${g.positionen.length}`}>
            {g.positionen.map((p) => (
              <Posten
                key={p.zutat.id} p={p} imKorb={imKorb(p)} onInfo={() => setInfo(p.zutat.id)}
                onHaken={() => speichere(hakeAb(start, p.zutat.id, istErledigt(p) ? null : p.gekauft))}
              />
            ))}
          </Gruppe>
        );
      })}

      <Gruppe titel="Eigene Artikel" zeichen="📝" rechts={artikel.length > 0 ? 'nicht in der Summe' : undefined}>
        {artikel.map((a) => (
          <li key={a.id} className={REIHE}>
            <button type="button" role="checkbox" aria-checked={a.erledigt} onClick={() => speichere(hakeArtikelAb(a.id, !a.erledigt))} className="flex min-h-14 min-w-0 flex-1 items-center gap-3.5 py-2 pl-4 text-left active:bg-linie/40">
              <Kasten an={a.erledigt} />
              <span className={`min-w-0 text-[1.0625rem] font-semibold ${a.erledigt ? 'text-grau line-through' : ''}`}>{a.name}</span>
            </button>
            <SymbolKnopf symbol="zu" titel={`${a.name} löschen`} onClick={() => speichere(loescheArtikel(a.id))} className="mr-1 self-center text-grau" />
          </li>
        ))}
        <li className={REIHE}>
          <form onSubmit={hinzufuegen} className="flex w-full items-center gap-2 p-2.5">
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} aria-label="Eigener Artikel" placeholder="z. B. Zahnpasta" enterKeyHint="done" className="min-h-12 min-w-0 flex-1 rounded-full bg-papier px-4 placeholder:text-grau" />
            <Knopf type="submit" art="zweit" className="!px-4">Dazu</Knopf>
          </form>
        </li>
      </Gruppe>

      {liste.grundvorrat.length > 0 && (
        <details className="group mt-6 overflow-hidden rounded-3xl bg-blatt shadow-karte">
          <summary className="flex min-h-16 list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1">
              <span className="block text-lg leading-snug font-bold">Hast du das im Schrank?</span>
              <span className="line-clamp-2 text-[0.9375rem] leading-snug text-grau">{liste.grundvorrat.map((p) => p.zutat.name).join(', ')}</span>
            </span>
            <Symbol name="rechts" className="size-5 text-grau transition group-open:rotate-90" />
          </summary>
          <p className="px-4 pb-2 text-[0.9375rem] text-grau">Tippe auf „Fehlt“, dann kommt es auf die Liste und in die Summe.</p>
          <ul className="border-t border-linie">
            {liste.grundvorrat.map((p) => {
              const an = fehlt.has(p.zutat.id);
              return (
                <li key={p.zutat.id} className="flex items-center justify-between gap-3 border-t border-linie py-1.5 pr-2 pl-4 first:border-t-0">
                  <span className="min-w-0"><span className="font-semibold">{p.zutat.name}</span> <span className="text-[0.9375rem] text-grau">{menge(p.bedarf, p.zutat.einheit)}</span></span>
                  <button
                    type="button" aria-pressed={an} aria-label={`${an ? 'Auf der Liste' : 'Fehlt'}: ${p.zutat.name}`} onClick={() => speichere(setzeFehlt(start, p.zutat.id, !an))}
                    className={`min-h-11 shrink-0 rounded-full px-4 text-[0.9375rem] font-semibold ${an ? 'bg-limette text-auf-limette' : 'bg-flaeche'}`}
                  >
                    {an ? 'Auf der Liste' : 'Fehlt'}
                  </button>
                </li>
              );
            })}
          </ul>
        </details>
      )}

      {offen > 0 && (
        <Leiste>
          <Knopf symbol="teilen" className="fest grow !shadow-hoch" onClick={() => void teile(listeAlsText(start, liste, (id, gekauft) => (stand.erledigt[id] ?? 0) >= gekauft, artikel.filter((a) => !a.erledigt).map((a) => a.name))).then(setMeldung)}>Liste teilen</Knopf>
        </Leiste>
      )}
      {meldung && <Meldung text={meldung} />}
      </div>

      <Blatt titel={infoPos?.zutat.name ?? ''} offen={!!infoPos} onZu={() => setInfo(null)}>{infoPos && <Details p={infoPos} />}</Blatt>
    </main>
  );
}
