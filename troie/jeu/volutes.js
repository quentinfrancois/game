// La fumée et la poussière. Deux films de vrais gaz calculés en volume (outils/fumee) : la colonne d'un incendie, qui monte sans fin,
// et le nuage soulevé du sol, qui roule et se dissipe. Chaque image sait où va sa matière : on glisse de l'une à l'autre sans saut ni fondu.
import * as THREE from '../lib/three.module.min.js';
import { uni } from './nature.js';
import { hauteur } from './monde.js';
import { vent } from './vent.js';

const CHEMIN = .16, EN = 330, G = 11; // EN : bouffées des incendies, G par foyer
const has = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
export const planche = (n, mip) => { const t = new THREE.TextureLoader().load(new URL(`../donnees/${n}.webp?v=1`, import.meta.url).href); t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; return t; };
// ce que les deux films partagent : lire la matière en suivant son mouvement, puis l'éclairer
export const LIRE = (col, lig, my) => `uniform sampler2D uV, uM; uniform float uNu;
vec2 ou(float i, vec2 u){ return vec2((mod(i, ${col}.)+u.x)/${col}., 1.-(floor(i/${col}.)+1.-u.y)/${lig}.); }
vec4 matiere(float i, float j, float f, vec2 u, out float face){ vec2 b = vec2(.006); u = clamp(u, b, 1.-b); vec3 m = texture2D(uM, ou(i, clamp(u, .07, .93))).rgb, n = texture2D(uM, ou(j, clamp(u, .07, .93))).rgb; face = mix(m.b, n.b, f);
  vec4 p = texture2D(uV, ou(i, clamp(u-(m.rg-.502)*vec2(${2 * CHEMIN}, ${my})*f, b, 1.-b))), q = texture2D(uV, ou(j, clamp(u+(n.rg-.502)*vec2(${2 * CHEMIN}, ${my})*(1.-f), b, 1.-b))); vec4 r = mix(p, q, f); float a = mix(p.a*p.a, q.a*q.a, f); r.a = -log(max(1.-a, .004)); return r; }
vec3 lumiere(vec3 t, float face, vec3 S, float fin){ float l = t.r*max(S.x, 0.)+t.b*max(-S.x, 0.)+t.g*max(S.y, 0.)+face*max(S.z, 0.)+fin*fin*1.15*max(-S.z, 0.); vec3 ciel = vec3(.31, .30, .30)*(.36+.64*t.g); return mix(ciel+vec3(.98, .75, .50)*l*(.30+.70*l), vec3(.20, .24, .34)*(.35+.65*t.g), uNu); }
`;
const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

export class Volutes {
  constructor(sc, N, NC = 72) {
    const U = { uSo: uni.soleil, uNu: uni.nuit }, inst = (n, L, base, ix) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(base, 3)); g.setIndex(ix); const A = L.map(k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }); g.instanceCount = 0; return [g, A]; };
    // les nuages : position, vitesse, âge, taille au début et à la fin, teinte, épaisseur
    this.N = N; this.i = this.n_ = this.tic = 0; for (const [k, n] of [['p', 3], ['v', 3], ['vie', 1], ['max', 1], ['t0', 1], ['t1', 1], ['c', 3], ['k', 1], ['g', 1], ['sol', 1], ['code', 1], ['tour', 1], ['z', 1], ['nette', 1]]) this[k] = new Float32Array((N + EN) * n); this.ordre = Array.from({ length: N + EN }, (_, i) => i);
    const [g, A] = inst(N + EN, ['iA', 'iB', 'iC'], [-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], [0, 1, 2, 2, 1, 3]); this.gN = g; this.aN = A;
    this.nuages = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uV: { value: planche('nuage', true) }, uM: { value: planche('nuage-sens', false) } }, vertexShader: `attribute vec4 iA, iB, iC; uniform vec3 uSo; varying vec2 vU; flat varying vec4 vB; flat varying vec3 vI, vS; flat varying float vF;
void main(){ vec4 m = viewMatrix*vec4(iA.xyz, 1.); float z = -m.z, sens = iC.y >= 4. ? -1. : 1., v = mod(iC.y, 4.), c = cos(iC.z), s = sin(iC.z); vec2 q = position.xy; vU = vec2(q.x*sens, q.y)*.5+.5; m.xy += vec2(q.x*c-q.y*s, q.x*s+q.y*c)*iA.w*.5; gl_Position = projectionMatrix*m;
  // le bas du nuage touche le sol sans s'y couper : là où il passerait dessous, on le rapproche de l'œil juste assez
  vec3 w = m.xyz*mat3(viewMatrix)+cameraPosition; float e = clamp((iC.w+.12-w.y)/max(cameraPosition.y-w.y, .5), 0., .5); vec3 r = mix(w, cameraPosition, e); r += normalize(cameraPosition-r)*min(1.3, iA.w*.17); vec4 a = projectionMatrix*viewMatrix*vec4(r, 1.); if(a.w > .5) gl_Position.z = a.z/a.w*gl_Position.w;
  vec3 S = (viewMatrix*vec4(uSo, 0.)).xyz; vS = vec3((S.x*c+S.y*s)*sens, S.y*c-S.x*s, S.z); vB = iB; vB.a *= smoothstep(1.5, 7., z); float f = clamp(iC.x, 0., 14.999); vI = vec3(floor(f)+v*16., min(15., floor(f)+1.)+v*16., fract(f)); vF = step(1.01, max(iB.r, iB.g)); }`,
      fragmentShader: `varying vec2 vU; flat varying vec4 vB; flat varying vec3 vI, vS; flat varying float vF; ${LIRE(8, 8, (2 * CHEMIN).toFixed(3))}
void main(){ float face; vec4 t = matiere(vI.x, vI.y, vI.z, vU, face); vec2 bd = smoothstep(vec2(0.), vec2(.13), min(vU, 1.-vU)); float k = t.a*vB.a*bd.x*bd.y, a = 1.-exp(-k); if(a < .005) discard; vec3 c;
  if(vF > .5){ float h = clamp(k*.75, 0., 1.); c = mix(vec3(.42,.035,.004), vec3(1.,.26,.02), smoothstep(.05,.40,h)); c = mix(c, vec3(1.,.62,.16), smoothstep(.40,1.,h))*(.7+.9*h)*vB.r*.42; } else { c = vB.rgb*lumiere(t.rgb, face, vS, 1.-a); c += vec3(.80,.15,.01)*step(vB.r, .11)*exp(-mod(vI.x, 16.)*.22)*(.38+.62*uNu)*(.35+.65*t.g); } // la fumée noire qui sort du brasier rougeoie, puis s'éteint en montant
  gl_FragColor = vec4(c, a);${FIN}}` })); this.nuages.frustumCulled = false; this.nuages.renderOrder = 5; sc.add(this.nuages);
    // les colonnes : une par foyer, tant qu'il fume
    this.C = new Map(); this.NC = NC; const V = [], I = [], H = 8; for (let j = 0; j <= H; j++) { V.push(-1, j / H, 0, 1, j / H, 0); if (j < H) { const o = j * 2; I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } }
    const [gc, AC] = inst(NC, ['iA', 'iB', 'iC', 'iD'], V, I); this.gC = gc; this.aC = AC;
    this.colonnes = new THREE.Mesh(gc, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uAirA: vent.U.uAirA, uV: { value: planche('colonne', true) }, uM: { value: planche('colonne-sens', false) } }, vertexShader: `attribute vec4 iA, iB, iC, iD; uniform vec3 uSo; uniform vec2 uAirA[9]; varying vec2 vU; flat varying vec4 vB, vD; flat varying vec3 vI, vS;
void main(){ float y = position.y, sens = iD.w; vec3 d = cameraPosition-iA.xyz; float l = length(d), p = clamp(d.y/l, 0., .92); vec2 r = normalize(vec2(d.z, -d.x)+vec2(1e-4)); vec3 av = vec3(-r.y, 0., r.x);
  // vue d'en haut, la colonne se penche un peu en arrière pour ne pas s'écraser ; le vent la couche de plus en plus. Plus la fumée est haute, plus elle est vieille : elle garde la trace du vent qui soufflait quand elle est née, et la colonne se tord quand il tourne
  float ag = clamp(y*sqrt(iC.w)*.54, 0., 7.99); int ai = int(ag); vec2 ve = mix(uAirA[ai], uAirA[ai+1], fract(ag));
  vec3 q = iA.xyz + vec3(r.x, 0., r.y)*position.x*iA.w*.5 + (vec3(0., 1., 0.)-av*p*.55)*y*iC.w + vec3(ve.x, 0., ve.y)*y*y*iC.w*.36; vec4 m = viewMatrix*vec4(q, 1.); m.z += min(2.4, iA.w*.14); gl_Position = projectionMatrix*m; vU = vec2(position.x*sens*.5+.5, y);
  vec3 S = (viewMatrix*vec4(uSo, 0.)).xyz; vS = vec3(S.x*sens, S.y, S.z); vB = iB; vB.a *= smoothstep(2., 12., l); float f = mod(iC.x, 32.); vI = vec3(floor(f), mod(floor(f)+1., 32.), fract(f)); vD = vec4(iC.y, iC.z, iD.x, iD.y); }`,
      fragmentShader: `varying vec2 vU; flat varying vec4 vB, vD; flat varying vec3 vI, vS; ${LIRE(8, 4, CHEMIN.toFixed(3))}
void main(){ float face, y = vU.y; vec4 t = matiere(vI.x, vI.y, vI.z, vU, face); float k = t.a*vB.a*(1.-smoothstep(vD.x-.34, vD.x, y))*smoothstep(vD.y-.30, vD.y, y+.001)*smoothstep(0., .07, y)*smoothstep(0., .12, min(vU.x, 1.-vU.x)), a = 1.-exp(-k); if(a < .005) discard;
  vec3 c = vB.rgb*lumiere(t.rgb, face, vS, 1.-a); c += vec3(1.05,.24,.03)*vD.z*exp(-y*vD.w)*a*t.g*t.g; gl_FragColor = vec4(c, a);${FIN}}` })); this.colonnes.frustumCulled = false; this.colonnes.renderOrder = 3.9; sc.add(this.colonnes);
  }
  // un nuage : position, vitesse, vie, pesanteur, largeur au début et à la fin, teinte, épaisseur, inclinaison, hauteur du sol
  nuage(x, y, z, vx, vy, vz, vie, g, t0, t1, r, v, b, k, tour = 0, sol = y - .3) { const i = this.i = (this.i + 1) % this.N, j = i * 3; this.p[j] = x; this.p[j + 1] = y; this.p[j + 2] = z; this.v[j] = vx; this.v[j + 1] = vy; this.v[j + 2] = vz; this.vie[i] = this.max[i] = vie; this.g[i] = g; this.t0[i] = t0; this.t1[i] = t1; this.c[j] = r; this.c[j + 1] = v; this.c[j + 2] = b; this.k[i] = k; this.sol[i] = sol; this.tour[i] = tour; this.code[i] = Math.random() * 8 | 0; }
  // un foyer qui fume, redit à chaque image tant qu'il brûle : largeur et hauteur de la colonne, épaisseur, teinte, rougeoiement à sa base
  colonne(cle, x, y, z, l, h, k, teinte, chaud = 0) { let c = this.C.get(cle); if (!c) { if (this.C.size >= this.NC - (teinte[0] > .3 ? 30 : 0)) return; this.C.set(cle, c = { av: .02, co: 0, ph: Math.random() * 32, pa: 0, gr: Math.random() * 97 | 0, k: 0, l, h, sens: Math.random() < .5 ? -1 : 1 }); } c.x = x; c.y = y; c.z = z; c.lv = l; c.hv = h; c.kv = k; c.r = teinte; c.ch = chaud; c.vu = 0; if (c.co) { c.co = 0; c.av = .02; } }
  get plein() { return this.n_ / this.N; }
  maj(dt) {
    const { p, v, vie, max } = this, vx = vent.dx * vent.f * .78, vz = vent.dz * vent.f * .78, f = Math.exp(-dt * 1.7), fy = Math.exp(-dt * .7); this.tic++; for (let i = 0; i < this.N; i++) { if (vie[i] <= 0) continue; vie[i] -= dt; const j = i * 3, t = 1 - vie[i] / max[i]; v[j + 1] += this.g[i] * dt; p[j] += (v[j] + vx * t) * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += (v[j + 2] + vz * t) * dt; v[j] *= f; v[j + 2] *= f; v[j + 1] *= fy;
      if ((i + this.tic) % 6 === 0) { const r = (this.t0[i] + (this.t1[i] - this.t0[i]) * t) * .36, x = p[j], z = p[j + 2]; this.sol[i] = Math.max(hauteur(x, z), hauteur(x + r, z), hauteur(x - r, z), hauteur(x, z + r), hauteur(x, z - r)); } }
    for (const [cle, c] of this.C) { const u = Math.min(1, dt * 1.6); c.vu += dt; c.l += (c.lv - c.l) * u; c.h += (c.hv - c.h) * u; const w = 1.15 * Math.sqrt(c.h) / c.h; c.ph += dt * w / .046; c.pa += dt * w * .8; c.av = Math.min(1.36, c.av + dt * w); if (c.vu > .3) { c.co += dt * w; c.ch *= 1 - Math.min(1, dt * 3); if (c.co > 1.3) this.C.delete(cle); } else c.k += (c.kv - c.k) * u; }
  }
  // la fumée noire d'un incendie : des bouffées qui montent l'une derrière l'autre, gonflent, pâlissent et se couchent dans le vent ; vue d'en haut, elle garde son volume
  panaches() {
    const nu = uni.nuit.value; let q = this.N; const { p, vie, max, t0, t1, c: T, k, sol, tour, code } = this, fin = this.N + EN; for (const c of this.C.values()) { if (c.r[0] > .2) continue; const age = Math.sqrt(c.h) / .92; /* secondes du pied au sommet */ for (let i = 0; i < G && q < fin; i++) {
      const b = c.pa + i / G, tr = Math.floor(b), u = b - tr; if (u > c.av || u < c.co) continue; const s = i * 13 + tr * 7 + c.gr, j = q * 3, w = .30 + u, a = has(s) * 6.283, d = c.l * .26 * has(s + .5) * w, h = c.h * Math.pow(u, .86), [ax, az] = vent.passe(u * age), f = 1 + 1.7 * u + nu * 1.6, o = c.ch * (.16 * Math.max(0, 1 - u * 5) + nu * .62 * Math.max(0, 1 - u * 1.7) ** 2);
      p[j] = c.x + ax * u * u * c.h * .48 + Math.sin(a) * d; p[j + 1] = c.y + c.l * .06 + h; p[j + 2] = c.z + az * u * u * c.h * .48 + Math.cos(a) * d; max[q] = 1; vie[q] = 1 - u; t0[q] = c.l * (.62 + .2 * has(s + .2)); t1[q] = c.l * (1.75 + .5 * has(s + .7)); T[j] = c.r[0] * f + o; T[j + 1] = c.r[1] * f + o * .26; T[j + 2] = c.r[2] * f + o * .04;
      k[q] = c.k * 1.6 * (1 + 2.2 * Math.max(0, 1 - u * 7)) * Math.min(1, (c.av - u) * 6) * Math.min(1, (u - c.co) * 6 + (c.co ? 0 : 1)); tour[q] = (has(s + .9) - .5) * 1.6; code[q] = has(s + .3) * 8 | 0; sol[q] = c.y - 4; q++; } }
    return q - this.N;
  }
  dessiner(cam) {
    // la fumée ne bouche jamais la vue : entre l'œil et ce qu'il regarde, elle s'efface, et on ne la dessine même plus
    const e = cam.matrixWorldInverse.elements, { p, vie, max, z, ordre } = this, fin = this.N + this.panaches(), P = cam.position, D = Math.min(170, Math.max(6, P.y - hauteur(P.x, P.z)) / Math.max(.15, e[6])); const cv = uni.cav.value, R = cv.w > .5 ? Math.hypot(cv.x - P.x, cv.y - P.y, cv.z - P.z) : 0; /* derrière un cavalier, la poussière de ses sabots se voit : elle ne s'efface que tout contre l'œil */ let n = 0; this.n_ = 0; for (let i = 0; i < fin; i++) { if (vie[i] <= 0) continue; const j = i * 3; z[i] = e[2] * p[j] + e[6] * p[j + 1] + e[10] * p[j + 2] + e[14]; if (i < this.N) this.n_++; const u = Math.min(1, R ? (-z[i] / R - .42) / .42 : (-z[i] / D - .30) / .40); if (u > .08 && z[i] < -1) { this.nette[i] = u * u * (3 - 2 * u); ordre[n++] = i; } }
    const O = ordre.slice(0, n).sort((a, b) => z[a] - z[b]), [A, B, C] = this.aN; for (let q = 0; q < n; q++) { const i = O[q], j = i * 3, t = 1 - vie[i] / max[i], s = this.t0[i] + (this.t1[i] - this.t0[i]) * Math.sqrt(t); A.setXYZW(q, p[j], p[j + 1], p[j + 2], s); B.setXYZW(q, this.c[j], this.c[j + 1], this.c[j + 2], this.k[i] * Math.min(1, Math.max(t, R ? t * max[i] * .6 : 0) * 7) * (1 - t) * (1 - t * .35) * this.nette[i]); C.setXYZW(q, t * 14.99, this.code[i], this.tour[i], this.sol[i]); }
    this.envoyer(this.gN, this.aN, n); const L = [...this.C.values()].filter(c => c.r[0] > .2); for (const c of L) c.d = e[2] * c.x + e[6] * c.y + e[10] * c.z; L.sort((a, b) => a.d - b.d); const [a, b, c_, d] = this.aC; L.forEach((c, i) => { a.setXYZW(i, c.x, c.y, c.z, c.l); b.setXYZW(i, ...c.r, c.k); c_.setXYZW(i, c.ph, c.av, c.co, c.h); d.setXYZW(i, c.ch, 62 / Math.sqrt(c.h), 0, c.sens); }); this.envoyer(this.gC, this.aC, L.length);
  }
  envoyer(g, A, n) { g.instanceCount = n; for (const a of A) { a.clearUpdateRanges(); if (n) { a.addUpdateRange(0, n * 4); a.needsUpdate = true; } } }
}
