// Les traits enflammés : une langue de feu couchée par la vitesse, et la fumée qu'elle laisse derrière elle, posée sur la courbe du tir.
// Tout se calcule sur la carte graphique à partir du départ, de l'arrivée et de l'heure : une volée entière ne coûte presque rien.
import * as THREE from '../lib/three.module.min.js';
import { uni } from './nature.js';
import { vent } from './vent.js';

const N = 180, S = 20;
const COMMUN = `attribute vec4 iA, iB, iC, iD; uniform float uH; vec3 vol(float t){ float q = t/iB.w, o = .5*t*(t-iB.w); return mix(iA.xyz, iB.xyz, q)+vec3(iD.x*o, 4.*iC.x*q*(1.-q), iD.y*o); }
`, BRUIT = `float ha(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); } float br(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(ha(i), ha(i+vec2(1.,0.)), f.x), mix(ha(i+vec2(0.,1.)), ha(i+vec2(1.,1.)), f.x), f.y); }
`;
export class Brandons {
  constructor(sc) {
    this.uH = { value: 0 }; this.i = 0; this.fin = -1; const D = [0, 1, 2, 3].map(() => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4).fill(-99), 4); a.setUsage(THREE.DynamicDrawUsage); return a; }); this.D = D;
    const forme = (P, I) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); ['iA', 'iB', 'iC', 'iD'].forEach((k, i) => g.setAttribute(k, D[i])); g.instanceCount = N; return g; }, P = [], I = []; for (let s = 0; s <= S; s++) { P.push((s / S) ** 1.6, -1, 0, (s / S) ** 1.6, 1, 0); if (s < S) { const o = s * 2; I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } }
    const M = (v, f, o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uH: this.uH, uNu: uni.nuit }, vertexShader: COMMUN + v, fragmentShader: BRUIT + f });
    // la traînée : chaque point a l'âge de l'instant où la flèche est passée là ; il dérive, s'élargit, s'efface
    this.fumee = new THREE.Mesh(forme(P, I), M(`varying vec2 vQ; varying vec3 vA;
void main(){ float ta = iC.y, a0 = uH-iA.w, dur = 1.1+.5*min(ta, 2.4), te = clamp(a0-position.x*dur, 0., iB.w), age = a0-te; if(a0 < 0. || a0 > iB.w+dur){ gl_Position = vec4(2., 2., 2., 1.); return; }
  vec3 p = vol(te), d = normalize(vol(te+.02)-vol(te-.02)+vec3(1e-5)); float g = iC.z*6.28; p += (vec3(iD.z, .42, iD.w)+vec3(sin(te*11.+g)+.6*sin(te*31.+g*5.), .8*sin(te*14.+g*3.)+.5*sin(te*37.+g), cos(te*12.+g)+.6*cos(te*29.+g*2.))*.42*ta)*age; vec3 o = cameraPosition-p; float l = length(o); vec3 c = normalize(cross(d, o)+vec3(1e-5));
  p += c*position.y*max(ta*(.05+.46*sqrt(age)), l*.0011); vQ = vec2(te*length(iB.xyz-iA.xyz)/iB.w/ta, position.y); vA = vec3(age, exp(-age*(2.9/(.6+.4*ta)))*(1.-position.x*position.x)*smoothstep(0., .05, te), g); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`,
    `varying vec2 vQ; varying vec3 vA; uniform float uNu;
void main(){ float y = vQ.y, n = br(vec2(vQ.x*1.1+vA.z*9., y*1.3-vA.x*1.4))*.62+br(vec2(vQ.x*2.9, y*2.8+vA.z*5.+vA.x*2.))*.38, a = vA.y*smoothstep(.34, 1.02, (1.-y*y)*(.12+1.25*n))*.90; if(a < .004) discard;
  float f = exp(-vA.x*48.); vec3 c = mix(mix(vec3(.120, .108, .092), vec3(.045, .05, .065), uNu)*(.55+.9*n), vec3(1.05, .17, .008), f); gl_FragColor = vec4(c, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.rgb *= a; gl_FragColor.a = a*(1.-.55*f); }`)); this.fumee.renderOrder = 5.1;
    // la flamme : une goutte serrée sur la pointe, que la vitesse déchire en langues vers l'arrière, dans un halo
    this.feu = new THREE.Mesh(forme([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], [0, 1, 2, 2, 1, 3]), M(`varying vec2 vP; varying float vG;
void main(){ float a0 = uH-iA.w; if(a0 < 0. || a0 > iB.w){ gl_Position = vec4(2., 2., 2., 1.); return; } vec3 p = vol(a0), d = vol(a0+.02)-vol(a0-.02); vec4 m = viewMatrix*vec4(p, 1.); vec3 e = (viewMatrix*vec4(normalize(d), 0.)).xyz; float f = max(.42, length(e.xy)), k = iC.y*max(1., -m.z/62.); vec2 u = normalize(e.xy+vec2(1e-4));
  float t = mix(-.75, 2.1, position.x*.5+.5); vP = vec2(t, position.y*.75); vG = iC.z; m.xy += (-u*(t-.62)*f+vec2(-u.y, u.x)*vP.y)*k; m.z += .25; gl_Position = projectionMatrix*m; }`,
    `varying vec2 vP; varying float vG; uniform float uH, uNu;
void main(){ float t = vP.x, s = vG*64., q = max(t+.12, 0.), v = uH*7.5; // q : distance derrière la pointe
  float y = vP.y+((br(vec2(t*1.5-v, s))-.5)*.30+(br(vec2(t*4.2-v*1.9, s+7.))-.5)*.13)*q, w = (.36+.10*sin(s*3.))*pow(q, .68)*exp(-q*.72)+.004, c0 = 1.-abs(y)/w;
  float n = br(vec2(t*1.7-v*1.2, y*13.+s))*.56+br(vec2(t*4.6-v*2.4, y*27.+s*1.7))*.44, k = t < -.12 ? 0. : clamp(c0*1.15+.12-(1.-n)*2.15*smoothstep(-.30, 1.0, q)-max(0., q-1.2)*.8, 0., 1.);
  float h = exp(-dot(vP, vP)*5.)*(.15+.50*uNu)*(.85+.3*br(vec2(uH*14., s)))*(1.-smoothstep(.5, .75, length(vP*vec2(step(vP.x, 0.), 1.)))); if(k+h < .006) discard;
  float e = k*(.93-.30*q); vec3 c = mix(vec3(.55,.030,.002), vec3(1.05,.150,.006), smoothstep(.0,.20,e)); c = mix(c, vec3(1.35,.36,.020), smoothstep(.16,.46,e)); c = mix(c, vec3(1.7,.80,.13), smoothstep(.42,.74,e)); c = mix(c, vec3(2.4,1.8,.85), smoothstep(.74,1.,e));
  float o = smoothstep(.0, .22, k); gl_FragColor = vec4(mix(vec3(1.,.24,.025), c, o), 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.rgb *= max(o, h); gl_FragColor.a = o*.92; }`)); this.feu.renderOrder = 5.2;
    for (const m of [this.fumee, this.feu]) { m.frustumCulled = false; m.visible = false; sc.add(m); }
  }
  // taille : 1 pour une flèche, 2 et plus pour un trait divin ou une jarre
  // w : ce que le vent ajoute au trait, en m/s² ; la fumée, elle, s'en va avec lui
  tirer(a, b, T, h, taille = 1, w) { const i = this.i = (this.i + 1) % N, [A, B, C, E] = this.D, v = vent.passe(1), t = this.uH.value; A.setXYZW(i, a[0], a[1], a[2], t); B.setXYZW(i, b[0], b[1], b[2], T); C.setXYZW(i, h, taille, Math.random(), 0); E.setXYZW(i, w ? w[0] : 0, w ? w[1] : 0, v[0] * .75, v[1] * .75); for (const d of this.D) { d.addUpdateRange(i * 4, 4); d.needsUpdate = true; } this.fin = Math.max(this.fin, t + T + 2.6); }
  maj(dt) { this.uH.value += dt; this.fumee.visible = this.feu.visible = this.uH.value < this.fin; }
}
