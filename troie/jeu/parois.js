// Les grandes falaises qui ferment le pays : leur tracé, et la distance de chaque lieu à leur pied.
// La roche elle-même est sculptée d'avance par outils/falaises/sculpter.py, qui lit ce même tracé.
import { ILE } from './chapitre.js'; import { AVANCE, CRETE, RECUL, SOCLE } from './parois-pied.js';

// [x, z, hauteur au-dessus du sol] : de la mer du couchant à celle du levant, en remontant la gorge du Scamandre et en passant derrière Troie. La plaine est toujours à main droite
export const TRACE = [[-760, 430, 10], [-560, 420, 11], [-430, 398, 12], [-340, 362, 13], [-268, 330, 13], [-222, 302, 12], [-203, 274, 13], [-208, 246, 14], [-222, 212, 15], [-232, 178, 16], [-229, 142, 17], [-217, 110, 16], [-210, 80, 15], [-197, 54, 14], [-195, 30, 14], [-210, 4, 15], [-226, -26, 17], [-223, -60, 17], [-211, -98, 16], [-215, -132, 17], [-226, -164, 18], [-222, -202, 19], [-207, -240, 19], [-205, -280, 20], [-213, -318, 21], [-223, -352, 22], [-233, -388, 28], [-224, -422, 29], [-198, -434, 29], [-170, -420, 29], [-157, -388, 28], [-151, -354, 22], [-136, -330, 21], [-112, -330, 22], [-82, -345, 23], [-42, -354, 25], [0, -358, 25], [42, -353, 24], [84, -341, 23], [122, -320, 21], [156, -294, 21], [184, -260, 21], [205, -224, 20], [225, -188, 19], [232, -152, 18], [217, -120, 17], [210, -92, 16], [222, -62, 17], [228, -32, 16], [209, -9, 15], [190, 8, 14], [194, 30, 14], [217, 47, 15], [233, 82, 17], [238, 122, 18], [230, 152, 17], [204, 172, 16], [172, 180, 15], [146, 193, 14], [133, 216, 14], [132, 244, 14], [142, 272, 13], [172, 298, 12], [224, 318, 13], [274, 336, 13], [340, 362, 13], [430, 398, 12], [560, 420, 11], [760, 430, 10]];

// une courbe douce qui passe par tous les points, un échantillon tous les quatre mètres environ
export const COURBE = (() => {
  const L = [], n = TRACE.length; for (let i = 0; i < n - 1; i++) { const a = TRACE[Math.max(0, i - 1)], b = TRACE[i], c = TRACE[i + 1], d = TRACE[Math.min(n - 1, i + 2)], m = Math.max(3, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4)); for (let k = 0; k < m; k++) { const t = k / m; L.push([0, 1, 2].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)).concat(i + t)); } } L.push([...TRACE[n - 1], n - 1]); return L;
})();
// distance au pied des falaises, négative dans la roche ; altitude de la crête la plus proche ; recul de cette crête derrière le pied. Le calcul exact, puis une grille pour aller vite
const NC = COURBE.length, CX = Float32Array.from(COURBE, p => p[0]), CZ = Float32Array.from(COURBE, p => p[1]);
export function auPied(x, z) {
  let m = 1e12, k = 0, s = 1; for (let i = 0; i < NC - 1; i++) { const ax = CX[i], az = CZ[i], u = CX[i + 1] - ax, v = CZ[i + 1] - az, px = x - ax, pz = z - az; let t = (px * u + pz * v) / (u * u + v * v); t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - u * t, ez = pz - v * t, d = ex * ex + ez * ez; if (d < m - 1e-6) { m = d; k = i + t; s = ex * -v + ez * u; } }
  const i = Math.min(NC - 2, k | 0), f = k - i, g = (COURBE[i][3] * (1 - f) + COURBE[i + 1][3] * f) * 8, j = g | 0, en = T => ((T[j] ?? 0) * (1 - g + j) + (T[j + 1] ?? T[j] ?? 0) * (g - j)) / 10; return [Math.sqrt(m) * (s >= 0 ? 1 : -1) - en(AVANCE), en(CRETE), en(RECUL), en(SOCLE)];
}
const LX = 262, LZ = 356, P = 4, W = Math.ceil(LX * 2 / P) + 1, H = Math.ceil(LZ * 2 / P) + 1, GD = new Float32Array(W * H).fill(999), GH = new Float32Array(W * H), GR = new Float32Array(W * H), GS = new Float32Array(W * H);
if (!ILE) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const [d, h, r, y] = auPied(i * P - LX, j * P - LZ), o = j * W + i; GD[o] = d; GH[o] = h; GR[o] = r; GS[o] = y; }
const lire = (G, x, z) => { const a = Math.min(W - 1.001, Math.max(0, (x + LX) / P)), b = Math.min(H - 1.001, Math.max(0, (z + LZ) / P)), i = a | 0, j = b | 0, u = a - i, v = b - j, o = j * W + i; return (G[o] * (1 - u) + G[o + 1] * u) * (1 - v) + (G[o + W] * (1 - u) + G[o + W + 1] * u) * v; };
export const paroi = ILE ? () => 999 : (x, z) => lire(GD, x, z);
// la même grille pour les matières : de 16 mètres dans la roche à 48 mètres dans la plaine
// et à côté, l'altitude juste au-dessus du pied : elle sépare le sol caché sous la roche de ce qui monte derrière elle
export const grilleParoi = () => { const d = new Uint8Array(W * H * 2), o8 = v => Math.max(0, Math.min(255, v * 4)); for (let i = 0; i < W * H; i++) { d[i * 2] = o8(GD[i] + 16); d[i * 2 + 1] = o8(GS[i] + 6.5); } return { w: W, h: H, d }; };
export const hautParoi = (x, z) => lire(GH, x, z), reculParoi = (x, z) => lire(GR, x, z);
// loin du bord, l'altitude du plateau est une moyenne des crêtes voisines : deux parois qui se tournent le dos n'y laissent pas de marche
const PC = COURBE.map((p, i) => [p[0], p[1], (CRETE[Math.round(p[3] * 8)] ?? 0) / 10]).filter((_, i) => i % 3 === 0);
export function plateau(x, z) { let s = 0, n = 0; for (const [a, b, y] of PC) { const e = (a - x) * (a - x) + (b - z) * (b - z) + 700, w = 1 / (e * e); s += y * w; n += w; } return s / n; }
// l'altitude de la crête, point par point, pour qui longe COURBE
export const creteA = i => (CRETE[Math.round(COURBE[i][3] * 8)] ?? 0) / 10;
export { LX, LZ };
