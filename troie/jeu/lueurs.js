// La nuit, les feux éclairent vraiment : une petite carte de lueurs vue du ciel, lue par tous les matériaux du jeu. Et les flammes.
import * as THREE from '../lib/three.module.min.js';
import { uni } from './nature.js';
import { temps } from './troupes.js';

const X0 = -72, Z0 = -228, LX = 144, LZ = 432, NX = 144, NZ = 432, POR = 15;
export class Lueurs {
  constructor(sc) {
    this.f = new Float32Array(NX * NZ * 3); this.d = new Uint8Array(NX * NZ * 4); this.t = new THREE.DataTexture(this.d, NX, NZ, THREE.RGBAFormat); this.t.magFilter = this.t.minFilter = THREE.LinearFilter; this.U = { uLu: { value: this.t }, uLn: uni.nuit, uLt: temps }; this.n = 0;
    const g = new THREE.InstancedBufferGeometry(), M = 64; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new THREE.InstancedBufferAttribute(new Float32Array(M * 4), 4); g.setAttribute('aF', this.a); g.instanceCount = 0; this.g = g;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: temps, uN: uni.nuit }, vertexShader: `attribute vec4 aF; uniform float uT; varying vec2 vU; varying float vG; void main(){ vU = position.xy; vG = fract(aF.x*.731+aF.z*.377)*37.; vec3 d = cameraPosition-aF.xyz; vec2 r = normalize(vec2(d.z,-d.x)); float w = aF.w; vec3 p = aF.xyz + vec3(r.x,0.,r.y)*position.x*w*.62 + vec3(0.,position.y*w*1.9-.12*w,0.); vec4 v = viewMatrix*vec4(p,1.); v.z += w*.5; gl_Position = projectionMatrix*v; }`,
      fragmentShader: `varying vec2 vU; varying float vG; uniform float uT, uN; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float b(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
void main(){ float t = uT*2.1+vG; vec2 q = vec2(vU.x*1.6+vG, vU.y*2.2-t); float n = b(q)*.6+b(q*2.3+4.)*.3+b(q*4.9)*.1; float x = vU.x+(n-.5)*.9*vU.y, l = .62*pow(max(0.,1.-vU.y),.62)*smoothstep(-.05,.16,vU.y); float k = smoothstep(l, l*.25, abs(x)); k *= smoothstep(1., .55, vU.y+n*.42); float c = k*k; vec3 o = mix(vec3(1.,.20,.03), vec3(1.,.72,.26), c); o = mix(o, vec3(1.,.95,.72), smoothstep(.7,1.,c)*(1.-vU.y)); gl_FragColor = vec4(o*k*(1.15+.55*uN), 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 4; sc.add(this.m);
  }
  // feux : [x, y, z, taille, force]
  poser(L) {
    const { f, d } = this; f.fill(0); L.forEach(([x, y, z, , q]) => { const i0 = Math.floor((x - X0) / LX * NX), j0 = Math.floor((z - Z0) / LZ * NZ), r = Math.ceil(POR); for (let j = Math.max(0, j0 - r); j <= Math.min(NZ - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(NX - 1, i0 + r); i++) { const c = Math.hypot((i + .5) / NX * LX + X0 - x, (j + .5) / NZ * LZ + Z0 - z), v = q * Math.max(0, 1 / (1 + (c / 4) ** 2) - 1 / (1 + (POR / 4) ** 2)), k = (j * NX + i) * 3; f[k] += v; f[k + 1] += v * y; f[k + 2] += v * ((x * 7.31 + z * 3.77) % 1 + 1) % 1; } });
    for (let k = 0; k < NX * NZ; k++) { const v = f[k * 3], o = k * 4; d[o] = 255 * (1 - Math.exp(-v * 1.1)); d[o + 1] = v ? Math.max(0, Math.min(255, (f[k * 3 + 1] / v + 4) * 5.3)) : 0; d[o + 2] = v ? 255 * f[k * 3 + 2] / v : 0; d[o + 3] = 255; }
    this.t.needsUpdate = true; L.slice(0, 64).forEach(([x, y, z, t], i) => this.a.setXYZW(i, x, y, z, t)); this.a.needsUpdate = true; this.g.instanceCount = Math.min(64, L.length);
  }
  eclairer(o) { o.traverse(e => { for (const m of [e.material].flat()) if (m && (m.isMeshStandardMaterial || m.isMeshLambertMaterial) && !m.userData.lueur) { m.userData.lueur = true; const cle = m.customProgramCacheKey() + '|lueur', ob = m.onBeforeCompile, U = this.U; m.customProgramCacheKey = () => cle; m.onBeforeCompile = (s, r) => { ob.call(m, s, r); Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uLu; uniform float uLn, uLt;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
if (uLn > .02) { vec3 oF = cameraPosition - vViewPosition*mat3(viewMatrix); vec4 lF = texture2D(uLu, (oF.xz-vec2(${X0}.,${Z0}.))/vec2(${LX}.,${LZ}.)); float hF = (oF.y-lF.g*48.1+4.)/7.5; reflectedLight.directDiffuse += diffuseColor.rgb*vec3(1.,.44,.13)*(lF.r*lF.r*2.6+lF.r*.5)*uLn*exp(-hF*hF)*(.86+.10*sin(uLt*9.3+lF.b*50.)+.06*sin(uLt*23.+lF.b*90.)); }`); }; m.needsUpdate = true; } }); }
}
