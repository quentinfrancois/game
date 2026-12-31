// Ce qui attache les constructions au terrain : ombre et terre tassée au pied des murs, herbes folles, pierres éboulées.
// Et ce que les armées laissent derrière elles : herbe couchée, sol foulé.
import * as THREE from '../lib/three.module.min.js'; import { envoyerLignes, Rangs } from './envoi.js';

const BANDES = 4, CAR = 32, TRAITS = [[2.8, .07], [2.2, .10], [1.65, .15], [1.15, .22], [.7, .30], [.4, .40]], RONDS = [[2.6, .12], [1.7, .22], [1.1, .40]]; // demi-largeur en mètres, force
export const PIED = { uPi: { value: null }, uFo: { value: null } };
const R = Math.random;
export class Ancrage {
  constructor(sc, LX, LZ, hauteur, geo, mat) {
    Object.assign(this, { LX, LZ, hauteur }); const W = this.W = 1024, H = this.H = Math.round(W * LZ / LX), g = this.g = new Uint8Array(W * H);
    // calculée point par point, sans toile : à chaque mur tombé, on n'en renvoie que les lignes changées
    const t = this.t = new THREE.DataTexture(g, W, H, THREE.RedFormat); t.unpackAlignment = 1; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.R = new Rangs(t, g, 'r8'); PIED.uPi.value = t; this.objets = new Map();
    this.max = 1500; const m = this.p = new THREE.InstancedMesh(geo, mat, this.max); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; sc.add(m); this.O = new THREE.Object3D();
    // carte des passages : appui immédiat, usure lente
    const w = this.w = 512, h = this.h = Math.round(w * LZ / LX); this.f = new Uint8Array(w * h * 2); this.a = new Float32Array(w * h * 2); this.tu = 16; this.tw = Math.ceil(w / 16); this.vif = new Set(); const q = this.q = new THREE.DataTexture(this.f, w, h, THREE.RGFormat); q.minFilter = q.magFilter = THREE.LinearFilter; q.needsUpdate = true; PIED.uFo.value = q; this.tic = 0;
  }
  // trace de tout ce qui touche le sol : bords bas des murs, piquets, tours
  poser(o) {
    if (this.objets.has(o)) return; o.updateWorldMatrix(true, true); const L = [], P = [], v = new THREE.Vector3(), n = new THREE.Vector3(); o.traverse(m => { const B = m.geometry?.userData.bords; if (!B) return; for (const [x0, z0, x1, z1, nx, nz, mt, y] of B) { v.set(x0, y, z0).applyMatrix4(m.matrixWorld); const a = v.x, b = v.z; v.set(x1, y, z1).applyMatrix4(m.matrixWorld); n.set(nx, 0, nz).transformDirection(m.matrixWorld); const l = Math.hypot(v.x - a, v.z - b); L.push([a, b, v.x, v.z]);
      if (l > 1.2 && mt !== 1 && mt !== 3) for (let k = l * .42 + R() * .8; k > 0; k--) { if (R() < .35) continue; const t = R(), e = R() * R() * .8 + .04, s = .10 + .30 * R() * R() + (R() < .06 ? .22 : 0), x = a + (v.x - a) * t + n.x * e, z = b + (v.z - b) * t + n.z * e; P.push([x, this.hauteur(x, z) - s * .22, z, s, R() * 6.28, .55 + .5 * R()]); } } });
    this.ranger(o, { L, P }); if (this.vit) this.changer(L); else this.tracer(L);
  }
  oter(o) { const q = this.objets.get(o); if (!q) return; this.objets.delete(o); this.pie = true; if (!q.L.length) return; if (this.vit) this.changer(q.L); else this.repeindre(q.b[0] - 4, q.b[1] - 4, q.b[2] + 4, q.b[3] + 4); }
  ranger(o, q) { const b = q.b = [1e9, 1e9, -1e9, -1e9]; for (const [x, z, u, w] of q.L) { b[0] = Math.min(b[0], x, u); b[1] = Math.min(b[1], z, w); b[2] = Math.max(b[2], x, u); b[3] = Math.max(b[3], z, w); } this.objets.set(o, q); this.pie = true; }
  // en pleine partie, on note les traits venus ou partis : celui qu'on ôte et qu'on remet dans la même image n'a pas bougé
  changer(L) { const C = this.ch ??= new Map(); for (const l of L) { const k = l.join(); if (C.has(k)) C.delete(k); else C.set(k, l); } }
  // puis on refait, quelques carreaux par image, la carte autour d'eux
  rafraichir() {
    this.vit = true; if (this.pie) { this.pie = false; this.pierres(); } const T = this.car ??= new Set(), k = this.W / (2 * this.LX), n = Math.ceil(this.W / CAR); if (this.ch?.size) { for (const l of this.ch.values()) { const Z = this.cadre(Math.min(l[0], l[2]) - 4, Math.min(l[1], l[3]) - 4, Math.max(l[0], l[2]) + 4, Math.max(l[1], l[3]) + 4); if (Z) for (let j = Z[1] / CAR | 0; j * CAR < Z[3]; j++) for (let i = Z[0] / CAR | 0; i * CAR < Z[2]; i++) T.add(j * n + i); } this.ch.clear(); }
    let m = 0; for (const t of T) { if (++m > 8) break; T.delete(t); const x = (t % n) * CAR / k - this.LX, z = (t / n | 0) * CAR / k - this.LZ; this.repeindre(x + .01, z + .01, x + CAR / k - .01, z + CAR / k - .01); }
  }
  // un morceau du monde, de x a..c et z b..d : on l'efface, et tout ce qui y touche encore s'y retrace
  repeindre(a = -this.LX, b = -this.LZ, c = this.LX, d = this.LZ) {
    const Z = this.cadre(a, b, c, d); if (!Z) return; for (let j = Z[1]; j < Z[3]; j++) this.g.fill(0, j * this.W + Z[0], j * this.W + Z[2]); this.R.salir(Z[1], Z[3]);
    for (const { L, b: q } of this.objets.values()) if (q[0] < c + 5 && q[2] > a - 5 && q[1] < d + 5 && q[3] > b - 5) this.tracer(L.filter(l => Math.max(l[0], l[2]) > a - 5 && Math.min(l[0], l[2]) < c + 5 && Math.max(l[1], l[3]) > b - 5 && Math.min(l[1], l[3]) < d + 5), Z); if (this.points) this.semis(this.points.filter(p => p[0] > a - 5 && p[0] < c + 5 && p[1] > b - 5 && p[1] < d + 5), Z);
  }
  // des mètres aux points, bords compris
  cadre(a, b, c, d) { const k = this.W / (2 * this.LX), x0 = Math.max(0, Math.floor((a + this.LX) * k)), y0 = Math.max(0, Math.floor((b + this.LZ) * k)), x1 = Math.min(this.W, Math.ceil((c + this.LX) * k)), y1 = Math.min(this.H, Math.ceil((d + this.LZ) * k)); return x1 > x0 && y1 > y0 ? [x0, y0, x1, y1] : null; }
  // tous les bords d'un même objet ne font qu'un trait, plus sombre au ras du mur ; Z : ne rien peindre au-dehors
  tracer(L, Z) {
    if (!L.length) return; const { W, H, g, LX, LZ } = this, k = W / (2 * LX), M = 3.2; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z, u, w] of L) { a = Math.min(a, x, u); b = Math.min(b, z, w); c = Math.max(c, x, u); d = Math.max(d, z, w); } let B = this.cadre(a - M, b - M, c + M, d + M); if (B && Z) { B = [Math.max(B[0], Z[0]), Math.max(B[1], Z[1]), Math.min(B[2], Z[2]), Math.min(B[3], Z[3])]; if (B[2] <= B[0] || B[3] <= B[1]) return; } if (!B) return;
    const w = B[2] - B[0], n = w * (B[3] - B[1]), D = this.d_?.length >= n ? this.d_ : this.d_ = new Float32Array(n); D.fill(1e9, 0, n);
    for (const l of L) { const x0 = (l[0] + LX) * k - .5, y0 = (l[1] + LZ) * k - .5, x1 = (l[2] + LX) * k - .5, y1 = (l[3] + LZ) * k - .5, dx = x1 - x0, dy = y1 - y0, q = dx * dx + dy * dy || 1, m = M * k, j1 = Math.min(B[3] - 1, Math.max(y0, y1) + m), i1 = Math.min(B[2] - 1, Math.max(x0, x1) + m), i0 = Math.max(B[0], Math.ceil(Math.min(x0, x1) - m));
      for (let j = Math.max(B[1], Math.ceil(Math.min(y0, y1) - m)); j <= j1; j++) for (let i = i0; i <= i1; i++) { let t = ((i - x0) * dx + (j - y0) * dy) / q; t = t < 0 ? 0 : t > 1 ? 1 : t; const u = i - x0 - dx * t, v = j - y0 - dy * t, e = u * u + v * v, o = (j - B[1]) * w + i - B[0]; if (e < D[o]) D[o] = e; } }
    for (let o = 0; o < n; o++) { if (D[o] > 1e8) continue; const e = Math.sqrt(D[o]); let r = 1; for (const [l, f] of TRAITS) { const c = l * k - e + .5; if (c <= 0) break; r *= 1 - f * (c > 1 ? 1 : c); } if (r < 1) { const p = (B[1] + (o / w | 0)) * W + B[0] + o % w; g[p] = 255.5 - (255 - g[p]) * r; } } this.R.salir(B[1], B[3]);
  }
  // pieds des arbres et des rochers
  semis(P, Z = [0, 0, this.W, this.H]) {
    const { W, g, LX, LZ } = this, k = W / (2 * LX), w = Z[2] - Z[0], C = new Uint8Array(w * (Z[3] - Z[1]) * 3); // deux ronds qui se touchent ne s'ajoutent pas
    for (const [x, z, r] of P) { const X = (x + LX) * k - .5, Y = (z + LZ) * k - .5, m = r * 2.6 * k + 1, j1 = Math.min(Z[3] - 1, Y + m), i0 = Math.max(Z[0], Math.ceil(X - m)), i1 = Math.min(Z[2] - 1, X + m); for (let j = Math.max(Z[1], Math.ceil(Y - m)); j <= j1; j++) for (let i = i0; i <= i1; i++) { const e = Math.hypot(i - X, j - Y), o = ((j - Z[1]) * w + i - Z[0]) * 3; for (let q = 0; q < 3; q++) { const c = r * RONDS[q][0] * k - e + .5; if (c <= 0) break; const v = c > 1 ? 255 : c * 255; if (v > C[o + q]) C[o + q] = v; } } }
    for (let o = 0; o < C.length; o += 3) { if (!C[o]) continue; let r = 1; for (let q = 0; q < 3; q++) r *= 1 - RONDS[q][1] * C[o + q] / 255; const n = o / 3, p = (Z[1] + (n / w | 0)) * W + Z[0] + n % w; g[p] = 255.5 - (255 - g[p]) * r; } this.R.salir(Z[1], Z[3]);
  }
  // un arbre ou un buisson a disparu : l'ombre de son pied s'en va avec lui
  degarnir(F) { if (!this.points) return; const V = new Set(F.map(a => a.x + ',' + a.z)), n = this.points.length; this.points = this.points.filter(p => !p[3] || V.has(p[0] + ',' + p[1])); if (this.points.length !== n) this.repeindre(); }
  pierres() { const O = this.O, m = this.p; let i = 0; for (const { P } of this.objets.values()) for (const [x, y, z, s, a, h] of P) { if (i >= this.max) break; O.position.set(x, y, z); O.rotation.set(a * .7, a, a * .4); O.scale.set(s * 1.25, s * h, s); O.updateMatrix(); m.setMatrixAt(i++, O.matrix); } m.count = m.userData.plein = i; m.userData.neuf = true; m.instanceMatrix.needsUpdate = true; }

  /* ----- sol foulé ----- */
  fouler(x, z, r, f, u0 = 0) { const w = this.w, k = w / (2 * this.LX), u = (x + this.LX) * k - .5, v = (z + this.LZ) * k - .5, R1 = r * k + .7; for (let j = Math.max(0, Math.ceil(v - R1)); j <= Math.min(this.h - 1, v + R1); j++) for (let i = Math.max(0, Math.ceil(u - R1)); i <= Math.min(w - 1, u + R1); i++) { const d = Math.hypot(i - u, j - v) / R1; if (d >= 1) continue; const g = f * Math.min(1, 1.5 * (1 - d)), o = (j * w + i) * 2; if (g > this.a[o]) this.a[o] = g; this.a[o + 1] = Math.min(1, this.a[o + 1] + g * u0); this.vif.add((j >> 4) * this.tw + (i >> 4)); } }
  // la carte vit bande par bande, une par image : refaite d'un coup, puis renvoyée en entier quinze fois par seconde, elle retardait l'image
  maj(dt) {
    this.age_ ??= new Float32Array(BANDES); for (let i = 0; i < BANDES; i++) this.age_[i] += dt; this.sale_ = null; if (!this.vif.size) return; const B = this.b_ = ((this.b_ ?? -1) + 1) % BANDES, e = this.age_[B]; this.age_[B] = 0; const w = this.w, n = Math.ceil(this.h / 16 / BANDES), k0 = Math.exp(-e * .75), k1 = Math.exp(-e / 55); let a = 1e9, b = -1;
    for (const t of this.vif) { const q = t / this.tw | 0; if ((q / n | 0) !== B) continue; const x0 = (t % this.tw) << 4, y0 = q << 4, y1 = Math.min(this.h, y0 + 16); let m = 0; for (let j = y0; j < y1; j++) for (let i = x0; i < Math.min(w, x0 + 16); i++) { const o = (j * w + i) * 2, p = this.a[o] *= k0, u = this.a[o + 1] *= k1; this.f[o] = p * 255; this.f[o + 1] = u * 255; if (p > m) m = p; if (u > m) m = u; } if (m < .012) this.vif.delete(t); a = Math.min(a, y0); b = Math.max(b, y1); }
    if (b > a) this.sale_ = [a, b - a];
  }
  envoyer(r) { this.rafraichir(); const s = this.sale_; this.sale_ = null; if (s) envoyerLignes(r, this.q, this.f, 2, s[0], s[1]); }
}
