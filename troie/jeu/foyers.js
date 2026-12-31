// Où le feu prend sur un bâtiment : ses fenêtres d'abord, puis son toit. Les points sont pris sur ses vraies formes, jamais dans le vide.
import * as THREE from '../lib/three.module.min.js';

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Vector3(), MAX = 26;
// une partie de fort ne brûle que sur ses propres pierres, à r mètres de son milieu ; ses battants de porte prennent les premiers
const battants = b => { const L = []; for (const s of b.fort.portes || []) if (Math.hypot(s.x - b.x, s.z - b.z) < b.r) for (const [e, h] of [[-.55, 1.1], [.5, 1.9], [0, 3.1], [-.75, 3.9], [.8, .8]]) for (const c of [1, -1]) L.push([s.x + Math.cos(s.ry) * s.larg * e + Math.sin(s.ry) * .3 * c, b.y + h, s.z - Math.sin(s.ry) * s.larg * e + Math.cos(s.ry) * .3 * c, Math.sin(s.ry) * c, Math.cos(s.ry) * c, true]); return L; };
// rend [x, y, z, sortie x, sortie z, fenêtre] pour chaque foyer, du premier allumé au dernier
export function foyers(b) {
  if (b.foy?.m === b.mesh) return b.foy; const L = []; L.m = b.mesh; b.foy = L; if (!b.mesh) return L;
  let g = Math.abs(Math.sin(b.x * 12.9 + b.z * 78.2) * 43758.5) % 1 * 2147483646 + 1 | 0; const R = () => (g = g * 16807 % 2147483647) / 2147483647, T = []; let S = 0; b.mesh.updateWorldMatrix(true, true); const y0 = b.mesh.getWorldPosition(M).y;
  const PA = b.genre === 'partie', r2 = b.r * b.r, max = PA ? 13 : MAX; b.mesh.traverse(e => {
    const G = e.isMesh && !e.isInstancedMesh && (e.visible || PA || e === b.mesh) && e.geometry, P = G && G.attributes.position, aM = G && G.attributes.aM; if (!aM) return; const I = G.index, n = (I ? I.count : P.count) / 3, pas = Math.max(1, Math.ceil(n / (PA ? 15000 : 5000)));
    for (let t = R() * pas | 0; t < n; t += pas) {
      const i = I ? I.getX(t * 3) : t * 3, j = I ? I.getX(t * 3 + 1) : t * 3 + 1, k = I ? I.getX(t * 3 + 2) : t * 3 + 2; A.fromBufferAttribute(P, i).applyMatrix4(e.matrixWorld); B.fromBufferAttribute(P, j).applyMatrix4(e.matrixWorld); C.fromBufferAttribute(P, k).applyMatrix4(e.matrixWorld);
      N.subVectors(B, A).cross(M.subVectors(C, A)); const s = N.length() * .5; if (s < .01) continue; N.multiplyScalar(.5 / s); const q = aM.getX(i), f = q > 10.55 && q < 11.45, x = (A.x + B.x + C.x) / 3, y = (A.y + B.y + C.y) / 3, z = (A.z + B.z + C.z) / 3, haut = y - y0; if (PA && (x - b.x) ** 2 + (z - b.z) ** 2 > r2) continue; if (!f && (Math.abs(N.y) < .30 || haut < 1.3)) continue;
      const c = Math.sign(N.x * (x - b.x) + N.z * (z - b.z)) || 1, l = Math.hypot(N.x, N.z) || 1, p = Math.min(s, 6) * (f ? 7 : 1) * Math.min(1, .25 + haut * .2); T.push([x, y, z, N.x * c / l, N.z * c / l, f, S += p, s > .8 && !f ? [A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z] : null]);
    }
  });
  if (!T.length) return L; const un = () => { const v = R() * S; let a = 0, z = T.length - 1; while (a < z) { const m = a + z >> 1; T[m][6] < v ? a = m + 1 : z = m; } const t = T[a], V = t[7]; if (!V) return t; let u = R(), w = R(); if (u + w > 1) { u = 1 - u; w = 1 - w; } const e = 1 - u - w, q = i => V[i] * e + V[i + 3] * u + V[i + 6] * w; return [q(0), q(1), q(2), t[3], t[4], t[5]]; }; // un grand pan de toit prend feu n'importe où, pas seulement en son milieu
  // bien répartis : parmi quelques points au hasard, on garde le plus loin des autres
  for (let i = 0; i < max; i++) { let q = null, d = -1; for (let k = 0; k < 6; k++) { const c = un(); let m = 1e9; for (const o of L) m = Math.min(m, (o[0] - c[0]) ** 2 + (o[1] - c[1]) ** 2 + (o[2] - c[2]) ** 2); if (m > d) { d = m; q = c; } } if (d < .16) break; L.push(q); } if (PA) L.push(...battants(b));
  const o = L.find(q => q[5]) || L[0]; L.sort((a, b) => Math.hypot(a[0] - o[0], a[1] - o[1], a[2] - o[2]) - Math.hypot(b[0] - o[0], b[1] - o[1], b[2] - o[2])); return L;
}
// combien de foyers brûlent déjà
export const allumes = (b, L) => Math.min(L.length, 2 + b.feu * (L.length - 1));
