import { describe, expect, it } from 'vitest';
import { KATALOG as ALLES } from '../src/data/katalog';
import { plusTage, wochentag, wochentage } from '../src/domain/datum';
import { einkaufsliste } from '../src/domain/einkauf';
import { allergeneImRezept, ausschluesse, ernaehrungsform, passt } from '../src/domain/filter';
import { MAX_GLEICHE_HAUPTZUTAT, planeWoche, verschiebe, vorschlaege } from '../src/domain/planer';
import type { Mahlzeit, Profil, Rezept } from '../src/domain/typen';
import { zufall } from '../src/domain/zufall';
import { miniKatalog, PROFIL, TESTKATALOG as KATALOG, zufallsprofil } from './hilfe';

const START = '2026-12-28'; // Montag
const plane = (p: Partial<Profil> = {}, extra: Partial<Parameters<typeof planeWoche>[0]> = {}) =>
  planeWoche({ start: START, profil: { ...PROFIL, ...p }, katalog: KATALOG, ...extra });
const rezept = (id: string) => KATALOG.rezepte.get(id)!;

/** Unabhängig vom Filter nachgeprüft: direkt an den Zutaten. */
function verstoesse(r: Rezept, p: Profil): string[] {
  return r.zutaten.flatMap(({ id }) => {
    const z = KATALOG.zutaten.get(id);
    if (!z) return ['unbekannt'];
    const v: string[] = [...z.allergene, ...(z.allergeneUnklar ?? [])].filter((a) => p.allergien.includes(a));
    if (p.ernaehrung === 'vegan' && z.herkunft !== 'pflanzlich') v.push('nicht vegan');
    if (p.ernaehrung === 'vegetarisch' && ['fisch', 'fleisch'].includes(z.herkunft)) v.push('nicht vegetarisch');
    if (p.ernaehrung === 'pescetarisch' && z.herkunft === 'fleisch') v.push('Fleisch');
    if (p.abgelehnt.includes(id)) v.push('abgelehnt');
    return v;
  });
}

describe('Harte Regeln', () => {
  it('10.000 zufällige Pläne ohne einen einzigen Verstoß', { timeout: 120_000 }, () => {
    const rnd = zufall('allergene');
    const gerichte = [...KATALOG.rezepte.values()];
    let geplant = 0;
    let mitAllergie = 0;
    for (let i = 0; i < 10_000; i++) {
      const profil = zufallsprofil(rnd);
      // Auch Festgehaltenes, das gar nicht zum Profil passt, darf nicht durchrutschen.
      const behalten: Mahlzeit[] = rnd() < 0.3
        ? [{ tag: plusTage(START, Math.floor(rnd() * 7)), rezeptId: gerichte[Math.floor(rnd() * gerichte.length)]!.id, portionen: 2, fest: true }]
        : [];
      const e = planeWoche({ start: START, profil, katalog: KATALOG, behalten, versuch: i });
      if (profil.allergien.length > 0 && e.mahlzeiten.length > 0) mitAllergie++;
      for (const m of e.mahlzeiten) {
        geplant++;
        const v = verstoesse(rezept(m.rezeptId), profil);
        if (v.length > 0) throw new Error(`${m.rezeptId}: ${v.join(', ')} bei ${JSON.stringify(profil)}`);
      }
      // Budget: entweder eingehalten oder ausdrücklich gemeldet.
      const summe = einkaufsliste(e.mahlzeiten, KATALOG).summe;
      expect(e.kosten).toBe(summe);
      expect(e.fehlbetrag).toBe(Math.max(0, summe - profil.budgetCent));
      if (e.fehlbetrag > 0) expect(e.loesungen.length).toBeGreaterThan(0);
    }
    // Der Test soll wirklich etwas geprüft haben.
    expect(geplant).toBeGreaterThan(10_000);
    expect(mitAllergie).toBeGreaterThan(2_000);
  });
  it('schließt Gerichte mit unbekannter Zutat immer aus', () => {
    const k = miniKatalog([{ id: 'x', preise: { 1: 1 } }], [{ id: 'r', zutaten: [{ id: 'x', menge: 1 }, { id: 'geist', menge: 1 }] }]);
    expect(ausschluesse(k.rezepte.get('r')!, PROFIL, k)).toEqual([{ art: 'unbekannt', zutatId: 'geist' }]);
    expect(planeWoche({ start: START, profil: PROFIL, katalog: k }).mahlzeiten).toEqual([]);
  });
  it('behandelt „je nach Hersteller“ wie enthalten', () => {
    const r = rezept('kichererbsen-spinat-curry');
    expect(allergeneImRezept(r, KATALOG).find((a) => a.allergen === 'sellerie')).toMatchObject({ sicher: false });
    expect(passt(r, { ...PROFIL, allergien: ['sellerie'] }, KATALOG)).toBe(false);
  });
  it('kennt abgelehnte Gruppen und fehlende Geräte', () => {
    expect(passt(rezept('hack-lauch-topf'), { ...PROFIL, abgelehnt: ['gruppe:schwein'] }, KATALOG)).toBe(false);
    expect(passt(rezept('ofengemuese-feta'), { ...PROFIL, geraete: ['herd'] }, KATALOG)).toBe(false);
    // Ofen oder Airfryer: eines genügt.
    expect(passt(rezept('ofenkartoffeln-mais-bohnen-salsa'), { ...PROFIL, geraete: ['airfryer'] }, KATALOG)).toBe(true);
  });
});

describe('Wochenplan', () => {
  it('füllt genau die Kochtage, ohne Wiederholung', () => {
    const e = plane();
    expect(e.mahlzeiten.map((m) => wochentag(m.tag))).toEqual([1, 2, 3, 4, 5]);
    expect(new Set(e.mahlzeiten.map((m) => m.rezeptId)).size).toBe(5);
    expect(e.fehlbetrag).toBe(0);
  });
  it('ist bei gleichem Startwert gleich und bei neuem Versuch anders', () => {
    expect(plane({}, { versuch: 3 })).toEqual(plane({}, { versuch: 3 }));
    const plaene = new Set([0, 1, 2, 3, 4].map((versuch) => JSON.stringify(plane({ prioritaeten: ['abwechslung'] }, { versuch }).mahlzeiten)));
    expect(plaene.size).toBeGreaterThan(2);
  });
  it('nimmt dieselbe Hauptzutat höchstens zweimal', () => {
    for (let versuch = 0; versuch < 60; versuch++) {
      const zahl = new Map<string, number>();
      for (const m of plane({ kochtage: [0, 1, 2, 3, 4, 5, 6] }, { versuch }).mahlzeiten) {
        const h = rezept(m.rezeptId).hauptzutat;
        zahl.set(h, (zahl.get(h) ?? 0) + 1);
      }
      expect(Math.max(...zahl.values())).toBeLessThanOrEqual(MAX_GLEICHE_HAUPTZUTAT);
    }
  });
  it('lässt Festgehaltenes unverändert', () => {
    const fest: Mahlzeit = { tag: '2026-12-30', rezeptId: 'lachs-brokkoli-kartoffeln-blech', portionen: 4, fest: true };
    for (let versuch = 0; versuch < 20; versuch++) {
      const e = plane({}, { behalten: [fest], versuch });
      expect(e.mahlzeiten).toContainEqual(fest);
      expect(e.mahlzeiten).toHaveLength(5);
      expect(e.mahlzeiten.filter((m) => m.rezeptId === fest.rezeptId)).toHaveLength(1);
    }
  });
  it('entfernt Festgehaltenes, das gegen eine Allergie verstößt, und meldet es', () => {
    const e = plane({ allergien: ['fisch'] }, { behalten: [{ tag: '2026-12-30', rezeptId: 'thunfisch-tomaten-penne', portionen: 2, fest: true }] });
    expect(e.entfernt).toEqual(['thunfisch-tomaten-penne']);
    expect(e.mahlzeiten.some((m) => m.rezeptId === 'thunfisch-tomaten-penne')).toBe(false);
  });
  it('plant nichts in der Vergangenheit', () => {
    expect(plane({}, { abTag: '2026-12-31' }).mahlzeiten.map((m) => m.tag)).toEqual(['2026-12-31', '2027-01-01']);
  });
  it('sagt, welche Tage leer bleiben, wenn zu wenig passt', () => {
    const e = plane({ ernaehrung: 'vegan', allergien: ['gluten', 'soja', 'sellerie'] });
    expect(e.mahlzeiten.length + e.leereTage.length).toBe(5);
    expect(e.leereTage.length).toBeGreaterThan(0);
  });
  it('mischt für Allesesser Fleisch, Fisch und Vegetarisches, wenn das Budget reicht', () => {
    for (let versuch = 0; versuch < 20; versuch++) {
      const formen = new Set(plane({}, { versuch }).mahlzeiten.map((m) => ernaehrungsform(rezept(m.rezeptId), KATALOG)));
      expect(formen.size).toBeGreaterThanOrEqual(3);
    }
  });
  it('gibt mit Priorität „günstig“ im Schnitt weniger aus als ohne', () => {
    const schnitt = (prioritaeten: Profil['prioritaeten']) =>
      Array.from({ length: 30 }, (_, versuch) => plane({ prioritaeten }, { versuch }).kosten).reduce((a, b) => a + b) / 30;
    expect(schnitt(['guenstig'])).toBeLessThan(schnitt(['wohlfuehl']));
  });
  it('kocht schnell Verderbliches zuerst', () => {
    const e = plane({ kochtage: [1, 2, 3, 4, 5, 6, 0], prioritaeten: ['wohlfuehl'], budgetCent: 20000 });
    const frisch = e.mahlzeiten.map((m) => Math.min(...rezept(m.rezeptId).zutaten.map((z) => KATALOG.zutaten.get(z.id)!.frischTage ?? 99)) <= 2);
    expect(frisch.lastIndexOf(true)).toBeLessThan(frisch.includes(false) ? frisch.indexOf(false) : 7);
  });
  it('meidet, was letzte Woche auf dem Plan stand', () => {
    const letzte = plane({ prioritaeten: ['abwechslung'], budgetCent: 20000 }).mahlzeiten.map((m) => m.rezeptId);
    const e = plane({ prioritaeten: ['abwechslung'], budgetCent: 20000 }, { zuletzt: new Map(letzte.map((id) => [id, 1])), versuch: 1 });
    expect(e.mahlzeiten.filter((m) => letzte.includes(m.rezeptId)).length).toBeLessThanOrEqual(1);
  });
});

describe('Budget', () => {
  it('zeigt bei zu kleinem Budget Fehlbetrag und Lösungen, die wirklich helfen', () => {
    const e = plane({ budgetCent: 1200 });
    expect(e.fehlbetrag).toBe(e.kosten - 1200);
    expect(e.fehlbetrag).toBeGreaterThan(0);
    const budget = e.loesungen.find((l) => l.art === 'budget')!;
    expect(plane({ budgetCent: budget.cent }).fehlbetrag).toBe(0);
    const tage = e.loesungen.find((l) => l.art === 'tage')!;
    expect(tage).toBeDefined();
    if (tage.art === 'tage') expect(plane({ budgetCent: 1200, kochtage: PROFIL.kochtage.slice(0, tage.anzahl) }).fehlbetrag).toBe(0);
  });
  it('schlägt vor, Festgehaltenes zu lösen, wenn es daran liegt', () => {
    const e = plane({ budgetCent: 2300 }, { behalten: [{ tag: '2026-12-28', rezeptId: 'lachs-brokkoli-kartoffeln-blech', portionen: 2, fest: true }] });
    if (e.fehlbetrag > 0) expect(e.loesungen.some((l) => l.art === 'loslassen')).toBe(true);
    else expect(e.kosten).toBeLessThanOrEqual(2300);
  });
  it('findet den billigsten Plan (Vergleich mit allen Kombinationen)', { timeout: 60_000 }, () => {
    const rnd = zufall('budget');
    let genau = 0;
    const versuche = 40;
    for (let i = 0; i < versuche; i++) {
      const zutaten = Array.from({ length: 9 }, (_, n) => ({ id: `z${n}`, preise: { 100: 50 + Math.floor(rnd() * 300) } }));
      const rezepte = Array.from({ length: 12 }, (_, n) => ({
        id: `r${n}`, hauptzutat: `h${Math.floor(rnd() * 5)}`,
        zutaten: zutaten.filter(() => rnd() < 0.4).map((z) => ({ id: z.id, menge: 20 + Math.floor(rnd() * 90) })),
      }));
      const k = miniKatalog(zutaten, rezepte);
      let min = Infinity;
      const alle = [...k.rezepte.values()];
      const rek = (ab: number, wahl: Rezept[]) => {
        if (wahl.length === 4) {
          min = Math.min(min, einkaufsliste(wahl.map((r) => ({ tag: START, rezeptId: r.id, portionen: 2, fest: false })), k).summe);
          return;
        }
        for (let n = ab; n < alle.length; n++) {
          if (wahl.filter((r) => r.hauptzutat === alle[n]!.hauptzutat).length < 2) rek(n + 1, [...wahl, alle[n]!]);
        }
      };
      rek(0, []);
      const e = planeWoche({ start: START, profil: { ...PROFIL, budgetCent: 1, kochtage: [1, 2, 3, 4] }, katalog: k });
      expect(e.kosten).toBeGreaterThanOrEqual(min);
      if (e.kosten === min) genau++;
    }
    expect(genau).toBeGreaterThanOrEqual(versuche - 1);
  });
});

describe('Geschwindigkeit', () => {
  it('plant auch mit 250 Rezepten in weit unter 2 Sekunden', () => {
    const rezepte = new Map<string, Rezept>();
    const alle = [...KATALOG.rezepte.values()];
    const ids = [...KATALOG.zutaten.keys()];
    const rnd = zufall('viele');
    for (let i = 0; i < 250; i++) {
      const r = alle[i % alle.length]!;
      const mix = r.zutaten.map((z) => (rnd() < 0.4 ? { ...z, id: ids[Math.floor(rnd() * ids.length)]! } : z));
      rezepte.set(`r${i}`, { ...r, id: `r${i}`, hauptzutat: `h${i % 40}`, zutaten: mix });
    }
    const katalog = { ...KATALOG, rezepte };
    for (const budgetCent of [6000, 900]) {
      // Bester von drei Läufen, damit ein ausgelasteter Rechner den Test nicht stört.
      const ms = Math.min(...[1, 2, 3].map((versuch) => {
        const t = performance.now();
        planeWoche({ start: START, profil: { ...PROFIL, kochtage: [0, 1, 2, 3, 4, 5, 6], budgetCent }, katalog, versuch });
        return performance.now() - t;
      }));
      console.info(`250 Rezepte, Budget ${budgetCent / 100} €: ${Math.round(ms)} ms`);
      // Ein Mittelklasse-Handy ist grob 4-mal langsamer. 500 ms hier entsprechen dort etwa 2 Sekunden.
      expect(ms).toBeLessThan(500);
    }
  });
});

describe('Verschieben', () => {
  const a: Mahlzeit = { tag: '2026-12-28', rezeptId: 'a', portionen: 2, fest: true };
  const b: Mahlzeit = { tag: '2026-12-30', rezeptId: 'b', portionen: 2, fest: false };
  it('tauscht zwei Gerichte', () => {
    expect(verschiebe([a, b], a.tag, b.tag)).toEqual([{ ...b, tag: a.tag }, { ...a, tag: b.tag }]);
  });
  it('legt ein Gericht auf einen leeren Tag', () => {
    expect(verschiebe([a, b], a.tag, '2027-01-02')).toEqual([b, { ...a, tag: '2027-01-02' }]);
  });
});

describe('Datum', () => {
  it('kommt mit Monatswechsel und Zeitumstellung zurecht', () => {
    expect(wochentage('2026-12-28').at(-1)).toBe('2027-01-03');
    expect(plusTage('2027-03-27', 2)).toBe('2027-03-29');
  });
});

describe('Mit der ganzen Sammlung', () => {
  it('300 zufällige Pläne ohne Verstoß, immer nur aus geprüften Abendessen', { timeout: 60_000 }, () => {
    const rnd = zufall('sammlung');
    let geplant = 0;
    for (let i = 0; i < 300; i++) {
      const profil = zufallsprofil(rnd);
      for (const m of planeWoche({ start: START, profil, katalog: ALLES, versuch: i }).mahlzeiten) {
        geplant++;
        const r = ALLES.rezepte.get(m.rezeptId)!;
        expect(r.planbar, r.titel).toBe(true);
        expect(r.zutaten.some((z) => z.id.startsWith('?')), r.titel).toBe(false);
        const verboten = r.zutaten.flatMap(({ id }) => [...ALLES.zutaten.get(id)!.allergene, ...(ALLES.zutaten.get(id)!.allergeneUnklar ?? [])]).filter((a) => profil.allergien.includes(a));
        expect(verboten, r.titel).toEqual([]);
      }
    }
    expect(geplant).toBeGreaterThan(500);
  });
  it('bleibt im üblichen Budget und wechselt ab', () => {
    const gesehen = new Set<string>();
    for (let versuch = 0; versuch < 8; versuch++) {
      const e = planeWoche({ start: START, profil: { ...PROFIL, prioritaeten: [], budgetCent: 5000 }, katalog: ALLES, versuch });
      expect(e.mahlzeiten).toHaveLength(5);
      expect(e.fehlbetrag).toBe(0);
      for (const m of e.mahlzeiten) gesehen.add(m.rezeptId);
    }
    // 40 Plätze, darunter mindestens 25 verschiedene Gerichte.
    expect(gesehen.size).toBeGreaterThanOrEqual(25);
  });
  it('findet auch für ein kleines Budget günstige Gerichte', () => {
    const e = planeWoche({ start: START, profil: { ...PROFIL, personen: 4, budgetCent: 2500, prioritaeten: [] }, katalog: ALLES });
    expect(e.mahlzeiten).toHaveLength(5);
    expect(e.fehlbetrag).toBe(0);
  });
  it('plant in weniger als einer halben Sekunde', () => {
    const zeiten = [0, 1, 2, 3, 4].map((versuch) => {
      const t = performance.now();
      planeWoche({ start: START, profil: { ...PROFIL, kochtage: [0, 1, 2, 3, 4, 5, 6] }, katalog: ALLES, versuch });
      return performance.now() - t;
    }).sort((a, b) => a - b);
    expect(zeiten[2]).toBeLessThan(500);
  });
});

describe('Vorschläge zum Tauschen', () => {
  const woche = planeWoche({ start: START, profil: PROFIL, katalog: ALLES }).mahlzeiten;
  const auftrag = { mahlzeiten: woche, tag: woche[1]!.tag, profil: PROFIL, katalog: ALLES };
  it('nennen fünf neue, passende Gerichte mit dem richtigen Preisunterschied', () => {
    const liste = vorschlaege(auftrag);
    expect(liste).toHaveLength(5);
    const summe = (m: Mahlzeit[]) => einkaufsliste(m, ALLES).summe;
    for (const v of liste) {
      expect(woche.some((m) => m.rezeptId === v.rezept.id)).toBe(false);
      expect(passt(v.rezept, PROFIL, ALLES)).toBe(true);
      const neu = woche.map((m) => (m.tag === auftrag.tag ? { ...m, rezeptId: v.rezept.id } : m));
      expect(v.unterschied, v.rezept.titel).toBe(summe(neu) - summe(woche));
    }
  });
  it('sind in der nächsten Runde andere', () => {
    const erste = new Set(vorschlaege(auftrag).map((v) => v.rezept.id));
    expect(vorschlaege({ ...auftrag, runde: 1 }).some((v) => erste.has(v.rezept.id))).toBe(false);
  });
  it('halten Allergien ein', () => {
    const profil = { ...PROFIL, allergien: ['milch', 'gluten'] as Profil['allergien'] };
    for (const v of vorschlaege({ ...auftrag, profil })) expect(passt(v.rezept, profil, ALLES)).toBe(true);
  });
});

describe('Favoriten', () => {
  it('kommen öfter vor als andere', () => {
    const lieblinge = new Set([...ALLES.rezepte.values()].filter((r) => r.planbar).slice(100, 110).map((r) => r.id));
    const zaehle = (favoriten: ReadonlySet<string>) => {
      let n = 0;
      for (let versuch = 0; versuch < 20; versuch++) n += planeWoche({ start: START, profil: { ...PROFIL, prioritaeten: [] }, katalog: ALLES, versuch, favoriten }).mahlzeiten.filter((m) => lieblinge.has(m.rezeptId)).length;
      return n;
    };
    expect(zaehle(lieblinge)).toBeGreaterThan(zaehle(new Set()) + 5);
  });
});
