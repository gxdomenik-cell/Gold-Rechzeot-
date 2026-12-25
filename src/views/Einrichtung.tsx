import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { APP } from '../config/app';
import { KATALOG } from '../data/katalog';
import { ZUTATEN } from '../data/zutaten';
import { WOCHENTAGE } from '../domain/datum';
import { passt } from '../domain/filter';
import { euro } from '../domain/format';
import { ABLEHNBAR, ALLERGEN, ERNAEHRUNG, GERAET, MARKT, PRIORITAET } from '../domain/texte';
import { ALLERGENE, ERNAEHRUNGEN, MAERKTE, PRIORITAETEN, type Gruppe, type Profil } from '../domain/typen';
import { Hinweis, Knopf, Wahl, Zaehler } from '../ui/bausteine';
import { Logo } from '../ui/Logo';
import { Symbol } from '../ui/Symbol';

export const VORGABE: Profil = {
  personen: 2, budgetCent: 5000, markt: 'lidl', kochtage: [1, 2, 3, 4, 5], ersterTag: 1, ernaehrung: 'alles',
  allergien: [], abgelehnt: [], geraete: ['herd', 'ofen'], prioritaeten: [],
};

const umschalten = <T,>(liste: readonly T[], x: T): T[] => (liste.includes(x) ? liste.filter((y) => y !== x) : [...liste, x]);

interface Teil { profil: Profil; setze: (p: Partial<Profil>) => void }

const Abschnitt = ({ titel, text, children }: { titel: string; text?: string; children: ReactNode }) => (
  <fieldset className="min-w-0">
    <legend className="font-titel text-xl font-bold hyphens-auto">{titel}</legend>
    {text && <p className="mt-0.5 text-grau">{text}</p>}
    <div className="mt-3">{children}</div>
  </fieldset>
);

const Personen = ({ profil, setze }: Teil) => (
  <Abschnitt titel="Für wie viele Personen?">
    <Zaehler name="Personen" wert={profil.personen} min={1} max={8} onChange={(personen) => setze({ personen })} anzeige={String(profil.personen)} />
  </Abschnitt>
);
const Budget = ({ profil, setze }: Teil) => (
  <Abschnitt titel="Budget pro Woche" text="Nur für die geplanten Abendessen.">
    <Zaehler name="Budget" wert={profil.budgetCent} min={1000} max={30000} schritt={500} onChange={(budgetCent) => setze({ budgetCent })} anzeige={euro(profil.budgetCent)} />
  </Abschnitt>
);
const Kochtage = ({ profil, setze }: Teil) => (
  <Abschnitt titel="An welchen Tagen kochst du?">
    <div className="grid grid-cols-[repeat(auto-fit,minmax(2.75rem,1fr))] gap-1">
      {WOCHENTAGE.map(({ nr, kurz, lang }) => {
        const an = profil.kochtage.includes(nr);
        return (
          <button
            key={nr} type="button" aria-pressed={an} onClick={() => setze({ kochtage: umschalten(profil.kochtage, nr) })}
            className={`h-13 rounded-2xl font-titel text-lg font-bold transition ${an ? 'bg-kraut text-auf-kraut' : 'bg-blatt shadow-karte'}`}
          >
            <span aria-hidden>{kurz}</span>
            <span className="sr-only">{lang}</span>
          </button>
        );
      })}
    </div>
    {profil.kochtage.length === 0 && <p role="alert" className="mt-3 font-semibold text-tomate">Wähle mindestens einen Tag.</p>}
  </Abschnitt>
);
const Ernaehrungsweise = ({ profil, setze }: Teil) => (
  <Abschnitt titel="Wie isst du?">
    <div className="grid grid-cols-2 gap-2">
      {ERNAEHRUNGEN.map((e) => <Wahl key={e} an={profil.ernaehrung === e} onClick={() => setze({ ernaehrung: e })} {...ERNAEHRUNG[e]} />)}
    </div>
  </Abschnitt>
);
function Allergien({ profil, setze }: Teil) {
  const [offen, setOffen] = useState(profil.allergien.length > 0);
  return (
    <Abschnitt titel="Allergien oder Unverträglichkeiten?">
      <div className="grid grid-cols-2 gap-2">
        <Wahl an={!offen} onClick={() => { setOffen(false); setze({ allergien: [] }); }} titel="Nein" />
        <Wahl an={offen} onClick={() => setOffen(true)} titel="Ja" />
      </div>
      {offen && (
        <>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {ALLERGENE.map((a) => <Wahl key={a} an={profil.allergien.includes(a)} onClick={() => setze({ allergien: umschalten(profil.allergien, a) })} titel={ALLERGEN[a]} />)}
          </div>
          <div className="mt-3">
            <Hinweis art="achtung" titel="Es zählt immer die Packung.">
              <p>Solche Gerichte schlägt die App nie vor. Spuren („kann … enthalten“) kennt sie aber nicht. Lies jede Zutatenliste.</p>
            </Hinweis>
          </div>
        </>
      )}
    </Abschnitt>
  );
}

const Haushalt = (t: Teil) => (
  <>
    <Personen {...t} />
    <Budget {...t} />
    <Abschnitt titel="Wo kaufst du ein?" text="Die Preise sind noch geschätzt und für alle Märkte gleich.">
      <div className="grid grid-cols-2 gap-2">
        {MAERKTE.map((m) => <Wahl key={m} an={t.profil.markt === m} onClick={() => t.setze({ markt: m })} titel={MARKT[m]} />)}
      </div>
    </Abschnitt>
  </>
);
const Tage = (t: Teil) => (
  <>
    <Kochtage {...t} />
    <Abschnitt titel="Womit beginnt deine Woche?" text="Am besten mit dem Tag, an dem du einkaufst.">
      <div className="grid grid-cols-2 gap-2">
        {WOCHENTAGE.map(({ nr, lang }) => <Wahl key={nr} an={t.profil.ersterTag === nr} onClick={() => t.setze({ ersterTag: nr })} titel={lang} />)}
      </div>
    </Abschnitt>
  </>
);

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
    <Abschnitt titel="Was magst du nicht?">
      <div className="flex flex-wrap gap-2">
        {ABLEHNBAR.map(([g, name]: [Gruppe, string]) => <Wahl key={g} an={profil.abgelehnt.includes(`gruppe:${g}`)} onClick={() => lehneAb(`gruppe:${g}`)} titel={name} />)}
        {einzelne.map((id) => <Wahl key={id} an onClick={() => lehneAb(id)} titel={KATALOG.zutaten.get(id)?.name ?? id} />)}
      </div>
      <label className="mt-3 flex min-h-13 items-center gap-2.5 rounded-full bg-blatt px-5 shadow-karte focus-within:outline-3 focus-within:outline-kraut">
        <Symbol name="suche" className="size-5 text-grau" />
        <span className="sr-only">Einzelne Zutat suchen</span>
        <input value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Einzelne Zutat suchen" className="min-h-12 min-w-0 flex-1 bg-transparent outline-none placeholder:text-grau" />
      </label>
      {treffer.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {treffer.map((z) => <Wahl key={z.id} an={profil.abgelehnt.includes(z.id)} onClick={() => lehneAb(z.id)} titel={z.name} />)}
        </div>
      )}
      {suche.trim().length >= 2 && treffer.length === 0 && <p className="mt-2 text-grau">Diese Zutat kennt die App nicht.</p>}
    </Abschnitt>
  );
}
const Essen = (t: Teil) => <><Ernaehrungsweise {...t} /><Allergien {...t} /><Abgelehnt {...t} /></>;

const Kueche = ({ profil, setze }: Teil) => (
  <>
    <Abschnitt titel="Was steht in deiner Küche?">
      <div className="grid grid-cols-2 gap-2">
        {(['herd', 'ofen'] as const).map((g) => <Wahl key={g} an={profil.geraete.includes(g)} onClick={() => setze({ geraete: umschalten(profil.geraete, g) })} titel={GERAET[g]} />)}
      </div>
    </Abschnitt>
    <Abschnitt titel="Was ist dir wichtig?" text="Du kannst mehreres wählen.">
      <div className="grid gap-2">
        {PRIORITAETEN.map((p) => <Wahl key={p} an={profil.prioritaeten.includes(p)} onClick={() => setze({ prioritaeten: umschalten(profil.prioritaeten, p) })} {...PRIORITAET[p]} />)}
      </div>
    </Abschnitt>
  </>
);

/** Bereiche im Profil. Die Einrichtung zeigt daraus nur das Wichtigste auf einer Seite. */
export const BEREICHE = [
  { id: 'haushalt', titel: 'Haushalt und Budget', Teil: Haushalt },
  { id: 'tage', titel: 'Kochtage', Teil: Tage },
  { id: 'essen', titel: 'Essen und Allergien', Teil: Essen },
  { id: 'kueche', titel: 'Küche und Vorlieben', Teil: Kueche },
] as const;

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
const ENTWURF = `${APP.datenbank}-entwurf`;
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

export function Einrichtung({ onFertig, laeuft }: { onFertig: (p: Profil) => void; laeuft: boolean }) {
  const [profil, setProfil] = useState(ladeEntwurf);
  useEffect(() => { merkeEntwurf(profil); }, [profil]);
  const teil = { profil, setze: (p: Partial<Profil>) => setProfil((alt) => ({ ...alt, ...p })) };
  return (
    <main className="mx-auto max-w-xl px-5 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-44">
      <Logo className="h-16 w-auto" />
      <h1 className="mt-5 text-[2.25rem] leading-[1.05] font-extrabold tracking-tight">Was gibt es diese Woche zu essen?</h1>
      <p className="mt-3 text-lg">{APP.name} plant deine Abendessen und schreibt die Einkaufsliste. Fünf kurze Fragen, dann steht deine Woche.</p>
      {imSafariTab && (
        <div className="mt-5">
          <Hinweis titel="Zuerst auf den Home-Bildschirm legen">
            <p>Tippe in Safari auf „Teilen“ und dann auf „Zum Home-Bildschirm“. Öffne die App von dort. Was du hier in Safari eingibst, fehlt sonst in der App.</p>
          </Hinweis>
        </div>
      )}
      <div className="mt-8 space-y-9">
        <Personen {...teil} />
        <Budget {...teil} />
        <Kochtage {...teil} />
        <Ernaehrungsweise {...teil} />
        <Allergien {...teil} />
      </div>
      <p className="mt-8 text-[0.9375rem] text-grau">Alles andere kannst du später im Profil ändern. Deine Angaben bleiben auf diesem Gerät.</p>
      <div className="leiste fixed inset-x-0 bottom-0 z-10 bg-linear-to-t from-papier from-75% to-transparent px-5 pt-8 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-xl space-y-2">
          <Passend profil={profil} />
          <Knopf className="w-full text-lg" disabled={laeuft || profil.kochtage.length === 0 || passende(profil) === 0} onClick={() => onFertig(profil)}>Woche planen</Knopf>
        </div>
      </div>
    </main>
  );
}
