// Les gouttes qui quittent un corps mouillé. Chacune naît d'un endroit vrai : le bout d'une mèche, d'un doigt, le coude, l'ourlet.
// Elle part avec la vitesse de ce point, tombe de tout son poids, et fait un rond là où elle touche l'eau.
import * as THREE from '../lib/three.module.min.js';
import { uni } from './nature.js'; import { placer, fois } from './parure.js'; import { Os } from './chutes.js';
const N = 320, G = 9.8, ML = 12, borne = (v, a, b) => v < a ? a : v > b ? b : v;
export class Perles {
  // sol(x, z) : la hauteur où elle s'arrête ; rond(x, z, d) : ce qu'elle fait à l'eau
  constructor(sc, sol, rond) {
    const g = this.g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = N;
    this.P = new THREE.InstancedBufferAttribute(new Float32Array(N * 4).fill(-9), 4); this.V = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.D = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); for (const a of [this.P, this.V, this.D]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.P); g.setAttribute('aV', this.V); g.setAttribute('aD', this.D);
    this.u = { uT: { value: 0 }, uSo: uni.soleil }; this.sol = sol; this.rond = rond; this.sc = sc; this.t = 0; this.i = 0; this.chute = []; this.avant = new Map(); this.v = [0, 0, 0]; this.w = [0, 0, 0];
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: this.u, vertexShader: `attribute vec4 aP, aV; attribute float aD; uniform float uT; uniform vec3 uSo; varying vec2 vU; varying float vA, vS, vL;
void main(){ vU = position.xy*2.; float a = uT-aP.w; if(a < 0. || a > aV.w || aD <= 0.){ gl_Position = vec4(2.,2.,2.,1.); return; } vec3 c = aP.xyz+aV.xyz*a-vec3(0.,${(G / 2).toFixed(2)}*a*a,0.), ve = aV.xyz-vec3(0.,${G.toFixed(1)}*a,0.); float v = length(ve); vec3 h = v > .05 ? ve/v : vec3(0.,-1.,0.), o = cameraPosition-c; float di = length(o); vec3 re = normalize(cross(o, h));
 float l = aD*.5+min(v*.0042, aD*1.5), e = aD*.5*mix(1., .8, clamp(v*.3, 0., 1.)); vL = l/e; c += re*position.x*2.*e+h*position.y*2.*l; vS = pow(max(0., dot(-o/di, uSo)), 5.); vA = smoothstep(0., .03, a); gl_Position = projectionMatrix*viewMatrix*vec4(c, 1.); }`, fragmentShader: `varying vec2 vU; varying float vA, vS, vL;
void main(){ float r = length(vU); if(r > .94) discard; /* ronde, pleine, et le ciel dedans à l'envers : claire en bas, sombre en haut, un seul éclat */ float b = smoothstep(-.55, .75, vU.y+.25*vU.x); vec3 c = mix(vec3(.24,.15,.12), vec3(1.05,.74,.48), b)*(1.-.35*smoothstep(.55, .95, r)); vec2 q = (vU-vec2(-.22,.34))*vec2(1.,.8); c += vec3(2.1,1.6,1.1)*(.35+vS)*exp(-dot(q,q)*9.); gl_FragColor = vec4(c, vA*(.80-.18*clamp(vL-1., 0., 2.))*smoothstep(.94, .62, r));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.m.frustumCulled = false; this.m.renderOrder = 3; sc.add(this.m);
  }
  naitre(x, y, z, vx, vy, vz, d) {
    const s = this.sol(x, z); if (y < s + .03) return; const T = (vy + Math.sqrt(vy * vy + 2 * G * (y - s))) / G, i = this.i; this.i = (i + 1) % N;
    this.P.setXYZW(i, x, y, z, this.t); this.V.setXYZW(i, vx, vy, vz, T); this.D.setX(i, d); this.neuf = 1; if (this.chute.length < 200) this.chute.push([this.t + T, x + vx * T, z + vz * T, d]);
  }
  // f : la figure et sa chevelure, q : ce qui ruisselle encore, de 1 à 0 ; av : vers où elle marche ; ourlet : sa robe est hors de l'eau
  avancer(dt, f, q, av, ourlet) {
    if (!(dt > 0)) return; this.t += dt; this.u.uT.value = this.t; const h = f.cheveux, R = Math.random, n = k => Math.floor(k * dt + R()), d = () => (.0065 + .005 * R() * R()) * 1.7, { v, w } = this;
    if (h && q >= 0) {
      const ec = h.ec, r = Os.f.r, L = h.m.L, suivre = (k, x, y, z) => { const a = this.avant.get(k), o = a ? [(x - a[0]) / dt, (y - a[1]) / dt, (z - a[2]) / dt] : [0, 0, 0]; if (Math.hypot(...o) > 3) o.fill(0); this.avant.set(k, [x, y, z]); return o; };
      for (let i = n(15 * q + 4); i > 0 && L; i--) { const k = (Math.floor(R() * L) * ML + ML - 1) * 3; this.naitre(h.p[k] * ec, h.p[k + 1] * ec, h.p[k + 2] * ec, h.v[k] * ec * .5, Math.min(0, h.v[k + 1] * ec * .5), h.v[k + 2] * ec * .5, d()); }
      for (let i = n(13 * q * q); i > 0; i--) { const a = (R() - .5) * 1.7; placer(h.B, 5, Math.sin(a) * .062, 1.585 + .035 * Math.abs(a), -.005 + Math.cos(a) * .082, v); fois(h.TB, v[0], v[1], v[2], v); this.naitre(v[0] * ec, v[1] * ec, v[2] * ec, 0, 0, 0, d()); } // le menton et la mâchoire, tant que le visage ruisselle
      for (const [b, m] of [[8, 9], [12, 13]]) { // l'avant-bras et la main de chaque côté
        const A = r[b], M = r[m], l = Math.hypot(M[0] - A[0], M[1] - A[1], M[2] - A[2]) || 1, e = .165 / l; placer(h.B, m, M[0] + (M[0] - A[0]) * e, M[1] + (M[1] - A[1]) * e, M[2] + (M[2] - A[2]) * e, v); fois(h.TB, v[0], v[1], v[2], v); const o = suivre(m, v[0] * ec, v[1] * ec, v[2] * ec);
        for (let i = n(7 * q + 2); i > 0; i--) this.naitre((v[0] + (R() - .5) * .05) * ec, v[1] * ec, (v[2] + (R() - .5) * .05) * ec, o[0] * .8, Math.min(.3, o[1] * .8), o[2] * .8, d());
        for (let i = n(17 * q); i > 0; i--) { const t = R() * R(); placer(h.B, b, A[0] + (M[0] - A[0]) * t, A[1] + (M[1] - A[1]) * t, A[2] + (M[2] - A[2]) * t, w); fois(h.TB, w[0], w[1], w[2], w); this.naitre(w[0] * ec, (w[1] - .04) * ec, w[2] * ec, o[0] * .4, 0, o[2] * .4, d()); }
      }
    }
    for (let i = n(ourlet); i > 0; i--) { const a = (R() - .5) * 1.1, b = -.1 + R() * .55; this.naitre(f.x + av[1] * a - av[0] * b, f.y + .10 + .22 * R(), f.z - av[0] * a - av[1] * b, av[0] * (f.v || 0) * .6, 0, av[1] * (f.v || 0) * .6, d()); }
    for (let i = this.chute.length - 1; i >= 0; i--) if (this.chute[i][0] <= this.t) { const [, x, z, e] = this.chute[i]; this.chute.splice(i, 1); this.rond(x, z, e); }
    if (this.neuf) { this.neuf = 0; this.P.needsUpdate = this.V.needsUpdate = this.D.needsUpdate = true; }
  }
  jeter() { this.sc.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
}
