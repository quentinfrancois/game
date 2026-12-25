// Ce que l'on trace du doigt : palissades, remparts, routes pavées et aqueducs. Et les tours qui les couronnent.
import * as THREE from '../lib/three.module.min.js';
import { sol, hauteur, bloque, obstacle, couvrir, decouvrir, cote, PONT, BX, BZ, surPont, TROIE, matBati, LX, LZ, hasard } from './monde.js';
import { PLANS, Bati, maille, colonne, aspis, trepied, amphore, garnir, CALC, CALC2, PIERRE, PIERRE2, TAILLE, MARBRE, BRIQUE, OCRE, BLANC, ROUGE, BLEU, NOIR, NOIR2, BOIS, BOISC, RONDIN, TUILE, FEU, OR, BRONZE, TERRE, TOILE, TOILE2 } from './bati.js';
import { statue, ONDE } from './modeles.js';
import { majPassages, pointLibre, poserPortes, routes, graines, chemin } from './bataille.js';
import { BOIT } from './polis.js';
import { BATIS } from './cite.js';

const mel = (a, b, t) => a + (b - a) * t, borne = (v, a, b) => v < a ? a : v > b ? b : v, S = Math.sin, C = Math.cos, TAU = Math.PI * 2, R = Math.random;

/* ce que l'on peut tracer : pas entre deux piliers, prix d'un pas */
export const TRACES = {
  palissade: { nom: 'Palissade', pas: 5.4, cout: { bois: 14 }, pv: 620, temps: 2.4, r: 2.7, role: 'Rapide à dresser autour d’un camp', mur: 1, h: 3.2, ch: 2.2, L: 1.35 },
  rempart: { nom: 'Rempart de pierre', pas: 6.4, cout: { pierre: 18 }, pv: 2100, temps: 5, r: 3.2, role: 'Solide, digne d’une grande cité', mur: 1, h: 4.6, ch: 4.6, L: 1.9 },
  route: { nom: 'Voie pavée', pas: 6, cout: { pierre: 4 }, pv: 1, temps: 1.2, r: 3, role: 'On y marche une fois et demie plus vite' },
  aqueduc: { nom: 'Grand aqueduc', pas: 8, cout: { pierre: 9 }, pv: 480, temps: 2.4, r: 2.2, role: 'De la prise d’eau à la citerne : l’eau n’y coule que s’il touche les deux', eau: 1 },
  canal: { nom: 'Petit aqueduc', pas: 5.2, cout: { pierre: 3 }, pv: 260, temps: 1.1, r: 1, role: 'De la citerne à tes bâtiments : ceux qu’il touche ne manquent plus d’eau', eau: 1 },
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

// entre deux piliers, une courbe douce qui passe par tous : plus d'angles cassés
export function courbe(P, i, ferme) {
  const n = P.length - 1, g = k => ferme ? P[((k % n) + n) % n] : k < 0 ? [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]] : k > n ? [2 * P[n][0] - P[n - 1][0], 2 * P[n][1] - P[n - 1][1]] : P[k], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), m1 = [(c[0] - a[0]) / 2, (c[1] - a[1]) / 2], m2 = [(d[0] - b[0]) / 2, (d[1] - b[1]) / 2], l = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
  const V = t => { const q = t * t, k = 6 * q - 6 * t, u = 3 * q - 4 * t + 1, w = 3 * q - 2 * t, x = k * (b[0] - c[0]) + u * m1[0] + w * m2[0], z = k * (b[1] - c[1]) + u * m1[1] + w * m2[1], h = Math.hypot(x, z) || 1; return [x / h, z / h]; };
  return { l, V, P: t => { const q = t * t, k = q * t, h0 = 2 * k - 3 * q + 1, h1 = k - 2 * q + t, h2 = 3 * q - 2 * k, h3 = k - q; return [h0 * b[0] + h1 * m1[0] + h2 * c[0] + h3 * m2[0], h0 * b[1] + h1 * m1[1] + h2 * c[1] + h3 * m2[1]]; }, N: t => { const [x, z] = V(t); return [z, -x]; } };
}
// un ruban de matière le long de la courbe, normales continues : la lumière glisse sans cassure
function ruban(B, F, t0, t1, u0, u1, a0, a1, b0, b1, col, m, fruit = 0, d0 = 0) {
  const A = F.P(t0), C_ = F.P(t1), na = F.N(t0), nc = F.N(t1), f = fruit * (u1 - u0) / 2, p = (q, n, u, y) => [q[0] + n[0] * u, y, q[1] + n[1] * u], L0 = d0 + t0 * F.l, L1 = d0 + t1 * F.l, na3 = [na[0], 0, na[1]], nc3 = [nc[0], 0, nc[1]], ne = n => [-n[0], 0, -n[2]], H = [0, 1, 0], D = [0, -1, 0];
  const q4 = (a, na, b, nb, c, nc, d, nd, ua, ub, v0, v1) => { const i = B.v(a, na, [ua, v0], col, m); B.v(b, nb, [ub, v0], col, m); B.v(c, nc, [ub, v1], col, m); B.v(d, nd, [ua, v1], col, m); B.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  q4(p(C_, nc, u1, b0), nc3, p(A, na, u1, a0), na3, p(A, na, u1 - f, a1), na3, p(C_, nc, u1 - f, b1), nc3, -L1, -L0, 0, a1 - a0); q4(p(A, na, u0, a0), ne(na3), p(C_, nc, u0, b0), ne(nc3), p(C_, nc, u0 + f, b1), ne(nc3), p(A, na, u0 + f, a1), ne(na3), L0, L1, 0, a1 - a0);
  q4(p(A, na, u0 + f, a1), H, p(C_, nc, u0 + f, b1), H, p(C_, nc, u1 - f, b1), H, p(A, na, u1 - f, a1), H, L0, L1, 0, u1 - u0); q4(p(A, na, u1, a0), D, p(C_, nc, u1, b0), D, p(C_, nc, u0, b0), D, p(A, na, u0, a0), D, L0, L1, 0, u1 - u0);
}
const tout = (F, K, f) => { for (let i = 0; i < K; i++) f(i / K, (i + 1) / K); };
const pans = {
  // pieux taillés, liens de corde, chemin de planches côté intérieur
  palissade(B, F, e, g, ya, yb) {
    const n = Math.max(4, Math.round(F.l / .52)), H = TRACES.palissade.h, Y = t => mel(ya, yb, t); let q = g; const A = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, [px, pz] = F.P(t), N = F.N(t), o = e * .10 * S(i * 2.1 + g), x = px + N[0] * o, z = pz + N[1] * o, y = sol(x, z), h = H + .25 * S(i * 2.7 + g) + .3 * (A() - .5), r = .22 + .06 * A(); B.repere(x, y - .7, z, A() * 6, .05 * (A() - .5), .06 * (A() - .5)).fut(0, 0, 0, r * 1.05, r * .92, h + .7, RONDIN, 1, 7, false).fut(0, h + .7, 0, r * .92, .02, .55, BOISC, 1, 7, false).fin(); }
    B.graine(); tout(F, 3, (s, t) => { for (const y of [.9, 2.35]) ruban(B, F, s, t, Math.min(e * -.36, e * -.24), Math.max(e * -.36, e * -.24), Y(s) + y, Y(s) + y + .18, Y(t) + y, Y(t) + y + .18, BOIS, 1); });
    const c0 = e > 0 ? -1.9 : .30, c1 = e > 0 ? -.30 : 1.9, k = TRACES.palissade.ch; B.graine(); tout(F, 3, (s, t) => ruban(B, F, s, t, c0, c1, Y(s) + k - .16, Y(s) + k, Y(t) + k - .16, Y(t) + k, BOISC, 1)); const m = Math.max(1, Math.round(F.l / 2.6)); for (let i = 0; i < m; i++) { const t = (i + .5) / m, [px, pz] = F.P(t), N = F.N(t), x = px - N[0] * e * 1.65, z = pz - N[1] * e * 1.65, y = sol(x, z); B.fut(x, y - .4, z, .12, .10, Y(t) + k - y + .3, RONDIN, 1, 6, false); }
    if (g % 3 === 0) { const [px, pz] = F.P(.5), N = F.N(.5), x = px + N[0] * e * .42, z = pz + N[1] * e * .42; aspis(B, x, sol(x, z) + 2.0, z, Math.atan2(N[0] * e, N[1] * e), .5, [BLEU, ROUGE, BRONZE, OR][(g / 3 | 0) % 4], 0); }
  },
  // grand appareil en fruit, briques, créneaux et chemin de ronde dallé
  rempart(B, F, e, g, ya, yb, d0) {
    const H = TRACES.rempart.ch, bas = Math.min(ya, yb, sol(...F.P(.5))) - 1.6, Y = t => mel(ya, yb, t), K = 4; let q = g; const A = () => (q = (q * 16807) % 2147483647) / 2147483647, R_ = (u0, u1, y0, y1, col, m, f = 0) => tout(F, K, (s, t) => ruban(B, F, s, t, u0, u1, y0 === null ? bas : Y(s) + y0, Y(s) + y1, y0 === null ? bas : Y(t) + y0, Y(t) + y1, col, m, f, d0));
    B.graine(); B.q = .74; R_(-1.75, 1.75, null, 2.3, CALC, 7, .12); B.q = 1; R_(-1.42, 1.42, 2.3, H, g % 4 ? BRIQUE : PIERRE2, g % 4 ? 9 : 0); R_(-1.52, 1.52, H - .02, H + .14, CALC2, 7);
    const o0 = e > 0 ? 1.02 : -1.46, o1 = e > 0 ? 1.46 : -1.02; R_(o0, o1, H + .14, H + .72, BRIQUE, 9); R_(e * 1.43 - .04, e * 1.43 + .04, H - .62, H - .34, ROUGE, 3);
    const n = Math.round(F.l / 1.42); for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = Y(t) + H + .72, u = A(), h = u < .12 ? .35 : .82, [px, pz] = F.P(t), N = F.N(t), [vx, vz] = F.V(t); B.repere(px + N[0] * e * 1.24, y, pz + N[1] * e * 1.24, Math.atan2(vx, vz)).boite(0, -.1, 0, .46, h + .1, .84, BRIQUE, 9); if (h > .5) B.boite(0, h, 0, .56, .12, .94, CALC2, 3); B.fin(); }
    R_(e > 0 ? -1.44 : 1.22, e > 0 ? -1.22 : 1.44, H + .14, H + .42, BRIQUE, 9);
  },
  // arches légères : on passe dessous, l'eau court au-dessus ; petit modèle dans la cité
  aqueduc(B, F, ha, hb, d0, pt) {
    const E = pt ? .52 : 1, K = pt ? 6 : 8, w = .62 * E, Y = t => mel(ha, hb, t), arc = t => { const u = Math.abs(t - .5) / .43; return u < 1 ? Y(t) - .62 * E - (1 - Math.sqrt(1 - u * u)) * 1.35 * E : Y(t) - 2.2 * E; }; B.graine(); tout(F, K, (s, t) => { ruban(B, F, s, t, -w, w, arc(s), Y(s) - .16 * E, arc(t), Y(t) - .16 * E, CALC2, 7, 0, d0); ruban(B, F, s, t, -w - .14 * E, w + .14 * E, Y(s) - .22 * E, Y(s) - .04 * E, Y(t) - .22 * E, Y(t) - .04 * E, CALC2, 3, 0, d0); for (const q of [-1, 1]) ruban(B, F, s, t, q > 0 ? w - .12 * E : -w - .10 * E, q > 0 ? w + .10 * E : -w + .12 * E, Y(s) - .04 * E, Y(s) + .30 * E, Y(t) - .04 * E, Y(t) + .30 * E, CALC2, 7, .3, d0); });
  },
};
// l'eau qui court dans le conduit, du côté de la source vers la cité
const FLOT = [.021, .30, .42];
const flot = (B, F, ha, hb, d0, sens, pt) => { const E = pt ? .52 : 1, w = .50 * E, Y = t => mel(ha, hb, t); for (let i = 0; i < 6; i++) { const [s, t] = sens > 0 ? [i / 6, (i + 1) / 6] : [1 - i / 6, 1 - (i + 1) / 6], A = F.P(s), C_ = F.P(t), na = F.N(s), nc = F.N(t), k = sens > 0 ? 1 : -1, l0 = d0 + i / 6 * F.l, l1 = d0 + (i + 1) / 6 * F.l, H = [0, 1, 0], y0 = Y(s) + .15 * E, y1 = Y(t) + .15 * E, j = B.v([A[0] - na[0] * w * k, y0, A[1] - na[1] * w * k], H, [l0, 0], FLOT, 5); B.v([C_[0] - nc[0] * w * k, y1, C_[1] - nc[1] * w * k], H, [l1, 0], FLOT, 5); B.v([C_[0] + nc[0] * w * k, y1, C_[1] + nc[1] * w * k], H, [l1, 1], FLOT, 5); B.v([A[0] + na[0] * w * k, y0, A[1] + na[1] * w * k], H, [l0, 1], FLOT, 5); B.i.push(j, j + 1, j + 2, j, j + 2, j + 3); } };
const cascade = (B, E, F, bout, h, pt, coule, cuve) => { // B : la pierre, E : l'eau
  const s = bout ? 1 : -1, [x, z] = F.P(bout), [a, b] = F.V(bout), ux = a * s, uz = b * s, e = pt ? .52 : 1, r = pt ? .46 : 1.2, L = cuve ? 3.0 : (pt ? .30 : .55) + r, X = x + ux * L, Z = z + uz * L, y = sol(X, Z), w = .44 * e, y1 = cuve ? cuve.y + 2.05 : y + (pt ? .62 : .62), h0 = h + .13 * e;
  if (!cuve) { if (pt) B.fut(X, y - .1, Z, r * .55, r, .5, TERRE, 3, 12).fut(X, y + .4, Z, r, r * .82, .28, TERRE, 3, 12, false).fut(X, y + .58, Z, r * .80, r * .80, .02, ONDE, 5, 12); else B.fut(X, y - .5, Z, r * 1.12, r * 1.08, .74, CALC2, 7, 18).fut(X, y + .24, Z, r, r * 1.04, .50, MARBRE, 3, 18, false).fut(X, y + .56, Z, r * .94, r * .94, .04, ONDE, 5, 18); }
  if (!coule) return; const n = 7, H = [0, 1, 0], P = k => { const t = k / n; return [x + ux * (L * t * (1.25 - .25 * t)), mel(h0, y1, t * t), z + uz * (L * t * (1.25 - .25 * t)), w * (1 - .35 * t)]; }; let l = 0; for (let k = 0; k < n; k++) { const p = P(k), q = P(k + 1), d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) * .8, N = [ux * .7, .7, uz * .7]; for (const f of [1, -1]) { const u = f * uz, v = -f * ux, j = E.v([p[0] - u * p[3], p[1], p[2] - v * p[3]], N, [l, 0], FLOT, 5); E.v([q[0] - u * q[3], q[1], q[2] - v * q[3]], N, [l + d, 0], FLOT, 5); E.v([q[0] + u * q[3], q[1], q[2] + v * q[3]], N, [l + d, 1], FLOT, 5); E.v([p[0] + u * p[3], p[1], p[2] + v * p[3]], N, [l, 1], FLOT, 5); E.i.push(j, j + 1, j + 2, j, j + 2, j + 3); } l += d; }
};
const pilier = (B, x, z, h, ry, pt) => { const y = sol(x, z); if (pt) { B.fut(x, y - .5, z, .40, .36, .8, CALC2, 7, 12).fut(x, y + .2, z, .27, .22, h - y - .75, CALC, 7, 12, false).fut(x, h - .62, z, .24, .40, .30, CALC2, 3, 12); return; } B.repere(x, 0, z, ry); B.q = .8; B.boite(0, y - 1, 0, 1.5, h - y + .3, 1.5, CALC, 7, .88); B.q = 1; B.boite(0, y - .3, 0, 2.0, .8, 2.0, CALC2, 7, .92).boite(0, h - 1.0, 0, 1.6, .26, 1.6, CALC2, 3).fin(); };
// un simple poteau, là où deux pans se rejoignent
const joint = { palissade(B, x, z, g) { const y = sol(x, z); B.fut(x, y - .8, z, .36, .32, 5.0, RONDIN, 1, 8, false).fut(x, y + 4.2, z, .34, .03, .6, BOISC, 1, 8, false).fut(x, y + 3.3, z, .37, .37, .3, [.45, .36, .22], 3, 8, false); }, rempart(B, x, z, g, ry) { const y = sol(x, z), H = TRACES.rempart.ch; B.q = .74; B.fut(x, y - 1.6, z, 2.35, 2.12, H + 1.5, CALC, 7, 22, false); B.q = 1; B.fut(x, y + H - .12, z, 2.25, 2.25, .28, CALC2, 7, 22); } };

/* ---------- les tours, plantées sur un pilier de l'enceinte ---------- */
const flanc = { // corps de tour : bois ou pierre
  bois(B, h, w = 3.4) { B.boite(0, -1.2, 0, w + .5, 2.5, w + .5, PIERRE2, 0, .92); for (const a of [-1, 1]) for (const b of [-1, 1]) B.fut(a * w * .42, .8, b * w * .42, .20, .16, h - .8, RONDIN, 1, 8); for (let k = 0; k < 4; k++) { B.repere(0, 0, 0, k * Math.PI / 2); for (let i = 0; i < 6; i++) B.boite((i - 2.5) * w * .15, 1.2, w * .43, w * .14, h * .52, .10, i % 2 ? BOIS : BOISC, 1); B.boite(0, h - 1.5, w * .43, w * .9, .13, .12, BOIS, 1); B.repere(0, h - 1.7, w * .43, 0, 0, k % 2 ? .7 : -.7).boite(0, -1.1, 0, .11, 2.2, .09, BOIS, 1).fin(); B.fin(); } B.boite(0, h, 0, w + .7, .22, w + .7, BOISC, 1); },
  pierre(B, h, w = 3.7) { B.q = .72; B.boite(0, -1.6, 0, w * 1.26, 4.2, w * 1.26, CALC, 7, .90); B.q = 1; B.boite(0, 2.6, 0, w * 1.10, .22, w * 1.10, CALC2, 3).boite(0, 2.8, 0, w, h - 2.8, w, BRIQUE, 9); for (let k = 0; k < 4; k++) { B.repere(0, 0, 0, k * Math.PI / 2); B.boite(0, h - .85, w / 2 + .01, w + .06, .46, .08, BLANC, 3); for (let i = 0; i < 6; i++) B.boite((i - 2.5) * w * .16, h - .80, w / 2 + .05, w * .08, .34, .06, i % 2 ? ROUGE : BLEU, 3); B.fenetre(0, 4.1, w / 2 + .04, .62, 1.2, 0, { g: 5, cadre: CALC2 }).fin(); } B.boite(0, h, 0, w + .7, .24, w + .7, CALC2, 7); },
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
  /* ----- le chemin se trouve tout seul ----- */
  // adoucit un chemin sans jamais mordre sur un obstacle ; les deux bouts restent en place
  adoucir(L, tours = 46, marge = 1.4) {
    let P = []; for (let i = 1; i < L.length; i++) { const l = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]), n = Math.max(1, Math.round(l / 1.6)); for (let k = 0; k < n; k++) P.push([mel(L[i - 1][0], L[i][0], k / n), mel(L[i - 1][1], L[i][1], k / n)]); } P.push([...L.at(-1)]);
    const gene = (x, z) => marge && (bloque(x, z) || bloque(x + marge, z) || bloque(x - marge, z) || bloque(x, z + marge) || bloque(x, z - marge)); for (let t = 0; t < tours; t++) for (let i = 1; i < P.length - 1; i++) { const x = P[i][0] + .55 * ((P[i - 1][0] + P[i + 1][0]) / 2 - P[i][0]), z = P[i][1] + .55 * ((P[i - 1][1] + P[i + 1][1]) / 2 - P[i][1]); if (!gene(x, z) || gene(...P[i])) P[i] = [x, z]; } return P;
  },
  passe(type, P) { const Q = this.piliers(type, P); for (let i = 1; i < Q.length; i++) if (this.bloquePas(type, Q[i - 1], Q[i])) return false; return true; },
  tracerEntre(type, a, b) {
    const T = TRACES[type], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; if (l < 1) return [a, b];
    if (T.eau) for (const e of [0, 6, -6, 12, -12, 20, -20, 30, -30, 42, -42]) { if (Math.abs(e) > l * .8) break; for (const k of [.5, .3, .7]) { const c = [a[0] + (b[0] - a[0]) * k - uz * e, a[1] + (b[1] - a[1]) * k + ux * e], P = [], n = Math.max(6, Math.round(l / 2)); for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; P.push([v * v * a[0] + 2 * u * v * c[0] + u * u * b[0], v * v * a[1] + 2 * u * v * c[1] + u * u * b[1]]); } if (this.passe(type, P)) return P; if (!e) break; } }
    const W = chemin(a[0], a[1], b[0], b[1], 1); if (!W.length) return [a, b]; const P = [a, ...W]; if (Math.hypot(P.at(-1)[0] - b[0], P.at(-1)[1] - b[1]) > 1) P.push(b); return this.adoucir(P);
  },
  // une voie neuve s'arrête où commence une voie ancienne
  rogner(P) { let i = 0, j = P.length - 1; while (i < j && surRoute(...P[i])) i++; while (j > i && surRoute(...P[j])) j--; return P.slice(Math.max(0, i - 1), j + 2); },
  // tout relier d'un geste : chaque bâtiment oublié rejoint le réseau par le plus court
  toutRelier(type) {
    const eau = type === 'canal', B = this.batis.filter(b => b.camp && b.pret && !b.mort && !b.trace && !b.tourDe && b.genre !== 'cheval'), R_ = []; let N, C;
    if (eau) { N = B.filter(b => BATIS[b.genre]?.cuve || b.genre === 'agora').map(b => ({ x: b.x, z: b.z, r: b.genre === 'donjon' ? 12 : b.r })); for (const c of this.traces) if (c.type === 'canal' && c.pas.some(s => s.pret && !s.mort)) for (const q of c.P) if (c.pas.some(s => s.eau)) N.push({ x: q[0], z: q[1], r: 0 }); C = B.filter(b => BOIT[b.genre] && !b.relie && N.some(n => Math.hypot(n.x - b.x, n.z - b.z) < 95)); }
    else { const d = this.devant(15); N = [{ x: d[0], z: d[1], r: 0 }]; for (const c of this.traces) if (c.type === 'route') for (const q of c.P) N.push({ x: q[0], z: q[1], r: 0 }); C = B.filter(b => b.genre !== 'donjon' && !['statue', 'jardin', 'fontaine', 'captage', 'dessalement'].includes(b.genre) && !this.desservi(b) && N.some(n => Math.hypot(n.x - b.x, n.z - b.z) < 95)); }
    let garde = 40; while (C.length && R_.length < 16 && garde--) { let m = 1e9, n = null, b = null; for (const q of C) for (const k of N) { const d = Math.hypot(k.x - q.x, k.z - q.z) - k.r - q.r; if (d < m) { m = d; n = k; b = q; } } C.splice(C.indexOf(b), 1); const l = Math.hypot(b.x - n.x, b.z - n.z) || 1, ux = (b.x - n.x) / l, uz = (b.z - n.z) / l, e = eau ? 1.6 : 2.6, p = n.r ? [n.x + ux * (n.r + 1), n.z + uz * (n.r + 1)] : [n.x, n.z], q = [b.x - ux * (b.r + e), b.z - uz * (b.r + e)]; let P = this.tracerEntre(type, p, q); if (type === 'route') P = this.rogner(P); const Q = this.piliers(type, P); if (Q.length < 2) continue; let ok = true; for (let i = 1; i < Q.length; i++) if (this.bloquePas(type, Q[i - 1], Q[i])) { ok = false; break; } if (!ok) continue; R_.push(Q); for (const k of Q.slice(1)) N.push({ x: k[0], z: k[1], r: 0 }); C = C.filter(c => !Q.some((k, i) => i && Math.hypot((k[0] + Q[i - 1][0]) / 2 - c.x, (k[1] + Q[i - 1][1]) / 2 - c.z) < c.r + (eau ? 3 : 2.2))); }
    return R_;
  },
  desservi(b) { for (let k = 0; k < 16; k++) for (const q of [b.r, b.r + 3]) if (surRoute(b.x + Math.cos(k * .3927) * q, b.z + Math.sin(k * .3927) * q)) return true; return false; },
  // une enceinte tout autour des bâtiments d'une cité
  ceinturer(type, x, z) {
    const c = this.citeDe(x, z) || this.cites.reduce((m, q) => Math.hypot(q.x - x, q.z - z) < Math.hypot(m.x - x, m.z - z) ? q : m), B = this.batis.filter(b => b.camp && !b.trace && !b.tourDe && this.citeDe(b.x, b.z) === c); if (!B.length) return []; const cx = B.reduce((s, b) => s + b.x, 0) / B.length, cz = B.reduce((s, b) => s + b.z, 0) / B.length, n = 72, H = []; for (let k = 0; k < n; k++) { const a = k / n * TAU, u = S(a), v = C(a); let m = 16; for (const b of B) { const dx = b.x - cx, dz = b.z - cz, d = Math.hypot(dx, dz), al = d > 1 ? Math.abs(Math.atan2(S(Math.atan2(dx, dz) - a), C(Math.atan2(dx, dz) - a))) : 0; if (al < 1.1) m = Math.max(m, (d + b.r + 8) * (1 - .42 * al * al)); } H.push(m); }
    for (let t = 0; t < 5; t++) for (let k = 0; k < n; k++) H[k] = Math.max(H[k] - 1.2, (H[(k + n - 1) % n] + 2 * H[k] + H[(k + 1) % n]) / 4); const P = H.map((h, k) => { const a = k / n * TAU, u = S(a), v = C(a), T = TRACES[type]; for (const e of [0, 2.5, 5, 8, 11, 14, -2.5, -5, -8, -12, -17, -22, -28]) { const p = [cx + u * (h + e), cz + v * (h + e)], q = [p[0] + v * 3, p[1] - u * 3]; if (!this.bloquePas(type, p, q)) return p; } return null; }).filter(Boolean); if (P.length < 12) return []; P.push([...P[0]]); return P;
  },
  // du doigt aux piliers : on lisse, on espace, on accroche aux murs voisins
  piliers(type, L) {
    const T = TRACES[type]; if (L.length < 2) return []; let P = L.map(p => [...p]); for (let n = 0; n < (T.mur ? 2 : 4); n++) P = P.map((p, i) => i && i < P.length - 1 ? [(P[i - 1][0] + p[0] * 2 + P[i + 1][0]) / 4, (P[i - 1][1] + p[1] * 2 + P[i + 1][1]) / 4] : p);
    const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const tot = cum[cum.length - 1]; if (tot < T.pas * .55) return []; const acc = p => { if (!T.mur && !T.eau) return p; let m = T.mur ? T.pas * .72 : 3.2, r = null; for (const c of this.traces || []) if (T.mur ? TRACES[c.type].mur : c.type === type) for (const q of c.P) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < m) { m = d; r = q; } } return r ? [...r] : p; };
    const n = Math.max(1, Math.round(tot / T.pas)), Q = []; for (let k = 0, i = 0; k <= n; k++) { const d = tot * k / n; while (i < P.length - 2 && cum[i + 1] < d) i++; const t = borne((d - cum[i]) / ((cum[i + 1] - cum[i]) || 1), 0, 1); Q.push([mel(P[i][0], P[i + 1][0], t), mel(P[i][1], P[i + 1][1], t)]); } Q[0] = acc(Q[0]); Q[n] = acc(Q[n]); if (T.mur && n > 4 && Math.hypot(Q[0][0] - Q[n][0], Q[0][1] - Q[n][1]) < T.pas * .9) Q[n] = [...Q[0]]; return Q;
  },
  // un pas du tracé est-il possible ?
  bloquePas(type, a, b) {
    const T = TRACES[type], n = 5; for (let i = 0; i <= n; i++) { const x = mel(a[0], b[0], i / n), z = mel(a[1], b[1], i / n), h = sol(x, z); if (Math.abs(x) > BX || z < -BZ + 4) return 'Hors du territoire'; if (Math.hypot(x - TROIE.x, z - TROIE.z) < TROIE.r + (this.grec ? 16 : 3)) return this.grec ? 'Trop près de Troie' : 'Trop près des murs'; if (!T.eau && h < .35 && !(type === 'route' && Math.hypot(x - PONT.x, z - PONT.z) < 24 && hauteur(x, z) > h + .2)) return 'Pas dans l’eau'; for (const c of this.batis) { if (c.trace || !c.camp && c.genre !== 'hutte' && c.genre !== 'tour') continue; if (Math.hypot(c.x - x, c.z - z) < c.r * (type === 'canal' ? .78 : T.eau ? .55 : type === 'route' ? .62 : .86) + (T.mur ? 1.2 : 0)) { if (T.eau || type === 'route') { if (i > 0 && i < n) return 'Un bâtiment gêne'; } else if (!c.tourDe) return 'Un bâtiment gêne'; } } for (const m of [...this.M.mines, ...this.M.carrieres]) if (Math.hypot(m.x - x, m.z - z) < 6) return 'Un gisement gêne'; for (const m of this.moulins) if (Math.hypot(m.x - x, m.z - z) < 7) return 'Le sanctuaire gêne'; }
    if (T.mur && Math.abs(sol(...a) - sol(...b)) > 4.2) return 'Trop en pente'; return '';
  },
  prixTrace(type, Q) { const n = Math.max(0, Q.length - 1), c = {}; for (const k in TRACES[type].cout) c[k] = TRACES[type].cout[k] * n; return c; },
  poserTrace(type, Q, gratuit) {
    const T = TRACES[type], n = Q.length - 1; if (n < 1) return null; if (!gratuit) { if (this.manque(this.prixTrace(type, Q))) return null; this.payer(this.prixTrace(type, Q)); }
    const c = { type, P: Q, id: numero++, pas: [], m: null }; (this.traces ??= []).push(c); if (T.eau) c.H = this.niveaux(Q, type === 'canal' ? .72 : 1); c.ferme = Math.hypot(Q[0][0] - Q[n][0], Q[0][1] - Q[n][1]) < .1; c.F = []; c.D = [0]; for (let i = 0; i < n; i++) { c.F.push(courbe(Q, i, c.ferme)); c.D.push(c.D[i] + c.F[i].l); } const cx = Q.reduce((s, p) => s + p[0], 0) / Q.length, cz = Q.reduce((s, p) => s + p[1], 0) / Q.length, ferme = Math.hypot(Q[0][0] - Q[n][0], Q[0][1] - Q[n][1]) < .1; let g = [this.donjon.x, this.donjon.z], md = 1e9; if (ferme) g = [cx, cz]; else for (const k of this.cites || []) { const d = Math.hypot(k.x - cx, k.z - cz); if (d < md) { md = d; g = [k.x, k.z]; } } c.centre = g; c.ferme = ferme;
    for (let i = 0; i < n; i++) this.dresserPas(c, i, gratuit);
    if (gratuit) { for (const s of c.pas) this.finirPas(s, true); this.refaire(c); } return c;
  },
  dresserPas(c, i, gratuit) {
    const T = TRACES[c.type], type = c.type, g = c.centre, a = c.P[i], b = c.P[i + 1], [x, z] = c.F[i].P(.5), D = droite(a, b), e = (x - g[0]) * D.nx + (z - g[1]) * D.nz > 0 ? 1 : -1; for (const q of this.arbresSous(x, z, D.l * .6 + 1)) if (!T.eau || Math.hypot(q.x - x, q.z - z) < 3) this.abattre(q, true);
      const s = { genre: type, trace: c, k: i, nom: T.nom, camp: 1, x, z, r: T.r, pv: gratuit ? T.pv : T.pv * .1, max: T.pv, h: T.h || 3, avance: gratuit ? 1 : 0, pret: !!gratuit, file: [], ry: D.ry, e, l: D.l, occ: [], y: sol(x, z), a, b }; c.pas[i] = s; this.batis.push(s); if (!gratuit) { const B = new Bati(); if (type === 'route') { for (let q = 0; q < 3; q++) { const u = (q + .5) / 3; B.repere(mel(a[0], b[0], u), sol(mel(a[0], b[0], u), mel(a[1], b[1], u)), mel(a[1], b[1], u), q).boite(1.2, -.1, 0, .5, .3, .4, CALC2, 7).fin(); } } else for (const p of i ? [b] : [a, b]) B.fut(p[0], sol(...p) - .3, p[1], .10, .08, 1.7, BOISC, 1, 6).boite(p[0], sol(...p) + 1.1, p[1], .5, .3, .06, ROUGE, 3); B.libre(q => q); s.piquet = maille(B); s.piquet.castShadow = false; this.sc.add(s.piquet); } return s;
  },
  // relever d'un coup tous les pans tombés
  breches(c) { return c.pas.filter(s => s.mort); },
  prixBreches(c) { const n = this.breches(c).length, p = {}; for (const k in TRACES[c.type].cout) p[k] = TRACES[c.type].cout[k] * n; return p; },
  relever(c) { const L = this.breches(c), p = this.prixBreches(c); if (!L.length || this.manque(p)) return null; this.payer(p); return L.map(s => this.dresserPas(c, s.k)); },
  // l'eau descend doucement : on lisse la hauteur des piliers
  niveaux(Q, e = 1) { let H = Q.map(p => Math.max(sol(...p), -.4) + 3.4 * e); for (let k = 0; k < 6; k++) H = H.map((h, i) => Math.max(sol(...Q[i]) + 2.5 * e, i && i < H.length - 1 ? (H[i - 1] + h * 2 + H[i + 1]) / 4 : h)); return H; },
  finirPas(s, muet) {
    s.pret = true; s.avance = 1; if (s.piquet) { this.sc.remove(s.piquet); s.piquet.geometry.dispose(); s.piquet = null; } const T = TRACES[s.genre], D = droite(s.a, s.b);
    if (s.genre === 'route') { const n = Math.ceil(D.l), Fc = s.trace.F[s.k]; for (let i = 0; i <= n; i++) { const [cx, cz] = Fc.P(i / n), x = Math.round(cx), z = Math.round(cz); for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) if (u * u + v * v < 6) { PAVE[(z + v + LZ) * (LX * 2 + 1) + x + u + LX] = 1; routes.noter(x + u, z + v); } } for (let i = 0; i < 4; i++) this.M.paver(Fc.P(i / 4), Fc.P((i + 1) / 4), 2.15); this.batis = this.batis.filter(q => q !== s); }
    else if (s.genre === 'aqueduc') { for (const p of [s.a, s.b]) { s.occ.push([p[0], p[1], .7]); obstacle(p[0], p[1], .7, 1); } this.eauSale = true; majPassages(s.x, s.z, 7); }
    else if (s.genre === 'canal') this.eauSale = true;
    else { const n = Math.ceil(D.l / .9); for (let i = 0; i <= n; i++) { const o = [...s.trace.F[s.k].P(i / n), T.L]; s.occ.push(o); obstacle(...o, 1); } s.couv = [[s.x, s.z]]; couvrir(s.x, s.z, D.l * .42, s.y + T.h + .4); majPassages(s.x, s.z, 8); this.pousser(s); }
    if (!muet) { s.trace.sale = true; if (s.trace.pas.every(q => q.pret || q.mort)) { this.son.jouer('pret', s.x, s.z); this.dire('info', T.nom + (s.genre === 'route' ? ' : achevée.' : ' : terminé' + (s.genre === 'palissade' ? 'e' : '') + '.')); } }
  },
  // personne ne reste coincé dans un mur neuf
  pousser(s) { for (const u of this.bats) for (const a of u.membres) if (!a.sur && Math.hypot(a.x - s.x, a.z - s.z) < 7 && bloque(a.x, a.z)) { const [p, q] = pointLibre(a.x, a.z); a.x = p; a.z = q; if (u.membres.length === 1) { u.x = p; u.z = q; } } },
  // redessine toute une enceinte d'un seul tenant
  refaire(c) {
    c.sale = false; for (const k of ['m', 'mE']) if (c[k]) { if (k === 'm') this.M.detacher(c.m); this.sc.remove(c[k]); c[k].geometry.dispose(); c[k] = null; } const L = c.pas.filter(s => s.pret && !s.mort && !s.porte_), T = TRACES[c.type], pt = c.type === 'canal'; const B = new Bati(), bords = []; if (!L.length) { this.rondesDe(c); return; }
    if (c.type === 'route') return;
    for (const s of L) { const Fc = c.F[s.k], gr = c.id * 31 + s.k * 7 + 5; if (T.eau) pans.aqueduc(B, Fc, c.H[s.k], c.H[s.k + 1], c.D[s.k], pt); else { pans[c.type](B, Fc, s.e, gr, sol(...s.a), sol(...s.b), c.D[s.k]); const w = c.type === 'rempart' ? 1.72 : .3; for (let i = 0; i < 3; i++) for (const q of [-1, 1]) { const p = [i / 3, (i + 1) / 3].map(t => { const [x, z] = Fc.P(t), N = Fc.N(t); return [x + N[0] * q * w, z + N[1] * q * w]; }), o = q > 0 ? [p[1], p[0]] : p, N = Fc.N((i + .5) / 3); bords.push([...o[0], ...o[1], N[0] * q, N[1] * q, c.type === 'rempart' ? 7 : 1, s.y]); } } }
    const vu = new Set(), nT = c.P.length - 1; for (const s of L) for (const [i, p] of [[s.k, s.a], [s.k + 1, s.b]]) { const cle = Math.round(p[0] * 4) + ',' + Math.round(p[1] * 4); if (vu.has(cle)) continue; vu.add(cle); if (T.eau) pilier(B, p[0], p[1], c.H[i], s.ry, pt); else if (!this.batis.some(b => b.tourDe && Math.hypot(b.x - p[0], b.z - p[1]) < 1.2)) { if (c.type === 'rempart') { const a = c.pas[(i - 1 + nT) % nT], z = c.pas[i % nT], bout = !c.ferme && (i === 0 || i === nT) || !a || !z || a.mort || z.mort || a.porte_ || z.porte_ || !a.pret || !z.pret, ang = bout ? 9 : Math.abs(Math.atan2(S(a.ry - z.ry), C(a.ry - z.ry))); if (!bout && ang < .42 && i % 4) continue; } joint[c.type](B, p[0], p[1], c.id + i, s.ry); } }
    const bouts = []; if (T.eau) for (const k of [0, 1]) { const s = k ? c.pas[nT - 1] : c.pas[0]; if (!s?.pret || s.mort) continue; const p = k ? s.b : s.a; if (this.traces.some(q => q !== c && TRACES[q.type].eau && q.pas.some(u => u.pret && !u.mort) && q.P.some(o => Math.hypot(o[0] - p[0], o[1] - p[1]) < 1.2))) continue; const b = this.batis.find(q => q.camp && q.pret && !q.mort && !q.trace && !q.tourDe && Math.hypot(q.x - p[0], q.z - p[1]) < (q.genre === 'donjon' ? 15 : q.r + 3.4)); if (!b || BATIS[b.genre]?.debit) continue; bouts.push([s, k, b.genre === 'citerne' ? b : null]); }
    if (T.eau) for (const [s, k, q] of bouts) cascade(B, null, c.F[s.k], k, c.H[s.k + k], pt, false, q);
    if (T.eau && L.some(s => s.eau)) { const E = new Bati(), se = c.sens || 1; for (const s of se > 0 ? L : [...L].reverse()) if (s.eau) flot(E, c.F[s.k], c.H[s.k], c.H[s.k + 1], se > 0 ? c.D[s.k] : c.D[nT] - c.D[s.k + 1], se, pt); for (const [s, k, q] of bouts) if (s.eau && k === (se > 0 ? 1 : 0)) cascade(new Bati(), E, c.F[s.k], k, c.H[s.k + k], pt, true, q); const g = E.geo(); g.userData.bords = []; c.mE = new THREE.Mesh(g, matBati); c.mE.receiveShadow = true; c.nE = g.index.count; if (c.plein !== undefined && c.plein < 1) g.setDrawRange(0, Math.floor(c.nE * c.plein / 6) * 6); this.sc.add(c.mE); }
    if (T.mur) for (const s of L) if (s.k % 3 === 1 || L.length < 3) this.echelleDe(B, s, c); const g = B.geo(); g.userData.bords = bords; c.m = new THREE.Mesh(g, matBati); c.m.castShadow = c.m.receiveShadow = true; this.sc.add(c.m); this.M.fixer(c.m); this.rondesDe(c);
  },
  // l'échelle, côté cité
  echelleDe(B, s, c) { const D = droite(s.a, s.b), T = TRACES[c.type], w = c.type === 'rempart' ? 1.5 : 1.95, x = s.x - D.nx * s.e * w, z = s.z - D.nz * s.e * w, u = s.x - D.nx * s.e * (w + 1.1), v = s.z - D.nz * s.e * (w + 1.1), y0 = sol(u, v), y1 = (sol(...s.a) + sol(...s.b)) / 2 + T.ch, L = Math.hypot(1.1, y1 + .7 - y0), an = Math.atan2(1.1, y1 + .7 - y0); B.repere(u, y0, v, Math.atan2(D.nx * s.e, D.nz * s.e), an); for (const q of [-1, 1]) B.boite(q * .30, 0, 0, .09, L, .09, BOIS, 1); const n = Math.round(L / .42); for (let i = 1; i < n; i++) B.boite(0, i * L / n, 0, .58, .06, .06, BOISC, 1); B.fin(); s.pied = [s.x - D.nx * s.e * (w + 2.2), s.z - D.nz * s.e * (w + 2.2)]; s.haut_ = [x, z, y1]; },
  // les chemins de ronde : un par suite de pans debout
  rondesDe(c) {
    if (!TRACES[c.type].mur) return; for (const ro of c.rondes || []) this.fermerRonde(ro); c.rondes = []; const T = TRACES[c.type]; let P = [], M = []; const clore = () => { if (P.length > 1 && M.length) { const ro = this.ajouterRonde(P, M, null); ro.total = 1e9; ro.trace = c; c.rondes.push(ro); } P = []; M = []; };
    for (const s of c.pas) { if (!s.pret || s.mort || s.porte_) { clore(); continue; } const D = droite(s.a, s.b), Fc = c.F[s.k], n = Math.max(2, Math.round(D.l / 1.7)), ya = sol(...s.a) + T.ch, yb = sol(...s.b) + T.ch, dc = c.type === 'rempart' ? .35 : -.95; for (let i = 0; i < n; i++) { const t = (i + .5) / n, [x, z] = Fc.P(t), N = Fc.N(t); P.push([x + N[0] * s.e * dc, z + N[1] * s.e * dc, mel(ya, yb, t) + .1, N[0] * s.e, N[1] * s.e, 1, P.length]); } if (s.pied && (s.k % 3 === 1 || c.pas.length < 3)) M.push([[s.pied[0], s.pied[1], null], [s.haut_[0] - D.nx * s.e * .5, s.haut_[1] - D.nz * s.e * .5, hauteur(...s.pied) + .4], [s.haut_[0], s.haut_[1], s.haut_[2]]]); } clore();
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
    // l'eau neuve avance dans le conduit, de la source vers la cité
    for (const c of this.traces) if (c.plein < 1) { c.plein = Math.min(1, c.plein + dt * 26 / Math.max(20, c.D.at(-1))); if (c.mE) c.mE.geometry.setDrawRange(0, Math.floor(c.nE * c.plein / 6) * 6); }
    if (this.eauSale) { this.eauSale = false; this.irriguer(); }
  },
};
