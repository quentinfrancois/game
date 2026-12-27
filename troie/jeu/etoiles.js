// La poussière d'étoiles : une spirale d'or monte autour d'un bâtiment qu'on améliore, l'enveloppe, puis retombe en scintillant.
import * as THREE from '../lib/three.module.min.js';
import { temps } from './troupes.js';

const N = 6000;
export class Etoiles {
  constructor(sc, uE) {
    const G = this.g = new THREE.BufferGeometry(); this.a = new Float32Array(N * 4); this.b = new Float32Array(N * 4); this.c = new Float32Array(N * 4).fill(-999); this.i = 0; this.fin = 0;
    G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); for (const [k, v] of [['aA', this.a], ['aB', this.b], ['aC', this.c]]) { const q = new THREE.BufferAttribute(v, 4); q.setUsage(THREE.DynamicDrawUsage); G.setAttribute(k, q); }
    this.u = { uT: temps, uE, uM: { value: 120 } };
    // aA : centre et rayon ; aB : angle, hauteur du bâtiment, rang dans la spirale, hasard ; aC : naissance, taille, vie, teinte
    this.m = new THREE.Points(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: this.u, vertexShader: `attribute vec4 aA, aB, aC; uniform float uT, uE, uM; varying vec4 vC; varying float vR;
void main(){ float t = uT - aC.x - aB.z*1.55; float k = t/aC.z; vC = vec4(0.); vR = 0.; if(t < 0. || k > 1.){ gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 0.; return; }
 float h = fract(aB.w*17.31), g = fract(aB.w*91.7), a = aB.x + aB.z*9.4 + .55*t + (g-.5)*.9, r = aA.w*(1.02 + .22*(g-.5) + .10*sin(aB.w*40. + t*1.7)) + .35*t*(h-.2);
 vec3 p = vec3(aA.x + sin(a)*r, aA.y + aB.y*aB.z*1.10 + (h-.5)*1.6 + .9*t - 1.05*t*t*(.35+.4*g) , aA.z + cos(a)*r); p.y = max(p.y, aA.y + .15 + .3*h);
 vec4 m = viewMatrix*vec4(p, 1.); gl_Position = projectionMatrix*m; float s = .45 + .55*sin(t*(9. + 9.*h) + aB.w*60.); s *= s; float vie = smoothstep(0., .06, k)*(1. - smoothstep(.45, 1., k));
 gl_PointSize = min(uM, aC.y*(.55 + .75*s)*uE/max(1., -m.z)); vec3 o = mix(vec3(2.1, 1.05, .16), vec3(2.2, 1.75, .85), aC.w*aC.w); o = mix(o, vec3(.75, 1.15, 2.2), step(.93, aC.w)); vC = vec4(o, vie*(.35 + .9*s)); vR = g*1.57; }`,
      fragmentShader: `varying vec4 vC; varying float vR; void main(){ vec2 q = gl_PointCoord*2. - 1.; float c = cos(vR), s = sin(vR); vec2 e = abs(mat2(c,-s,s,c)*q); float d = length(q); if(d > 1.) discard;
 float b = exp(-d*d*26.), l = exp(-d*d*5.)*.22, x = exp(-e.x*34.)*exp(-e.y*3.4) + exp(-e.y*34.)*exp(-e.x*3.4); float f = (b*1.3 + l + x*.85)*(1. - d*d); gl_FragColor = vec4(vC.rgb*f*vC.a, min(.85, f*vC.a*.8));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.m.frustumCulled = false; this.m.renderOrder = 7; this.m.visible = false; sc.add(this.m);
  }
  // autour d'un bâtiment : r son rayon, h sa hauteur
  lancer(x, y, z, r, h, force = 1) {
    const n = Math.min(4200, Math.round((220 + r * h * 3.3) * force)), R = Math.random, t = temps.value; for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % N, j = i * 4, q = (k + R()) / n; this.a[j] = x; this.a[j + 1] = y; this.a[j + 2] = z; this.a[j + 3] = r * (.94 + .12 * R()); this.b[j] = (k % 3) * 2.094 + R() * .5; this.b[j + 1] = h; this.b[j + 2] = q; this.b[j + 3] = R(); this.c[j] = t; this.c[j + 1] = (.42 + .90 * R() * R()) * (1 + r / 28); this.c[j + 2] = 1.7 + R() * 1.9; this.c[j + 3] = R(); }
    for (const k of ['aA', 'aB', 'aC']) this.g.attributes[k].needsUpdate = true; this.fin = t + 5.4; this.m.visible = true;
  }
  maj() { if (this.m.visible && temps.value > this.fin) this.m.visible = false; }
}
