import { useLiveQuery } from 'dexie-react-hooks';
import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from 'react';
import { KATALOG } from '../data/katalog';
import { ladeDetail } from '../data/sammlung';
import { plusTage, tagLang, tagUndMonat, wochenstart } from '../domain/datum';
import { einkaufsliste, preisJePortion } from '../domain/einkauf';
import { allergeneImRezept, ausschluesse, ernaehrungsform, passt } from '../domain/filter';
import { bedarf } from '../domain/kueche';
import { dauer, euro, nichtUmgerechnet, skaliereZeile, summe } from '../domain/format';
import { ALLERGEN, ART, bleibtRoh, GERAET, kochhinweise, merkmale, ROHWARNUNG } from '../domain/texte';
import { ARTEN, type Art, type Profil, type Rezept, type Rezeptdetail, type Tag } from '../domain/typen';
import { ladeFavoriten, mahlzeitenDerWoche, planeEin, setzeFavorit } from '../store/aktionen';
import { zurueck } from '../store/haken';
import { speichere } from '../store/melden';
import { Blatt, Hinweis, Knopf, Knopflink, Merkmale, SymbolKnopf, Wahl, Zaehler } from '../ui/bausteine';
import { Bildkachel, Gerichtfoto, grundton } from '../ui/GerichtBild';
import { Geraetebild } from '../ui/Geraetebild';
import { grundText, hauptgrund } from '../ui/Konflikte';
import { Leiste } from '../ui/Leiste';
import { Symbol } from '../ui/Symbol';

const FILTER = {
  passend: 'Passt zu mir', favoriten: 'Favoriten', schnell: 'Bis 30 Minuten', vegetarisch: 'Vegetarisch', vegan: 'Vegan',
} as const;
type Filter = keyof typeof FILTER;
const SEITE = 40;

// Bleibt erhalten, wenn man aus einem Rezept zurückkommt.
interface Suchstand { suche: string; an: Filter[]; art: Art | null; zeige: number; hoehe: number }
let gemerkt: Suchstand = { suche: '', an: ['passend'], art: 'haupt', zeige: SEITE, hoehe: 0 };

const klein = (s: string) => s.toLocaleLowerCase('de');
const texte = new Map<string, string>();
/** Wird erst beim Suchen gebaut und dann behalten. */
function suchtext(r: Rezept): string {
  let t = texte.get(r.id);
  if (t === undefined) {
    t = klein([r.titel, ...r.zutaten.flatMap(({ id }) => (id.startsWith('!') ? [] : [KATALOG.zutaten.get(id)?.name ?? '', ...(KATALOG.zutaten.get(id)?.synonyme ?? [])]))].join(' '));
    texte.set(r.id, t);
  }
  return t;
}

const Chip = ({ an, onClick, children }: { an: boolean; onClick: () => void; children: string }) => (
  <button type="button" aria-pressed={an} onClick={onClick} className={`min-h-11 shrink-0 rounded-full px-4 text-[0.9375rem] font-semibold whitespace-nowrap transition ${an ? 'bg-wahl text-auf-wahl' : 'bg-blatt ring-1 ring-linie ring-inset'}`}>
    {children}
  </button>
);
const REIHE = '-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]';

export function Rezeptliste({ profil, ziel }: { profil: Profil; ziel?: Tag }) {
  const [stand, setStand] = useState(gemerkt);
  const favoriten = useLiveQuery(ladeFavoriten);
  const { suche, an, art, zeige } = stand;
  const setze = (neu: Partial<Suchstand>) => setStand((s) => (gemerkt = { ...s, zeige: SEITE, ...neu }));
  useEffect(() => {
    scrollTo(0, gemerkt.hoehe);
    const merke = () => { gemerkt.hoehe = scrollY; };
    addEventListener('scroll', merke, { passive: true });
    return () => removeEventListener('scroll', merke);
  }, []);

  const gesucht = useDeferredValue(suche);
  const treffer = useMemo(() => {
    const worte = klein(gesucht).split(/\s+/).filter(Boolean);
    const liste = [...KATALOG.rezepte.values()].filter((r) => {
      if (art && r.art !== art) return false;
      if (an.includes('schnell') && (r.minuten === 0 || r.minuten > 30)) return false;
      if (an.includes('favoriten') && !favoriten?.has(r.id)) return false;
      if (an.includes('passend') && !passt(r, profil, KATALOG)) return false;
      if (an.includes('vegetarisch') || an.includes('vegan')) {
        const form = ernaehrungsform(r, KATALOG);
        if (form !== 'vegan' && (an.includes('vegan') || form !== 'vegetarisch')) return false;
      }
      return worte.every((w) => suchtext(r).includes(w));
    });
    // Treffer im Titel zuerst.
    const imTitel = (r: Rezept) => worte.every((w) => klein(r.titel).includes(w));
    return worte.length > 0 ? [...liste.filter(imTitel), ...liste.filter((r) => !imTitel(r))] : liste;
  }, [gesucht, an, art, favoriten, profil]);

  return (
    <main className="mx-auto max-w-xl px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-32">
      <h1 className="text-[2rem] leading-none font-extrabold">{ziel ? `Was gibt es am ${tagLang(ziel)}?` : 'Rezepte'}</h1>
      <label className="mt-4 flex min-h-13 items-center gap-2.5 rounded-full bg-blatt px-5 shadow-karte focus-within:outline-3 focus-within:outline-kraut">
        <Symbol name="suche" className="size-5" />
        <span className="sr-only">Rezepte suchen</span>
        <input type="search" value={suche} onChange={(e) => setze({ suche: e.target.value, ...(suche === '' && { art: null }) })} placeholder="Gericht oder Zutat" className="min-h-12 min-w-0 flex-1 bg-transparent outline-none placeholder:text-grau" />
      </label>
      <div role="group" aria-label="Art" className={`mt-3 ${REIHE}`}>
        <Chip an={art === null} onClick={() => setze({ art: null })}>Alle</Chip>
        {ARTEN.map((a) => <Chip key={a} an={art === a} onClick={() => setze({ art: a })}>{ART[a]}</Chip>)}
      </div>
      <div role="group" aria-label="Filter" className={`mt-1 ${REIHE}`}>
        {(Object.keys(FILTER) as Filter[]).map((f) => <Chip key={f} an={an.includes(f)} onClick={() => setze({ an: an.includes(f) ? an.filter((x) => x !== f) : [...an, f] })}>{FILTER[f]}</Chip>)}
      </div>
      <p role="status" className="mt-3 text-grau">{treffer.length === 1 ? '1 Rezept' : `${treffer.length.toLocaleString('de-DE')} Rezepte`}</p>
      {treffer.length === 0 ? (
        <div className="mt-4 rounded-3xl bg-blatt p-6 text-center shadow-karte">
          <p className="text-lg">{an.includes('favoriten') && favoriten?.size === 0 ? 'Du hast noch keine Favoriten. Tippe in einem Rezept auf das Herz.' : 'Dazu gibt es kein Rezept.'}</p>
          {suche !== '' && (an.length > 0 || art !== null)
            ? <Knopf art="zweit" className="mt-3" onClick={() => setze({ an: [], art: null })}>Ohne Filter suchen</Knopf>
            : <Knopf art="zweit" className="mt-3" onClick={() => setze({ suche: '', an: [], art: null })}>Alle zeigen</Knopf>}
        </div>
      ) : (
        <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3">
          {treffer.slice(0, zeige).map((r) => {
            const grund = an.includes('passend') ? undefined : hauptgrund(ausschluesse(r, profil, KATALOG));
            const preis = preisJePortion(r, profil.personen, KATALOG);
            return (
              <li key={r.id}>
                <a href={`#/rezepte/${r.id}${ziel ? `/${profil.personen}/${ziel}` : ''}`} className="relative flex h-full flex-col overflow-hidden rounded-3xl bg-blatt shadow-karte active:brightness-95">
                  <span className="relative">
                    <Bildkachel rezept={r} className="h-36" bild="size-40" />
                    {r.foto?.eigen === false && <span className="absolute bottom-1.5 left-1.5 rounded-full bg-blatt/90 px-2 py-0.5 text-[0.75rem] font-semibold">Beispielfoto</span>}
                  </span>
                  <span className="flex flex-1 flex-col p-3">
                    <span className="block leading-snug font-bold tracking-tight hyphens-auto">{r.titel}</span>
                    <span className="mt-1.5 flex flex-wrap gap-1"><Merkmale liste={merkmale(r, KATALOG, preis).slice(0, 2)} /></span>
                    {grund && <span className="mt-1.5 block text-[0.875rem] leading-snug font-semibold text-tomate">Passt nicht: {grundText(grund)}</span>}
                    <span className="mt-auto flex flex-wrap justify-between gap-x-2 pt-2 text-[0.875rem]">
                      <span className="text-grau">{r.minuten > 0 ? dauer(r.minuten) : 'ohne Zeitangabe'}</span>
                      {preis !== null && <span className="font-bold tabular-nums">ca. {euro(preis)}</span>}
                    </span>
                  </span>
                  {favoriten?.has(r.id) && <span className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-blatt"><Symbol name="herz" className="size-4.5 fill-tomate text-tomate" /></span>}
                </a>
              </li>
            );
          })}
        </ul>
      )}
      {treffer.length > zeige && <Knopf art="zweit" className="mt-4 w-full" onClick={() => setze({ zeige: zeige + SEITE })}>Mehr zeigen</Knopf>}
    </main>
  );
}

const ungeprueft = (r: Rezept) => r.zutaten.filter(({ id }) => KATALOG.zutaten.get(id)?.ungeprueft);

/** Zutatentexte und Schritte übernommener Rezepte liegen in eigenen Dateien. */
export function useDetail(rezept: Rezept): { detail: Rezeptdetail | null; fehler: boolean; nochmal: () => void } {
  const [detail, setDetail] = useState<Rezeptdetail | null>(null);
  const [fehler, setFehler] = useState(false);
  const [versuch, setVersuch] = useState(0);
  useEffect(() => {
    let aktuell = true;
    ladeDetail(rezept).then((d) => { if (aktuell) setDetail(d); }, () => { if (aktuell) setFehler(true); });
    return () => { aktuell = false; };
  }, [rezept, versuch]);
  return { detail, fehler, nochmal: () => { setFehler(false); setVersuch(versuch + 1); } };
}

function Einplanen({ rezept, profil, heute, portionen, onEingeplant }: { rezept: Rezept; profil: Profil; heute: Tag; portionen: number; onEingeplant: (tag: Tag) => void }) {
  const tage = Array.from({ length: 10 }, (_, i) => plusTage(heute, i));
  const belegt = useLiveQuery(async () => {
    const wochen = [...new Set(tage.map((t) => wochenstart(t, profil.ersterTag)))];
    return new Map((await Promise.all(wochen.map(mahlzeitenDerWoche))).flat().map((m) => [m.tag, m.rezeptId]));
  }, [heute, profil.ersterTag]);
  return (
    <div className="grid gap-2">
      {tage.map((t, i) => {
        const dort = KATALOG.rezepte.get(belegt?.get(t) ?? '');
        return (
          <Wahl
            key={t} an={dort?.id === rezept.id} titel={`${i === 0 ? 'Heute' : i === 1 ? 'Morgen' : tagLang(t)}, ${tagUndMonat(t)}`} text={dort ? `ersetzt: ${dort.titel}` : 'noch frei'}
            onClick={() => speichere(planeEin(wochenstart(t, profil.ersterTag), t, rezept.id, portionen), () => onEingeplant(t))}
          />
        );
      })}
    </div>
  );
}

export const Zutatenliste = ({ zeilen, faktor }: { zeilen: string[]; faktor: number }) => (
  <ul>
    {zeilen.map((z, i) => (z.startsWith('§')
      ? <li key={i} className="pt-5 pb-1 text-lg font-bold tracking-tight">{z.slice(1)}</li>
      : <li key={i} className="border-t border-linie py-3 first:border-t-0">{skaliereZeile(z, faktor)}{faktor !== 1 && nichtUmgerechnet(z) && <span className="text-grau"> (nicht umgerechnet)</span>}</li>))}
  </ul>
);
const RESTE = 'Reste schnell abkühlen, bei höchstens 7\u00a0°C lagern und innerhalb von 2 Tagen aufessen. Beim Aufwärmen überall richtig heiß machen.';

const KARTE = 'rounded-3xl bg-blatt px-4.5 shadow-karte';
const Punkte = ({ texte: t }: { texte: string[] }) => <ul className={`mt-3 list-disc space-y-2 py-4 pl-9 marker:text-rand ${KARTE}`}>{t.map((h) => <li key={h}>{h}</li>)}</ul>;

const Wert = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className="flex flex-col-reverse justify-end px-2 py-1 text-center"><dt className="text-[0.875rem] text-grau">{name}</dt><dd className="font-bold tracking-tight">{children}</dd></div>
);

const ANSICHT = { zutaten: 'Zutaten', zubereitung: 'Zubereitung' } as const;

export function Rezeptseite({ rezept, profil, heute, portionenStart, ziel, onEingeplant }: { rezept: Rezept; profil: Profil; heute: Tag; portionenStart: number; ziel?: Tag; onEingeplant: (tag: Tag) => void }) {
  const [portionen, setPortionen] = useState(portionenStart);
  const [einplanen, setEinplanen] = useState(false);
  const [ansicht, setAnsicht] = useState<keyof typeof ANSICHT>('zutaten');
  const favorit = useLiveQuery(async () => (await ladeFavoriten()).has(rezept.id), [rezept.id]) ?? false;
  const { detail, fehler, nochmal } = useDetail(rezept);
  const faktor = portionen / rezept.portionen;
  const gruende = ausschluesse(rezept, profil, KATALOG);
  const offen = ungeprueft(rezept);
  const geraete = bedarf(rezept, profil.geraete);
  const allergene = allergeneImRezept(offen.length > 0 ? { ...rezept, zutaten: rezept.zutaten.filter((z) => !offen.includes(z)) } : rezept, KATALOG);
  const einkauf = einkaufsliste([{ tag: heute, rezeptId: rezept.id, portionen, fest: false }], KATALOG);
  const jePortion = preisJePortion(rezept, portionen, KATALOG);
  const nichtDa = fehler
    ? <Hinweis art="achtung" role="alert" titel="Das Rezept ließ sich nicht laden."><p>Prüf deine Internetverbindung.</p><Knopf art="zweit" onClick={nochmal}>Noch einmal</Knopf></Hinweis>
    : <p role="status" className="text-grau">Lädt …</p>;

  return (
    <main className="pb-48">
      <div className="relative h-80 overflow-hidden" style={grundton(rezept)}>
        <Gerichtfoto rezept={rezept} eilig alt={rezept.foto?.eigen ? rezept.titel : ''} zeichnung="absolute top-3 left-1/2 size-80 -translate-x-1/2" />
        {rezept.foto?.eigen === false && <p className="absolute inset-x-0 bottom-12"><span className="mx-auto block max-w-xl px-4"><span className="inline-block max-w-full truncate rounded-full bg-blatt/92 px-3 py-1 text-[0.875rem] font-semibold">Beispielfoto{detail?.foto && `: ${detail.foto.zeigt}`}</span></span></p>}
        <div className="relative mx-auto flex max-w-xl justify-between px-4 pt-[calc(0.75rem+env(safe-area-inset-top))]">
          <SymbolKnopf symbol="links" titel="Zurück" onClick={zurueck} className="bg-blatt shadow-hoch" />
          <SymbolKnopf symbol="herz" titel="Favorit" aria-pressed={favorit} onClick={() => speichere(setzeFavorit(rezept.id, !favorit))} className={`bg-blatt shadow-hoch ${favorit ? '[&_svg]:fill-tomate [&_svg]:text-tomate' : ''}`} />
        </div>
      </div>
      <div className="relative mx-auto -mt-9 max-w-xl rounded-t-[2rem] bg-papier px-4 pt-5">
        <div className="flex flex-wrap gap-1.5"><Merkmale gross liste={merkmale(rezept, KATALOG, jePortion)} /></div>
        <h1 className="mt-3 text-[1.875rem] leading-[1.12] font-extrabold hyphens-auto">{rezept.titel}</h1>
        <dl className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] divide-x divide-linie rounded-3xl bg-blatt px-1 py-3 shadow-karte">
          <Wert name={portionen === 1 ? 'Portion' : 'Portionen'}>{portionen}</Wert>
          <Wert name="Zeit">{rezept.minuten > 0 ? dauer(rezept.minuten) : 'im Rezept'}</Wert>
          <Wert name="pro Portion">{jePortion === null ? 'Preis offen' : `ca. ${euro(jePortion)}`}</Wert>
        </dl>
        <div className="mt-4 space-y-3">
          {bleibtRoh(rezept) && <Hinweis art="achtung" titel="Hier bleibt Fleisch oder Fisch roh."><p>{ROHWARNUNG}</p></Hinweis>}
          {offen.length > 0 && (
            <Hinweis art="achtung" titel="Nicht alle Zutaten sind geprüft.">
              <p>Bei {offen.map(({ id }) => id.slice(1)).join(', ')} kennt die App weder Allergene noch Preis. Sieh bei Allergien selbst auf der Packung nach.</p>
            </Hinweis>
          )}
          {gruende.some((g) => !('zutat' in g && g.zutat.ungeprueft)) && (
            <Hinweis art="fehler" titel="Dieses Gericht passt nicht zu deinen Angaben.">
              <ul>{gruende.filter((g) => !('zutat' in g && g.zutat.ungeprueft)).map((g, i) => <li key={i}>Es {grundText(g)}.</li>)}</ul>
            </Hinweis>
          )}
        </div>

        <div role="group" aria-label="Ansicht" className="mt-5 grid grid-cols-2 rounded-full bg-flaeche p-1">
          {(Object.keys(ANSICHT) as (keyof typeof ANSICHT)[]).map((a) => (
            <button key={a} type="button" aria-pressed={ansicht === a} onClick={() => setAnsicht(a)} className={`min-h-12 rounded-full px-2 font-bold transition ${ansicht === a ? 'bg-wahl text-auf-wahl' : ''}`}>{ANSICHT[a]}</button>
          ))}
        </div>

        {ansicht === 'zutaten' ? (
          <>
            <h2 className="sr-only">Zutaten</h2>
            <div className="mt-4">
              <Zaehler name="Portionen" titel={portionen === 1 ? 'Für 1 Portion' : `Für ${portionen} Portionen`} symbol="leute" wert={portionen} min={1} max={12} onChange={setPortionen} anzeige={String(portionen)} />
            </div>
            {detail ? <div className={`mt-3 py-1 ${KARTE}`}><Zutatenliste zeilen={detail.zutaten} faktor={faktor} /></div> : <div className="mt-4">{nichtDa}</div>}
            {einkauf.summe > 0 && (
              <p className="mt-3 px-1 text-[0.9375rem] text-grau">
                {jePortion !== null && 'Der Preis pro Portion zählt nur, was in den Topf kommt. '}Kaufst du nur für dieses Gericht ein, zahlst du {summe(einkauf.summe, einkauf.geschaetzt)} für ganze Packungen. Preise geschätzt, ohne Öl, Gewürze und Ähnliches{einkauf.anzahlOhnePreis > 0 && `, ${einkauf.anzahlOhnePreis === 1 ? 'eine Zutat hat' : `${einkauf.anzahlOhnePreis} Zutaten haben`} keinen Preis`}.
              </p>
            )}

            {geraete.length > 0 && (
              <>
                <h2 className="mt-7 text-xl font-bold">Das brauchst du</h2>
                <ul className={`mt-3 grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-x-3 py-2 ${KARTE}`}>
                  {geraete.map(({ genannt, nimm }) => {
                    const g = nimm && genannt.includes(nimm) ? nimm : genannt[0]!;
                    return (
                      <li key={genannt.join()} className="flex items-center gap-2.5 py-2">
                        <Geraetebild geraet={g} className="size-9 shrink-0" />
                        <span className="min-w-0 leading-tight">
                          <span className="block font-semibold hyphens-auto">{GERAET[g]}</span>
                          {nimm === null
                            ? <span className="block text-[0.875rem] font-semibold text-tomate">fehlt dir</span>
                            : nimm !== g && <span className="block text-[0.875rem] text-grau">geht mit: {GERAET[nimm]}</span>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}

            <h2 className="mt-7 text-xl font-bold">Allergene</h2>
            <div className={`mt-3 py-2 ${KARTE}`}>
              {allergene.length > 0 ? (
                <ul>
                  {allergene.map((a) => <li key={a.allergen} className="border-t border-linie py-2 first:border-t-0"><b>{ALLERGEN[a.allergen]}</b>{!a.sicher && ', je nach Hersteller'} <span className="text-grau">({a.zutaten.map((z) => (a.sicher ? z : z.replace('evtl. ', ''))).join(', ')})</span></li>)}
                </ul>
              ) : offen.length === 0 && <p className="py-2">In den Zutaten ist keines der 14 kennzeichnungspflichtigen Allergene bekannt.</p>}
              {offen.length > 0 && <p className="py-2 font-semibold">Die Liste ist unvollständig, weil Zutaten ungeprüft sind.</p>}
            </div>
            <p className="mt-3 px-1 text-[0.9375rem] text-grau">Aus den Zutaten abgeleitet. Verbindlich ist immer die Angabe auf der Packung, auch bei Spuren.</p>
          </>
        ) : (
          <>
            <h2 className="mt-6 text-xl font-bold">So geht’s</h2>
            {faktor !== 1 && <p className="mt-1 text-[0.9375rem] text-grau">Mengen in den Schritten gelten für {rezept.portionen} {rezept.portionen === 1 ? 'Portion' : 'Portionen'}, wie im Original.</p>}
            {!detail && <div className="mt-4">{nichtDa}</div>}
            <ol className="mt-4">
              {detail?.schritte.map((text, i, alle) => (
                <li key={i} className="relative grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3 pb-6">
                  {i < alle.length - 1 && <span aria-hidden className="absolute top-10 bottom-1 left-[1.0625rem] border-l-2 border-dashed border-rand/40" />}
                  <span aria-hidden className="grid size-9 place-items-center rounded-full bg-limette font-extrabold text-auf-limette">{i + 1}</span>
                  <p className="pt-1 text-[1.0625rem] hyphens-auto">{text}</p>
                </li>
              ))}
            </ol>
            <h2 className="mt-3 text-xl font-bold">Gut zu wissen</h2>
            <Punkte texte={[...(detail?.tipps ?? []), ...kochhinweise(rezept, KATALOG), RESTE]} />
          </>
        )}
        <p className="mt-7 border-t border-linie px-1 pt-4 text-[0.9375rem] text-grau">
          Rezept: <a href={rezept.quelle.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">{rezept.quelle.name}</a> und seine Autoren, Lizenz <a href={`https://creativecommons.org/licenses/by-sa/${rezept.quelle.lizenz.slice(-3)}/deed.de`} target="_blank" rel="noreferrer" className="underline underline-offset-2">{rezept.quelle.lizenz}</a>. Für die App gekürzt und umformatiert, nicht nachgekocht.
          {detail?.foto && <> Foto{!rezept.foto?.eigen && ` („${detail.foto.zeigt}“)`}: <a href={detail.foto.seite} target="_blank" rel="noreferrer" className="underline underline-offset-2">{detail.foto.urheber}</a>, {detail.foto.lizenz}, zugeschnitten und verkleinert.</>}
        </p>
      </div>

      <Leiste>
        {ziel
          ? <Knopf className="fest grow !shadow-hoch" onClick={() => speichere(planeEin(wochenstart(ziel, profil.ersterTag), ziel, rezept.id, portionen), () => onEingeplant(ziel))}>Auf {tagLang(ziel)} legen</Knopf>
          : <><Knopf art="zweit" symbol="woche" className="fest grow !bg-blatt ring-1 shadow-hoch ring-linie" onClick={() => setEinplanen(true)}>Einplanen</Knopf><Knopflink href={`#/kochen/${rezept.id}/${portionen}`} symbol="kochen" className="fest grow-2 !shadow-hoch">Kochen</Knopflink></>}
      </Leiste>
      <Blatt titel="Auf welchen Tag?" offen={einplanen} onZu={() => setEinplanen(false)}>
        <Einplanen rezept={rezept} profil={profil} heute={heute} portionen={portionen} onEingeplant={(t) => { setEinplanen(false); onEingeplant(t); }} />
      </Blatt>
    </main>
  );
}
