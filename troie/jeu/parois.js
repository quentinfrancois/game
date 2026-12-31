// Les grandes falaises qui ferment le pays : leur tracé, et la distance de chaque lieu à leur pied.
// La roche elle-même est sculptée d'avance par outils/falaises/sculpter.py, qui lit ce même tracé.
import { ILE } from './chapitre.js'; import { AVANCE } from './parois-pied.js';

// [x, z, hauteur] : de la mer du couchant à celle du levant, en remontant la gorge du Scamandre et en passant derrière Troie. La plaine est toujours à main droite
export const TRACE = [[-760, 430, 40], [-560, 420, 46], [-430, 398, 54], [-340, 362, 60], [-268, 330, 60], [-222, 302, 56], [-203, 274, 58], [-208, 246, 66], [-222, 212, 78], [-232, 178, 88], [-229, 142, 92], [-217, 110, 86], [-210, 80, 74], [-197, 54, 66], [-195, 30, 66], [-210, 4, 76], [-226, -26, 90], [-223, -60, 96], [-211, -98, 88], [-215, -132, 92], [-226, -164, 100], [-222, -202, 104], [-207, -240, 104], [-205, -280, 112], [-213, -318, 122], [-223, -352, 128], [-233, -388, 132], [-224, -422, 136], [-198, -434, 140], [-170, -420, 138], [-157, -388, 134], [-151, -354, 128], [-136, -330, 124], [-112, -330, 128], [-82, -345, 140], [-42, -354, 152], [0, -358, 156], [42, -353, 150], [84, -341, 138], [122, -320, 126], [156, -294, 124], [184, -260, 122], [205, -224, 114], [225, -188, 106], [232, -152, 100], [217, -120, 92], [210, -92, 88], [222, -62, 92], [228, -32, 88], [209, -9, 76], [190, 8, 68], [194, 30, 70], [217, 47, 80], [233, 82, 94], [238, 122, 98], [230, 152, 92], [204, 172, 82], [172, 180, 76], [146, 193, 72], [133, 216, 70], [132, 244, 68], [142, 272, 62], [172, 298, 56], [224, 318, 58], [274, 336, 60], [340, 362, 60], [430, 398, 54], [560, 420, 46], [760, 430, 40]];

// une courbe douce qui passe par tous les points, un échantillon tous les quatre mètres environ
export const COURBE = (() => {
  const L = [], n = TRACE.length; for (let i = 0; i < n - 1; i++) { const a = TRACE[Math.max(0, i - 1)], b = TRACE[i], c = TRACE[i + 1], d = TRACE[Math.min(n - 1, i + 2)], m = Math.max(3, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4)); for (let k = 0; k < m; k++) { const t = k / m; L.push([0, 1, 2].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)).concat(i + t)); } } L.push([...TRACE[n - 1], n - 1]); return L;
})();
// distance au pied des falaises, négative dans la roche, et hauteur de la paroi la plus proche. Le calcul exact, puis une grille pour aller vite
const NC = COURBE.length, CX = Float32Array.from(COURBE, p => p[0]), CZ = Float32Array.from(COURBE, p => p[1]);
export function auPied(x, z) {
  let m = 1e12, k = 0, s = 1; for (let i = 0; i < NC - 1; i++) { const ax = CX[i], az = CZ[i], u = CX[i + 1] - ax, v = CZ[i + 1] - az, px = x - ax, pz = z - az; let t = (px * u + pz * v) / (u * u + v * v); t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - u * t, ez = pz - v * t, d = ex * ex + ez * ez; if (d < m - 1e-6) { m = d; k = i + t; s = ex * -v + ez * u; } }
  const i = Math.min(NC - 2, k | 0), f = k - i, g = (COURBE[i][3] * (1 - f) + COURBE[i + 1][3] * f) * 8, j = g | 0, av = AVANCE.length ? ((AVANCE[j] ?? 0) * (1 - g + j) + (AVANCE[j + 1] ?? AVANCE[j] ?? 0) * (g - j)) / 10 : 0; return [Math.sqrt(m) * (s >= 0 ? 1 : -1) - av, COURBE[i][2] * (1 - f) + COURBE[i + 1][2] * f];
}
const LX = 262, LZ = 356, P = 4, W = Math.ceil(LX * 2 / P) + 1, H = Math.ceil(LZ * 2 / P) + 1, GD = new Float32Array(W * H).fill(999), GH = new Float32Array(W * H);
if (!ILE) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const [d, h] = auPied(i * P - LX, j * P - LZ); GD[j * W + i] = d; GH[j * W + i] = h; }
const lire = (G, x, z) => { const a = Math.min(W - 1.001, Math.max(0, (x + LX) / P)), b = Math.min(H - 1.001, Math.max(0, (z + LZ) / P)), i = a | 0, j = b | 0, u = a - i, v = b - j, o = j * W + i; return (G[o] * (1 - u) + G[o + 1] * u) * (1 - v) + (G[o + W] * (1 - u) + G[o + W + 1] * u) * v; };
export const paroi = ILE ? () => 999 : (x, z) => lire(GD, x, z);
// la même grille pour les matières : de 16 mètres dans la roche à 48 mètres dans la plaine
export const grilleParoi = () => ({ w: W, h: H, d: Uint8Array.from(GD, v => Math.max(0, Math.min(255, (v + 16) * 4))) });
export const hautParoi = (x, z) => lire(GH, x, z);
// de combien la paroi se couche en montant : le massif ne commence qu'au-delà
export const fruit = h => h * (.08 + .0010 * h);
