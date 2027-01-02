// La démarche des femmes, filmée sur une vraie femme (outils/personnages/mouvements) : la marche, le vrai arrêt, puis l'attente, le poids qui passe d'une hanche à l'autre.
// Le corps avance exactement de ce que ses pas avancent : un pied posé ne glisse pas, et c'est toujours le vrai arrêt qui la mène à sa place.
import { Os } from './chutes.js';
const TAU = Math.PI * 2, borne = (x, a, b) => x < a ? a : x > b ? b : x, doux = t => (t = borne(t, 0, 1)) * t * (3 - 2 * t);
const TOUR = 2.533, APPUI = .165; // secondes que durait un tour de la boucle (quatre pas), et l'instant du premier pied bien posé

export class Demarche {
  // f : la figurante. lieu(q) : où elle est quand il lui reste q mètres. sol(q) : la hauteur sous ses pieds à cet endroit
  constructor(f, lieu, sol) { const C = Os.f.clips; this.f = f; this.lieu = lieu; this.sol = sol; this.C = C; this.pas = C.nGrace.pas * f.ech; this.frein = C.nArrive.av.at(-1) * f.ech; this.A = this.pas / (8 * Math.PI) * .85; this.q = 0; this.t = -1; this.v = 0; }
  // elle est à q mètres du but, déjà en marche : le pas est choisi pour que l'arrêt tombe juste
  poser(q) { this.q = q; this.t = -1; this.ph = (1 - (q - this.frein) / this.pas % 1) % 1; this.mettre(0); }
  arrivee() { this.q = 0; this.t = 99; this.v = 0; this.ph ??= 0; this.mettre(0); }
  // al : l'allure, 1 comme dans le film. fond : 1 dans l'eau profonde, les bras ouverts sous la surface
  avancer(dt, al, fond = 0) {
    const q0 = this.q; if (this.t < 0) { const d = al * dt / TOUR; this.q -= d * this.pas; this.ph += d; if (this.q <= this.frein) { this.t = (this.frein - this.q) / this.pas * TOUR; } }
    else this.t += dt * al;
    const A = this.C.nArrive; if (this.t >= 0 && this.t < 99) { const g = borne(this.t / A.duree, 0, 1) * (A.av.length - 1), i = Math.min(A.av.length - 2, Math.floor(g)); this.q = this.frein - (A.av[i] + (A.av[i + 1] - A.av[i]) * (g - i)) * this.f.ech; }
    this.v = dt ? (q0 - this.q) / dt : 0; this.mettre(fond);
  }
  mettre(fond) {
    const f = this.f, A = this.C.nArrive, W = this.C.nAttend; if (this.t < 0) { f.clA = 'nOnde'; f.clB = 'nGrace'; f.phA = f.phB = this.ph; f.mx = 1 - fond; } else if (this.t < A.duree) { f.clA = f.clB = 'nArrive'; f.phA = f.phB = this.t / A.duree; f.mx = 1; } else { f.clA = f.clB = 'nAttend'; f.phA = f.phB = (this.t - A.duree) / W.duree; f.mx = 1; }
    // la pente se monte pas à pas : le pied posé reste à sa hauteur, le corps s'élève quand l'autre prend le relais
    const m = this.t < 0 ? this.A * Math.sin(4 * TAU * (this.ph - APPUI)) * Math.min(1, (this.q - this.frein) / .6) : 0, y = this.sol(Math.max(0, this.q + m)); [f.x, f.z] = this.lieu(this.q); f.y = y; f.v = this.v;
  }
}
export const eauProfonde = h => doux((h - .62) / .42); // h : jusqu'où l'eau lui monte, en mètres pour un corps de taille humaine
