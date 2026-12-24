import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { APP } from '../config/app';
import { KATALOG } from '../data/katalog';
import { WOCHENTAGE } from '../domain/datum';
import { passt } from '../domain/filter';
import { euro } from '../domain/format';
import { ABLEHNBAR, ALLERGEN, ERNAEHRUNG, GERAET, MARKT, PRIORITAET } from '../domain/texte';
import { ALLERGENE, ERNAEHRUNGEN, GERAETE, MAERKTE, PRIORITAETEN, type Gruppe, type Profil } from '../domain/typen';
import { gehe, useWeg } from '../store/haken';
import { Hinweis, Knopf, Wahl, Zaehler } from '../ui/bausteine';
import { Logo } from '../ui/Logo';
import { Symbol } from '../ui/Symbol';

export const VORGABE: Profil = {
  personen: 2, budgetCent: 5000, markt: 'lidl', kochtage: [1, 2, 3, 4, 5], ersterTag: 1, ernaehrung: 'alles',
  allergien: [], abgelehnt: [], geraete: ['herd', 'ofen'], prioritaeten: ['guenstig'],
};

const umschalten = <T,>(liste: readonly T[], x: T): T[] => (liste.includes(x) ? liste.filter((y) => y !== x) : [...liste, x]);

interface Teil { profil: Profil; setze: (p: Partial<Profil>) => void }

const Abschnitt = ({ titel, text, children }: { titel: string; text?: string; children: ReactNode }) => (
  <fieldset className="min-w-0">
    <legend className="font-titel text-lg font-bold">{titel}</legend>
    {text && <p className="mt-0.5 text-grau">{text}</p>}
    <div className="mt-3">{children}</div>
  </fieldset>
);

function Haushalt({ profil, setze }: Teil) {
  return (
    <>
      <Abschnitt titel="Für wie viele Personen?">
        <Zaehler name="Personen" wert={profil.personen} min={1} max={8} onChange={(personen) => setze({ personen })} anzeige={String(profil.personen)} />
      </Abschnitt>
      <Abschnitt titel="Budget pro Woche" text="Für die geplanten Abendessen, nicht für den ganzen Einkauf.">
        <Zaehler name="Budget" wert={profil.budgetCent} min={1000} max={30000} schritt={500} onChange={(budgetCent) => setze({ budgetCent })} anzeige={euro(profil.budgetCent)} />
      </Abschnitt>
      <Abschnitt titel="Wo kaufst du ein?" text="Die Preise sind in dieser Version noch geschätzt und für alle Märkte gleich.">
        <div className="grid grid-cols-2 gap-2">
          {MAERKTE.map((m) => <Wahl key={m} an={profil.markt === m} onClick={() => setze({ markt: m })} titel={MARKT[m]} />)}
        </div>
      </Abschnitt>
    </>
  );
}

function Tage({ profil, setze }: Teil) {
  return (
    <>
      <Abschnitt titel="An welchen Tagen kochst du?">
        <div className="-mx-2 grid grid-cols-[repeat(auto-fit,minmax(2.75rem,1fr))] gap-1">
          {WOCHENTAGE.map(({ nr, kurz, lang }) => {
            const an = profil.kochtage.includes(nr);
            return (
              <button
                key={nr} type="button" aria-pressed={an} onClick={() => setze({ kochtage: umschalten(profil.kochtage, nr) })}
                className={`h-14 rounded-xl border-2 font-titel text-lg font-bold transition ${an ? 'border-kraut bg-kraut text-auf-kraut' : 'border-rand/60 bg-blatt'}`}
              >
                <span aria-hidden>{kurz}</span>
                <span className="sr-only">{lang}</span>
              </button>
            );
          })}
        </div>
        {profil.kochtage.length === 0 && <p role="alert" className="mt-3 font-semibold text-tomate">Wähle mindestens einen Tag.</p>}
      </Abschnitt>
      <Abschnitt titel="Womit beginnt deine Woche?" text="Am besten mit dem Tag, an dem du einkaufst.">
        <div className="grid grid-cols-2 gap-2">
          {WOCHENTAGE.map(({ nr, lang }) => <Wahl key={nr} an={profil.ersterTag === nr} onClick={() => setze({ ersterTag: nr })} titel={lang} />)}
        </div>
      </Abschnitt>
    </>
  );
}

function Essen({ profil, setze }: Teil) {
  const [suche, setSuche] = useState('');
  const treffer = useMemo(() => {
    const s = suche.trim().toLocaleLowerCase('de');
    if (s.length < 2) return [];
    const hat = (n: string) => n.toLocaleLowerCase('de').includes(s);
    return [
      ...ABLEHNBAR.filter(([, name]) => hat(name)).map(([g, name]) => ({ id: `gruppe:${g}`, name: `Alles mit ${name}` })),
      ...[...KATALOG.zutaten.values()].filter((z) => [z.name, ...z.synonyme].some(hat)),
    ].slice(0, 8);
  }, [suche]);
  const einzelne = profil.abgelehnt.filter((id) => !id.startsWith('gruppe:'));
  const lehneAb = (id: string) => setze({ abgelehnt: umschalten(profil.abgelehnt, id) });
  return (
    <>
      <Abschnitt titel="Wie isst du?">
        <div className="grid grid-cols-2 gap-2">
          {ERNAEHRUNGEN.map((e) => <Wahl key={e} an={profil.ernaehrung === e} onClick={() => setze({ ernaehrung: e })} {...ERNAEHRUNG[e]} />)}
        </div>
        <p className="mt-3 text-[0.9375rem] text-grau">Low Carb und proteinreich folgen, sobald die App Nährwerte berechnet.</p>
      </Abschnitt>
      <Abschnitt titel="Allergien und Unverträglichkeiten" text="Gerichte mit diesen Zutaten schlägt die App nie vor.">
        <div className="grid grid-cols-2 gap-2">
          {ALLERGENE.map((a) => <Wahl key={a} an={profil.allergien.includes(a)} onClick={() => setze({ allergien: umschalten(profil.allergien, a) })} titel={ALLERGEN[a]} />)}
        </div>
        <div className="mt-3">
          <Hinweis art="achtung" titel="Es zählt immer die Packung.">
            <p>Rezepturen unterscheiden sich je Hersteller. Spuren („kann … enthalten“) kennt die App nicht. Lies bei einer Allergie jede Zutatenliste.</p>
          </Hinweis>
        </div>
      </Abschnitt>
      <Abschnitt titel="Was magst du nicht?">
        <div className="flex flex-wrap gap-2">
          {ABLEHNBAR.map(([g, name]: [Gruppe, string]) => <Wahl key={g} an={profil.abgelehnt.includes(`gruppe:${g}`)} onClick={() => lehneAb(`gruppe:${g}`)} titel={name} />)}
          {einzelne.map((id) => <Wahl key={id} an onClick={() => lehneAb(id)} titel={KATALOG.zutaten.get(id)?.name ?? id} />)}
        </div>
        <label className="mt-3 flex min-h-12 items-center gap-2 rounded-xl border-2 border-rand/60 bg-blatt px-3 focus-within:border-kraut">
          <Symbol name="suche" className="size-5 text-grau" />
          <span className="sr-only">Einzelne Zutat suchen</span>
          <input value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Einzelne Zutat suchen" className="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-grau" />
        </label>
        {treffer.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {treffer.map((z) => <Wahl key={z.id} an={profil.abgelehnt.includes(z.id)} onClick={() => lehneAb(z.id)} titel={z.name} />)}
          </div>
        )}
        {suche.trim().length >= 2 && treffer.length === 0 && <p className="mt-2 text-grau">Diese Zutat kommt in keinem Rezept vor.</p>}
      </Abschnitt>
    </>
  );
}

function Kueche({ profil, setze }: Teil) {
  return (
    <>
      <Abschnitt titel="Was steht in deiner Küche?">
        <div className="grid grid-cols-2 gap-2">
          {GERAETE.map((g) => <Wahl key={g} an={profil.geraete.includes(g)} onClick={() => setze({ geraete: umschalten(profil.geraete, g) })} titel={GERAET[g]} />)}
        </div>
      </Abschnitt>
      <Abschnitt titel="Was ist dir wichtig?" text="Du kannst mehreres wählen.">
        <div className="grid gap-2">
          {PRIORITAETEN.map((p) => <Wahl key={p} an={profil.prioritaeten.includes(p)} onClick={() => setze({ prioritaeten: umschalten(profil.prioritaeten, p) })} {...PRIORITAET[p]} />)}
        </div>
      </Abschnitt>
    </>
  );
}

export const SCHRITTE = [
  { id: 'haushalt', titel: 'Haushalt und Budget', Teil: Haushalt },
  { id: 'tage', titel: 'Kochtage', Teil: Tage },
  { id: 'essen', titel: 'Essen und Allergien', Teil: Essen },
  { id: 'kueche', titel: 'Küche und Vorlieben', Teil: Kueche },
] as const;

const passende = (p: Profil) => [...KATALOG.rezepte.values()].filter((r) => passt(r, p, KATALOG)).length;

export function Passend({ profil }: { profil: Profil }) {
  const n = passende(profil);
  if (n >= profil.kochtage.length) return <p role="status" className="text-center text-[0.9375rem] text-grau">{n} von {KATALOG.rezepte.size} Gerichten passen zu dir.</p>;
  return (
    <Hinweis art="achtung" role="status" titel={n === 0 ? 'Dazu passt noch kein Gericht.' : `Dazu ${n === 1 ? 'passt nur 1 Gericht' : `passen nur ${n} Gerichte`}.`}>
      <p>{n === 0 ? 'Nimm eine Einschränkung heraus oder schalte ein Küchengerät dazu.' : 'Einige Kochtage bleiben leer. Mit den nächsten Versionen kommen mehr Rezepte dazu.'}</p>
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
  const [bereich, schritt] = useWeg();
  // Jeder Schritt hat eine eigene Adresse, damit die Zurück-Taste einen Schritt zurückgeht.
  const nr = bereich === 'einrichtung' ? Math.min(SCHRITTE.length, Math.max(1, Math.round(Number(schritt)) || 1)) - 1 : -1;
  const [profil, setProfil] = useState(ladeEntwurf);
  const geheZu = (n: number) => gehe(n < 0 ? '' : `einrichtung/${n + 1}`);
  useEffect(() => { scrollTo(0, 0); }, [nr]);
  useEffect(() => { merkeEntwurf(profil); }, [profil]);
  if (nr < 0) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-between px-5 pt-[calc(3rem+env(safe-area-inset-top))] pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <div>
          <Logo className="h-24 w-auto" />
          <h1 className="mt-8 text-[2.5rem] font-extrabold leading-[1.05]">Was gibt es diese Woche zu essen?</h1>
          <p className="mt-4 text-lg">{APP.name} plant deine Abendessen, bleibt in deinem Budget und schreibt die Einkaufsliste.</p>
          <p className="mt-3 text-grau">Kostenlos, ohne Konto und ohne Werbung. Deine Angaben bleiben auf diesem Gerät.</p>
          {imSafariTab && (
            <div className="mt-6">
              <Hinweis titel="Zuerst auf den Home-Bildschirm legen">
                <p>Tippe in Safari auf „Teilen“ und dann auf „Zum Home-Bildschirm“. Öffne die App von dort. Was du hier in Safari eingibst, fehlt sonst in der App.</p>
              </Hinweis>
            </div>
          )}
        </div>
        <Knopf className="mt-10 w-full text-lg" onClick={() => geheZu(0)}>Los geht’s</Knopf>
      </main>
    );
  }
  const { titel, Teil } = SCHRITTE[nr]!;
  const letzter = nr === SCHRITTE.length - 1;
  return (
    <main className="mx-auto max-w-xl px-5 pt-[calc(1rem+env(safe-area-inset-top))] pb-44">
      <div className="flex gap-1.5" aria-hidden>
        {SCHRITTE.map((s, i) => <span key={s.id} className={`h-1.5 flex-1 rounded-full ${i <= nr ? 'bg-kraut' : 'bg-linie'}`} />)}
      </div>
      <p className="mt-4 text-grau">Schritt {nr + 1} von {SCHRITTE.length}</p>
      <h1 className="text-3xl font-extrabold leading-tight">{titel}</h1>
      <div className="mt-6 space-y-8">
        <Teil profil={profil} setze={(p) => setProfil((alt) => ({ ...alt, ...p }))} />
      </div>
      <div className="leiste fixed inset-x-0 bottom-0 border-t border-linie bg-papier px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-xl space-y-3">
          {nr >= 2 && <Passend profil={profil} />}
          <div className="flex flex-wrap gap-3">
            <Knopf art="zweit" onClick={() => geheZu(nr - 1)}>Zurück</Knopf>
            <Knopf
              className="flex-1" disabled={laeuft || profil.kochtage.length === 0 || (letzter && passende(profil) === 0)}
              onClick={() => (letzter ? onFertig(profil) : geheZu(nr + 1))}
            >
              {letzter ? 'Woche planen' : 'Weiter'}
            </Knopf>
          </div>
        </div>
      </div>
    </main>
  );
}
