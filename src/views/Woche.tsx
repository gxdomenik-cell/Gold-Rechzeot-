import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { KATALOG } from '../data/katalog';
import { ladeDetail } from '../data/sammlung';
import { plusTage, tagImMonat, tagKurz, tagLang, tagUndMonat, wochentag, wochentage } from '../domain/datum';
import { einkaufsliste } from '../domain/einkauf';
import { passt } from '../domain/filter';
import { dauer, euro, summe } from '../domain/format';
import { formText } from '../domain/texte';
import type { Mahlzeit, Profil, Tag } from '../domain/typen';
import { ladeFavoriten, legeAuf, mahlzeitenDerWoche, offenerRueckweg, plane, speichereProfil, stelleWiederHer, vergissRueckweg, verschwundene, zuletztGekocht, type Rueckweg, type Sicherung } from '../store/aktionen';
import { db, leererStand } from '../store/db';
import { useAktion } from '../store/haken';
import { Blatt, Hinweis, Knopf, Knopflink, Meldung } from '../ui/bausteine';
import { GerichtBild } from '../ui/GerichtBild';
import { konflikte, Konflikthinweis } from '../ui/Konflikte';
import { Symbol } from '../ui/Symbol';
import { Wochenkopf, type Wochenwahl } from '../ui/Wochenkopf';
import { Tagesblatt } from './Tagesblatt';

const tagName = (tag: Tag, heute: Tag) => (tag === heute ? 'Heute' : tag === plusTage(heute, 1) ? 'Morgen' : tagLang(tag));

function Angaben({ gericht, personen }: { gericht: Mahlzeit; personen: number }) {
  const rezept = KATALOG.rezepte.get(gericht.rezeptId)!;
  return (
    <span className="text-[0.9375rem] leading-snug text-grau">
      {dauer(rezept.minuten)}, {formText(rezept, KATALOG)}
      {gericht.portionen !== personen && <>, <b className="whitespace-nowrap">{gericht.portionen === 1 ? '1 Portion' : `${gericht.portionen} Portionen`}</b></>}
      {gericht.fest && <>, <span className="whitespace-nowrap text-kraut"><Symbol name="fest" className="mr-0.5 inline size-4 align-[-0.15em]" />festgehalten</span></>}
    </span>
  );
}

/** Das nächste Gericht, groß. */
function Grosskarte({ gericht, heute, personen, onAendern }: { gericht: Mahlzeit; heute: Tag; personen: number; onAendern: () => void }) {
  const rezept = KATALOG.rezepte.get(gericht.rezeptId)!;
  const weg = `${rezept.id}/${gericht.portionen}`;
  return (
    <li className="neu overflow-hidden rounded-3xl bg-blatt shadow-karte">
      <a href={`#/rezepte/${weg}`} className="block">
        <span className="grid place-items-center py-5" style={{ background: `color-mix(in oklab, ${rezept.bild.grund} 26%, var(--blatt))` }}>
          <GerichtBild rezept={rezept} className="size-40 max-w-full" />
        </span>
        <span className="block px-5 pt-4">
          <span className="block font-bold text-kraut">{tagName(gericht.tag, heute)}<span className="sr-only">, {tagUndMonat(gericht.tag)}</span></span>
          <span data-titel className="mt-0.5 mb-1 block font-titel text-2xl leading-[1.15] font-bold text-balance hyphens-auto">{rezept.titel}</span>
          <Angaben gericht={gericht} personen={personen} />
        </span>
      </a>
      <div className="flex flex-wrap gap-2 p-5 pt-4">
        <Knopflink href={`#/kochen/${weg}`} symbol="kochen" className="grow">Kochen</Knopflink>
        <Knopf art="zweit" symbol="tausch" className="grow" aria-label={`Ändern: ${rezept.titel}`} onClick={onAendern}>Ändern</Knopf>
      </div>
    </li>
  );
}

function Tagzeile({ tag, heute, gericht, personen, leer, onAendern }: { tag: Tag; heute: Tag; gericht?: Mahlzeit; personen: number; leer: string; onAendern: () => void }) {
  const rezept = gericht && KATALOG.rezepte.get(gericht.rezeptId);
  const vorbei = tag < heute;
  const datum = (
    <>
      <span className="sr-only">{tagLang(tag)}, {tagUndMonat(tag)}{tag === heute && ', heute'}</span>
      <span aria-hidden className={`w-9 shrink-0 text-center leading-none ${tag === heute ? 'text-kraut' : ''}`}>
        <span className="block font-titel font-bold">{tagKurz(tag)}</span>
        <span className={`mt-1 block text-[0.9375rem] tabular-nums ${tag === heute ? '' : 'text-grau'}`}>{tagImMonat(tag)}</span>
      </span>
    </>
  );
  return (
    <li className={`flex items-center rounded-3xl ${rezept ? 'bg-blatt shadow-karte' : 'border-2 border-dashed border-linie'}`}>
      {rezept ? (
        <a href={`#/rezepte/${rezept.id}/${gericht.portionen}`} className="flex min-h-20 min-w-0 flex-1 items-center gap-3 rounded-3xl py-2.5 pl-3">
          {datum}
          <GerichtBild rezept={rezept} className="size-14 shrink-0" />
          <span className="min-w-0">
            <span data-titel className="block leading-snug font-bold hyphens-auto">{rezept.titel}</span>
            <Angaben gericht={gericht} personen={personen} />
          </span>
        </a>
      ) : (
        <p className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 pl-3 text-grau">{datum}<span className="text-[0.9375rem] leading-snug">{leer}</span></p>
      )}
      {!vorbei && (
        <button type="button" aria-label={rezept ? `Ändern: ${rezept.titel}` : `Gericht für ${tagLang(tag)} aussuchen`} onClick={onAendern} className="mx-1.5 grid size-12 shrink-0 place-items-center rounded-full text-grau active:bg-kraut-hell">
          <Symbol name={rezept ? 'tausch' : 'plus'} />
        </button>
      )}
    </li>
  );
}

function Budget({ kosten, geschaetzt, budget, offen }: { kosten: number; geschaetzt: boolean; budget: number; offen: number }) {
  const rest = budget - kosten;
  return (
    <a href="#/einkauf" className="block rounded-3xl bg-blatt px-5 py-4 shadow-karte active:brightness-95">
      <span className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-titel text-2xl font-bold tabular-nums">{summe(kosten, geschaetzt)}</span>
        <span className={`tabular-nums ${rest < 0 ? 'font-bold text-tomate' : 'text-grau'}`}>{rest < 0 ? `${euro(-rest)} zu viel` : `${euro(rest)} übrig`}</span>
      </span>
      <span aria-hidden className="mt-2 block h-2 overflow-hidden rounded-full bg-linie">
        <span className={`block h-full rounded-full transition-[width] duration-300 ${rest < 0 ? 'bg-tomate' : 'bg-kraut'}`} style={{ width: `${Math.min(100, (kosten / Math.max(1, budget)) * 100)}%` }} />
      </span>
      <span className="mt-2.5 flex items-center justify-between font-semibold">
        {offen === 0 ? 'Alles eingekauft' : `Einkaufsliste, ${offen} offen`}<Symbol name="rechts" className="size-5 text-grau" />
      </span>
    </a>
  );
}

export function Woche({ profil, wahl }: { profil: Profil; wahl: Wochenwahl }) {
  const { start, heute } = wahl;
  const daten = useLiveQuery(async () => ({
    start,
    mahlzeiten: await mahlzeitenDerWoche(start),
    verschwunden: await verschwundene(start, heute),
    gespeichert: await db.wochen.get(start),
    artikel: await db.artikel.where('start').equals(start).toArray(),
    zuletzt: await zuletztGekocht(start),
    favoriten: await ladeFavoriten(),
  }), [start, heute]);
  const [blattTag, setBlattTag] = useState<Tag | null>(null);
  const [nachfrage, setNachfrage] = useState(false);
  const [vorher, setVorher] = useState<Rueckweg | null>(offenerRueckweg);
  useEffect(() => vergissRueckweg, []);
  const { tu, fehler, laeuft } = useAktion();
  const mahlzeiten = daten?.mahlzeiten;
  const fehltListe = daten?.gespeichert?.fehlt;
  const fehlt = useMemo(() => new Set(fehltListe), [fehltListe]);
  const liste = useMemo(() => mahlzeiten && einkaufsliste(mahlzeiten, KATALOG, fehlt), [mahlzeiten, fehlt]);
  const nichtsPasst = useMemo(() => ![...KATALOG.rezepte.values()].some((r) => passt(r, profil, KATALOG)), [profil]);

  // Lädt die Texte der geplanten Gerichte schon jetzt, damit sie später auch ohne Internet da sind.
  useEffect(() => { for (const m of mahlzeiten ?? []) ladeDetail(KATALOG.rezepte.get(m.rezeptId)!).catch(() => undefined); }, [mahlzeiten]);
  if (!daten || !mahlzeiten || !liste) return <Geruest wahl={wahl} />;

  const tage = wochentage(start);
  const stand = daten.gespeichert ?? leererStand(start);
  const vorbei = tage[6]! < heute;
  const kannPlanen = tage.some((t) => t >= heute && profil.kochtage.includes(wochentag(t)));
  const rest = profil.budgetCent - liste.summe;
  const unpassend = konflikte(mahlzeiten, profil, heute);
  const alle = liste.gruppen.flatMap((g) => g.positionen);
  const abgehakt = alle.filter((p) => stand.erledigt[p.zutat.id] !== undefined).length;
  const offen = alle.filter((p) => (stand.erledigt[p.zutat.id] ?? 0) < p.gekauft).length + daten.artikel.filter((a) => !a.erledigt).length;

  /** Jede Änderung am Plan lässt sich zurücknehmen, solange danach nichts anderes geändert wurde. */
  const aendere = (text: string, aktion: () => Promise<unknown>) => {
    setBlattTag(null);
    setNachfrage(false);
    void tu(async () => {
      const sicherung: Sicherung = { mahlzeiten, stand: daten.gespeichert };
      await aktion();
      const danach = await mahlzeitenDerWoche(start);
      setVorher(mahlzeiten.length > 0 ? { start, text, plan: JSON.stringify(danach), sicherung } : null);
    });
  };
  const entfernt = stand.entfernt.flatMap((id) => KATALOG.rezepte.get(id)?.titel ?? []);
  const planen = (o?: Parameters<typeof plane>[1]) => aendere('Neuer Plan steht.', () => plane(start, o));
  const zurueck = vorher?.start === start && vorher.plan === JSON.stringify(mahlzeiten) ? vorher : null;

  const leer = (t: Tag) => {
    if (stand.leereTage.includes(t) && t >= heute) return 'Kein weiteres Gericht passt zu deinen Angaben.';
    if (t < heute) return 'Nichts geplant';
    return profil.kochtage.includes(wochentag(t)) ? 'Noch nichts geplant' : 'Kein Kochtag';
  };
  const gerichtAm = (t: Tag) => mahlzeiten.find((m) => m.tag === t);
  const zeile = (t: Tag) => <Tagzeile key={`${t}${gerichtAm(t)?.rezeptId}`} tag={t} heute={heute} gericht={gerichtAm(t)} personen={profil.personen} leer={leer(t)} onAendern={() => setBlattTag(t)} />;
  const kommende = tage.filter((t) => t >= heute);
  const vergangene = tage.filter((t) => t < heute && gerichtAm(t));
  const gross = kommende.find(gerichtAm);

  return (
    <main className="mx-auto max-w-xl px-4 pb-40">
      <Wochenkopf {...wahl} />
      <div className="space-y-3">
        {fehler && <Hinweis art="fehler" role="alert" titel="Das hat nicht geklappt."><p>Dein bisheriger Plan ist unverändert. Versuch es noch einmal.</p></Hinweis>}
        {nichtsPasst && !vorbei && (
          <Hinweis art="achtung" titel="Zu deinen Angaben passt noch kein Gericht.">
            <p>Nimm im Profil eine Einschränkung heraus oder schalte ein Küchengerät dazu.</p>
            <a href="#/profil" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Zum Profil</a>
          </Hinweis>
        )}
        <Konflikthinweis liste={unpassend}>
          <Knopf disabled={laeuft} onClick={() => planen({ nurUnpassende: true })}>{nichtsPasst ? 'Unpassende entfernen' : 'Unpassende ersetzen'}</Knopf>
        </Konflikthinweis>
        {daten.verschwunden > 0 && (
          <Hinweis titel="Die Rezepte wurden ausgetauscht.">
            <p>{daten.verschwunden === 1 ? 'Ein geplantes Gericht gibt' : `${daten.verschwunden} geplante Gerichte gibt`} es in der neuen Sammlung nicht mehr. Plane die Woche einfach neu.</p>
          </Hinweis>
        )}
        {entfernt.length > 0 && unpassend.length === 0 && !vorbei && (
          <Hinweis titel={`${stand.leereTage.length > 0 ? 'Entfernt' : 'Ersetzt'}, weil es nicht mehr zu dir passt:`}><p>{entfernt.join(', ')}</p></Hinweis>
        )}
        {rest < 0 && !vorbei && (
          <Hinweis art="fehler" role="alert" titel={`Dieser Plan liegt ${euro(-rest)} über deinem Budget.`}>
            {stand.loesungen.length > 0 && <p>Einen billigeren Plan hat die App zu deinen Angaben nicht gefunden. Das hilft:</p>}
            <div className="flex flex-wrap gap-2">
              {stand.loesungen.map((l) => l.art === 'tage'
                ? <Knopf key="tage" art="zweit" disabled={laeuft} onClick={() => planen({ tage: l.anzahl })}>Nur {l.anzahl === 1 ? 'einen Tag' : `${l.anzahl} Tage`} kochen, ca. {euro(l.cent)}</Knopf>
                : l.art === 'loslassen' && <Knopf key="los" art="zweit" disabled={laeuft} onClick={() => planen({ loslassen: true })}>Festgehaltenes lösen, ca. {euro(l.cent)}</Knopf>)}
              <Knopf art="zweit" disabled={laeuft} onClick={() => void tu(() => speichereProfil({ ...profil, budgetCent: Math.ceil(liste.summe / 100) * 100 }))}>
                Budget auf {euro(Math.ceil(liste.summe / 100) * 100)} erhöhen
              </Knopf>
            </div>
          </Hinweis>
        )}
      </div>

      {mahlzeiten.length === 0 ? (
        <div className="mt-3 rounded-3xl bg-blatt px-6 py-10 text-center shadow-karte">
          <Symbol name="woche" className="mx-auto size-12 text-kraut" />
          <p className="mx-auto mt-4 max-w-xs text-lg">
            {vorbei ? 'In dieser Woche war nichts geplant.' : kannPlanen ? 'Diese Woche ist noch leer.' : 'In dieser Woche ist kein Kochtag mehr übrig.'}
          </p>
          {!vorbei && !nichtsPasst && (kannPlanen
            ? <Knopf className="mt-5 text-lg" disabled={laeuft} onClick={() => planen()}>{laeuft ? 'Plant …' : 'Woche planen'}</Knopf>
            : <Knopf className="mt-5" onClick={() => wahl.blaettere(1)}>Zur nächsten Woche</Knopf>)}
        </div>
      ) : (
        <>
          <ol aria-label="Wochenplan" aria-busy={laeuft} className={`mt-3 grid grid-cols-1 gap-2.5 transition-opacity ${laeuft ? 'opacity-50' : ''}`}>
            {(vorbei ? tage : kommende).map((t) => (t === gross
              ? <Grosskarte key={`${t}${gerichtAm(t)!.rezeptId}`} gericht={gerichtAm(t)!} heute={heute} personen={profil.personen} onAendern={() => setBlattTag(t)} />
              : zeile(t)))}
          </ol>
          <div className="mt-4 space-y-3">
            <Budget kosten={liste.summe} geschaetzt={liste.geschaetzt} budget={profil.budgetCent} offen={offen} />
            {kannPlanen && <Knopf art="zweit" symbol="neu" className="w-full" disabled={laeuft} onClick={() => (abgehakt > 0 ? setNachfrage(true) : planen())}>Neu planen</Knopf>}
          </div>
          {!vorbei && vergangene.length > 0 && (
            <details className="mt-5">
              <summary className="flex min-h-11 items-center px-1 font-semibold text-grau underline decoration-rand underline-offset-4">Schon vorbei ({vergangene.length})</summary>
              <ul className="mt-2 grid grid-cols-1 gap-2.5">{vergangene.map(zeile)}</ul>
            </details>
          )}
        </>
      )}
      {zurueck && <Meldung text={zurueck.text} knopf="Rückgängig" disabled={laeuft} onClick={() => void tu(() => stelleWiederHer(start, zurueck.sicherung))} />}

      <Blatt titel="Trotzdem neu planen?" offen={nachfrage} onZu={() => setNachfrage(false)}>
        <p>{abgehakt === 1 ? '1 Artikel ist' : `${abgehakt} Artikel sind`} schon abgehakt. Neue Gerichte brauchen andere Zutaten. Was du schon gekauft hast und dann nicht mehr brauchst, fehlt in der neuen Summe.</p>
        <p className="mt-2 text-grau">Halte Gerichte fest, für die du schon eingekauft hast.</p>
        <div className="mt-5 grid gap-2">
          <Knopf onClick={() => planen()}>Neu planen</Knopf>
          <Knopf art="zweit" onClick={() => setNachfrage(false)}>Abbrechen</Knopf>
        </div>
      </Blatt>

      <Blatt titel={blattTag ? `${tagName(blattTag, heute)}: ${gerichtAm(blattTag) ? 'lieber etwas anderes?' : 'was soll es geben?'}` : ''} offen={!!blattTag} onZu={() => setBlattTag(null)}>
        {blattTag && (
          <Tagesblatt
            key={blattTag} tag={blattTag} start={start} heute={heute} tage={tage} profil={profil} mahlzeiten={mahlzeiten} fehlt={fehlt}
            zuletzt={daten.zuletzt} favoriten={daten.favoriten} aendere={aendere}
            onWahl={(id, portionen) => aendere(gerichtAm(blattTag) ? 'Getauscht.' : 'Eingeplant.', () => legeAuf(start, blattTag, id, portionen))}
          />
        )}
      </Blatt>
    </main>
  );
}

export function Geruest({ wahl, titel }: { wahl: Wochenwahl; titel?: string }) {
  return (
    <main aria-busy className="mx-auto max-w-xl px-4 pb-56">
      <Wochenkopf {...wahl} titel={titel} />
      <div role="status" className="mt-3 grid gap-2.5">
        <span className="sr-only">Lädt …</span>
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-3xl bg-blatt" />)}
      </div>
    </main>
  );
}
