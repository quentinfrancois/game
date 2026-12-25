// Ce que l'on trace du doigt : palissades, remparts, routes pavées et aqueducs. Et les tours qui les couronnent.
import * as THREE from '../lib/three.module.min.js';
import { sol, hauteur, bloque, obstacle, couvrir, decouvrir, cote, PONT, BX, BZ, surPont, TROIE, matBati, LX, LZ, hasard } from './monde.js';
import { PLANS, Bati, maille, colonne, aspis, trepied, amphore, garnir, CALC, CALC2, PIERRE, PIERRE2, TAILLE, MARBRE, BRIQUE, OCRE, BLANC, ROUGE, BLEU, NOIR, NOIR2, BOIS, BOISC, RONDIN, TUILE, FEU, OR, BRONZE, TERRE, TOILE, TOILE2 } from './bati.js';
import { statue, ONDE } from './modeles.js';
import { majPassages, pointLibre, poserPortes, routes, graines } from './bataille.js';
import { BATIS } from './cite.js';

const mel = (a, b, t) => a + (b - a) * t, borne = (v, a, b) => v < a ? a : v > b ? b : v, S = Math.sin, C = Math.cos, TAU = Math.PI * 2, R = Math.random;

/* ce que l'on peut tracer : pas entre deux piliers, prix d'un pas */
export const TRACES = {
  palissade: { nom: 'Palissade', pas: 5.4, cout: { bois: 14 }, pv: 620, temps: 2.4, r: 2.7, role: 'Rapide à dresser autour d’un camp', mur: 1, h: 3.2, ch: 2.2, L: 1.35 },
  rempart: { nom: 'Rempart de pierre', pas: 6.4, cout: { pierre: 18 }, pv: 2100, temps: 5, r: 3.2, role: 'Solide, digne d’une grande cité', mur: 1, h: 4.6, ch: 4.6, L: 1.9 },
  route: { nom: 'Voie pavée', pas: 6, cout: { pierre: 4 }, pv: 1, temps: 1.2, r: 3, role: 'On y marche une fois et demie plus vite' },
  aqueduc: { nom: 'Aqueduc', pas: 8, cout: { pierre: 9 }, pv: 480, temps: 2.6, r: 2.2, role: 'Mène l’eau de la source à la citerne' },
};
export const TOURS = {
  guet: { nom: 'Tour de guet', cout: { bois: 60, pierre: 30 }, role: 'Des archers y tirent sur ce qui approche', temps: 14 },
  scorpion: { nom: 'Scorpion d’Artémis', cout: { bois: 80, or: 60 }, role: 'Traits rapides et précis, contre les chars et les héros', temps: 18 },
  catapulte: { nom: 'Catapulte d’Arès', cout: { bois: 110, pierre: 60, or: 60 }, role: 'Rochers lents qui écrasent tout un groupe', temps: 24 },
  feu: { nom: 'Feu d’Héphaïstos', cout: { bois: 70, pierre: 50, or: 90 }, role: 'Jarres ardentes, courte portée : le sol brûle, tes maisons aussi', temps: 22 },
  apparat: { nom: 'Tour d’apparat', cout: { pierre: 110, or: 260 }, role: 'Dorures et statue d’un dieu : la beauté de la cité', temps: 26 },
};
for (const k in TOURS) BATIS['t_' + k] = { ...TOURS[k], pv: k === 'apparat' ? 2600 : 1900, r: 2.6, h: 9, forme: [], arme: k };
for (const k in TRACES) BATIS[k] = { ...TRACES[k], forme: [], trace: 1 };
BATIS.porte = { nom: 'Porte', cout: { bois: 60 }, pv: 1500, temps: 9, r: 3.2, h: 6, forme: [], role: 'S’ouvre aux tiens, se ferme à l’ennemi' };

/* ---------- formes ---------- */
// un bloc dont le dessus et le dessous suivent la pente, d'un pilier à l'autre
function biais(B, a, b, u0, u1, y0a, y1a, y0b, y1b, col, m, fruit = 0) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = dz / l, nz = -dx / l, P = (q, u, y) => [q[0] + nx * u, y, q[1] + nz * u], f = fruit * (u1 - u0) / 2;
  const A0 = P(a, u0, y0a), A1 = P(a, u1, y0a), A2 = P(a, u1 - f, y1a), A3 = P(a, u0 + f, y1a), B0 = P(b, u0, y0b), B1 = P(b, u1, y0b), B2 = P(b, u1 - f, y1b), B3 = P(b, u0 + f, y1b);
  return B.quad(B1, A1, A2, B2, col, m).quad(A0, B0, B3, A3, col, m).quad(A3, B3, B2, A2, col, m).quad(A1, A0, A3, A2, col, m).quad(B0, B1, B2, B3, col, m);
}
const droite = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return { l, s: dx / l, c: dz / l, nx: dz / l, nz: -dx / l, ry: Math.atan2(dx, dz) }; };

const pans = {
  // pieux taillés, liens de corde, chemin de planches côté intérieur
  palissade(B, a, b, e, g) {
    const D = droite(a, b), n = Math.max(4, Math.round(D.l / .52)), H = TRACES.palissade.h; let q = g; const A = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = mel(a[0], b[0], t) + D.nx * e * .10 * S(i * 2.1 + g), z = mel(a[1], b[1], t) + D.nz * e * .10 * S(i * 2.1 + g), y = sol(x, z), h = H + .25 * S(i * 2.7 + g) + .3 * (A() - .5), r = .22 + .06 * A(); B.repere(x, y - .7, z, A() * 6, .05 * (A() - .5), .06 * (A() - .5)).fut(0, 0, 0, r * 1.05, r * .92, h + .7, RONDIN, 1, 7, false).fut(0, h + .7, 0, r * .92, .02, .55, BOISC, 1, 7, false).fin(); }
    const ya = sol(...a), yb = sol(...b); for (const y of [.9, 2.35]) biais(B, a, b, e * -.36, e * -.24, ya + y, ya + y + .18, yb + y, yb + y + .18, BOIS, 1);
    const c0 = e > 0 ? -1.9 : .30, c1 = e > 0 ? -.30 : 1.9, k = TRACES.palissade.ch; biais(B, a, b, c0, c1, ya + k - .16, ya + k, yb + k - .16, yb + k, BOISC, 1); const m = Math.max(1, Math.round(D.l / 2.6)); for (let i = 0; i < m; i++) { const t = (i + .5) / m, x = mel(a[0], b[0], t) - D.nx * e * 1.65, z = mel(a[1], b[1], t) - D.nz * e * 1.65, y = sol(x, z); B.fut(x, y - .4, z, .12, .10, mel(ya, yb, t) + k - y + .3, RONDIN, 1, 6, false); }
    if (g % 3 === 0) { const x = mel(a[0], b[0], .5) + D.nx * e * .42, z = mel(a[1], b[1], .5) + D.nz * e * .42; aspis(B, x, sol(x, z) + 2.0, z, Math.atan2(D.nx * e, D.nz * e), .5, [BLEU, ROUGE, BRONZE, OR][(g / 3 | 0) % 4], 0); }
  },
  // grand appareil en fruit, briques, créneaux et chemin de ronde dallé
  rempart(B, a, b, e, g) {
    const D = droite(a, b), ya = sol(...a), yb = sol(...b), H = TRACES.rempart.ch, bas = Math.min(ya, yb, sol((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) - 1.6; let q = g; const A = () => (q = (q * 16807) % 2147483647) / 2147483647;
    B.q = .74; biais(B, a, b, -1.75, 1.75, bas, ya + 2.3, bas, yb + 2.3, CALC, 7, .12); B.q = 1; biais(B, a, b, -1.42, 1.42, ya + 2.3, ya + H, yb + 2.3, yb + H, g % 4 ? BRIQUE : PIERRE2, g % 4 ? 9 : 0); biais(B, a, b, -1.52, 1.52, ya + H - .02, ya + H + .14, yb + H - .02, yb + H + .14, CALC2, 7);
    const o0 = e > 0 ? 1.02 : -1.46, o1 = e > 0 ? 1.46 : -1.02; biais(B, a, b, o0, o1, ya + H + .14, ya + H + .72, yb + H + .14, yb + H + .72, BRIQUE, 9); biais(B, a, b, e * 1.43 - .04, e * 1.43 + .04, ya + H - .62, ya + H - .34, yb + H - .62, yb + H - .34, ROUGE, 3);
    const n = Math.round(D.l / 1.42); for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = mel(ya, yb, t) + H + .72, u = A(), h = u < .12 ? .35 : .82; B.repere(mel(a[0], b[0], t) + D.nx * e * 1.24, y, mel(a[1], b[1], t) + D.nz * e * 1.24, D.ry).boite(0, -.1, 0, .46, h + .1, .84, BRIQUE, 9); if (h > .5) B.boite(0, h, 0, .56, .12, .94, CALC2, 3); B.fin(); }
    biais(B, a, b, e > 0 ? -1.44 : 1.22, e > 0 ? -1.22 : 1.44, ya + H + .14, ya + H + .42, yb + H + .14, yb + H + .42, BRIQUE, 9);
  },
  // arches légères : on passe dessous, l'eau court au-dessus
  aqueduc(B, a, b, e, g, ha, hb) {
    const D = droite(a, b), k = 7, w = .62; const Y = t => mel(ha, hb, t); for (let i = 0; i < k; i++) { const t0 = i / k, t1 = (i + 1) / k, P = t => [mel(a[0], b[0], t), mel(a[1], b[1], t)], arc = t => { const u = Math.abs(t - .5) / .43; return u < 1 ? Y(t) - .62 - (1 - Math.sqrt(1 - u * u)) * 1.35 : Y(t) - 2.2; }; biais(B, P(t0), P(t1), -w, w, arc(t0), Y(t0) - .16, arc(t1), Y(t1) - .16, CALC2, 7); }
    biais(B, a, b, -w - .14, w + .14, ha - .22, ha - .04, hb - .22, hb - .04, CALC2, 3); for (const s of [-1, 1]) biais(B, a, b, s > 0 ? w - .12 : -w - .10, s > 0 ? w + .10 : -w + .12, ha - .04, ha + .30, hb - .04, hb + .30, CALC2, 7);
  },
};
const pilier = (B, x, z, h, ry) => { const y = sol(x, z); B.repere(x, 0, z, ry); B.q = .8; B.boite(0, y - 1, 0, 1.5, h - y + .3, 1.5, CALC, 7, .88); B.q = 1; B.boite(0, y - .3, 0, 1.9, .8, 1.9, CALC2, 7, .92).boite(0, h - 1.0, 0, 1.55, .26, 1.55, CALC2, 3).fin(); };
// un simple poteau, là où deux pans se rejoignent
const joint = { palissade(B, x, z, g) { const y = sol(x, z); B.fut(x, y - .8, z, .36, .32, 5.0, RONDIN, 1, 8, false).fut(x, y + 4.2, z, .34, .03, .6, BOISC, 1, 8, false).fut(x, y + 3.3, z, .37, .37, .3, [.45, .36, .22], 3, 8, false); }, rempart(B, x, z, g, ry) { const y = sol(x, z), H = TRACES.rempart.ch; B.repere(x, y, z, ry); B.q = .74; B.boite(0, -1.6, 0, 4.1, H + 1.5, 4.1, CALC, 7, .88); B.q = 1; B.boite(0, H - .1, 0, 3.8, .26, 3.8, CALC2, 7).fin(); } };

/* ---------- les tours, plantées sur un pilier de l'enceinte ---------- */
const flanc = { // corps de tour : bois ou pierre
  bois(B, h, w = 3.4) { B.boite(0, -1.2, 0, w + .5, 2.5, w + .5, PIERRE2, 0, .92); for (const a of [-1, 1]) for (const b of [-1, 1]) B.fut(a * w * .42, .8, b * w * .42, .20, .16, h - .8, RONDIN, 1, 8); for (let k = 0; k < 4; k++) { B.repere(0, 0, 0, k * Math.PI / 2); for (let i = 0; i < 6; i++) B.boite((i - 2.5) * w * .15, 1.2, w * .43, w * .14, h * .52, .10, i % 2 ? BOIS : BOISC, 1); B.boite(0, h - 1.5, w * .43, w * .9, .13, .12, BOIS, 1); B.repere(0, h - 1.7, w * .43, 0, 0, k % 2 ? .7 : -.7).boite(0, -1.1, 0, .11, 2.2, .09, BOIS, 1).fin(); B.fin(); } B.boite(0, h, 0, w + .7, .22, w + .7, BOISC, 1); },
  pierre(B, h, w = 3.7) { B.q = .72; B.boite(0, -1.6, 0, w * 1.26, 4.2, w * 1.26, CALC, 7, .90); B.q = 1; B.boite(0, 2.6, 0, w * 1.10, .22, w * 1.10, CALC2, 3).boite(0, 2.8, 0, w, h - 2.8, w, BRIQUE, 9); for (let k = 0; k < 4; k++) { B.repere(0, 0, 0, k * Math.PI / 2); B.boite(0, h - .85, w / 2 + .01, w + .06, .46, .08, BLANC, 3); for (let i = 0; i < 6; i++) B.boite((i - 2.5) * w * .16, h - .80, w / 2 + .05, w * .08, .34, .06, i % 2 ? ROUGE : BLEU, 3); B.boite(0, 4.2, w / 2, .42, 1.1, .12, [.05, .035, .03], 3).fin(); } B.boite(0, h, 0, w + .7, .24, w + .7, CALC2, 7); },
};
const garde = (B, h, w, m) => { for (let k = 0; k < 4; k++) { B.repere(0, 0, 0, k * Math.PI / 2); if (m === 'bois') { B.boite(0, h + .22, w / 2 + .2, w + .5, .85, .12, BOISC, 1); for (const s of [-1, 1]) aspis(B, s * w * .24, h + .66, w / 2 + .32, 0, .42, k % 2 ? BLEU : ROUGE, 0); } else for (let i = 0; i < 4; i++) B.boite((i - 1.5) * (w + .4) / 3.6, h + .24, w / 2 + .15, (w + .4) / 3.6 * .6, .95, .42, BRIQUE, 9).boite((i - 1.5) * (w + .4) / 3.6, h + 1.19, w / 2 + .15, (w + .4) / 3.6 * .7, .12, .5, CALC2, 3); B.fin(); } };
export const HTOUR = { guet: 7.4, scorpion: 6.2, catapulte: 5.6, feu: 5.8, apparat: 7.0 };
for (const k in TOURS) for (const m of ['bois', 'pierre']) PLANS['t_' + k + (m === 'bois' ? '_b' : '_p')] = () => { const B = new Bati(), h = HTOUR[k], w = m === 'bois' ? (k === 'catapulte' ? 4.4 : 3.4) : (k === 'catapulte' ? 4.6 : 3.8);
  if (k === 'apparat') { // marbre, bandeaux d'or, colonnettes et statue d'un dieu
    B.q = .72; B.boite(0, -1.6, 0, 4.7, 4.0, 4.7, CALC2, 7, .92); B.q = 1; B.boite(0, 2.4, 0, 4.5, .3, 4.5, OR, 3).boite(0, 2.7, 0, 3.5, h - 2.7, 3.5, BLANC, 3); for (let q = 0; q < 4; q++) { B.repere(0, 0, 0, q * Math.PI / 2); for (const s of [-1, 0, 1]) B.fut(s * 1.55, 2.7, 1.86, .19, .15, h - 3.1, MARBRE, 3, 12, false, true).fut(s * 1.55, h - .42, 1.86, .15, .30, .30, OR, 3, 10); B.boite(0, 3.4, 1.78, 1.1, 1.9, .08, BLEU, 3); B.repere(0, 4.4, 1.86, 0, Math.PI / 2).fut(0, 0, 0, .46, .42, .08, OR, 3, 18).fut(0, .08, 0, .22, .06, .08, OR, 3, 12).fin(); B.boite(0, h - .12, 1.7, 4.3, .5, .9, MARBRE, 3); for (let i = 0; i < 7; i++) B.boite((i - 3) * .58, h - .02, 2.17, .28, .3, .05, i % 2 ? OR : BLEU, 3); B.fin(); for (const s of [-1, 1]) B.fut(q & 1 ? 1.9 : -1.9, h + .38, q & 2 ? 1.9 : -1.9, .10, .30, .55, OR, 3, 8, false); }
    B.boite(0, h + .30, 0, 4.7, .22, 4.7, OR, 3).fut(0, h + .5, 0, 1.15, 1.0, .7, MARBRE, 3, 18).fut(0, h + 1.2, 0, 1.12, 1.12, .12, OR, 3, 18); statue(B, 0, h + 1.3, 0, 1.18, { dieu: ['zeus', 'poseidon', 'athena', 'apollon', 'hera'][(TOURS.n = (TOURS.n || 0) + 1) % 5] }); return B;
  }
  flanc[m](B, h, w); garde(B, h, w, m); if (k === 'guet') { for (const a of [-1, 1]) for (const b of [-1, 1]) B.boite(a * w * .44, h, b * w * .44, .14, 2.6, .14, BOIS, 1); m === 'bois' ? B.fut(0, h + 2.5, 0, w * .86, .08, 1.5, TOILE2, 10, 4, false, true) : B.fut(0, h + 2.5, 0, w * .92, .10, 1.4, TUILE, 2, 4, false, true); B.fut(0, h + 3.9, 0, .10, .02, .5, OR, 3, 6); }
  if (k === 'feu') for (let i = 0; i < 4; i++) amphore(B, (i & 1 ? 1 : -1) * w * .36, h + .22, (i & 2 ? 1 : -1) * w * .36, .8, i % 2 ? TERRE : OCRE); if (k === 'catapulte') for (let i = 0; i < 5; i++) B.fut(-w * .36 + (i % 3) * .36, h + .22 + (i > 2 ? .26 : 0), -w * .38, .15, .13, .26, CALC, 0, 7); return B; };
PLANS.porteBois = () => { const B = new Bati(); for (const s of [-1, 1]) { B.boite(s * 2.35, -1.4, 0, 1.5, 6.0, 2.8, PIERRE2, 0, .94).boite(s * 2.35, 4.6, 0, 1.7, .24, 3.0, CALC2, 7); aspis(B, s * 2.35, 3.2, 1.44, 0, .5, BLEU, 0); aspis(B, s * 2.35, 3.2, -1.44, Math.PI, .5, ROUGE, 0); } B.boite(0, 4.8, 0, 6.4, .4, 2.6, BOIS, 1).boite(0, 5.2, 1.2, 6.2, .8, .14, BOISC, 1).boite(0, 5.2, -1.2, 6.2, .8, .14, BOISC, 1); for (let i = 0; i < 5; i++) aspis(B, (i - 2) * 1.2, 5.6, 1.32, 0, .40, [BLEU, OR, ROUGE, OR, BLEU][i], 0); return B; };
PLANS.battant = () => { const B = new Bati(); B.boite(.8, 0, 0, 1.58, 4.3, .20, BOIS, 1); for (const y of [.5, 2.1, 3.7]) B.boite(.8, y, .12, 1.56, .22, .06, BRONZE, 3); return B; };
// les engins pivotent vers leur cible
PLANS.e_scorpion = () => { const B = new Bati(); B.fut(0, 0, 0, .34, .20, .85, BOIS, 1, 8).boite(0, .82, .1, .26, .22, 2.4, BOISC, 1).boite(0, 1.0, .95, .5, .5, .3, BRONZE, 3); for (const s of [-1, 1]) { B.fut(s * .42, .82, .95, .13, .13, .75, [.62, .52, .34], 3, 8); B.repere(s * .5, 1.2, .95, s * -.55, 0, 0).boite(s * .62, -.05, 0, 1.25, .11, .11, BOIS, 1).fin(); B.repere(s * .82, 1.18, .02, s * .72).boite(0, 0, 0, .03, .03, 1.9, [.8, .72, .55], 3).fin(); } B.boite(0, 1.08, .3, .07, .07, 2.3, BOISC, 1).fut(0, 1.05, 1.5, .02, .02, .02, OR, 3); B.repere(0, 1.11, 1.45, 0, Math.PI / 2).fut(0, 0, 0, .09, .01, .4, BRONZE, 3, 5).fin(); return B; };
PLANS.e_catapulte = () => { const B = new Bati(); for (const s of [-1, 1]) { B.boite(s * .75, .2, 0, .24, .32, 3.0, BOIS, 1).boite(s * .75, .5, .35, .22, 1.5, .3, BOIS, 1); B.repere(s * .75, .55, -.5, 0, .62).boite(0, 0, 0, .16, 1.6, .16, BOISC, 1).fin(); } B.boite(0, 1.85, .35, 1.9, .26, .34, BOIS, 1).boite(0, .34, -1.2, 1.7, .2, .24, BOIS, 1).boite(0, .34, 1.2, 1.7, .2, .24, BOIS, 1); B.repere(0, .55, .1, 0, 0, Math.PI / 2).fut(0, -.75, 0, .24, .24, 1.5, [.60, .50, .32], 3, 10).fin(); return B; };
PLANS.e_bras = () => { const B = new Bati(); B.boite(0, 0, 0, .18, 2.5, .18, BOISC, 1).fut(0, 2.4, -.06, .18, .40, .26, BRONZE, 3, 10, false).fut(0, 2.5, -.06, .28, .20, .28, CALC, 0, 8); return B; };
PLANS.e_feu = () => { const B = new Bati(); trepied(B, 0, 0, .5, 1.1); B.boite(0, .1, -.6, 1.5, .5, .8, BOIS, 1); for (let i = 0; i < 3; i++) amphore(B, -.45 + i * .45, .6, -.6, .55, i % 2 ? OCRE : TERRE); return B; };

/* ---------- le réseau ---------- */
export const PAVE = new Uint8Array((LX * 2 + 1) * (LZ * 2 + 1)); // mètres de route
export const surRoute = (x, z) => PAVE[(Math.round(z) + LZ) * (LX * 2 + 1) + Math.round(x) + LX] > 0;
let numero = 1;
export const Reseau = {
  // du doigt aux piliers : on lisse, on espace, on accroche aux murs voisins
  piliers(type, L) {
    const T = TRACES[type]; if (L.length < 2) return []; let P = L.map(p => [...p]); for (let n = 0; n < (type === 'route' ? 3 : 2); n++) P = P.map((p, i) => i && i < P.length - 1 ? [(P[i - 1][0] + p[0] * 2 + P[i + 1][0]) / 4, (P[i - 1][1] + p[1] * 2 + P[i + 1][1]) / 4] : p);
    const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const tot = cum[cum.length - 1]; if (tot < T.pas * .55) return []; const acc = p => { if (!T.mur && type !== 'aqueduc') return p; let m = T.pas * .72, r = null; for (const c of this.traces || []) if ((TRACES[c.type].mur ? 1 : 2) === (T.mur ? 1 : 2)) for (const q of c.P) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < m) { m = d; r = q; } } return r ? [...r] : p; };
    const n = Math.max(1, Math.round(tot / T.pas)), Q = []; for (let k = 0, i = 0; k <= n; k++) { const d = tot * k / n; while (i < P.length - 2 && cum[i + 1] < d) i++; const t = borne((d - cum[i]) / ((cum[i + 1] - cum[i]) || 1), 0, 1); Q.push([mel(P[i][0], P[i + 1][0], t), mel(P[i][1], P[i + 1][1], t)]); } Q[0] = acc(Q[0]); Q[n] = acc(Q[n]); if (T.mur && n > 4 && Math.hypot(Q[0][0] - Q[n][0], Q[0][1] - Q[n][1]) < T.pas * .9) Q[n] = [...Q[0]]; return Q;
  },
  // un pas du tracé est-il possible ?
  bloquePas(type, a, b) {
    const T = TRACES[type], n = 5; for (let i = 0; i <= n; i++) { const x = mel(a[0], b[0], i / n), z = mel(a[1], b[1], i / n), h = sol(x, z); if (Math.abs(x) > BX || z < -BZ + 4) return 'Hors du territoire'; if (Math.hypot(x - TROIE.x, z - TROIE.z) < TROIE.r + (this.grec ? 16 : 3)) return this.grec ? 'Trop près de Troie' : 'Trop près des murs'; if (type !== 'aqueduc' && h < .35 && !(type === 'route' && Math.hypot(x - PONT.x, z - PONT.z) < 24 && hauteur(x, z) > h + .2)) return 'Pas dans l’eau'; for (const c of this.batis) { if (c.trace || !c.camp && c.genre !== 'hutte' && c.genre !== 'tour') continue; if (Math.hypot(c.x - x, c.z - z) < c.r * (type === 'aqueduc' ? .45 : type === 'route' ? .62 : .86) + (T.mur ? 1.2 : 0)) { if (type === 'aqueduc' || type === 'route') { if (i > 0 && i < n) return 'Un bâtiment gêne'; } else if (!c.tourDe) return 'Un bâtiment gêne'; } } for (const m of [...this.M.mines, ...this.M.carrieres]) if (Math.hypot(m.x - x, m.z - z) < 6) return 'Un gisement gêne'; for (const m of this.moulins) if (Math.hypot(m.x - x, m.z - z) < 7) return 'Le sanctuaire gêne'; }
    if (T.mur && Math.abs(sol(...a) - sol(...b)) > 4.2) return 'Trop en pente'; return '';
  },
  prixTrace(type, Q) { const n = Math.max(0, Q.length - 1), c = {}; for (const k in TRACES[type].cout) c[k] = TRACES[type].cout[k] * n; return c; },
  poserTrace(type, Q, gratuit) {
    const T = TRACES[type], n = Q.length - 1; if (n < 1) return null; if (!gratuit) { if (this.manque(this.prixTrace(type, Q))) return null; this.payer(this.prixTrace(type, Q)); }
    const c = { type, P: Q, id: numero++, pas: [], m: null }; (this.traces ??= []).push(c); if (type === 'aqueduc') c.H = this.niveaux(Q); const cx = Q.reduce((s, p) => s + p[0], 0) / Q.length, cz = Q.reduce((s, p) => s + p[1], 0) / Q.length, ferme = Math.hypot(Q[0][0] - Q[n][0], Q[0][1] - Q[n][1]) < .1; let g = [this.donjon.x, this.donjon.z], md = 1e9; if (ferme) g = [cx, cz]; else for (const k of this.cites || []) { const d = Math.hypot(k.x - cx, k.z - cz); if (d < md) { md = d; g = [k.x, k.z]; } } c.centre = g; c.ferme = ferme;
    for (let i = 0; i < n; i++) this.dresserPas(c, i, gratuit);
    if (gratuit) { for (const s of c.pas) this.finirPas(s, true); this.refaire(c); } return c;
  },
  dresserPas(c, i, gratuit) {
    const T = TRACES[c.type], type = c.type, g = c.centre, a = c.P[i], b = c.P[i + 1], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, D = droite(a, b), e = (x - g[0]) * D.nx + (z - g[1]) * D.nz > 0 ? 1 : -1; for (const q of this.arbresSous(x, z, D.l * .6 + 1)) if (type !== 'aqueduc' || Math.hypot(q.x - x, q.z - z) < 3) this.abattre(q, true);
      const s = { genre: type, trace: c, k: i, nom: T.nom, camp: 1, x, z, r: T.r, pv: gratuit ? T.pv : T.pv * .1, max: T.pv, h: T.h || 3, avance: gratuit ? 1 : 0, pret: !!gratuit, file: [], ry: D.ry, e, l: D.l, occ: [], y: sol(x, z), a, b }; c.pas[i] = s; this.batis.push(s); if (!gratuit) { const B = new Bati(); if (type === 'route') { for (let q = 0; q < 3; q++) { const u = (q + .5) / 3; B.repere(mel(a[0], b[0], u), sol(mel(a[0], b[0], u), mel(a[1], b[1], u)), mel(a[1], b[1], u), q).boite(1.2, -.1, 0, .5, .3, .4, CALC2, 7).fin(); } } else for (const p of i ? [b] : [a, b]) B.fut(p[0], sol(...p) - .3, p[1], .10, .08, 1.7, BOISC, 1, 6).boite(p[0], sol(...p) + 1.1, p[1], .5, .3, .06, ROUGE, 3); B.libre(q => q); s.piquet = maille(B); s.piquet.castShadow = false; this.sc.add(s.piquet); } return s;
  },
  // relever d'un coup tous les pans tombés
  breches(c) { return c.pas.filter(s => s.mort); },
  prixBreches(c) { const n = this.breches(c).length, p = {}; for (const k in TRACES[c.type].cout) p[k] = TRACES[c.type].cout[k] * n; return p; },
  relever(c) { const L = this.breches(c), p = this.prixBreches(c); if (!L.length || this.manque(p)) return null; this.payer(p); return L.map(s => this.dresserPas(c, s.k)); },
  // l'eau descend doucement : on lisse la hauteur des piliers
  niveaux(Q) { let H = Q.map(p => sol(...p) + 3.4); for (let k = 0; k < 6; k++) H = H.map((h, i) => Math.max(sol(...Q[i]) + 2.5, i && i < H.length - 1 ? (H[i - 1] + h * 2 + H[i + 1]) / 4 : h)); return H; },
  finirPas(s, muet) {
    s.pret = true; s.avance = 1; if (s.piquet) { this.sc.remove(s.piquet); s.piquet.geometry.dispose(); s.piquet = null; } const T = TRACES[s.genre], D = droite(s.a, s.b);
    if (s.genre === 'route') { const n = Math.ceil(D.l); for (let i = 0; i <= n; i++) { const x = Math.round(mel(s.a[0], s.b[0], i / n)), z = Math.round(mel(s.a[1], s.b[1], i / n)); for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) if (u * u + v * v < 6) { PAVE[(z + v + LZ) * (LX * 2 + 1) + x + u + LX] = 1; routes.noter(x + u, z + v); } } this.M.paver(s.a, s.b, 2.0); this.batis = this.batis.filter(q => q !== s); }
    else if (s.genre === 'aqueduc') { for (const p of [s.a, s.b]) { s.occ.push([p[0], p[1], .7]); obstacle(p[0], p[1], .7, 1); } this.eauSale = true; majPassages(s.x, s.z, 7); }
    else { const n = Math.ceil(D.l / .9); for (let i = 0; i <= n; i++) { const o = [mel(s.a[0], s.b[0], i / n), mel(s.a[1], s.b[1], i / n), T.L]; s.occ.push(o); obstacle(...o, 1); } s.couv = [[s.x, s.z]]; couvrir(s.x, s.z, D.l * .42, s.y + T.h + .4); majPassages(s.x, s.z, 8); this.pousser(s); }
    if (!muet) { s.trace.sale = true; if (s.trace.pas.every(q => q.pret || q.mort)) { this.son.jouer('pret', s.x, s.z); this.dire('info', T.nom + (s.genre === 'route' ? ' : achevée.' : ' : terminé' + (s.genre === 'palissade' ? 'e' : '') + '.')); } }
  },
  // personne ne reste coincé dans un mur neuf
  pousser(s) { for (const u of this.bats) for (const a of u.membres) if (!a.sur && Math.hypot(a.x - s.x, a.z - s.z) < 7 && bloque(a.x, a.z)) { const [p, q] = pointLibre(a.x, a.z); a.x = p; a.z = q; if (u.membres.length === 1) { u.x = p; u.z = q; } } },
  // redessine toute une enceinte d'un seul tenant
  refaire(c) {
    c.sale = false; if (c.m) { this.M.detacher(c.m); this.sc.remove(c.m); c.m.geometry.dispose(); c.m = null; } if (c.type === 'route') return; const L = c.pas.filter(s => s.pret && !s.mort && !s.porte_); const B = new Bati(), bords = []; if (!L.length) { this.rondesDe(c); return; }
    for (const s of L) { if (c.type === 'aqueduc') pans.aqueduc(B, s.a, s.b, s.e, c.id * 31 + s.k * 7 + 5, c.H[s.k], c.H[s.k + 1]); else pans[c.type](B, s.a, s.b, s.e, c.id * 31 + s.k * 7 + 5); const D = droite(s.a, s.b), w = c.type === 'rempart' ? 1.72 : .3; if (c.type !== 'aqueduc') for (const q of [-1, 1]) { const p = [s.a, s.b].map(p => [p[0] + D.nx * q * w, p[1] + D.nz * q * w]), o = q > 0 ? [p[1], p[0]] : p; bords.push([...o[0], ...o[1], D.nx * q, D.nz * q, c.type === 'rempart' ? 7 : 1, s.y]); } }
    const vu = new Set(); for (const s of L) for (const [i, p] of [[s.k, s.a], [s.k + 1, s.b]]) { const cle = Math.round(p[0] * 4) + ',' + Math.round(p[1] * 4); if (vu.has(cle)) continue; vu.add(cle); if (c.type === 'aqueduc') pilier(B, p[0], p[1], c.H[i], s.ry); else if (!this.batis.some(b => b.tourDe && Math.hypot(b.x - p[0], b.z - p[1]) < 1.2)) joint[c.type](B, p[0], p[1], c.id + i, s.ry); }
    if (c.type === 'aqueduc') { const E = new Bati(); for (const s of L) if (s.eau) biais(E, s.a, s.b, -.50, .50, c.H[s.k] - .1, c.H[s.k] + .16, c.H[s.k + 1] - .1, c.H[s.k + 1] + .16, ONDE, 5); B.i.push(...E.i.map(i => i + B.p.length / 3)); for (const k of ['p', 'n', 'u', 'c', 'm']) B[k].push(...E[k]); }
    if (c.type !== 'aqueduc') for (const s of L) if (s.k % 3 === 1 || L.length < 3) this.echelleDe(B, s, c); const g = B.geo(); g.userData.bords = bords; c.m = new THREE.Mesh(g, matBati); c.m.castShadow = c.m.receiveShadow = true; this.sc.add(c.m); this.M.fixer(c.m); this.rondesDe(c);
  },
  // l'échelle, côté cité
  echelleDe(B, s, c) { const D = droite(s.a, s.b), T = TRACES[c.type], w = c.type === 'rempart' ? 1.5 : 1.95, x = s.x - D.nx * s.e * w, z = s.z - D.nz * s.e * w, u = s.x - D.nx * s.e * (w + 1.1), v = s.z - D.nz * s.e * (w + 1.1), y0 = sol(u, v), y1 = (sol(...s.a) + sol(...s.b)) / 2 + T.ch, L = Math.hypot(1.1, y1 + .7 - y0), an = Math.atan2(1.1, y1 + .7 - y0); B.repere(u, y0, v, Math.atan2(D.nx * s.e, D.nz * s.e), an); for (const q of [-1, 1]) B.boite(q * .30, 0, 0, .09, L, .09, BOIS, 1); const n = Math.round(L / .42); for (let i = 1; i < n; i++) B.boite(0, i * L / n, 0, .58, .06, .06, BOISC, 1); B.fin(); s.pied = [s.x - D.nx * s.e * (w + 2.2), s.z - D.nz * s.e * (w + 2.2)]; s.haut_ = [x, z, y1]; },
  // les chemins de ronde : un par suite de pans debout
  rondesDe(c) {
    if (!TRACES[c.type].mur) return; for (const ro of c.rondes || []) this.fermerRonde(ro); c.rondes = []; const T = TRACES[c.type]; let P = [], M = []; const clore = () => { if (P.length > 1 && M.length) { const ro = this.ajouterRonde(P, M, null); ro.total = 1e9; ro.trace = c; c.rondes.push(ro); } P = []; M = []; };
    for (const s of c.pas) { if (!s.pret || s.mort || s.porte_) { clore(); continue; } const D = droite(s.a, s.b), n = Math.max(2, Math.round(D.l / 1.7)), ya = sol(...s.a) + T.ch, yb = sol(...s.b) + T.ch, dc = c.type === 'rempart' ? .35 : -.95; for (let i = 0; i < n; i++) { const t = (i + .5) / n; P.push([mel(s.a[0], s.b[0], t) + D.nx * s.e * dc, mel(s.a[1], s.b[1], t) + D.nz * s.e * dc, mel(ya, yb, t) + .1, D.nx * s.e, D.nz * s.e, 1, P.length]); } if (s.pied && (s.k % 3 === 1 || c.pas.length < 3)) M.push([[s.pied[0], s.pied[1], null], [s.haut_[0] - D.nx * s.e * .5, s.haut_[1] - D.nz * s.e * .5, hauteur(...s.pied) + .4], [s.haut_[0], s.haut_[1], s.haut_[2]]]); } clore();
  },
  fermerRonde(ro) { this.perdreRonde({ ronde: ro, x: ro.P[0][0], z: ro.P[0][1] }); },
  /* ----- une tour ou une porte sur l'enceinte ----- */
  noeudProche(s, x, z) { const L = [s.a, s.b].sort((p, q) => Math.hypot(p[0] - x, p[1] - z) - Math.hypot(q[0] - x, q[1] - z)); return L.find(p => !this.batis.some(b => b.tourDe && Math.hypot(b.x - p[0], b.z - p[1]) < 1.2)); },
  dresserTour(s, k, x, z, gratuit) {
    const p = this.noeudProche(s, x ?? s.x, z ?? s.z), D = BATIS['t_' + k], c = s.trace; if (!p || !gratuit && this.manque(D.cout)) return null; if (!gratuit) this.payer(D.cout); const pierre = c.type === 'rempart', g = 't_' + k + (pierre ? '_p' : '_b'), y = sol(...p), m = new THREE.Mesh(k === 'apparat' ? PLANS[g]().geo() : this.geos[g] ??= PLANS[g]().geo(), matBati); m.castShadow = m.receiveShadow = true; m.position.set(p[0], y, p[1]); const ry = Math.atan2(p[0] - c.centre[0], p[1] - c.centre[1]); m.rotation.y = s.ry + Math.round((ry - s.ry) / (Math.PI / 2)) * Math.PI / 2;
    const b = { genre: 't_' + k, nom: D.nom, camp: 1, x: p[0], z: p[1], r: 2.6, pv: D.pv * (pierre ? 1.35 : 1) * (gratuit ? 1 : .12), max: D.pv * (pierre ? 1.35 : 1), h: HTOUR[k] + 3, mesh: m, y, avance: gratuit ? 1 : 0, pret: !!gratuit, file: [], ry: m.rotation.y, tir: 0, occ: [[p[0], p[1], 2.3]], tourDe: c, arme: k, couv: [[p[0], p[1]]] }; if (!gratuit) m.scale.y = .02; this.sc.add(m); this.batis.push(b); obstacle(...b.occ[0], 1); couvrir(p[0], p[1], 2.2, y + HTOUR[k] + 1); majPassages(p[0], p[1], 6); this.pousser(b);
    if (gratuit) this.finirTour(b, true); return b;
  },
  finirTour(b, muet) { b.pret = true; b.avance = 1; b.mesh.scale.y = 1; this.M.fixer(b.mesh); b.tourDe.sale = true; const e = { scorpion: 'e_scorpion', catapulte: 'e_catapulte', feu: 'e_feu' }[b.arme]; if (e) { const g = b.engin = maille(this.geos[e] ??= PLANS[e]().geo(), b.x, b.y + HTOUR[b.arme] + .2, b.z, b.ry); g.traverse(q => q.userData.mobile = true); if (b.arme === 'catapulte') { const a = b.bras = maille(this.geos.e_bras ??= PLANS.e_bras().geo(), 0, .55, .1); a.rotation.x = -1.25; g.add(a); } this.sc.add(g); } if (b.arme === 'guet') (b.sommet = [b.x, b.y + HTOUR.guet + 1.6, b.z]); if (!muet) { this.son.jouer('pret', b.x, b.z); this.dire('info', b.nom + ' : prêt à servir.'); } },
  ouvrirPorte_(s, gratuit) { // un pan devient une porte
    if (!gratuit && this.manque(BATIS.porte.cout)) return null; if (!gratuit) this.payer(BATIS.porte.cout); const D = droite(s.a, s.b), c = s.trace; s.porte_ = true; for (const o of s.occ) obstacle(...o, -1); s.occ = []; if (s.couv) for (const q of s.couv) decouvrir(...q); const y = sol(s.x, s.z), k = D.l / 6.2, m = new THREE.Mesh(this.geos.porteBois ??= PLANS.porteBois().geo(), matBati); m.castShadow = m.receiveShadow = true; m.position.set(s.x, y, s.z); m.rotation.y = D.ry + Math.PI / 2; m.scale.set(k, 1, 1); this.sc.add(m);
    const L = []; for (const q of [-1, 1]) { const g = maille(this.geos.battant ??= PLANS.battant().geo(), q * 1.6, 0, 0, q > 0 ? Math.PI : 0); g.userData.mobile = true; m.add(g); L.push([g, q]); } Object.assign(s, { genre: 'porte', nom: 'Porte', mesh: m, battants: L, ouv: 1, ferme: false, max: BATIS.porte.pv, pv: BATIS.porte.pv, h: 6 }); for (const q of [-1, 1]) for (const e of [-1, 0, 1]) { const o = [s.x + D.s * q * D.l * .37 + D.nx * e, s.z + D.c * q * D.l * .37 + D.nz * e, 1.0]; s.occ.push(o); obstacle(...o, 1); } s.seuil = []; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) s.seuil.push([s.x + D.s * u + D.nx * v, s.z + D.c * u + D.nz * v, .7]); (this.portes ??= []).push(s); poserPortes(this.portes); majPassages(s.x, s.z, 8); c.sale = true; return s;
  },
  // les portes s'ouvrent aux amis, se ferment dès que l'ennemi approche
  tenirPortes(dt) {
    for (const s of this.portes || []) { if (s.mort) continue; s.tP = (s.tP || 0) - dt; if (s.tP <= 0) { s.tP = .3; let eux = false, moi = false; for (const b of this.bats) { if (b.cache) continue; for (const a of b.membres) { const d = Math.abs(a.x - s.x) + Math.abs(a.z - s.z); if (!b.camp && d < 26) eux = true; if (b.camp && !a.sur && d < 8.5) moi = true; } } const f = eux && !moi; if (f !== s.ferme) { if (f && s.seuil.some(([x, z]) => this.bats.some(b => b.membres.some(a => Math.hypot(a.x - x, a.z - z) < 1.1)))) continue; s.ferme = f; for (const o of s.seuil) obstacle(...o, f ? 1 : -1); majPassages(s.x, s.z, 6); this.son.jouer('chantier', s.x, s.z); } } const v = s.ferme ? 0 : 1; if (s.ouv !== v) { s.ouv += Math.sign(v - s.ouv) * Math.min(Math.abs(v - s.ouv), dt * 1.6); } for (const [g, q] of s.battants) g.rotation.y = (q > 0 ? Math.PI : 0) + q * 1.45 * s.ouv; }
  },
  demolir(b) { const C0 = BATIS[b.genre]?.cout || {}; for (const k in C0) this[k] += Math.round(C0[k] * .5); b.rase = true; this.detruire(b); },
  perdrePas(s) { // un pan tombe
    s.mort = true; if (s.piquet) this.sc.remove(s.piquet); for (const o of s.occ) obstacle(...o, -1); if (s.seuil && s.ferme) for (const o of s.seuil) obstacle(...o, -1); if (s.porte_) { this.portes = this.portes.filter(q => q !== s); poserPortes(this.portes); } if (s.couv) for (const q of s.couv) decouvrir(...q); s.trace.sale = true; this.eauSale = true; majPassages(s.x, s.z, 8);
  },
  /* ----- les engins de tour ----- */
  servirTour(b, dt) {
    const K = b.arme; if (K === 'apparat') return; const P = { guet: [40, .8, 20], scorpion: [52, 2.1, 105], catapulte: [62, 5.6, 85], feu: [30, 5.0, 26] }[K], y = b.y + HTOUR[K] + 1.4; b.tir -= dt;
    if (b.bras) b.bras.rotation.x += ((b.lance > 0 ? .55 : -1.25) - b.bras.rotation.x) * Math.min(1, dt * (b.lance > 0 ? 22 : 1.6)); b.lance = Math.max(0, (b.lance || 0) - dt);
    if (b.engin && b.vise) { let d = (b.vise - b.engin.rotation.y + Math.PI) % TAU; if (d < 0) d += TAU; b.engin.rotation.y += borne(d - Math.PI, -2.2 * dt, 2.2 * dt); } if (b.tir > 0) return; let c = null, m = P[0] ** 2; const mi = K === 'catapulte' ? 14 * 14 : 0; for (const u of this.bats) if (!u.camp && !u.cache && !u.haut) for (const a of u.membres) { if (a.etat !== 'vif') continue; let d = (a.x - b.x) ** 2 + (a.z - b.z) ** 2; if (d > P[0] ** 2 || d < mi) continue; if (K === 'scorpion' && (a.T.hero || a.T.char || a.T.geant || a.bat.cav)) d *= .35; if (K === 'catapulte') d *= 1 / Math.max(1, a.bat.membres.length); if (d < m) { m = d; c = a; } } b.tir = c ? P[1] : .5; if (!c) return; b.vise = Math.atan2(c.x - b.x, c.z - b.z);
    if (K === 'guet') return this.tirer(b.x, y, b.z, c, P[2], null); const d = Math.hypot(c.x - b.x, c.z - b.z), T = K === 'scorpion' ? .18 + d / 75 : .7 + d / 34, x = c.x + c.vx * T * .85, z = c.z + c.vz * T * .85, h = hauteur(x, z);
    if (K === 'scorpion') { this.son.jouer('arc', b.x, b.z); this.son.jouer('lourd', b.x, b.z); this.fx.fleche([b.x, y, b.z], [x, h + 1, z], T, false, () => { const v = []; this.autour(x, z, 2.2, (a, q) => { if (!a.camp) v.push([q, a]); }); v.sort((p, q) => p[0] - q[0]); if (v[0]) { this.blesser(v[0][1], P[2], null, S(b.vise) * 3, C(b.vise) * 3); this.son.jouer('impact', x, z); } }); return; }
    b.lance = .5; this.son.jouer('lourd', b.x, b.z); const feu = K === 'feu', F = K === 'feu' ? 4.2 : 4.8; (this.projectiles ??= []).push({ a: [b.x, y + 1, b.z], b: [x + (R() - .5) * 2, h, z + (R() - .5) * 2], t: 0, T, h: 5 + d * .16, feu, fini: (px, pz) => { const py = hauteur(px, pz); this.fx.boum(px, py, pz, feu ? 22 : 26, feu); this.son.jouer(feu ? 'feu' : 'chute', px, pz); this.secousse = Math.max(this.secousse, .18); this.autour(px, pz, F, (a, q) => { if (a.T.hero && a.camp) return; const l = Math.sqrt(q) + .2, k = 1 - .55 * l / F; if (!a.bat.cav && !a.T.geant && !feu) this.projeter(a, (a.x - px) / l, (a.z - pz) / l, 3.4); this.blesser(a, P[2] * k * (a.camp ? .6 : 1), null, 0, 0); }); if (feu) this.allumerSol?.(px, pz, 4.2, 6); } });
  },
  majReseau(dt) {
    for (const c of this.traces || []) if (c.sale) this.refaire(c); this.traces = (this.traces || []).filter(c => c.pas.some(s => !s.mort)); this.tenirPortes(dt); for (const b of this.batis) if (b.tourDe && b.pret && !b.mort) this.servirTour(b, dt);
    if (this.projectiles?.length) this.projectiles = this.projectiles.filter(p => { p.t += dt; const t = Math.min(1, p.t / p.T), x = mel(p.a[0], p.b[0], t), z = mel(p.a[2], p.b[2], t), y = mel(p.a[1], p.b[1], t) + 4 * p.h * t * (1 - t); p.pos = [x, y, z]; if (p.feu) this.fx.braise(x, y, z, .6); if (t >= 1) { p.fini(x, z); return false; } return true; }); if (this.projectiles) this.fx.voler?.(this.projectiles);
    if (this.eauSale) { this.eauSale = false; this.irriguer(); }
  },
};
