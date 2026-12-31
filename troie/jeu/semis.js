// Rochers et cailloux : la carte en compte des milliers, on ne dessine que ceux que l'on voit.
import * as THREE from '../lib/three.module.min.js';

export class Semis {
  // m : un maillage répété, déjà rempli et déjà entré dans les ombres fixes ; il garde ses places d'origine à part
  constructor(m) { this.m = m; this.rayon = (m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere)).radius; m.frustumCulled = false; this.relire(); }
  relire() {
    const m = this.m, n = this.n = m.userData.plein ?? m.count, T = this.T = m.instanceMatrix.array.slice(0, n * 16), R = this.R = new Float32Array(n); m.userData.neuf = false;
    for (let i = 0; i < n; i++) { const o = i * 16; R[i] = this.rayon * Math.sqrt(Math.max(T[o] ** 2 + T[o + 1] ** 2 + T[o + 2] ** 2, T[o + 4] ** 2 + T[o + 5] ** 2 + T[o + 6] ** 2, T[o + 8] ** 2 + T[o + 9] ** 2 + T[o + 10] ** 2)); }
    if (!m.userData.trie) { m.userData.trie = true; m.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.array.length), 16); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } this.vu = null;
  }
  // les places que l'on déblaie pour bâtir : leurs pierres disparaissent, et leur ombre avec elles
  oter(dedans) {
    const T = this.T, F = this.m.userData.fixe?.instanceMatrix, L = []; for (let i = 0; i < this.n; i++) { const o = i * 16; if (!this.R[i] || !dedans(T[o + 12], T[o + 14])) continue; L.push([T[o + 12], T[o + 13], T[o + 14], this.R[i]]); this.R[i] = 0; for (let e = 0; e < 11; e++) { T[o + e] = 0; if (F) F.array[o + e] = 0; } } if (L.length) { this.vu = null; if (F) F.needsUpdate = true; } return L;
  }
  trier(cam, fr) {
    const m = this.m; if (m.userData.neuf) this.relire(); const E = cam.matrixWorld.elements, V = this.vu; if (V && Math.abs(V[0] - E[12]) + Math.abs(V[1] - E[13]) + Math.abs(V[2] - E[14]) < .02 && Math.abs(V[3] - E[8]) + Math.abs(V[4] - E[9]) + Math.abs(V[5] - E[10]) < .0004) return; this.vu = [E[12], E[13], E[14], E[8], E[9], E[10]];
    const T = this.T, R = this.R, A = m.instanceMatrix.array, P = fr.planes, cx = E[12], cy = E[13], cz = E[14]; let k = 0;
    for (let i = 0; i < this.n; i++) {
      const o = i * 16, x = T[o + 12], y = T[o + 13], z = T[o + 14], r = R[i]; if ((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 > r * r * 490000) continue; // moins de deux points à l'écran
      let q = 0; for (; q < 5; q++) { const p = P[q], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -r) break; } if (q < 5) continue;
      for (let e = 0; e < 16; e++) A[k * 16 + e] = T[o + e]; k++;
    }
    m.count = k; m.visible = k > 0; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, k * 16); m.instanceMatrix.needsUpdate = true;
  }
}
