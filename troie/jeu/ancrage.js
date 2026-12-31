// Ce qui attache les constructions au terrain : ombre et terre tassée au pied des murs, herbes folles, pierres éboulées.
// Et ce que les armées laissent derrière elles : herbe couchée, sol foulé.
import * as THREE from '../lib/three.module.min.js'; import { envoyerLignes } from './envoi.js';

const BANDES = 4;
export const PIED = { uPi: { value: null }, uFo: { value: null } };
const R = Math.random;
export class Ancrage {
  constructor(sc, LX, LZ, hauteur, geo, mat) {
    Object.assign(this, { LX, LZ, hauteur }); const W = this.W = 1024, H = this.H = Math.round(W * LZ / LX), c = this.c = document.createElement('canvas'); c.width = W; c.height = H; this.x = c.getContext('2d'); this.x.fillStyle = '#000'; this.x.fillRect(0, 0, W, H); this.x.lineCap = this.x.lineJoin = 'round';
    const t = this.t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; PIED.uPi.value = t; this.objets = new Map();
    this.max = 1500; const m = this.p = new THREE.InstancedMesh(geo, mat, this.max); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; sc.add(m); this.O = new THREE.Object3D();
    // carte des passages : appui immédiat, usure lente
    const w = this.w = 512, h = this.h = Math.round(w * LZ / LX); this.f = new Uint8Array(w * h * 2); this.a = new Float32Array(w * h * 2); this.tu = 16; this.tw = Math.ceil(w / 16); this.vif = new Set(); const q = this.q = new THREE.DataTexture(this.f, w, h, THREE.RGFormat); q.minFilter = q.magFilter = THREE.LinearFilter; q.needsUpdate = true; PIED.uFo.value = q; this.tic = 0;
  }
  // trace de tout ce qui touche le sol : bords bas des murs, piquets, tours
  poser(o) {
    if (this.objets.has(o)) return; o.updateWorldMatrix(true, true); const L = [], P = [], v = new THREE.Vector3(), n = new THREE.Vector3(); o.traverse(m => { const B = m.geometry?.userData.bords; if (!B) return; for (const [x0, z0, x1, z1, nx, nz, mt, y] of B) { v.set(x0, y, z0).applyMatrix4(m.matrixWorld); const a = v.x, b = v.z; v.set(x1, y, z1).applyMatrix4(m.matrixWorld); n.set(nx, 0, nz).transformDirection(m.matrixWorld); const l = Math.hypot(v.x - a, v.z - b); L.push([a, b, v.x, v.z]);
      if (l > 1.2 && mt !== 1 && mt !== 3) for (let k = l * .42 + R() * .8; k > 0; k--) { if (R() < .35) continue; const t = R(), e = R() * R() * .8 + .04, s = .10 + .30 * R() * R() + (R() < .06 ? .22 : 0), x = a + (v.x - a) * t + n.x * e, z = b + (v.z - b) * t + n.z * e; P.push([x, this.hauteur(x, z) - s * .22, z, s, R() * 6.28, .55 + .5 * R()]); } } });
    this.objets.set(o, { L, P }); this.tracer(L); this.pierres(); this.t.needsUpdate = true;
  }
  oter(o) { const q = this.objets.get(o); if (!q) return; this.objets.delete(o); if (!q.L.length) return; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z, u, w] of q.L) { a = Math.min(a, x, u); b = Math.min(b, z, w); c = Math.max(c, x, u); d = Math.max(d, z, w); } a -= 4; b -= 4; c += 4; d += 4; const x = this.x, X = v => (v + this.LX) / (2 * this.LX) * this.W, Z = v => (v + this.LZ) / (2 * this.LZ) * this.H; x.save(); x.beginPath(); x.rect(X(a), Z(b), X(c) - X(a), Z(d) - Z(b)); x.clip(); x.fillStyle = '#000'; x.fillRect(X(a), Z(b), X(c) - X(a), Z(d) - Z(b)); for (const { L } of this.objets.values()) this.tracer(L.filter(l => l[0] > a - 5 && l[0] < c + 5 && l[1] > b - 5 && l[1] < d + 5 || l[2] > a - 5 && l[2] < c + 5 && l[3] > b - 5 && l[3] < d + 5)); if (this.points) this.semis(this.points.filter(p => p[0] > a - 5 && p[0] < c + 5 && p[1] > b - 5 && p[1] < d + 5)); x.restore(); this.pierres(); this.t.needsUpdate = true; }
  tracer(L) { const x = this.x, k = this.W / (2 * this.LX); x.strokeStyle = '#fff'; for (const [w, a] of [[5.6, .07], [4.4, .10], [3.3, .15], [2.3, .22], [1.4, .30], [.8, .40]]) { x.lineWidth = w * k; x.globalAlpha = a; x.beginPath(); for (const [a0, b0, a1, b1] of L) { x.moveTo((a0 + this.LX) * k, (b0 + this.LZ) * k); x.lineTo((a1 + this.LX) * k, (b1 + this.LZ) * k); } x.stroke(); } x.globalAlpha = 1; }
  // pieds des arbres et des rochers
  semis(P) { const x = this.x, k = this.W / (2 * this.LX); x.fillStyle = '#fff'; for (const [f, a] of [[2.6, .12], [1.7, .22], [1.1, .40]]) { x.globalAlpha = a; for (const [u, v, r] of P) { x.beginPath(); x.arc((u + this.LX) * k, (v + this.LZ) * k, r * f * k, 0, 7); x.fill(); } } x.globalAlpha = 1; this.t.needsUpdate = true; }
  // un arbre ou un buisson a disparu : l'ombre de son pied s'en va avec lui
  degarnir(F) { if (!this.points) return; const V = new Set(F.map(a => a.x + ',' + a.z)), n = this.points.length; this.points = this.points.filter(p => !p[3] || V.has(p[0] + ',' + p[1])); if (this.points.length === n) return; const x = this.x; x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, this.W, this.H); for (const { L } of this.objets.values()) this.tracer(L); this.semis(this.points); }
  pierres() { const O = this.O, m = this.p; let i = 0; for (const { P } of this.objets.values()) for (const [x, y, z, s, a, h] of P) { if (i >= this.max) break; O.position.set(x, y, z); O.rotation.set(a * .7, a, a * .4); O.scale.set(s * 1.25, s * h, s); O.updateMatrix(); m.setMatrixAt(i++, O.matrix); } m.count = m.userData.plein = i; m.userData.neuf = true; m.instanceMatrix.needsUpdate = true; }

  /* ----- sol foulé ----- */
  fouler(x, z, r, f, u0 = 0) { const w = this.w, k = w / (2 * this.LX), u = (x + this.LX) * k - .5, v = (z + this.LZ) * k - .5, R1 = r * k + .7; for (let j = Math.max(0, Math.ceil(v - R1)); j <= Math.min(this.h - 1, v + R1); j++) for (let i = Math.max(0, Math.ceil(u - R1)); i <= Math.min(w - 1, u + R1); i++) { const d = Math.hypot(i - u, j - v) / R1; if (d >= 1) continue; const g = f * Math.min(1, 1.5 * (1 - d)), o = (j * w + i) * 2; if (g > this.a[o]) this.a[o] = g; this.a[o + 1] = Math.min(1, this.a[o + 1] + g * u0); this.vif.add((j >> 4) * this.tw + (i >> 4)); } }
  // la carte vit bande par bande, une par image : refaite d'un coup, puis renvoyée en entier quinze fois par seconde, elle retardait l'image
  maj(dt) {
    this.age_ ??= new Float32Array(BANDES); for (let i = 0; i < BANDES; i++) this.age_[i] += dt; this.sale_ = null; if (!this.vif.size) return; const B = this.b_ = ((this.b_ ?? -1) + 1) % BANDES, e = this.age_[B]; this.age_[B] = 0; const w = this.w, n = Math.ceil(this.h / 16 / BANDES), k0 = Math.exp(-e * .75), k1 = Math.exp(-e / 55); let a = 1e9, b = -1;
    for (const t of this.vif) { const q = t / this.tw | 0; if ((q / n | 0) !== B) continue; const x0 = (t % this.tw) << 4, y0 = q << 4, y1 = Math.min(this.h, y0 + 16); let m = 0; for (let j = y0; j < y1; j++) for (let i = x0; i < Math.min(w, x0 + 16); i++) { const o = (j * w + i) * 2, p = this.a[o] *= k0, u = this.a[o + 1] *= k1; this.f[o] = p * 255; this.f[o + 1] = u * 255; if (p > m) m = p; if (u > m) m = u; } if (m < .012) this.vif.delete(t); a = Math.min(a, y0); b = Math.max(b, y1); }
    if (b > a) this.sale_ = [a, b - a];
  }
  envoyer(r) { const s = this.sale_; this.sale_ = null; if (s) envoyerLignes(r, this.q, this.f, 2, s[0], s[1]); }
}
