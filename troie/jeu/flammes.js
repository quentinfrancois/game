// Les flammes : un vrai feu calculé en volume (outils/fumee), filmé en deux versions, une flamme haute et une nappe large.
// Chaque image dit où brille le feu, ce qui lui reste à brûler et où il va : on glisse de l'une à l'autre sans flou, et la couleur suit la chaleur.
import * as THREE from '../lib/three.module.min.js';
import { uni } from './nature.js';
import { temps } from './troupes.js';

const N = 420, HF = 1.60, HN = .90, CHEMIN = .16; // hauteur des deux films, pour une largeur de 1
const film = (n, o) => Object.assign(new THREE.TextureLoader().load(new URL(`../donnees/${n}.webp?v=2`, import.meta.url).href), o);
export class Flammes {
  constructor(sc) {
    const G = new THREE.InstancedBufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); for (const a of [this.a, this.b]) a.setUsage(THREE.DynamicDrawUsage); G.setAttribute('aF', this.a); G.setAttribute('aG', this.b); G.instanceCount = 0; this.g = G; this.n = 0;
    const U = { uT: temps, uN: uni.nuit, uF: { value: film('feu', { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }) }, uM: { value: film('feu-sens', { generateMipmaps: false, minFilter: THREE.LinearFilter }) } }, opt = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U };
    // aF : lieu et taille ; aG : film (0 flamme, 1 nappe) et graine
    this.feu = new THREE.Mesh(G, new THREE.ShaderMaterial({ ...opt, vertexShader: `attribute vec4 aF; attribute vec2 aG; uniform float uT; varying vec2 vU; flat varying vec4 vI; flat varying vec2 vK;
void main(){ float g = aG.y, g2 = fract(g*17.31), g3 = fract(g*91.7), nappe = aG.x, w = aF.w, l = w*(nappe > .5 ? 2.5 : 1.35)*(.88+.26*g2), h = l*(nappe > .5 ? ${HN.toFixed(3)} : ${HF.toFixed(3)})*(.92+.22*g3);
  vU = vec2(position.x*(g3 > .5 ? .5 : -.5)+.5, position.y); vK = vec2(g, 1.+.45*clamp(1.35-w, 0., 1.)); float f = uT*(31.-5.*min(2., w*.4)+3.*g2)+g*64.; vI = vec4(floor(mod(f, 64.)), mod(floor(f)+1., 64.), fract(f), nappe);
  vec3 d = cameraPosition-aF.xyz; vec2 r = normalize(vec2(d.z, -d.x)+vec2(1e-4)); float p = clamp(d.y/length(d), 0., .85); vec3 q = aF.xyz+vec3(r.x, 0., r.y)*position.x*l*.5+vec3(0., (position.y-.045)*h*(1.+.30*p), 0.)-vec3(-r.y, 0., r.x)*position.y*h*p*.30+vec3(.16, 0., .05)*position.y*position.y*h*(1.+.8*sin(uT*1.3+g*9.)); vec4 v = viewMatrix*vec4(q, 1.); v.z += w*.40; gl_Position = projectionMatrix*v; }`,
      fragmentShader: `varying vec2 vU; flat varying vec4 vI; flat varying vec2 vK; uniform float uN, uT; uniform sampler2D uF, uM;
vec2 ou(float i, vec2 u){ return vec2((mod(i, 8.)+u.x)/8., 1.-(floor(i/8.)+vI.w*8.+1.-u.y)/16.); }
float ha(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); } float br(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(ha(i), ha(i+vec2(1.,0.)), f.x), mix(ha(i+vec2(0.,1.)), ha(i+vec2(1.,1.)), f.x), f.y); }
void main(){ vec2 b = vec2(.008), u = vU; float s = vK.x*37.; vec2 e = vec2(br(vec2(u.x*9.+s, u.y*7.-uT*3.4)), br(vec2(u.x*8.-s, u.y*8.-uT*3.9)))-.5; u += e*vec2(.050, .036)*smoothstep(0., .5, u.y); u = clamp(u, b, 1.-b); // un frisson fin, que le film n'a pas
  vec2 c = clamp(u, .05, .95), m = texture2D(uM, ou(vI.x, c)).rg-.502, n = texture2D(uM, ou(vI.y, c)).rg-.502; vec2 p = texture2D(uF, ou(vI.x, clamp(u-m*${(2 * CHEMIN).toFixed(3)}*vI.z, b, 1.-b))).rg, q = texture2D(uF, ou(vI.y, clamp(u+n*${(2 * CHEMIN).toFixed(3)}*(1.-vI.z), b, 1.-b))).rg;
  float a = mix(p.r*p.r, q.r*q.r, vI.z), t = mix(p.g, q.g, vI.z), x = abs(vU.x*2.-1.); a *= smoothstep(0., .20, vU.y-.05*x+.07*(br(vec2(vU.x*11.+s, uT*2.))-.5))*(1.-smoothstep(.80, 1., vU.y))*(1.-smoothstep(.86, 1., x)); if(a < .012) discard;
  float h = vK.y*a*(.34+.74*t)*(.86+.34*br(vec2(u.x*13.+s, u.y*9.-uT*3.1))); vec3 o = mix(vec3(.42,.018,.001), vec3(1.0,.120,.004), smoothstep(.02,.20,h)); o = mix(o, vec3(1.38,.30,.012), smoothstep(.16,.46,h)); o = mix(o, vec3(1.75,.66,.060), smoothstep(.40,.68,h)); o = mix(o, vec3(2.5,1.55,.45), smoothstep(.66,.96,h));
  float al = smoothstep(.0, .42, a); gl_FragColor = vec4(o*(1.+.25*uN), 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
  gl_FragColor.rgb *= smoothstep(.0, .26, a); gl_FragColor.a = al*(.96-.10*uN); }` })); this.feu.renderOrder = 4;
    // le halo : l'air qui rougeoie autour des grands feux
    const H = new THREE.InstancedBufferGeometry(); H.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); H.setIndex([0, 1, 2, 0, 2, 3]); this.h = new THREE.InstancedBufferAttribute(new Float32Array(48 * 4), 4); this.h.setUsage(THREE.DynamicDrawUsage); H.setAttribute('aF', this.h); H.instanceCount = 0; this.gh = H; this.nh = 0;
    this.halo = new THREE.Mesh(H, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: `attribute vec4 aF; varying vec2 vU; flat varying float vF; uniform float uT; void main(){ vU = position.xy; vF = .88+.08*sin(uT*9.1+aF.x)+.05*sin(uT*21.+aF.z); vec4 v = viewMatrix*vec4(aF.xyz, 1.); v.xy += position.xy*aF.w; gl_Position = projectionMatrix*v; }`,
      fragmentShader: 'varying vec2 vU; flat varying float vF; uniform float uN; void main(){ float r = dot(vU, vU); if(r > 1.) discard; float k = (1.-r)*(1.-r); gl_FragColor = vec4(vec3(1.,.36,.07)*k*k*vF*(.17+.26*uN), 1.); }' })); this.halo.renderOrder = 4.1;
    for (const m of [this.feu, this.halo]) { m.frustumCulled = false; sc.add(m); }
  }
  vider(n = 0) { this.n = n; this.nh = 0; }
  // nappe : 0 pour une flamme, 1 pour une nappe ; graine fixe par foyer, sinon la flamme sauterait d'une image à l'autre
  mettre(x, y, z, t, nappe = 0, g = -1) { if (this.n >= N || t < .03) return; const s = g < 0 ? Math.sin(x * 12.989 + z * 78.233 + nappe) * 43758.5 : g; this.a.setXYZW(this.n, x, y, z, t); this.b.setXY(this.n++, nappe, s - Math.floor(s)); }
  rougir(x, y, z, r) { if (this.nh < 48) this.h.setXYZW(this.nh++, x, y, z, r); }
  envoyer() { for (const a of [this.a, this.b, this.h]) a.needsUpdate = true; this.g.instanceCount = this.n; this.gh.instanceCount = this.nh; }
}
