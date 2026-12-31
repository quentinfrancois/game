// Les chutes : un corps renversé devient un vrai corps. Quinze points pesants (tête, tronc, membres) reliés par les os,
// l'élan du coup, la pesanteur, le sol qui freine, les voisins qu'on entraîne. Puis l'homme se relève, du dos ou du ventre.
import * as THREE from '../lib/three.module.min.js';
import { hauteur, bloque, aLEau, nappe } from './monde.js';

const R = Math.random, borne = (v, a, b) => v < a ? a : v > b ? b : v, lisse = (t, a, b) => { t = borne((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const G = 11.5, PAS = 1 / 170, N = 15, NOS = 35, L12 = NOS * 12;
const TA = 0, CO = 1, TE = 2, EG = 3, CG = 4, MG = 5, ED = 6, CD = 7, MD = 8, HG = 9, GG = 10, PG = 11, HD = 12, GD = 13, PD = 14;
// os du squelette
const B = { bassin: 0, s1: 1, s2: 2, s3: 3, cou: 4, tete: 5, cl: 6, bl: 7, al: 8, ml: 9, cr: 10, br: 11, ar: 12, mr: 13, tl: 14, gl: 15, pl: 16, ol: 17, tr: 18, gr: 19, pr: 20, or: 21, arme: 22, ecu: 23, arc: 24 };
const POINT = [B.s2, B.cou, B.tete, B.bl, B.al, B.ml, B.br, B.ar, B.mr, B.tl, B.gl, B.pl, B.tr, B.gr, B.pr]; // l'os qui porte chaque point
const TENU = [[22, 13], [23, 8], [24, 9], [25, 9], [26, 9], [27, 13], [28, 13], [29, 13], [30, 3], [31, 3], [32, 13], [33, 3], [34, 13]]; // armes et fardeaux : qui les tient
const MASSE = [15, 13, 6, 8, 2.6, 1.8, 8, 2.6, 1.8, 11, 6, 3, 11, 6, 3], W = MASSE.map(m => 1 / m), MT = MASSE.reduce((a, b) => a + b);
const RAYON = [.12, .105, .115, .085, .05, .045, .085, .05, .045, .10, .065, .075, .10, .065, .075];

/* ---------- squelette au repos ---------- */
export const Os = { h: null, f: null, rig: null, libre: (x, z) => [x, z] };
// lignes libres au bas de la table des poses : une par corps qui tombe
export function preparerChutes(rig, D, clips, table, debut, n, repos) {
  const r = repos.map(v => new Float64Array(v)); r[B.tete][1] += .115; r[B.tete][2] += .02; const p = POINT.map(b => r[b]), d = (i, j) => Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1], p[i][2] - p[j][2]);
  const fixe = [[HG, HD], [HG, TA], [HD, TA], [TA, CO], [TA, EG], [TA, ED], [CO, EG], [CO, ED], [EG, ED], [CO, TE], [EG, CG], [CG, MG], [ED, CD], [CD, MD], [HG, GG], [GG, PG], [HD, GD], [GD, PD]].map(([i, j]) => [i, j, d(i, j)]);
  const bras = d(EG, CG) + d(CG, MG), jambe = d(HG, GG) + d(GG, PG), borneL = [[EG, HG, .74, 1.08], [ED, HD, .74, 1.08], [EG, HD, .78, 1.07], [ED, HG, .78, 1.07], [TE, EG, .82, 1.16], [TE, ED, .82, 1.16], [TE, TA, .86, 9]].map(([i, j, a, b]) => [i, j, d(i, j) * a, d(i, j) * b]);
  borneL.push([MG, EG, bras * .36, 9], [MD, ED, bras * .36, 9], [PG, HG, jambe * .42, 9], [PD, HD, jambe * .42, 9], [GG, GD, .17, .66], [PG, PD, .17, 1.15], [MG, TA, .22, 9], [MD, TA, .22, 9], [CG, TA, .22, 9], [CD, TA, .22, 9], [MG, TE, .2, 9], [MD, TE, .2, 9], [GG, TA, .30, 9], [GD, TA, .30, 9], [GG, CO, .40, 9], [GD, CO, .40, 9], [CG, CD, .30, 9]);
  const cad = (hg, hd, t) => cadre(hg, hd, t, new Float64Array(9)), m = [(p[HG][0] + p[HD][0]) / 2, (p[HG][1] + p[HD][1]) / 2, (p[HG][2] + p[HD][2]) / 2];
  Os[rig] = { D, table, debut, n, clips, r, p, fixe, borneL, libres: Array.from({ length: n }, (_, i) => debut + n - 1 - i), bas: cad(p[HG], p[HD], [p[TA][0] - m[0], p[TA][1] - m[1], p[TA][2] - m[2]]), haut: cad(p[EG], p[ED], [p[CO][0] - p[TA][0], p[CO][1] - p[TA][1], p[CO][2] - p[TA][2]]), arm: d(EG, CG), av: d(CG, MG), cu: d(HG, GG), mo: d(GG, PG) };
}
// repère d'un bloc du tronc : x vers la gauche du corps, y vers la tête, z vers l'avant (colonnes)
function cadre(g, d, y, o) {
  let ly = Math.hypot(y[0], y[1], y[2]) || 1; const a = y[0] / ly, b = y[1] / ly, c = y[2] / ly; let x = g[0] - d[0], u = g[1] - d[1], v = g[2] - d[2]; const k = x * a + u * b + v * c; x -= k * a; u -= k * b; v -= k * c; let l = Math.hypot(x, u, v); if (l < 1e-5) { x = 1; u = v = 0; l = 1; } x /= l; u /= l; v /= l;
  o[0] = x; o[1] = u; o[2] = v; o[3] = a; o[4] = b; o[5] = c; o[6] = u * c - v * b; o[7] = v * a - x * c; o[8] = x * b - u * a; return o;
}
const mulT = (A, C, o) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[j * 3 + i] = A[i] * C[j] + A[3 + i] * C[3 + j] + A[6 + i] * C[6 + j]; return o; }; // A · Cᵀ, matrices en colonnes
const mul = (A, C, o) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) o[j * 3 + i] = A[i] * C[j * 3] + A[3 + i] * C[j * 3 + 1] + A[6 + i] * C[j * 3 + 2]; return o; };
const ap = (M, x, y, z, o) => { o[0] = M[0] * x + M[3] * y + M[6] * z; o[1] = M[1] * x + M[4] * y + M[7] * z; o[2] = M[2] * x + M[5] * y + M[8] * z; return o; };
// la plus petite rotation qui mène a sur b (unitaires)
function versT(a, b, o) { const c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; let x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; if (c < -.9995) { const n = Math.abs(a[0]) < .8 ? [1, 0, 0] : [0, 1, 0]; x = a[1] * n[2] - a[2] * n[1]; y = a[2] * n[0] - a[0] * n[2]; z = a[0] * n[1] - a[1] * n[0]; const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l; o[0] = 2 * x * x - 1; o[1] = o[3] = 2 * x * y; o[2] = o[6] = 2 * x * z; o[4] = 2 * y * y - 1; o[5] = o[7] = 2 * y * z; o[8] = 2 * z * z - 1; return o; } const k = 1 / (1 + c); o[0] = x * x * k + c; o[1] = x * y * k + z; o[2] = x * z * k - y; o[3] = x * y * k - z; o[4] = y * y * k + c; o[5] = y * z * k + x; o[6] = x * z * k + y; o[7] = y * z * k - x; o[8] = z * z * k + c; return o; }
const melR = (A, C, k, o) => { // mélange de deux orientations proches, puis redressement
  for (let i = 0; i < 9; i++) o[i] = A[i] * (1 - k) + C[i] * k; let l = Math.hypot(o[3], o[4], o[5]) || 1; o[3] /= l; o[4] /= l; o[5] /= l; const d = o[0] * o[3] + o[1] * o[4] + o[2] * o[5]; o[0] -= d * o[3]; o[1] -= d * o[4]; o[2] -= d * o[5]; l = Math.hypot(o[0], o[1], o[2]) || 1; o[0] /= l; o[1] /= l; o[2] /= l; o[6] = o[1] * o[5] - o[2] * o[4]; o[7] = o[2] * o[3] - o[0] * o[5]; o[8] = o[0] * o[4] - o[1] * o[3]; return o; };
const M9 = () => new Float64Array(9), V3 = () => new Float64Array(3), dh = THREE.DataUtils.fromHalfFloat, vh = THREE.DataUtils.toHalfFloat;

/* ---------- lire une pose de la table ---------- */
const POSE = new Float64Array(L12);
function lirePose(O, f) { const i = Math.floor(f), t = f - i, a = i * L12, D = O.D; for (let k = 0; k < L12; k++) { const u = dh(D[a + k]); POSE[k] = t < .002 ? u : u + (dh(D[a + L12 + k]) - u) * t; } return POSE; }
function image(O, cl, ph) { const c = O.clips[cl]; return c ? c.start + (c.loop ? (ph - Math.floor(ph)) * c.n : borne(ph, 0, 1) * (c.n - 1)) : 0; }
const point = (P, b, r, o) => { const k = b * 12; o[0] = P[k] * r[0] + P[k + 1] * r[1] + P[k + 2] * r[2] + P[k + 3]; o[1] = P[k + 4] * r[0] + P[k + 5] * r[1] + P[k + 6] * r[2] + P[k + 7]; o[2] = P[k + 8] * r[0] + P[k + 9] * r[1] + P[k + 10] * r[2] + P[k + 11]; return o; };

/* ---------- un corps ---------- */
const t0 = V3(), t1 = V3(), t2 = V3(), t3 = V3(), t4 = V3(), E = new THREE.Euler(), M4 = new THREE.Matrix4();
class Corps {
  constructor(O, rig, ligne, a, ech, x, y, z, tang, roul) {
    this.O = O; this.rig = rig; this.ligne = ligne; this.a = a; this.e = ech; this.p = new Float64Array(N * 3); this.q = new Float64Array(N * 3); this.v = new Float64Array(N * 3); this.sol = new Uint8Array(N); this.bas = M9(); this.haut = M9(); this.rel = new Float64Array(TENU.length * 12); this.tarse = [.6, .6];
    this.cl = a.clB; this.ph = a.phB; this.mode = 0; this.mx = 0; this.t = 0; this.calme = 0; this.air = 0; this.vu = new Set([a]); this.sale = true; this.sonne = 0; this.cap = a.cap; this.x = x; this.y = y; this.z = z;
    const P = lirePose(O, image(O, this.cl, this.ph)); M4.makeRotationFromEuler(E.set(tang, a.cap, roul, 'YXZ')); const m = M4.elements;
    for (let i = 0; i < N; i++) { point(P, POINT[i], O.p[i], t0); for (let k = 0; k < 3; k++) this.p[i * 3 + k] = (m[k] * t0[0] + m[4 + k] * t0[1] + m[8 + k] * t0[2]) * ech + [x, y, z][k]; }
    // ce que l'homme tient reste dans sa main
    TENU.forEach(([o, h], n) => { const a = h * 12, b = o * 12, r = this.rel, k = n * 12; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) r[k + i * 4 + j] = P[a + i] * P[b + j] + P[a + 4 + i] * P[b + 4 + j] + P[a + 8 + i] * P[b + 8 + j]; const u = P[b + 3] - P[a + 3], v = P[b + 7] - P[a + 7], w = P[b + 11] - P[a + 11]; r[k + i * 4 + 3] = P[a + i] * u + P[a + 4 + i] * v + P[a + 8 + i] * w; } });
    this.terrain(); for (let i = 0; i < 14; i++) this.liens(1, true); this.q.set(this.p); this.centre();
  }
  centre() { let x = 0, y = 0, z = 0; const p = this.p; for (let i = 0; i < N; i++) { x += p[i * 3] * MASSE[i]; y += p[i * 3 + 1] * MASSE[i]; z += p[i * 3 + 2] * MASSE[i]; } this.cx = x / MT; this.cy = y / MT; this.cz = z / MT; return this; }
  terrain() { this.centre(); const x = this.cx, z = this.cz, h = this.eau ? -4 : hauteur(x, z); this.h0 = h; this.hx = x; this.hz = z; this.gx = this.eau ? 0 : borne((hauteur(x + .6, z) - hauteur(x - .6, z)) / 1.2, -.7, .7); this.gz = this.eau ? 0 : borne((hauteur(x, z + .6) - hauteur(x, z - .6)) / 1.2, -.7, .7); }
  // le coup : une vitesse, plus forte en haut ou en bas du corps, ce qui le fait basculer
  frapper(vx, vy, vz, bascule, vrille) {
    const p = this.p, v = this.v, cy = this.cy, e = this.e; for (let i = 0; i < N; i++) { const k = i * 3, l = i === CG || i === MG || i === CD || i === MD || i === PG || i === PD ? .55 : i === TE ? .75 : i === GG || i === GD ? .85 : 1.12, s = 1 + bascule * (p[k + 1] - cy) / (.9 * e); v[k] += vx * l * s + vrille * (p[k + 2] - this.cz); v[k + 2] += vz * l * s - vrille * (p[k] - this.cx); v[k + 1] += vy * (l * .5 + .5) - bascule * ((p[k] - this.cx) * vx + (p[k + 2] - this.cz) * vz) / (.9 * e); }
    this.calme = 0; this.dort = false; this.t = Math.min(this.t, .4);
  }
  // les os gardent leur longueur, les articulations leurs limites
  liens(tours) {
    const p = this.p, e = this.e, O = this.O; const pousse = (i, j, L, k) => { const a = i * 3, b = j * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-6, f = (l - L) / l / (W[i] + W[j]) * k, u = f * W[i], w = f * W[j]; p[a] += x * u; p[a + 1] += y * u; p[a + 2] += z * u; p[b] -= x * w; p[b + 1] -= y * w; p[b + 2] -= z * w; };
    for (let n = 0; n < tours; n++) {
      for (const [i, j, a, b] of O.borneL) { const x = p[j * 3] - p[i * 3], y = p[j * 3 + 1] - p[i * 3 + 1], z = p[j * 3 + 2] - p[i * 3 + 2], l = x * x + y * y + z * z; if (l < a * a * e * e) pousse(i, j, a * e, .35); else if (l > b * b * e * e) pousse(i, j, b * e, .35); }
      this.genoux(HG, GG, PG); this.genoux(HD, GD, PD);
      for (const [i, j, L] of O.fixe) pousse(i, j, L * e, 1);
    }
  }
  genoux(h, g, f) { // le genou ne plie que vers l'arrière ; la cuisse ne part pas trop loin derrière
    const p = this.p, H = h * 3, Q = g * 3, F = f * 3, X = this.lat_ ??= V3(); X[0] = p[HG * 3] - p[HD * 3]; X[1] = p[HG * 3 + 1] - p[HD * 3 + 1]; X[2] = p[HG * 3 + 2] - p[HD * 3 + 2]; const tx = p[Q] - p[H], ty = p[Q + 1] - p[H + 1], tz = p[Q + 2] - p[H + 2]; let nx = ty * X[2] - tz * X[1], ny = tz * X[0] - tx * X[2], nz = tx * X[1] - ty * X[0]; const l = Math.hypot(nx, ny, nz); if (l < 1e-6) return; nx /= l; ny /= l; nz /= l;
    const d = (p[F] - p[Q]) * nx + (p[F + 1] - p[Q + 1]) * ny + (p[F + 2] - p[Q + 2]) * nz, m = .02 * this.e; if (d > m) { const k = (d - m) * .5; p[F] -= nx * k; p[F + 1] -= ny * k; p[F + 2] -= nz * k; p[Q] += nx * k * .4; p[Q + 1] += ny * k * .4; p[Q + 2] += nz * k * .4; }
    const T = TA * 3, ux = p[T] - (p[HG * 3] + p[HD * 3]) / 2, uy = p[T + 1] - (p[HG * 3 + 1] + p[HD * 3 + 1]) / 2, uz = p[T + 2] - (p[HG * 3 + 2] + p[HD * 3 + 2]) / 2; let ax = X[1] * uz - X[2] * uy, ay = X[2] * ux - X[0] * uz, az = X[0] * uy - X[1] * ux; const q = Math.hypot(ax, ay, az); if (q < 1e-6) return; ax /= q; ay /= q; az /= q; const b = tx * ax + ty * ay + tz * az, n = -.16 * this.e; if (b < n) { const k = (n - b) * .3; p[Q] += ax * k; p[Q + 1] += ay * k; p[Q + 2] += az * k; p[F] += ax * k; p[F + 1] += ay * k; p[F + 2] += az * k; p[T] -= ax * k * .3; p[T + 1] -= ay * k * .3; p[T + 2] -= az * k * .3; }
  }
  // un instant de physique
  pas(h, jeu) {
    const p = this.p, q = this.q, v = this.v, e = this.e, S = this.sol; q.set(p); for (let i = 0; i < N * 3; i += 3) { v[i + 1] -= G * h; p[i] += v[i] * h; p[i + 1] += v[i + 1] * h; p[i + 2] += v[i + 2] * h; }
    this.liens(2); this.choc = 0; let c = 0;
    for (let i = 0; i < N; i++) { const k = i * 3, y = this.h0 + (p[k] - this.hx) * this.gx + (p[k + 2] - this.hz) * this.gz + RAYON[i] * e, d = y - p[k + 1]; S[i] = 0; if (d > 0 && !(d > 1.1 && this.dedans)) { S[i] = 1; c++; const vn = v[k + 1]; if (vn < this.choc) this.choc = vn; p[k + 1] = y; const dx = p[k] - q[k], dz = p[k + 2] - q[k + 2], l = Math.hypot(dx, dz), f = l > 1e-9 ? Math.min(1, .72 * Math.min(d, .06) / l + .012) : 0; p[k] -= dx * f; p[k + 2] -= dz * f; } }
    for (let i = 0; i < N * 3; i++) v[i] = (p[i] - q[i]) / h; for (let i = 0; i < N; i++) if (S[i] && v[i * 3 + 1] > .9) v[i * 3 + 1] = .9 + (v[i * 3 + 1] - .9) * .25; // le sol rend très peu
    this.nSol = c;
  }
  // un corps n'est pas une poupée molle : ses mouvements internes s'amortissent, et l'homme vivant se protège
  tonus(dt) {
    const p = this.p, v = this.v; let x = 0, y = 0, z = 0; for (let i = 0; i < N; i++) { x += v[i * 3] * MASSE[i]; y += v[i * 3 + 1] * MASSE[i]; z += v[i * 3 + 2] * MASSE[i]; } x /= MT; y /= MT; z /= MT; this.centre(); let lx = 0, ly = 0, lz = 0, a = 0, b = 0, c = 0, d = 0, f = 0, g = 0;
    for (let i = 0; i < N; i++) { const k = i * 3, m = MASSE[i], X = p[k] - this.cx, Y = p[k + 1] - this.cy, Z = p[k + 2] - this.cz, vx = v[k] - x, vy = v[k + 1] - y, vz = v[k + 2] - z; lx += m * (Y * vz - Z * vy); ly += m * (Z * vx - X * vz); lz += m * (X * vy - Y * vx); a += m * (Y * Y + Z * Z); b += m * (X * X + Z * Z); c += m * (X * X + Y * Y); d -= m * X * Y; f -= m * X * Z; g -= m * Y * Z; }
    const D = a * (b * c - g * g) - d * (d * c - g * f) + f * (d * g - b * f); let wx = 0, wy = 0, wz = 0; if (Math.abs(D) > 1e-6) { wx = (lx * (b * c - g * g) + ly * (f * g - d * c) + lz * (d * g - f * b)) / D; wy = (lx * (g * f - d * c) + ly * (a * c - f * f) + lz * (d * f - a * g)) / D; wz = (lx * (d * g - b * f) + ly * (f * d - a * g) + lz * (a * b - d * d)) / D; }
    const w = Math.hypot(wx, wy, wz), lim = w > 8.5 ? 8.5 / w : 1; wx *= lim; wy *= lim; wz *= lim; const k = 1 - Math.exp(-dt * (this.vie ? 6 : 3.6) * (this.nSol ? 1.5 : 1)), fr = this.nSol > 3 ? Math.exp(-dt * 1.6) : 1;
    for (let i = 0; i < N; i++) { const j = i * 3, X = p[j] - this.cx, Y = p[j + 1] - this.cy, Z = p[j + 2] - this.cz, rx = x + wy * Z - wz * Y, ry = y + wz * X - wx * Z, rz = z + wx * Y - wy * X; v[j] = (v[j] + (rx - v[j]) * k) * fr; v[j + 1] += (ry - v[j + 1]) * k; v[j + 2] = (v[j + 2] + (rz - v[j + 2]) * k) * fr; }
    this.vx = x; this.vy = y; this.vz = z; this.w = w; if (!this.vie || this.t > 1.6) return;
    this.cadres(); const s = this.e, bras = (o, n, m, g) => { const F = this.haut, O_ = o * 3, vise = (i, X, Y, Z, k) => { ap(F, X * g * s, Y * s, Z * s, t0); const j = i * 3; for (let u = 0; u < 3; u++) { const f = (p[O_ + u] + t0[u] - p[j + u]) * k * dt; v[j + u] += f; v[O_ + u] -= f * MASSE[i] / MASSE[o]; } }; vise(n, .17, -.12, .17, 26); vise(m, .08, .10, .36, 20); }; bras(EG, CG, MG, 1); bras(ED, CD, MD, -1);
    const jb = (h, n, m, g, a) => { const F = this.bas, O_ = h * 3, vise = (i, X, Y, Z, k) => { ap(F, X * g * s, Y * s, Z * s, t0); const j = i * 3; for (let u = 0; u < 3; u++) { const f = (p[O_ + u] + t0[u] - p[j + u]) * k * dt; v[j + u] += f; v[O_ + u] -= f * MASSE[i] / MASSE[h]; } }; vise(n, .08, -.34 + a * .08, .24 + a * .1, 16); vise(m, .06, -.72 + a * .16, .02, 12); }; jb(HG, GG, PG, 1, 0); jb(HD, GD, PD, -1, 1);
  }
  cadres() { const p = this.p, v = (i, o) => { o[0] = p[i * 3]; o[1] = p[i * 3 + 1]; o[2] = p[i * 3 + 2]; return o; }; v(HG, t1); v(HD, t2); v(TA, t3); for (let k = 0; k < 3; k++) t4[k] = t3[k] - (t1[k] + t2[k]) / 2; cadre(t1, t2, t4, this.bas); v(EG, t1); v(ED, t2); v(CO, t4); for (let k = 0; k < 3; k++) t4[k] -= t3[k]; cadre(t1, t2, t4, this.haut); }
}

/* ---------- du corps physique au squelette ---------- */
const RB = M9(), RH = M9(), r1 = M9(), r2 = M9(), r3 = M9(), r4 = M9(), r5 = M9(), rt = M9(), ru = M9(), LIG = new Float64Array(L12), PT = Array.from({ length: N }, V3);
function poserOs(c) {
  if (!c.sale) return; c.sale = false; const O = c.O, r = O.r, D = O.D, ie = 1 / c.e, C = Math.cos(c.cap), S = Math.sin(c.cap), p = c.p;
  for (let i = 0; i < N; i++) { const x = p[i * 3] - c.x, y = p[i * 3 + 1] - c.y, z = p[i * 3 + 2] - c.z; PT[i][0] = (x * C - z * S) * ie; PT[i][1] = y * ie; PT[i][2] = (x * S + z * C) * ie; } // repère de l'homme
  const sol = (x, z) => (c.h0 + (c.x + (x * C + z * S) * c.e - c.hx) * c.gx + (c.z + (z * C - x * S) * c.e - c.hz) * c.gz - c.y) * ie;
  const os = (b, M, x, y, z) => { const k = b * 12, q = r[b]; for (let i = 0; i < 3; i++) { LIG[k + i * 4] = M[i]; LIG[k + i * 4 + 1] = M[3 + i]; LIG[k + i * 4 + 2] = M[6 + i]; LIG[k + i * 4 + 3] = (i ? i > 1 ? z : y : x) - M[i] * q[0] - M[3 + i] * q[1] - M[6 + i] * q[2]; } };
  // tronc
  for (let k = 0; k < 3; k++) { t1[k] = (PT[HG][k] + PT[HD][k]) / 2; t4[k] = PT[TA][k] - t1[k]; } mulT(cadre(PT[HG], PT[HD], t4, rt), O.bas, RB); for (let k = 0; k < 3; k++) t4[k] = PT[CO][k] - PT[TA][k]; mulT(cadre(PT[EG], PT[ED], t4, rt), O.haut, RH);
  const ht = O.p, mx = (ht[HG][0] + ht[HD][0]) / 2, my = (ht[HG][1] + ht[HD][1]) / 2, mz = (ht[HG][2] + ht[HD][2]) / 2; ap(RB, r[0][0] - mx, r[0][1] - my, r[0][2] - mz, t0); const x0 = t1[0] + t0[0], y0 = t1[1] + t0[1], z0 = t1[2] + t0[2]; os(0, RB, x0, y0, z0);
  melR(RB, RH, .28, r1); ap(RB, r[1][0] - r[0][0], r[1][1] - r[0][1], r[1][2] - r[0][2], t0); os(1, r1, x0 + t0[0], y0 + t0[1], z0 + t0[2]); melR(RB, RH, .66, r2); os(2, r2, PT[TA][0], PT[TA][1], PT[TA][2]); ap(RH, r[3][0] - r[4][0], r[3][1] - r[4][1], r[3][2] - r[4][2], t0); os(3, RH, PT[CO][0] + t0[0], PT[CO][1] + t0[1], PT[CO][2] + t0[2]);
  for (const b of [B.cl, B.cr]) { ap(RH, r[b][0] - r[4][0], r[b][1] - r[4][1], r[b][2] - r[4][2], t0); os(b, RH, PT[CO][0] + t0[0], PT[CO][1] + t0[1], PT[CO][2] + t0[2]); }
  // tête et cou
  const dir = (a, b, o) => { let l = 0; for (let k = 0; k < 3; k++) { o[k] = PT[b][k] - PT[a][k]; l += o[k] * o[k]; } l = Math.sqrt(l) || 1; for (let k = 0; k < 3; k++) o[k] /= l; return o; }, dr = (a, b, o) => { let l = 0; for (let k = 0; k < 3; k++) { o[k] = O.p[b][k] - O.p[a][k]; l += o[k] * o[k]; } l = Math.sqrt(l) || 1; for (let k = 0; k < 3; k++) o[k] /= l; return o; };
  const suivre = (M, a, b, o) => { dr(a, b, t1); ap(M, t1[0], t1[1], t1[2], t2); dir(a, b, t3); return mul(versT(t2, t3, rt), M, o); }; suivre(RH, CO, TE, r3); melR(RH, r3, .5, r4); os(4, r4, PT[CO][0], PT[CO][1], PT[CO][2]); { const q = r[5], hx = O.p[TE]; ap(r3, 0, q[1] - .115 - hx[1], q[2] - .02 - hx[2], t0); const X = PT[TE][0] + t0[0], Y = PT[TE][1] + t0[1], Z = PT[TE][2] + t0[2], y = q[1], z = q[2]; q[1] -= .115; q[2] -= .02; os(5, r3, X, Y, Z); q[1] = y; q[2] = z; }
  // bras
  for (const [e, co, ma, b1, b2, b3] of [[EG, CG, MG, 7, 8, 9], [ED, CD, MD, 11, 12, 13]]) { suivre(RH, e, co, r1); os(b1, r1, ...PT[e]); suivre(r1, co, ma, r2); os(b2, r2, ...PT[co]); os(b3, r2, ...PT[ma]); }
  // jambes : le genou montre où regarde la cuisse
  let n = 0; for (const [h, g, f, b1, b2, b3, b4] of [[HG, GG, PG, 14, 15, 16, 17], [HD, GD, PD, 18, 19, 20, 21]]) {
    suivre(RB, h, g, r1); dir(h, g, t1); dir(g, f, t2); let d = t1[0] * t2[0] + t1[1] * t2[1] + t1[2] * t2[2], x = -(t2[0] - d * t1[0]), y = -(t2[1] - d * t1[1]), z = -(t2[2] - d * t1[2]); const l = Math.hypot(x, y, z), w = lisse(l, .12, .5); if (w > 0) { x /= l; y /= l; z /= l; const a = r1[6], b = r1[7], c_ = r1[8], q = a * x + b * y + c_ * z; if (q > -.2) { const X = b * z - c_ * y, Y = c_ * x - a * z, Z = a * y - b * x, sg = X * t1[0] + Y * t1[1] + Z * t1[2], an = Math.atan2(sg, q) * w, co = Math.cos(an), si = Math.sin(an), u = t1[0], v = t1[1], s = t1[2], k = 1 - co; rt[0] = co + u * u * k; rt[1] = v * u * k + s * si; rt[2] = s * u * k - v * si; rt[3] = u * v * k - s * si; rt[4] = co + v * v * k; rt[5] = s * v * k + u * si; rt[6] = u * s * k + v * si; rt[7] = v * s * k - u * si; rt[8] = co + s * s * k; mul(rt, r1, r5); r1.set(r5); } }
    os(b1, r1, ...PT[h]); suivre(r1, g, f, r2); os(b2, r2, ...PT[g]);
    // le pied, détendu, ne traverse pas la terre
    let th = .55; const hs = sol(PT[f][0], PT[f][2]), haut = PT[f][1] - hs; for (; th < 1.45; th += .15) { const c1 = Math.cos(th), s1 = Math.sin(th); if (haut + .16 * (r2[7] * c1 - r2[4] * s1) > .015) break; } c.tarse[n] += (th - c.tarse[n]) * .35; th = c.tarse[n++]; const c1 = Math.cos(th), s1 = Math.sin(th); rt[0] = 1; rt[1] = rt[2] = rt[3] = rt[6] = 0; rt[4] = c1; rt[5] = s1; rt[7] = -s1; rt[8] = c1; mul(r2, rt, r3); os(b3, r3, ...PT[f]); const o = r[b4], q = r[b3]; ap(r3, o[0] - q[0], o[1] - q[1], o[2] - q[2], t0); os(b4, r3, PT[f][0] + t0[0], PT[f][1] + t0[1], PT[f][2] + t0[2]);
  }
  // armes : elles suivent la main, et se couchent quand la main touche terre
  TENU.forEach(([o, h], i) => { const a = h * 12, b = o * 12, q = c.rel, k = i * 12; for (let u = 0; u < 3; u++) { for (let j = 0; j < 4; j++) LIG[b + u * 4 + j] = LIG[a + u * 4] * q[k + j] + LIG[a + u * 4 + 1] * q[k + 4 + j] + LIG[a + u * 4 + 2] * q[k + 8 + j] + (j === 3 ? LIG[a + u * 4 + 3] : 0); } });
  coucher(B.arme, 0, sol); coucher(B.ecu, 1, sol); if (Math.abs(LIG[B.arc * 12]) + Math.abs(LIG[B.arc * 12 + 5]) > .01) coucher(B.arc, 2, sol);
  const k0 = c.ligne * L12; for (let i = 0; i < L12; i++) D[k0 + i] = vh(borne(LIG[i], -60, 60)); if (O.table.pret) { O.y0 = Math.min(O.y0 ?? 1e9, c.ligne); O.y1 = Math.max(O.y1 ?? 0, c.ligne); } else O.table.needsUpdate = true;
}
// les poses des corps qui tombent partent en un seul envoi, avant tout dessin, au lieu d'une soixantaine au milieu de l'image
export function envoyerPoses(r) {
  for (const k in Os) { const O = Os[k]; if (!(O?.y1 >= O?.y0)) continue; const t = r.properties.get(O.table).__webglTexture, g = r.getContext(), { width: w, height: h } = O.table.image, a = O.y0, n = Math.min(h - 1, O.y1) - a + 1; O.y0 = 1e9; O.y1 = 0; if (!t) { O.table.needsUpdate = true; continue; }
    r.state.activeTexture(g.TEXTURE0); r.state.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_ALIGNMENT, 4); g.texSubImage2D(g.TEXTURE_2D, 0, 0, a, w, n, g.RGBA, g.HALF_FLOAT, O.D.subarray(a * w * 4, (a + n) * w * 4)); r.state.unbindTexture(); }
}
function coucher(b, genre, sol) {
  const k = b * 12, x = LIG[k + 3], z = LIG[k + 11], g = sol(x, z); if (LIG[k + 7] < g + .05) LIG[k + 7] = g + .05; const h = LIG[k + 7] - g; for (let u = 0; u < 3; u++) for (let j = 0; j < 3; j++) rt[j * 3 + u] = LIG[k + u * 4 + j]; let ax, ay, az, cible;
  if (genre === 0) { ax = rt[6]; ay = rt[7]; az = rt[8]; const m = borne((h - .02) / 1.25, .02, 1); if (Math.abs(ay) <= m) return; cible = Math.sign(ay) * m; } // hampe ou lame
  else if (genre === 1) { ax = rt[6]; ay = rt[7]; az = rt[8]; const m = Math.sqrt(Math.max(0, 1 - Math.min(1, h / .46) ** 2)); if (Math.abs(ay) >= m) return; cible = (ay < 0 ? -1 : 1) * m; }
  else { ax = rt[3]; ay = rt[4]; az = rt[5]; const m = borne(h / .7, .04, 1); if (Math.abs(ay) <= m) return; cible = Math.sign(ay) * m; }
  let l = Math.hypot(ax, az); if (l < 1e-4) { ax = 1; az = 0; l = 1; } const s = Math.sqrt(Math.max(0, 1 - cible * cible)) / l; t1[0] = genre === 2 ? rt[3] : rt[6]; t1[1] = ay; t1[2] = genre === 2 ? rt[5] : rt[8]; t2[0] = ax * s; t2[1] = cible; t2[2] = az * s; versT(t1, t2, ru); mul(ru, rt, r5); for (let u = 0; u < 3; u++) for (let j = 0; j < 3; j++) LIG[k + u * 4 + j] = r5[j * 3 + u];
}
// ce que l'affichage demande : la ligne du corps, et le mélange avec le geste d'avant ou d'après
export function habillerChute(c, f1, o) { poserOs(c); if (c.mode === 0) { o[0] = image(c.O, c.cl, c.ph); o[1] = c.ligne; o[2] = lisse(c.mx, 0, 1); } else if (c.mode === 1) { o[0] = o[1] = c.ligne; o[2] = 1; } else { o[0] = c.ligne; o[1] = f1; o[2] = lisse(c.mx, 0, 1); } return o; }

/* ---------- dans la bataille ---------- */
const PRONE = 'releveV', DOS = 'releve';
export const Chutes = {
  // renverser un homme : direction, force, et ce que le coup soulève
  projeter(a, dx, dz, f, o = {}) {
    if (a.T.geant || a.etat === 'noie' || a.monte || a.T.cheval && !a.seul && !a.pied) return; const l = Math.hypot(dx, dz) || 1, V_ = Math.min(o.max || 11, Math.max(1.6, l * f * 1.05)), vx = dx / l * V_ + (R() - .5) * .8, vz = dz / l * V_ + (R() - .5) * .8, vy = o.vy ?? .8 + f * .30 + R() * .5, b = (o.bas ? -1 : 1) * Math.min(.7, 5.6 / V_) * (.6 + R() * .6); a.cible = null; if (this.chocs_ && a.bat && this.chocs_.length < 40) this.chocs_.push([a.bat.id, Math.round(a.x * 2) / 2, Math.round(a.z * 2) / 2, +vx.toFixed(1), +vy.toFixed(1), +vz.toFixed(1)]); this.chuter(a, vx, vy, vz, b, (R() - .5) * 2.6);
  },
  chuter(a, vx, vy, vz, bascule, vrille, monte) {
    let c = a.rag; if (c && c.mode === 2) { this.finirChute(a); c = null; }
    if (!c) {
      const rig = Os.rig?.(a.geo || a.T.geo) || 'h', O = Os[rig], ligne = O?.libres.length ? O.libres.pop() : this.reprendreLigne(rig);
      if (ligne === undefined || this.demo) { if (ligne !== undefined) O.libres.push(ligne); a.etat = 'terre'; a.t = -.55; a.ty = a.tang = 0; this.anim(a, 'mortB', .12); a.v = 0; return; } // trop de corps à terre : une chute simple
      const m = monte, L_ = a.T.geant || a.seul && !m || a.bat?.main ? 1 : this.loupe || 1; c = a.rag = new Corps(O, rig, ligne, a, a.ech * L_, m ? m[0] : a.x, m ? m[1] : a.y + (a.ty || 0), m ? m[2] : a.z, m ? m[3] : a.tang || 0, m ? m[4] : a.roul || 0);
      for (let i = 0; i < N; i++) { c.v[i * 3] = (a.vx || 0) * .8; c.v[i * 3 + 2] = (a.vz || 0) * .8; } c.l0 = L_; c.dedans = bloque(a.x, a.z); (this.rags ??= []).push(c); if (m) { c.x = a.x; c.z = a.z; c.y = a.y; c.mode = 1; }
    }
    c.mode = Math.min(c.mode, 1); c.leve = null; c.vie = a.pv > 0; c.dort = false; c.frapper(vx, vy, vz, bascule, vrille); c.force = Math.hypot(vx, vz); c.vu.clear(); c.vu.add(a); a.etat = 'vol'; a.t = 0; a.ty = a.tang = a.roul = 0; a.touche = 0; a.coup = 0; a.frappe = null;
  },
  // touché en haut du mur : il bascule dans le vide
  basculer(a) {
    const h = hauteur(a.x, a.z); if (a.y - h < 1.4 || R() < .3) return; const D = []; for (let k = 0; k < 12; k++) { const t = k / 12 * 6.28319, u = Math.sin(t), w = Math.cos(t); if (!bloque(a.x + u * 2.6, a.z + w * 2.6)) D.push([u, w]); } if (!D.length) return; const [u, w] = D[R() * D.length | 0]; a.ty = a.y - h; a.y = h; a.sur = false; this.chuter(a, u * 2.4, 1.0, w * 2.4, .5, (R() - .5) * 2);
  },
  // le plus ancien des morts immobiles laisse sa place
  reprendreLigne(rig) { let v = null; for (const c of this.rags || []) if (c.rig === rig && c.dort && c.a.etat === 'mort' && (!v || c.a.t > v.a.t)) v = c; if (!v) return undefined; const i = this.corps.indexOf(v.a); if (i >= 0) this.corps.splice(i, 1); v.a.rag = null; this.rags.splice(this.rags.indexOf(v), 1); return v.ligne; },
  finirChute(a) { const c = a.rag; if (!c) return; a.rag = null; c.O.libres.push(c.ligne); const i = this.rags.indexOf(c); if (i >= 0) this.rags.splice(i, 1); },
  // les corps disparus rendent leur ligne
  trierChutes() { for (const c of [...this.rags || []]) { const a = c.a; if (a.rag !== c) { const i = this.rags.indexOf(c); this.rags.splice(i, 1); c.O.libres.push(c.ligne); } else if (a.pv <= 0 && !this.corps.includes(a)) this.finirChute(a); else if (a.pv > 0 && !a.culb_ && !(a.bat && a.bat.membres.includes(a))) this.finirChute(a); } },
  // remplace l'ancien vol plané
  envol(a, dt) {
    if (a.culb) return this.culbuter_(a, dt); const c = a.rag;
    if (!c) { if (a.etat === 'vol') a.etat = a.pv > 0 ? 'terre' : 'mort'; if (a.etat !== 'terre') { a.phB = Math.min(.999, a.phB + dt / .9); return; } a.t += dt; if (a.clB === 'mortB') { a.phB = Math.min(.999, a.phB + dt / .8); if (a.t > .6) { a.clB = a.clA = DOS; a.phB = 0; a.mx = 1; } return; } const d = a.clB === PRONE ? 1.25 : 1.15; a.phB += dt / d; if (a.phB >= .97) { a.etat = 'vif'; a.phB = .97; a.v = 0; this.anim(a, this.garde_(a), .2); } return; }
    if (c.mode === 0) { c.mx += dt / .11; if (c.mx >= 1) c.mode = 1; } else if (c.mode === 2) { c.mx += dt / .22; a.phB += dt / 1.25; if (c.mx >= 1) this.finirChute(a); return; }
    if (c.dort) return; if (c.leve) return this.redresser(a, c, dt);
    // la chute elle-même
    c.t += dt; const n = Math.min(12, Math.max(1, Math.ceil(dt / (this.rags.length > 40 ? PAS * 1.5 : PAS) - .01))), h = Math.min(dt / n, 1 / 90); c.terrain(); let choc = 0; const avant = c.nSol; for (let i = 0; i < n; i++) { c.pas(h, this); if (c.choc < choc) choc = c.choc; } c.tonus(dt); this.meler(c); this.pietiner(c, dt); c.centre(); c.sale = true;
    // murs, eau
    const eau = aLEau(c.cx, c.cz); if (!eau && bloque(c.cx, c.cz)) { if (!c.dedans) { const ox = a.x, oz = a.z, bx = bloque(c.cx, oz), bz = bloque(ox, c.cz), sx = bx || !bz ? ox - c.cx : 0, sz = bz || !bx ? oz - c.cz : 0; for (let i = 0; i < N; i++) { const k = i * 3; c.p[k] += sx; c.p[k + 2] += sz; if (sx) c.v[k] *= -.25; if (sz) c.v[k + 2] *= -.25; } if (Math.hypot(c.vx, c.vz) > 3 && !(c.mur > this.t - .5)) { c.mur = this.t; this.son.jouer('corps', a.x, a.z); this.fx.poussiere(c.cx, c.cy, c.cz, 0, 0, .8); } c.centre(); } } else c.dedans = false;
    if (eau) { c.eau = true; const ny = nappe(c.cx, c.cz); if (c.cy < ny + .25) { const x = c.cx, z = c.cz; a.x = x; a.z = z; a.y = a.nappe = ny; this.finirChute(a); a.clB = 'vol'; a.clA = 'vol'; a.phB = R(); a.mx = 1; return this.noyer(a); } } else c.eau = false;
    a.x = c.x = c.cx; a.z = c.z = c.cz; a.y = c.y = eau ? 0 : hauteur(a.x, a.z); a.vx = c.vx; a.vz = c.vz; a.v = 0; a.ty = 0; a.cap = c.cap;
    if (choc < -2.4 && this.t - c.sonne > .25) { c.sonne = this.t; this.son.jouer('corps', a.x, a.z); for (let i = 0; i < (choc < -4 ? 3 : 2); i++) this.fx.poussiere(a.x + (R() - .5) * .8, a.y, a.z + (R() - .5) * .8, c.vx * .5, c.vz * .5, .9); } else if (c.nSol > 2 && Math.hypot(c.vx, c.vz) > 2.2 && R() < dt * 26) this.fx.poussiere(a.x, a.y, a.z, c.vx * .4, c.vz * .4, .6); // il glisse
    this.entrainer(a, c);
    const v = Math.hypot(c.vx, c.vy, c.vz); c.calme = v < .45 && c.w < 1.3 && c.nSol > 1 ? c.calme + dt : 0;
    if (a.pv > 0) { if (c.calme > (a.bat?.main ? .05 : .12 + Math.min(.5, c.force * .05)) || c.t > 3.2) this.lever_(a, c); } else if (c.calme > .5 || c.t > 5) { c.dort = true; a.etat = 'mort'; a.vx = a.vz = 0; }
  },
  garde_(a) { return a.T.pique ? 'lanceRepos' : 'repos'; },
  // un homme lancé en renverse d'autres, et y laisse son élan
  entrainer(a, c) {
    const u = Math.hypot(c.vx, c.vz); if (u < 3 || c.cy - a.y > 1.7 * c.e) return; this.autour(a.x + c.vx * .04, a.z + c.vz * .04, .85, m => {
      if (c.vu.has(m) || m.etat !== 'vif' || m.T.geant || m.T.char || m.sur || m.vole || m.monte) return; c.vu.add(m); const k = m.bat.cav ? .25 : .60; for (let i = 0; i < N; i++) { c.v[i * 3] *= k; c.v[i * 3 + 2] *= k; } if (m.bat.cav) return; const v = u * (m.bat.serre ? .42 : .52); m.choc = this.t; const dx = (m.x - a.x) * .5 + c.vx / u, dz = (m.z - a.z) * .5 + c.vz / u, l = Math.hypot(dx, dz) || 1;
      if (v > 2.3 && !m.T.hero && !m.bat.main) this.chuter(m, dx / l * v, .4 + v * .16, dz / l * v, R() < .5 ? .5 : -.5, (R() - .5) * 2); else { m.touche = .33; m.x += bloque(m.x + dx / l * .25, m.z + dz / l * .25) ? 0 : dx / l * .25; m.z += bloque(m.x, m.z + dz / l * .25) ? 0 : dz / l * .25; } this.son.jouer('bouclier', m.x, m.z);
    });
  },
  // les corps ne s'enfoncent pas les uns dans les autres
  meler(c) { let vu = false; for (const o of this.rags) { if (o === c) { vu = true; continue; } if (o.mode === 2 || !vu && !o.dort && !o.leve || Math.abs(o.cx - c.cx) > 1.3 || Math.abs(o.cz - c.cz) > 1.3 || Math.abs(o.cy - c.cy) > 1.2) continue; let s = 0; for (const i of [TA, CO, HG, HD, GG, GD]) for (const j of [TA, CO, HG, HD, GG, GD]) { const a = i * 3, b = j * 3, x = o.p[b] - c.p[a], y = o.p[b + 1] - c.p[a + 1], z = o.p[b + 2] - c.p[a + 2], l = Math.sqrt(x * x + y * y + z * z) || .001, D = (RAYON[i] + RAYON[j]) * c.e; if (l < D) { const f = Math.min(.05, (D - l) * .5) / l; c.p[a] -= x * f; c.p[a + 1] -= y * f * .6; c.p[a + 2] -= z * f; if (!o.leve) { o.p[b] += x * f; o.p[b + 1] += Math.max(0, y * f * .6); o.p[b + 2] += z * f; } s = 1; } } if (s && o.dort) { o.sale = true; } } },
  // un cheval lancé pousse le corps devant lui ou de côté ; à terre, ses sabots le bousculent
  pietiner(c, dt) {
    const e = c.e, p = c.p, v = c.v; this.autour(c.cx, c.cz, 2.6, m => {
      if (!m.T.cheval && !m.monte || m === c.a) return; const s = Math.sin(m.cap), k = Math.cos(m.cap), av = m.T.char ? 1.9 : 1.45, ar = m.T.char ? -1.2 : -1.15, la = m.T.char ? 1.05 : .46; let bas = 0;
      for (let i = 0; i < N; i++) { const j = i * 3, x = p[j] - m.x, y = p[j + 1] - m.y, z = p[j + 2] - m.z, u = x * s + z * k, w = x * k - z * s; if (u < ar || u > av || Math.abs(w) > la) continue; if (y < .72 * e) bas++; if (y < .95 * e || y > 2.0 * e) continue; const lat = la - Math.abs(w), dev = av - u; if (dev < lat * 1.4 && m.v > 1) { const d = Math.min(dev, .16); p[j] += s * d; p[j + 2] += k * d; const vr = v[j] * s + v[j + 2] * k; if (vr < m.v * .95) { v[j] += s * (m.v * .95 - vr) * .4; v[j + 2] += k * (m.v * .95 - vr) * .4; } } else { const g = w < 0 ? -1 : 1, d = Math.min(lat, .10) * g; p[j] += k * d; p[j + 2] -= s * d; const vl = (v[j] * k - v[j + 2] * s) * g, t = Math.min(2.6, .8 + m.v * .22); if (vl < t) { v[j] += k * g * (t - vl) * .5; v[j + 2] -= s * g * (t - vl) * .5; } } }
      if (bas > 2 && m.v > 3 && R() < dt * 9) { const i = R() * N | 0, j = i * 3, g = R() < .5 ? 1 : -1, f = Math.min(3, m.v * .3); v[j] += s * f + k * g * f * .5; v[j + 2] += k * f - s * g * f * .5; v[j + 1] += .8 + R(); }
    });
  },
  // il reprend ses esprits : le corps rejoint la première pose du geste, puis le geste commence
  lever_(a, c) {
    c.cadres(); const O = c.O, ventre = c.haut[7] + c.bas[7] < 0 && O.clips[PRONE], cl = ventre ? PRONE : DOS, P = lirePose(O, image(O, cl, 0)); let dx = c.p[CO * 3] - (c.p[HG * 3] + c.p[HD * 3]) / 2, dz = c.p[CO * 3 + 2] - (c.p[HG * 3 + 2] + c.p[HD * 3 + 2]) / 2; if (Math.hypot(dx, dz) < .05) { dx = Math.sin(a.cap); dz = Math.cos(a.cap); } const cap = ventre ? Math.atan2(dx, dz) : Math.atan2(-dx, -dz), C = Math.cos(cap), S = Math.sin(cap), Q = new Float64Array(N * 3), e = c.e; let hx = 0, hz = 0;
    for (let i = 0; i < N; i++) { point(P, POINT[i], O.p[i], t0); Q[i * 3] = (t0[0] * C + t0[2] * S) * e; Q[i * 3 + 1] = t0[1] * e; Q[i * 3 + 2] = (t0[2] * C - t0[0] * S) * e; if (i === HG || i === HD) { hx += Q[i * 3] / 2; hz += Q[i * 3 + 2] / 2; } }
    const rx = (c.p[HG * 3] + c.p[HD * 3]) / 2 - hx, rz = (c.p[HG * 3 + 2] + c.p[HD * 3 + 2]) / 2 - hz; c.leve = { cl, cap, x: rx, z: rz, y: hauteur(rx, rz), Q, t: 0 }; a.etat = 'terre'; a.t = .6; for (let i = 0; i < N; i++) { Q[i * 3] += rx; Q[i * 3 + 1] += c.leve.y; Q[i * 3 + 2] += rz; }
  },
  redresser(a, c, dt) {
    const l = c.leve, D = a.bat?.main ? .28 : .42; l.t += dt; const u = l.t / D, k = u >= 1 ? 1 : 1 - Math.exp(-dt * (3 + 16 * u * u)); for (let i = 0; i < N * 3; i++) c.p[i] += (l.Q[i] - c.p[i]) * k; if (u < 1) { c.liens(4); for (let i = 0; i < N; i++) { const j = i * 3, y = c.h0 + (c.p[j] - c.hx) * c.gx + (c.p[j + 2] - c.hz) * c.gz + RAYON[i] * .5 * c.e; if (c.p[j + 1] < y) c.p[j + 1] = y; } } c.sale = true; if (u < 1) return;
    a.x = c.x = l.x; a.z = c.z = l.z; a.y = c.y = l.y; a.cap = c.cap = l.cap; a.capA = a.cap; if (bloque(a.x, a.z)) { const p = Os.libre(a.x, a.z); a.x = c.x = p[0]; a.z = c.z = p[1]; } a.clA = a.clB = l.cl; a.phA = a.phB = 0; a.mx = 1; c.mode = 2; c.mx = 0; c.leve = null; c.v.fill(0); a.vx = a.vz = 0;
  },
};
