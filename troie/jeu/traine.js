// La traînée de la lame : un voile de lumière suit le tranchant le temps du coup, puis s'éteint.
import * as THREE from '../lib/three.module.min.js';
import { Os } from './chutes.js';

const N = 40, VIE = .15, dh = THREE.DataUtils.fromHalfFloat, ARME = 22 * 12, L12 = 35 * 12, E = new THREE.Euler(), V = new THREE.Vector3(), LONG = { achille: 2.2, quentin: 2.2, hector: 2.2, menelas: 2.1, ajax: 2.4, diomede: 2.1, enee: 2.1, agamemnon: 1.1 };
export class Traine {
  constructor(sc, rouge) {
    const g = this.g = new THREE.BufferGeometry(), ix = []; this.p = new THREE.BufferAttribute(new Float32Array(N * 6), 3); this.a = new THREE.BufferAttribute(new Float32Array(N * 4), 2); for (const k of [this.p, this.a]) k.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.p); g.setAttribute('aA', this.a); for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(...(rouge ? [1.2, .34, .16] : [1.15, .92, .58])) } }, vertexShader: 'attribute vec2 aA; varying vec2 vA; void main(){ vA = aA; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vA; uniform vec3 uC; void main(){ float t = vA.x, u = vA.y; float a = t*t*(.10+.55*u*u+.7*smoothstep(.80,.98,u)); gl_FragColor = vec4(uC, a*.62); }' })); this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; this.sc = sc; sc.add(this.m); this.L = [];
  }
  // la lame, à l'instant t du coup, pour un homme placé en (x, y, z)
  lame(a, cl, ph, x, y, z) {
    const k = a.geo || a.T.geo, O = Os[Os.rig(k)], c = O?.clips[cl]; if (!c) return null; const f = c.start + Math.min(1, ph) * (c.n - 1), i = Math.floor(f), t = f - i, D = O.D, o = i * L12 + ARME, m = q => { const u = dh(D[o + q]); return u + (dh(D[o + L12 + q]) - u) * t; }, w = LONG[k] || .68, bas = w > 1.5 ? w - 1.0 : .10;
    E.set(a.tang + (a.pa || 0), a.cap, a.roul + (a.pr || 0), 'YXZ'); return [bas, w].flatMap(d => { V.set(m(3) + m(2) * d, m(7) + m(6) * d, m(11) + m(10) * d).multiplyScalar(a.ech).applyEuler(E); return [V.x + x, V.y + y, V.z + z]; });
  }
  // de p0 à p1 dans le coup : assez de points pour que l'arc reste rond
  suivre(a, cl, p0, p1) { const n = Math.max(1, Math.min(10, Math.ceil((p1 - p0) * 110))), [x, y, z] = this.d || [a.x, a.y, a.z]; for (let i = 1; i <= n; i++) { const k = i / n, q = this.lame(a, cl, p0 + (p1 - p0) * k, x + (a.x - x) * k, y + (a.y - y) * k, z + (a.z - z) * k); if (q) this.L.push({ q, t: 0 }); } while (this.L.length > N) this.L.shift(); }
  maj(a, dt) {
    this.d = [a.x, a.y, a.z]; for (const s of this.L) s.t += dt; while (this.L.length && this.L[0].t > VIE) this.L.shift(); const n = this.L.length; this.m.visible = n > 1; if (n < 2) return; const p = this.p.array, u = this.a.array; this.L.forEach((s, i) => { p.set(s.q, i * 6); u[i * 4] = u[i * 4 + 2] = 1 - s.t / VIE; u[i * 4 + 1] = 0; u[i * 4 + 3] = 1; }); this.g.setDrawRange(0, (n - 1) * 6); this.p.needsUpdate = this.a.needsUpdate = true;
  }
  oter() { this.sc.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
}
