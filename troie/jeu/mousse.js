// L'écume qui jaillit : les deux gerbes et les deux rouleaux calculés par le générateur de poussière (outils/fumee, genres gerbe et rouleau).
// Ici, les jets d'un instant : une étrave, une rame, un pied dans l'eau, une pierre qui tombe. Ce qui jaillit sans cesse au même endroit est dans vives.js, avec le même film.
import * as THREE from '../lib/three.module.min.js';
import { uni } from './nature.js';
import { vent } from './vent.js';
import { LIRE, planche } from './volutes.js';

let film_ = null; export const film = () => film_ ??= { uV: { value: planche('embrun', true) }, uM: { value: planche('embrun-sens', false) } };
// de l'eau pleine d'air : blanche au soleil, d'un gris bleu dans son ombre, jamais brune. Même nuit que le reste de l'eau
export const BLANC = `${LIRE(8, 8, '.320')}
vec3 blanc(vec3 t, float face, vec3 S, float nuit, float dore){ float l = t.r*max(S.x,0.)+t.b*max(-S.x,0.)+t.g*max(S.y,0.)+face*max(S.z,0.)+.35*max(-S.z,0.); vec3 c = vec3(.56,.66,.74)*(.40+.60*t.g)+vec3(.82,.78,.72)*l; return mix(c, c*vec3(1.08,.88,.68), dore*.6)*mix(vec3(1.), vec3(.13,.17,.23), nuit); }
float emietter(sampler2D b, float d, vec2 u, float s){ vec3 n = texture2D(b, u*.46+s*.37).rgb; float h = n.g*.45+n.b*.35+n.r*.20; return max(0., d*(.20+1.7*smoothstep(.30,.68,h))-.16*(1.-h)); } // l'écume n'est pas une fumée : elle est faite de paquets, le bord se déchire
`;
// l'image du film à l'âge t (0 à 1) ; les premières durent moins : l'eau part vite et retombe lentement
export const IMAGE = 'vec3 image_(float t, float v){ float f = min(14.999, 15.*pow(clamp(t,0.,1.), .8)); return vec3(floor(f)+v*16., min(15., floor(f)+1.)+v*16., fract(f)); }';
export const PIED = [.246, .246, .165, .165]; // où est la surface de l'eau, sous le milieu de l'image, pour chacune des quatre écumes

export class Mousse {
  constructor(sc, N) {
    this.N = N; this.i = this.n = 0; for (const [k, n] of [['p', 3], ['v', 3], ['vie', 1], ['max', 1], ['t', 1], ['h', 1], ['k', 1], ['code', 1], ['tour', 1], ['z', 1]]) this[k] = new Float32Array(N * n); this.ordre = [];
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); this.a = ['iA', 'iB'].map(k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }); g.instanceCount = 0;
    // iA : place et largeur ; iB : âge, épaisseur, laquelle des quatre (signe : en miroir), hauteur pour une largeur
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uBr: uni.bruit, uSo: uni.soleil, uNu: uni.nuit, uDo: uni.dore, uLu: this.lueur = { value: new THREE.Vector4(0, 0, 1, 0) }, ...film() }, vertexShader: `attribute vec4 iA, iB; uniform vec3 uSo; uniform vec4 uLu; varying vec2 vU; flat varying float vA, vG, vL; flat varying vec3 vI, vS; ${IMAGE}
void main(){ vec4 m = viewMatrix*vec4(iA.xyz, 1.); float z = -m.z, c = abs(iB.z)-1., s = sign(iB.z), h = iB.w; vec2 q = position.xy; vU = vec2(q.x*s, q.y)*.5+.5; m.xy += vec2(q.x, q.y*h)*iA.w*.5; m.y += iA.w*h*(c > 1.5 ? ${PIED[2]} : ${PIED[0]}); m.xyz *= 1.-min(iA.w*.30, z*.2)/max(z, .1); gl_Position = projectionMatrix*m;
  vec3 S = (viewMatrix*vec4(uSo, 0.)).xyz; vS = vec3(S.x*s, S.y, S.z); vA = iB.y*smoothstep(1.2, 5., z); vI = image_(iB.x, c); vG = fract(iB.w*37.)*9.; vec2 l = (iA.xz-uLu.xy)/uLu.z; vL = uLu.w*exp(-dot(l,l)); }`, fragmentShader: `varying vec2 vU; flat varying float vA, vG, vL; flat varying vec3 vI, vS; uniform float uDo; uniform sampler2D uBr; ${BLANC}
void main(){ float face; vec4 t = matiere(vI.x, vI.y, vI.z, vU, face); float a = 1.-exp(-emietter(uBr, t.a, vU, vG)*vA); if(a < .006) discard; gl_FragColor = vec4(blanc(t.rgb, face, vS, uNu, uDo)+vec3(.35,.42,.49)*(.12+1.05*t.g*t.g+.22*face)*vL, a);
#include <tonemapping_fragment>
 gl_FragColor.rgb *= mix(vec3(1.), mix(vec3(.42,1.10,1.), vec3(.80,1.,1.05), smoothstep(.12,.55,vU.y)), min(1.,vL)); // une eau qui luit éclaire l'écume par en dessous
#include <colorspace_fragment>
}` })); this.m.frustumCulled = false; this.m.renderOrder = 5; sc.add(this.m);
  }
  // lueur : une eau qui luit dans la nuit éclaire l'écume autour d'elle (où, jusqu'où, combien) ; une seule à la fois, et 0 pour l'éteindre
  // genre : 0 et 1 une gerbe, 2 et 3 un rouleau couché sur l'eau ; t : largeur en mètres, h : hauteur pour une largeur, k : épaisseur
  jeter(x, y, z, vx, vz, t, vie, k = 1, genre = Math.random() * 2 | 0, h = 1) { const i = this.i = (this.i + 1) % this.N, j = i * 3; this.p[j] = x; this.p[j + 1] = y; this.p[j + 2] = z; this.v[j] = vx; this.v[j + 1] = 0; this.v[j + 2] = vz; this.vie[i] = this.max[i] = vie; this.t[i] = t; this.h[i] = h * (.94 + .12 * Math.random()); this.k[i] = k; this.code[i] = (genre + 1) * (Math.random() < .5 ? -1 : 1); }
  maj(dt) { const { p, v, vie, max } = this, vx = vent.dx * vent.f * .9, vz = vent.dz * vent.f * .9, f = Math.exp(-dt * 1.4); for (let i = 0; i < this.N; i++) { if (vie[i] <= 0) continue; vie[i] -= dt; const j = i * 3, t = 1 - vie[i] / max[i]; p[j] += (v[j] + vx * t) * dt; p[j + 2] += (v[j + 2] + vz * t) * dt; v[j] *= f; v[j + 2] *= f; } }
  dessiner(cam) {
    const e = cam.matrixWorldInverse.elements, { p, vie, max, z, ordre } = this, [A, B] = this.a; let n = 0; for (let i = 0; i < this.N; i++) { if (vie[i] <= 0) continue; const j = i * 3; z[i] = e[2] * p[j] + e[6] * p[j + 1] + e[10] * p[j + 2] + e[14]; if (z[i] < -1) ordre[n++] = i; } ordre.length = n; ordre.sort((a, b) => z[a] - z[b]);
    for (let q = 0; q < n; q++) { const i = ordre[q], j = i * 3, t = 1 - vie[i] / max[i]; A.setXYZW(q, p[j], p[j + 1], p[j + 2], this.t[i] * (1 + .25 * t)); B.setXYZW(q, t, this.k[i] * Math.min(1, (1 - t) * 2.6), this.code[i], this.h[i]); } this.g.instanceCount = this.n = n; for (const a of this.a) { a.clearUpdateRanges(); if (n) { a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }
  }
}
