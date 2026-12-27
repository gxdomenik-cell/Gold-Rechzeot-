import { useState } from 'react';
import { APP } from '../config/app';
import { KATALOG, PREISSTAND } from '../data/katalog';
import { datumVoll, WOCHENTAGE } from '../domain/datum';
import { euro } from '../domain/format';
import { ALLERGEN, ERNAEHRUNG, MARKT, PRIORITAET } from '../domain/texte';
import { GERAETE, type Profil } from '../domain/typen';
import { exportiere, loescheAlles, speichereProfil } from '../store/aktionen';
import { gehe, useAktion } from '../store/haken';
import { Blatt, Hinweis, Knopf, SymbolKnopf } from '../ui/bausteine';
import { Symbol, type Symbolname } from '../ui/Symbol';
import { Abschnitt, BEREICHE, Passend } from './Einrichtung';

const UEBERSICHT: Record<(typeof BEREICHE)[number]['id'], (p: Profil) => string> = {
  haushalt: (p) => `${p.personen === 1 ? '1 Person' : `${p.personen} Personen`}, ${euro(p.budgetCent)} pro Woche, ${MARKT[p.markt]}`,
  tage: (p) => WOCHENTAGE.filter((t) => p.kochtage.includes(t.nr)).map((t) => t.kurz).join(', '),
  essen: (p) => [ERNAEHRUNG[p.ernaehrung].titel, ...p.allergien.map((a) => `ohne ${ALLERGEN[a].replace(/ \(.*/, '')}`), ...(p.abgelehnt.length > 0 ? [`${p.abgelehnt.length} abgelehnt`] : [])].join(', '),
  kueche: (p) => [`${p.geraete.length} von ${GERAETE.length} Geräten`, ...p.prioritaeten.map((x) => PRIORITAET[x].titel.toLocaleLowerCase('de'))].join(', ') || 'nichts gewählt',
};

const SYMBOL: Record<(typeof BEREICHE)[number]['id'], Symbolname> = { haushalt: 'leute', tage: 'kalender', essen: 'rezepte', kueche: 'kochen' };

export const istBereich = (id: string | undefined) => BEREICHE.some((s) => s.id === id);

export function ProfilBearbeiten({ profil, id }: { profil: Profil; id: string }) {
  const [entwurf, setEntwurf] = useState(profil);
  const { tu, fehler, laeuft } = useAktion();
  const bereich = BEREICHE.find((s) => s.id === id);
  if (!bereich) return null;
  const { fragen, titel } = bereich;
  return (
    <main className="mx-auto max-w-xl px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-60">
      <SymbolKnopf symbol="links" titel="Zurück ohne Speichern" onClick={() => gehe('profil')} className="bg-blatt shadow-karte" />
      <h1 className="mt-4 text-3xl font-extrabold leading-tight">{titel}</h1>
      <div className="mt-6 space-y-9">{fragen.map((f) => <Abschnitt key={f} frage={f} profil={entwurf} setze={(p) => setEntwurf((alt) => ({ ...alt, ...p }))} />)}</div>
      <div className="leiste fixed inset-x-0 bottom-[calc(var(--nav)+0.75rem+env(safe-area-inset-bottom))] z-30 bg-linear-to-t from-papier from-70% to-transparent px-4 pt-8 pb-2">
        <div className="mx-auto max-w-xl space-y-2">
          {fehler && <p role="alert" className="font-semibold text-tomate">Speichern hat nicht geklappt. Versuch es noch einmal.</p>}
          <Passend profil={entwurf} />
          <Knopf
            className="fest w-full" disabled={laeuft || entwurf.kochtage.length === 0}
            onClick={() => void tu(() => speichereProfil(entwurf)).then((ok) => ok && gehe('profil/gespeichert'))}
          >
            Speichern
          </Knopf>
        </div>
      </div>
    </main>
  );
}

export function ProfilSeite({ profil, gespeichert }: { profil: Profil; gespeichert: boolean }) {
  const [loeschen, setLoeschen] = useState(false);
  const { tu, fehler, laeuft } = useAktion();
  const herunterladen = async () => {
    const url = URL.createObjectURL(new Blob([await exportiere()], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `${APP.datenbank}-daten.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  return (
    <main className="mx-auto max-w-xl px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-32">
      <h1 className="text-[2rem] leading-none font-extrabold">Profil</h1>
      {gespeichert && (
        <div className="mt-3">
          <Hinweis role="status" titel="Gespeichert.">
            <p>Dein Wochenplan bleibt, wie er ist, bis du ihn neu planst.</p>
            <a href="#/woche" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Zum Wochenplan</a>
          </Hinweis>
        </div>
      )}
      <ul className="mt-4 overflow-hidden rounded-3xl bg-blatt shadow-karte">
        {BEREICHE.map((s) => (
          <li key={s.id} className="border-t border-linie first:border-t-0">
            <a href={`#/profil/${s.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 active:bg-linie/40">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-limette text-auf-limette"><Symbol name={SYMBOL[s.id]} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[1.0625rem] font-bold tracking-tight">{s.titel}</span>
                <span className="block text-[0.9375rem] leading-snug text-grau">{UEBERSICHT[s.id](profil)}</span>
              </span>
              <Symbol name="rechts" className="size-5 text-grau" />
            </a>
          </li>
        ))}
      </ul>

      <h2 className="mt-8 px-1 text-xl font-bold">Deine Daten</h2>
      <p className="mt-1 px-1 text-grau">Alles liegt nur auf diesem Gerät. Löschst du die Browserdaten, ist es weg. Auf dem iPhone kann Safari Daten nach etwa einer Woche ohne Nutzung selbst löschen. Nutze die App dort vom Home-Bildschirm.</p>
      {fehler && <p role="alert" className="mt-2 px-1 font-semibold text-tomate">Das hat nicht geklappt. Versuch es noch einmal.</p>}
      <div className="mt-3 grid gap-2">
        <Knopf art="zweit" disabled={laeuft} onClick={() => void tu(herunterladen)}>Daten als Datei herunterladen</Knopf>
        <Knopf art="leise" onClick={() => setLoeschen(true)}>Alle Daten löschen</Knopf>
      </div>

      <h2 className="mt-8 px-1 text-xl font-bold">Über {APP.name}</h2>
      <div className="mt-2 space-y-3 px-1">
        <p>Alle Preise sind eigene Schätzungen, Stand {datumVoll(PREISSTAND)}. Sie gelten für alle Märkte gleich und stammen nicht aus Prospekten oder Kassen.</p>
        <p>{KATALOG.rezepte.size.toLocaleString('de-DE')} Rezepte aus dem <a href="https://www.kochwiki.org" target="_blank" rel="noreferrer" className="underline underline-offset-2">Koch-Wiki</a> (CC BY-SA 3.0) und dem <a href="https://de.wikibooks.org/wiki/Kochbuch" target="_blank" rel="noreferrer" className="underline underline-offset-2">Wikibooks-Kochbuch</a> (CC BY-SA 4.0). Jedes Rezept nennt seine Quelle. Die Bilder sind gezeichnet und zeigen nicht das echte Gericht.</p>
        <p>Hinweise zu Garen und Lagern wurden bei BfR und BZfE nachgelesen.</p>
        <p>Schrift: Inter, unter der SIL Open Font License.</p>
        <a href="./rezepte-lizenz.txt" target="_blank" rel="noreferrer" className="mr-6 inline-flex min-h-11 items-center underline underline-offset-4">Lizenz der Rezepte</a>
        <a href="./fotos-lizenz.txt" target="_blank" rel="noreferrer" className="mr-6 inline-flex min-h-11 items-center underline underline-offset-4">Lizenz der Fotos</a>
        <a href="./schriften-lizenz.txt" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">Lizenztext der Schrift</a>
        <p className="text-grau">Version {APP.version}. Kein Konto, keine Werbung, kein Tracking.</p>
        <a href={`${APP.repo}/issues`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Fehler melden (öffnet GitHub)</a>
      </div>

      <Blatt titel="Wirklich alles löschen?" offen={loeschen} onZu={() => setLoeschen(false)}>
        <p>Einrichtung, Wochenpläne und Einkaufslisten verschwinden von diesem Gerät. Das lässt sich nicht rückgängig machen.</p>
        <div className="mt-5 grid gap-2">
          <Knopf disabled={laeuft} onClick={() => void tu(loescheAlles).then((ok) => ok && gehe('woche'))}>Alles löschen</Knopf>
          <Knopf art="zweit" onClick={() => setLoeschen(false)}>Abbrechen</Knopf>
        </div>
      </Blatt>
    </main>
  );
}
