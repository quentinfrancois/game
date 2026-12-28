// Vus de loin, un homme ou un cheval n'a pas besoin de deux mille facettes : la même silhouette tient en quelques centaines.
// Ces corps légers servent aux rangs éloignés, aux ombres portées et aux silhouettes derrière les murs.
import * as THREE from '../lib/three.module.min.js';
import { MeshoptSimplifier as S } from '../lib/meshopt_simplifier.js';

const pret = S.supported ? S.ready.then(() => true, () => false) : Promise.resolve(false);

// les seuls sommets utiles, recopiés à part : la carte graphique lit dix fois moins de mémoire
function serrer(geo, I) {
  const n = geo.attributes.position.count, vers = new Int32Array(n).fill(-1), de = [], J = new Uint16Array(I.length);
  for (let i = 0; i < I.length; i++) { const v = I[i]; if (vers[v] < 0) { vers[v] = de.length; de.push(v); } J[i] = vers[v]; }
  const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(J, 1));
  for (const k in geo.attributes) {
    const a = geo.attributes[k], inter = a.isInterleavedBufferAttribute, src = inter ? a.data.array : a.array, pas = inter ? a.data.stride : a.itemSize, dec = inter ? a.offset : 0, large = inter ? 4 : a.itemSize, D = new src.constructor(de.length * large);
    for (let i = 0; i < de.length; i++) for (let c = 0; c < Math.min(large, pas); c++) D[i * large + c] = src[de[i] * pas + dec + c];
    g.setAttribute(k, inter ? new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(D, 4), a.itemSize, 0, a.normalized) : new THREE.BufferAttribute(D, large, a.normalized));
  }
  return g;
}

// les pièces d'un corps : tout ce qui se touche va ensemble
function pieces(I, P) {
  const n = P.count, cle = new Map(), id = new Int32Array(n), pere = []; const ra = i => { while (pere[i] !== i) i = pere[i] = pere[pere[i]]; return i; };
  for (const v of I) { if (id[v]) continue; const k = `${Math.round(P.getX(v) * 4000)},${Math.round(P.getY(v) * 4000)},${Math.round(P.getZ(v) * 4000)}`; let q = cle.get(k); if (!q) { q = pere.length + 1; pere.push(q - 1); cle.set(k, q); } id[v] = q; }
  for (let i = 0; i < I.length; i += 3) { const a = ra(id[I[i]] - 1); pere[ra(id[I[i + 1]] - 1)] = a; pere[ra(id[I[i + 2]] - 1)] = a; }
  const L = new Map(); for (let i = 0; i < I.length; i += 3) { const r = ra(id[I[i]] - 1); let q = L.get(r); if (!q) L.set(r, q = { I: [], a: [9, 9, 9], b: [-9, -9, -9] }); for (let e = 0; e < 3; e++) { const v = I[i + e]; q.I.push(v); [P.getX(v), P.getY(v), P.getZ(v)].forEach((c, k) => { q.a[k] = Math.min(q.a[k], c); q.b[k] = Math.max(q.b[k], c); }); } }
  return [...L.values()];
}
// geo : le plus léger des corps existants ; faces : ce que l'on vise. Rend le corps d'origine si l'appareil ne sait pas faire
export async function alleger(geo, faces, ecart = .05) {
  if (!geo?.index || !geo.attributes.uv || !await pret) return geo; const I = geo.index.array, P = geo.attributes.position; if (I.length <= faces * 3.6) return geo;
  const U = geo.attributes.uv, N = P.count, at = new Float32Array(N * 2); for (let i = 0; i < N; i++) { at[i * 2] = U.getX(i); at[i * 2 + 1] = U.getY(i); }
  const reduire = (L, n, opt) => S.simplifyWithAttributes(new Uint32Array(L), P.array, 3, at, 2, [.35, .35], null, n * 3, ecart, opt)[0];
  try {
    // lances, épées, arcs et cimiers gardent leur longueur : de loin, ce sont eux qui dessinent une armée
    const corps = [], armes = []; for (const q of pieces(I, P)) { const d = q.b.map((v, k) => v - q.a[k]).sort((a, b) => a - b); const u = U.getX(q.I[0]) * 2048, v = U.getY(q.I[0]) * 2048, cimier = u >= 1920 && v >= 1536 && v < 1664; if (cimier && q.I.length > 90) armes.push([...reduire(q.I, 30, [])]); else if (cimier || d[2] > .55 && d[1] < d[2] * .34) armes.push(q.I.length > 60 ? [...reduire(q.I, 20, [])] : q.I); else corps.push(...q.I); }
    const A = armes.flat(), R = reduire(corps, Math.max(200, faces - A.length / 3), ['Prune', 'Permissive']); if (R.length < 90) return geo;
    const J = new Uint32Array(R.length + A.length); J.set(R); J.set(A, R.length); return serrer(geo, J);
  } catch { return geo; }
}

// la même matière sans les détails que personne ne voit à cinquante mètres : trame des étoffes, plis, grain, relief
export function matLoin(m) {
  const l = m.clone(), cle = m.customProgramCacheKey() + '|loin'; l.normalMap = null; l.defines = { ...m.defines, LOIN: '' }; l.onBeforeCompile = m._obc; l.customProgramCacheKey = () => cle; return l;
}
// les chevaux
export async function allegerChevaux(ch) { ch.loin = await alleger(ch.geos[2], 380); ch.matLoin = ch.loin === ch.geos[2] ? null : matLoin(ch.mats[2][0]); }
