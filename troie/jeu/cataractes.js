// L'eau qui tombe. Chaque goutte est à l'endroit où la mène le temps écoulé depuis qu'elle a quitté la lèvre : le dessin accélère, s'étire et se déchire tout seul.
// Le dessin vient d'une vraie nappe calculée (outils/chutes) : 16 âges, de la nappe lisse aux gouttes. Au pied : la gerbe qui rebondit, puis l'écume qui s'écarte.
import * as THREE from '../lib/three.module.min.js'; import { uni, NUAGE } from './nature.js'; import { temps } from './troupes.js';

const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, mel = (a, b, t) => a + (b - a) * t, lisse = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); }, G = 8, COTE = 256, AGES = 16;
const base = new URL('../donnees/', import.meta.url); export const NAPPE = { value: null };
export const chargerChutes = () => new Promise(ok => { const i = new Image(); i.onerror = () => ok(); i.onload = () => {
  const k = document.createElement('canvas'); k.width = COTE; k.height = COTE * AGES; const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, COTE, COTE * AGES).data, t = new THREE.DataArrayTexture(new Uint8Array(d.buffer), COTE, COTE, AGES);
  t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; NAPPE.value = t; ok(); }; i.src = new URL('chute.webp?v=1', base).href; });

/* ---------- le dessin ---------- */
// lire(x, s, âge) : x en mètres, s l'heure où cette eau a quitté la lèvre
export const NAPPE_ = `uniform highp sampler2DArray uNa;
vec3 lire(float x, float s, float age){ float k = clamp(age/1.3, 0., 1.)*15., i = min(14., floor(k)); vec2 p = vec2(x/1.6, s/1.6); return mix(texture(uNa, vec3(p, i)).rgb, texture(uNa, vec3(p, i+1.)).rgb, k-i); }
vec3 eau2(float x, float s, float age){ vec3 a = lire(x, s, age), b = lire(x*.74+.61, s*.81+.37, age*.8+.1); vec2 d = -log(1.-min(a.rg,vec2(.985)))-.8*log(1.-min(b.rg,vec2(.985))); return vec3(d*1.43, (a.b+b.b-1.)*1.2); }
`;
const vertex = `attribute vec4 aF, aG; attribute vec3 aL; varying vec4 vF; varying vec3 vN, vW, vL; varying vec2 vG; uniform float uT;
#include <fog_pars_vertex>
void main(){
  // aF : temps depuis la lèvre, place en travers (m), âge du dessin, force ; aG : la normale, puis le genre ; aL : de quel côté est la largeur, et la graine
  vec3 P = position, N = aG.xyz; float t = aF.x, s = uT-t, g = aL.z, ge = aG.w; vec3 la = vec3(aL.x, 0., aL.y), av = vec3(aL.y, 0., -aL.x);
  if(ge < .5){ // la nappe ondule : le mouvement naît à la lèvre et descend avec l'eau
    float a = .075*pow(t, 1.3); P += la*a*(sin(s*6.7+g)+.7*sin(s*12.9+g*2.3)+.5*sin(s*23.+aF.y*4.))+av*a*(sin(s*8.3+g*1.7)+.7*sin(s*17.1+aF.y*3.+g)); P += N*(.05*t)*sin(s*15.+aF.y*7.+g); }
  else if(ge < 1.5){ float b = sin(s*11.+aF.y*5.+g)+.8*sin(s*19.+aF.y*11.-g)+.6*sin(s*31.+aF.y*17.); float u = aF.z; P.y += u*b*.26; P += N*u*b*.16; }
  vF = aF; vN = N; vW = (modelMatrix*vec4(P,1.)).xyz; vG = vec2(ge, g); vL = la; vec4 mvPosition = viewMatrix*vec4(vW,1.); gl_Position = projectionMatrix*mvPosition;
#include <fog_vertex>
}`;
const fragment = `varying vec4 vF; varying vec3 vN, vW, vL; varying vec2 vG; uniform float uNu, uDo; uniform vec3 uSo; ${NUAGE}${NAPPE_}
#include <fog_pars_fragment>
void main(){
  float ge = floor(vG.x+.5), t = vF.x, s = uT-t, x = vF.y+vG.y*3.7, a, bl; vec3 V = normalize(cameraPosition-vW), N = normalize(vN), q; vec3 so = normalize(uSo);
  if(ge < .5){
    q = eau2(x, s, vF.z); float f = smoothstep(.08,.58,abs(dot(N,V))-.42*max(0.,1.-q.x*.8)*smoothstep(.02,.3,vF.z)), jeune = smoothstep(.30,.0,vF.z), d = max(0., q.x*.95+q.y*.8-.28*smoothstep(.1,.5,vF.z))*f*vF.w; a = 1.-exp(-d*1.05); a = max(a, jeune*.50*f*vF.w); bl = (1.-exp(-d*.62))*mix(1., .45, jeune); }
  else if(ge < 1.5){ q = eau2(x, s, .55+vF.z*1.1); float d = max(0., q.x*.55+q.y*1.6-.30-.9*(1.-min(1.,vF.w)))*min(1.,vF.w*1.6); a = (1.-exp(-d*.9))*.8; bl = .60+.36*a; }
  else { float o = vF.z; float br = texture2D(uBr, vW.xz*.23+vec2(uT*.03,-uT*.02)).g-.5; q = eau2(x*(.75+.9*o)+br*.9, s*.78+br*.55, .26+o*.45); float d = max(0., q.x+q.y*.7-mix(.25,1.55,sqrt(o)))*vF.w*smoothstep(1.,.72,o); a = (1.-exp(-d*1.0))*.90; bl = .46+.40*(1.-exp(-max(0.,q.x*.7+q.y*.6-.35))); }
  if(a < .008) discard;
  // l'eau blanche boit la lumière de partout ; ses cordes ont un côté au soleil, et à contre-jour elle s'allume
  float co = dot(vL, so), face = .5+.5*dot(ge > 1.5 ? vec3(0.,1.,0.) : N, so), tr = pow(max(0., dot(-V, so)), 3.); float lu = .70+.20*face+.22*q.z*sign(co+.001)*min(1.,abs(co)*2.)+.35*tr*(1.-a*.5);
  vec3 c = mix(vec3(.115,.225,.235), vec3(.89,.95,.985), bl)*lu; c += vec3(1.,.95,.86)*smoothstep(1.2,2.6,q.x+q.y)*.16*face; c = mix(c, c*vec3(1.07,.90,.70), uDo*.6)*mix(vec3(1.), vec3(.17,.23,.31), uNu)*mix(1.,nuage(vW.xz),.8);
  gl_FragColor = vec4(c, a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;
let mat = null; const matiere = () => mat ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: temps, uBr: uni.bruit, uNu: uni.nuit, uDo: uni.dore, uSo: uni.soleil, uNa: NAPPE }, vertexShader: vertex, fragmentShader: fragment });

/* ---------- la forme : ce que l'on fait tomber ---------- */
// une chute : { x, y, z, ux, uz (vers où elle part), w (demi-largeur), y1 (où elle arrive), v (son élan), sec (rien au pied), r (jusqu'où va l'écume), f (force) }
export const duree = (y, y1, h = 0) => (-h + Math.sqrt(h * h + 2 * G * Math.max(.02, y - y1))) / G;
export class Averse {
  constructor() { this.p = []; this.f = []; this.g = []; this.l = []; this.i = []; }
  v(p, t, x, age, force, n, genre, la, gr) { this.p.push(...p); this.f.push(t, x, age, force); this.g.push(...n, genre); this.l.push(la[0], la[1], gr); return this.p.length / 3 - 1; }
  grille(j, m) { for (let k = 0; k < m; k++) this.i.push(j + k, j + k + 1, j + m + 2 + k, j + k, j + m + 2 + k, j + m + 1 + k); }
  // un tube aplati le long d'un chemin : Q = [[x, y, z, temps, demi-largeur, demi-épaisseur, force], ...] ; la : le travers ; l'épaisseur se prend en travers du courant, à plat sur la lèvre puis debout dans la chute
  tube(Q, la, gr, age0 = 0) { const M = 12; Q.forEach(([x, y, z, t, w, e, f], i) => { const j = this.p.length / 3, p = Q[Math.max(0, i - 1)], q = Q[Math.min(Q.length - 1, i + 1)], tx = q[0] - p[0], ty = q[1] - p[1], tz = q[2] - p[2]; let nx = ty * la[1], ny = tz * la[0] - tx * la[1], nz = -ty * la[0]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (let k = 0; k <= M; k++) { const a = k / M * TAU, c = C(a), s = S(a), u = Math.sign(c) * Math.abs(c) ** .75; this.v([x + la[0] * w * u + nx * e * s, y + ny * e * s, z + la[1] * w * u + nz * e * s], t, u * w + (s > 0 ? 0 : 5.3), age0 + t, f, [la[0] * c * .9 + nx * s, ny * s + .08, la[1] * c * .9 + nz * s], 0, la, gr); } if (i) this.grille(j - M - 1, M); }); }
  tombe({ x, y, z, ux, uz, w, y1, v = .85, f = 1, sec = false, r = 1.6, gerbe = 1 }) {
    const gr = Math.abs(S(x * 12.9 + z * 78.2) * 43.7) % 6.28, T = duree(y, y1), n = Math.max(6, Math.ceil(T * 14)), la = [uz, -ux], Q = [[x - ux * .16, y + .015, z - uz * .16, -.12, w, .012, 0], [x - ux * .07, y + .015, z - uz * .07, -.05, w, .02, f * .35]]; for (let i = 0; i <= n; i++) { const t = T * i / n; Q.push([x + ux * v * t, y - G * t * t / 2, z + uz * v * t, t + .02, w * (1 - .14 * lisse(0, .3, t) + .12 * t), .03 + .11 * t, f * lisse(-.10, .16, t)]); } this.tube(Q, la, gr); if (sec) return this;
    const X = x + ux * v * T, Z = z + uz * v * T, e = .06 + .11 * T, H = Math.min(1.25, Math.sqrt(y - y1) * .62) * gerbe; for (const [vr, vy, k] of [[.75, 2.5, 1.5], [1.35, 1.7, 1.7]]) this.gerbe([X, y1, Z], la, w * .92, e, vr * H, vy * H, T, gr + k, f * k * .62); this.ecume([X, y1 + .03, Z], la, w, e, r, T, gr, f); return this;
  }
  // une couronne qui rebondit autour du pied
  gerbe([x, y, z], la, w, e, vr, vy, T, gr, f) { const M = 26, n = 6, D = 2 * vy / G; for (let i = 0; i <= n; i++) { const t = D * i / n, j = this.p.length / 3, F = f * (1 - lisse(.12, .92, i / n)); for (let k = 0; k <= M; k++) { const a = k / M * TAU, c = C(a), s = S(a), nx = la[0] * c - la[1] * s, nz = la[1] * c + la[0] * s; this.v([x + la[0] * w * c - la[1] * e * s + nx * vr * t, y + vy * t - G * t * t / 2 + .02, z + la[1] * w * c + la[0] * e * s + nz * vr * t], T + t, k / M * 3.2, t, F, [nx, .4, nz], 1, la, gr); } if (i) this.grille(j - M - 1, M); } }
  // l'écume s'écarte sur l'eau, de plus en plus lente et de plus en plus claire-semée
  ecume([x, y, z], la, w, e, r, T, gr, f) { const M = 18, n = 6; for (let i = 0; i <= n; i++) { const q = i / n, j = this.p.length / 3, t = -.75 * Math.log(1 - q * .92); for (let k = 0; k <= M; k++) { const a = k / M * TAU, c = C(a), s = S(a), nx = la[0] * c - la[1] * s, nz = la[1] * c + la[0] * s, o = r * q; this.v([x + la[0] * w * c - la[1] * e * s + nx * o, y, z + la[1] * w * c + la[0] * e * s + nz * o], T + t, k / M * 4.8, q, f * 1.5 * lisse(1, .25, q), [0, 1, 0], 2, la, gr); } if (i) this.grille(j - M - 1, M); } }
  // une eau qui dévale en suivant des points : P = [[x, y, z], ...], elle prend de la vitesse avec la hauteur perdue
  devale(P, la, w0, w1, { v = 1, e = .05, f = 1, t0 = 0, age = .28 } = {}) { let t = t0, s = v; const Q = P.map((p, i) => { const o = P[i - 1]; if (o) { const l = Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]), s1 = Math.sqrt(Math.max(.3, s * s + 2 * G * (o[1] - p[1]) * .8)); t += l / ((s + s1) / 2); s = s1; } const q = i / (P.length - 1); return [...p, t, mel(w0, w1, q), e * mel(.4, 1, lisse(0, .3, q)) + .05 * q, f * lisse(-.02, .16, q) * (1 - .7 * lisse(.86, 1, q))]; }); this.tube(Q, la, Math.abs(S(P[0][0] * 3.1 + P[0][2]) * 5), age); return this; }
  maille() { const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', this.p, 3], ['aF', this.f, 4], ['aG', this.g, 4], ['aL', this.l, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(this.i); g.computeBoundingSphere(); g.boundingSphere.radius += .6; const m = new THREE.Mesh(g, matiere()); m.renderOrder = 4; m.userData.bords = []; return m; }
}

/* ---------- toutes les chutes du pays, une maille par ouvrage ---------- */
export class Cataractes {
  constructor(sc, vives, J) { this.sc = sc; this.vives = vives; this.J = J; this.L = new Map(); }
  // L : les chutes ; quand() : coulent-elles ?
  poser(cle, L, quand) { this.oter(cle); if (!L?.length) return; const A = new Averse(); for (const q of L) q.P ? A.devale(q.P, q.la, q.w0, q.w1, q) : A.tombe(q); const m = A.maille(), o = { cle, L, m, quand, vu: false }; this.sc.add(m); this.L.set(cle, o); this.voir_(o); }
  oter(cle) { const q = this.L.get(cle); if (q) { this.sc.remove(q.m); q.m.geometry.dispose(); this.vives?.oter('ch' + cle); this.L.delete(cle); } }
  voir_(o) { const vu = o.quand ? !!o.quand() : true; o.m.visible = vu; if (vu === o.vu) return; o.vu = vu; if (!vu) this.vives?.oter('ch' + o.cle); else this.embruns_(o); }
  // les gouttes qui se détachent de la nappe en route, et la brume qui se lève au pied des hautes chutes
  embruns_({ cle, L }) {
    const J = this.J, R = Math.random; if (!J || !this.vives) return; L.forEach((q, k) => { if (q.P || q.sec) return; const { x, y, z, ux, uz, w, y1, v = .85, f = 1 } = q, H = y - y1, T = duree(y, y1), E = [], X = x + ux * v * T, Z = z + uz * v * T; if (H < .5) return;
      for (let i = 0, n = Math.round(5 + H * 5 * f); i < n; i++) { const t = T * (.12 + .7 * R()), u = (R() * 2 - 1) * w * 1.05; J.gouttes(E, x + ux * v * t + uz * u, y - G * t * t / 2, z + uz * v * t - ux * u, 1, { v: -G * t, r: .22, dx: ux * v, dz: uz * v, vie: Math.max(.12, T - t), t: .05, jeu: .3, fond: y1, op: .8 }); }
      if (H > 1.4) { const h = Math.min(1.6, H / 4); J.gouttes(E, X, y1 + .05, Z, Math.round(10 + 9 * h), { v: 1.6 + h, r: .45, dx: ux * .5, dz: uz * .5, vie: .5 + .15 * h, t: .07, fond: y1 }); J.brume(E, X, y1 + .25 + .3 * h, Z, Math.round(3 + 4 * h), { v: .45 + .2 * h, t: .6 + .7 * h, r: .5 + .3 * h, dx: ux * .35, dz: uz * .35, op: .07 + .04 * h, vie: 2.2 }); }
      this.vives.poser('ch' + cle + '_' + k, X, Z, 5 + H, E, 1); });
  }
  maj() { for (const o of this.L.values()) if (o.quand) this.voir_(o); }
}
