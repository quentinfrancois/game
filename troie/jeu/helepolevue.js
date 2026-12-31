// L'hélépole, « la preneuse de villes » : la tour roulante de neuf étages que Démétrios mena contre Rhodes en 305 avant J.-C.
// Tout vient de Diodore (XX, 91) et de Plutarque (Démétrios, 21) : base carrée, quatre poutres d'angle qui se rapprochent en montant, neuf étages, huit roues pleines cerclées de fer,
// trois faces couvertes de plaques de fer clouées, des sabords fermés par des volets de peaux cousues et bourrées de laine, deux escaliers par étage (l'un monte, l'autre descend), des barres où poussent les hommes.
// La vraie mesurait environ quarante mètres ; celle-ci en fait vingt-huit, pour tenir sur le champ de bataille avec les autres géants.
import * as THREE from '../lib/three.module.min.js';
import { Bati, maille, aspis, BOIS, BOISC, BRONZE, BLEU, TERRE } from './bati.js';

const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v, mel = (a, b, t) => a + (b - a) * t;
export const SOL_H = 2.5, ETAGES = [3.3, 3.2, 3.05, 2.9, 2.75, 2.6, 2.5, 2.4, 2.3], HAUT_H = SOL_H + ETAGES.reduce((s, h) => s + h, 0), DEMI = 6.7, DEMI_H = 3.1, RAYON_R = 1.25;
export const base_ = ETAGES.map((_, k) => SOL_H + ETAGES.slice(0, k).reduce((s, h) => s + h, 0));
export const demi = y => mel(DEMI, DEMI_H, (y - SOL_H) / (HAUT_H - SOL_H)); // la demi-largeur à une hauteur donnée
const COLS = [9, 9, 9, 7, 7, 7, 5, 5, 5], PORTS = { 9: [1, 4, 7], 7: [1, 3, 5], 5: [1, 3] }, PENTE = Math.atan((DEMI - DEMI_H) / (HAUT_H - SOL_H));
export const LOURD = 3; // les trois premiers étages lancent des rochers, les autres des traits
const FER = [.17, .165, .16], CUIR = [.235, .128, .062], CUIR2 = [.12, .062, .03], CORDE = [.47, .35, .19], GRIS = [.40, .37, .31], VIEUX = [.40, .285, .17], SOMBRE = [.24, .155, .09];
// chaque sabord : son étage, sa place en x, en y (milieu) et en z, dans le repère de la tour (l'avant est vers +z)
export const SABORDS = ETAGES.flatMap((h, k) => { const N = COLS[k], y = base_[k] + h * .5, w = demi(y); return PORTS[N].map(c => ({ k, c, x: -w + 2 * w * (c + .5) / N, y, z: w, l: 2 * w / N, h: h / 3 })); });

// le fil du bois suit toujours la longueur de la pièce
class Charpente extends Bati {
  quad(a, b, c, d, col, m) { if (m !== 1) return super.quad(a, b, c, d, col, m); const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), i = this.p.length / 3; super.quad(a, b, c, d, col, m); if (l > h) for (let j = i * 2; j < this.u.length; j += 2) { const u = this.u[j]; this.u[j] = this.u[j + 1]; this.u[j + 1] = u; } return this; }
}
const poutre = (B, p, q, e, col, m = 1, f = e) => { const x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], L = Math.hypot(x, y, z); B.repere(...p, Math.atan2(x, z), Math.acos(borne(y / L, -1, 1))).boite(0, 0, 0, e, L, f, col, m).fin(); };
// un palintone : deux faisceaux de tendons, deux bras, un fût où glisse le projectile
function palintone(B, x, y, z, s, lourd) {
  B.repere(x, y, z).echelle(s); B.boite(0, 0, -.55, .16, .78, .16, SOMBRE, 1).boite(0, 0, .35, .16, .92, .16, SOMBRE, 1).boite(0, 0, -.1, .14, .10, 1.5, SOMBRE, 1); for (const d of [-1, 1]) B.repere(0, .62, .35, 0, 0, d * .62).boite(0, -.72, 0, .09, .72, .09, SOMBRE, 1).fin();
  B.repere(0, .92, 0, 0, -.10).boite(0, 0, -.35, .20, .15, 2.5, BOISC, 1).boite(0, .15, -.30, .09, .06, 2.2, BRONZE, 3).boite(0, -.02, .62, 1.26, .12, .22, BOIS, 1).boite(0, .58, .62, 1.26, .12, .22, BOIS, 1);
  for (const d of [-1, 1]) { B.boite(d * .23, .1, .62, .10, .48, .20, BOIS, 1).boite(d * .60, .1, .62, .10, .48, .20, BOIS, 1).fut(d * .42, .08, .62, .085, .085, .52, CORDE, 3, 7, false).fut(d * .42, -.09, .62, .12, .12, .07, BRONZE, 3, 8).fut(d * .42, .70, .62, .12, .12, .07, BRONZE, 3, 8); poutre(B, [d * .42, .34, .62], [d * 1.05, .34, .28], .075, BOISC); poutre(B, [d * 1.03, .34, .29], [0, .24, -.62], .025, CORDE, 3); }
  B.repere(0, .05, -1.45, 0, 0, -Math.PI / 2).fut(0, -.34, 0, .07, .07, .68, BOISC, 1, 7).fin(); if (lourd) B.fut(0, .20, -.38, .10, .19, .12, GRIS, 0, 8).fut(0, .32, -.38, .19, .09, .14, GRIS, 0, 8); else B.repere(0, .23, -.5, 0, Math.PI / 2).fut(0, 0, 0, .022, .022, 1.3, BOISC, 1, 5).fut(0, 1.3, 0, .05, .005, .20, FER, 3, 4).fin(); B.fin().fin().fin();
}
// le corps : châssis, charpente, planchers, escaliers, machines ; tout ce qui ne bouge pas
function corps() {
  const B = new Charpente(); B.vif = true; const D = DEMI;
  // le châssis : longerons, traverses, et les barres où l'on pousse
  for (const x of [-D + .12, -4.55, -2.3, 0, 2.3, 4.55, D - .12]) B.boite(x, 1.72, 0, .46, .52, D * 2 + .5, Math.abs(x) > 6 ? BOIS : SOMBRE, 1); for (const z of [-D, -4.4, -2.2, 0, 2.2, 4.4, D]) B.boite(0, 2.14, z, D * 2 + .5, .32, .42, Math.abs(z) > 6 ? BOIS : SOMBRE, 1);
  for (const x of [-5.6, 5.6]) for (const z of ROUES_Z) { B.repere(x - .95, RAYON_R, z, 0, 0, -Math.PI / 2).fut(0, 0, 0, .15, .15, 1.9, FER, 3, 8).fin(); for (const d of [-.72, .72]) B.boite(x + d, .98, z, .26, .95, .50, BOIS, 1).boite(x + d, 1.02, z, .30, .16, .56, FER, 3); }
  for (const x of [-5.0, -1.7, 1.7, 5.0]) B.boite(x, 1.80, -D - 1.6, .22, .24, 4.6, BOIS, 1); for (const z of BARRES) B.repere(-D + .5, 1.92, z, 0, 0, -Math.PI / 2).fut(0, 0, 0, .085, .085, D * 2 - 1, BOISC, 1, 8).fin();
  for (const x of [-3.4, 3.4]) for (const z of [-D + .5, D - .5]) B.fut(x, .30, z, .16, .16, 1.45, FER, 3, 9).fut(x, 1.38, z, .30, .30, .16, FER, 3, 12); // les pivots : ils la font tourner sur place
  for (const x of [-3.4, 3.4]) for (const z of [-D + .5, D - .5]) B.repere(x - .16, .36, z, 0, 0, -Math.PI / 2).fut(0, 0, 0, .36, .36, .32, FER, 3, 14).fin();
  // les quatre poutres d'angle, d'un seul tenant, et les montants
  const pt = (x, y, z) => { const w = demi(y); return [x * w, y, z * w]; }; 
  ETAGES.forEach((h, k) => {
    for (const x of [-.955, .955]) for (const z of [-.955, .955]) poutre(B, pt(x, base_[k] - (k ? .02 : .3), z), pt(x, base_[k] + h + (k > 7 ? .1 : 0), z), .52, BOIS); for (const x of [-.33, .33]) poutre(B, pt(x, base_[k], -.965), pt(x, base_[k] + h, -.965), .30, BOIS);
    const y = base_[k], w = demi(y) - .06, w1 = demi(y + h), N = COLS[k], pu = Math.min(1.55, w * .36), zp = -w + pu + .25; // le puits des escaliers, contre la face arrière
    // plancher : le grand devant, les paliers de l'arrière au milieu et aux deux bouts
    B.boite(0, y - .14, (w + zp) / 2, w * 2, .14, w - zp, VIEUX, 1); if (k) { B.boite(0, y - .14, (zp - w) / 2, 1.1, .14, zp + w, VIEUX, 1); for (const d of [-1, 1]) B.boite(d * (w - .42), y - .14, (zp - w) / 2, .84, .14, zp + w, VIEUX, 1); } else B.boite(0, y - .14, (zp - w) / 2, w * 2, .14, zp + w, VIEUX, 1);
    for (let i = -2; i <= 2; i++) B.boite(i * w * .42, y - .40, (w + zp) / 2, .20, .26, w - zp - .1, SOMBRE, 1); // solives
    B.boite(0, y - .40, -w + .02, w * 2, .40, .34, BOIS, 1).boite(0, y - .36, zp, w * 2, .30, .24, BOIS, 1); for (const d of [-1, 1]) B.boite(d * (w - .10), y - .36, 0, .26, .34, w * 2, BOIS, 1); B.boite(0, y - .36, w - .10, w * 2, .34, .26, BOIS, 1);
    // les deux escaliers : celui qui monte à gauche, celui qui descend à droite
    if (k < 8) for (const d of [-1, 1]) { const x0 = d * (w - .95), x1 = d * .5, n = 8, zc = (zp - w) / 2, l = pu * .72, y1 = y + h - .06; for (const e of [-1, 1]) poutre(B, [x0, y, zc + e * l / 2], [x1, y1, zc + e * l / 2], .09, BOIS, 1, .24); for (let i = 1; i < n; i++) B.boite(mel(x0, x1, i / n), mel(y, y1, i / n) - .02, zc, Math.max(.24, Math.abs(x1 - x0) / n * .86), .055, l, BOISC, 1); poutre(B, [x0, y + .92, zc - l / 2], [x1, y1 + .92, zc - l / 2], .05, BOISC); }
    // garde-corps et croix de Saint-André de la face arrière, ouverte pour hisser les munitions
    B.boite(0, y + .95, -w + .10 + .144 * .95, w * 1.94, .08, .08, BOISC, 1); for (const d of [-1, 1]) { const a = w * .33, b = w * .93, a1 = w1 * .33, b1 = w1 * .93; poutre(B, [d * a, y, -w + .10], [d * b1, y + h - .3, -w1 + .10], .13, BOIS, 1, .17); poutre(B, [d * b, y, -w + .16], [d * a1, y + h - .3, -w1 + .16], .13, BOIS, 1, .17); }
    // les murs : des planches sur trois côtés, percées de sabords à l'avant
    const m = (s, a, b, y0, y1_) => { const p = (u, yy) => { const v = demi(yy) - .02; return s === 0 ? [u * v, yy, v] : [s * v, yy, -s * u * v]; }; B.quad(p(a, y0), p(b, y0), p(b, y1_), p(a, y1_), SOMBRE, 1); }; m(1, -1, 1, y - .3, y + h - .3); m(-1, -1, 1, y - .3, y + h - .3);
    for (let c = 0; c < N; c++) { const a = c / N * 2 - 1, b = (c + 1) / N * 2 - 1; if (!PORTS[N].includes(c)) m(0, a, b, y, y + h); else { m(0, a, b, y, y + h / 3); m(0, a, b, y + h * 2 / 3, y + h); } }
    for (const s of SABORDS) if (s.k === k) { const l = s.l, H = s.h, e = .12; B.repere(s.x, s.y - H / 2, s.z + .144 * H / 2, 0, -PENTE); for (const d of [-1, 1]) B.boite(d * l / 2, -.06, .04, e, H + .12, .30, SOMBRE, 1); B.boite(0, -.10, .06, l + .2, .12, .36, BOIS, 1).boite(0, H - .02, .06, l + .2, .12, .34, BOIS, 1).fin(); palintone(B, s.x, y, s.z - 1.35 - (k < LOURD ? .25 : 0), k < LOURD ? 1.12 : k < 6 ? .92 : .78, k < LOURD);
      if (k < LOURD) for (let i = 0; i < 5; i++) B.fut(s.x + l * .62 + (i % 3 - 1) * .26, y + (i > 2 ? .22 : 0), s.z - 2.5 + (i % 2) * .28, .12, .17, .13, GRIS, 0, 7).fut(s.x + l * .62 + (i % 3 - 1) * .26, y + .13 + (i > 2 ? .22 : 0), s.z - 2.5 + (i % 2) * .28, .17, .08, .13, GRIS, 0, 7); else B.repere(s.x + l * .55, y, s.z - 2.2, 0, .12).fut(0, 0, 0, .17, .20, .62, CUIR, 3, 8); if (k >= LOURD) { for (let i = 0; i < 6; i++) B.fut(S(i * 1.05) * .10, .3, C(i * 1.05) * .10, .018, .018, .85, BOISC, 1, 4).fut(S(i * 1.05) * .10, 1.12, C(i * 1.05) * .10, .05, .03, .16, [.62, .55, .42], 3, 4); B.fin(); } }
    // l'eau des étages : c'est elle qui sauva la machine du feu des Rhodiens
    for (const d of [-1, 1]) B.fut(d * (w - .75), y, zp + .55, .22, .34, .46, TERRE, 3, 10).fut(d * (w - .75), y + .46, zp + .55, .34, .20, .26, TERRE, 3, 10, false).fut(d * (w - .75), y + .72, zp + .55, .20, .25, .08, TERRE, 3, 10, false);
  });
  // la terrasse : plancher, parapet et boucliers
  { const y = HAUT_H, w = DEMI_H; B.boite(0, y - .12, 0, w * 2 + .3, .18, w * 2 + .3, [.29, .20, .12], 1); for (const x of [-1.9, 0, 1.9]) B.boite(x, y + .05, .5, .20, .05, w * 2 - 1.3, SOMBRE, 1); B.boite(-w + 1.15, y + .06, -w + 1.0, 1.3, .06, 1.1, BOIS, 1).boite(-w + 1.15, y + .10, -w + 1.0, 1.05, .03, .85, [.03, .025, .02], 3); /* la trappe de l'escalier, et la réserve d'eau */ for (const [x, z] of [[w - .6, -w + .7], [w - .6, -w + 1.5], [w - 1.35, -w + .65]]) B.fut(x, y + .06, z, .22, .34, .46, TERRE, 3, 10).fut(x, y + .52, z, .34, .20, .26, TERRE, 3, 10, false).fut(x, y + .78, z, .20, .25, .08, TERRE, 3, 10, false); for (const d of [-1, 1]) B.boite(d * (w - .02), y, 0, .10, 1.05, w * 2, SOMBRE, 1).boite(d * (w - .02), y + 1.05, 0, .22, .10, w * 2 + .2, BOIS, 1); B.boite(0, y, w - .02, w * 2, 1.05, .10, SOMBRE, 1).boite(0, y + 1.05, w - .02, w * 2 + .2, .10, .22, BOIS, 1).boite(0, y + .95, -w + .05, w * 2, .09, .09, BOISC, 1); for (const x of [-w + .1, -1, 1, w - .1]) B.boite(x, y, -w + .05, .12, .98, .12, BOIS, 1);
    for (const x of [-2, 0, 2]) { aspis(B, x, y + .56, w + .16, 0, .50, BLEU, 0); aspis(B, w + .16, y + .56, x, Math.PI / 2, .50, BLEU, 0); aspis(B, -w - .16, y + .56, x, -Math.PI / 2, .50, BLEU, 0); } }
  return B;
}
export const ROUES_Z = [-4.95, -1.65, 1.65, 4.95], BARRES = [-DEMI - 1.1, -DEMI - 2.6];
// les plaques de fer, une par une : à mesure des coups, elles s'arrachent
function blindage() {
  const B = new Bati(), L = []; let g = 7; const al = () => (g = g * 16807 % 2147483647) / 2147483647;
  const face = (s, k) => { const h = ETAGES[k], y = base_[k], N = COLS[k], bas = k ? 0 : -.42; for (let r = 0; r < 3; r++) for (let c = 0; c < N; c++) {
    if (s === 0 && r === 1 && PORTS[N].includes(c)) continue; const y0 = y + h * r / 3 + (r ? 0 : bas), y1 = y + h * (r + 1) / 3, j = .012, e = .06 + al() * .05, t = (al() - .5) * .035, a = c / N * 2 - 1, b = (c + 1) / N * 2 - 1, i0 = B.i.length;
    const p = (u, yy, o) => { const v = demi(yy); return s === 0 ? [u * v, yy, v + o] : [s * (v + o), yy, -s * u * v]; }, A = p(a, y0, e + t), b_ = p(b, y0, e), c_ = p(b, y1, e - t), d = p(a, y1, e); const l = Math.hypot(b_[0] - A[0], b_[2] - A[2]), H = Math.hypot(d[1] - A[1], d[0] - A[0], d[2] - A[2]), sh = (P, u, v) => P.map((q, i) => q + (i === 1 ? v * j : s === 0 ? i === 0 ? u * j : 0 : i === 2 ? -s * u * j : 0)), Q = [sh(A, 1, 1), sh(b_, -1, 1), sh(c_, -1, -1), sh(d, 1, -1)];
    B.quad(...Q, [l / 8, H / 8, al()], 13); const R_ = [p(a, y0, 0), p(b, y0, 0), p(b, y1, 0), p(a, y1, 0)]; for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; B.quad(R_[i], R_[n], Q[n], Q[i], FER, 3); }
    L.push({ i0, n: B.i.length - i0, c: [0, 1, 2].map(i => (Q[0][i] + Q[2][i]) / 2), s, l, h: H, k }); } };
  for (let k = 0; k < 9; k++) for (const s of [0, 1, -1]) face(s, k); { const y = HAUT_H, w = DEMI_H; for (const s of [0, 1, -1]) for (let c = 0; c < 5; c++) { const a = (c / 5 * 2 - 1) * w, b = ((c + 1) / 5 * 2 - 1) * w, o = w + .06, q = (u, yy) => s === 0 ? [u, yy, o] : [s * o, yy, -s * u], i0 = B.i.length; B.quad(q(a + .01, y), q(b - .01, y), q(b - .01, y + 1.04), q(a + .01, y + 1.04), [(b - a) / 8, 1.04 / 8, al()], 13); L.push({ i0, n: B.i.length - i0, c: q((a + b) / 2, y + .5), s, l: b - a, h: 1.04, k: 9 }); } }
  return [B, L];
}
// un rang de volets : des peaux cousues, bourrées de laine, qui se lèvent toutes ensemble autour de leur charnière
function volets(k) {
  const B = new Charpente(), h = ETAGES[k] / 3; for (const s of SABORDS) if (s.k === k) { const l = s.l * .97, H = h * 1.06, nx = 8, ny = 6, f = (u, v) => { const bu = (1 - (2 * u - 1) ** 6) * (1 - (2 * v - 1) ** 6), pi = Math.abs(S(u * Math.PI * 4) * S(v * Math.PI * 3)); return [(u - .5) * l, -v * H, .10 + bu * (.12 + .085 * Math.pow(pi, .5))]; };
    B.repere(s.x, 0, 0); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = f(i / nx, (j + 1) / ny), b = f((i + 1) / nx, (j + 1) / ny), c = f((i + 1) / nx, j / ny), d = f(i / nx, j / ny), q = B.p.length / 3; B.quad(a, b, c, d, (Math.floor(i / 2) + Math.floor(j / 2)) & 1 ? CUIR : [.285, .165, .085], 3); lisser(B, q, f, [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]], nx, ny); }
    B.boite(0, -H, .05, l, H, .07, CUIR2, 3); for (let i = 1; i < 4; i++) B.boite(l * (i / 4 - .5), -H, .115, .025, H, .02, CUIR2, 3); for (let j = 1; j < 3; j++) B.boite(0, -H * j / 3, .115, l, .025, .02, CUIR2, 3); B.boite(0, -.06, .10, l + .10, .12, .14, BOIS, 1).boite(0, -H, .10, l + .06, .09, .12, BOIS, 1); for (const d of [-.36, .36]) B.boite(d * l, -.09, .12, .10, .18, .16, FER, 3); B.fin(); }
  return B;
}
const lisser = (B, q, f, I, nx, ny) => I.forEach(([i, j], n) => { const e = .01, u = i / nx, v = j / ny, a = f(u, v), b = f(u + e, v), c = f(u, v + e), x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], N = new THREE.Vector3(...y).cross(new THREE.Vector3(...x)).normalize(); B.n[(q + n) * 3] = N.x; B.n[(q + n) * 3 + 1] = N.y; B.n[(q + n) * 3 + 2] = N.z; });
// une roue pleine, l'essieu le long de x
function roue() {
  const B = new Bati(), r = RAYON_R, l = .82; B.vif = true; B.repere(-l / 2, 0, 0, 0, 0, -Math.PI / 2).fut(0, 0, 0, r - .09, r - .09, l, BOIS, 1, 30).fin().repere(l / 2, 0, 0, 0, 0, Math.PI / 2).fut(0, 0, 0, r - .09, r - .09, .01, BOIS, 1, 30).fin();
  B.repere(-l / 2 - .02, 0, 0, 0, 0, -Math.PI / 2).fut(0, 0, 0, r, r, l + .04, FER, 3, 30, false).fin(); for (const d of [-1, 1]) for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, b = (i + 1) / 30 * TAU, x = d * (l / 2 + .02), R1 = r - .12; B.quad([x, S(a) * R1, C(a) * R1], [x, S(b) * R1, C(b) * R1], [x, S(b) * r, C(b) * r], [x, S(a) * r, C(a) * r], FER, 3); }
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; for (const x of [-.24, .24]) B.repere(x, S(a) * r, C(a) * r, 0, Math.PI / 2 - a).fut(0, 0, 0, .055, .03, .04, FER, 3, 6).fin(); }
  for (const d of [-1, 1]) { const x = d * (l / 2 + .05); B.boite(x, -r * .82, .34, .10, r * 1.64, .17, BOISC, 1).boite(x, -r * .82, -.34, .10, r * 1.64, .17, BOISC, 1); for (let i = 0; i < 8; i++) for (const z of [-.34, .34]) B.boite(d * (l / 2 + .11), (i / 7 - .5) * r * 1.5 - .03, z, .03, .06, .06, FER, 3); B.repere(d * l / 2, 0, 0, 0, 0, -d * Math.PI / 2).fut(0, 0, 0, .30, .24, .20, FER, 3, 14).fut(0, .18, 0, .16, .12, .10, BRONZE, 3, 12).fin(); }
  return B;
}
const plaque = () => { const B = new Bati(), l = .68, h = .5, e = .05; for (const [z, s] of [[e, 1], [-e, -1]]) B.quad([-l * s, -h, z], [l * s, -h, z], [l * s, h, z], [-l * s, h, z], [l / 4, h / 4, .5], 13); return B.boite(0, -h, 0, l * 2, h * 2, .04, FER, 3); }; // une plaque seule, celle qui tombe
let PIECES = null;
export function pieces() { if (PIECES) return PIECES; const [bl, plaques] = blindage(); return PIECES = { corps: corps().geo(), blindage: bl.geo(), plaques, volets: ETAGES.map((_, k) => volets(k).geo()), roue: roue().geo(), plaque: plaque().geo() }; }

// la machine entière, prête à rouler : a.tourV porte tout
export class VueHelepole {
  constructor(sc, e = 1) {
    const P = pieces(), m = (g, ...p) => { const q = maille(g, ...p); q.userData.mobile = true; return q; }; this.sc = sc; this.e = e; this.g = m(P.corps.clone()); this.g.rotation.order = 'YXZ'; this.g.scale.setScalar(e); const bg = P.blindage.clone(); bg.setIndex(P.blindage.index.clone()); this.fer = m(bg); this.g.add(this.fer); this.reste = P.plaques.map((_, i) => i); this.parties = [];
    this.volets = P.volets.map((g, k) => { const q = m(g, 0, base_[k] + ETAGES[k] * 2 / 3 + .04, demi(base_[k] + ETAGES[k] * 2 / 3) + .04); q.rotation.x = q.r0 = -PENTE; q.castShadow = false; q.ouv = 0; this.g.add(q); return q; });
    this.roues = []; for (const x of [-5.6, 5.6]) for (const z of ROUES_Z) { const q = m(P.roue, x, RAYON_R, z); q.castShadow = false; q.cote = Math.sign(x); this.g.add(q); this.roues.push(q); } sc.add(this.g);
    this.lachees = Array.from({ length: 12 }, () => { const q = m(P.plaque); q.scale.setScalar(e); q.castShadow = false; q.visible = false; q.libre = true; sc.add(q); return q; });
  }
  // ce qui est déjà bâti, de 0 à 1 : la charpente d'abord, puis le fer
  montrer(k) { const n = pieces().corps.index.count, f = pieces().blindage.index.count, u = borne(k / .86, 0, 1), v = borne((k - .14) / .86, 0, 1); this.g.geometry.setDrawRange(0, k >= 1 ? Infinity : Math.floor(n * u / 3) * 3); this.fer.geometry.setDrawRange(0, k >= 1 ? Infinity : Math.floor(f * v / 3) * 3); this.volets.forEach((q, i) => { q.visible = v > (i + .9) / 9; }); this.roues.forEach((q, i) => { q.visible = k > .01 + i * .006; }); }
  // une plaque s'arrache : rend sa place et sa taille, dans le repère de la tour
  arracher(i) { const j = this.reste.splice(i, 1)[0], p = pieces().plaques[j]; if (!p) return null; (this.perdues ??= []).push(j); const I = this.fer.geometry.index; I.array.fill(0, p.i0, p.i0 + p.n); I.addUpdateRange(p.i0, p.n); I.needsUpdate = true; return p; }
  remettre() { const j = this.perdues?.pop(); if (j === undefined) return; const p = pieces().plaques[j], I = this.fer.geometry.index, M = pieces().blindage.index.array; for (let n = p.i0; n < p.i0 + p.n; n++) I.array[n] = M[n]; I.addUpdateRange(p.i0, p.n); I.needsUpdate = true; this.reste.push(j); }
  plaqueLibre() { return this.lachees.find(q => q.libre); }
  // tout ce qui tombera : les plaques encore clouées, la charpente, les volets, les roues
  formes() { this.g.updateMatrixWorld(true); const g = new THREE.BufferGeometry(), F = this.fer.geometry, I = F.index.array, L = []; for (const j of this.reste) { const p = pieces().plaques[j]; for (let n = p.i0; n < p.i0 + p.n; n++) L.push(I[n]); } for (const k in F.attributes) g.setAttribute(k, F.attributes[k]); g.setIndex(L); return [[pieces().corps, this.g.matrixWorld.clone()], [g, this.fer.matrixWorld.clone()], ...this.volets.map(q => [q.geometry, q.matrixWorld.clone()]), ...this.roues.map(q => [q.geometry, q.matrixWorld.clone()])]; }
  libererPlaques() { for (const q of this.lachees) this.sc.remove(q); }
  oter() { this.sc.remove(this.g); this.g.geometry.dispose(); this.fer.geometry.dispose(); this.libererPlaques(); }
}
