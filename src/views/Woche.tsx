import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { KATALOG } from '../data/katalog';
import { holeFoto } from '../data/fotos';
import { ladeDetail } from '../data/sammlung';
import { plusTage, tagImMonat, tagKurz, tagLang, tagUndMonat, tagUndMonatKurz, wochentag, wochentage } from '../domain/datum';
import { einkaufsliste, preisJePortion } from '../domain/einkauf';
import { passt } from '../domain/filter';
import { dauer, euro, euroKurz, summe } from '../domain/format';
import { MARKT, merkmale } from '../domain/texte';
import type { Mahlzeit, Profil, Tag } from '../domain/typen';
import { ladeFavoriten, legeAuf, mahlzeitenDerWoche, offenerRueckweg, plane, speichereProfil, stelleWiederHer, vergissRueckweg, verschwundene, zuletztGekocht, type Rueckweg, type Sicherung } from '../store/aktionen';
import { db, leererStand } from '../store/db';
import { useAktion } from '../store/haken';
import { Blatt, Hinweis, Knopf, Knopflink, Meldung, Merkmale } from '../ui/bausteine';
import { Bildkachel } from '../ui/GerichtBild';
import { konflikte, Konflikthinweis } from '../ui/Konflikte';
import { Leiste } from '../ui/Leiste';
import { Symbol } from '../ui/Symbol';
import { Wochenkopf, type Wochenwahl } from '../ui/Wochenkopf';
import { Tagesblatt } from './Tagesblatt';

const tagName = (tag: Tag, heute: Tag) => (tag === heute ? 'Heute' : tag === plusTage(heute, 1) ? 'Morgen' : tagLang(tag));

const PILLE = 'inline-flex items-center gap-1 rounded-full bg-flaeche px-2 py-0.5 text-[0.8125rem] font-semibold whitespace-nowrap';

/** Ein Tag mit Gericht. Das nächste Gericht hat zusätzlich „Jetzt kochen“. */
function Tageskarte({ gericht, heute, personen, naechstes, onAendern }: { gericht: Mahlzeit; heute: Tag; personen: number; naechstes: boolean; onAendern: () => void }) {
  const rezept = KATALOG.rezepte.get(gericht.rezeptId)!;
  const { tag, portionen } = gericht;
  const preis = preisJePortion(rezept, portionen, KATALOG);
  const weg = `${rezept.id}/${portionen}`;
  const name = tagName(tag, heute);
  return (
    <li id={`tag-${tag}`} className="neu scroll-mt-4">
      <h2 className="flex flex-wrap items-baseline gap-x-2 px-1 text-lg font-bold">{name}<span className="text-[0.9375rem] font-normal tracking-normal text-grau">{name !== tagLang(tag) && `${tagLang(tag)}, `}{tagUndMonatKurz(tag)}</span></h2>
      <div className="relative mt-2 overflow-hidden rounded-3xl bg-blatt shadow-karte">
        <a href={`#/rezepte/${weg}`} className="flex flex-wrap items-center gap-x-3.5 gap-y-2 p-3 active:bg-linie/40">
          <Bildkachel rezept={rezept} className="size-[min(6.25rem,27vw)] rounded-2xl" />
          <span className="min-w-0 flex-[1_1_9rem]">
            <span className={`flex min-h-6 flex-wrap items-center gap-1 ${tag >= heute ? 'pr-[min(2.5rem,12vw)]' : ''}`}>
              {gericht.fest && <span className={PILLE}><Symbol name="fest" className="size-3.5" />festgehalten</span>}
              {portionen !== personen && <span className={PILLE}>{portionen === 1 ? '1 Portion' : `${portionen} Portionen`}</span>}
              <Merkmale liste={merkmale(rezept, KATALOG, preis).slice(0, 2)} />
            </span>
            <span data-titel className="mt-1.5 block text-[1.0625rem] leading-snug font-bold tracking-tight hyphens-auto">{rezept.titel}</span>
            <span className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 text-[0.9375rem]">
              <span className="text-grau">{dauer(rezept.minuten)}</span>
              {preis !== null && <span className="font-bold tabular-nums">ca. {euro(preis)} p. P.</span>}
            </span>
          </span>
        </a>
        {tag >= heute && (
          <button type="button" aria-label={`Ändern: ${rezept.titel}`} onClick={onAendern} className="absolute top-1 right-1 grid size-[max(44px,min(2.75rem,12vw))] place-items-center rounded-full text-grau active:bg-flaeche">
            <Symbol name="tausch" className="size-[min(1.25rem,6vw)]" />
          </button>
        )}
        {naechstes && (
          <a href={`#/kochen/${weg}`} className="flex min-h-14 items-center gap-3 border-t border-linie px-3.5 py-2 font-bold active:bg-linie/40">
            <span aria-hidden className="grid size-9 place-items-center rounded-full bg-limette text-auf-limette"><Symbol name="start" className="size-4" /></span>
            Jetzt kochen
            <Symbol name="rechts" className="ml-auto size-5 text-grau" />
          </a>
        )}
      </div>
    </li>
  );
}

/** Ein Tag ohne Gericht. */
const Leertag = ({ tag, heute, text, onAendern }: { tag: Tag; heute: Tag; text: string; onAendern: () => void }) => (
  <li id={`tag-${tag}`} className="flex scroll-mt-4 items-center gap-2 rounded-3xl border-2 border-dashed border-rand/35 py-1.5 pr-1.5 pl-4">
    <div className="min-w-0 flex-1">
      <h2 className="text-base leading-tight font-bold">{tagName(tag, heute)} <span className="font-normal tracking-normal text-grau">{tagUndMonatKurz(tag)}</span></h2>
      <p className="text-[0.9375rem] leading-snug text-grau">{text}</p>
    </div>
    {tag >= heute && (
      <button type="button" aria-label={`Gericht für ${tagLang(tag)} aussuchen`} onClick={onAendern} className="grid size-12 shrink-0 place-items-center rounded-full bg-flaeche active:brightness-95"><Symbol name="plus" className="size-5" /></button>
    )}
  </li>
);

/** Kosten und Budget im dunklen Kopf. */
function Kosten({ kosten, geschaetzt, profil }: { kosten: number; geschaetzt: boolean; profil: Profil }) {
  const rest = profil.budgetCent - kosten;
  return (
    <div className="mt-4">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-[1.75rem] leading-tight font-extrabold tracking-tight tabular-nums">{summe(kosten, geschaetzt)}</span>
        <span className={rest < 0 ? 'font-bold text-wald-rot' : 'text-wald-grau'}>{rest < 0 ? `${euro(-rest)} zu viel` : `von ${euroKurz(profil.budgetCent)}`}</span>
        <span className="ml-auto flex items-center gap-1.5 self-center text-[0.9375rem] text-wald-grau"><Symbol name="laden" className="size-4" />{MARKT[profil.markt].split(' Marken')[0]}</span>
      </p>
      <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
        <div className={`h-full rounded-full transition-[width] duration-300 ${rest < 0 ? 'bg-wald-rot' : 'bg-limette'}`} style={{ width: `${Math.min(100, (kosten / Math.max(1, profil.budgetCent)) * 100)}%` }} />
      </div>
    </div>
  );
}

/** Die sieben Tage im Kopf. Ein Tipp springt zum Tag, ein Punkt heißt: Hier ist etwas geplant. */
const Tagesleiste = ({ tage, heute, geplant, gewaehlt, onTag }: { tage: Tag[]; heute: Tag; geplant: (t: Tag) => boolean; gewaehlt: Tag | undefined; onTag: (t: Tag) => void }) => (
  <div role="group" aria-label="Tage" className="-mx-1 mt-4 grid grid-cols-7">
    {tage.map((t) => (
      <button key={t} type="button" disabled={t < heute && !geplant(t)} onClick={() => onTag(t)} className="flex min-w-0 flex-col items-center gap-1 pb-1 disabled:opacity-45">
        <span className="sr-only">Zu {tagLang(t)}, {tagUndMonat(t)}{t === heute && ', heute'}</span>
        <span aria-hidden className={`text-[min(0.8125rem,4.5vw)] font-semibold ${t === gewaehlt ? 'text-limette' : 'text-wald-grau'}`}>{tagKurz(t)}</span>
        <span aria-hidden className={`grid size-[min(2.25rem,11.5vw)] place-items-center rounded-full text-[min(1rem,5.5vw)] font-bold tabular-nums transition ${t === gewaehlt ? 'bg-limette text-auf-limette' : ''}`}>{tagImMonat(t)}</span>
        <span className={`size-1 rounded-full ${geplant(t) ? 'bg-limette' : ''}`} />
      </button>
    ))}
  </div>
);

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
  const [gewaehlt, setGewaehlt] = useState<Tag | null>(null);
  const [zeigeVorbei, setZeigeVorbei] = useState(false);
  const [vorher, setVorher] = useState<Rueckweg | null>(offenerRueckweg);
  useEffect(() => vergissRueckweg, []);
  const { tu, fehler, laeuft } = useAktion();
  const mahlzeiten = daten?.mahlzeiten;
  const fehltListe = daten?.gespeichert?.fehlt;
  const fehlt = useMemo(() => new Set(fehltListe), [fehltListe]);
  const liste = useMemo(() => mahlzeiten && einkaufsliste(mahlzeiten, KATALOG, fehlt), [mahlzeiten, fehlt]);
  const nichtsPasst = useMemo(() => ![...KATALOG.rezepte.values()].some((r) => r.planbar && passt(r, profil, KATALOG)), [profil]);

  // Lädt die Texte der geplanten Gerichte schon jetzt, damit sie später auch ohne Internet da sind.
  useEffect(() => {
    for (const { rezeptId } of mahlzeiten ?? []) {
      const rezept = KATALOG.rezepte.get(rezeptId)!;
      ladeDetail(rezept).catch(() => undefined);
      holeFoto(rezept);
    }
  }, [mahlzeiten]);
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
  const kommende = tage.filter((t) => t >= heute);
  const vergangene = tage.filter((t) => t < heute && gerichtAm(t));
  const naechster = kommende.find(gerichtAm);
  const zeile = (t: Tag) => {
    const gericht = gerichtAm(t);
    return gericht
      ? <Tageskarte key={`${t}${gericht.rezeptId}`} gericht={gericht} heute={heute} personen={profil.personen} naechstes={t === naechster} onAendern={() => setBlattTag(t)} />
      : <Leertag key={t} tag={t} heute={heute} text={leer(t)} onAendern={() => setBlattTag(t)} />;
  };
  const zuTag = (t: Tag) => {
    setGewaehlt(t);
    if (t < heute) setZeigeVorbei(true);
    // Erst nach dem Zeichnen, damit auch eben Aufgeklapptes schon da ist.
    setTimeout(() => document.getElementById(`tag-${t}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  return (
    <main className="pb-52">
      <Wochenkopf {...wahl}>
        {mahlzeiten.length > 0 && <Kosten kosten={liste.summe} geschaetzt={liste.geschaetzt} profil={profil} />}
        <Tagesleiste tage={tage} heute={heute} geplant={(t) => !!gerichtAm(t)} gewaehlt={gewaehlt && tage.includes(gewaehlt) ? gewaehlt : tage.find((t) => t === heute)} onTag={zuTag} />
      </Wochenkopf>
      <div className="mx-auto max-w-xl px-4 pt-4">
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
          <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-limette text-auf-limette"><Symbol name="woche" className="size-8" /></span>
          <p className="mx-auto mt-4 max-w-xs text-lg">
            {vorbei ? 'In dieser Woche war nichts geplant.' : kannPlanen ? 'Diese Woche ist noch leer.' : 'In dieser Woche ist kein Kochtag mehr übrig.'}
          </p>
          {!vorbei && !nichtsPasst && (kannPlanen
            ? <Knopf className="mt-5 text-lg" disabled={laeuft} onClick={() => planen()}>{laeuft ? 'Plant …' : 'Woche planen'}</Knopf>
            : <Knopf className="mt-5" onClick={() => wahl.blaettere(1)}>Zur nächsten Woche</Knopf>)}
        </div>
      ) : (
        <>
          <ol aria-label="Wochenplan" aria-busy={laeuft} className={`mt-1 grid grid-cols-1 gap-4 transition-opacity ${laeuft ? 'opacity-50' : ''}`}>
            {(vorbei ? tage : kommende).map(zeile)}
          </ol>
          {!vorbei && vergangene.length > 0 && (
            <details open={zeigeVorbei} onToggle={(e) => setZeigeVorbei(e.currentTarget.open)} className="mt-5">
              <summary className="flex min-h-11 items-center px-1 font-semibold text-grau underline decoration-rand underline-offset-4">Schon vorbei ({vergangene.length})</summary>
              <ul className="mt-2 grid grid-cols-1 gap-4">{vergangene.map(zeile)}</ul>
            </details>
          )}
          <Leiste>
            {kannPlanen && (
              <button type="button" aria-label="Neu planen" title="Neu planen" disabled={laeuft} onClick={() => (abgehakt > 0 ? setNachfrage(true) : planen())} className="grid size-(--knopf) shrink-0 place-items-center rounded-full bg-blatt shadow-hoch ring-1 ring-linie active:brightness-95 disabled:opacity-60">
                <Symbol name="neu" className="size-[min(1.5rem,7vw)]" />
              </button>
            )}
            <Knopflink href="#/einkauf" symbol="liste" className="fest grow !shadow-hoch">Einkaufsliste <span className="text-[0.83em] font-medium">{offen === 0 ? 'alles da' : `${offen} offen`}</span></Knopflink>
          </Leiste>
        </>
      )}
      </div>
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
    <main aria-busy className="pb-56">
      <Wochenkopf {...wahl} titel={titel} />
      <div role="status" className="mx-auto mt-4 grid max-w-xl gap-4 px-4">
        <span className="sr-only">Lädt …</span>
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-32 rounded-3xl bg-blatt" />)}
      </div>
    </main>
  );
}
