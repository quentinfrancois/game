// Les gestes des servants de la catapulte : pousser les barres du treuil, soulever une pierre, la porter contre le ventre, la poser dans la cuiller.
// Les mains visent un point précis (pm la droite, ps la gauche, en mètres devant l'homme) : elles tiennent vraiment la barre ou la pierre. Le reste du corps suit (voir escrime.js).
import { marche } from './gestesgeants.js';

const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v, mel = (a, b, t) => a + (b - a) * t, lisse = (t, a = 0, b = 1) => { t = borne((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const NU = { sans: 1, m: [0, 0, 0], s: [0, 0, 0], a: [60, 20], n: [-60, 10], cm: [-.8, -.5, -.2], cs: [.8, -.5, -.2], k: [0], r: [0], sol: 0 };

/* ---------- le treuil : un quart de tour par geste ---------- */
export const AXE_T = [.62, .62], BRAS_T = .42, TIRE = [.18, .72], PENCHE = .70; // l'axe devant lui (hauteur, distance), où il empoigne la barre, quand il pousse, d'où part la barre (vers lui)
export const COTE_T = .25; // la barre passe à côté de lui, jamais à travers ses jambes
const treuil = (u, c) => {
  const pousse = u >= TIRE[0] && u <= TIRE[1], p = pousse ? lisse(u, ...TIRE) : 1 - lisse((u - TIRE[1] + 1) % 1, 0, 1 - TIRE[1] + TIRE[0]), t = pousse ? 0 : S(Math.PI * ((u - TIRE[1] + 1) % 1) / (1 - TIRE[1] + TIRE[0])), f = PENCHE - p * Math.PI / 2, y = AXE_T[0] + BRAS_T * C(f) + .12 * t, z = AXE_T[1] - BRAS_T * S(f) - .05 * t, e = pousse ? S(Math.PI * p) : 0;
  return { ...NU, b: [0, -.075 - .075 * p - .03 * e, mel(-.10, .13, p), c * (8 + 6 * p), 8 + 16 * p, 0], t: [c * (12 + 14 * p), 12 + 34 * p + 5 * e, c * -5], h: [c * 12, 16 + 14 * p], g: [.13, .30, 8, 0, 0], d: [-.15, -.34, -26, 0, 6 + 26 * p], pm: [c * COTE_T - .09, y, z], ps: [c * COTE_T + .09, y, z], a: [80, 10], n: [-80, 10] };
};

/* ---------- la pierre : où elle est, devant l'homme (hauteur, distance) ---------- */
const TERRE = [.36, .62], VENTRE = [1.02, .43], HAUTE = [1.24, .70];
export const LACHE = .52; // l'instant où la cuiller prend la pierre
export const pierreLeve = u => { const k = lisse(u, .34, .92); return [mel(TERRE[0], VENTRE[0], k), mel(TERRE[1], VENTRE[1], k) + .05 * S(k * Math.PI)]; }, pierrePose = u => { const k = lisse(u, .04, LACHE - .08); return [mel(VENTRE[0], HAUTE[0], Math.pow(k, .8)), mel(VENTRE[1], HAUTE[1], k)]; }, pierrePorte = u => [VENTRE[0] - .02 * C(2 * TAU * u), VENTRE[1]];
const tenir = ([y, z], l = .27) => ({ pm: [-l, y - .10, z - .02], ps: [l, y - .10, z - .02] }), PENDU = { pm: [-.25, .82, .10], ps: [.25, .82, .10] }, entre = (A, B, k) => { const o = {}; for (const q of ['pm', 'ps']) o[q] = A[q].map((v, i) => mel(v, B[q][i], k)); return o; };
const DEBOUT = { ...NU, b: [0, -.02, 0, 0, 2, 0], t: [0, 3, 0], h: [0, 6], g: [.14, .06, 14, 0, 0], d: [-.14, -.03, -16, 0, 0] };
// il s'accroupit, empoigne, puis se redresse d'un coup de reins
const leve = u => { const bas = lisse(u, 0, .28) * (1 - lisse(u, .40, .88)), pris = lisse(u, .10, .32), effort = S(Math.PI * borne((u - .34) / .5, 0, 1)); return { ...DEBOUT, b: [0, -.02 - .34 * bas, -.16 * bas, 0, 2 + 26 * bas, 0], t: [2 * effort, 3 + 54 * bas - 7 * lisse(u, .6, .95), 0], h: [0, 6 + 26 * bas - 8 * effort], g: [.21, .10, 22, 0, 0], d: [-.21, .02, -24, 0, 10 * bas], ...entre(PENDU, tenir(pierreLeve(u)), pris), cm: [-1, -.3, -.2], cs: [1, -.3, -.2] }; };
// il la porte contre lui, renversé en arrière, à petits pas lourds
export const PAS_P = .84;
const porte = u => { const p = marche(u, { L: PAS_P, B: .66, haut: .05, buste: -5, coup: .9, traine: 0 }); return { ...p, ...NU, b: [p.b[0] * 1.2, p.b[1], p.b[2], p.b[3] * .5, 0, p.b[5]], t: [p.t[0] * .3, -7, p.t[2] * 1.2], h: [0, 4], ...tenir(pierrePorte(u)) }; };
// il la hisse à bout de bras, la laisse rouler dans la cuiller, et s'écarte
const pose = u => { const k = lisse(u, .04, LACHE - .06) * (1 - lisse(u, LACHE + .08, .92)), r = lisse(u, LACHE + .02, .86); return { ...DEBOUT, b: [0, -.02 - .03 * S(Math.PI * k), .07 * k, 0, 2 + 6 * k, 0], t: [0, mel(-7, 3, lisse(u, 0, 1)) + 15 * k, 0], h: [0, 8 - 4 * k], g: [.13, .16, 10, 0, 0], d: [-.14, -.12, -18, 0, 12 * k], ...entre(tenir(pierrePose(Math.min(u, LACHE))), PENDU, r) }; };
/* ---------- la rame : assis face à la poupe ; u = 0 quand la pelle mord, 0,5 quand elle sort ---------- */
const rame = u => {
  const c = C(TAU * u), p = S(TAU * u), z = .44 + .20 * c, y = .60 + .05 * p; // les mains, qui suivent la poignée
  return { ...NU, b: [0, -.50, -.10 - .03 * c, 0, 4 + 9 * c, 0], t: [0, 12 + 20 * c, 0], h: [0, -6 - 8 * c], g: [.15, .46, 4, 0, -14], d: [-.15, .46, -4, 0, -14], pm: [-.13, y, z], ps: [.13, y, z], a: [70, 14], n: [-70, 14] };
};
export const GESTES_S = { sRame: { d: 1, loop: 1, n: 40, f: rame }, sTreuilG: { d: 1, loop: 1, n: 40, f: u => treuil(u, 1) }, sTreuilD: { d: 1, loop: 1, n: 40, f: u => treuil(u, -1) }, sLeve: { d: 1, n: 40, f: leve }, sPorte: { d: 1, loop: 1, n: 32, f: porte }, sPose: { d: 1, n: 40, f: pose } };
