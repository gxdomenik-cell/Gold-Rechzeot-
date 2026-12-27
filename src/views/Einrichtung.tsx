import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { APP } from '../config/app';
import { KATALOG } from '../data/katalog';
import { ZUTATEN } from '../data/zutaten';
import { WOCHENTAGE } from '../domain/datum';
import { passt } from '../domain/filter';
import { euroKurz } from '../domain/format';
import { AUSSTATTUNGEN, GERAETEGRUPPEN } from '../domain/kueche';
import { ABLEHNBAR, ALLERGEN, ERNAEHRUNG, GERAET, MARKT, PRIORITAET, ZEICHEN } from '../domain/texte';
import { ALLERGENE, ERNAEHRUNGEN, MAERKTE, PRIORITAETEN, type Geraet, type Profil, type Rezept } from '../domain/typen';
import { gehe, useWeg } from '../store/haken';
import { Etappen, Hinweis, Knopf, Pille, SymbolKnopf, Wahl, Zaehler } from '../ui/bausteine';
import { Geraetebild } from '../ui/Geraetebild';
import { GerichtBild } from '../ui/GerichtBild';
import { Schriftzug } from '../ui/Logo';
import { Symbol } from '../ui/Symbol';

export const VORGABE: Profil = {
  personen: 2, budgetCent: 5000, markt: 'lidl', kochtage: [1, 2, 3, 4, 5], ersterTag: 1, ernaehrung: 'alles',
  allergien: [], abgelehnt: [], geraete: AUSSTATTUNGEN.ueblich.geraete, prioritaeten: [],
};

const umschalten = <T,>(liste: readonly T[], x: T): T[] => (liste.includes(x) ? liste.filter((y) => y !== x) : [...liste, x]);

interface Teil { profil: Profil; setze: (p: Partial<Profil>) => void }
/** Eine Frage. In der Einrichtung füllt sie eine Seite, im Profil ist sie ein Abschnitt. */
interface Frage { titel: string; text?: string; Antwort: (t: Teil) => ReactNode }

const KACHELN = 'grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2.5';
const PILLEN = 'flex flex-wrap gap-2';

const MIN = 1000, MAX = 30000, SCHRITT = 500;
function Budget({ profil, setze }: Teil) {
  const { budgetCent } = profil;
  const knopf = (n: number, wort: string, zeichen: 'minus' | 'plus') => (
    <button type="button" aria-label={`Budget: ${wort}`} disabled={n < MIN || n > MAX} onClick={() => setze({ budgetCent: n })} className="grid size-[max(44px,min(3.25rem,15vw))] shrink-0 place-items-center rounded-full bg-blatt shadow-karte ring-1 ring-linie transition ring-inset active:brightness-95 disabled:opacity-40"><Symbol name={zeichen} className="size-[min(1.5rem,7vw)]" /></button>
  );
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        {knopf(budgetCent - SCHRITT, 'weniger', 'minus')}
        <output className="schein grid min-h-44 min-w-0 flex-1 place-content-center text-center">
          <span className="text-[min(4rem,17vw)] leading-none font-extrabold tracking-[-0.05em] whitespace-nowrap tabular-nums">{euroKurz(budgetCent)}</span>
          <span className="mt-1.5 font-semibold text-grau">pro Woche</span>
        </output>
        {knopf(budgetCent + SCHRITT, 'mehr', 'plus')}
      </div>
      <input
        type="range" aria-label="Budget pro Woche" aria-valuetext={euroKurz(budgetCent)} min={MIN} max={MAX} step={SCHRITT} value={budgetCent} onChange={(e) => setze({ budgetCent: Number(e.target.value) })}
        className="regler" style={{ '--wert': `${((budgetCent - MIN) / (MAX - MIN)) * 100}%` } as CSSProperties}
      />
      <div aria-hidden className="flex justify-between text-[0.9375rem] text-grau"><span>{euroKurz(MIN)}</span><span>{euroKurz(MAX)}</span></div>
      <div className="mt-6"><Zaehler name="Personen" titel="Personen am Tisch" symbol="leute" wert={profil.personen} min={1} max={8} onChange={(personen) => setze({ personen })} anzeige={String(profil.personen)} /></div>
    </>
  );
}

const Kochtage = ({ profil, setze }: Teil) => (
  <>
    <div className="grid grid-cols-[repeat(auto-fit,minmax(2.75rem,1fr))] gap-1">
      {WOCHENTAGE.map(({ nr, kurz, lang }) => {
        const an = profil.kochtage.includes(nr);
        return (
          <button
            key={nr} type="button" aria-pressed={an} onClick={() => setze({ kochtage: umschalten(profil.kochtage, nr) })}
            className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-2xl font-bold transition ${an ? 'bg-wahl text-auf-wahl' : 'bg-blatt shadow-karte'}`}
          >
            <span aria-hidden>{kurz}</span>
            <span className="sr-only">{lang}</span>
            <span aria-hidden className={`grid size-6 place-items-center rounded-full ${an ? 'bg-marke text-auf-marke' : 'border-2 border-rand/50'}`}>{an && <Symbol name="haken" className="size-4 stroke-3" />}</span>
          </button>
        );
      })}
    </div>
    {profil.kochtage.length === 0 && <p role="alert" className="mt-3 font-semibold text-tomate">Wähle mindestens einen Tag.</p>}
  </>
);

function Allergien({ profil, setze }: Teil) {
  const [offen, setOffen] = useState(profil.allergien.length > 0);
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5">
        <Wahl an={!offen} onClick={() => { setOffen(false); setze({ allergien: [] }); }} titel="Nein" />
        <Wahl an={offen} onClick={() => setOffen(true)} titel="Ja" />
      </div>
      {offen && (
        <>
          <div className={`mt-4 ${PILLEN}`}>
            {ALLERGENE.map((a) => <Pille key={a} an={profil.allergien.includes(a)} onClick={() => setze({ allergien: umschalten(profil.allergien, a) })}>{ALLERGEN[a]}</Pille>)}
          </div>
          <div className="mt-4">
            <Hinweis art="achtung" titel="Es zählt immer die Packung.">
              <p>Solche Gerichte schlägt die App nie vor. Spuren („kann … enthalten“) kennt sie aber nicht. Lies jede Zutatenliste.</p>
            </Hinweis>
          </div>
        </>
      )}
    </>
  );
}

function Abgelehnt({ profil, setze }: Teil) {
  const [suche, setSuche] = useState('');
  const treffer = useMemo(() => {
    const s = suche.trim().toLocaleLowerCase('de');
    if (s.length < 2) return [];
    const hat = (n: string) => n.toLocaleLowerCase('de').includes(s);
    return [
      ...ABLEHNBAR.filter(([, name]) => hat(name)).map(([g, name]) => ({ id: `gruppe:${g}`, name: `Alles mit ${name}` })),
      ...ZUTATEN.filter((z) => [z.name, ...z.synonyme].some(hat)),
    ].slice(0, 8);
  }, [suche]);
  const einzelne = profil.abgelehnt.filter((id) => !id.startsWith('gruppe:'));
  const lehneAb = (id: string) => setze({ abgelehnt: umschalten(profil.abgelehnt, id) });
  return (
    <>
      <div className={PILLEN}>
        {ABLEHNBAR.map(([g, name]) => <Pille key={g} zeichen={ZEICHEN[g]} an={profil.abgelehnt.includes(`gruppe:${g}`)} onClick={() => lehneAb(`gruppe:${g}`)}>{name}</Pille>)}
        {einzelne.map((id) => <Pille key={id} an onClick={() => lehneAb(id)}>{KATALOG.zutaten.get(id)?.name ?? id}</Pille>)}
      </div>
      <label className="mt-4 flex min-h-13 items-center gap-2.5 rounded-full bg-blatt px-5 shadow-karte focus-within:outline-3 focus-within:outline-kraut">
        <Symbol name="suche" className="size-5" />
        <span className="sr-only">Einzelne Zutat suchen</span>
        <input value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Einzelne Zutat suchen" className="min-h-12 min-w-0 flex-1 bg-transparent outline-none placeholder:text-grau" />
      </label>
      {treffer.length > 0 && (
        <div className={`mt-3 ${PILLEN}`}>
          {treffer.map((z) => <Pille key={z.id} an={profil.abgelehnt.includes(z.id)} onClick={() => lehneAb(z.id)}>{z.name}</Pille>)}
        </div>
      )}
      {suche.trim().length >= 2 && treffer.length === 0 && <p className="mt-2 text-grau">Diese Zutat kennt die App nicht.</p>}
    </>
  );
}

/** In wie vielen Rezepten ein Gerät genannt wird. */
let haeufigkeit: Map<Geraet, number> | undefined;
function wieOft(): Map<Geraet, number> {
  if (haeufigkeit) return haeufigkeit;
  haeufigkeit = new Map();
  for (const r of KATALOG.rezepte.values()) for (const g of new Set(r.geraete.flat())) haeufigkeit.set(g, (haeufigkeit.get(g) ?? 0) + 1);
  return haeufigkeit;
}

function Kueche({ profil, setze }: Teil) {
  const gleich = (liste: readonly Geraet[]) => liste.length === profil.geraete.length && liste.every((g) => profil.geraete.includes(g));
  return (
    <>
      <div role="group" aria-label="Schnellauswahl" className={PILLEN}>
        {Object.values(AUSSTATTUNGEN).map(({ titel, geraete }) => <Pille key={titel} an={gleich(geraete)} onClick={() => setze({ geraete })}>{titel}</Pille>)}
      </div>
      {GERAETEGRUPPEN.map(({ titel, geraete }) => (
        <section key={titel} className="mt-6">
          <h2 className="px-1 text-lg font-bold">{titel}</h2>
          <div className="mt-2.5 grid grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))] gap-2.5">
            {geraete.map((g) => {
              const an = profil.geraete.includes(g);
              return (
                <button key={g} type="button" aria-pressed={an} onClick={() => setze({ geraete: umschalten(profil.geraete, g) })} className={`relative flex flex-col items-center gap-1.5 rounded-2xl px-1.5 pt-4 pb-3 text-center shadow-karte ring-inset transition ${an ? 'bg-blatt ring-2 ring-tinte' : 'bg-blatt/60 ring-1 ring-linie'}`}>
                  <Geraetebild geraet={g} an={an} className={`size-14 transition ${an ? '' : 'opacity-55 grayscale'}`} />
                  <span className="text-[0.9375rem] leading-tight font-bold hyphens-auto">{GERAET[g]}</span>
                  <span className="text-[0.8125rem] leading-tight text-grau">{(wieOft().get(g) ?? 0).toLocaleString('de-DE')} Rezepte</span>
                  {an && <span aria-hidden className="absolute top-1.5 right-1.5 grid size-5.5 place-items-center rounded-full bg-wahl text-marke"><Symbol name="haken" className="size-3.5 stroke-3" /></span>}
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <p className="mt-5 px-1 text-[0.9375rem] text-grau">Messer, Schüsseln, Siebe und Kochlöffel setzt die App voraus. Fehlt dir etwas, das sich ersetzen lässt, etwa ein Wok, nimmt sie das passende andere.</p>
    </>
  );
}

const FRAGEN = {
  markt: {
    titel: 'Wo kaufst du ein?', text: 'Die Preise sind noch geschätzt und für alle Märkte gleich.',
    Antwort: ({ profil, setze }) => <div className={KACHELN}>{MAERKTE.map((m) => <Wahl key={m} an={profil.markt === m} onClick={() => setze({ markt: m })} titel={MARKT[m]} />)}</div>,
  },
  budget: { titel: 'Was darf die Woche kosten?', text: 'Nur für die geplanten Abendessen.', Antwort: Budget },
  tage: { titel: 'An welchen Tagen kochst du?', Antwort: Kochtage },
  ersterTag: {
    titel: 'Womit beginnt deine Woche?', text: 'Am besten mit dem Tag, an dem du einkaufst.',
    Antwort: ({ profil, setze }) => <div className={KACHELN}>{WOCHENTAGE.map(({ nr, lang }) => <Wahl key={nr} an={profil.ersterTag === nr} onClick={() => setze({ ersterTag: nr })} titel={lang} />)}</div>,
  },
  ernaehrung: {
    titel: 'Wie isst du?',
    Antwort: ({ profil, setze }) => <div className="grid gap-2.5">{ERNAEHRUNGEN.map((e) => <Wahl key={e} an={profil.ernaehrung === e} onClick={() => setze({ ernaehrung: e })} {...ERNAEHRUNG[e]} />)}</div>,
  },
  allergien: { titel: 'Allergien oder Unverträglichkeiten?', Antwort: Allergien },
  abgelehnt: { titel: 'Was magst du nicht?', text: 'Das plant die App nie ein.', Antwort: Abgelehnt },
  wichtig: {
    titel: 'Was ist dir wichtig?', text: 'Du kannst mehreres wählen.',
    Antwort: ({ profil, setze }) => <div className={PILLEN}>{PRIORITAETEN.map((p) => <Pille key={p} zeichen={ZEICHEN[p]} an={profil.prioritaeten.includes(p)} onClick={() => setze({ prioritaeten: umschalten(profil.prioritaeten, p) })}>{PRIORITAET[p].titel}</Pille>)}</div>,
  },
  kueche: { titel: 'Was steht in deiner Küche?', text: 'Die App plant nur, was du damit kochen kannst.', Antwort: Kueche },
} satisfies Record<string, Frage>;
type Fragename = keyof typeof FRAGEN;

const SCHRITTE: Fragename[] = ['markt', 'budget', 'tage', 'ernaehrung', 'allergien', 'abgelehnt', 'wichtig', 'kueche'];

/** Bereiche im Profil: dieselben Fragen, nach Thema gebündelt. */
export const BEREICHE = [
  { id: 'haushalt', titel: 'Haushalt und Budget', fragen: ['budget', 'markt'] },
  { id: 'tage', titel: 'Kochtage', fragen: ['tage', 'ersterTag'] },
  { id: 'essen', titel: 'Essen und Allergien', fragen: ['ernaehrung', 'allergien', 'abgelehnt'] },
  { id: 'kueche', titel: 'Küche und Vorlieben', fragen: ['kueche', 'wichtig'] },
] as const satisfies { id: string; titel: string; fragen: Fragename[] }[];

export function Abschnitt({ frage, ...teil }: Teil & { frage: Fragename }) {
  const { titel, text, Antwort }: Frage = FRAGEN[frage];
  return (
    <fieldset className="min-w-0">
      <legend className="text-xl font-bold tracking-tight hyphens-auto">{titel}</legend>
      {text && <p className="mt-0.5 text-grau">{text}</p>}
      <div className="mt-3"><Antwort {...teil} /></div>
    </fieldset>
  );
}

const passende = (p: Profil) => {
  let n = 0;
  for (const r of KATALOG.rezepte.values()) if (r.planbar && passt(r, p, KATALOG)) n++;
  return n;
};

export function Passend({ profil }: { profil: Profil }) {
  const n = useMemo(() => passende(profil), [profil]);
  if (n >= profil.kochtage.length) return <p role="status" className="text-center text-[0.9375rem] text-grau">{n.toLocaleString('de-DE')} Abendessen passen zu dir</p>;
  return (
    <Hinweis art="achtung" role="status" titel={n === 0 ? 'Dazu passt kein Abendessen.' : `Dazu ${n === 1 ? 'passt nur 1 Abendessen' : `passen nur ${n} Abendessen`}.`}>
      <p>{n === 0 ? 'Nimm eine Einschränkung heraus.' : 'Einige Kochtage bleiben leer.'}</p>
    </Hinweis>
  );
}

/** Angefangene Einrichtung. Übersteht Neuladen und die Zurück-Taste, aber nicht das Schließen des Fensters. */
const ENTWURF = `${APP.datenbank}-entwurf-2`;
function ladeEntwurf(): Profil {
  try {
    return { ...VORGABE, ...(JSON.parse(sessionStorage.getItem(ENTWURF) ?? '{}') as Partial<Profil>) };
  } catch {
    return VORGABE;
  }
}
function merkeEntwurf(p: Profil) {
  try {
    sessionStorage.setItem(ENTWURF, JSON.stringify(p));
  } catch { /* Ohne Zwischenspeicher geht es auch. */ }
}

export function vergissEntwurf() {
  try {
    sessionStorage.removeItem(ENTWURF);
  } catch { /* Dann gibt es auch keinen. */ }
}

// iPhone: Safari und die installierte App speichern getrennt.
const imSafariTab = 'standalone' in navigator && !(navigator as { standalone?: boolean }).standalone;

const BEISPIELE: { id: string; bild: Rezept['bild'] }[] = [
  { id: 'start-a', bild: { typ: 'curry', grund: '#E0A03C', akzente: ['#C8452E', '#5E9151', '#F1E3B8'] } },
  { id: 'start-b', bild: { typ: 'pasta', grund: '#EBCB7A', akzente: ['#C8452E', '#F4EEDC', '#5E9151'] } },
  { id: 'start-c', bild: { typ: 'pfanne', grund: '#8DA653', akzente: ['#E3A72F', '#C8452E', '#F4EEDC'] } },
];

function Willkommen() {
  return (
    <main className="dunkel flex min-h-dvh flex-col bg-wald text-auf-wald">
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <Schriftzug />
        <div aria-hidden className="my-auto flex items-center justify-center py-8">
          {BEISPIELE.map((b, i) => <GerichtBild key={b.id} rezept={b} className={i === 1 ? 'relative z-1 -mx-7 size-44' : 'size-32'} />)}
        </div>
        <h1 className="text-[2.5rem] leading-[1.04] font-extrabold tracking-[-0.04em]">Was gibt es diese Woche zu essen?</h1>
        <p className="mt-3 text-lg text-wald-grau">{APP.name} plant deine Abendessen und schreibt die Einkaufsliste. Acht kurze Fragen, dann steht deine Woche.</p>
        {imSafariTab && (
          <div className="mt-5 text-tinte">
            <Hinweis titel="Zuerst auf den Home-Bildschirm legen">
              <p>Tippe in Safari auf „Teilen“ und dann auf „Zum Home-Bildschirm“. Öffne die App von dort. Was du hier in Safari eingibst, fehlt sonst in der App.</p>
            </Hinweis>
          </div>
        )}
        <Knopf className="fest mt-6 w-full" onClick={() => gehe('start/1')}>Los geht’s</Knopf>
        <p className="mt-3 text-center text-[0.9375rem] text-wald-grau">Deine Angaben bleiben auf diesem Gerät.</p>
      </div>
    </main>
  );
}

/** Eine Frage je Seite. Alles ist vorbelegt, man kann also einfach weitertippen. */
export function Einrichtung({ onFertig, laeuft }: { onFertig: (p: Profil) => void; laeuft: boolean }) {
  const [profil, setProfil] = useState(ladeEntwurf);
  useEffect(() => { merkeEntwurf(profil); }, [profil]);
  const [ort, nummer] = useWeg();
  const nr = ort === 'start' ? Math.min(SCHRITTE.length, Math.max(0, Math.floor(Number(nummer)) || 0)) : 0;
  const ueberschrift = useRef<HTMLHeadingElement>(null);
  // Nach dem Blättern oben anfangen. Ein Screenreader liest die neue Frage vor.
  useEffect(() => { scrollTo(0, 0); ueberschrift.current?.focus({ preventScroll: true }); }, [nr]);
  if (nr === 0) return <Willkommen />;

  const letzte = nr === SCHRITTE.length;
  const { titel, text, Antwort }: Frage = FRAGEN[SCHRITTE[nr - 1]!];
  return (
    <main className="mx-auto max-w-xl px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-44">
      <div className="flex items-center gap-3">
        <SymbolKnopf symbol="links" titel="Zurück" onClick={() => gehe(`start/${nr - 1}`)} className="bg-blatt shadow-karte" />
        <Etappen nr={nr} von={SCHRITTE.length} />
        <span className="text-[0.9375rem] font-semibold text-grau tabular-nums"><span className="sr-only">Frage </span>{nr}<span aria-hidden>/</span><span className="sr-only"> von </span>{SCHRITTE.length}</span>
      </div>
      <h1 ref={ueberschrift} tabIndex={-1} className="mt-7 text-[1.875rem] leading-[1.12] font-extrabold outline-none hyphens-auto">{titel}</h1>
      {text && <p className="mt-1.5 text-lg text-grau">{text}</p>}
      <div key={nr} role="group" aria-label={titel} className="neu mt-6"><Antwort profil={profil} setze={(p) => setProfil((alt) => ({ ...alt, ...p }))} /></div>
      <div className="leiste fixed inset-x-0 bottom-0 z-10 bg-linear-to-t from-papier from-75% to-transparent px-4 pt-8 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-xl space-y-2.5">
          {nr >= 4 && <Passend profil={profil} />}
          {letzte
            ? <Knopf className="fest w-full" disabled={laeuft || profil.kochtage.length === 0 || passende(profil) === 0} onClick={() => onFertig(profil)}>Woche planen</Knopf>
            : <Knopf className="fest w-full" disabled={profil.kochtage.length === 0} onClick={() => gehe(`start/${nr + 1}`)}>Weiter</Knopf>}
        </div>
      </div>
    </main>
  );
}
