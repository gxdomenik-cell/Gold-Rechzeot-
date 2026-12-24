/**
 * Einzige Stelle für Name und Adresse der App.
 * Wer die App umbenennen will, ändert nur diese Datei.
 */
export const APP = {
  name: 'Löffelplan',
  kurzname: 'Löffelplan',
  beschreibung: 'Plant deine Abendessen passend zu Budget und Geschmack und schreibt die Einkaufsliste.',
  version: '0.1.0',
  /** GitHub leitet nach einer Umbenennung des Repos automatisch weiter. */
  repo: 'https://github.com/gxdomenik-cell/Gold-Rechzeot-',
  /** Eigener Speichername, weil sich mehrere Apps dieselbe Adresse teilen. */
  datenbank: 'loeffelplan',
} as const;
