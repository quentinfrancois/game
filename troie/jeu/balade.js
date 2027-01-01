// Le pays du héros : les lieux se nomment quand on y arrive à cheval ; ce que l'on en dit vient d'Homère et de ceux qui l'ont suivi.
import { TROIE, SOURCES, PONT, GUES, HAUTEURS } from './monde.js'; import { ILE } from './chapitre.js';

const loin = (a, b, x, z) => Math.hypot(a - x, b - z);
const src = n => SOURCES.find(s => s[2] === n) || [1e6, 0], ht = i => HAUTEURS[i] || { x: 1e6, z: 0 };
// [nom, ce qu'on en dit, x, z, à combien de mètres on y est]
export const ETAPES = [
  ['Le Scamandre', 'Les dieux l’appellent Xanthe, et les hommes Scamandre.', PONT.x, PONT.z, 24, 'Iliade, XX'],
  ['Le gué', 'Au petit jour, Hermès y laissa Priam, qui ramenait le corps de son fils.', GUES[1].x, GUES[1].z, 20, 'Iliade, XXIV'],
  ['La source chaude', 'L’une des deux sources est tiède, et fume comme un feu.', ...src('Source chaude du Scamandre').slice(0, 2), 20, 'Iliade, XXII'],
  ['La source glacée', 'L’autre, même en été, est froide comme la grêle.', ...src('Source glacée du Scamandre').slice(0, 2), 20, 'Iliade, XXII'],
  ['La source du Simoïs', 'Le Scamandre appelle ce fleuve à l’aide contre Achille : « Cher frère ! »', ...src('Source du Simoïs').slice(0, 2), 20, 'Iliade, XXI'],
  ['La source d’Œnone', 'La nymphe de l’Ida fut aimée de Pâris, avant Hélène.', ...src('Source d’Œnone').slice(0, 2), 20, 'Apollodore, III'],
  ['La Batiée', 'Une butte isolée devant la ville. Les dieux y voient la tombe de Myrine.', ht(2).x, ht(2).z, 24, 'Iliade, II'],
  ['La Callicolone', 'La « belle colline » où s’assirent les dieux amis de Troie.', ht(1).x, ht(1).z, 24, 'Iliade, XX'],
  ['Les portes Scées', 'C’est là qu’Hector dit adieu à Andromaque et à leur fils.', TROIE.porte[0], TROIE.porte[1], 22, 'Iliade, VI'],
  ['Le palais de Priam', 'Cinquante chambres de pierre polie pour ses fils, douze pour ses filles.', TROIE.palais[0], -254, 13, 'Iliade, VI'],
  ['Le temple d’Athéna', 'Théano y posa le plus beau voile d’Hécube sur les genoux de la déesse.', -50, -268, 15, 'Iliade, VI'],
  ['Le temple d’Apollon', 'Létô et Artémis y soignèrent Énée, blessé par Diomède.', 50, -268, 15, 'Iliade, V'],
];
// le cheval que chacun mène, quand la légende l'a nommé
export const CHEVAUX = { achille: ['Balios', 'le Pommelé'], patrocle: ['Xanthos', 'le Fauve'], agamemnon: ['Aithé', 'la Fauve'], menelas: ['Podargos', 'Pied-Vif'], hector: ['Lampos', 'le Brillant'] };

export const Balade = {
  // loin de la mêlée, le héros qui arrive quelque part apprend où il est : une fois par lieu et par partie, jamais pendant qu'on se bat
  veillerLieux_(dt) {
    if (!this.heros?.main || ILE || this.gb || (this.lieuT_ = (this.lieuT_ || 0) - dt) > 0) return; this.lieuT_ = .4; const h = this.heros, a = h.membres?.[0]; if (!a) return; this.calmeL_ = h.melee || a.vie?.garde ? 0 : (this.calmeL_ || 0) + .4; if (this.calmeL_ < 4) return; const V = this.lieuxVus_ ??= new Set(); for (const [i, q] of ETAPES.entries()) if (!V.has(i) && loin(a.x, a.z, q[2], q[3]) < q[4]) { V.add(i); this.arrive_ = { i, t: this.t }; return this.son.jouer('harpe'); }
  },
};
