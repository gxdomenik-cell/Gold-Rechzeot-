import type { Geraet, Rezept } from './typen';

export const GERAETEGRUPPEN: { titel: string; geraete: Geraet[] }[] = [
  { titel: 'Herd, Ofen und Co.', geraete: ['herd', 'ofen', 'mikrowelle', 'grill', 'toaster', 'fritteuse'] },
  { titel: 'Töpfe und Pfannen', geraete: ['topf', 'pfanne', 'wok', 'braeter', 'schnellkochtopf', 'daempfer'] },
  { titel: 'Zum Backen', geraete: ['backblech', 'auflaufform', 'springform', 'kastenform', 'muffinform', 'nudelholz', 'tarteform', 'gugelhupf', 'spritzbeutel'] },
  { titel: 'Mixer und Maschinen', geraete: ['stabmixer', 'handruehr', 'kuechenmaschine', 'standmixer', 'waffeleisen', 'eismaschine'] },
  { titel: 'Kleine Helfer', geraete: ['reibe', 'zitruspresse', 'presse', 'moerser', 'shaker', 'nudelmaschine', 'fleischwolf'] },
];
const NOETIG: Geraet[] = ['herd', 'topf', 'pfanne'];
const UEBLICH: Geraet[] = ['herd', 'ofen', 'mikrowelle', 'topf', 'pfanne', 'backblech', 'auflaufform', 'springform', 'kastenform', 'muffinform', 'stabmixer', 'handruehr', 'toaster', 'reibe', 'zitruspresse', 'nudelholz', 'presse'];
/** Fertige Zusammenstellungen, damit niemand 34-mal tippen muss. */
export const AUSSTATTUNGEN = {
  noetig: { titel: 'Wenig', geraete: NOETIG },
  ueblich: { titel: 'Üblich', geraete: UEBLICH },
  alles: { titel: 'Alles', geraete: GERAETEGRUPPEN.flatMap((g) => g.geraete) },
};

/** Damit gelingt es auch. Nur, was ohne Umrechnen von Zeit oder Teig funktioniert. */
const ERSATZ: Partial<Record<Geraet, Geraet[]>> = {
  topf: ['braeter', 'schnellkochtopf'], pfanne: ['wok'], wok: ['pfanne'], braeter: ['topf', 'auflaufform'], schnellkochtopf: ['topf'],
  auflaufform: ['braeter'], tarteform: ['springform'], gugelhupf: ['kastenform'],
  stabmixer: ['standmixer', 'kuechenmaschine'], standmixer: ['stabmixer', 'kuechenmaschine'], handruehr: ['kuechenmaschine'], kuechenmaschine: ['handruehr'],
  toaster: ['ofen', 'pfanne'], fritteuse: ['topf'], fleischwolf: ['kuechenmaschine'], moerser: ['kuechenmaschine', 'standmixer', 'stabmixer'], nudelmaschine: ['nudelholz'],
};

export interface Bedarf {
  /** Was das Rezept nennt. Mehrere: eines davon genügt. */
  genannt: Geraet[];
  /** Womit es in dieser Küche geht, `null`: gar nicht. */
  nimm: Geraet | null;
}
export const bedarf = (rezept: Pick<Rezept, 'geraete'>, vorhanden: readonly Geraet[]): Bedarf[] => rezept.geraete.map((e) => {
  const genannt = Array.isArray(e) ? e : [e];
  const da = (g: Geraet) => vorhanden.includes(g);
  return { genannt, nimm: genannt.find(da) ?? genannt.flatMap((g) => ERSATZ[g] ?? []).find(da) ?? null };
});
export const fehlendeGeraete = (rezept: Pick<Rezept, 'geraete'>, vorhanden: readonly Geraet[]): Geraet[] =>
  bedarf(rezept, vorhanden).filter((b) => b.nimm === null).map((b) => b.genannt[0]!);

/** Macht aus der alten Angabe „Herd und Ofen“ die neue, ausführliche. */
export function ergaenze(alt: readonly string[]): Geraet[] {
  const ohneOfen: Geraet[] = ['backblech', 'springform', 'kastenform', 'muffinform', 'auflaufform'];
  return UEBLICH.filter((g) => (g === 'herd' || g === 'ofen' ? alt.includes(g) : alt.includes('ofen') || !ohneOfen.includes(g)));
}
