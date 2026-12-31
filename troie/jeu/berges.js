// Les berges des douves : un fossé creusé à la main dans la prairie, jamais deux fois la même largeur. Il s'élargit en mare là où le terrain est libre, se resserre ailleurs, et n'est maçonné qu'au droit des ponts.
import * as THREE from '../lib/three.module.min.js'; import { bruit, lisse } from './monde.js'; import { geoRoche } from './nature.js';

const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, mel = (a, b, t) => a + (b - a) * t, borne = (v, a, b) => v < a ? a : v > b ? b : v;
export const E0 = 6.6, E1 = 12, FOND = 2.4, NIV = .78; // du mur au bord de l'eau et à l'autre rive, devant un pont ; la profondeur, et le niveau sous la cour
export const hasard = g => { g = g % 2147483646 + 1; return () => (g = (g * 16807) % 2147483647) / 2147483647; };
// une courbe qui se referme sur elle-même au bout du tour : [nombre d'ondes, force]
const onde = (R, L) => { const Q = L.map(([k, a]) => [k, a, R() * TAU]); return t => { let v = 0; for (const [k, a, p] of Q) v += a * S(TAU * k * t + p); return v; }; };

/* ----- le tracé : pour chaque mètre du tour, les deux rives et la pente des deux berges ----- */
// portes : [où, demi-largeur] ; coins : où sont les tours ; libre(s) : jusqu'où le terrain est libre
export function tracer(L, portes, coins, libre, graine) {
  const n = Math.round(L), R = hasard(graine), loin = (a, b) => { const e = Math.abs(a - b) % L; return Math.min(e, L - e); }, o1 = onde(R, [[2, .7], [3, .8], [5, 1.0], [7, .8], [11, .55], [17, .4]]), o2 = onde(R, [[2, .35], [4, .5], [7, .5], [11, .4], [16, .3]]), o3 = onde(R, [[3, .5], [5, .5], [9, .5]]), o4 = onde(R, [[4, .5], [6, .5], [10, .5]]);
  const A = new Float32Array(n), B = new Float32Array(n), PA = new Float32Array(n), PB = new Float32Array(n), W = new Float32Array(n), F = new Float32Array(n); for (let i = 0; i < n; i++) F[i] = libre(i / n * L);
  // une ou deux mares, là où il y a le plus de place et loin des ponts
  const M = []; for (const [f, l] of [[4.6, 11], [3.0, 7]]) { let m = 0, q = -1; for (let k = 0; k < 40; k++) { const s = R() * L, d = Math.min(...portes.map(p => loin(s, p[0]) - p[1]), ...M.map(p => loin(s, p[0]) - 16), 60), v = Math.min(F[Math.floor(s / L * n) % n], 19) + borne(d, 0, 22) * .3 + R() * 1.5; if (d > l && v > m) { m = v; q = s; } } if (q >= 0) M.push([q, f, l]); }
  for (let i = 0; i < n; i++) {
    const t = i / n, s = t * L, dp = Math.min(99, ...portes.map(p => loin(s, p[0]) - p[1])), dc = Math.min(...coins.map(q => loin(s, q))), w = W[i] = lisse(dp, 1.6, 7.5); let b = 12.5 + o1(t) * 1.15; for (const [q, f, l] of M) b += f * Math.exp(-((loin(s, q) / l) ** 2) * 1.4); let a = 6.3 + o2(t) * 1.05;
    a = borne(a, mel(6.9, 5.2, lisse(dc, 4, 9)), 8.2); /* au pied d'une tour, la place de passer */ b = borne(b, a + 4.3, 17.5); b = Math.max(a + 3.6, Math.min(b, F[i] - 1.4)); A[i] = mel(E0, a, w); B[i] = mel(E1, b, w); PA[i] = borne(3.0 + o3(t) * 1.3, 2.2, 4.4); PB[i] = Math.min(borne(4.6 + o4(t) * 2.6, 2.8, 7.4), (b - a) * .95);
  }
  for (const T of [A, B, PB]) for (let k = 0; k < 2; k++) { const V = T.slice(); for (let i = 0; i < n; i++) T[i] = mel(V[i], (V[(i + n - 1) % n] + V[i] * 2 + V[(i + 1) % n]) / 4, W[i]); }
  return { n, L, A, B, PA, PB, W };
}
// les deux rives à la distance s du départ : on réemploie toujours le même objet
const Q = { a: 0, b: 0, pa: 0, pb: 0, w: 0 };
export const rives = (r, s) => { let t = s / r.L % 1; if (t < 0) t += 1; t *= r.n; const i = Math.floor(t) % r.n, j = (i + 1) % r.n, k = t - Math.floor(t); Q.a = mel(r.A[i], r.A[j], k); Q.b = mel(r.B[i], r.B[j], k); Q.pa = mel(r.PA[i], r.PA[j], k); Q.pb = mel(r.PB[i], r.PB[j], k); Q.w = mel(r.W[i], r.W[j], k); return Q; };
// le fil des rives tremble : petits caps, petites anses (x, z : le terrain ; sage devant les ponts)
export const gauchir = (x, z, e, w) => e + w * (.35 + .65 * lisse(e, 5, 10)) * ((bruit(x * .29 + 5, z * .29) - .5) * 1.7 + (bruit(x * .11, z * .11 + 9) - .5) * 1.0);
// 0 la berge, 1 le fond : pentes douces partout, à pic devant les ponts où la pierre tient la terre
export const creuse = (q, e) => { const { a, b, pa, pb, w } = q, a0 = mel(5.5, a - .38 * pa, w), b1 = mel(13.1, b + .38 * pb, w); return e <= a0 || e >= b1 ? 0 : lisse(e, a0, mel(6.5, a + .62 * pa, w)) * (1 - lisse(e, mel(12.1, b - .62 * pb, w), b1)); };
export const crete = q => mel(13.1, q.b + .38 * q.pb, q.w); // où la berge du dehors rejoint le pré
// la terre du fossé, rejetée au bord : un bourrelet bas qui s'interrompt, et une berge un peu creusée au pied des murs
export const relief = (q, e, x, z) => { const h = crete(q); return q.w * (.95 * lisse(bruit(x * .075 + 3, z * .075), .42, .78) * lisse(e, h - .4, h + 1.8) * (1 - lisse(e, h + 2.4, h + 7)) - .16 * lisse(e, 1.8, 3.4) * (1 - lisse(e, q.a - .5, q.a + .5)) * bruit(x * .33, z * .33) * 2); };

/* ----- la peinture : galets au ras de l'eau, terre battue et herbe qui se mêlent, roseaux par touffes, un chemin devant chaque pont ----- */
// c : la part de profondeur ; e : la distance au mur ; lu : l'écart à l'axe de la porte la plus proche, eg : sa demi-largeur
export function peinture(q, c, e, x, z, lu, eg) {
  const n1 = bruit(x * .9, z * .9), n2 = bruit(x * .23 + 3, z * .23), n3 = bruit(x * .062 + 11, z * .062 + 4), h = crete(q), dehors = e > (q.a + q.b) / 2, gal = lisse(c + (n1 - .5) * .22, .10, .34), sec = borne(lisse(n3 * .7 + n2 * .3, .34, .72) * .85 + .08, 0, 1);
  let t = dehors ? .85 * lisse(n1 * .45 + n2 * .55, .44, .66) * (1 - lisse(e + (n2 - .5) * 4, h - .2, h + 3.2)) : borne(.18 + .75 * lisse(n1 * .5 + n2 * .5, .40, .62) + .6 * (1 - lisse(e + (n1 - .5), .8, 2.4)), 0, .95); const roc = .55 * lisse(n2 * .7 + n1 * .3, .60, .74) * (1 - lisse(Math.abs(c - .12), .10, .30)), ch = (1 - lisse(lu + (n1 - .5) * 2.4, eg * .62, eg + 2.0)) * (1 - lisse(e, h + 4 + n2 * 3, h + 11)); t = Math.max(t, ch * .94);
  const P = [(1 - sec) * (1 - t), sec * (1 - t), t, 0, 0, 0, 0, 0]; for (const [k, v] of [[3, roc * (1 - ch)], [4, gal]]) { for (let i = 0; i < 8; i++) P[i] *= 1 - v; P[k] += v; }
  // les roseaux aiment les anses calmes : par bouquets, les pieds dans l'eau
  const ros = q.w > .75 && c > .03 && c < .52 && bruit(x * .105 + 21, z * .105 + 8) + (n1 - .5) * .22 > .54 ? 1 : 0; const her = dehors || e > 2.8 && bruit(x * .095 + 2, z * .095 + 13) > .60 ? (1 - gal) * (1 - t * .92) : 0; // au pied des murs, l'herbe ne pousse que par places : chaque carré semé coûte à dessiner
  return [(1 - lisse(e + (n2 - .5) * 4, h + 6, h + 11)), P, ros ? .98 : her < .36 ? 0 : her, ros ? 2 : 0];
}

/* ----- les pierres : des rochers à demi noyés, par petits groupes, et un enrochement au pied des culées ----- */
let formes = null; const forme = i => (formes ??= [[41, 1], [57, 1], [83, 1], [29, 2], [71, 2]].map(([g, d]) => geoRoche(g, d)))[i];
export function rochers(L) { // L : [x, y, z, taille, tour, aplati, sorte]
  let nv = 0, ni = 0; for (const p of L) { const g = forme(p[6]); nv += g.attributes.position.count; ni += g.index.count; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), M = new THREE.Matrix4(), E = new THREE.Euler(), V = new THREE.Vector3(), T = new THREE.Vector3(), q = new THREE.Quaternion(), K = new THREE.Vector3(), O = new THREE.Matrix3(); let v = 0, k = 0;
  for (const [x, y, z, r, ry, pl, s] of L) { const g = forme(s), p = g.attributes.position, n = g.attributes.normal; M.compose(T.set(x, y, z), q.setFromEuler(E.set(S(ry * 7) * .25, ry, C(ry * 5) * .25)), K.set(r * 1.15, r * pl, r)); O.getNormalMatrix(M); for (let i = 0; i < g.index.count; i++) I[k++] = g.index.array[i] + v; for (let i = 0; i < p.count; i++, v++) { V.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, v * 3); V.fromBufferAttribute(n, i).applyMatrix3(O).normalize().toArray(N, v * 3); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setIndex(new THREE.BufferAttribute(I, 1)); return G;
}
