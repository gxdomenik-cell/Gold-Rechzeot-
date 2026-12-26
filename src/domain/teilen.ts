import { zeitraum } from './datum';
import type { Einkaufsliste } from './einkauf';
import { packungstext } from './format';
import { ABTEILUNG } from './texte';
import type { Tag } from './typen';

/** Offene Artikel als einfacher Text, z. B. für eine Nachricht. */
export function listeAlsText(start: Tag, liste: Pick<Einkaufsliste, 'gruppen'>, erledigt: (zutatId: string, gekauft: number) => boolean, eigene: readonly string[]): string {
  const teile = liste.gruppen.flatMap((g) => {
    const zeilen = g.positionen.filter((p) => !erledigt(p.zutat.id, p.gekauft)).map((p) => `- ${p.zutat.name}: ${packungstext(p)}`);
    return zeilen.length > 0 ? [[ABTEILUNG[g.abteilung], ...zeilen].join('\n')] : [];
  });
  if (eigene.length > 0) teile.push(['Außerdem', ...eigene.map((n) => `- ${n}`)].join('\n'));
  return [`Einkaufsliste, ${zeitraum(start)}`, ...teile].join('\n\n');
}
