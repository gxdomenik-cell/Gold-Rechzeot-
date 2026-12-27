import { describe, expect, it } from 'vitest';
import { nurImText } from '../scripts/sammlung/textkontrolle.mjs';

describe('Fleisch im Rezepttext', () => {
  it('meint bei Fischgerichten auch das Fleisch vom Fisch', () => {
    for (const text of ['Prüfen, ob noch Gräten im Fleisch vorhanden sind.', 'Auf der Fleischseite braten.', 'Bis das Fischfleisch hell ist.']) {
      expect(nurImText(text, ['zander', 'salz'])).not.toContain('!fleisch');
    }
  });
  it('bleibt sonst Fleisch, auch bei Fischgerichten', () => {
    for (const text of ['Den Speck auslassen.', 'Dazu passt gebratenes Fleisch.', 'Mit Hühnerbrühe ablöschen.', 'Gräten im Fleisch suchen, dann den Schinken dazugeben.']) {
      expect(nurImText(text, ['zander', 'salz'])).toContain('!fleisch');
    }
    expect(nurImText('Auf der Fleischseite braten.', ['kartoffeln'])).toContain('!fleisch');
  });
});
