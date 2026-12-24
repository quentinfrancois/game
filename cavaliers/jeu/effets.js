// Poussière, éclaboussures, braises, flèches, cercles de sélection.
import * as THREE from '../lib/three.module.min.js';
import { hauteur } from './monde.js';

export class Effets {
  constructor(sc, q) {
    const N = this.N = q.particules; this.i = 0; this.v = new Float32Array(N * 3); this.vie = new Float32Array(N); this.max = new Float32Array(N).fill(1); this.g = new Float32Array(N); this.t0 = new Float32Array(N); this.t1 = new Float32Array(N); this.al = new Float32Array(N);
    const G = this.geo = new THREE.BufferGeometry(); this.p = new Float32Array(N * 3).fill(-999); this.c = new Float32Array(N * 4); this.s = new Float32Array(N);
    for (const [k, a, n] of [['position', this.p, 3], ['aC', this.c, 4], ['aS', this.s, 1]]) { const b = new THREE.BufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); G.setAttribute(k, b); }
    this.uE = { value: 800 };
    this.pts = new THREE.Points(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uE: this.uE }, vertexShader: 'attribute vec4 aC; attribute float aS; uniform float uE; varying vec4 vC; void main(){ vC = aC; vec4 m = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*m; gl_PointSize = min(220., aS*uE/max(1.,-m.z)); }', fragmentShader: 'varying vec4 vC; void main(){ vec2 q = gl_PointCoord*2.-1.; float r = dot(q,q); if(r > 1.) discard; gl_FragColor = vec4(vC.rgb, vC.a*(vC.a > 1. ? 1. : (1.-r)*(1.-r*.4)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    this.pts.frustumCulled = false; this.pts.renderOrder = 5; sc.add(this.pts);
    // flèches
    const fg = new THREE.BufferGeometry(); const A = [], id = []; const b = (z0, z1, r0, r1) => { const o = A.length / 3; for (const [z, r] of [[z0, r0], [z1, r1]]) for (let k = 0; k < 3; k++) A.push(Math.cos(k * 2.09) * r, Math.sin(k * 2.09) * r, z); for (let k = 0; k < 3; k++) { const a = o + k, c = o + (k + 1) % 3; id.push(a, c, a + 3, c, c + 3, a + 3); } }; b(-.5, .4, .022, .022); b(.4, .56, .05, 0); b(-.52, -.32, .075, .02); fg.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); fg.setIndex(id);
    this.fl = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ color: '#3a2c1c', side: THREE.DoubleSide }), 220); this.fl.frustumCulled = false; this.fl.count = 0; sc.add(this.fl); this.fleches = [];
    this.boules = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.55, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.3, .25) }), 12); this.boules.frustumCulled = false; this.boules.count = 0; sc.add(this.boules);
    // cercles au sol
    const rg = new THREE.RingGeometry(.90, 1, 32); rg.rotateX(-Math.PI / 2); this.anneaux = new THREE.InstancedMesh(rg, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 260); this.anneaux.setColorAt(0, new THREE.Color()); this.anneaux.frustumCulled = false; this.anneaux.renderOrder = 3; this.anneaux.count = 0; sc.add(this.anneaux);
    this.ondes = []; this.O = new THREE.Object3D(); this.C = new THREE.Color(); this.up = new THREE.Vector3(0, 1, 0); this.nn = new THREE.Vector3();
  }
  un(x, y, z, vx, vy, vz, vie, g, t0, t1, r, v, b, a) { const i = this.i = (this.i + 1) % this.N, k = i * 3; this.p[k] = x; this.p[k + 1] = y; this.p[k + 2] = z; this.v[k] = vx; this.v[k + 1] = vy; this.v[k + 2] = vz; this.vie[i] = this.max[i] = vie; this.g[i] = g; this.t0[i] = t0; this.t1[i] = t1; const c = i * 4; this.c[c] = r; this.c[c + 1] = v; this.c[c + 2] = b; this.al[i] = a; }
  poussiere(x, y, z, vx, vz, f = 1) { const r = Math.random; this.un(x + (r() - .5) * .6, y + .15, z + (r() - .5) * .6, vx * .18 + (r() - .5) * 1.2, .5 + r() * .9, vz * .18 + (r() - .5) * 1.2, .9 + r() * .8, .3, .5 * f, 2.4 * f, .50, .37, .21, .30 * f); }
  motte(x, y, z, vx, vz) { const r = Math.random; this.un(x, y + .1, z, -vx * .12 + (r() - .5) * 2, 2.2 + r() * 2.6, -vz * .12 + (r() - .5) * 2, .55, -11, .075, .05, .17, .11, .055, 1.2); }
  goutte(x, y, z, vx, vz) { const r = Math.random; for (let i = 0; i < 3; i++) this.un(x + (r() - .5) * .8, .1, z + (r() - .5) * .8, vx * .25 + (r() - .5) * 2.6, 1.6 + r() * 3, vz * .25 + (r() - .5) * 2.6, .55 + r() * .3, -9, .16, .34, .95, .90, .78, .62); }
  copeaux(x, y, z) { const r = Math.random; for (let i = 0; i < 5; i++) this.un(x, y, z, (r() - .5) * 3.4, .8 + r() * 2.4, (r() - .5) * 3.4, .5 + r() * .3, -8, .05, .035, .34, .20, .09, 1.2); }
  gravats(x, y, z) { const r = Math.random; for (let i = 0; i < 5; i++) this.un(x, y, z, (r() - .5) * 3.2, .6 + r() * 2.2, (r() - .5) * 3.2, .5 + r() * .3, -9, .07, .05, .46, .44, .40, 1.2); }
  epis(x, y, z) { const r = Math.random; for (let i = 0; i < 6; i++) this.un(x + (r() - .5) * .6, y, z + (r() - .5) * .6, (r() - .5) * 2, .8 + r() * 1.7, (r() - .5) * 2, .6 + r() * .4, -4.5, .06, .04, .72, .52, .16, 1.2); }
  soin(x, y, z) { const r = Math.random; for (let i = 0; i < 2; i++) this.un(x + (r() - .5) * .9, y - .5 + r(), z + (r() - .5) * .9, 0, .7 + r() * .6, 0, 1.0 + r() * .5, 0, .16, .05, 1.5, 1.3, .55, .9); }
  eclat(x, y, z) { const r = Math.random; for (let i = 0; i < 3; i++) this.un(x, y, z, (r() - .5) * 5, r() * 3, (r() - .5) * 5, .22 + r() * .15, -8, .09, .03, 3, 1.9, .7, 1.4); }
  braise(x, y, z, f = 1) { const r = Math.random; this.un(x + (r() - .5) * f, y, z + (r() - .5) * f, .5 + (r() - .5) * .8, 1.4 + r() * 1.8 * f, (r() - .5) * .8, .8 + r() * .7, .4, .55 * f, .1, 2.6, .62, .08, .55); if (r() < .35) this.un(x, y + .8, z, .9, 2.2, (r() - .5) * .6, 2.6, .2, .9 * f, 3.6 * f, .05, .045, .045, .30); }
  boum(x, y, z, n = 26, feu = false) { const r = Math.random; for (let i = 0; i < n; i++) { const a = r() * 6.28, v = 2 + r() * 7; feu && i % 2 ? this.un(x, y + .4, z, Math.cos(a) * v, 1 + r() * 6, Math.sin(a) * v, .5 + r() * .5, -5, .8, .1, 3, .8, .1, .8) : this.un(x + Math.cos(a), y + .3, z + Math.sin(a), Math.cos(a) * v * .6, .6 + r() * 2.4, Math.sin(a) * v * .6, 1.2 + r(), .2, 1.2, 4.2, .36, .28, .19, .42); } }
  fleche(a, b, T, feu, fini) { this.fleches.push({ a, b, T, t: 0, feu, fini, h: feu ? 7 : 1.2 + T * T * 3.2 }); }
  onde(x, z, R, c = [1, .78, .35], T = 1.1) { this.ondes.push({ x, z, R, c, T, t: 0 }); }
  anneau(x, z, r, c, i, haut) { if (i >= 260) return; const e = .6, y = haut ?? hauteur(x, z); haut === undefined ? this.nn.set(hauteur(x - e, z) - hauteur(x + e, z), 2 * e, hauteur(x, z - e) - hauteur(x, z + e)).normalize() : this.nn.set(0, 1, 0); const O = this.O; O.position.set(x, Math.max(y, .02) + .10, z); O.quaternion.setFromUnitVectors(this.up, this.nn); O.scale.set(r, 1, r); O.updateMatrix(); this.anneaux.setMatrixAt(i, O.matrix); this.anneaux.setColorAt(i, this.C.setRGB(...c)); }
  maj(dt) {
    for (let i = 0; i < this.N; i++) { if (this.vie[i] <= 0) { this.s[i] = 0; continue; } this.vie[i] -= dt; const k = i * 3, t = 1 - Math.max(0, this.vie[i]) / this.max[i]; this.v[k + 1] += this.g[i] * dt; this.p[k] += this.v[k] * dt; this.p[k + 1] += this.v[k + 1] * dt; this.p[k + 2] += this.v[k + 2] * dt; if (this.g[i] >= 0) { this.v[k] *= 1 - dt * 1.5; this.v[k + 2] *= 1 - dt * 1.5; this.v[k + 1] *= 1 - dt * .8; } this.s[i] = this.t0[i] + (this.t1[i] - this.t0[i]) * Math.sqrt(t); this.c[i * 4 + 3] = this.al[i] > 1 ? this.al[i] : this.al[i] * Math.min(1, t * 9) * (1 - t); if (this.vie[i] <= 0) this.s[i] = 0; }
    for (const k in this.geo.attributes) this.geo.attributes[k].needsUpdate = true;
    let n = 0, m = 0; const O = this.O, u = new THREE.Vector3(); this.fleches = this.fleches.filter(f => {
      f.t += dt; const t = Math.min(1, f.t / f.T); if (t >= 1 && !f.fin) { f.fin = 1; f.fini?.(); if (f.feu) return false; }
      if (f.t > f.T + 2.5) return false; const px = f.a[0] + (f.b[0] - f.a[0]) * t, pz = f.a[2] + (f.b[2] - f.a[2]) * t, y = q => f.a[1] + (f.b[1] - f.a[1]) * q + 4 * f.h * q * (1 - q);
      O.position.set(px, y(t), pz); if (f.feu) { if (m < 12) { O.scale.setScalar(1); O.updateMatrix(); this.boules.setMatrixAt(m++, O.matrix); this.braise(px, y(t), pz, .7); } return true; }
      const d = .02, t2 = Math.min(1, t + d), t1 = t2 - d; u.set((f.b[0] - f.a[0]) * d, y(t2) - y(t1), (f.b[2] - f.a[2]) * d).add(O.position); O.lookAt(u); O.scale.setScalar(.8); O.updateMatrix(); if (n < 220) this.fl.setMatrixAt(n++, O.matrix); return true;
    }); this.fl.count = n; this.fl.instanceMatrix.needsUpdate = true; this.boules.count = m; this.boules.instanceMatrix.needsUpdate = true;
  }
  finAnneaux(n, dt) { this.ondes = this.ondes.filter(o => { o.t += dt; const k = o.t / o.T; if (k > 1) return false; const m = o.R > 8 ? 26 : 1; if (m === 1) this.anneau(o.x, o.z, o.R * (1.3 - .9 * k), o.c, n++); else for (let i = 0; i < m; i++) { const a = i / m * 6.283, r = o.R * Math.sqrt(k); this.anneau(o.x + Math.cos(a) * r, o.z + Math.sin(a) * r, 1.8 * (1 - k), o.c, n++); } return true; }); this.anneaux.count = Math.min(260, n); this.anneaux.instanceMatrix.needsUpdate = true; this.anneaux.instanceColor.needsUpdate = true; }
}
