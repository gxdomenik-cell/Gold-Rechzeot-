import { useState } from 'react';
import { APP } from '../config/app';
import { PREISSTAND } from '../data/katalog';
import { datumVoll, WOCHENTAGE } from '../domain/datum';
import { euro } from '../domain/format';
import { ALLERGEN, ERNAEHRUNG, GERAET, MARKT, PRIORITAET } from '../domain/texte';
import type { Profil } from '../domain/typen';
import { exportiere, loescheAlles, speichereProfil } from '../store/aktionen';
import { gehe, useAktion } from '../store/haken';
import { Blatt, Hinweis, Knopf, SymbolKnopf } from '../ui/bausteine';
import { Symbol } from '../ui/Symbol';
import { Passend, SCHRITTE } from './Einrichtung';

const UEBERSICHT: Record<(typeof SCHRITTE)[number]['id'], (p: Profil) => string> = {
  haushalt: (p) => `${p.personen === 1 ? '1 Person' : `${p.personen} Personen`}, ${euro(p.budgetCent)} pro Woche, ${MARKT[p.markt]}`,
  tage: (p) => WOCHENTAGE.filter((t) => p.kochtage.includes(t.nr)).map((t) => t.kurz).join(', '),
  essen: (p) => [ERNAEHRUNG[p.ernaehrung].titel, ...p.allergien.map((a) => `ohne ${ALLERGEN[a].replace(/ \(.*/, '')}`), ...(p.abgelehnt.length > 0 ? [`${p.abgelehnt.length} abgelehnt`] : [])].join(', '),
  kueche: (p) => [...p.geraete.map((g) => GERAET[g]), ...p.prioritaeten.map((x) => PRIORITAET[x].titel.toLocaleLowerCase('de'))].join(', ') || 'nichts gewählt',
};

export const istSchritt = (id: string | undefined) => SCHRITTE.some((s) => s.id === id);

export function ProfilBearbeiten({ profil, id }: { profil: Profil; id: string }) {
  const [entwurf, setEntwurf] = useState(profil);
  const { tu, fehler, laeuft } = useAktion();
  const schritt = SCHRITTE.find((s) => s.id === id);
  if (!schritt) return null;
  const { Teil, titel } = schritt;
  return (
    <main className="mx-auto max-w-xl px-5 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-56">
      <SymbolKnopf symbol="links" titel="Zurück ohne Speichern" onClick={() => gehe('profil')} className="-ml-3" />
      <h1 className="text-3xl font-extrabold leading-tight">{titel}</h1>
      <div className="mt-6 space-y-8"><Teil profil={entwurf} setze={(p) => setEntwurf((alt) => ({ ...alt, ...p }))} /></div>
      <div className="leiste fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] border-t border-linie bg-papier px-5 py-3">
        <div className="mx-auto max-w-xl space-y-3">
          {fehler && <p role="alert" className="font-semibold text-tomate">Speichern hat nicht geklappt. Versuch es noch einmal.</p>}
          <Passend profil={entwurf} />
          <Knopf
            className="w-full" disabled={laeuft || entwurf.kochtage.length === 0}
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
    <main className="mx-auto max-w-xl px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-28">
      <h1 className="text-[1.75rem] font-extrabold leading-tight">Profil</h1>
      {gespeichert && (
        <div className="mt-3">
          <Hinweis role="status" titel="Gespeichert.">
            <p>Dein Wochenplan bleibt, wie er ist, bis du ihn neu planst.</p>
            <a href="#/woche" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Zum Wochenplan</a>
          </Hinweis>
        </div>
      )}
      <ul className="mt-4 overflow-hidden rounded-2xl bg-blatt">
        {SCHRITTE.map((s) => (
          <li key={s.id} className="border-t border-linie first:border-t-0">
            <a href={`#/profil/${s.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 active:bg-linie/40">
              <span className="min-w-0 flex-1">
                <span className="block font-titel text-lg font-bold">{s.titel}</span>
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
        <p>Rezepte und Bilder sind selbst erstellt. Hinweise zu Garen und Lagern wurden bei BfR und BZfE nachgelesen.</p>
        <p>Schriften: Bricolage Grotesque, Atkinson Hyperlegible Next und Spline Sans Mono unter der SIL Open Font License.</p>
        <a href="./schriften-lizenz.txt" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">Lizenztext der Schriften</a>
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
