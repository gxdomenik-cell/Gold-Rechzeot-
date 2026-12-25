import { useMemo, useState } from 'react';
import { KATALOG } from '../data/katalog';
import { tagLang } from '../domain/datum';
import { dauer, euro } from '../domain/format';
import { vorschlaege } from '../domain/planer';
import { formText } from '../domain/texte';
import type { Cent, Mahlzeit, Profil, Tag } from '../domain/typen';
import { setzeFest, setzePortionen, streiche, verschiebeGericht } from '../store/aktionen';
import { gehe } from '../store/haken';
import { speichere } from '../store/melden';
import { Knopf, Wahl, Zaehler, Zeile } from '../ui/bausteine';
import { GerichtBild } from '../ui/GerichtBild';

export const preisunterschied = (cent: Cent) =>
  Math.abs(cent) < 10 ? 'etwa gleicher Preis' : `${euro(Math.abs(cent))} ${cent < 0 ? 'günstiger' : 'teurer'}`;

interface Props {
  tag: Tag; start: Tag; heute: Tag; tage: Tag[]; profil: Profil;
  mahlzeiten: Mahlzeit[]; fehlt: ReadonlySet<string>; zuletzt: ReadonlyMap<string, number>; favoriten: ReadonlySet<string>;
  /** Führt eine Änderung aus, schließt das Blatt und bietet „Rückgängig“ an. */
  aendere: (text: string, aktion: () => Promise<unknown>) => void;
  onWahl: (rezeptId: string, portionen: number) => void;
}

/** Alles, was man an einem Tag ändern kann. Tauschen steht oben, weil man es am häufigsten braucht. */
export function Tagesblatt({ tag, start, heute, tage, profil, mahlzeiten, fehlt, zuletzt, favoriten, aendere, onWahl }: Props) {
  const [runde, setRunde] = useState(0);
  const [verschieben, setVerschieben] = useState(false);
  const gericht = mahlzeiten.find((m) => m.tag === tag);
  const portionen = gericht?.portionen ?? profil.personen;
  const liste = useMemo(
    () => vorschlaege({ mahlzeiten, tag, profil, katalog: KATALOG, fehltImSchrank: fehlt, zuletzt, favoriten, runde }),
    [mahlzeiten, tag, profil, fehlt, zuletzt, favoriten, runde],
  );

  if (verschieben && gericht) {
    return (
      <div className="grid gap-2">
        <p className="text-grau">Liegt dort schon ein Gericht, tauschen beide den Platz.</p>
        {tage.filter((t) => t >= heute && t !== tag).map((t) => {
          const dort = mahlzeiten.find((m) => m.tag === t);
          return <Wahl key={t} an={false} titel={tagLang(t)} text={dort ? KATALOG.rezepte.get(dort.rezeptId)?.titel : 'noch frei'} onClick={() => aendere('Verschoben.', () => verschiebeGericht(start, tag, t))} />;
        })}
      </div>
    );
  }
  return (
    <>
      {liste.length === 0 ? <p className="text-grau">Zu deinen Angaben passt gerade kein anderes Gericht.</p> : (
        <ul className="-mx-2">
          {liste.map(({ rezept, unterschied }) => (
            <li key={rezept.id}>
              <button type="button" onClick={() => onWahl(rezept.id, portionen)} className="flex min-h-16 w-full items-center gap-3 rounded-2xl p-2 text-left active:bg-kraut-hell">
                <GerichtBild rezept={rezept} className="size-14 shrink-0" />
                <span className="min-w-0">
                  <span className="block leading-snug font-bold">{rezept.titel}</span>
                  <span className="block text-[0.9375rem] leading-snug text-grau">{dauer(rezept.minuten)}, {formText(rezept, KATALOG)}, {preisunterschied(unterschied)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2">
        {liste.length > 0 && <Knopf art="zweit" symbol="neu" onClick={() => setRunde(runde + 1)}>Andere</Knopf>}
        <Knopf art="zweit" symbol="suche" onClick={() => gehe(`auswahl/${tag}`)}>Selbst suchen</Knopf>
      </div>
      {gericht && (
        <div className="mt-6 border-t border-linie pt-4">
          <p className="mb-2 font-semibold">Für wie viele Personen?</p>
          <Zaehler name="Portionen" wert={portionen} min={1} max={12} anzeige={String(portionen)} onChange={(n) => speichere(setzePortionen(start, tag, n))} />
          <div className="mt-3">
            <Zeile symbol="fest" titel={gericht.fest ? 'Nicht mehr festhalten' : 'Festhalten'} text={gericht.fest ? 'Darf beim Neuplanen wieder wechseln.' : 'Bleibt stehen, wenn du die Woche neu planst.'} onClick={() => speichere(setzeFest(start, tag, !gericht.fest))} />
            <Zeile symbol="tausch" titel="Auf einen anderen Tag legen" onClick={() => setVerschieben(true)} />
            <Zeile symbol="zu" titel="Gericht streichen" text="Der Tag bleibt frei, bis du neu planst." onClick={() => aendere('Gestrichen.', () => streiche(start, tag))} />
          </div>
        </div>
      )}
    </>
  );
}
