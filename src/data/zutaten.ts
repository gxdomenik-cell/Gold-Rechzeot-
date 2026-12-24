import type { Allergen, Einheit, Gruppe, Zutat } from '../domain/typen';

/**
 * Zutatenkatalog.
 * `allergene` = steckt sicher drin. `allergeneUnklar` = je nach Hersteller möglich,
 * wird beim Filtern genauso behandelt. Spuren („kann … enthalten“) sind nicht erfasst.
 */
type Extra = Partial<Omit<Zutat, 'id' | 'name' | 'einheit' | 'packungen'>>;
const z = (
  id: string, name: string, einheit: Einheit, packungen: [number, string][],
  abteilung: Zutat['abteilung'], extra: Extra = {},
): Zutat => ({
  id, name, einheit, abteilung,
  synonyme: [], herkunft: 'pflanzlich', allergene: [],
  ...extra,
  packungen: packungen.map(([menge, art]) => ({ menge, art })),
});
const milch: Allergen[] = ['milch'];
const g = (...gruppen: Gruppe[]) => gruppen;

export const ZUTATEN: Zutat[] = [
  // Obst und Gemüse
  z('zwiebel', 'Zwiebeln', 'stk', [[1, 'lose'], [10, 'Netz, etwa 1 kg']], 'obst_gemuese', { einzahl: 'Zwiebel', synonyme: ['Speisezwiebel', 'Küchenzwiebel'] }),
  z('rote_zwiebel', 'Rote Zwiebeln', 'stk', [[1, 'lose'], [6, 'Netz, etwa 500 g']], 'obst_gemuese', { einzahl: 'Rote Zwiebel', synonyme: ['Salatzwiebel'] }),
  z('knoblauch', 'Knoblauch', 'stk', [[10, 'Knolle']], 'obst_gemuese', { stueckwort: ['Zehe', 'Zehen'], synonyme: ['Knoblauchzehe'] }),
  z('ingwer', 'Ingwer', 'g', [[100, 'Stück, etwa 100 g']], 'obst_gemuese'),
  z('karotte', 'Karotten', 'g', [[500, 'Beutel'], [1000, 'Beutel']], 'obst_gemuese', { synonyme: ['Möhren', 'Mohrrüben'] }),
  z('kartoffeln', 'Kartoffeln', 'g', [[1500, 'Netz'], [2500, 'Netz']], 'obst_gemuese', { synonyme: ['Erdäpfel'] }),
  z('paprika', 'Paprika', 'stk', [[1, 'lose'], [3, 'Dreierpack']], 'obst_gemuese', { synonyme: ['Paprikaschote'], frischTage: 7 }),
  z('zucchini', 'Zucchini', 'stk', [[1, 'lose']], 'obst_gemuese', { frischTage: 6 }),
  z('brokkoli', 'Brokkoli', 'g', [[500, 'Kopf, etwa 500 g']], 'obst_gemuese', { gruppen: g('kohl'), frischTage: 4 }),
  z('tomaten', 'Tomaten', 'g', [[500, 'Schale']], 'obst_gemuese', { frischTage: 6 }),
  z('lauch', 'Lauch', 'stk', [[1, 'lose']], 'obst_gemuese', { stueckwort: ['Stange', 'Stangen'], synonyme: ['Porree'], frischTage: 7 }),
  z('fruehlingszwiebel', 'Frühlingszwiebeln', 'stk', [[6, 'Bund']], 'obst_gemuese', { stueckwort: ['Stange', 'Stangen'], synonyme: ['Lauchzwiebeln'], frischTage: 5 }),
  z('salatgurke', 'Salatgurke', 'stk', [[1, 'Stück']], 'obst_gemuese', { synonyme: ['Gurke', 'Schlangengurke'], frischTage: 6 }),
  z('romanasalat', 'Romanasalat', 'stk', [[2, 'Zweierpack Salatherzen']], 'obst_gemuese', { stueckwort: ['Herz', 'Herzen'], synonyme: ['Salat', 'Salatherzen'], frischTage: 5 }),
  z('petersilie', 'Petersilie', 'stk', [[1, 'Bund']], 'obst_gemuese', { stueckwort: ['Bund', 'Bund'], frischTage: 4 }),
  z('limette', 'Limetten', 'stk', [[1, 'lose']], 'obst_gemuese', { einzahl: 'Limette' }),
  z('zitrone', 'Zitronen', 'stk', [[1, 'lose']], 'obst_gemuese', { einzahl: 'Zitrone' }),

  // Brot
  z('tortilla_weizen', 'Weizen-Tortillas', 'stk', [[6, 'Packung']], 'brot', { einzahl: 'Weizen-Tortilla', synonyme: ['Wraps', 'Tortilla-Fladen'], allergene: ['gluten'], allergeneUnklar: ['milch', 'soja'] }),

  // Kühlregal
  z('eier', 'Eier', 'stk', [[6, 'Sechserpack'], [10, 'Zehnerpack']], 'kuehlregal', { einzahl: 'Ei', herkunft: 'vegetarisch', allergene: ['eier'], gruppen: g('ei') }),
  z('butter', 'Butter', 'g', [[250, 'Stück']], 'kuehlregal', { herkunft: 'vegetarisch', allergene: milch }),
  z('milch', 'Milch', 'ml', [[1000, 'Packung']], 'kuehlregal', { synonyme: ['Vollmilch', 'H-Milch'], herkunft: 'vegetarisch', allergene: milch, frischTage: 7 }),
  z('sahne', 'Sahne', 'ml', [[200, 'Becher']], 'kuehlregal', { synonyme: ['Schlagsahne', 'Kochsahne'], herkunft: 'vegetarisch', allergene: milch, frischTage: 7 }),
  z('schmand', 'Schmand', 'g', [[200, 'Becher']], 'kuehlregal', { herkunft: 'vegetarisch', allergene: milch, frischTage: 7 }),
  z('frischkaese', 'Frischkäse', 'g', [[200, 'Becher']], 'kuehlregal', { herkunft: 'vegetarisch', allergene: milch, frischTage: 7, gruppen: g('kaese') }),
  z('naturjoghurt', 'Naturjoghurt', 'g', [[500, 'Becher']], 'kuehlregal', { synonyme: ['Joghurt'], herkunft: 'vegetarisch', allergene: milch, frischTage: 7 }),
  z('feta', 'Feta', 'g', [[200, 'Packung']], 'kuehlregal', { synonyme: ['Schafskäse', 'Hirtenkäse'], herkunft: 'vegetarisch', allergene: milch, gruppen: g('kaese') }),
  z('kaese_gerieben', 'Geriebener Käse', 'g', [[200, 'Beutel']], 'kuehlregal', { synonyme: ['Reibekäse', 'Gouda', 'Emmentaler'], herkunft: 'vegetarisch', allergene: milch, gruppen: g('kaese') }),
  z('hartkaese', 'Hartkäse, gerieben', 'g', [[100, 'Beutel']], 'kuehlregal', { synonyme: ['Parmesan', 'Grana Padano', 'Montello'], herkunft: 'vegetarisch', allergene: milch, allergeneUnklar: ['eier'], gruppen: g('kaese') }),
  z('schmelzkaese', 'Schmelzkäse', 'g', [[200, 'Becher']], 'kuehlregal', { herkunft: 'vegetarisch', allergene: milch, gruppen: g('kaese') }),
  z('tofu', 'Tofu, natur', 'g', [[200, 'Packung']], 'kuehlregal', { allergene: ['soja'], gruppen: g('tofu') }),
  z('raeuchertofu', 'Räuchertofu', 'g', [[200, 'Packung']], 'kuehlregal', { allergene: ['soja'], allergeneUnklar: ['sesam', 'schalenfruechte'], gruppen: g('tofu') }),
  z('spaetzle', 'Spätzle, frisch', 'g', [[500, 'Packung']], 'kuehlregal', { synonyme: ['Eierspätzle'], herkunft: 'vegetarisch', allergene: ['gluten', 'eier'], allergeneUnklar: ['milch', 'soja'], gruppen: g('ei') }),
  z('schupfnudeln', 'Schupfnudeln', 'g', [[500, 'Packung']], 'kuehlregal', { herkunft: 'vegetarisch', allergene: ['gluten', 'eier'], allergeneUnklar: ['milch', 'sulfite'], gruppen: g('ei') }),

  // Fleisch und Fisch
  z('haehnchenbrust', 'Hähnchenbrustfilet', 'g', [[400, 'Packung'], [600, 'Packung']], 'fleisch_fisch', { synonyme: ['Hühnerbrust', 'Hähnchen', 'Huhn'], herkunft: 'fleisch', gruppen: g('gefluegel'), frischTage: 2 }),
  z('hackfleisch', 'Hackfleisch, gemischt', 'g', [[500, 'Packung']], 'fleisch_fisch', { synonyme: ['Gehacktes', 'Hack'], herkunft: 'fleisch', gruppen: g('hack', 'schwein', 'rind'), frischTage: 1 }),
  z('schinkenwuerfel', 'Schinkenwürfel', 'g', [[125, 'Packung'], [250, 'Doppelpack']], 'fleisch_fisch', { synonyme: ['Speckwürfel'], herkunft: 'fleisch', allergeneUnklar: ['milch', 'soja', 'sellerie', 'senf', 'gluten'], gruppen: g('schwein'), frischTage: 7 }),

  // Tiefkühl
  z('lachsfilet_tk', 'Lachsfilet, tiefgekühlt', 'g', [[250, 'Packung'], [500, 'Packung']], 'tiefkuehl', { synonyme: ['Lachs'], herkunft: 'fisch', allergene: ['fisch'], gruppen: g('fisch') }),
  z('blattspinat_tk', 'Blattspinat, tiefgekühlt', 'g', [[500, 'Packung']], 'tiefkuehl', { synonyme: ['Spinat'] }),
  z('erbsen_tk', 'Erbsen, tiefgekühlt', 'g', [[450, 'Packung']], 'tiefkuehl', { gruppen: g('huelsenfruechte') }),

  // Vorrat
  z('spaghetti', 'Spaghetti', 'g', [[500, 'Packung']], 'vorrat', { synonyme: ['Nudeln', 'Pasta'], allergene: ['gluten'] }),
  z('penne', 'Penne', 'g', [[500, 'Packung']], 'vorrat', { synonyme: ['Nudeln', 'Pasta'], allergene: ['gluten'] }),
  z('basmatireis', 'Basmatireis', 'g', [[500, 'Packung'], [1000, 'Packung']], 'vorrat', { synonyme: ['Reis'], gruppen: g('reis') }),
  z('couscous', 'Couscous', 'g', [[500, 'Packung']], 'vorrat', { allergene: ['gluten'] }),
  z('rote_linsen', 'Rote Linsen', 'g', [[500, 'Packung']], 'vorrat', { gruppen: g('huelsenfruechte') }),
  z('kichererbsen', 'Kichererbsen', 'g', [[240, 'Dose']], 'vorrat', { abtropf: true, gruppen: g('huelsenfruechte') }),
  z('kidneybohnen', 'Kidneybohnen', 'g', [[250, 'Dose']], 'vorrat', { abtropf: true, synonyme: ['Bohnen'], gruppen: g('huelsenfruechte') }),
  z('mais', 'Mais', 'g', [[285, 'Dose']], 'vorrat', { abtropf: true, synonyme: ['Gemüsemais'] }),
  z('tomaten_gehackt', 'Gehackte Tomaten', 'g', [[400, 'Dose']], 'vorrat', { synonyme: ['Dosentomaten', 'Tomatenstücke'] }),
  z('kokosmilch', 'Kokosmilch', 'ml', [[400, 'Dose']], 'vorrat', { allergeneUnklar: ['sulfite'], gruppen: g('kokos') }),
  z('thunfisch', 'Thunfisch in eigenem Saft', 'g', [[130, 'Dose']], 'vorrat', { abtropf: true, herkunft: 'fisch', allergene: ['fisch'], gruppen: g('fisch') }),
  z('sauerkraut', 'Sauerkraut', 'g', [[500, 'Beutel']], 'vorrat', { allergeneUnklar: ['sulfite'], gruppen: g('kohl') }),
  z('erdnussbutter', 'Erdnussbutter', 'g', [[350, 'Glas']], 'vorrat', { synonyme: ['Erdnussmus', 'Erdnusscreme'], allergene: ['erdnuesse'], allergeneUnklar: ['soja', 'schalenfruechte'] }),
  z('tomatenmark', 'Tomatenmark', 'g', [[200, 'Tube']], 'vorrat'),

  // Grundvorrat
  z('salz', 'Salz', 'g', [[500, 'Packung']], 'gewuerze', { grundvorrat: true }),
  z('pfeffer', 'Pfeffer', 'g', [[50, 'Dose']], 'gewuerze', { grundvorrat: true }),
  z('rapsoel', 'Rapsöl', 'ml', [[1000, 'Flasche']], 'gewuerze', { grundvorrat: true, synonyme: ['Öl', 'Pflanzenöl', 'Sonnenblumenöl'] }),
  z('olivenoel', 'Olivenöl', 'ml', [[500, 'Flasche']], 'gewuerze', { grundvorrat: true, synonyme: ['Öl'] }),
  z('essig', 'Weißweinessig', 'ml', [[500, 'Flasche']], 'gewuerze', { grundvorrat: true, allergene: ['sulfite'] }),
  z('gemuesebruehe', 'Gemüsebrühe, Pulver', 'g', [[120, 'Glas']], 'gewuerze', { grundvorrat: true, synonyme: ['Brühe'], allergene: ['sellerie'], allergeneUnklar: ['gluten', 'milch', 'eier', 'soja', 'senf'] }),
  z('sojasauce', 'Sojasauce', 'ml', [[150, 'Flasche']], 'gewuerze', { grundvorrat: true, allergene: ['soja', 'gluten'] }),
  z('senf', 'Senf, mittelscharf', 'g', [[200, 'Glas']], 'gewuerze', { grundvorrat: true, allergene: ['senf'], allergeneUnklar: ['sulfite'] }),
  z('zucker', 'Zucker', 'g', [[1000, 'Packung']], 'gewuerze', { grundvorrat: true }),
  z('paprikapulver', 'Paprikapulver, edelsüß', 'g', [[50, 'Dose']], 'gewuerze', { grundvorrat: true }),
  z('kreuzkuemmel', 'Kreuzkümmel, gemahlen', 'g', [[40, 'Dose']], 'gewuerze', { grundvorrat: true, synonyme: ['Cumin'] }),
  z('currypulver', 'Currypulver', 'g', [[45, 'Dose']], 'gewuerze', { grundvorrat: true, synonyme: ['Curry'], allergeneUnklar: ['senf', 'sellerie'] }),
  z('oregano', 'Oregano, getrocknet', 'g', [[10, 'Dose']], 'gewuerze', { grundvorrat: true }),
  z('chiliflocken', 'Chiliflocken', 'g', [[30, 'Dose']], 'gewuerze', { grundvorrat: true, gruppen: g('scharf') }),
  z('muskat', 'Muskatnuss, gemahlen', 'g', [[35, 'Dose']], 'gewuerze', { grundvorrat: true }),
];
