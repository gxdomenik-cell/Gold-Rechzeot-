import type { Rezept } from '../domain/typen';

type Mitfoto = Pick<Rezept, 'foto'>;
const adresse = (datei: string) => `./fotos/${datei}.webp`;

/** Adresse des Fotos. `undefined`: Es gibt keines oder es ist noch nicht da. */
export const useFoto = (r: Mitfoto): string | undefined => r.foto && adresse(r.foto.datei);

/** Holt Fotos im Voraus. Der Service Worker behält sie, danach sind sie ohne Internet da. */
export function holeFoto(r: Mitfoto): void {
  if (r.foto) new Image().src = adresse(r.foto.datei);
}
