import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { KATALOG } from '../data/katalog';
import { tagImMonat, tagKurz, tagLang, tagUndMonat, wochentag, wochentage } from '../domain/datum';
import { einkaufsliste } from '../domain/einkauf';
import { ausschluesse, type Ausschluss } from '../domain/filter';
import { euro, summe } from '../domain/format';
import { ALLERGEN, formText, GERAET } from '../domain/texte';
import type { Mahlzeit, Profil, Tag } from '../domain/typen';
import { mahlzeitenDerWoche, plane, setzeFest, setzePortionen, speichereProfil, streiche, verschiebeGericht } from '../store/aktionen';
import { db, leererStand } from '../store/db';
import { gehe, useAktion } from '../store/haken';
import { Blatt, Hinweis, Knopf, Wahl, Zaehler, Zeile } from '../ui/bausteine';
import { Bon } from '../ui/Bon';
import { GerichtBild } from '../ui/GerichtBild';
import { Symbol } from '../ui/Symbol';
import { Wochenkopf, type Wochenwahl } from '../ui/Wochenkopf';

export function grundText(a: Ausschluss): string {
  switch (a.art) {
    case 'allergen': return `${a.sicher ? 'enthält' : 'kann je nach Hersteller enthalten:'} ${ALLERGEN[a.allergen]} (${a.zutat.name})`;
    case 'ernaehrung': return `passt nicht zu deiner Ernährung (${a.zutat.name})`;
    case 'abgelehnt': return `enthält ${a.zutat.name}, das magst du nicht`;
    case 'geraet': return `braucht: ${GERAET[a.geraet]}`;
    case 'unbekannt': return 'hat eine unbekannte Zutat';
  }
}

function TagZeile({ tag, heute, gericht, personen, leer, onMenue }: { tag: Tag; heute: Tag; personen: number; gericht?: Mahlzeit; leer: string | null; onMenue: (m: Mahlzeit) => void }) {
  const rezept = gericht && KATALOG.rezepte.get(gericht.rezeptId);
  const istHeute = tag === heute;
  const vorbei = tag < heute;
  return (
    <li className={`grid grid-cols-[3.25rem_1fr] border-t-2 border-dashed border-linie first:border-t-0 ${istHeute ? 'bg-tomate-hell/60' : ''}`}>
      <div className={`flex flex-col items-center border-r border-linie ${rezept ? 'pt-3.5' : 'justify-center py-2'}`}>
        <span className="sr-only">{tagLang(tag)}, {tagUndMonat(tag)}{istHeute && ', heute'}</span>
        <span aria-hidden className={`font-titel leading-none font-bold ${istHeute ? 'text-tomate' : ''}`}>{tagKurz(tag)}</span>
        <span aria-hidden className={`mt-1 font-bon text-[0.9375rem] leading-none ${istHeute ? 'font-semibold text-tomate' : 'text-grau'}`}>{tagImMonat(tag)}</span>
      </div>
      {rezept ? (
        <div className={`neu min-w-0 py-2 pr-1 pl-3 ${vorbei ? 'opacity-75' : ''}`}>
          <a href={`#/rezepte/${rezept.id}/${gericht.portionen}`} className="flex flex-wrap items-start gap-3 rounded-lg pt-1">
            <span className="min-w-0 flex-[1_1_7.5rem]">
              <span className="block font-titel text-[1.1875rem] leading-[1.2] font-bold text-balance hyphens-auto">{rezept.titel}</span>
              <span className="mt-1 block text-[0.9375rem] leading-snug text-grau">
                {rezept.zeit.gesamt} Min., {formText(rezept, KATALOG)}{gericht.portionen !== personen && <>, <b className="whitespace-nowrap">{gericht.portionen === 1 ? '1 Portion' : `${gericht.portionen} Portionen`}</b></>}
              </span>
            </span>
            <GerichtBild rezept={rezept} className="mr-2 size-[4.75rem] shrink-0" />
          </a>
          {!vorbei && (
            <div className="-ml-2 flex flex-wrap">
              <button
                type="button" aria-pressed={gericht.fest} aria-label={`${gericht.fest ? 'Festgehalten' : 'Festhalten'}: ${rezept.titel}`} onClick={() => void setzeFest(tag, !gericht.fest)}
                className={`flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[0.9375rem] font-semibold active:bg-linie/50 ${gericht.fest ? 'text-kraut' : 'text-grau'}`}
              >
                <Symbol name="fest" className={`size-5 ${gericht.fest ? 'fill-senf' : ''}`} />
                {gericht.fest ? 'Festgehalten' : 'Festhalten'}
              </button>
              <button type="button" aria-label={`Ändern: ${rezept.titel}`} onClick={() => onMenue(gericht)} className="flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[0.9375rem] font-semibold text-grau active:bg-linie/50">
                <Symbol name="mehr" className="size-5" />Ändern
              </button>
            </div>
          )}
        </div>
      ) : (
        <p className="flex min-h-12 items-center px-3 text-[0.9375rem] text-grau">{leer}</p>
      )}
    </li>
  );
}

function GerichtMenue({ gericht, tage, heute, mahlzeiten, start, onZu }: { gericht: Mahlzeit; tage: Tag[]; heute: Tag; mahlzeiten: Mahlzeit[]; start: Tag; onZu: () => void }) {
  const [verschieben, setVerschieben] = useState(false);
  const rezept = KATALOG.rezepte.get(gericht.rezeptId);
  if (!rezept) return null;
  if (verschieben) {
    return (
      <div className="grid gap-2">
        <p className="text-grau">Liegt dort schon ein Gericht, tauschen beide den Platz.</p>
        {tage.filter((t) => t >= heute && t !== gericht.tag).map((t) => {
          const dort = mahlzeiten.find((m) => m.tag === t);
          return (
            <Wahl
              key={t} an={false} titel={tagLang(t)} text={dort ? KATALOG.rezepte.get(dort.rezeptId)?.titel : 'noch frei'}
              onClick={() => void verschiebeGericht(start, gericht.tag, t).then(onZu)}
            />
          );
        })}
      </div>
    );
  }
  return (
    <>
      <p className="mb-2 font-semibold">Für wie viele Personen?</p>
      <Zaehler name="Portionen" wert={gericht.portionen} min={1} max={12} anzeige={String(gericht.portionen)} onChange={(n) => void setzePortionen(start, gericht.tag, n)} />
      <div className="mt-4">
        <Zeile symbol="tausch" titel="Auf einen anderen Tag legen" onClick={() => setVerschieben(true)} />
        <Zeile symbol="rezepte" titel="Rezept ansehen" onClick={() => gehe(`rezepte/${rezept.id}/${gericht.portionen}`)} />
        <Zeile symbol="zu" titel="Gericht streichen" text="Der Tag bleibt frei, bis du neu planst." onClick={() => void streiche(start, gericht.tag).then(onZu)} />
      </div>
    </>
  );
}

export function Woche({ profil, wahl }: { profil: Profil; wahl: Wochenwahl }) {
  const { start, heute } = wahl;
  const daten = useLiveQuery(async () => ({
    start,
    mahlzeiten: await mahlzeitenDerWoche(start),
    stand: (await db.wochen.get(start)) ?? leererStand(start),
  }), [start]);
  const [menueTag, setMenueTag] = useState<Tag | null>(null);
  const { tu, fehler, laeuft } = useAktion();
  const mahlzeiten = daten?.mahlzeiten;
  const fehlt = daten?.stand.fehlt;
  const liste = useMemo(() => mahlzeiten && einkaufsliste(mahlzeiten, KATALOG, new Set(fehlt)), [mahlzeiten, fehlt]);

  if (!daten || !mahlzeiten || !liste) return <Geruest wahl={wahl} />;

  const tage = wochentage(start);
  const { stand } = daten;
  const vorbei = tage[6]! < heute;
  const kannPlanen = tage.some((t) => t >= heute && profil.kochtage.includes(wochentag(t)));
  const rest = profil.budgetCent - liste.summe;
  const konflikte = mahlzeiten.filter((m) => m.tag >= heute).flatMap((m) => {
    const rezept = KATALOG.rezepte.get(m.rezeptId);
    const gruende = rezept ? ausschluesse(rezept, profil, KATALOG) : [];
    return rezept && gruende.length > 0 ? [{ tag: m.tag, titel: rezept.titel, grund: grundText(gruende[0]!) }] : [];
  });
  const menueGericht = mahlzeiten.find((m) => m.tag === menueTag);
  const planen = (o?: Parameters<typeof plane>[1]) => void tu(() => plane(start, o));
  const leer = (t: Tag) => {
    if (stand.leereTage.includes(t) && t >= heute) return 'Kein weiteres Gericht passt zu deinen Angaben';
    if (t < heute) return 'Nichts geplant';
    return profil.kochtage.includes(wochentag(t)) ? 'Noch nichts geplant' : 'Kein Kochtag';
  };

  return (
    <main className="mx-auto max-w-xl px-4 pb-56">
      <Wochenkopf {...wahl} />
      <div className="space-y-3">
        {fehler && <Hinweis art="fehler" role="alert" titel="Das hat nicht geklappt."><p>Dein bisheriger Plan ist unverändert. Versuch es noch einmal.</p></Hinweis>}
        {konflikte.length > 0 && (
          <Hinweis art="fehler" role="alert" titel={konflikte.length === 1 ? 'Ein Gericht passt nicht mehr zu deinen Angaben.' : `${konflikte.length} Gerichte passen nicht mehr zu deinen Angaben.`}>
            <ul className="space-y-1">
              {konflikte.map((k) => <li key={k.tag}><b>{tagLang(k.tag)}:</b> {k.titel} {k.grund}.</li>)}
            </ul>
            <Knopf disabled={laeuft} onClick={() => planen({ nurUnpassende: true })}>Unpassende ersetzen</Knopf>
          </Hinweis>
        )}
        {stand.entfernt.length > 0 && konflikte.length === 0 && !vorbei && (
          <Hinweis titel="Ersetzt, weil es nicht mehr zu dir passt:"><p>{stand.entfernt.map((id) => KATALOG.rezepte.get(id)?.titel ?? id).join(', ')}</p></Hinweis>
        )}
        {rest < 0 && !vorbei && (
          <Hinweis art="fehler" role="alert" titel={`Dieser Plan liegt ${euro(-rest)} über deinem Budget.`}>
            {stand.loesungen.length > 0 && <p>Billiger geht es mit deinen Angaben nicht. Das hilft:</p>}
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
        <div className="mt-6 text-center">
          <div className="bandende mx-auto w-52 bg-blatt px-6 pt-8 pb-14">
            {tage.map((t) => <div key={t} className="flex h-8 items-center gap-3 border-t-2 border-dashed border-linie text-left font-titel font-bold text-grau first:border-t-0">{tagKurz(t)}</div>)}
          </div>
          <p className="mx-auto mt-6 max-w-xs text-lg">
            {vorbei ? 'In dieser Woche war nichts geplant.' : kannPlanen ? 'Diese Woche ist noch leer.' : 'In dieser Woche ist kein Kochtag mehr übrig.'}
          </p>
          {!vorbei && (kannPlanen
            ? <Knopf className="mt-4 text-lg" disabled={laeuft} onClick={() => planen()}>{laeuft ? 'Plant …' : 'Woche planen'}</Knopf>
            : <Knopf className="mt-4" onClick={() => wahl.blaettere(1)}>Zur nächsten Woche</Knopf>)}
        </div>
      ) : (
        <ol aria-busy={laeuft} className={`bandende mt-3 rounded-t-2xl bg-blatt pb-6 transition-opacity ${laeuft ? 'opacity-50' : ''}`}>
          {tage.map((t) => {
            const gericht = mahlzeiten.find((m) => m.tag === t);
            return <TagZeile key={`${t}${gericht?.rezeptId}`} tag={t} heute={heute} gericht={gericht} personen={profil.personen} leer={leer(t)} onMenue={(m) => setMenueTag(m.tag)} />;
          })}
        </ol>
      )}

      {mahlzeiten.length > 0 && (
        <Bon>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="min-w-0 flex-[1_1_9rem] font-bon" role="status">
              <p className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span className="text-xl font-semibold tabular-nums">{summe(liste.summe, liste.geschaetzt)}</span>
                <span className={`text-[0.9375rem] tabular-nums ${rest < 0 ? 'font-semibold text-tomate' : 'text-grau'}`}>{rest < 0 ? `${euro(-rest)} zu viel` : `${euro(rest)} übrig`}</span>
              </p>
              <div aria-hidden className="mt-1.5 h-2 overflow-hidden rounded-full bg-linie">
                <div className={`h-full rounded-full transition-[width] duration-300 ${rest < 0 ? 'bg-tomate' : 'bg-kraut'}`} style={{ width: `${Math.min(100, (liste.summe / profil.budgetCent) * 100)}%` }} />
              </div>
            </div>
            {kannPlanen && <Knopf symbol="neu" disabled={laeuft} onClick={() => planen()} className="max-w-full grow !px-4">Neu planen</Knopf>}
          </div>
        </Bon>
      )}

      <Blatt titel={KATALOG.rezepte.get(menueGericht?.rezeptId ?? '')?.titel ?? ''} offen={!!menueGericht} onZu={() => setMenueTag(null)}>
        {menueGericht && <GerichtMenue key={menueGericht.tag} gericht={menueGericht} tage={tage} heute={heute} mahlzeiten={mahlzeiten} start={start} onZu={() => setMenueTag(null)} />}
      </Blatt>
    </main>
  );
}

export function Geruest({ wahl, titel }: { wahl: Wochenwahl; titel?: string }) {
  return (
    <main aria-busy className="mx-auto max-w-xl px-4 pb-56">
      <Wochenkopf {...wahl} titel={titel} />
      <div role="status" className="mt-3 space-y-px overflow-hidden rounded-2xl">
        <span className="sr-only">Lädt …</span>
        {[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-28 bg-blatt" />)}
      </div>
    </main>
  );
}
