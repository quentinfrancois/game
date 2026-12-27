// Les traits des dieux posés sur le sol : un arc électrique, une faille pleine d'eau vive, un cercle d'or.
import * as THREE from '../lib/three.module.min.js';
import { temps } from './troupes.js';
import { hauteur } from './monde.js';

const G = { foudre: 0, faille: 1, or: 2, rose: 3 };
const semer = (P, pas) => { const L = [P[0].slice()]; let r = pas; for (let i = 1; i < P.length; i++) { let a = P[i - 1], d = Math.hypot(a[0] - P[i][0], a[1] - P[i][1]); while (d >= r) { a = [a[0] + (P[i][0] - a[0]) / d * r, a[1] + (P[i][1] - a[1]) / d * r]; L.push(a); d = Math.hypot(a[0] - P[i][0], a[1] - P[i][1]); r = pas; } r -= d; } L.push(P.at(-1)); return L; };
export class Rubans {
  constructor(sc) { this.sc = sc; this.L = []; }
  poser(P, genre, T, w, cours = .5) {
    const S = semer(P, .7), n = S.length; if (n < 3) return; for (let k = 0; k < (genre === 'faille' ? 1 : 2); k++) for (let i = 1; i < n - 1; i++) { S[i] = [(S[i - 1][0] + S[i][0] * 2 + S[i + 1][0]) / 4, (S[i - 1][1] + S[i][1] * 2 + S[i + 1][1]) / 4]; }
    const pos = [], uv = [], ix = []; let l = 0; const tot = S.reduce((s, p, i) => i ? s + Math.hypot(p[0] - S[i - 1][0], p[1] - S[i - 1][1]) : 0, 0), W = w * (genre === 'foudre' ? 1.5 : 1);
    S.forEach((p, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / d, nz = -(b[0] - a[0]) / d; if (i) l += Math.hypot(p[0] - a[0], p[1] - a[1]); for (let k = 0; k < 5; k++) { const e = (k / 2 - 1) * W, x = p[0] + nx * e, z = p[1] + nz * e; pos.push(x, hauteur(x, z) + .10, z); uv.push(k / 2 - 1, l); } if (i) for (let k = 0; k < 4; k++) { const u = (i - 1) * 5 + k; ix.push(u, u + 1, u + 5, u + 1, u + 6, u + 5); } });
    const g = new THREE.BufferGeometry(); g.setIndex(ix); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const u = { uT: temps, uN: { value: temps.value }, uD: { value: T }, uL: { value: tot }, uC: { value: cours }, uG: { value: G[genre] } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u, vertexShader: 'varying vec2 vQ; void main(){ vQ = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 vQ; uniform float uT, uN, uD, uL, uC, uG; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float t = uT-uN, k = t/uD; if(k > 1.) discard; float s = vQ.y/uL, av = smoothstep(0.,.03, t/uC-s), fin = 1.-smoothstep(.55,1.,k), bouts = smoothstep(0.,.03,s)*smoothstep(1.,.97,s); vec3 c; float a;
 if(uG < .5){ float f = floor(uT*24.), z = 0.; for(int i=0;i<3;i++){ float q = float(i), o = (n(vec2(vQ.y*(.55+.5*q)+f*7.3, f+q*9.))-.5)*1.25 + (n(vec2(vQ.y*2.6+f*3.1, q*5.+f))-.5)*.42; z += (.016+.010*q)/(abs(vQ.x-o*(1.-.25*q))+.012)*(1.-.28*q); } float e = exp(-vQ.x*vQ.x*3.2)*.30*(.7+.5*n(vec2(f,1.))); a = clamp(z*z*1.1+e*.16,0.,1.)*fin*av*bouts*(1.-smoothstep(.85,1.,abs(vQ.x))); c = mix(vec3(.22,.42,1.7), vec3(2.6,2.9,3.8), smoothstep(.45,1.1,z)); gl_FragColor = vec4(c*a, a*.25); }
 else if(uG < 1.5){ float b = .34+.40*n(vec2(vQ.y*.75,2.))+.16*n(vec2(vQ.y*2.7,7.)); b *= smoothstep(0.,.12,s)*smoothstep(1.,.88,s)*mix(.2,1.,smoothstep(0.,.35,t/uC-s)); float x = abs(vQ.x+(n(vec2(vQ.y*.9,11.))-.5)*.30), tr = 1.-smoothstep(b-.10,b,x), ter = (1.-smoothstep(b,b+.26,x))*(1.-tr); float eau = 1.-smoothstep(b*.35,b*.72,x), on = .5+.5*sin(vQ.y*2.2-uT*5.+n(vec2(vQ.y,uT))*4.), ec = smoothstep(.62,.95,n(vec2(vQ.x*5.,vQ.y*1.6-uT*2.4))); vec3 o = mix(vec3(.035,.024,.018), vec3(.03,.20,.26)*(.7+.7*on)+vec3(.55,.75,.78)*ec*.6, eau); c = mix(vec3(.16,.11,.07)*(.6+.8*n(vQ*vec2(6.,4.))), o, tr); a = (tr+ter*.75)*av*fin; gl_FragColor = vec4(c*a, a); }
 else { float cr = exp(-vQ.x*vQ.x*26.), ha = exp(-vQ.x*vQ.x*3.4)*.35, p = .6+.4*sin(vQ.y*1.3-uT*7.); vec3 q = uG < 2.5 ? vec3(2.4,1.5,.42) : vec3(2.4,.80,1.15); a = (cr*p*.62+ha*.6)*fin*av; gl_FragColor = vec4(mix(q,vec3(2.8,2.6,2.2),cr*.6)*a, a*.3); }
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.renderOrder = 3; m.frustumCulled = false; this.sc.add(m); this.L.push([m, temps.value + T]);
  }
  maj() { if (this.L.length) this.L = this.L.filter(([m, f]) => { if (temps.value < f) return true; this.sc.remove(m); m.geometry.dispose(); m.material.dispose(); return false; }); }
}
