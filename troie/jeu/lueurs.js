// La nuit, les feux éclairent vraiment : une petite carte de lueurs vue du ciel, lue par tous les matériaux du jeu. Et les flammes.
import * as THREE from '../lib/three.module.min.js';
import { uni } from './nature.js';
import { temps } from './troupes.js';
import { hauteur } from './monde.js';
import { foyers, allumes } from './foyers.js';

const X0 = -110, Z0 = -228, LX = 220, LZ = 504, NX = 220, NZ = 504, POR = 15;
export class Lueurs {
  constructor(sc) {
    this.f = new Float32Array(NX * NZ * 3); this.d = new Uint8Array(NX * NZ * 4); this.t = new THREE.DataTexture(this.d, NX, NZ, THREE.RGBAFormat); this.t.magFilter = this.t.minFilter = THREE.LinearFilter; this.U = { uLu: { value: this.t }, uLn: uni.nuit, uLt: temps }; this.n = 0;
    const g = new THREE.InstancedBufferGeometry(), M = 260; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new THREE.InstancedBufferAttribute(new Float32Array(M * 4), 4); g.setAttribute('aF', this.a); g.instanceCount = 0; this.g = g;
    // les flammes : un vrai feu, simulé en volume puis filmé image par image (outils/feu). Deux films : une flamme étroite, une nappe plus large
    const film = new THREE.TextureLoader().load(new URL('../donnees/feu.webp?v=1', import.meta.url).href); film.generateMipmaps = false; film.minFilter = film.magFilter = THREE.LinearFilter; film.flipY = true; this.film = film;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: temps, uN: uni.nuit, uF: { value: film } }, vertexShader: `attribute vec4 aF; uniform float uT; varying vec2 vU; flat varying vec3 vI; varying float vK;
void main(){ float g = fract(sin(dot(aF.xz, vec2(12.989,78.233)))*43758.5), g2 = fract(g*17.31), g3 = fract(g*91.7); float w = aF.w, nappe = step(1.9, w)*step(.35, g2), h = w*(nappe > .5 ? 2.35 : 2.75)*(.88+.30*g3), l = h*(nappe > .5 ? .5*${(92.8/104.96).toFixed(3)} : .5*${(64/104.96).toFixed(3)});
vU = vec2(position.x*(g3 > .5 ? .5 : -.5)+.5, position.y); vK = g; float f = uT*(23.-3.*min(2., w*.5)+4.*g2)+g*64.; vI = vec3(floor(mod(f, 64.)), fract(f), nappe);
vec3 d = cameraPosition-aF.xyz; vec2 r = normalize(vec2(d.z,-d.x)); float p = clamp(d.y/length(d), 0., .8); vec3 q = aF.xyz + vec3(r.x,0.,r.y)*position.x*l + vec3(0.,(position.y-.05)*h*(1.+.35*p),0.) + vec3(.10,0.,.04)*position.y*position.y*h*(1.+sin(uT*1.3+g*9.)); vec4 v = viewMatrix*vec4(q,1.); v.z += w*.45; gl_Position = projectionMatrix*v; }`,
      fragmentShader: `varying vec2 vU; flat varying vec3 vI; varying float vK; uniform float uN; uniform sampler2D uF; float im(float i){ i = mod(i, 64.); vec2 c = vec2(mod(i, 8.), floor(i/8.)+vI.z*8.); vec2 u = clamp(vU, vec2(.012), vec2(.988)); return texture2D(uF, vec2((c.x+u.x)/8., 1.-(c.y+1.-u.y)/16.)).r; }
void main(){ float a = mix(im(vI.x), im(vI.x+1.), vI.y), dx = vU.x*2.-1.; a *= smoothstep(.0, .24, vU.y-.02-.09*dx*dx+.035*sin(vU.x*19.+vK*40.)+.025*sin(vU.x*47.+vK*90.)); float k = a*a; if(k < .004) discard;
vec3 o = mix(vec3(.30,.018,.002), vec3(.95,.17,.012), smoothstep(.01,.16,k)); o = mix(o, vec3(1.,.33,.030), smoothstep(.12,.46,k)); o = mix(o, vec3(1.,.55,.10), smoothstep(.42,.86,k)); o = mix(o, vec3(1.,.78,.34), smoothstep(.84,1.,k));
float f = smoothstep(.0,.10,k); gl_FragColor = vec4(o*(.80+.75*k)*(1.+.45*uN), 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
float al = smoothstep(.01,.34,k)*(.97-.12*uN); gl_FragColor.rgb *= f*mix(.50, 1., al); gl_FragColor.a = al; }` }); this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 4; sc.add(this.m);
  }
  // feux : [x, y, z, taille, force]
  poser(L) {
    const { f, d } = this; f.fill(0); L.forEach(([x, y, z, , q]) => { const i0 = Math.floor((x - X0) / LX * NX), j0 = Math.floor((z - Z0) / LZ * NZ), r = Math.ceil(POR); for (let j = Math.max(0, j0 - r); j <= Math.min(NZ - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(NX - 1, i0 + r); i++) { const c = Math.hypot((i + .5) / NX * LX + X0 - x, (j + .5) / NZ * LZ + Z0 - z), v = q * Math.max(0, 1 / (1 + (c / 4) ** 2) - 1 / (1 + (POR / 4) ** 2)), k = (j * NX + i) * 3; f[k] += v; f[k + 1] += v * y; f[k + 2] += v * ((x * 7.31 + z * 3.77) % 1 + 1) % 1; } });
    for (let k = 0; k < NX * NZ; k++) { const v = f[k * 3], o = k * 4; d[o] = 255 * (1 - Math.exp(-v * 1.1)); d[o + 1] = v ? Math.max(0, Math.min(255, (f[k * 3 + 1] / v + 4) * 5.3)) : 0; d[o + 2] = v ? 255 * f[k * 3 + 2] / v : 0; d[o + 3] = 255; }
    this.t.needsUpdate = true; L.slice(0, 84).forEach(([x, y, z, t], i) => this.a.setXYZW(i, x, y, z, t)); this.a.needsUpdate = true; this.n0 = this.g.instanceCount = Math.min(84, L.length);
  }
  // les bâtiments en feu : des flammes sur les murs et le toit, qui grandissent avec l'incendie
  bruler(L, sols, A = [], V = [], J = []) {
    let n = this.n0; const put = (x, y, z, t) => { if (n < 260) this.a.setXYZW(n++, x, y, z, t); };
    for (const b of L) { const F = foyers(b), m = allumes(b, F), k = (.45 + .55 * b.feu) * Math.min(2.5, 1.0 + b.r * .16); for (let i = 0; i < m; i++) { const [x, y, z, sx, sz, f] = F[i], c = Math.min(1, (m - i) * .45) * (.70 + .6 * ((i * .618) % 1)) * k; f ? put(x + sx * .30, y - .35, z + sz * .30, c * .72) : put(x, y - .10 * c, z, c); } }
    for (const s of sols) { const k = Math.min(1, s.t * 3, (s.T - s.t) * 1.2); for (let i = 0; i < 6; i++) { const a = i * 2.399, r = Math.sqrt(i / 6) * s.r; put(s.x + Math.cos(a) * r, hauteur(s.x, s.z), s.z + Math.sin(a) * r, 1.5 * k); } }
    for (const a of A) { const k = a.feu * a.ech; for (let i = 0; i < 7; i++) { const w = i * 2.4 + a.x, q = i ? (1.0 + (i % 3) * .55) * a.ech : 0; put(a.x + Math.cos(w) * q, a.y + (i ? .9 + i * .52 : 0) * a.ech, a.z + Math.sin(w) * q, k * (i ? 4.6 - i * .34 : 2.6) * (.85 + .3 * ((i * .618 + a.tein) % 1))); } }
    for (const v of V) put(...v); for (const v of J) put(...v);
    if (n !== this.n0 || this.nb) this.a.needsUpdate = true; this.nb = n - this.n0; this.g.instanceCount = n;
  }
  eclairer(o) { o.traverse(e => { for (const m of [e.material].flat()) if (m && (m.isMeshStandardMaterial || m.isMeshLambertMaterial) && !m.userData.lueur) { m.userData.lueur = true; const cle = m.customProgramCacheKey() + '|lueur', ob = m.onBeforeCompile, U = this.U; m.customProgramCacheKey = () => cle; m.onBeforeCompile = (s, r) => { ob.call(m, s, r); Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uLu; uniform float uLn, uLt;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
if (uLn > .02) { vec3 oF = cameraPosition - vViewPosition*mat3(viewMatrix); vec4 lF = texture2D(uLu, (oF.xz-vec2(${X0}.,${Z0}.))/vec2(${LX}.,${LZ}.)); float hF = (oF.y-lF.g*48.1+4.)/7.5; reflectedLight.directDiffuse += diffuseColor.rgb*vec3(1.,.44,.13)*(lF.r*lF.r*2.6+lF.r*.5)*uLn*exp(-hF*hF)*(.86+.10*sin(uLt*9.3+lF.b*50.)+.06*sin(uLt*23.+lF.b*90.)); }`); }; m.needsUpdate = true; } }); }
}
