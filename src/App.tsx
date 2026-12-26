import { useLiveQuery } from 'dexie-react-hooks';
import { Component, useEffect, useState, type ReactNode } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { APP } from './config/app';
import { KATALOG, ladeSammlung } from './data/katalog';
import { plusTage, wochenstart } from './domain/datum';
import type { Profil, Tag } from './domain/typen';
import { plane, speichereProfil } from './store/aktionen';
import { db } from './store/db';
import { gehe, startwoche, useAktion, useHeute, useWeg } from './store/haken';
import { useGescheitert, verstanden } from './store/melden';
import { Hinweis, Knopf } from './ui/bausteine';
import { Logo } from './ui/Logo';
import { Symbol, type Symbolname } from './ui/Symbol';
import { Einkauf } from './views/Einkauf';
import { Einrichtung, vergissEntwurf } from './views/Einrichtung';
import { istBereich, ProfilBearbeiten, ProfilSeite } from './views/Profil';
import { Kochen } from './views/Kochen';
import { Rezeptliste, Rezeptseite } from './views/Rezepte';
import { Woche } from './views/Woche';
import { Wochen } from './views/Wochen';

const REITER: [string, string, Symbolname][] = [
  ['woche', 'Woche', 'woche'], ['rezepte', 'Rezepte', 'rezepte'], ['einkauf', 'Einkauf', 'einkauf'], ['profil', 'Profil', 'profil'],
];

const Navigation = ({ aktiv }: { aktiv: string }) => (
  <nav aria-label="Hauptbereiche" className="pointer-events-none fixed inset-x-0 bottom-0 z-20 bg-linear-to-t from-papier from-50% to-transparent px-4 pt-14 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
    <ul className="pointer-events-auto mx-auto grid h-(--nav) max-w-xl grid-cols-4 rounded-full bg-blatt p-1 shadow-hoch ring-1 ring-linie">
      {REITER.map(([weg, name, symbol]) => (
        <li key={weg}>
          <a href={`#/${weg}`} onClick={() => setTimeout(() => scrollTo(0, 0))} aria-current={aktiv === weg ? 'page' : undefined} className={`flex h-full flex-col items-center justify-center gap-0.5 rounded-full text-[min(0.8125rem,4vw)] leading-tight font-semibold ${aktiv === weg ? 'bg-limette-hell' : 'text-grau'}`}>
            <Symbol name={symbol} className="size-[min(1.5rem,7vw)]" />{name}
          </a>
        </li>
      ))}
    </ul>
  </nav>
);

function NeueVersion() {
  const { needRefresh: [neu], updateServiceWorker } = useRegisterSW({
    onRegisteredSW: (_, r) => {
      // Schaut nach neuen Versionen, wenn die App wieder geöffnet wird.
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && navigator.onLine && void r?.update().catch(() => undefined));
    },
  });
  if (!neu) return null;
  return (
    <div role="status" className="fixed inset-x-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-30 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-full bg-tinte p-1.5 pl-5 text-papier shadow-hoch">
      <span className="font-semibold">Neue Version verfügbar</span>
      <button type="button" onClick={() => void updateServiceWorker(true)} className="min-h-11 rounded-full bg-papier px-4 font-bold text-tinte">Neu laden</button>
    </div>
  );
}

const Stoerung = () => (
  <main className="mx-auto max-w-xl px-5 py-16">
    <Hinweis art="fehler" role="alert" titel={`${APP.name} kann gerade nicht weiterarbeiten.`}>
      <p>Lade die App neu. Hilft das nicht, erlaubt dein Browser vielleicht kein Speichern, zum Beispiel im privaten Modus.</p>
      <Knopf onClick={() => { location.hash = '/'; location.reload(); }}>Neu laden</Knopf>
    </Hinweis>
  </main>
);

class Auffangen extends Component<{ children: ReactNode }, { fehler: boolean }> {
  override state = { fehler: false };
  static getDerivedStateFromError = () => ({ fehler: true });
  override render() {
    return this.state.fehler ? <Stoerung /> : this.props.children;
  }
}

function Speicherfehler() {
  if (!useGescheitert()) return null;
  return (
    <div className="fixed inset-x-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-30 mx-auto max-w-xl shadow-lg">
      <Hinweis art="fehler" role="alert" titel="Das wurde nicht gespeichert.">
        <p>Vielleicht ist der Speicher deines Handys voll. Versuch es noch einmal.</p>
        <Knopf art="zweit" onClick={verstanden}>Verstanden</Knopf>
      </Hinweis>
    </div>
  );
}

/** Färbt den Rand des Browsers und die Leiste mit Uhr und Akku. */
function faerbeRand(name: '--papier' | '--wald') {
  const farbe = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => { m.content = farbe; });
}

function Inhalt({ profil }: { profil: Profil }) {
  const heute = useHeute();
  const weg = useWeg();
  // Gemerkt wird ein Datum aus der Wochenmitte, kein Abstand. Sonst spränge die Ansicht um Mitternacht eine Woche weiter.
  const [gewaehlt, setGewaehlt] = useState<Tag | null>(null);
  const [bereich = 'woche', id, zusatz, fuer] = weg;
  const pfad = weg.join('/');
  useEffect(() => { if (id || bereich === 'wochen') scrollTo(0, 0); }, [pfad, id, bereich]);
  // Die Leiste des Handys nimmt die Farbe des Seitenkopfs an.
  const oben = (['wochen', 'rezepte', 'kochen', 'auswahl', 'profil'].includes(bereich)) ? '--papier' : '--wald';
  useEffect(() => faerbeRand(oben), [oben]);

  const start = gewaehlt ? wochenstart(gewaehlt, profil.ersterTag) : startwoche(profil, heute);
  const wahl = { start, heute, ersterTag: profil.ersterTag, blaettere: (n: number) => setGewaehlt(plusTage(start, 7 * n + 3)) };
  const rezept = (bereich === 'rezepte' || bereich === 'kochen') && id ? KATALOG.rezepte.get(id) : undefined;
  const portionen = Math.min(12, Math.max(1, Math.round(Number(zusatz)) || profil.personen));

  const ziel = [id, fuer].find((t) => t && /^\d{4}-\d\d-\d\d$/.test(t) && t >= heute);

  if (rezept && bereich === 'kochen') return <><Kochen key={pfad} rezept={rezept} portionen={portionen} /><Speicherfehler /></>;
  let seite: ReactNode;
  if (rezept) seite = <Rezeptseite key={pfad} rezept={rezept} profil={profil} heute={heute} portionenStart={portionen} ziel={ziel} onEingeplant={(tag) => { setGewaehlt(tag); gehe('woche'); }} />;
  else if (bereich === 'auswahl' && ziel) seite = <Rezeptliste profil={profil} ziel={ziel} />;
  else if (bereich === 'rezepte') seite = <Rezeptliste profil={profil} />;
  else if (bereich === 'einkauf') seite = <Einkauf profil={profil} wahl={wahl} />;
  else if (bereich === 'wochen') seite = <Wochen profil={profil} heute={heute} onWoche={(s) => { setGewaehlt(plusTage(s, 3)); gehe('woche'); scrollTo(0, 0); }} />;
  else if (bereich === 'profil') seite = id && istBereich(id) ? <ProfilBearbeiten key={id} profil={profil} id={id} /> : <ProfilSeite profil={profil} gespeichert={id === 'gespeichert'} />;
  else seite = <Woche profil={profil} wahl={wahl} />;
  return <>{seite}<Speicherfehler /><Navigation aktiv={bereich === 'auswahl' ? 'rezepte' : REITER.some(([w]) => w === bereich) ? bereich : 'woche'} /></>;
}

function Start() {
  const profil = useLiveQuery(async () => (await db.profil.get('ich')) ?? null);
  const [kaputt, setKaputt] = useState(false);
  const [rezepte, setRezepte] = useState<'laden' | 'da' | 'fehler'>('laden');
  const lade = () => ladeSammlung().then(() => setRezepte('da'), () => setRezepte('fehler'));
  useEffect(() => {
    void lade();
    // Ohne diesen Aufruf bliebe die App bei gesperrtem Speicher einfach leer.
    db.open().catch((e: unknown) => {
      console.error(e);
      setKaputt(true);
    });
  }, []);
  const heute = useHeute();
  const { tu, fehler, laeuft } = useAktion();
  if (kaputt) return <Stoerung />;
  if (rezepte === 'fehler') {
    return (
      <main className="mx-auto max-w-xl px-5 py-16">
        <Hinweis art="achtung" role="alert" titel="Die Rezepte ließen sich nicht laden.">
          <p>Beim ersten Start braucht die App Internet. Danach geht es auch ohne.</p>
          <Knopf onClick={() => { setRezepte('laden'); void lade(); }}>Noch einmal</Knopf>
        </Hinweis>
      </main>
    );
  }
  if (profil === undefined || rezepte === 'laden') {
    return (
      <div role="status" className="spaet grid min-h-dvh place-content-center justify-items-center gap-4 text-grau">
        <Logo className="h-20 w-auto" />Lädt …
      </div>
    );
  }
  if (profil) return <Inhalt profil={profil} />;
  return (
    <>
      {fehler && <div className="fixed inset-x-3 top-3 z-30"><Hinweis art="fehler" role="alert" titel="Speichern hat nicht geklappt."><p>Versuch es noch einmal. Im privaten Modus kann die App nichts speichern.</p></Hinweis></div>}
      <Einrichtung
        laeuft={laeuft}
        onFertig={(neu) => void tu(async () => {
          // Erst planen, dann zeigen: So erscheint die Woche gleich gefüllt.
          await db.transaction('rw', db.profil, db.mahlzeiten, db.wochen, db.artikel, db.favoriten, async () => {
            await speichereProfil(neu);
            await plane(startwoche(neu, heute));
          });
          vergissEntwurf();
          gehe('woche');
          scrollTo(0, 0);
        })}
      />
    </>
  );
}

export const App = () => <Auffangen><Start /><NeueVersion /></Auffangen>;
