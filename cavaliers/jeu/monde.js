// Le décor : plaine, rivière, forteresse de Hautgarde, Tour de Cendre, mines, forêts et constructions.
import * as THREE from '../lib/three.module.min.js';
import { temps } from './troupes.js';
import { MAT, uni, NUAGE, VOILE, matiereSol, creerCiel, creerMonts, creerEau, creerHerbes, Foret, geoRoche, matRoche } from './nature.js';

export const LX = 180, LZ = 236, EAU = 0, regard = uni.regard;
const NX = LX * 2 + 1, NZ = LZ * 2 + 1;
export const lisse = (t, a, b) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mel = (a, b, t) => a + (b - a) * t;

/* bruit */
const perm = new Uint8Array(512); { let g = 20261224; const r = () => (g = (g * 48271) % 2147483647) / 2147483647; const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0;[p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
export function bruit(x, y) { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (i, j) => perm[perm[i & 255] + (j & 255)] / 255; return mel(mel(h(X, Y), h(X + 1, Y), a), mel(h(X, Y + 1), h(X + 1, Y + 1), a), b); }
export const fbm = (x, y, n = 4) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * bruit(x, y); x = x * 2.03 + 11.3; y = y * 2.03 + 7.7; a *= .5; } return s; };
let graine = 99; export const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647;

/* lieux */
export const FORT = { x: 0, z: 158, r: 54, donjon: [0, 176], porte: [0, 104], cour: [0, 142], h: 6.5 };
export const CENDRE = { x: 0, z: -160, r: 46, tour: [0, -177], porte: [0, -114], h: 5 };
export const HUTTES = [[-26, -156], [26, -156], [-18, -132]];
export const MOULINS = [[-92, 50], [94, -44]];
export const MINES = [[-86, 138], [78, 122], [-52, 22], [54, 34], [62, -88], [-80, -104]];
export const ENTREPOT = [-74, 152];
export const riviere = x => 20 * Math.sin(x * .021) + 5 * Math.sin(x * .055 + 1) + 2;
const pente = 'cos(x*.021)*.42+cos(x*.055+1.)*.275', penteR = x => Math.cos(x * .021) * .42 + Math.cos(x * .055 + 1) * .275;
const cheminX = z => 12 * Math.sin(z * .026) * lisse(110 - Math.abs(z), 0, 50);
export const PONT = (() => { let z = 0; for (let i = 0; i < 30; i++) z = riviere(cheminX(z)); const x = cheminX(z), d = (cheminX(z + 1) - cheminX(z - 1)) / 2, a = Math.atan2(d, 1); return { x, z, a, s: Math.sin(a), c: Math.cos(a), L: 23, l: 3.9, y0: 0, y1: 0 }; })();

/* relief */
const H = new Float32Array(NX * NZ);
export function relief(x, z) {
  let h = 1.6 + fbm(x * .019 + 5, z * .019, 3) * 4.2;
  h += Math.exp(-((x - 84) ** 2 / 900 + (z - 74) ** 2 / 560)) * 7 + Math.exp(-((x + 70) ** 2 / 800 + (z + 62) ** 2 / 640)) * 6.5 + Math.exp(-((x + 118) ** 2 / 500 + (z - 96) ** 2 / 900)) * 5 + Math.exp(-((x - 112) ** 2 / 600 + (z + 112) ** 2 / 900)) * 6;
  const bx = lisse(Math.abs(x) + 12 * (bruit(z * .04, 3) - .5), 130, 178), bz = lisse(Math.abs(z) + 9 * (bruit(x * .05, 9) - .5), 212, 236);
  h += bx * (16 + 20 * fbm(x * .045, z * .045, 4)) + bz * 24;
  h = mel(FORT.h, h, lisse(Math.hypot(x - FORT.x, z - FORT.z), 58, 80)); h = mel(CENDRE.h, h, lisse(Math.hypot(x - CENDRE.x, z - CENDRE.z), 50, 72));
  const dr = Math.abs(x - cheminX(z)); if (z > 50 && z < 112) h = mel(h, mel(2.6, FORT.h, lisse(z, 64, 104)), 1 - lisse(dr, 11, 24)); if (z < -50 && z > -120) h = mel(h, mel(2.6, CENDRE.h, lisse(-z, 64, 112)), 1 - lisse(dr, 11, 24));
  h = mel(5.6, h, lisse(Math.hypot(x - ENTREPOT[0], z - ENTREPOT[1]), 15, 32)); for (const s of [-1, 1]) h = mel(6.1, h, lisse(Math.hypot((x - s * 62) * .8, z - 148), 8, 20));
  for (const [mx, mz] of MOULINS) h = mel(3.2, h, lisse(Math.hypot(x - mx, z - mz), 13, 30));
  const d = Math.abs(z - riviere(x)) / Math.sqrt(1 + penteR(x) ** 2), lr = 1 + .25 * Math.sin(x * .05);
  h = mel(-1.15 + .35 * bruit(x * .3, z * .3), h, lisse(d, 4.5 * lr, 19 * lr)); const rive = lisse(d, 4, 7) * (1 - lisse(d, 8, 12)); h += rive * .16 * bruit(x * .5, z * .5);
  return h;
}
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) H[j * NX + i] = relief(i - LX, j - LZ);
export function sol(x, z) {
  x = Math.min(LX - .01, Math.max(-LX, x)) + LX; z = Math.min(LZ - .01, Math.max(-LZ, z)) + LZ; const i = x | 0, j = z | 0, u = x - i, v = z - j, k = j * NX + i;
  return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + NX] * (1 - u) + H[k + NX + 1] * u) * v;
}
{ const P = PONT; P.y0 = sol(P.x - P.s * P.L, P.z - P.c * P.L); P.y1 = sol(P.x + P.s * P.L, P.z + P.c * P.L); }
export const tablier = t => mel(PONT.y0, PONT.y1, (t + 1) / 2) + 2.0 * (1 - t * t); // t de -1 à 1 le long du pont
export function hauteur(x, z) {
  const h = sol(x, z), P = PONT, dx = x - P.x, dz = z - P.z; if (dx > 26 || dx < -26 || dz > 26 || dz < -26) return h;
  const l = dx * P.c - dz * P.s, t = (dx * P.s + dz * P.c) / P.L; return Math.abs(l) < P.l && Math.abs(t) < 1 ? Math.max(h, tablier(t)) : h;
}

/* obstacles : grille d'un mètre, chaque objet compte pour un */
export const mur = new Uint8Array(NX * NZ);
const poser = (x, z, r, v = 1) => { for (let j = Math.floor(z - r); j <= z + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (Math.hypot(i - x, j - z) <= r) { const a = i + LX, b = j + LZ; if (a >= 0 && b >= 0 && a < NX && b < NZ) mur[b * NX + a] = Math.max(0, mur[b * NX + a] + v); } };
export const obstacle = poser;
export const bloque = (x, z) => { const i = Math.round(x) + LX, j = Math.round(z) + LZ; return i < 1 || j < 1 || i >= NX - 1 || j >= NZ - 1 || mur[j * NX + i] > 0; };
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = i - LX, z = j - LZ; if (Math.abs(x) > 142 + 9 * bruit(z * .05, 2) || Math.abs(z) > 216) mur[j * NX + i] = 1; }

/* ---------- construction : volumes assemblés, habillés de vraies matières ---------- */
export class Bati {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.m = []; this.i = []; this.t = new THREE.Matrix4(); this.pile = []; this.k = 1; }
  echelle(s) { this.pile.push([this.t.clone(), this.k]); this.t.scale(new THREE.Vector3(s, s, s)); this.k *= s; return this; }
  repere(x, y, z, ry = 0, rx = 0, rz = 0) { this.pile.push([this.t.clone(), this.k]); this.t.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)); return this; }
  fin() { [this.t, this.k] = this.pile.pop(); return this; }
  v(p, n, u, c, m) { if (c === CHAUME) m = 6; else if (c === CREPI) m = 8; else if (m === 0 && (c === NOIR || c === NOIR2 || c === TAILLE)) m = 7; const a = new THREE.Vector3(...p).applyMatrix4(this.t), b = new THREE.Vector3(...n).transformDirection(this.t); this.p.push(a.x, a.y, a.z); this.n.push(b.x, b.y, b.z); this.u.push(u[0] * this.k, u[1] * this.k); this.c.push(...c); this.m.push(m); return this.p.length / 3 - 1; }
  quad(a, b, c, d, col, m) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), D = new THREE.Vector3(...d), U = B.clone().sub(A), V = D.clone().sub(A), n = U.clone().cross(V).normalize().toArray(), l = U.length(), h = V.length(); const i = this.v(a, n, [0, 0], col, m); this.v(b, n, [l, 0], col, m); this.v(c, n, [l, h], col, m); this.v(d, n, [0, h], col, m); this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); return this; }
  boite(x, y, z, w, h, d, col, m = 0, haut = 1) { // y = base
    const a = x - w / 2, b = x + w / 2, e = y + h, f = z - d / 2, g = z + d / 2, w2 = w * haut / 2, d2 = d * haut / 2, a2 = x - w2, b2 = x + w2, f2 = z - d2, g2 = z + d2;
    return this.quad([a, y, g], [b, y, g], [b2, e, g2], [a2, e, g2], col, m).quad([b, y, f], [a, y, f], [a2, e, f2], [b2, e, f2], col, m).quad([b, y, g], [b, y, f], [b2, e, f2], [b2, e, g2], col, m).quad([a, y, f], [a, y, g], [a2, e, g2], [a2, e, f2], col, m).quad([a2, e, g2], [b2, e, g2], [b2, e, f2], [a2, e, f2], col, m === 2 ? 1 : m);
  }
  fut(x, y, z, r0, r1, h, col, m = 0, s = 14, bouchon = true, plat = false) {
    const pen = (r0 - r1) / h; for (let j = 0; j < s; j++) { const a = j / s * Math.PI * 2, b = (j + 1) / s * Math.PI * 2, k = (a + b) / 2, na = plat ? k : a, nb = plat ? k : b, i = this.v([x + Math.sin(a) * r0, y, z + Math.cos(a) * r0], [Math.sin(na), pen, Math.cos(na)], [a * r0, 0], col, m); this.v([x + Math.sin(b) * r0, y, z + Math.cos(b) * r0], [Math.sin(nb), pen, Math.cos(nb)], [b * r0, 0], col, m); this.v([x + Math.sin(b) * r1, y + h, z + Math.cos(b) * r1], [Math.sin(nb), pen, Math.cos(nb)], [b * r0, h], col, m); this.v([x + Math.sin(a) * r1, y + h, z + Math.cos(a) * r1], [Math.sin(na), pen, Math.cos(na)], [a * r0, h], col, m); this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); if (bouchon && r1 > .05) { const q = this.v([x, y + h, z], [0, 1, 0], [0, 0], col, m === 2 ? 3 : m), e = this.v([x + Math.sin(a) * r1, y + h, z + Math.cos(a) * r1], [0, 1, 0], [Math.sin(a) * r1, Math.cos(a) * r1], col, m); this.v([x + Math.sin(b) * r1, y + h, z + Math.cos(b) * r1], [0, 1, 0], [Math.sin(b) * r1, Math.cos(b) * r1], col, m); this.i.push(q, e, e + 1); } } return this;
  }
  toit(x, y, z, w, h, d, col, deb = .5, pignon = [.62, .55, .42]) { // faîtage le long de z
    const a = x - w / 2 - deb, b = x + w / 2 + deb, f = z - d / 2 - deb, g = z + d / 2 + deb, y0 = y - deb * h / (w / 2) * .6;
    this.quad([b, y0, g], [b, y0, f], [x, y + h, f], [x, y + h, g], col, 2).quad([a, y0, f], [a, y0, g], [x, y + h, g], [x, y + h, f], col, 2);
    this.quad([b, y0 - .18, f], [b, y0 - .18, g], [x, y + h - .18, g], [x, y + h - .18, f], [.14, .09, .06], 1).quad([a, y0 - .18, g], [a, y0 - .18, f], [x, y + h - .18, f], [x, y + h - .18, g], [.14, .09, .06], 1);
    for (const [q, s] of [[z + d / 2, 1], [z - d / 2, -1]]) { const n = [0, 0, s], i = this.v([x - w / 2, y, q], n, [0, 0], pignon, 1); this.v([x + w / 2, y, q], n, [w, 0], pignon, 1); this.v([x, y + h, q], n, [w / 2, h], pignon, 1); s > 0 ? this.i.push(i, i + 1, i + 2) : this.i.push(i, i + 2, i + 1); } return this;
  }
  creneaux(x, y, z, w, d, col, pas = 1.5) { for (const s of [-1, 1]) { const n = Math.max(2, Math.round(w / pas)); for (let i = 0; i < n; i++) this.boite(x - w / 2 + (i + .5) * w / n, y, z + s * (d / 2 - .25), w / n * .56, .95, .5, col); const q = Math.max(2, Math.round(d / pas)); for (let i = 0; i < q; i++) this.boite(x + s * (w / 2 - .25), y, z - d / 2 + (i + .5) * d / q, .5, .95, d / q * .56, col); } return this; }
  couronne(x, y, z, r, col, n = 10) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; this.repere(x + Math.sin(a) * r, y, z + Math.cos(a) * r, a).boite(0, 0, 0, r * 3.6 / n, .95, .5, col).fin(); } return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(this.m, 1)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

// matières : 0 moellons, 1 bois, 2 ardoise, 3 uni, 4 lueur, 6 chaume, 7 pierre de taille, 8 crépi
export const matBati = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide });
matBati.onBeforeCompile = s => {
  Object.assign(s.uniforms, { uT: temps, uFoc: regard, uBC: { value: MAT.bati.c }, uBN: { value: MAT.bati.n }, uBr: uni.bruit });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aUv; attribute float aM; varying vec2 vQ; varying float vM; varying vec3 vMo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = aUv; vM = aM; vMo = (modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray; varying vec2 vQ; varying float vM; varying vec3 vMo; uniform sampler2DArray uBC, uBN; vec2 gR = vec2(0.); float gS = 0.;
${NUAGE}${VOILE}
const float BE[9] = float[9](3.6, 2.1, 2.9, 1., 1., 1., 2.6, 3.6, 4.); const float BL[9] = float[9](0., 1., 2., 0., 0., 0., 4., 3., 5.); const float BM[9] = float[9](.272, .305, .305, 1., 1., 1., .305, .29, .56);`)
    .replace('#include <color_fragment>', `#include <color_fragment>
if(voile(vMo)*.93 > trame()) discard;
{ int k = int(vM+.5); vec3 br = texture2D(uBr, vMo.xz*.045+vMo.y*.031).rgb; vec2 q = vec2(vQ.x, -vQ.y)/BE[k], dx = dFdx(q), dy = dFdy(q);
  if(k != 3 && k != 4 && k != 5){ vec4 n = textureGrad(uBN, vec3(q, BL[k]), dx, dy); vec3 c = textureGrad(uBC, vec3(q, BL[k]), dx, dy).rgb/BM[k]; gR = n.rg*2.-1.; gS = 1.; diffuseColor.rgb *= mix(vec3(dot(c, vec3(.33))), c, k == 0 ? .8 : k == 7 ? .55 : .35)*(.72+.42*n.b); }
  diffuseColor.rgb *= .76+.46*br.g; if(k == 0 || k == 7 || k == 8){ float cou = texture2D(uBr, vec2(vQ.x*.21, vMo.y*.018)).b; diffuseColor.rgb *= 1.-.38*smoothstep(.52,.78,cou); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075,.092,.035), .55*smoothstep(.50,.74,br.r)*smoothstep(4.5,.2,vQ.y)); }
  if(k != 4) diffuseColor.rgb *= nuage(vMo.xz); }`)
    .replace('#include <normal_fragment_maps>', `if(gS > .5){ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vQ), s1 = dFdy(vQ); vec3 T = normalize(q0*s1.y-q1*s0.y+1e-6), B = normalize(-q0*s1.x+q1*s0.x+1e-6); float si = sign(s0.x*s1.y-s1.x*s0.y); normal = normalize(normal+(T*gR.x+B*gR.y)*si*.95); }`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vM > 3.5 && vM < 4.5) { diffuseColor.rgb *= 0.; totalEmissiveRadiance += vColor.rgb*(.95+.22*sin(uT*7.+vMo.x)+.14*sin(uT*13.+vMo.y)); }');
};
const maille = (B, x = 0, y = 0, z = 0, ry = 0) => { const m = new THREE.Mesh(B.geo ? B.geo() : B, matBati); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; return m; };

const PIERRE = [.40, .365, .31], PIERRE2 = [.56, .515, .435], TAILLE = [.50, .47, .41], BOIS = [.30, .19, .10], ARDOISE = [.17, .225, .33], CHAUME = [.60, .45, .20], CREPI = [.74, .66, .50], NOIR = [.050, .045, .050], NOIR2 = [.082, .070, .072], FEU = [1, .26, .03], OR = [.85, .60, .20], RONDIN = [.33, .22, .13];

/* bâtiments jouables */
export const PLANS = {
  ferme(B = new Bati().echelle(1.18)) { B.boite(0, 0, 0, 5.2, 2.3, 7, CREPI, 3).toit(0, 2.3, 0, 5.2, 2.6, 7, CHAUME, .7); for (const s of [-1, 1]) for (const z of [-3.5, 0, 3.5]) B.boite(s * 2.62, 0, z, .22, 2.35, .24, BOIS, 1); B.boite(0, 0, 3.55, 1.5, 1.9, .16, BOIS, 1).boite(2.66, .9, 1.7, .1, .8, .9, [.2, .13, .06], 1); for (const [x, z, r] of [[-4.6, 2.4, 1.05], [-4.9, .2, .9]]) B.fut(x, 0, z, r, r * .85, 1.3, CHAUME, 1, 9).fut(x, 1.3, z, r * .85, .05, 1, CHAUME, 1, 9); for (let i = 0; i < 7; i++) B.boite(-5.6 + i * 1.5, 0, 5.2, .14, 1, .14, BOIS, 1); B.boite(-1.1, .62, 5.2, 9.2, .12, .08, BOIS, 1).boite(-1.1, .30, 5.2, 9.2, .10, .08, BOIS, 1); return B; },
  haras(B = new Bati().echelle(1.18)) { B.repere(0, 0, -2.6, Math.PI / 2).boite(0, 0, 0, 4.6, 2.7, 11, CREPI, 3).toit(0, 2.7, 0, 4.6, 2.5, 11, ARDOISE, .7).fin(); for (let i = 0; i < 5; i++) { const x = -4.3 + i * 2.15; B.boite(x, 0, -.25, 1.35, 2.05, .14, [.12, .08, .05], 1).boite(x, 0, -.16, 1.25, 1.0, .10, [.10, .22, .42], 1); B.boite(x - 1.07, 0, -.2, .22, 2.7, .24, BOIS, 1); } B.boite(5.4, 0, -.2, .22, 2.7, .24, BOIS, 1); const cl = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.6); for (let i = 0; i <= n; i++) B.boite(mel(x0, x1, i / n), 0, mel(z0, z1, i / n), .16, 1.25, .16, BOIS, 1); const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0); for (const y of [.55, 1.02]) B.repere((x0 + x1) / 2, y, (z0 + z1) / 2, a).boite(0, 0, 0, .08, .12, L, BOIS, 1).fin(); }; cl(-5.6, .6, -5.6, 5.4); cl(5.6, .6, 5.6, 5.4); cl(-5.6, 5.4, -1.2, 5.4); cl(1.2, 5.4, 5.6, 5.4); B.boite(-3.8, 0, 4.4, 1.8, .6, .7, BOIS, 1).boite(4.2, 0, 1.5, 1.4, .9, 1.4, CHAUME, 1); return B; },
  caserne(B = new Bati().echelle(1.18)) { B.boite(0, 0, -.5, 7.6, 3.4, 6.4, PIERRE2).toit(0, 3.4, -.5, 7.6, 3.0, 6.4, ARDOISE, .55, PIERRE2); B.boite(0, 0, 2.75, 1.7, 2.3, .2, BOIS, 1); for (const s of [-1, 1]) { B.fut(s * 3.9, 0, 2.7, 1.15, 1.0, 5.0, PIERRE).fut(s * 3.9, 5.0, 2.7, 1.45, .04, 2.3, ARDOISE, 2); B.boite(s * 2.2, 1.6, 2.73, .5, 1.0, .12, [.95, .62, .25], 4); } for (let i = 0; i < 5; i++) B.repere(-2.4 + i * .5, 0, 4.7, 0, -.22).boite(0, 0, 0, .06, 2.1, .06, BOIS, 1).fin(); B.boite(-1.4, .9, 4.45, 2.8, .1, .1, BOIS, 1); return B; },
  archerie(B = new Bati().echelle(1.18)) { B.boite(-1.4, 0, -1.4, 4.4, 2.6, 5.2, BOIS, 1).toit(-1.4, 2.6, -1.4, 4.4, 2.4, 5.2, CHAUME, .6, BOIS); B.boite(3, 0, -2.2, 2.6, 6.2, 2.6, BOIS, 1, .86).boite(3, 6.2, -2.2, 3.3, .25, 3.3, BOIS, 1); for (const a of [-1, 1]) for (const b of [-1, 1]) B.boite(3 + a * 1.45, 6.4, -2.2 + b * 1.45, .2, 1.7, .2, BOIS, 1); B.fut(3, 8.1, -2.2, 2.7, .05, 1.7, CHAUME, 2, 4, false, true); for (const [x, z] of [[-3.2, 4.0], [-.6, 4.5], [2.2, 4.1]]) { B.repere(x, 1.35, z, 0, -.15 + Math.PI / 2).fut(0, 0, 0, .72, .72, .24, [.85, .72, .42], 3, 16).fut(0, .24, 0, .46, .46, .02, [.72, .10, .08], 3, 14).fut(0, .26, 0, .20, .20, .02, [.95, .85, .35], 3, 10).fin(); for (const s of [-1, 1]) B.repere(x + s * .4, 0, z - .1, 0, .1, s * .14).boite(0, 0, 0, .1, 1.9, .1, BOIS, 1).fin(); } return B; },
};

Object.assign(PLANS, {
  // un abri ouvert, des piles de bois et un billot
  entrepot(B = new Bati().echelle(1.2)) { for (const a of [-1, 1]) for (const b of [-1, 0, 1]) B.boite(a * 2.6, 0, b * 3.1, .26, 2.7, .26, BOIS, 1); B.toit(0, 2.7, 0, 5.4, 1.9, 6.6, CHAUME, .6, BOIS); B.boite(0, 0, 0, 5.0, .12, 6.4, BOIS, 1); for (let j = 0; j < 4; j++) for (let i = 0; i < 5 - j; i++) B.repere(-1.9 + j * .21 + i * .42, .32 + j * .37, -1.6, 0, Math.PI / 2).fut(0, 0, 0, .21, .20, 2.6, RONDIN, 1, 8).fin(); for (const [x, z, r] of [[1.2, .4, .42], [1.9, 1.2, .38], [1.1, 1.6, .36]]) B.fut(x, .1, z, r * .85, r, .5, BOIS, 1, 10).fut(x, .6, z, r, r * .82, .5, BOIS, 1, 10); B.boite(-1.5, .1, 1.7, 1.2, .7, .8, BOIS, 1).boite(-1.5, .8, 1.7, 1.0, .18, .6, OR, 3); B.fut(4.3, 0, 1.5, .5, .46, .6, RONDIN, 1, 10).repere(4.3, .6, 1.5, .5, 0, .6).boite(0, 0, 0, .06, .9, .06, BOIS, 1).fin(); for (let i = 0; i < 6; i++) B.repere(4.0 + (i % 3) * .5, .2 + (i / 3 | 0) * .34, -2.2, 0, Math.PI / 2).fut(0, 0, 0, .17, .16, 2.2, RONDIN, 1, 7).fin(); return B; },
  tourGuet(B = new Bati().echelle(1.15)) { B.fut(0, -1, 0, 3.0, 2.35, 2.2, PIERRE, 0, 14, false).fut(0, 1.2, 0, 2.35, 2.15, 8.2, PIERRE2, 0, 14).fut(0, 9.4, 0, 2.75, 2.75, .5, PIERRE, 0, 14).couronne(0, 9.9, 0, 2.55, PIERRE, 8); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785; B.boite(Math.sin(a) * 2.0, 9.9, Math.cos(a) * 2.0, .22, 2.4, .22, BOIS, 1); } B.fut(0, 12.1, 0, 3.2, .05, 3.0, ARDOISE, 2, 12); B.boite(0, 0, 2.35, 1.2, 2.0, .5, BOIS, 1); for (const [a, y] of [[1.4, 4.4], [-1.4, 6], [3.1, 5]]) B.repere(Math.sin(a) * 2.24, y, Math.cos(a) * 2.24, a).boite(0, 0, 0, .28, 1.2, .14, [.04, .035, .03], 3).fin(); return B; },
  // un vrai château : quatre tours, des courtines, un donjon
  forteresse(B = new Bati().echelle(1.25)) { const R = 9.4, h = 6.4; for (const a of [-1, 1]) for (const b of [-1, 1]) { B.fut(a * R, -2, b * R, 3.1, 2.5, 2.8, PIERRE, 0, 14, false).fut(a * R, .8, b * R, 2.5, 2.35, 9.0, PIERRE2, 0, 14).fut(a * R, 9.8, b * R, 2.85, 2.85, .5, PIERRE, 0, 14).couronne(a * R, 10.3, b * R, 2.65, PIERRE, 8).fut(a * R, 10.2, b * R, 2.2, 2.2, 1.5, PIERRE2, 0, 12).fut(a * R, 11.7, b * R, 2.95, .05, 4.2, ARDOISE, 2, 14); }
    for (let k = 0; k < 4; k++) { B.repere(0, 0, 0, k * Math.PI / 2); B.boite(0, -2, R, R * 2 - 3, h + 2, 2.2, PIERRE2, 0, 1).creneaux(0, h, R, R * 2 - 4.4, 2.2, PIERRE); B.fin(); } B.boite(0, 0, R + .3, 5.2, 8.4, 3.4, TAILLE).creneaux(0, 8.4, R + .3, 5.2, 3.4, PIERRE).boite(0, 0, R + 2.05, 2.9, 4.0, .16, BOIS, 1).boite(0, 4.0, R + 2.05, 3.5, .5, .2, PIERRE); for (const s of [-1, 1]) B.boite(s * 1.9, 4.9, R + 2.04, .6, 1.2, .1, [1, .66, .28], 4);
    B.boite(0, 0, -1.6, 9.4, 12.4, 8.4, TAILLE, 0, .96).creneaux(0, 12.4, -1.6, 9.1, 8.1, PIERRE).fut(0, 12.4, -1.6, 2.4, 2.2, 3.4, PIERRE2, 0, 12).fut(0, 15.8, -1.6, 3.0, .05, 5.0, ARDOISE, 2, 12); for (const s of [-1, 1]) for (const y of [7.6, 10]) B.boite(s * 2.6, y, 2.62, .6, 1.4, .12, [1, .66, .28], 4); return B; },
  maison(B = new Bati(), v = 0) { const L = [6.4, 7.6, 5.6][v % 3], h = [2.7, 3.0, 4.6][v % 3], l = 5; B.boite(0, -.6, 0, l + .3, 1.2, L + .3, PIERRE).boite(0, .5, 0, l, h, L, CREPI, 3).toit(0, h + .5, 0, l, 2.9, L, v % 2 ? CHAUME : ARDOISE, .55); for (const s of [-1, 1]) { for (const z of [-L / 2, 0, L / 2]) B.boite(s * (l / 2 + .02), .5, z, .2, h, .22, BOIS, 1); B.boite(s * (l / 2 + .03), .5 + h * .55, 0, .14, .18, L, BOIS, 1); B.boite(s * (l / 2 + .04), 1.5, L * .25, .1, .9, .8, [.95, .62, .25], 4); } for (const x of [-l / 2, 0, l / 2]) B.boite(x, .5, L / 2 + .02, .22, h, .16, BOIS, 1); B.boite(.9, .3, L / 2 + .05, 1.1, 2.0, .16, BOIS, 1).boite(-1.2, 1.5, L / 2 + .05, .8, .9, .12, [.95, .62, .25], 4); B.boite(l * .28, h + 1.2, -L * .25, .9, 2.9, .9, PIERRE); return B; },
  puits(B = new Bati()) { B.fut(0, -.3, 0, 1.25, 1.2, 1.2, PIERRE2, 0, 12, false).fut(0, .3, 0, 1.0, 1.0, .3, [.05, .09, .10], 3, 12).fut(0, .85, 0, 1.35, 1.35, .14, TAILLE, 0, 12, true); for (const s of [-1, 1]) B.boite(s * 1.15, .9, 0, .16, 1.9, .16, BOIS, 1); B.toit(0, 2.7, 0, 2.6, .9, 1.7, ARDOISE, .2, BOIS); return B; },
  etal(B = new Bati(), c = [.55, .12, .07]) { for (const a of [-1, 1]) for (const b of [-1, 1]) B.boite(a * 1.6, 0, b * 1, .12, 2.3 + (b < 0 ? .5 : 0), .12, BOIS, 1); B.quad([-1.8, 2.2, 1.3], [1.8, 2.2, 1.3], [1.8, 2.85, -1.2], [-1.8, 2.85, -1.2], c, 3); B.boite(0, .85, .2, 3.2, .1, 1.5, BOIS, 1); for (let i = 0; i < 5; i++) B.boite(-1.2 + i * .6, .95, .2, .42, .28, .6, [[.7, .4, .1], [.55, .1, .06], [.35, .45, .12], [.72, .58, .28], [.4, .22, .12]][i], 3); return B; },
  mine(B = new Bati()) { for (const s of [-1, 1]) B.boite(s * 1.15, 0, 0, .34, 2.4, .34, RONDIN, 1); B.boite(0, 2.3, 0, 3.1, .36, .42, RONDIN, 1).boite(0, 0, -.25, 2.1, 2.3, .1, [.015, .013, .012], 3); B.boite(2.9, .35, 2.0, 1.2, .7, 1.7, BOIS, 1); for (let i = 0; i < 9; i++) B.repere(2.55 + (i % 3) * .35, .92 + (i % 2) * .08, 1.5 + (i / 3 | 0) * .48, i, i * 1.7, i * .9).boite(0, 0, 0, .34, .30, .36, i % 3 ? OR : PIERRE, 3, .6).fin(); for (const a of [-1, 1]) for (const b of [-1, 1]) B.repere(2.9 + a * .68, .32, 2.0 + b * .55, 0, 0, Math.PI / 2).fut(0, -.05, 0, .32, .32, .1, BOIS, 1, 10).fin(); for (let i = 0; i < 7; i++) B.boite(1.0 - .1 * i, .02, .6 + i * .55, 1.3, .07, .16, RONDIN, 1); return B; },
});
export const ghost = new THREE.MeshBasicMaterial({ color: '#7fe08a', transparent: true, opacity: .55, depthWrite: true });
export const chantier = () => { const B = new Bati(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785; B.boite(Math.sin(a) * 5.4, 0, Math.cos(a) * 5.4, .24, 3.4, .24, BOIS, 1); B.repere(Math.sin(a + .785) * 3.8, 2.3, Math.cos(a + .785) * 3.8, a + .785).boite(0, 0, 0, 7.6, .14, .14, BOIS, 1).boite(0, -1.2, 0, 7.6, .14, .14, BOIS, 1).fin(); } B.boite(1.5, 0, 1, 2.6, .8, 1.2, PIERRE).boite(-2, 0, -1.4, 2.8, .5, .9, BOIS, 1); return maille(B); };


/* étendard : tête de cheval blanche sur azur, flamme sur noir */
let embleme; export const chargerEmbleme = () => new Promise((ok, ko) => { embleme = new Image(); embleme.onload = ok; embleme.onerror = ko; embleme.src = new URL('../donnees/embleme.png', import.meta.url).href; });
function toile(joueur) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 176; const x = c.getContext('2d');
  x.fillStyle = joueur ? '#1d4fae' : '#17110f'; x.fillRect(0, 0, 128, 176); x.strokeStyle = joueur ? '#e9b64a' : '#c23a12'; x.lineWidth = 9; x.strokeRect(4, 4, 120, 168);
  if (joueur) { x.save(); x.translate(64, 88); x.rotate(.50); x.drawImage(embleme, -54, -54, 108, 108); x.restore(); }
  else { x.fillStyle = '#e0481a'; x.beginPath(); x.moveTo(64, 26); x.bezierCurveTo(70, 60, 104, 74, 96, 112); x.bezierCurveTo(92, 138, 76, 148, 64, 148); x.bezierCurveTo(46, 148, 30, 134, 32, 108); x.bezierCurveTo(34, 92, 46, 88, 46, 72); x.bezierCurveTo(56, 80, 56, 90, 56, 96); x.bezierCurveTo(66, 78, 62, 50, 64, 26); x.fill(); x.fillStyle = '#17110f'; x.beginPath(); x.ellipse(64, 122, 9, 17, 0, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const toiles = {}; export function matDrapeau(j) {
  if (toiles[j]) return toiles[j]; const m = new THREE.MeshStandardMaterial({ map: toile(j), side: THREE.DoubleSide, roughness: .9 });
  m.onBeforeCompile = s => { s.uniforms.uT = temps; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `vec3 transformed = position; { float k = uv.x; vec3 o = vec3(0.);
#ifdef USE_INSTANCING
 o = instanceMatrix[3].xyz;
#else
 o = modelMatrix[3].xyz;
#endif
 transformed.z += k*(.28*sin(uT*5.+k*5.+o.x)+.10*sin(uT*9.+k*9.+uv.y*3.)); transformed.y -= k*k*.12; }`); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'if(length(vViewPosition) < 36.) discard;\n#include <map_fragment>'); };
  return toiles[j] = m;
}
export function geoDrapeau(w, h) { const g = new THREE.PlaneGeometry(w, h, 10, 3); g.translate(w / 2, 0, 0); return g; }
function etendard(sc, x, y, z, h, j, w = 2.6) { const B = new Bati(); B.fut(0, 0, 0, .10, .06, h, BOIS, 1, 6).fut(0, h, 0, .16, .01, .5, [.85, .6, .2], 3, 6); const m = maille(B, x, y, z); const d = new THREE.Mesh(geoDrapeau(w, w * 1.3), matDrapeau(j)); d.position.set(.08, h - w * .7, 0); d.castShadow = true; m.add(d); d.rotation.y = -.5; sc.add(m); return m; }


/* ---------- matières au sol ---------- */
const PW = 480, PH = 630, W0 = new Uint8Array(PW * PH * 4), W1 = new Uint8Array(PW * PH * 4), VE = new Uint8Array(PW * PH * 4), px2 = i => (i + .5) / PW * LX * 2 - LX, pz2 = j => (j + .5) / PH * LZ * 2 - LZ;
const tw = (d, n) => { const t = new THREE.DataTexture(d, PW, PH); t.magFilter = t.minFilter = n ? THREE.NearestFilter : THREE.LinearFilter; t.needsUpdate = true; return t; };
const segment = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const SENTIERS = [[[cheminX(34), 34], [-52, 40]], [[-52, 40], [-88, 48]], [[cheminX(-30), -30], [52, -40]], [[52, -40], [88, -44]], [[-50, 148], [-74, 148]], [[-74, 148], [-84, 140]], [[50, 146], [66, 138]], [[66, 138], [76, 124]], [[-74, 148], [-104, 112]], [[-104, 112], [-92, 60]], [[cheminX(70), 70], [40, 44]], [[40, 44], [52, 36]]];
const route = (x, z) => { let d = Math.abs(z) < 116 ? Math.abs(x - cheminX(z)) : 99; for (const [a, b] of SENTIERS) d = Math.min(d, segment(x, z, a, b) + 1.1); return d; };
export function bois(x, z) { // densité des forêts, de 0 à 1
  const r = route(x, z); if (r < 9) return 0; let f = lisse(fbm(x * .017 + 60, z * .017 + 20, 3) + .10 * lisse(Math.abs(x), 60, 130), .47, .60);
  for (const [a, b, R] of [[-96, 160, 17], [-104, 128, 14], [92, 146, 16], [98, 108, 13], [-34, 70, 12], [40, 76, 11]]) f = Math.max(f, 1 - lisse(Math.hypot(x - a, z - b), R * .7, R));
  f *= lisse(r, 9, 15) * lisse(Math.abs(z - riviere(x)) / Math.sqrt(1 + penteR(x) ** 2), 15, 21) * lisse(Math.hypot(x - FORT.x, z - FORT.z), 64, 72) * lisse(Math.hypot(x - CENDRE.x, z - CENDRE.z), 60, 74); for (const [a, b] of MOULINS) f *= lisse(Math.hypot(x - a, z - b), 19, 27); for (const [a, b] of MINES) f *= lisse(Math.hypot(x - a, z - b), 9, 14); return f * lisse(Math.hypot(x - ENTREPOT[0], z - ENTREPOT[1]), 13, 17);
}
function peindre(i, j, M) {
  const x = px2(i), z = pz2(j), h = sol(x, z), pen = Math.hypot(sol(x + 1.2, z) - sol(x - 1.2, z), sol(x, z + 1.2) - sol(x, z - 1.2)) / 2.4, a = fbm(x * .028 + 40, z * .028, 3), b = bruit(x * .22, z * .22), c = bruit(x * .9, z * .9), P = [0, 0, 0, 0, 0, 0, 0, 0]; let her = 1, sorte = 0, ha = .5 + .5 * a;
  const sec = lisse(a + (b - .5) * .18, .36, .62) * lisse(Math.abs(z - riviere(x)), 16, 46); P[0] = 1 - sec * .85; P[1] = sec * .85; const T = (k, v, ef = 1) => { for (let q = 0; q < 8; q++) P[q] *= 1 - v; P[k] += v; her *= 1 - v * ef; };
  const fo = bois(x, z); if (fo > .02) { T(6, fo * .78, .25); if (fo > .45) sorte = 1; } T(2, lisse(bruit(x * .11 + 3, z * .11) * .7 + c * .3, .66, .80) * .55, .8);
  T(3, lisse(pen + b * .20, .62, .95), 1); const d = Math.abs(z - riviere(x)); T(4, (1 - lisse(h + (b - .5) * .5, .25, 1.05)) * .97, 1); if (h > .22 && h < 1.5 && d < 26 && her > .35 && b > .42) sorte = 2;
  const da = route(x, z) + (c - .5) * 1.5 + (b - .5) * 1.9; T(2, (1 - lisse(da, 1.7, 4.6)) * .95);
  const df = Math.hypot(x - FORT.x, z - FORT.z) + (c - .5) * 4; const pa = Math.abs(x) + (b - .5) * 3; T(2, (1 - lisse(df, 40, 60)) * .62, .75); if (df < 56 && z > 98) T(7, Math.max(1 - lisse(pa, 5.5, 8), (1 - lisse(Math.hypot(x, z - 146) + (b - .5) * 5, 15, 20)), 1 - lisse(Math.hypot(x * .8, z - FORT.donjon[1]) + (b - .5) * 3, 19, 23)) * .96);
  const dc = Math.hypot(x - CENDRE.x, z - CENDRE.z) + (b - .5) * 24; T(5, (1 - lisse(dc, 48, 92)) * .97);
  for (const [mx, mz] of MOULINS) { const e = Math.hypot(x - mx, z - mz) + (c - .5) * 3; T(2, (1 - lisse(e, 7, 12)) * .85); const u = x - mx - Math.sign(mx) * 0, v = z - mz; if (Math.abs(u + 15) < 6 && Math.abs(v + 2) < 9 || Math.abs(u - 3) < 9 && Math.abs(v - 16) < 5) { her = .95; sorte = 3; } } for (const [mx, mz] of [...MINES, ENTREPOT]) T(2, (1 - lisse(Math.hypot(x - mx, z - mz) + (b - .5) * 5, 7, 13)) * .85);
  M.fl ??= 0; ecrire(i, j, P, her, sorte, lisse(bruit(x * .06 + 9, z * .06), .48, .72), ha);
}
function ecrire(i, j, P, her, sorte, fl, ha) { const o = (j * PW + i) * 4; let s = 0; for (const p of P) s += p; for (let k = 0; k < 4; k++) { W0[o + k] = P[k] / s * 255; W1[o + k] = P[k + 4] / s * 255; } VE[o] = her * 255; VE[o + 1] = sorte * 64; VE[o + 2] = fl * 255; VE[o + 3] = ha * 255; }

// 1 : pierre sous les pieds, 0 : terre ou herbe
export const surface = (x, z) => { const P = PONT, dx = x - P.x, dz = z - P.z; if (Math.abs(dx) < 24 && Math.abs(dz) < 24 && Math.abs(dx * P.c - dz * P.s) < P.l && Math.abs(dx * P.s + dz * P.c) < P.L) return 1; const i = Math.floor((x + LX) / (LX * 2) * PW), j = Math.floor((z + LZ) / (LZ * 2) * PH); return W1[(j * PW + i) * 4 + 3] > 120 ? 1 : 0; };

/* ---------- assemblage du monde ---------- */
export function creerMonde(sc, q) {
  const M = { decor: {} }; for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) peindre(i, j, M);
  const u0 = { value: tw(W0) }, u1 = { value: tw(W1) }, uv = { value: tw(VE, true) }, tH = new THREE.DataTexture(H, NX, NZ, THREE.RedFormat, THREE.FloatType); tH.needsUpdate = true;
  const GL_HT = `float ht(vec2 w){ vec2 g = clamp(w+vec2(${LX}.,${LZ}.), vec2(0.), vec2(${NX - 2}.,${NZ - 2}.)); ivec2 i = ivec2(g); vec2 f = fract(g); return mix(mix(texelFetch(uHt,i,0).r, texelFetch(uHt,i+ivec2(1,0),0).r,f.x), mix(texelFetch(uHt,i+ivec2(0,1),0).r, texelFetch(uHt,i+ivec2(1,1),0).r,f.x), f.y); }\n`;
  // terrain en dalles, pour ne dessiner que ce qui se voit
  const ms = matiereSol(u0, u1), D = [], cx = 6, cz = 8, dx = LX * 2 / cx, dz = LZ * 2 / cz; const norm = (n, k, x, z) => { const e = 1.4, a = sol(x - e, z) - sol(x + e, z), b = sol(x, z - e) - sol(x, z + e), l = Math.hypot(a, 2 * e, b); n[k] = a / l; n[k + 1] = 2 * e / l; n[k + 2] = b / l; };
  for (let J = 0; J < cz; J++) for (let I = 0; I < cx; I++) { const nx = 32, nz = 32, p = new Float32Array((nx + 1) * (nz + 1) * 3), n = new Float32Array(p.length), s = new Float32Array((nx + 1) * (nz + 1) * 2), ix = []; let k = 0; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k++) { const x = -LX + (I + i / nx) * dx, z = -LZ + (J + j / nz) * dz; p[k * 3] = x; p[k * 3 + 1] = sol(x, z); p[k * 3 + 2] = z; norm(n, k * 3, x, z); s[k * 2] = (x + LX) / (LX * 2); s[k * 2 + 1] = (z + LZ) / (LZ * 2); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 2)); g.setIndex(ix); g.computeBoundingSphere(); g.boundingSphere.radius += 6; const m = new THREE.Mesh(g, ms); m.receiveShadow = true; sc.add(m); D.push([m, -LX + I * dx, -LZ + J * dz]); }
  // aplanir et travailler le sol sous une construction
  M.preparer = (x, z, r, sorte) => { let s = 0, n = 0; for (let j = Math.ceil(z - r); j <= z + r; j++) for (let i = Math.ceil(x - r); i <= x + r; i++) if (Math.hypot(i - x, j - z) <= r) { s += sol(i, j); n++; } const y = s / n; if (sorte === 'mesure') return y; const R = r + 5; for (let j = Math.floor(z - R); j <= z + R; j++) for (let i = Math.floor(x - R); i <= x + R; i++) { const a = i + LX, b = j + LZ; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const o = b * NX + a; H[o] = mel(y, H[o], lisse(Math.hypot(i - x, j - z), r, R)); }
    tH.needsUpdate = true; for (const [m, X, Z] of D) { if (x + R + 3 < X || x - R - 3 > X + dx || z + R + 3 < Z || z - R - 3 > Z + dz) continue; const g = m.geometry, p = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getZ(i); if (Math.abs(u - x) > R + 3 || Math.abs(v - z) > R + 3) continue; p.setY(i, sol(u, v)); norm(N.array, i * 3, u, v); } p.needsUpdate = N.needsUpdate = true; }
    M.peindreZone(x, z, r); return y; };
  M.peindreZone = (x, z, r, champ) => { const i0 = Math.floor((x - r - 4 + LX) / (LX * 2) * PW), i1 = Math.ceil((x + r + 4 + LX) / (LX * 2) * PW), j0 = Math.floor((z - r - 4 + LZ) / (LZ * 2) * PH), j1 = Math.ceil((z + r + 4 + LZ) / (LZ * 2) * PH); for (let j = Math.max(0, j0); j < Math.min(PH, j1); j++) for (let i = Math.max(0, i0); i < Math.min(PW, i1); i++) { const X = px2(i), Z = pz2(j), o = (j * PW + i) * 4; if (champ) { const c = Math.cos(champ.a), s = Math.sin(champ.a), u = (X - x) * c - (Z - z) * s, v = (X - x) * s + (Z - z) * c; if (Math.abs(u) < champ.l && Math.abs(v) < champ.L) { VE[o] = 245; VE[o + 1] = 192; VE[o + 3] = 150; for (let k = 0; k < 4; k++) { W0[o + k] = k === 2 ? 255 : 0; W1[o + k] = 0; } } continue; }
      const e = Math.hypot(X - x, Z - z) + (bruit(X * .9, Z * .9) - .5) * 2.4, k = (1 - lisse(e, r - .5, r + 3)) * .92; for (let q = 0; q < 4; q++) { W0[o + q] = W0[o + q] * (1 - k) + (q === 2 ? 255 * k : 0); W1[o + q] *= 1 - k; } VE[o] *= 1 - k; } u0.value.needsUpdate = u1.value.needsUpdate = uv.value.needsUpdate = true; };
  // la carte réduite reprend les couleurs du terrain
  { const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const c = cv.getContext('2d'), im = c.createImageData(PW, PH), C = [[92, 112, 46], [138, 130, 62], [140, 110, 74], [118, 110, 98], [150, 142, 122], [56, 48, 46], [60, 74, 34], [134, 126, 112]]; for (let i = 0; i < PW * PH; i++) { const o = i * 4, x = px2(i % PW), z = pz2(i / PW | 0), h = sol(x, z); let r = 0, g = 0, b = 0; for (let k = 0; k < 8; k++) { const w = (k < 4 ? W0[o + k] : W1[o + k - 4]) / 255; r += C[k][0] * w; g += C[k][1] * w; b += C[k][2] * w; } const f = bois(x, z); if (f > .4) { r *= .55; g *= .68; b *= .6; } const l = .82 + (sol(x - 2, z - 1) - sol(x + 2, z + 1)) * -.09; r *= l; g *= l; b *= l; if (h < 0) { r = 52; g = 96; b = 112; } im.data[o] = r; im.data[o + 1] = g; im.data[o + 2] = b; im.data[o + 3] = 255; } c.putImageData(im, 0, 0); M.carte = cv; }

  M.ciel = creerCiel(sc, uni.soleil.value.clone()); const haut = creerMonts(sc, LX, LZ, relief, q); creerEau(sc, M, LX, LZ, NX, NZ, tH, GL_HT, pente); creerHerbes(sc, M, q, LX, LZ, tH, GL_HT, u0, uv);

  /* forêts : chaque arbre peut être coupé */
  const F = M.foret = new Foret(sc, q); M.arbres = []; const pris = new Map(), cle = (x, z) => Math.floor(x / 5) * 1000 + Math.floor(z / 5), libre = (x, z, r) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b] of pris.get(cle(x + i * 5, z + j * 5)) || []) if (Math.hypot(a - x, b - z) < r) return false; return true; }, noter = (x, z) => { const k = cle(x, z); (pris.get(k) || pris.set(k, []).get(k)).push([x, z]); };
  const arbre = (x, z, esp, ech) => { noter(x, z); const a = F.ajouter(x, sol(x, z) - .12, z, esp, ech, { rot: hasard() * 6.283, tein: hasard(), bois: 100, coup: 0 }); if (Math.abs(x) < 142 && Math.abs(z) < 216) { poser(x, z, .9); M.arbres.push(a); } return a; };
  for (let e = 0; e < 26000; e++) { const x = (hasard() - .5) * LX * 1.68, z = (hasard() - .5) * LZ * 1.86, f = bois(x, z); if (f < .12 + hasard() * .55 || sol(x, z) < .8 || !libre(x, z, 3.5 + hasard() * 1.6)) continue; const re = fbm(x * .02 + 9, z * .02 + 30, 2), alt = sol(x, z), pin = re + alt * .012 + (Math.abs(x) > 118 ? .12 : 0) > .54; const r = hasard(); arbre(x, z, pin ? (r < .55 ? 'pin1' : 'pin2') : r < .34 ? 'chene1' : r < .52 ? 'chene2' : r < .86 ? 'frene1' : 'bouleau1', (.72 + hasard() * .42)); }
  for (const [x, z, k, s] of [[22, 88, 'chene2', 1.05], [-24, 92, 'chene1', 1.1], [34, 8, 'frene1', 1.05], [-30, -26, 'chene2', 1.15], [-108, 40, 'chene1', 1], [108, -58, 'frene1', 1], [18, -60, 'bouleau1', 1], [-14, 42, 'bouleau1', 1.05], [66, 8, 'chene2', 1], [-40, 130 - 26, 'frene1', 1]]) if (Math.abs(z - riviere(x)) > 13 && libre(x, z, 4)) arbre(x, z, k, s);
  for (let i = 0; i < (q.detail < 1 ? 900 : 1700); i++) { const a = hasard() * 6.283, r = 1 + hasard() * hasard() * 1.6, x = Math.sign(Math.cos(a)) * Math.min(1, Math.abs(Math.cos(a)) * 1.5) * (LX - 26) * r, z = Math.sign(Math.sin(a)) * Math.min(1, Math.abs(Math.sin(a)) * 1.5) * (LZ - 12) * r; if (Math.abs(x) < 152 && Math.abs(z) < 222 || Math.abs(z - riviere(x)) < 14 && Math.abs(x) < 240) continue; const h = Math.abs(x) < LX && Math.abs(z) < LZ ? sol(x, z) : haut(x, z); if (h > 62 || fbm(x * .02 + 4, z * .02, 2) < .34) continue; F.ajouter(x, h - .6, z, hasard() < .5 ? 'pin1' : 'pin2', .8 + hasard() * .5, { rot: hasard() * 6.283, tein: hasard() }); }
  for (let i = 0; i < (q.detail < 1 ? 520 : 900); i++) { const x = (hasard() - .5) * 280, z = (hasard() - .5) * 420, f = bois(x, z); if (f < .05 && hasard() > .16 || route(x, z) < 5 || sol(x, z) < .8 || !libre(x, z, 1.8) || Math.hypot(x, z - FORT.z) < 62 || Math.hypot(x, z - CENDRE.z) < 60 || MINES.some(m => Math.hypot(x - m[0], z - m[1]) < 9) || Math.hypot(x - ENTREPOT[0], z - ENTREPOT[1]) < 12) continue; F.ajouter(x, sol(x, z) - .1, z, hasard() < .55 ? 'buisson1' : 'buisson2', .7 + hasard() * .7, { h: 1, rot: hasard() * 6.283, tein: hasard() }); }

  /* rochers, berges, cercle de pierres */
  const R = [[], [], []], O = new THREE.Object3D(), roche = (x, z, s, e = .3, sy = 1, ry) => { R[hasard() * 3 | 0].push([x, sol(x, z) - s * e, z, s, sy, ry ?? hasard() * 6.28]); };
  for (let i = 0; i < 1500 && R[0].length + R[1].length + R[2].length < 190; i++) { const x = (hasard() - .5) * 280, z = (hasard() - .5) * 424, r = .3 + hasard() * hasard() * 1.7; if (route(x, z) < 5 || !libre(x, z, r + 1.4) || Math.hypot(x, z - FORT.z) < 62 || Math.hypot(x, z - CENDRE.z) < 52 || MOULINS.some(m => Math.hypot(x - m[0], z - m[1]) < 20) || Math.hypot(x - ENTREPOT[0], z - ENTREPOT[1]) < 13 || MINES.some(m => Math.hypot(x - m[0], z - m[1]) < 9)) continue; roche(x, z, r); if (r > .85) { poser(x, z, r); noter(x, z); } }
  for (let i = 0; i < 260; i++) { const x = (hasard() - .5) * 330, s = hasard() < .5 ? -1 : 1, z = riviere(x) + s * (6.5 + hasard() * 5) * Math.sqrt(1 + penteR(x) ** 2); if (Math.hypot(x - PONT.x, z - PONT.z) < 10) continue; roche(x, z, .16 + hasard() * hasard() * .85, .35); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, x = 84 + Math.cos(a) * 8, z = 74 + Math.sin(a) * 8; if (i === 4) continue; roche(x, z, .95, .1, 2.6, -a); poser(x, z, 1.1); } roche(84, 74, 1.5, .35, .55);
  // mines d'or
  M.mines = MINES.map(([x, z], i) => { const y = sol(x, z), g = new THREE.Group(), mo = matRoche(1); for (const [a, r, s, d] of [[0, 0, 3.4, 0], [1.2, 3.0, 2.0, 1], [3.6, 2.8, 2.3, 2], [5.0, 3.2, 1.6, 0]]) { const m = new THREE.Mesh(geoRoche(300 + i * 17 + d * 5, 3), mo); m.position.set(Math.cos(a) * r, s * .22, Math.sin(a) * r - 1.2); m.scale.set(s, s * 1.05, s); m.rotation.y = a * 2 + i; m.castShadow = m.receiveShadow = true; g.add(m); } const b = maille(PLANS.mine(), 0, 0, 2.5); g.add(b); g.position.set(x, y, z); g.rotation.y = Math.atan2(-x, -z) * .5; sc.add(g); poser(x, z, 4.6); return { x, z, r: 5, or: 4000, max: 4000, g, y }; });
  R.forEach((L, i) => { if (!L.length) return; const m = new THREE.InstancedMesh(geoRoche(100 + i * 31, 2), matRoche(0), L.length); L.forEach(([x, y, z, s, sy, ry], k) => { O.position.set(x, y, z); O.rotation.set((hasard() - .5) * .3, ry, (hasard() - .5) * .3); O.scale.set(s, s * sy, s * (sy > 2 ? .6 : 1)); O.updateMatrix(); m.setMatrixAt(k, O.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; sc.add(m); });

  pont(sc); forteresse(sc, M); tourDeCendre(sc, M); moulins(sc, M); return M;
}

function pont(sc) {
  const P = PONT, B = new Bati(), n = 26; B.repere(P.x, 0, P.z, P.a); for (let i = 0; i < n; i++) { const t0 = i / n * 2 - 1, t1 = (i + 1) / n * 2 - 1, a = tablier(t0), b = tablier(t1), z0 = t0 * P.L, z1 = t1 * P.L, w = P.l + .1;
    B.quad([w, a, z0], [-w, a, z0], [-w, b, z1], [w, b, z1], TAILLE, 7); for (const s of [-1, 1]) { const bas = t => { const u = Math.abs(Math.abs(t * P.L) - 7.3) / 6.1; return u < 1 ? -1.4 + 3.1 * Math.sqrt(1 - u * u) : -2.2; }; const q0 = Math.min(a - .35, bas(t0)), q1 = Math.min(b - .35, bas(t1)); s > 0 ? B.quad([w, q1, z1], [w, q0, z0], [w, a, z0], [w, b, z1], PIERRE2, 0) : B.quad([-w, q0, z0], [-w, q1, z1], [-w, b, z1], [-w, a, z0], PIERRE2, 0);
      const X = s * (P.l + .05); B.quad([X + .28, a - .1, z0], [X - .28, a - .1, z0], [X - .28, a + .85, z0], [X + .28, a + .85, z0], PIERRE2, 0).quad([X - .28, a + .85, z0], [X - .28, b + .85, z1], [X + .28, b + .85, z1], [X + .28, a + .85, z0], TAILLE, 7).quad([X + .28, b - .1, z1], [X + .28, a - .1, z0], [X + .28, a + .85, z0], [X + .28, b + .85, z1], PIERRE2, 0).quad([X - .28, a - .1, z0], [X - .28, b - .1, z1], [X - .28, b + .85, z1], [X - .28, a + .85, z0], PIERRE2, 0); } }
  for (const s of [-1, 1]) for (const e of [-1, 0, 1]) { const t = e * .97, y = tablier(t); B.boite(s * (P.l + .05), y - 2, t * P.L, 1.0, 3.3, 1.0, TAILLE).boite(s * (P.l + .05), y + 1.3, t * P.L, 1.2, .22, 1.2, PIERRE); if (!e) B.boite(s * (P.l + .9), -2, 0, 2, 2.4, 2.4, PIERRE2, 0, .8); } sc.add(maille(B)); for (let k = -22; k <= 22; k++) for (const s of [-1, 1]) for (const w of [P.l + .2, P.l + 1]) { const x = P.x + P.s * k + P.c * s * w, z = P.z + P.c * k - P.s * s * w; if (Math.abs(k) < 20) poser(x, z, .55); }
}

function forteresse(sc, M) {
  let B = new Bati(); const { x: X, z: Z, r: R, h: y0 } = FORT, hm = 8.2; const pt = a => [X + Math.sin(a) * R, Z - Math.cos(a) * R]; const T = []; M.tours = [];
  // [angle, rayon, hauteur, coiffée, ouverture avec la tour précédente]
  const L = [[.205, 3.9, 13.5, 1], [.56, 2.9, 10.6], [.92, 2.9, 10.6], [1.235, 3.1, 11.6, 1], [1.505, 3.1, 11.6, 1, 1], [1.86, 2.9, 10.6], [2.24, 2.9, 10.6], [2.68, 2.9, 10.6]];
  const mur_ = (a, b) => { const [x, z] = pt(b), [px, pz] = pt(a), l = Math.hypot(x - px, z - pz), ry = Math.atan2(x - px, z - pz); B.repere((x + px) / 2, y0 - 4, (z + pz) / 2, ry).boite(0, 0, 0, 3.0, hm + 4, l, PIERRE2, 0, .9).boite(0, hm + 4, 0, 3.2, .4, l, PIERRE); const n = Math.round(l / 1.7); for (let k = 0; k < n; k++) for (const e of [-1, 1]) B.boite(e * 1.38, hm + 4.4, -l / 2 + (k + .5) * l / n, .45, 1.05, l / n * .58, PIERRE2); for (let k = 1; k < 3; k++) for (const s of [-1, 1]) B.boite(s * 1.62, 1, -l / 2 + k * l / 3, 1.0, hm * .75, 1.4, PIERRE, 0, .7); B.fin(); const m = Math.ceil(l); for (let k = 0; k <= m; k++) poser(mel(px, x, k / m), mel(pz, z, k / m), 2.0); };
  const tour = (a, r, h, g) => { const [x, z] = pt(a); B.fut(x, y0 - 4, z, r * 1.25, r, 4.6, PIERRE, 0, 18, false).fut(x, y0 + .6, z, r, r * .97, h, PIERRE2, 0, 18).fut(x, y0 + .6 + h, z, r * 1.2, r * 1.2, .8, PIERRE, 0, 18).couronne(x, y0 + 1.4 + h, z, r * 1.08, PIERRE); if (g) B.fut(x, y0 + 1.2 + h, z, r * .86, r * .86, 2.2, PIERRE2, 0, 16).fut(x, y0 + 3.4 + h, z, r * 1.22, .05, 6.2, ARDOISE, 2, 18); for (let k = 0; k < 4; k++) { const b = Math.PI + (k - 1.5) * .9 - a; B.repere(x + Math.sin(b) * (r + .01), y0 + 4 + k * 1.4, z + Math.cos(b) * (r + .01), b).boite(0, 0, 0, .3, 1.5, .12, [.05, .045, .04], 3).fin(); } poser(x, z, r + .7); T.push([x, z, h, g]); return [x, z]; };
  const arche = (a, b, r, h) => { const [x0, z0] = pt(a), [x1, z1] = pt(b), l = Math.hypot(x1 - x0, z1 - z0); B.repere((x0 + x1) / 2, y0, (z0 + z1) / 2, Math.atan2(z0 - z1, x1 - x0)); const w = l - r * 1.3; B.boite(0, h, 0, w, 3.6, 3.8, PIERRE2).creneaux(0, h + 3.6, 0, w, 3.8, PIERRE); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) B.boite(s * (w / 2 - .3 - i * .5), h - 1.9 + i * .38, 0, .56, 2.3, 3.4, TAILLE); const n = Math.floor(w * .62); for (let i = 0; i <= n; i++) B.boite(-w * .31 + i * w * .62 / n, h - 1.5, 0, .13, 1.9, .13, [.10, .10, .11], 3); B.fin(); };
  for (const s of [-1, 1]) L.forEach(([a, r, h, g, o], i) => { const [x, z] = tour(a * s, r, h, g); if (g) M.tours.push([x, y0 + h + 1.8, z]); if (i && !o) mur_(L[i - 1][0] * s, a * s); if (o) arche(L[i - 1][0] * s, a * s, r, 6.0); }); tour(Math.PI, 2.9, 10.6); mur_(2.68, Math.PI); mur_(-2.68, -Math.PI); arche(-.205, .205, 3.9, 8.0); sc.add(maille(B));
  // donjon
  B = new Bati(); const [dx, dz] = FORT.donjon, E = 1.42; B.echelle(E); const Y = 0; B.boite(0, Y - 1, 0, 19, 2.2, 17, PIERRE).boite(0, Y + 1.2, 0, 15, 9, 13, PIERRE2, 0, .96).creneaux(0, Y + 10.2, 0, 14.6, 12.6, PIERRE).boite(0, Y + 10.2, 0, 8.6, 7.5, 8.2, TAILLE, 0, .96).creneaux(0, Y + 17.7, 0, 8.5, 8, PIERRE).fut(0, Y + 17.7, 0, 2.9, 2.7, 3.6, PIERRE2, 0, 16).fut(0, Y + 21.3, 0, 3.5, .06, 6.6, ARDOISE, 2, 16);
  for (const a of [-1, 1]) for (const b of [-1, 1]) B.fut(a * 7.4, Y - 1, b * 6.4, 1.9, 1.7, 14, PIERRE2, 0, 14).couronne(a * 7.4, Y + 13, b * 6.4, 1.7, PIERRE, 7).fut(a * 7.4, Y + 13, b * 6.4, 2.0, .05, 4.4, ARDOISE, 2, 14);
  B.boite(0, Y + 1.2, -6.55, 3.2, 4.2, .3, BOIS, 1).boite(0, Y + 1.2, -6.45, 4.2, 5.0, .3, TAILLE); for (let i = 0; i < 6; i++) B.boite(0, Y - 1 + i * .37, -11.6 + i * .52, 6.4, .37, 1.4, TAILLE); for (const s of [-1, 1]) for (const [y, x] of [[5.6, 4.2], [13, 2.4]]) B.boite(s * x, Y + y, -(y > 10 ? 4.05 : 6.42), .7, 1.7, .12, [1, .66, .28], 4); for (const s of [-1, 1]) for (const z of [-3, 0, 3]) B.boite(s * 7.42, Y + 5.6, z, .12, 1.7, .7, [1, .66, .28], 4);
  M.donjonMesh = maille(B, dx, y0, dz); sc.add(M.donjonMesh); poser(dx, dz, 11.5); poser(dx - 8.5, dz + 4, 6.5); poser(dx + 8.5, dz + 4, 6.5); poser(dx - 8.5, dz - 5, 5); poser(dx + 8.5, dz - 5, 5);
  for (const [x, z, h, g] of T) if (g) etendard(sc, x, y0 + h + 9.2, z, 4.6, 1, 2.5); etendard(M.donjonMesh, 0, 27.4 * E, 0, 5.5, 1, 4.2); for (const s of [-1, 1]) { etendard(sc, s * 7.5, y0, 156, 7.5, 1, 2.2); etendard(sc, s * 9, y0, 118, 7.5, 1, 2.2); }
  // le bourg, adossé aux murailles
  const v = []; for (const [x, z, k] of [[-27, 199, 0], [-38, 190, 1], [27, 199, 1], [38, 190, 2], [-46, 177, 2], [46, 177, 0], [-17, 206, 1], [17, 206, 0]]) { const m = maille(PLANS.maison(undefined, k), x, y0, z, Math.atan2(-x, 150 - z)); sc.add(m); poser(x, z, 3.6); v.push(m); } for (const [k, x, z, a, c] of [['puits', -11, 143, 0], ['etal', 13, 146, -1.2, [.10, .22, .46]], ['etal', 14, 151, -1.5, [.55, .12, .07]], ['etal', -13, 151, 1.4, [.62, .46, .14]]]) { sc.add(maille(PLANS[k](undefined, c), x, y0, z, a)); poser(x, z, 1.7); }
}
function tourDeCendre(sc, M) {
  let B = new Bati(); const y0 = CENDRE.h, [x, z] = CENDRE.tour, E = 1.42; const et = [[6.6, 5.6, 7], [5.2, 4.4, 8], [4.1, 3.2, 8], [3.0, 2.5, 7]]; B.echelle(E); let y = -1.5; et.forEach(([a, b, h], i) => { B.fut(0, y, 0, a, b, h, i % 2 ? NOIR2 : NOIR, 0, 9, true, true); y += h; for (let k = 0; k < 9; k++) { const t = k / 9 * 6.283 + i * .4; B.repere(Math.sin(t) * b, y - .6, Math.cos(t) * b, t, .75).fut(0, 0, 0, .42, .02, 3.1 - i * .35, NOIR, 0, 4, false, true).fin(); if (k % 2) B.repere(Math.sin(t + .45) * (a + b) / 2 * .93, y - h * .55, Math.cos(t + .45) * (a + b) / 2 * .93, t + .45).boite(0, 0, 0, .55, 1.9, .3, FEU, 4).fin(); } });
  for (let k = 0; k < 5; k++) { const t = k / 5 * 6.283; B.repere(Math.sin(t) * 2.2, y - .3, Math.cos(t) * 2.2, t, .28).fut(0, 0, 0, .7, .03, 6.2, NOIR, 0, 5, false, true).fin(); } for (let k = 0; k < 6; k++) { const t = k / 6 * 6.283 + .3; B.repere(Math.sin(t) * 7.4, -1.5, Math.cos(t) * 7.4, t, -.34).fut(0, 0, 0, 1.3, .05, 11, NOIR2, 0, 5, false, true).fin(); } B.fut(0, y, 0, 1.6, 1.2, .6, FEU, 4, 7); M.feu = [x, y0 + (y + 1.5) * E, z]; poser(x, z, 10.5); M.tourMesh = maille(B, x, y0, z); sc.add(M.tourMesh); B = new Bati();
  const n = 78; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; if (Math.abs(((a + Math.PI) % (Math.PI * 2)) - Math.PI) < .27) continue; const px = CENDRE.x + Math.sin(a) * CENDRE.r, pz = CENDRE.z + Math.cos(a) * CENDRE.r, h = 4.6 + hasard() * 2.4; B.repere(px, y0 - 1.5, pz, a, .22 + hasard() * .12, (hasard() - .5) * .2).fut(0, 0, 0, .66, .46, h, [.10, .07, .05], 1, 6, false).fut(0, h, 0, .46, .02, 1.4, [.16, .12, .08], 1, 6, false).fin(); if (i % 3 === 0) B.repere(px * .985, y0 + 1.4, CENDRE.z + (pz - CENDRE.z) * .985, a).boite(0, 0, 0, 11.4, .3, .3, [.09, .06, .045], 1).fin(); poser(px, pz, 2.1); }
  M.braseros = []; for (const [bx, bz] of [[-14, -112], [14, -112], [-10, -148], [10, -148], [-15, -166], [15, -166]]) { const b = sol(bx, bz); B.fut(bx, b - .4, bz, .2, .2, 2.4, NOIR, 3, 5).fut(bx, b + 1.9, bz, .36, 1.0, .75, NOIR, 3, 8).fut(bx, b + 2.55, bz, .78, .25, .45, FEU, 4, 8); M.braseros.push([bx, b + 2.9, bz]); }
  sc.add(maille(B)); for (const s of [-1, 1]) etendard(sc, s * 16.5, sol(s * 16.5, -111) - .5, -111, 8, 0, 2.6);
  M.huttes = HUTTES.map(([hx, hz], i) => { const b = new Bati().echelle(1.25); b.fut(0, 0, 0, 4.0, 3.5, 2.0, NOIR2, 0, 8, false, true).fut(0, 2.0, 0, 4.8, .5, 4.2, [.13, .085, .055], 2, 8, false, true); for (let k = 0; k < 8; k++) { const t = k / 8 * 6.283; b.repere(Math.sin(t) * 3.9, 0, Math.cos(t) * 3.9, t, -.22).fut(0, 0, 0, .18, .03, 7.0, [.20, .15, .11], 1, 5, false).fin(); } b.boite(0, 0, 3.7, 1.7, 1.9, .5, FEU, 4); const m = maille(b, hx, hauteur(hx, hz), hz, i === 0 ? .6 : i === 1 ? -.6 : .2); sc.add(m); poser(hx, hz, 5.2); return m; });
}

function moulins(sc, M) {
  M.moulins = MOULINS.map(([x, z], i) => { const B = new Bati().echelle(1.2), y = hauteur(x, z); B.fut(0, 0, 0, 2.9, 2.1, 6.2, CREPI, 3, 14).fut(0, 6.2, 0, 2.6, .1, 2.5, [.36, .17, .10], 2, 14).boite(0, 0, 2.75, 1.2, 2, .4, BOIS, 1).boite(0, 3.6, 2.35, .7, .9, .3, [.9, .6, .25], 4); B.repere(6.2, 0, -1.5, .5).boite(0, 0, 0, 3.6, 2, 5, CREPI, 3).toit(0, 2, 0, 3.6, 2, 5, CHAUME, .5).fin(); for (let k = 0; k < 4; k++) B.boite(-4.5 + (k % 2) * 1.1, k > 1 ? .55 : 0, 2 + (k > 1 ? .2 : 0), .9, .55, .6, [.72, .62, .42], 3); const ry = i ? -2.4 : -.7, m = maille(B, x, y, z, ry); sc.add(m); poser(x, z, 4); poser(x + Math.cos(ry) * 7.4 - Math.sin(ry) * 1.8, z - Math.sin(ry) * 7.4 - Math.cos(ry) * 1.8, 3.1);
    const A = new Bati().echelle(1.2); for (let k = 0; k < 4; k++) A.repere(0, 0, 0, 0, 0, k * Math.PI / 2).boite(0, 0, 0, .18, 5.2, .14, BOIS, 1).boite(.62, .9, .02, 1.15, 4.1, .05, [.86, .80, .66], 3).fin(); A.repere(0, 0, .1, 0, Math.PI / 2).fut(0, 0, 0, .32, .2, .4, BOIS, 1, 8).fin(); const a = maille(A, 0, 7.2, 3.3); m.add(a); const e = etendard(sc, x + (i ? -6 : 6), hauteur(x + (i ? -6 : 6), z + 5), z + 5, 6, 0, 2); return { mesh: m, ailes: a, etendard: e, x, z }; });
}

