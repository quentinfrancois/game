// La foulée. Les mouvements de marche et de course filmés laissaient traîner le pied posé : il reculait vite, puis presque plus, et l'homme glissait.
// Ici, au chargement, chaque pas est redressé : tant que le pied touche le sol, il recule d'un train égal. La jambe entière reprend la pose filmée au bon moment,
// puis la hanche et le genou s'ajustent (deux os, un triangle). Le pas ainsi obtenu se mesure, et le mouvement défile à l'allure exacte du corps.
import * as THREE from '../lib/three.module.min.js';
import { Os } from './chutes.js';

const dh = THREE.DataUtils.fromHalfFloat, vh = THREE.DataUtils.toHalfFloat, NOS = 35, L12 = NOS * 12, TAU = Math.PI * 2, mel = (a, b, t) => a + (b - a) * t;
const JAMBES = [[14, 15, 16, 17], [18, 19, 20, 21]]; // cuisse, tibia, pied, orteils : à gauche, puis à droite
const COURSES = ['course', 'sprint', 'lanceCourse', 'vCourse', 'brandirLance', 'brandirEpee', 'brandirSprint', 'lancePointe', 'courseHaute', 'vCourseLance', 'fCourseT', 'nCourse'], MARCHES = ['marche', 'lanceMarche', 'vMarche', 'vPorteBois', 'vPorteOr', 'marchePointe', 'marcheHaute', 'vMarcheLance', 'fMarcheT', 'fMarcheA', 'fPorte', 'sPorte', 'nMarche'];
export const PAS = {}; // mètres par tour de mouvement, pour un corps d'échelle 1

const moins = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], fois = (a, k) => [a[0] * k, a[1] * k, a[2] * k], sca = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vec = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lon = a => Math.hypot(...a), unit = a => fois(a, 1 / (lon(a) || 1));
const appl = (M, p) => [0, 1, 2].map(l => M[l * 4] * p[0] + M[l * 4 + 1] * p[1] + M[l * 4 + 2] * p[2] + M[l * 4 + 3]);
// tourne la matrice M pour que le segment a devienne b, autour du point o, puis pose ce point en o2
function tourner(M, a, b, o, o2) { const u = unit(a), v = unit(b), w = vec(u, v), c = sca(u, v), k = 1 / Math.max(1e-6, 1 + c), R = [c + w[0] * w[0] * k, w[0] * w[1] * k - w[2], w[0] * w[2] * k + w[1], w[1] * w[0] * k + w[2], c + w[1] * w[1] * k, w[1] * w[2] * k - w[0], w[2] * w[0] * k - w[1], w[2] * w[1] * k + w[0], c + w[2] * w[2] * k], N = new Float64Array(12); for (let l = 0; l < 3; l++) { for (let q = 0; q < 4; q++) N[l * 4 + q] = R[l * 3] * (M[q] - (q === 3 ? o[0] : 0)) + R[l * 3 + 1] * (M[4 + q] - (q === 3 ? o[1] : 0)) + R[l * 3 + 2] * (M[8 + q] - (q === 3 ? o[2] : 0)); N[l * 4 + 3] += o2[l]; } return N; }
const pousser = (M, d) => { const N = Float64Array.from(M); for (let l = 0; l < 3; l++) N[l * 4 + 3] += d[l]; return N; };

function redresser(O, cl, court) {
  const c = O.clips[cl]; if (!c?.loop) return; const n = c.n, r = O.r, D = O.D, E = Array.from({ length: n }, (_, i) => Float64Array.from(D.subarray((c.start + i) * L12, (c.start + i + 1) * L12), dh)), os = (i, b) => E[i].subarray(b * 12, b * 12 + 12), mod = i => ((i % n) + n) % n;
  // un corps qui avance dans son propre film et saute en arrière à la fin : on le ramène sous lui-même
  { const z = i => appl(os(i, 0), r[0])[2], z0 = z(0); if (Math.max(...E.map((_, i) => Math.abs(z(i) - z0))) > .3) for (let i = 0; i < n; i++) { const d = z(i) - z0; for (let b = 0; b < NOS; b++) E[i][b * 12 + 11] -= d; } }
  const sole = b => [r[b][0], .02, r[b][2]], orteil = J => E.map((_, i) => appl(os(i, J[3]), sole(J[3]))), H = JAMBES.map(J => E.map((_, i) => appl(os(i, J[0]), r[J[0]]))), Z = JAMBES.map(orteil), pose = [];
  // quand chaque pied est-il posé ?
  for (const T of Z) { const bas = Math.min(...T.map(p => p[1])), pr = T.map((p, i) => p[1] < bas + (court ? .050 : .055) && T[mod(i + 1)][2] - T[mod(i - 1)][2] < .004); let a = -1, l = 0; for (let i = 0; i < n; i++) if (pr[i] && !pr[mod(i - 1)]) { let k = 1; while (k < n && pr[mod(i + k)]) k++; if (k > l) { l = k; a = i; } } if (l < 3) return; pose.push([a, l - 1]); }
  // un même recul pour les deux pieds : la moyenne
  const recul = pose.map(([a, l], s) => (Z[s][a][2] - Z[s][mod(a + l)][2]) / l), R = (recul[0] + recul[1]) / 2; if (!(R > .01)) return; const sortie = E.map(e => Float64Array.from(e));
  // la course rebondit : le corps au plus bas quand le pied est à mi-appui
  const saut = new Float64Array(n); if (court) { const moy = H[0].reduce((s, h, i) => s + h[1] + H[1][i][1], 0) / (2 * n), mi = pose[0][0] + pose[0][1] / 2; for (let i = 0; i < n; i++) saut[i] = (moy + .012 - .034 * Math.cos(2 * TAU * (i - mi) / n) - (H[0][i][1] + H[1][i][1]) / 2) * .8; }
  for (let i = 0; i < n; i++) if (saut[i]) for (let b = 0; b < NOS; b++) sortie[i][b * 12 + 7] += saut[i];
  JAMBES.forEach((J, s) => {
    const [a, l] = pose[s], T = Z[s], zm = (T[a][2] + T[mod(a + l)][2]) / 2;
    for (let i = 0; i < n; i++) {
      const k = mod(i - a), dans = k <= l; let t = i, but = null, suite = 0;
      if (dans) { const zb = zm + R * (l / 2 - k); let q = 0; while (q < l - 1 && T[mod(a + q + 1)][2] > zb) q++; const z0 = T[mod(a + q)][2], z1 = T[mod(a + q + 1)][2]; t = a + q + Math.min(1, Math.max(0, (z0 - zb) / Math.max(1e-4, z0 - z1))); but = zb; }
      else { const av = k - l, ap = n - k, e = Math.min(av, ap); if (e < 3) suite = (av < ap ? zm - R * l / 2 - T[mod(a + l)][2] : zm + R * l / 2 - T[a][2]) * (1 - e / 3); } // le pied qui quitte le sol, ou qui y revient, rejoint son film en douceur
      const i0 = mod(Math.floor(t)), i1 = mod(i0 + 1), f = t - Math.floor(t), lire = b => { const A = os(i0, b), B = os(i1, b); return f ? Float64Array.from(A, (v, q) => mel(v, B[q], f)) : Float64Array.from(A); }, M = J.map(lire), h0 = appl(M[0], r[J[0]]), g0 = appl(M[1], r[J[1]]), p0 = appl(M[2], r[J[2]]), o0 = appl(M[3], sole(J[3])), h = plus(H[s][i], [0, saut[i], 0]);
      let p = plus(p0, [0, 0, but === null ? suite : but - o0[2]]); const l1 = lon(moins(g0, h0)), l2 = lon(moins(p0, g0)); let d = moins(p, h), m = lon(d); const max = (l1 + l2) * .997; if (m > max) { p = plus(h, fois(d, max / m)); d = moins(p, h); m = max; }
      const u = fois(d, 1 / m), x = (l1 * l1 - l2 * l2 + m * m) / (2 * m), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)); let w = moins(moins(g0, h0), fois(unit(moins(p0, h0)), sca(moins(g0, h0), unit(moins(p0, h0))))); if (lon(w) < .01) w = [0, 0, 1]; w = unit(moins(w, fois(u, sca(w, u)))); const g = plus(h, plus(fois(u, x), fois(w, y))), dp = moins(p, p0);
      const N = [tourner(M[0], moins(g0, h0), moins(g, h), h0, h), tourner(M[1], moins(p0, g0), moins(p, g), g0, g), pousser(M[2], dp), pousser(M[3], dp)]; J.forEach((b, q) => sortie[i].set(N[q], b * 12));
    }
  });
  for (let i = 0; i <= n; i++) { const q = (c.start + i) * L12, e = sortie[mod(i)]; for (let k = 0; k < L12; k++) D[q + k] = vh(e[k]); } return R * n;
}
// la marche des nymphes levait la main droite d'un bout à l'autre, comme un salut : le bras droit reprend le balancement du gauche, un demi-pas plus tard, attaché à sa propre épaule
function balancer(O, cl) {
  const c = O.clips[cl]; if (!c?.loop) return; const n = c.n, r = O.r, D = O.D, E = Array.from({ length: n }, (_, i) => Float64Array.from(D.subarray((c.start + i) * L12, (c.start + i + 1) * L12), dh));
  for (let i = 0; i <= n; i++) { const a = E[i % n], g = E[(i + (n >> 1)) % n], M = [6, 7, 8, 9].map(b => { const m = g.slice(b * 12, b * 12 + 12); for (const k of [1, 2, 3, 4, 8]) m[k] = -m[k]; return m; }), d = moins(appl(a.subarray(36, 48), r[10]), appl(M[0], r[10])); M.forEach((m, k) => { for (let l = 0; l < 3; l++) m[l * 4 + 3] += d[l]; const q = (c.start + i) * L12 + (10 + k) * 12; for (let e = 0; e < 12; e++) D[q + e] = vh(m[e]); }); }
}
// la marche filmée avançait d'un bloc. Ici le poids passe d'une jambe à l'autre : le bassin glisse et penche vers le pied posé, le buste répond à l'inverse, les bras traînent un peu, la tête reste calme
const SUIT = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20, 13, 8, 9, 9, 9, 13, 13, 13, 3, 3, 13, 3, 13]; // de quel os chacun part
const DEG = Math.PI / 180, mul3 = (A, B) => { const R = new Float64Array(9); for (let l = 0; l < 3; l++) for (let c = 0; c < 3; c++) R[l * 3 + c] = A[l * 3] * B[c] + A[l * 3 + 1] * B[3 + c] + A[l * 3 + 2] * B[6 + c]; return R; };
const rot = (x, y, z) => { const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z); return mul3([c, 0, d, 0, 1, 0, -d, 0, c], mul3([1, 0, 0, 0, a, -b, 0, b, a], [e, -f, 0, f, e, 0, 0, 0, 1])); };
function assouplir(O, cl, k = 1) {
  const c = O.clips[cl]; if (!c?.loop) return; const n = c.n, D = O.D, r = O.r.map(v => [...v]), E = Array.from({ length: n }, (_, i) => Float64Array.from(D.subarray((c.start + i) * L12, (c.start + i + 1) * L12), dh)); r[5] = [r[5][0], r[5][1] - .115, r[5][2] - .02]; for (let b = 0; b < NOS; b++) r[b] ??= r[SUIT[b]]; // les fardeaux partent de la main qui les tient
  const os = (i, b) => E[i].subarray(b * 12, b * 12 + 12), g = Math.sign(r[14][0]); let A = 0, B = 0; for (let i = 0; i < n; i++) { const d = appl(os(i, 16), r[16])[2] - appl(os(i, 20), r[20])[2]; A += d * Math.cos(TAU * i / n); B += d * Math.sin(TAU * i / n); } const i0 = Math.atan2(B, A) / TAU * n; // l'instant où le pied gauche est le plus en avant
  const Y = E.map((_, i) => (appl(os(i, 0), r[14])[1] + appl(os(i, 0), r[18])[1]) / 2), ym = Y.reduce((a, b) => a + b, 0) / n; // dans le film, le corps monte et descend de sept centimètres à chaque pas : on en garde la moitié
  for (let i = 0; i <= n; i++) {
    const t = TAU * (i - i0) / n, po = Math.sin(t - .25), av = Math.cos(t), N = Array.from({ length: NOS }, () => null), Q = Array.from({ length: NOS }, () => null), e = E[i % n], M = b => e.subarray(b * 12, b * 12 + 12);
    Q[0] = rot(0, g * 4.5 * k * av * DEG, g * 4.2 * k * po * DEG); Q[1] = rot(0, g * 1.5 * k * av * DEG, g * 1.2 * k * po * DEG); Q[2] = rot(.6 * k * Math.cos(2 * t) * DEG, -g * 1.8 * k * av * DEG, -g * 1.6 * k * po * DEG); Q[3] = rot(.9 * k * Math.cos(2 * t - .5) * DEG, -g * 4.6 * k * Math.cos(t - .2) * DEG, -g * 2.6 * k * Math.sin(t - .45) * DEG); Q[4] = rot(0, -g * 2 * k * av * DEG, -g * .6 * k * po * DEG); Q[5] = rot(-.5 * k * Math.cos(2 * t) * DEG, 0, g * .9 * k * Math.sin(t - .9) * DEG);
    for (const [b, s] of [[7, 1], [11, -1]]) { const w = a => -s * Math.cos(t - a); Q[b] = mul3(rot(-5.5 * k * w(.15) * DEG, 0, 0), Q[3]); Q[b + 1] = mul3(rot(-(8.5 * w(.55) + 2) * k * DEG, 0, 0), Q[3]); Q[b + 2] = mul3(rot(-(12 * w(1.05) - 1) * k * DEG, 0, 0), Q[3]); } // l'avant-bras suit le bras, la main suit l'avant-bras
    for (let b = 0; b < NOS; b++) {
      const p = SUIT[b], m = M(b), q = Q[b] || (Q[b] = Q[p]), h = appl(m, r[b]), R = new Float64Array(12); for (let l = 0; l < 3; l++) for (let z = 0; z < 3; z++) R[l * 4 + z] = q[l * 3] * m[z] + q[l * 3 + 1] * m[4 + z] + q[l * 3 + 2] * m[8 + z];
      let o; if (b === 0) o = [h[0] + g * .017 * k * po, h[1] - .52 * k * (Y[i % n] - ym) - .006 * k, h[2]]; else { const ec = moins(h, appl(M(p), r[b])); o = plus(appl(N[p], r[b]), ec); } const f = appl(R, r[b]); for (let l = 0; l < 3; l++) R[l * 4 + 3] = o[l] - f[l]; N[b] = R;
    }
    // les pieds ne bougent pas : chaque jambe pivote sur sa cheville, et sa cuisse rejoint la nouvelle hanche
    for (const J of JAMBES) { const h0 = appl(M(J[0]), r[J[0]]), g0 = appl(M(J[1]), r[J[1]]), p0 = appl(M(J[2]), r[J[2]]), h = appl(N[0], r[J[0]]), l1 = lon(moins(g0, h0)), l2 = lon(moins(p0, g0)); let d = moins(p0, h), m = lon(d), p = p0; const max = (l1 + l2) * .9985; if (m > max) { p = plus(h, fois(d, max / m)); d = moins(p, h); m = max; } const u = fois(d, 1 / m), x = (l1 * l1 - l2 * l2 + m * m) / (2 * m), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), u0 = unit(moins(p0, h0)); let w = moins(moins(g0, h0), fois(u0, sca(moins(g0, h0), u0))); if (lon(w) < .004) w = [0, 0, 1]; w = unit(moins(w, fois(u, sca(w, u)))); const ge = plus(h, plus(fois(u, x), fois(w, y))), dp = moins(p, p0); [tourner(M(J[0]), moins(g0, h0), moins(ge, h), h0, h), tourner(M(J[1]), moins(p0, g0), moins(p, ge), g0, ge), pousser(M(J[2]), dp), pousser(M(J[3]), dp)].forEach((v, q) => { N[J[q]] = v; }); }
    const q = (c.start + i) * L12; for (let b = 0; b < NOS; b++) for (let z = 0; z < 12; z++) D[q + b * 12 + z] = vh(N[b][z]);
  }
}
// une fois par squelette, au chargement
export function ancrer(rig) { const O = Os[rig]; if (!O) return; for (const [L, court] of [[COURSES, 1], [MARCHES, 0]]) for (const cl of L) { const p = redresser(O, cl, court); if (p) (PAS[rig] ??= {})[cl] = p; } if (rig === 'f') { balancer(O, 'nMarche'); assouplir(O, 'nMarche'); } }
// la foulée mesurée, ou celle qu'on croyait
export const foulee = (cl, rig, sinon) => PAS[rig]?.[cl] ?? sinon;
