import { useLiveQuery } from 'dexie-react-hooks';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { KATALOG } from '../data/katalog';
import { ladeDetail } from '../data/sammlung';
import { plusTage, tagLang, tagUndMonat, wochenstart } from '../domain/datum';
import { einkaufsliste } from '../domain/einkauf';
import { allergeneImRezept, ausschluesse, ernaehrungsform, passt } from '../domain/filter';
import { dauer, euro, nichtUmgerechnet, skaliereZeile, summe } from '../domain/format';
import { ALLERGEN, ART, bleibtRoh, formText, kochhinweise, ROHWARNUNG } from '../domain/texte';
import { ARTEN, type Art, type Profil, type Rezept, type Rezeptdetail, type Tag } from '../domain/typen';
import { ladeFavoriten, mahlzeitenDerWoche, planeEin, setzeFavorit } from '../store/aktionen';
import { zurueck } from '../store/haken';
import { speichere } from '../store/melden';
import { Blatt, Hinweis, Knopf, Knopflink, SymbolKnopf, Wahl, Zaehler } from '../ui/bausteine';
import { GerichtBild } from '../ui/GerichtBild';
import { grundText, hauptgrund } from '../ui/Konflikte';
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
  <button type="button" aria-pressed={an} onClick={onClick} className={`min-h-11 shrink-0 rounded-full px-4 text-[0.9375rem] font-semibold whitespace-nowrap transition ${an ? 'bg-kraut text-auf-kraut' : 'bg-blatt ring-1 ring-linie ring-inset'}`}>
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
    <main className="mx-auto max-w-xl px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-28">
      <h1 className="text-[2rem] leading-none font-extrabold tracking-tight">{ziel ? `Was gibt es am ${tagLang(ziel)}?` : 'Rezepte'}</h1>
      <label className="mt-4 flex min-h-13 items-center gap-2.5 rounded-full bg-blatt px-5 shadow-karte focus-within:outline-3 focus-within:outline-kraut">
        <Symbol name="suche" className="size-5 text-grau" />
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
        <ul className="mt-2 grid grid-cols-1 gap-2.5">
          {treffer.slice(0, zeige).map((r) => {
            const grund = an.includes('passend') ? undefined : hauptgrund(ausschluesse(r, profil, KATALOG));
            return (
              <li key={r.id}>
                <a href={`#/rezepte/${r.id}${ziel ? `/${profil.personen}/${ziel}` : ''}`} className="flex min-h-20 items-center gap-3.5 rounded-3xl bg-blatt p-3 shadow-karte active:brightness-95">
                  <GerichtBild rezept={r} className="size-16 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg leading-snug font-bold hyphens-auto">{r.titel}</span>
                    <span className="block text-[0.9375rem] text-grau">{angaben(r)}</span>
                    {grund && <span className="mt-0.5 block text-[0.9375rem] leading-snug font-semibold text-tomate">Passt nicht: {grundText(grund)}</span>}
                  </span>
                  {favoriten?.has(r.id) && <Symbol name="herz" className="size-5 fill-tomate text-tomate" />}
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
const angaben = (r: Rezept) => `${dauer(r.minuten)}, ${formText(r, KATALOG)}`;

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
  <ul className="mt-2">
    {zeilen.map((z, i) => (z.startsWith('§')
      ? <li key={i} className="pt-5 pb-1 font-titel text-lg font-bold">{z.slice(1)}</li>
      : <li key={i} className="border-t border-linie py-2.5 first:border-t-0">{skaliereZeile(z, faktor)}{faktor !== 1 && nichtUmgerechnet(z) && <span className="text-grau"> (nicht umgerechnet)</span>}</li>))}
  </ul>
);
const RESTE = 'Reste schnell abkühlen, bei höchstens 7\u00a0°C lagern und innerhalb von 2 Tagen aufessen. Beim Aufwärmen überall richtig heiß machen.';

const Punkte = ({ texte: t }: { texte: string[] }) => <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-rand">{t.map((h) => <li key={h}>{h}</li>)}</ul>;

export function Rezeptseite({ rezept, profil, heute, portionenStart, ziel, onEingeplant }: { rezept: Rezept; profil: Profil; heute: Tag; portionenStart: number; ziel?: Tag; onEingeplant: (tag: Tag) => void }) {
  const [portionen, setPortionen] = useState(portionenStart);
  const [einplanen, setEinplanen] = useState(false);
  const favorit = useLiveQuery(async () => (await ladeFavoriten()).has(rezept.id), [rezept.id]) ?? false;
  const { detail, fehler, nochmal } = useDetail(rezept);
  const faktor = portionen / rezept.portionen;
  const gruende = ausschluesse(rezept, profil, KATALOG);
  const offen = ungeprueft(rezept);
  const allergene = allergeneImRezept(offen.length > 0 ? { ...rezept, zutaten: rezept.zutaten.filter((z) => !offen.includes(z)) } : rezept, KATALOG);
  const einkauf = einkaufsliste([{ tag: heute, rezeptId: rezept.id, portionen, fest: false }], KATALOG);
  const nichtDa = fehler
    ? <Hinweis art="achtung" role="alert" titel="Das Rezept ließ sich nicht laden."><p>Prüf deine Internetverbindung.</p><Knopf art="zweit" onClick={nochmal}>Noch einmal</Knopf></Hinweis>
    : <p role="status" className="text-grau">Lädt …</p>;

  return (
    <main className="mx-auto max-w-xl pb-44">
      <div className="rounded-b-[2rem] pt-[calc(0.5rem+env(safe-area-inset-top))] pb-6" style={{ background: `color-mix(in oklab, ${rezept.bild.grund} 26%, var(--blatt))` }}>
        <div className="flex justify-between px-3">
          <SymbolKnopf symbol="links" titel="Zurück" onClick={zurueck} className="bg-blatt" />
          <SymbolKnopf symbol="herz" titel="Favorit" aria-pressed={favorit} onClick={() => speichere(setzeFavorit(rezept.id, !favorit))} className={`bg-blatt ${favorit ? '[&_svg]:fill-tomate [&_svg]:text-tomate' : ''}`} />
        </div>
        <GerichtBild rezept={rezept} className="mx-auto size-48 max-w-full" />
      </div>
      <div className="px-5">
        <h1 className="mt-5 text-3xl font-extrabold leading-[1.1] hyphens-auto">{rezept.titel}</h1>
        <p className="mt-2 flex items-start gap-2 text-grau">
          <Symbol name="uhr" className="mt-0.5 size-5" />
          <span>{angaben(rezept)}</span>
        </p>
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

        <h2 className="mt-8 text-2xl font-bold">Zutaten</h2>
        <div className="mt-3">
          <Zaehler name="Portionen" wert={portionen} min={1} max={12} onChange={setPortionen} anzeige={portionen === 1 ? '1 Portion' : `${portionen} Portionen`} />
        </div>
        {detail ? <Zutatenliste zeilen={detail.zutaten} faktor={faktor} /> : <div className="mt-3">{nichtDa}</div>}
        {einkauf.summe > 0 && (
          <p className="mt-3 text-[0.9375rem] text-grau">
            Einkauf nur für dieses Gericht: {summe(einkauf.summe, einkauf.geschaetzt)} für ganze Packungen (geschätzt), das sind etwa {euro(Math.round(einkauf.summe / portionen))} je Portion. Öl, Gewürze und Ähnliches sind nicht dabei{einkauf.anzahlOhnePreis > 0 && `, ${einkauf.anzahlOhnePreis === 1 ? 'eine Zutat hat' : `${einkauf.anzahlOhnePreis} Zutaten haben`} keinen Preis`}.
          </p>
        )}

        <h2 className="mt-8 text-2xl font-bold">So geht’s</h2>
        {faktor !== 1 && <p className="mt-2 text-[0.9375rem] text-grau">Mengen in den Schritten gelten für {rezept.portionen} {rezept.portionen === 1 ? 'Portion' : 'Portionen'}, wie im Original.</p>}
        <ol className="mt-3 space-y-5">
          {detail?.schritte.map((text, i) => (
            <li key={i} className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-2">
              <span aria-hidden className="font-titel text-2xl leading-none font-extrabold text-kraut">{i + 1}</span>
              <p className="text-lg hyphens-auto">{text}</p>
            </li>
          ))}
        </ol>

        <h2 className="mt-8 text-2xl font-bold">Gut zu wissen</h2>
        <Punkte texte={[...(detail?.tipps ?? []), ...kochhinweise(rezept, KATALOG), RESTE]} />

        <h2 className="mt-8 text-2xl font-bold">Allergene</h2>
        {allergene.length > 0 ? (
          <ul className="mt-2">
            {allergene.map((a) => <li key={a.allergen} className="border-t border-linie py-2 first:border-t-0"><b>{ALLERGEN[a.allergen]}</b>{!a.sicher && ', je nach Hersteller'} <span className="text-grau">({a.zutaten.map((z) => (a.sicher ? z : z.replace('evtl. ', ''))).join(', ')})</span></li>)}
          </ul>
        ) : offen.length === 0 && <p className="mt-2">In den Zutaten ist keines der 14 kennzeichnungspflichtigen Allergene bekannt.</p>}
        {offen.length > 0 && <p className="mt-2 font-semibold">Die Liste ist unvollständig, weil Zutaten ungeprüft sind.</p>}
        <p className="mt-3 text-[0.9375rem] text-grau">Aus den Zutaten abgeleitet. Verbindlich ist immer die Angabe auf der Packung, auch bei Spuren.</p>
        <p className="mt-6 border-t border-linie pt-4 text-[0.9375rem] text-grau">
          Rezept: <a href={rezept.quelle.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">{rezept.quelle.name}</a> und seine Autoren, Lizenz <a href={`https://creativecommons.org/licenses/by-sa/${rezept.quelle.lizenz.slice(-3)}/deed.de`} target="_blank" rel="noreferrer" className="underline underline-offset-2">{rezept.quelle.lizenz}</a>. Für die App gekürzt und umformatiert, nicht nachgekocht.
        </p>
      </div>

      <div className="leiste fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 mx-auto flex max-w-xl gap-2 bg-linear-to-t from-papier from-70% to-transparent px-4 pt-6 pb-3">
        {ziel
          ? <Knopf className="grow" onClick={() => speichere(planeEin(wochenstart(ziel, profil.ersterTag), ziel, rezept.id, portionen), () => onEingeplant(ziel))}>Auf {tagLang(ziel)} legen</Knopf>
          : <><Knopflink href={`#/kochen/${rezept.id}/${portionen}`} symbol="kochen" className="grow">Kochen</Knopflink><Knopf art="zweit" symbol="woche" className="grow" onClick={() => setEinplanen(true)}>Einplanen</Knopf></>}
      </div>
      <Blatt titel="Auf welchen Tag?" offen={einplanen} onZu={() => setEinplanen(false)}>
        <Einplanen rezept={rezept} profil={profil} heute={heute} portionen={portionen} onEingeplant={(t) => { setEinplanen(false); onEingeplant(t); }} />
      </Blatt>
    </main>
  );
}
