// La chevauchée : tout le pays ouvert, en paix, sans armée à commander. On monte à cheval et l'on va où l'on veut.
// Les lieux se nomment quand on y arrive ; ce que l'on en dit vient d'Homère et de ceux qui l'ont suivi.
import { TROIE, SOURCES, PONT, GUES, HAUTEURS } from './monde.js'; import { ville, majPassages } from './bataille.js';
import { brume } from './brume.js';

const loin = (a, b, x, z) => Math.hypot(a - x, b - z), S = Math.sin, C = Math.cos, R = Math.random;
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
const CLE = 'kleos-balade', lus = () => { try { return new Set(JSON.parse(localStorage.getItem(CLE) || '[]')); } catch { return new Set(); } };

export const Balade = {
  // la cité est bâtie, la guerre n'a pas commencé : plus d'ennemis, et Troie laisse ses portes ouvertes
  ouvrirBalade_() {
    for (const b of this.bats.filter(b => !b.camp)) this.retirer(b); this.creatures = []; this.siege = null; this.proch = 9e9; this.renfort = 9e9; this.incendies && (this.incendies.length = 0);
    if (this.M.porte.fermee) { this.M.porte.basculer(true); this.M.porte.vers = 1; this.M.porte.ouvre = .99; /* le dernier centième se joue à l'image suivante : c'est lui qui pose les battants ouverts */ } ville.fermee = false; majPassages(0, TROIE.porte[1], 9);
    for (const k of [-1, 1]) { const b = this.creer('garde', 0, k * 13, TROIE.porte[1] + 12, 0, 6); b.paix = true; b.garnison = false; b.ordre = 'garder'; b.poste = [b.x, b.z]; }
    const h = this.heros, a = h.membres[0]; h.paix = true; if (!a.T.cheval) { a.monte = true; a.robe ??= 1; if (!/^selle/.test(a.clB)) { a.clA = a.clB = 'selleRepos'; a.mx = 1; } a.al = a.alA = 'idle'; a.chA = a.chB = 0; a.chM = 1; }
    this.lieuxVus_ = lus(); this.lieuT_ = 0; brume.zone(() => true); brume.net(); this.obj(['Chevauchée', 'Le pays est en paix. Va où tu veux.'], 0, 0);
  },
  // où est-on ? et vers où reste-t-il à aller ?
  veillerBalade_(dt) {
    if (!this.balade_ || (this.lieuT_ -= dt) > 0) return; this.lieuT_ = .4; const a = this.heros?.membres?.[0]; if (!a) return; if (a.pv < a.T.pv) a.pv = a.T.pv; let ici = null, m = 1e9, p = null; for (const [i, q] of ETAPES.entries()) { const d = loin(a.x, a.z, q[2], q[3]); if (d < q[4]) ici = i; if (!this.lieuxVus_.has(i) && d < m) { m = d; p = i; } }
    this.capLieu_ = p === null ? null : { x: ETAPES[p][2], z: ETAPES[p][3], d: m, nom: ETAPES[p][0] }; if (ici === this.ici_) return; this.ici_ = ici; if (ici === null) return; const neuf = !this.lieuxVus_.has(ici); this.lieuxVus_.add(ici); try { localStorage.setItem(CLE, JSON.stringify([...this.lieuxVus_])); } catch { } this.arrive_ = { i: ici, neuf, n: this.lieuxVus_.size, t: this.t }; if (neuf) this.son.jouer('harpe');
  },
};
