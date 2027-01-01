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
// une fois par squelette, au chargement
export function ancrer(rig) { const O = Os[rig]; if (!O) return; for (const [L, court] of [[COURSES, 1], [MARCHES, 0]]) for (const cl of L) { const p = redresser(O, cl, court); if (p) (PAS[rig] ??= {})[cl] = p; } if (rig === 'f') balancer(O, 'nMarche'); }
// la foulée mesurée, ou celle qu'on croyait
export const foulee = (cl, rig, sinon) => PAS[rig]?.[cl] ?? sinon;
