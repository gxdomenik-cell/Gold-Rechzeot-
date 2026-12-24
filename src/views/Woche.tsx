import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { KATALOG } from '../data/katalog';
import { tagImMonat, tagKurz, tagLang, tagUndMonat, wochentag, wochentage } from '../domain/datum';
import { einkaufsliste } from '../domain/einkauf';
import { passt } from '../domain/filter';
import { euro, summe } from '../domain/format';
import { formText } from '../domain/texte';
import type { Mahlzeit, Profil, Tag } from '../domain/typen';
import { mahlzeitenDerWoche, plane, setzeFest, setzePortionen, speichereProfil, stelleWiederHer, streiche, verschiebeGericht, type Sicherung } from '../store/aktionen';
import { db, leererStand } from '../store/db';
import { gehe, useAktion } from '../store/haken';
import { speichere } from '../store/melden';
import { Blatt, Hinweis, Knopf, Wahl, Zaehler, Zeile } from '../ui/bausteine';
import { Bon } from '../ui/Bon';
import { GerichtBild } from '../ui/GerichtBild';
import { konflikte, Konflikthinweis } from '../ui/Konflikte';
import { Symbol } from '../ui/Symbol';
import { Wochenkopf, type Wochenwahl } from '../ui/Wochenkopf';

function TagZeile({ tag, heute, gericht, personen, leer, onFest, onMenue }: { tag: Tag; heute: Tag; personen: number; gericht?: Mahlzeit; leer: string; onFest: (m: Mahlzeit) => void; onMenue: (m: Mahlzeit) => void }) {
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
                type="button" aria-pressed={gericht.fest} aria-label={`${gericht.fest ? 'Festgehalten' : 'Festhalten'}: ${rezept.titel}`} onClick={() => onFest(gericht)}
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
              onClick={() => speichere(verschiebeGericht(start, gericht.tag, t), onZu)}
            />
          );
        })}
      </div>
    );
  }
  return (
    <>
      <p className="mb-2 font-semibold">Für wie viele Personen?</p>
      <Zaehler name="Portionen" wert={gericht.portionen} min={1} max={12} anzeige={String(gericht.portionen)} onChange={(n) => speichere(setzePortionen(start, gericht.tag, n))} />
      <div className="mt-4">
        <Zeile symbol="tausch" titel="Auf einen anderen Tag legen" onClick={() => setVerschieben(true)} />
        <Zeile symbol="rezepte" titel="Rezept ansehen" onClick={() => gehe(`rezepte/${rezept.id}/${gericht.portionen}`)} />
        <Zeile symbol="zu" titel="Gericht streichen" text="Der Tag bleibt frei, bis du neu planst." onClick={() => speichere(streiche(start, gericht.tag), onZu)} />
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
  const [nachfrage, setNachfrage] = useState(false);
  const [vorher, setVorher] = useState<{ start: Tag; plan: string; sicherung: Sicherung } | null>(null);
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
  const unpassend = konflikte(mahlzeiten, profil, heute);
  const nichtsPasst = ![...KATALOG.rezepte.values()].some((r) => passt(r, profil, KATALOG));
  const abgehakt = liste.gruppen.flatMap((g) => g.positionen).filter((p) => stand.erledigt[p.zutat.id] !== undefined).length;
  const menueGericht = mahlzeiten.find((m) => m.tag === menueTag);
  const planen = (o?: Parameters<typeof plane>[1]) => {
    setNachfrage(false);
    void tu(async () => {
      const sicherung = await plane(start, o);
      const danach = await mahlzeitenDerWoche(start);
      setVorher(sicherung.mahlzeiten.length > 0 ? { start, plan: JSON.stringify(danach), sicherung } : null);
    });
  };
  // Rückgängig geht nur, solange am neuen Plan noch nichts geändert wurde.
  const zurueck = vorher?.start === start && vorher.plan === JSON.stringify(mahlzeiten) ? vorher.sicherung : null;
  const leer = (t: Tag) => {
    if (stand.leereTage.includes(t) && t >= heute) return 'Kein weiteres Gericht passt zu deinen Angaben.';
    if (t < heute) return 'Nichts geplant';
    return profil.kochtage.includes(wochentag(t)) ? 'Noch nichts geplant' : 'Kein Kochtag';
  };

  return (
    <main className="mx-auto max-w-xl px-4 pb-56">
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
        {stand.entfernt.length > 0 && unpassend.length === 0 && !vorbei && (
          <Hinweis titel={`${stand.leereTage.length > 0 ? 'Entfernt' : 'Ersetzt'}, weil es nicht mehr zu dir passt:`}><p>{stand.entfernt.map((id) => KATALOG.rezepte.get(id)?.titel ?? id).join(', ')}</p></Hinweis>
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
        <div className="mt-6 text-center">
          <div className="bandende mx-auto w-52 bg-blatt px-6 pt-8 pb-14">
            {tage.map((t) => <div key={t} className="flex h-8 items-center gap-3 border-t-2 border-dashed border-linie text-left font-titel font-bold text-grau first:border-t-0">{tagKurz(t)}</div>)}
          </div>
          <p className="mx-auto mt-6 max-w-xs text-lg">
            {vorbei ? 'In dieser Woche war nichts geplant.' : kannPlanen ? 'Diese Woche ist noch leer.' : 'In dieser Woche ist kein Kochtag mehr übrig.'}
          </p>
          {!vorbei && !nichtsPasst && (kannPlanen
            ? <Knopf className="mt-4 text-lg" disabled={laeuft} onClick={() => planen()}>{laeuft ? 'Plant …' : 'Woche planen'}</Knopf>
            : <Knopf className="mt-4" onClick={() => wahl.blaettere(1)}>Zur nächsten Woche</Knopf>)}
        </div>
      ) : (
        <ol aria-busy={laeuft} className={`bandende mt-3 rounded-t-2xl bg-blatt pb-6 transition-opacity ${laeuft ? 'opacity-50' : ''}`}>
          {tage.map((t) => {
            const gericht = mahlzeiten.find((m) => m.tag === t);
            return <TagZeile key={`${t}${gericht?.rezeptId}`} tag={t} heute={heute} gericht={gericht} personen={profil.personen} leer={leer(t)} onFest={(m) => speichere(setzeFest(start, m.tag, !m.fest))} onMenue={(m) => setMenueTag(m.tag)} />;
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
            {kannPlanen && <Knopf symbol="neu" disabled={laeuft} onClick={() => (abgehakt > 0 ? setNachfrage(true) : planen())} className="max-w-full grow !px-4">Neu planen</Knopf>}
          </div>
          {zurueck && (
            <p role="status" className="mt-1 -mb-1 flex flex-wrap items-center justify-between gap-x-3">
              <span>Neuer Plan steht.</span>
              <button type="button" disabled={laeuft} onClick={() => void tu(() => stelleWiederHer(start, zurueck))} className="min-h-11 rounded-lg px-2 font-bold underline underline-offset-4">Rückgängig</button>
            </p>
          )}
        </Bon>
      )}

      <Blatt titel="Trotzdem neu planen?" offen={nachfrage} onZu={() => setNachfrage(false)}>
        <p>{abgehakt === 1 ? '1 Artikel ist' : `${abgehakt} Artikel sind`} schon abgehakt. Neue Gerichte brauchen andere Zutaten. Was du schon gekauft hast und dann nicht mehr brauchst, fehlt in der neuen Summe.</p>
        <p className="mt-2 text-grau">Halte Gerichte fest, für die du schon eingekauft hast.</p>
        <div className="mt-5 grid gap-2">
          <Knopf onClick={() => planen()}>Neu planen</Knopf>
          <Knopf art="zweit" onClick={() => setNachfrage(false)}>Abbrechen</Knopf>
        </div>
      </Blatt>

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
