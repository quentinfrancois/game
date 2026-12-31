// Les chars de guerre : caisse d'osier et de bronze, timon, rênes, et deux roues qui tournent vraiment.
import * as THREE from '../lib/three.module.min.js';
import { habits, suivreFanion, JOUEUR } from './fanion.js';

class Forme { // volumes simples, couleur et éclat du métal par sommet
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.t = new THREE.Matrix4(); }
  a(x, y, z, rx = 0, ry = 0, rz = 0) { this.t.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)); return this; }
  geo(g, c, m) { const o = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3(); for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(this.t); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, k).transformDirection(this.t); this.n.push(v.x, v.y, v.z); this.c.push(c[0], c[1], c[2], m); } for (const k of g.index.array) this.i.push(o + k); return this; }
  boite(w, h, d, c, m = 0) { return this.geo(new THREE.BoxGeometry(w, h, d), c, m); }
  tube(r0, r1, h, c, m = 0, s = 8) { return this.geo(new THREE.CylinderGeometry(r1, r0, h, s), c, m); }
  anneau(R, r, c, m = 0) { return this.geo(new THREE.TorusGeometry(R, r, 6, 26), c, m); }
  fin() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c.filter((_, k) => k % 4 < 3), 3)); g.setAttribute('aMe', new THREE.Float32BufferAttribute(this.c.filter((_, k) => k % 4 === 3), 1)); g.setIndex(this.i); return g; }
}
const BOIS = [.24, .135, .065], CLAIR = [.46, .31, .17], OR = [.95, .62, .20], BR = [.72, .42, .17], CUIR = [.14, .06, .025];
const RAYON = .46, HABITS = [{ p: [.035, .125, .40], q: [.80, .74, .60] }, { p: [.42, .050, .022], q: [.62, .36, .13] }, { p: OR, q: [.86, .82, .72], m: 1 }, { p: [.05, .035, .032], q: [.55, .035, .018], m: 0 }];

function caisse({ p, q, m = 0 }) {
  const F = new Forme(); F.a(0, .62, 0).boite(1.30, .07, 1.0, CLAIR); F.a(0, RAYON, 0, 0, 0, Math.PI / 2).tube(.05, .05, 1.62, BOIS); for (const s of [-1, 1]) F.a(s * .45, .56, 0).boite(.07, .10, .92, BOIS);
  // garde-corps arrondi : panneaux, lisse dorée, montants
  const n = 13, P = k => { const a = -1.9 + k / n * 3.8; return [Math.sin(a) * .66, .02 + Math.cos(a) * .50, a]; }; for (let k = 0; k < n; k++) { const [x0, z0] = P(k), [x1, z1] = P(k + 1), l = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), x = (x0 + x1) / 2, z = (z0 + z1) / 2, dev = Math.abs(k - (n - 1) / 2) < 4.2, h = dev ? .80 : .46; F.a(x, .65 + h / 2, z, 0, a).boite(.045, h, l + .02, k % 2 && dev ? q : p, m); F.a(x, .65 + h, z, 0, a).boite(.075, .06, l + .03, OR, 1); F.a(x, .70, z, 0, a).boite(.06, .07, l + .02, BR, 1); if (dev) F.a(x + Math.sin(P(k + .5)[2]) * .035, 1.10, z + Math.cos(P(k + .5)[2]) * .035, 0, P(k + .5)[2]).geo(new THREE.SphereGeometry(.075, 8, 6), OR, 1); }
  F.a(0, 1.12, .56, Math.PI / 2).tube(.19, .16, .06, OR, 1, 16); F.a(0, 1.12, .60, Math.PI / 2).tube(.10, .03, .06, BR, 1, 10);
  // timon, joug, rênes
  F.a(0, .78, 1.62, Math.PI / 2 - .20).tube(.050, .040, 2.45, BOIS); F.a(0, 1.06, 2.80).boite(1.55, .08, .09, BOIS); for (const s of [-1, 1]) { F.a(s * .60, 1.30, 2.86).geo(new THREE.TorusGeometry(.30, .035, 5, 14, Math.PI), CUIR, 0); F.a(s * .60, 1.66, 2.80).geo(new THREE.SphereGeometry(.05, 7, 5), OR, 1); for (const e of [-1, 1]) { const A = new THREE.Vector3(-.30 + e * .10, 1.62, .42), B = new THREE.Vector3(s * .60 + e * .13, 1.82, 4.02), D = B.clone().sub(A), L = D.length(); F.t.compose(A.clone().add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), D.normalize()), new THREE.Vector3(1, 1, 1)); F.boite(.016, .022, L, CUIR); } }
  F.a(.52, 1.02, -.30, .25).tube(.075, .085, .72, BR, 1, 9); for (let k = 0; k < 4; k++) F.a(.50 + (k % 2) * .05, 1.62, -.26 - (k >> 1) * .05, .25).tube(.012, .012, 1.3, CLAIR, 0, 5).a(.50 + (k % 2) * .05, 2.32, -.08 - (k >> 1) * .05, .25).tube(.026, .002, .16, BR, 1, 5);
  return F.fin();
}
function roue() { const F = new Forme(); F.a(0, 0, 0, 0, Math.PI / 2).anneau(RAYON - .045, .045, BOIS); F.a(0, 0, 0, 0, Math.PI / 2).anneau(RAYON - .008, .020, BR, 1); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; F.a(0, Math.cos(a) * .21, Math.sin(a) * .21, a).boite(.045, .38, .06, CLAIR); } F.a(0, 0, 0, 0, 0, Math.PI / 2).tube(.085, .085, .24, BR, 1, 10); return F.fin(); }

// les panneaux du char prennent la teinture de l'armée ; un pan sur deux reste clair, ou sombre sur une étoffe claire
const peint = () => { const t = habits.tenue.toArray(); return t[0] === JOUEUR[0] ? HABITS[0] : { p: t, q: t[1] > .5 ? [.30, .19, .10] : HABITS[0].q }; };
export function creerChars(sc, q) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, envMapIntensity: 2.2 }); mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMe; varying float vMe;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMe = aMe;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMe;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.82, .30, vMe);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vMe*.92;'); };
  const N = [70, 70, 2, 2], C = HABITS.map((h, i) => new THREE.InstancedMesh(caisse(i ? h : peint()), mat, N[i])), R = new THREE.InstancedMesh(roue(), mat, 292); for (const m of [...C, R]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = 2; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); sc.add(m); } let vu = peint(); suivreFanion(() => { const h = peint(); if (h.p.join() === vu.p.join()) return; vu = h; const g = C[0].geometry; C[0].geometry = caisse(h); g.dispose(); });
  const M = new THREE.Matrix4(), W = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), U = new THREE.Vector3(1, 1, 1), UG = new THREE.Vector3(), E2 = new THREE.Euler(), Q2 = new THREE.Quaternion();
  return { vider() { for (const m of C) m.count = 0; R.count = 0; }, mettre(x, y, z, cap, tang, roul, tour, v, G = 1) { const m = C[v]; if (m.count >= N[v] || R.count > 289) return; M.compose(P.set(x, y, z), Q.setFromEuler(E.set(tang, cap, roul, 'YXZ')), UG.setScalar(G)); m.setMatrixAt(m.count++, M); for (const s of [-1, 1]) { W.compose(P.set(s * .80, RAYON, 0), Q2.setFromEuler(E2.set(tour, 0, 0)), U).premultiply(M); R.setMatrixAt(R.count++, W); } }, envoyer() { for (const m of [...C, R]) { m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = true; } } };
}
