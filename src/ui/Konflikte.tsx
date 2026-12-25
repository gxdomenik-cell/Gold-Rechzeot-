import type { ReactNode } from 'react';
import { KATALOG } from '../data/katalog';
import { tagLang } from '../domain/datum';
import { ausschluesse, type Ausschluss } from '../domain/filter';
import { ALLERGEN, GERAET } from '../domain/texte';
import type { Mahlzeit, Profil, Tag } from '../domain/typen';
import { Hinweis } from './bausteine';

export function grundText(a: Ausschluss): string {
  if ('zutat' in a && a.zutat.ungeprueft && a.art !== 'abgelehnt') return `hat eine ungeprüfte Zutat (${a.zutat.name})`;
  switch (a.art) {
    case 'allergen': return `${a.sicher ? 'enthält' : 'kann je nach Hersteller enthalten:'} ${ALLERGEN[a.allergen].replace(/ \(.*/, '')} (${a.zutat.name})`;
    case 'ernaehrung': return `passt nicht zu deiner Ernährung (${a.zutat.name})`;
    case 'abgelehnt': return `enthält ${a.zutat.name}, das magst du nicht`;
    case 'geraet': return `braucht: ${GERAET[a.geraet]}`;
    case 'unbekannt': return 'hat eine unbekannte Zutat';
  }
}

/** Der wichtigste Grund: Sicheres vor „je nach Hersteller“ und vor Ungeprüftem. */
export const hauptgrund = (alle: Ausschluss[]) => alle.find((a) => !('zutat' in a && a.zutat.ungeprueft) && !(a.art === 'allergen' && !a.sicher)) ?? alle[0];

/** Geplante Gerichte ab heute, die gegen das Profil verstoßen, zum Beispiel nach einer neuen Allergie. */
export const konflikte = (mahlzeiten: readonly Mahlzeit[], profil: Profil, heute: Tag) =>
  mahlzeiten.filter((m) => m.tag >= heute).flatMap((m) => {
    const rezept = KATALOG.rezepte.get(m.rezeptId);
    const grund = rezept && hauptgrund(ausschluesse(rezept, profil, KATALOG));
    return rezept && grund ? [{ tag: m.tag, titel: rezept.titel, grund: grundText(grund) }] : [];
  });

export const Konflikthinweis = ({ liste, children }: { liste: ReturnType<typeof konflikte>; children: ReactNode }) => liste.length > 0 && (
  <Hinweis art="fehler" role="alert" titel={liste.length === 1 ? 'Ein Gericht passt nicht mehr zu deinen Angaben.' : `${liste.length} Gerichte passen nicht mehr zu deinen Angaben.`}>
    <ul className="space-y-1">
      {liste.map((k) => <li key={k.tag}><b>{tagLang(k.tag)}:</b> {k.titel} {k.grund}.</li>)}
    </ul>
    {children}
  </Hinweis>
);
