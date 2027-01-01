// Ce que tiennent et portent les gens des fêtes : masques de théâtre, thyrses, aulos, phorminx, tambourins, disque, coupes, bâton, et la statue de bois de Dionysos sur son brancard.
// Chaque objet suit l'os de la main ou de la tête, comme les torches : il ne flotte pas et ne glisse pas. Une seule matière pour tous, prête avant de jouer.
import * as THREE from '../lib/three.module.min.js';
import { Os } from './chutes.js';
import { saisir, saisirGauche } from './torches.js';

const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, L12 = 35 * 12, dh = THREE.DataUtils.fromHalfFloat, borne = (v, a, b) => v < a ? a : v > b ? b : v, lisse = (t, a = 0, b = 1) => { t = borne((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = new THREE.Vector3(), W = new THREE.Vector3(), D = new THREE.Vector3(), N = new THREE.Vector3(), E = new THREE.Vector3(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), M = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0), B = new Float64Array(12);
const BOIS = [.20, .12, .06], BUIS = [.52, .36, .17], LIERRE = [.07, .17, .045], BRONZE = [.50, .33, .13], OR = [.72, .50, .16], PEAU = [.74, .68, .56], ENCRE = [.05, .03, .025], TERRE = [.52, .21, .09];

/* ---------- des formes simples, peintes sommet par sommet ---------- */
class Forme {
  constructor() { this.P = []; this.N = []; this.K = []; this.I = []; }
  // une surface : f(u, v) donne un point, k(u, v) sa couleur
  nappe(f, nu, nv, k, nn) { const o = this.P.length / 3, e = 1e-3, A = new THREE.Vector3(), U = new THREE.Vector3(), T = new THREE.Vector3(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = f(u, v); A.set(...p); U.set(...f(u + e, v)).sub(A); const w = v > .5 ? -e : e; T.set(...f(u, v + w)).sub(A); if (w < 0) T.negate(); U.cross(T).normalize(); this.P.push(...p); nn ? this.N.push(...nn(u, v)) : this.N.push(U.x || 0, U.y || 0, U.z || 0); this.K.push(...(typeof k === 'function' ? k(u, v, p) : k)); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i; this.I.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); } return this; }
  // un objet tourné autour d'un axe qui passe par (x, z) : [hauteur, rayon, couleur]
  tour(R, c, n = 10, x = 0, z = 0) { const m = R.length - 1; return this.nappe((u, v) => { const k = Math.min(m - 1e-6, Math.max(0, v * m)), i = Math.floor(k), t = k - i, r = R[i][1] + (R[i + 1][1] - R[i][1]) * t, y = R[i][0] + (R[i + 1][0] - R[i][0]) * t, a = -u * TAU; return [x + C(a) * r, y, z + S(a) * r]; }, n, m, (u, v) => R[Math.round(v * m)][2] || c); }
  tube(P, r, c, n = 6) { for (let i = 1; i < P.length; i++) { const a = new THREE.Vector3(...P[i - 1]), b = new THREE.Vector3(...P[i]), d = b.clone().sub(a), q = new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize()), l = d.length(), t = new THREE.Vector3(); this.nappe((u, v) => { const w = -u * TAU; t.set(C(w) * r, l * v, S(w) * r).applyQuaternion(q).add(a); return [t.x, t.y, t.z]; }, n, 1, c); } return this; }
  geo() { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(this.K, 3)); G.setIndex(this.I); return G; }
}

// le masque couvre toute la tête, cheveux compris : lin et plâtre peints, la bouche ouverte et noire. Blanc pour les femmes, hâlé pour les hommes (Pollux, IV, 133-154)
function masque({ chair, cheveux, barbe = 0, long = 0, lierre = 0, sourit = 0 }) {
  const F = new Forme(), A = [0, 1.704, -.020], R = [.149, .182, .156], tache = (x, y, a, b, rx, ry) => Math.hypot((x - a) / rx, (y - b) / ry), fond = (c, d, t) => c.map((v, i) => v + (d[i] - v) * t);
  // les mailles se serrent sur le visage
  const az = u => { const t = u * 2 - 1, k = Math.abs(t); return Math.sign(t) * (k < .68 ? k / .68 * 1.15 : 1.15 + (k - .68) / .32 * (Math.PI - 1.15)); }, el = v => v < .12 ? -1.5 + v / .12 * .55 : v < .78 ? -.95 + (v - .12) / .66 * 1.45 : .5 + (v - .78) / .22 * 1.03;
  const bouche = (x, y) => tache(x, y - (sourit ? .30 * x * x - .01 : -.22 * x * x), 0, -.50, .20, .105), oeil = (x, y) => tache(Math.abs(x), y, .33, .10, .125, .070), bord = (x, y, z) => lisse(z, .40, .56) * (1 - lisse(y, .40, .50)) * lisse(y, -.93, -.84);
  const point = (u, v) => { const a = az(u), e = el(v), ce = C(e), x = S(a) * ce, y = S(e), z = C(a) * ce, f = bord(x, y, z); let k = 1 + .05 * (1 - f) * (1 + .55 * S(a * 12 + 2 * S(y * 7)) * ce);
    k += f * (Math.exp(-((x / .085) ** 2)) * lisse(y, -.24, -.12) * (1 - lisse(y, .02, .30)) * .10 + Math.exp(-(((y - .27 + .25 * x * x) / .06) ** 2)) * .030 * lisse(.62 - Math.abs(x), 0, .15) - .045 * (1 - lisse(oeil(x, y), .5, 1.2)) - .05 * (1 - lisse(bouche(x, y), .5, 1.2)) + .020 * Math.exp(-(((bouche(x, y) - 1.35) / .25) ** 2))); if (barbe) k += .12 * lisse(-y, .60, .95) * lisse(z, -.2, .2);
    let px = A[0] + x * R[0] * k, py = A[1] + y * R[1] * k, pz = A[2] + z * R[2] * k; if (long && z < .42) { const l = lisse(-y, .0, .85) * lisse(-z, -.42, -.1); py -= l * .12; pz -= .03 * l; } return [px, py, pz]; };
  const teint = (u, v) => { const a = az(u), e = el(v), ce = C(e), x = S(a) * ce, y = S(e), z = C(a) * ce, f = bord(x, y, z), meche = cheveux.map(c => c * (.80 + .34 * S(a * 12 + 2 * S(y * 7)))); let c = fond(meche, chair, f); const joue = Math.exp(-((Math.abs(x) - .42) ** 2 + (y + .14) ** 2) * 24) * .20 * f; c = [c[0], c[1] * (1 - joue), c[2] * (1 - joue * 1.3)];
    if (barbe) c = fond(c, meche, lisse(-y, .60, .68) * lisse(z, -.1, .1)); if (f > .5) { c = fond(c, [.40, .11, .07], 1 - lisse(bouche(x, y), 1.25, 1.55)); c = fond(c, ENCRE, 1 - lisse(bouche(x, y), .95, 1.15)); c = fond(c, ENCRE, 1 - lisse(oeil(x, y), .95, 1.25)); c = fond(c, cheveux.map(v => v * .6), (1 - lisse(Math.abs(y - .27 + .25 * x * x), .025, .055)) * lisse(Math.abs(x), .09, .13) * (1 - lisse(Math.abs(x), .52, .62))); }
    if (lierre && y > .47 && y < .70) c = fond(c, S(a * 19) * S(y * 60) > -.1 ? LIERRE : [.12, .22, .055], .92); return c; };
  return F.nappe(point, 40, 34, teint).geo();
}
const FORMES = {
  masqueF: [30, () => masque({ chair: [.80, .74, .64], cheveux: [.10, .055, .03], long: 1, lierre: 1 })], // une bacchante : blanche, les cheveux défaits, couronnée de lierre
  masqueD: [3, () => masque({ chair: [.78, .66, .52], cheveux: [.34, .19, .07], long: 1, lierre: 1, sourit: 1 })], // Dionysos : des boucles blondes, un sourire
  masqueR: [3, () => masque({ chair: [.56, .33, .20], cheveux: [.045, .03, .025], barbe: 1 })], // un roi, brun et barbu
  masqueV: [3, () => masque({ chair: [.66, .50, .38], cheveux: [.66, .64, .60], barbe: 1, lierre: 1 })], // un vieillard, blanc de cheveux
  // le thyrse : une hampe de férule, une pomme de pin, du lierre
  thyrse: [34, () => { const F = new Forme().tour([[-.62, .001], [-.62, .013], [.62, .012]], BUIS, 7).tour([[.60, .012], [.63, .046], [.69, .058], [.76, .046], [.83, .018], [.85, .001]], [.34, .20, .08], 9); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = .55 - i * .035, c = C(a), s = S(a), r = .012, l = .085; F.nappe((u, v) => { const w = (v - .5) * .075 * S(Math.PI * Math.min(1, u * .94 + .06)), q = r + l * u; return [c * q - s * w, y + .05 * S(u * 2.6) - .05 * u, s * q + c * w]; }, 2, 2, i % 3 ? LIERRE : [.11, .23, .06], () => [c * .5, .85, s * .5]); } return F.geo(); }],
  aulos: [16, () => new Forme().tour([[0, .004, ENCRE], [.035, .007, BUIS], [.045, .0125], [.10, .0105], [.50, .0115], [.505, .0165], [.52, .0165], [.52, .001, ENCRE]], BUIS, 7).geo()],
  tambourin: [14, () => new Forme().tour([[-.030, .175, BRONZE], [-.032, .185, TERRE], [.032, .185, TERRE], [.030, .172, PEAU], [.026, .10, PEAU], [.026, .001, PEAU]], TERRE, 20).tour([[-.030, .176, PEAU], [-.022, .001, PEAU]].reverse(), PEAU, 20).geo()],
  disque: [6, () => new Forme().tour([[-.012, .001], [-.012, .085], [0, .112], [.012, .085], [.012, .001]], BRONZE, 18).geo()],
  // une coupe à deux anses
  coupe: [30, () => { const F = new Forme().tour([[-.055, .034, ENCRE], [-.050, .036, ENCRE], [-.040, .012, ENCRE], [-.012, .014, ENCRE], [.006, .060, TERRE], [.030, .088, ENCRE], [.040, .090, TERRE], [.034, .080, ENCRE], [.022, .060, [.17, .02, .045]], [.022, .001, [.17, .02, .045]]], ENCRE, 14); for (const s of [-1, 1]) F.tube([[s * .080, .012, 0], [s * .125, .030, 0], [s * .125, .046, 0], [s * .086, .034, 0]], .006, ENCRE, 5); return F.geo(); }],
  baton: [6, () => new Forme().tour([[-1.02, .001], [-1.02, .016], [-.2, .014], [.28, .019], [.30, .024], [.325, .001]], BOIS, 7).geo()],
  // la phorminx d'Homère : une caisse arrondie, deux bras, un joug, des cordes de boyau
  phorminx: [6, () => { const F = new Forme(), cai = (z, s) => F.nappe((u, v) => { const a = Math.PI * (1 + u), r = v; return [C(a) * .165 * r, -.02 + S(a) * .17 * r, z + s * .018 * (1 - v * v)]; }, 12, 3, [.44, .27, .10]); cai(.028, 1); F.nappe((u, v) => { const a = Math.PI * (2 - u), r = v; return [C(a) * .165 * r, -.02 + S(a) * .17 * r, -.028]; }, 12, 2, [.36, .21, .08]); F.nappe((u, v) => { const a = Math.PI * (1 + u); return [C(a) * .165, -.02 + S(a) * .17, .028 - .056 * v]; }, 12, 1, BOIS); F.nappe((u, v) => [.165 - .33 * u, -.02, .028 - .056 * v], 1, 1, BOIS); for (const s of [-1, 1]) F.tube([[s * .150, -.03, 0], [s * .175, .10, 0], [s * .150, .22, .01], [s * .135, .34, 0]], .013, [.46, .30, .12], 6); F.tube([[-.18, .30, 0], [.18, .30, 0]], .011, OR, 6); for (let i = 0; i < 4; i++) F.tube([[-.055 + i * .037, -.11, .046], [-.075 + i * .05, .30, .012]], .0022, [.80, .76, .62], 3); return F.geo(); }],
  // la vieille statue de bois, un poteau vêtu et masqué comme sur les vases des Lénéennes, debout sur son brancard
  xoanon: [3, () => { const F = new Forme(), BX = (x, y, z, w, h, d, c) => { const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const [a, b] = p[i], [e, f] = p[(i + 1) % 4]; F.nappe((u, v) => [x + (a + (e - a) * (1 - u)) * w / 2, y + v * h, z + (b + (f - b) * (1 - u)) * d / 2], 1, 1, c); } F.nappe((u, v) => [x + (u - .5) * w, y + h, z + (.5 - v) * d], 1, 1, c); };
    for (const s of [-1, 1]) F.tube([[-1.18, .05, s * .34], [1.18, .05, s * .34]], .032, BOIS, 7); BX(0, .02, 0, 1.0, .09, .72, [.30, .19, .09]); BX(0, .11, 0, .52, .10, .46, [.42, .28, .12]);
    const pli = a => 1 + .07 * S(a * 9) + .03 * S(a * 17 + 1); F.nappe((u, v) => { const a = -u * TAU, r = (.215 - .075 * v + .03 * (1 - v) ** 3) * pli(a); return [C(a) * r * 1.08, .21 + v * .86, S(a) * r * .86]; }, 40, 6, (u, v) => v > .97 || v < .12 ? OR : [.56, .31, .055]); F.nappe((u, v) => { const a = -u * TAU, r = .150 * (1 - v) + .05 * v; return [C(a) * r * 1.25, 1.07 + v * .12, S(a) * r]; }, 16, 2, [.56, .31, .055]);
    { const m = masque({ chair: [.50, .20, .10], cheveux: [.06, .035, .025], barbe: 1, lierre: 1, sourit: 1 }), P = m.attributes.position, Nn = m.attributes.normal, K = m.attributes.color, o = F.P.length / 3; for (let i = 0; i < P.count; i++) { F.P.push(P.getX(i) * 1.05, (P.getY(i) - 1.708) * 1.05 + 1.35, (P.getZ(i) + .018) * 1.05 + .01); F.N.push(Nn.getX(i), Nn.getY(i), Nn.getZ(i)); F.K.push(K.getX(i), K.getY(i), K.getZ(i)); } for (const i of m.index.array) F.I.push(o + i); }
    for (let i = 0; i < 12; i++) { const a = i * 2.4, y = .30 + i * .066, c = C(a), s = S(a), q = .235 - .006 * i; F.nappe((u, v) => [c * (q + .07 * u) - s * (v - .5) * .09, y + .06 * u - .09 * u * u, s * (q + .05 * u) + c * (v - .5) * .09], 1, 1, i % 2 ? LIERRE : [.12, .24, .06], () => [c * .6, .8, s * .6]); } return F.geo(); }, 1],
};
const MASQUES = { masqueF: 1, masqueD: 1, masqueR: 1, masqueV: 1 }, LOIN = { coupe: 2600, aulos: 4200, disque: 9000, tambourin: 7000, phorminx: 7000, thyrse: 14000, baton: 9000 };

export class Accessoires {
  constructor(sc) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .06, side: THREE.DoubleSide }); this.L = {};
    for (const k in FORMES) { const [n, f, ombre] = FORMES[k], e = new THREE.InstancedMesh(f(), m, n); e.instanceMatrix.setUsage(THREE.DynamicDrawUsage); e.frustumCulled = false; e.castShadow = !!ombre; e.receiveShadow = true; e.count = 0; e.visible = false; sc.add(e); this.L[k] = e; }
  }
  vider() { for (const k in this.L) this.L[k].count = 0; }
  un(k, m) { const e = this.L[k]; if (e.count < e.instanceMatrix.count) e.setMatrixAt(e.count++, m); }
  os(rg, b, f0, f1, mx) { const T = Os[rg].D; B.fill(0); for (const [f, p] of mx < .995 ? [[f0, 1 - mx], [f1, mx]] : [[f1, 1]]) { const i = Math.floor(f), q = f - i, c = (i * 35 + b) * 12; for (let k = 0; k < 12; k++) B[k] += p * (q < .001 ? dh(T[c + k]) : dh(T[c + k]) * (1 - q) + dh(T[c + L12 + k]) * q); } return B; }
  // un objet posé, ou qui vole, sans personne : o.x, o.y, o.z, cap, tang, roul, ech
  poser(k, o) { M.compose(V.set(o.x, o.y, o.z), Q.setFromEuler(EU.set(o.tang || 0, o.cap || 0, o.roul || 0, 'YXZ')), W.setScalar(o.ech || 1)); this.un(k, M); }
  // quelqu'un vient d'être dessiné ici, dans cette pose : ses objets suivent ses os
  porter(a, rg, x, y, z, cap, tang, roul, ec, f0, f1, mx, m) {
    for (const k of a.objets) {
      if (MASQUES[k]) { const b = this.os(rg, 5, f0, f1, mx); M.set(b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[8], b[9], b[10], b[11], 0, 0, 0, 1); N.set(x, y, z); M.premultiply(new THREE.Matrix4().compose(N, Q.setFromEuler(EU.set(tang, cap, roul, 'YXZ')), W.setScalar(ec))); this.un(k, M); continue; }
      if (m > LOIN[k]) continue; const c = C(cap), s = S(cap);
      if (k === 'aulos') { const b = this.os(rg, 5, f0, f1, mx), my = rg === 'f' ? 1.545 : 1.612, mz = rg === 'f' ? .088 : .096; N.set(b[1] * my + b[2] * mz + b[3], b[5] * my + b[6] * mz + b[7], b[9] * my + b[10] * mz + b[11]).multiplyScalar(ec); const bx = x + N.x * c + N.z * s, by = y + N.y, bz = z - N.x * s + N.z * c; for (const g of [0, 1]) { const [v] = (g ? saisirGauche : saisir)(rg, x, y, z, cap, tang, roul, ec, f0, f1, mx, 0, 0, 0); D.set(v.x - bx, v.y + .012 * ec - by, v.z - bz).normalize(); M.compose(N.set(bx, by, bz), Q.setFromUnitVectors(Y, D), W.setScalar(ec)); this.un(k, M); } continue; }
      if (k === 'tambourin') { const [v] = saisirGauche(rg, x, y, z, cap, tang, roul, ec, f0, f1, mx, 0, 0, 0); D.set(-c * .88 + s * .30, .12, s * .88 + c * .30).normalize(); M.compose(N.copy(v).addScaledVector(D, .02 * ec).add(E.set(0, .15 * ec, 0)), Q.setFromUnitVectors(Y, D), W.setScalar(ec)); this.un(k, M); continue; }
      if (k === 'phorminx') { const b = this.os(rg, 3, f0, f1, mx), X = .145, Yy = 1.235, Z = .215; N.set(b[0] * X + b[1] * Yy + b[2] * Z + b[3], b[4] * X + b[5] * Yy + b[6] * Z + b[7], b[8] * X + b[9] * Yy + b[10] * Z + b[11]).multiplyScalar(ec); M.compose(D.set(x + N.x * c + N.z * s, y + N.y, z - N.x * s + N.z * c), Q.setFromEuler(EU.set(-.10, cap + .25, -.16, 'YXZ')), W.setScalar(ec)); this.un(k, M); continue; }
      const droit = k === 'coupe' || k === 'disque', [v, d] = saisir(rg, x, y, z, cap, tang, roul, ec, f0, f1, mx, k === 'thyrse' ? -.20 : 0, k === 'thyrse' ? .22 : .05, 0); if (k === 'disque') d.set(c, .15, -s).normalize(); N.copy(v); if (droit) N.y += k === 'coupe' ? .050 * ec : 0;
      if (k === 'disque') N.y -= .03 * ec; M.compose(N, Q.setFromUnitVectors(Y, D.copy(d)), W.setScalar(ec)); if (k === 'baton') { /* il touche la terre, quelle que soit la hauteur de la main */ const h = Math.max(.3, (v.y - y - (a.bas || 0)) / 1.02); M.scale(E.set(ec, h, ec).divideScalar(ec)); } this.un(k, M);
    }
  }
  envoyer() { for (const k in this.L) { const e = this.L[k]; e.visible = e.count > 0; if (e.count) { e.instanceMatrix.clearUpdateRanges(); e.instanceMatrix.addUpdateRange(0, e.count * 16); e.instanceMatrix.needsUpdate = true; } } }
}
