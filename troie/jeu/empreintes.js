// L'empreinte au sol de tout ce qui est posé : murs, colonnes, étals, rochers. Une grille d'un demi-mètre, tirée des vrais objets, que des épaules et un bouclier ne touchent pas.
import * as THREE from '../lib/three.module.min.js';
import { LX, LZ, hauteur, mur } from './monde.js';

const NX = LX * 2 + 1, NZ = LZ * 2 + 1, FX = LX * 4, FZ = LZ * 4, fin = new Uint8Array(FX * FZ), BAS = .35, HAUT = 1.8, objets = new Map(), v = new THREE.Vector3(), N = new THREE.Matrix4(), PX = new Float32Array(6), PZ = new Float32Array(6);
// ce qu'un objet occupe entre le genou et l'épaule d'un homme : chaque facette est coupée à cette hauteur, puis son bord est suivi au sol
const relever = (m, cases, M = m.matrixWorld) => {
  const g = m.geometry, p = g.attributes.position, I = g.index, n = p.count, W = new Float32Array(n * 3), S = new Float32Array(n); let bas = 1e9;
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); W[i * 3] = v.x; W[i * 3 + 2] = v.z; if (Math.abs(v.x) >= LX - 1 || Math.abs(v.z) >= LZ - 1) { S[i] = 1e4; continue; } W[i * 3 + 1] = v.y; S[i] = v.y - hauteur(v.x, v.z); if (S[i] < bas) bas = S[i]; }
  if (bas > HAUT) return; const q = I ? I.count : n;
  for (let t = 0; t + 2 < q; t += 3) {
    const a = I ? I.getX(t) : t, b = I ? I.getX(t + 1) : t + 1, c = I ? I.getX(t + 2) : t + 2, ha = S[a], hb = S[b], hc = S[c]; if (ha > 5e3 || hb > 5e3 || hc > 5e3 || ha > HAUT && hb > HAUT && hc > HAUT || ha < BAS && hb < BAS && hc < BAS) continue;
    let k = 0; const T = [a, b, c]; for (let e = 0; e < 3; e++) { const i = T[e], j = T[(e + 1) % 3], hi = S[i], hj = S[j], x0 = W[i * 3], z0 = W[i * 3 + 2], dx = W[j * 3] - x0, dz = W[j * 3 + 2] - z0; let u0 = 0, u1 = 1; const d = hj - hi; if (Math.abs(d) > 1e-6) { const p0 = (BAS - hi) / d, p1 = (HAUT - hi) / d; u0 = Math.max(0, Math.min(p0, p1)); u1 = Math.min(1, Math.max(p0, p1)); } else if (hi < BAS || hi > HAUT) continue; if (u1 < u0) continue; PX[k] = x0 + dx * u0; PZ[k++] = z0 + dz * u0; PX[k] = x0 + dx * u1; PZ[k++] = z0 + dz * u1; }
    for (let i = 0; i < k; i++) { const j = (i + 1) % k, x0 = PX[i], z0 = PZ[i], dx = PX[j] - x0, dz = PZ[j] - z0, r = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / .35); for (let s = 0; s <= r; s++) { const w = r ? s / r : 0; cases.add(Math.floor((z0 + dz * w + LZ) * 2) * FX + Math.floor((x0 + dx * w + LX) * 2)); } }
  }
};
const contour = C => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const k of C) { const i = k % FX, j = k / FX | 0; if (i < a) a = i; if (i > b) b = i; if (j < c) c = j; if (j > d) d = j; } return [(a + b) / 4 - LX, (c + d) / 4 - LZ, Math.max(b - a, d - c) / 4 + 2]; }; // milieu et portée : les chemins d'alentour sont à revoir
export const objetsGraves = objets, graver = o => { if (objets.has(o)) return; const L = new Set(); o.updateWorldMatrix(true, true); o.traverse(m => { if (!m.isMesh || m.isSkinnedMesh || m.userData.mobile || !m.castShadow && !m.userData.fixe || !m.geometry.attributes.position) return; if (!m.isInstancedMesh) return relever(m, L); if (m.geometry.attributes.position.count > 200) return; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, N); relever(m, L, N.premultiply(m.matrixWorld)); } }); if (!L.size) return; const C = Int32Array.from(L); for (const c of C) fin[c]++; objets.set(o, C); return contour(C); };
export const effacer = o => { const C = objets.get(o); if (!C) return; for (const c of C) fin[c]--; objets.delete(o); return contour(C); };
// un pan est tombé : là où ici(x, z) est vrai, on passe
export const percer = (o, ici) => { const C = objets.get(o), T = []; if (C) objets.set(o, C.filter(c => { if (!ici((c % FX + .5) / 2 - LX, ((c / FX | 0) + .5) / 2 - LZ)) return true; fin[c]--; T.push(c); return false; })); return T; };
// le pan est relevé : on ne passe plus
export const boucher = (o, T) => { const C = objets.get(o); if (!C || !T.length) return; for (const c of T) fin[c]++; const N = new Int32Array(C.length + T.length); N.set(C); N.set(T, C.length); objets.set(o, N); };
// ce point est-il pris, ou frôlé à moins de e ?
export const plein = (x, z) => { const i = Math.floor((x + LX) * 2), j = Math.floor((z + LZ) * 2); return i >= 0 && j >= 0 && i < FX && j < FZ && fin[j * FX + i] > 0; };
export const frole = (x, z, e) => plein(x, z) || plein(x + e, z + e) || plein(x + e, z - e) || plein(x - e, z + e) || plein(x - e, z - e);
// un corps large de r touche-t-il quelque chose, et de combien faut-il l'en écarter ? [x, z], relu à chaque appel
const O = [0, 0]; export const ecarter = (x, z, r) => {
  let a = 0, b = 0, c = 0, d = 0, n = 0; const coin = (cx, cz, h) => { const u = x - Math.max(cx - h, Math.min(cx + h, x)), w = z - Math.max(cz - h, Math.min(cz + h, z)), l = Math.hypot(u, w); if (l >= r || l < 1e-3) return; const k = (r - l) / l, ex = u * k, ez = w * k; n++; if (ex > a) a = ex; else if (ex < b) b = ex; if (ez > c) c = ez; else if (ez < d) d = ez; };
  { const i0 = Math.floor((x - r + LX) * 2), i1 = Math.floor((x + r + LX) * 2), j0 = Math.floor((z - r + LZ) * 2), j1 = Math.floor((z + r + LZ) * 2); if (i0 < 0 || j0 < 0 || i1 >= FX || j1 >= FZ) return null; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (fin[j * FX + i]) coin((i + .5) / 2 - LX, (j + .5) / 2 - LZ, .25); }
  { const i0 = Math.round(x - r), i1 = Math.round(x + r), j0 = Math.round(z - r), j1 = Math.round(z + r); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (i > -LX && j > -LZ && i < LX && j < LZ && mur[(j + LZ) * NX + i + LX] > 0) coin(i, j, .5); }
  if (!n) return null; O[0] = a + b; O[1] = c + d; return O; }; // pris entre deux murs, il passe au milieu
