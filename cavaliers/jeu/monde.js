// Le décor : plaine, rivière, montagnes, forteresse de Hautgarde et Tour de Cendre.
import * as THREE from '../lib/three.module.min.js';
import { temps } from './troupes.js';

export const LX = 130, LZ = 170, EAU = 0;
const NX = LX * 2 + 1, NZ = LZ * 2 + 1;
export const lisse = (t, a, b) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mel = (a, b, t) => a + (b - a) * t;

/* bruit */
const perm = new Uint8Array(512); { let g = 20261224; const r = () => (g = (g * 48271) % 2147483647) / 2147483647; const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0;[p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
export function bruit(x, y) { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (i, j) => perm[perm[i & 255] + (j & 255)] / 255; return mel(mel(h(X, Y), h(X + 1, Y), a), mel(h(X, Y + 1), h(X + 1, Y + 1), a), b); }
export const fbm = (x, y, n = 4) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * bruit(x, y); x = x * 2.03 + 11.3; y = y * 2.03 + 7.7; a *= .5; } return s; };
let graine = 99; export const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647;

/* lieux */
export const FORT = { x: 0, z: 114, r: 36, donjon: [0, 128], porte: [0, 78], cour: [0, 101] };
export const CENDRE = { x: 0, z: -114, r: 33, tour: [0, -126], porte: [0, -80] };
export const PARCELLES = [[-16, 91], [16, 91], [-25, 106], [25, 106], [-20, 122], [20, 122]];
export const HUTTES = [[-19, -112], [19, -112], [-13, -96]];
export const MOULINS = [[-68, 40], [68, -30]];
export const riviere = x => 14 * Math.sin(x * .028) + 4 * Math.sin(x * .07 + 1) + 2;
const cheminX = z => 9 * Math.sin(z * .035) * lisse(80 - Math.abs(z), 0, 40);

/* relief */
const H = new Float32Array(NX * NZ);
function relief(x, z) {
  let h = 1.0 + fbm(x * .022 + 5, z * .022, 3) * 3.4;
  h += Math.exp(-((x - 52) ** 2 / 700 + (z - 42) ** 2 / 420)) * 5.5 + Math.exp(-((x + 48) ** 2 / 600 + (z + 48) ** 2 / 500)) * 5;
  const bx = lisse(Math.abs(x) + 9 * (bruit(z * .05, 3) - .5), 84, 126), bz = lisse(Math.abs(z) + 8 * (bruit(x * .06, 9) - .5), 140, 168);
  h += bx * (19 + 14 * fbm(x * .05, z * .05, 3)) + bz * 27;
  const df = Math.hypot(x - FORT.x, (z - FORT.z)); h = mel(5.2, h, lisse(df, 39, 56)); 
  const dc = Math.hypot(x - CENDRE.x, z - CENDRE.z); h = mel(4.0, h, lisse(dc, 36, 52));
  // rampe douce devant les portes
  const dr = Math.abs(x) , rz = lisse(z, 48, 80); if (z > 40 && z < 84) h = mel(h, mel(2.6, 5.2, rz), 1 - lisse(dr, 9, 20));
  const rc = lisse(-z, 48, 80); if (z < -40 && z > -86) h = mel(h, mel(2.6, 4.0, rc), 1 - lisse(dr, 10, 22));
  for (const [mx, mz] of MOULINS) h = mel(3.0, h, lisse(Math.hypot(x - mx, z - mz), 11, 24));
  const d = Math.abs(z - riviere(x)) / Math.sqrt(1 + (.028 * 14 * Math.cos(x * .028)) ** 2);
  h = mel(-.55 + .25 * bruit(x * .3, z * .3), h, lisse(d, 5, 17));
  return h;
}
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) H[j * NX + i] = relief(i - LX, j - LZ);
export function hauteur(x, z) {
  x = Math.min(LX - .01, Math.max(-LX, x)) + LX; z = Math.min(LZ - .01, Math.max(-LZ, z)) + LZ; const i = x | 0, j = z | 0, u = x - i, v = z - j, k = j * NX + i;
  return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + NX] * (1 - u) + H[k + NX + 1] * u) * v;
}

/* obstacles : grille d'un mètre */
export const mur = new Uint8Array(NX * NZ);
const poser = (x, z, r, v = 1) => { for (let j = Math.floor(z - r); j <= z + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (Math.hypot(i - x, j - z) <= r) { const a = i + LX, b = j + LZ; if (a >= 0 && b >= 0 && a < NX && b < NZ) mur[b * NX + a] = v; } };
export const obstacle = poser;
export const bloque = (x, z) => { const i = Math.round(x) + LX, j = Math.round(z) + LZ; return i < 1 || j < 1 || i >= NX - 1 || j >= NZ - 1 || mur[j * NX + i] > 0; };
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = i - LX, z = j - LZ; if (Math.abs(x) > 97 + 6 * bruit(z * .07, 2) || Math.abs(z) > 143) mur[j * NX + i] = 1; }

/* ---------- construction : volumes assemblés, matières dessinées par la carte graphique ---------- */
export class Bati {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.m = []; this.i = []; this.t = new THREE.Matrix4(); this.pile = []; }
  repere(x, y, z, ry = 0, rx = 0, rz = 0) { this.pile.push(this.t.clone()); this.t.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)); return this; }
  fin() { this.t = this.pile.pop(); return this; }
  v(p, n, u, c, m) { const a = new THREE.Vector3(...p).applyMatrix4(this.t), b = new THREE.Vector3(...n).transformDirection(this.t); this.p.push(a.x, a.y, a.z); this.n.push(b.x, b.y, b.z); this.u.push(...u); this.c.push(...c); this.m.push(m); return this.p.length / 3 - 1; }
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
export const regard = { value: new THREE.Vector4(0, 0, 0, 0) }; // point regardé et rayon dégagé
// matières : 0 pierre, 1 bois, 2 tuiles, 3 uni, 4 lueur, 5 feuillage
export const matBati = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide });
matBati.onBeforeCompile = s => {
  s.uniforms.uT = temps; s.uniforms.uFoc = regard;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aUv; attribute float aM; varying vec2 vQ; varying float vM; varying vec3 vMo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = aUv; vM = aM; vMo = (modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vQ; varying float vM; varying vec3 vMo; uniform float uT; uniform vec4 uFoc;
float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
float no3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float ha(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float no(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),f.x),f.y); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
if(uFoc.w > 0.){ vec3 ax = uFoc.xyz-cameraPosition; float L = length(ax); ax /= L; vec3 rel = vMo-cameraPosition; float t = dot(rel, ax), de = length(rel-ax*t); float ca = smoothstep(uFoc.w*1.25, uFoc.w*.75, de*mix(1.,.8,t/L))*smoothstep(L*.94, L*.80, t)*smoothstep(uFoc.y+.6, uFoc.y+1.8, vMo.y); ca = max(ca, smoothstep(7.,4.,length(rel))); vec2 px = mod(floor(gl_FragCoord.xy), 4.); float ba = fract(px.x*.25+px.y*.5+floor(px.y*.5)*.125+.0625+px.x*px.y*.31); if(ca*.93 > ba) discard; }
{ vec2 q = vQ; float w = max(fwidth(q.x), fwidth(q.y)); float net = 1.-smoothstep(.10,.42,w);
  if(vM < .5){ vec2 g = vec2(q.x/1.15, q.y/.58); g.x += .5*mod(floor(g.y),2.); vec2 c = floor(g), f = fract(g); float j = smoothstep(0.,.055,f.x)*smoothstep(0.,.10,f.y)*smoothstep(1.,.96,f.x); float t = mix(1., .74+.42*ha(c), net)*mix(1., mix(.52,1.,j), net); t *= .78+.44*no(vMo.xz*.5+vMo.y*.7); diffuseColor.rgb *= t; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12,.14,.06), .45*smoothstep(.55,.85,no(vMo.xz*.35+vMo.yy*.3))*smoothstep(4.,0.,q.y)); }
  else if(vM < 1.5){ float p = q.x/.34; float f = fract(p); diffuseColor.rgb *= mix(1., (.70+.5*ha(vec2(floor(p),3.)))*smoothstep(0.,.09,f), net)*(.80+.35*no(vec2(q.x*9., q.y*1.2))); }
  else if(vM < 2.5){ vec2 g = vec2(q.x/.42, q.y/.40); g.x += .5*mod(floor(g.y),2.); vec2 f = fract(g); float b = smoothstep(.02,.35,f.y+.10-abs(f.x-.5)*.35); diffuseColor.rgb *= mix(1., (.72+.45*ha(floor(g)))*mix(.45,1.,b), net)*(.8+.35*no(vMo.xz*.4)); }
  else if(vM > 4.5){ float n1 = no3(vMo*3.1), n2 = no3(vMo*8.3); float bd = abs(dot(normalize(vNormal), normalize(vViewPosition))); if(n1*.7+n2*.7 > .42+bd*1.7) discard; diffuseColor.rgb *= .10+.75*n1+1.15*n2*n2; }
}`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vM > 3.5 && vM < 4.5) { diffuseColor.rgb *= 0.; totalEmissiveRadiance += vColor.rgb*(.95+.22*sin(uT*7.+vMo.x)+.14*sin(uT*13.+vMo.y)); }');
};
const maille = (B, x = 0, y = 0, z = 0, ry = 0) => { const m = new THREE.Mesh(B.geo ? B.geo() : B, matBati); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; return m; };

const PIERRE = [.44, .405, .345], PIERRE2 = [.55, .505, .425], BOIS = [.30, .19, .10], ARDOISE = [.15, .22, .36], CHAUME = [.62, .46, .20], CREPI = [.74, .66, .50], NOIR = [.050, .045, .050], NOIR2 = [.082, .070, .072], FEU = [1, .26, .03];

/* bâtiments jouables */
export const PLANS = {
  ferme() { const B = new Bati(); B.boite(0, 0, 0, 5.2, 2.3, 7, CREPI, 3).toit(0, 2.3, 0, 5.2, 2.6, 7, CHAUME, .7); for (const s of [-1, 1]) for (const z of [-3.5, 0, 3.5]) B.boite(s * 2.62, 0, z, .22, 2.35, .24, BOIS, 1); B.boite(0, 0, 3.55, 1.5, 1.9, .16, BOIS, 1).boite(2.66, .9, 1.7, .1, .8, .9, [.2, .13, .06], 1); for (const [x, z, r] of [[-4.6, 2.4, 1.05], [-4.9, .2, .9]]) B.fut(x, 0, z, r, r * .85, 1.3, CHAUME, 1, 9).fut(x, 1.3, z, r * .85, .05, 1, CHAUME, 1, 9); for (let i = 0; i < 7; i++) B.boite(-5.6 + i * 1.5, 0, 5.2, .14, 1, .14, BOIS, 1); B.boite(-1.1, .62, 5.2, 9.2, .12, .08, BOIS, 1).boite(-1.1, .30, 5.2, 9.2, .10, .08, BOIS, 1); return B; },
  haras() { const B = new Bati(); B.repere(0, 0, -2.6, Math.PI / 2).boite(0, 0, 0, 4.6, 2.7, 11, CREPI, 3).toit(0, 2.7, 0, 4.6, 2.5, 11, ARDOISE, .7).fin(); for (let i = 0; i < 5; i++) { const x = -4.3 + i * 2.15; B.boite(x, 0, -.25, 1.35, 2.05, .14, [.12, .08, .05], 1).boite(x, 0, -.16, 1.25, 1.0, .10, [.10, .22, .42], 1); B.boite(x - 1.07, 0, -.2, .22, 2.7, .24, BOIS, 1); } B.boite(5.4, 0, -.2, .22, 2.7, .24, BOIS, 1); const cl = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.6); for (let i = 0; i <= n; i++) B.boite(mel(x0, x1, i / n), 0, mel(z0, z1, i / n), .16, 1.25, .16, BOIS, 1); const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0); for (const y of [.55, 1.02]) B.repere((x0 + x1) / 2, y, (z0 + z1) / 2, a).boite(0, 0, 0, .08, .12, L, BOIS, 1).fin(); }; cl(-5.6, .6, -5.6, 5.4); cl(5.6, .6, 5.6, 5.4); cl(-5.6, 5.4, -1.2, 5.4); cl(1.2, 5.4, 5.6, 5.4); B.boite(-3.8, 0, 4.4, 1.8, .6, .7, BOIS, 1).boite(4.2, 0, 1.5, 1.4, .9, 1.4, CHAUME, 1); return B; },
  caserne() { const B = new Bati(); B.boite(0, 0, -.5, 7.6, 3.4, 6.4, PIERRE2).toit(0, 3.4, -.5, 7.6, 3.0, 6.4, ARDOISE, .55, PIERRE2); B.boite(0, 0, 2.75, 1.7, 2.3, .2, BOIS, 1); for (const s of [-1, 1]) { B.fut(s * 3.9, 0, 2.7, 1.15, 1.0, 5.0, PIERRE).fut(s * 3.9, 5.0, 2.7, 1.45, .04, 2.3, ARDOISE, 2); B.boite(s * 2.2, 1.6, 2.73, .5, 1.0, .12, [.95, .62, .25], 4); } for (let i = 0; i < 5; i++) B.repere(-2.4 + i * .5, 0, 4.7, 0, -.22).boite(0, 0, 0, .06, 2.1, .06, BOIS, 1).fin(); B.boite(-1.4, .9, 4.45, 2.8, .1, .1, BOIS, 1); return B; },
  archerie() { const B = new Bati(); B.boite(-1.4, 0, -1.4, 4.4, 2.6, 5.2, BOIS, 1).toit(-1.4, 2.6, -1.4, 4.4, 2.4, 5.2, CHAUME, .6, BOIS); B.boite(3, 0, -2.2, 2.6, 6.2, 2.6, BOIS, 1, .86).boite(3, 6.2, -2.2, 3.3, .25, 3.3, BOIS, 1); for (const a of [-1, 1]) for (const b of [-1, 1]) B.boite(3 + a * 1.45, 6.4, -2.2 + b * 1.45, .2, 1.7, .2, BOIS, 1); B.fut(3, 8.1, -2.2, 2.7, .05, 1.7, CHAUME, 2, 4, false, true); for (const [x, z] of [[-3.2, 4.0], [-.6, 4.5], [2.2, 4.1]]) { B.repere(x, 1.35, z, 0, -.15 + Math.PI / 2).fut(0, 0, 0, .72, .72, .24, [.85, .72, .42], 3, 16).fut(0, .24, 0, .46, .46, .02, [.72, .10, .08], 3, 14).fut(0, .26, 0, .20, .20, .02, [.95, .85, .35], 3, 10).fin(); for (const s of [-1, 1]) B.repere(x + s * .4, 0, z - .1, 0, .1, s * .14).boite(0, 0, 0, .1, 1.9, .1, BOIS, 1).fin(); } return B; },
};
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
 transformed.z += k*(.28*sin(uT*5.+k*5.+o.x)+.10*sin(uT*9.+k*9.+uv.y*3.)); transformed.y -= k*k*.12; }`); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'if(length(vViewPosition) < 15.) discard;\n#include <map_fragment>'); };
  return toiles[j] = m;
}
export function geoDrapeau(w, h) { const g = new THREE.PlaneGeometry(w, h, 10, 3); g.translate(w / 2, 0, 0); return g; }
function etendard(sc, x, y, z, h, j, w = 2.6) { const B = new Bati(); B.fut(0, 0, 0, .10, .06, h, BOIS, 1, 6).fut(0, h, 0, .16, .01, .5, [.85, .6, .2], 3, 6); const m = maille(B, x, y, z); const d = new THREE.Mesh(geoDrapeau(w, w * 1.3), matDrapeau(j)); d.position.set(.08, h - w * .7, 0); d.castShadow = true; m.add(d); d.rotation.y = -.5; sc.add(m); return m; }

/* ---------- assemblage du monde ---------- */
export function creerMonde(sc, q) {
  const M = { decor: {} };
  // carte des couleurs
  const pw = 520, ph = 680, cv = document.createElement('canvas'); cv.width = pw; cv.height = ph; const cx = cv.getContext('2d', { willReadFrequently: true }), im = cx.createImageData(pw, ph), D = im.data;
  const allees = (x, z) => { let d = Math.abs(x - cheminX(z)); if (Math.abs(z) > 84) d = 99; for (const [mx, mz] of MOULINS) { const t = Math.min(1, Math.max(0, (x - cheminX(mz * .35)) / (mx - cheminX(mz * .35)))), px = mel(cheminX(mz * .35), mx, t), pz = mel(mz * .35, mz, t * t * (3 - 2 * t)); d = Math.min(d, Math.hypot(x - px, z - pz) + .6); } return d; };
  for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) {
    const x = i / (pw - 1) * LX * 2 - LX, z = j / (ph - 1) * LZ * 2 - LZ, h = hauteur(x, z), pen = Math.hypot(hauteur(x + 1.2, z) - h, hauteur(x, z + 1.2) - h) / 1.2;
    const a = fbm(x * .035 + 40, z * .035, 3), b = bruit(x * .22, z * .22), c = bruit(x * .9, z * .9);
    let r = mel(70, 128, a) + b * 20, g = mel(88, 122, a) + b * 16, bl = mel(40, 60, a) + b * 8, her = 1;
    const vert = lisse(24 - Math.abs(z - riviere(x)), 0, 20); r = mel(r, 64 + b * 20, vert * .75); g = mel(g, 98 + b * 18, vert * .75); bl = mel(bl, 42, vert * .7);
    const T = (R, G, L, k, ef = 1) => { r = mel(r, R, k); g = mel(g, G, k); bl = mel(bl, L, k); her *= 1 - k * ef; };
    { const st = 84 + 34 * bruit(h * 1.5 + x * .05, z * .05) + c * 20; T(st * 1.08, st, st * .88, lisse(pen + b * .18, .60, .92)); }
    const da = allees(x, z) + (c - .5) * 1.8 + (b - .5) * 1.6; T(146 + c * 20, 116 + c * 16, 74 + c * 12, 1 - lisse(da, 1.6, 4.4));
    T(150 + c * 26, 134 + c * 22, 98 + c * 18, (1 - lisse(h, .15, .75)) * .95);
    const df = Math.hypot(x - FORT.x, z - FORT.z) + (c - .5) * 5; T(140 + c * 26, 122 + c * 22, 88 + c * 18, (1 - lisse(df, 24, 41)) * .82);
    const dc = Math.hypot(x - CENDRE.x, z - CENDRE.z) + (b - .5) * 16; T(52 + c * 22, 45 + c * 18, 42 + c * 16, (1 - lisse(dc, 34, 62)) * .93);
    for (const [mx, mz] of MOULINS) T(144 + c * 20, 118 + c * 18, 78, (1 - lisse(Math.hypot(x - mx, z - mz) + (c - .5) * 3, 7, 13)) * .8);
    const k = (j * pw + i) * 4; D[k] = r; D[k + 1] = g; D[k + 2] = bl; D[k + 3] = 255; im.her ??= new Uint8Array(pw * ph); im.her[j * pw + i] = her * 255;
  }
  cx.putImageData(im, 0, 0); M.carte = cv;
  const tc = new THREE.CanvasTexture(cv); tc.colorSpace = THREE.SRGBColorSpace; tc.flipY = false; tc.anisotropy = 4;
  const th = new THREE.DataTexture(im.her, pw, ph, THREE.RedFormat); th.minFilter = th.magFilter = THREE.LinearFilter; th.needsUpdate = true;
  const tH = new THREE.DataTexture(H, NX, NZ, THREE.RedFormat, THREE.FloatType); tH.needsUpdate = true;
  // grain de l'herbe
  const gc = document.createElement('canvas'); gc.width = gc.height = 256; { const x = gc.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { const a = hasard() * 256, b = hasard() * 256, l = 4 + hasard() * 11, v = 78 + hasard() * 120 | 0; x.strokeStyle = `rgba(${v},${v},${v * .9 | 0},.5)`; x.lineWidth = .8 + hasard(); const dx = (hasard() - .5) * 7; for (const ox of [0, -256, 256]) { x.beginPath(); x.moveTo(a + ox, b); x.lineTo(a + ox + dx, b - l); x.stroke(); } } }
  const tg = new THREE.CanvasTexture(gc); tg.wrapS = tg.wrapT = THREE.RepeatWrapping; tg.anisotropy = 4;
  const sx = 130, sz = 170, G = new THREE.PlaneGeometry(LX * 2, LZ * 2, sx, sz); G.rotateX(-Math.PI / 2); { const p = G.attributes.position, n = G.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, hauteur(x, z)); const e = 1.5, v = new THREE.Vector3(hauteur(x - e, z) - hauteur(x + e, z), 2 * e, hauteur(x, z - e) - hauteur(x, z + e)).normalize(); n.setXYZ(i, v.x, v.y, v.z); const u = G.attributes.uv; u.setXY(i, (x + LX) / (LX * 2), (z + LZ) / (LZ * 2)); } }
  const ms = new THREE.MeshLambertMaterial({ map: tc }); ms.onBeforeCompile = s => { s.uniforms.uG = { value: tg }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vNy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vNy = normal.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uG; varying vec3 vW; varying float vNy;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat g1 = texture2D(uG, vW.xz*.21).g, g2 = texture2D(uG, vW.zx*.047+.3).g; diffuseColor.rgb *= .34 + 1.02*g1 + .32*g2; float pe = 1.-smoothstep(.72,.88,vNy); if(pe > 0.){ float r1 = texture2D(uG, vW.yx*vec2(.10,.035)).g*.5+texture2D(uG, vW.yz*vec2(.10,.035)).g*.5, r2 = texture2D(uG, vW.xy*.28).g*texture2D(uG, vW.zy*.28).g; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.215,.190,.160)*(.10+1.25*r1*r1*2.+1.3*r2), pe*.85); }'); };
  const sol = new THREE.Mesh(G, ms); sol.receiveShadow = true; sc.add(sol); M.sol = sol;

  // herbe vivante autour du regard
  const nH = q.herbe, S = 84, hg = new THREE.InstancedBufferGeometry(); { const p = [], a = [], id = []; for (let b = 0; b < 5; b++) { const t = b / 5 * 6.28 + b, x = Math.cos(t) * .13, z = Math.sin(t) * .13, dx = Math.cos(t + 1.4) * .042, dz = Math.sin(t + 1.4) * .042, h = .42 + (b % 3) * .15, i = p.length / 3; p.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + Math.cos(t) * .13, h, z + Math.sin(t) * .13); a.push(0, 0, 1); id.push(i, i + 1, i + 2); } hg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); hg.setAttribute('aH', new THREE.Float32BufferAttribute(a, 1)); hg.setIndex(id); const o = new Float32Array(nH * 3); for (let i = 0; i < nH; i++) { o[i * 3] = hasard() * S; o[i * 3 + 1] = hasard() * S; o[i * 3 + 2] = hasard(); } hg.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 3)); hg.instanceCount = nH; }
  const uC = { value: new THREE.Vector2() }; M.centreHerbe = uC.value;
  const mh = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); mh.onBeforeCompile = s => { Object.assign(s.uniforms, { uC, uT: temps, uCol: { value: tc }, uHer: { value: th }, uHt: { value: tH } }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 aO; attribute float aH; uniform vec2 uC; uniform float uT; uniform sampler2D uCol, uHer; uniform highp sampler2D uHt; varying vec3 vCo;
float ht(vec2 w){ vec2 g = clamp(w+vec2(${LX}.,${LZ}.), vec2(0.), vec2(${NX - 2}.,${NZ - 2}.)); ivec2 i = ivec2(g); vec2 f = fract(g); return mix(mix(texelFetch(uHt,i,0).r, texelFetch(uHt,i+ivec2(1,0),0).r,f.x), mix(texelFetch(uHt,i+ivec2(0,1),0).r, texelFetch(uHt,i+ivec2(1,1),0).r,f.x), f.y); }`)
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.,1.,0.);')
    .replace('#include <begin_vertex>', `vec2 wo = uC + mod(aO.xy - uC, ${S}.) - ${S / 2}.; vec2 uvw = (wo+vec2(${LX}.,${LZ}.))/vec2(${LX * 2}.,${LZ * 2}.); float dens = texture2D(uHer, uvw).r; vec3 co = texture2D(uCol, uvw).rgb;
 float bord = 1.-smoothstep(${(S * .34).toFixed(2)},${(S * .49).toFixed(2)}, length(wo-uC)); float k = step(aO.z*.85+.10, dens)*bord*(.65+aO.z*.8);
 float ca = cos(aO.z*50.), sa = sin(aO.z*50.); vec3 pp = position; pp.xz = mat2(ca,-sa,sa,ca)*pp.xz; vec3 transformed = pp*k; float ven = sin(uT*1.7+wo.x*.16+wo.y*.11)*.5+sin(uT*3.9+wo.x*.5)*.22+.35; transformed.xz += aH*k*vec2(.20,.07)*ven; transformed += vec3(wo.x, ht(wo)-.03, wo.y); vCo = co*(.55+aH*(.85+.35*aO.z+.25*ven));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCo;').replace('#include <map_fragment>', 'diffuseColor.rgb = vCo;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  const herbe = new THREE.Mesh(hg, mh); herbe.frustumCulled = false; herbe.receiveShadow = true; sc.add(herbe); M.herbe = herbe;

  // eau
  const ge = new THREE.PlaneGeometry(LX * 2, 74, 1, 1); ge.rotateX(-Math.PI / 2); M.uSol = { value: new THREE.Vector3() };
  const me = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uHt: { value: null }, uT: { value: 0 }, uS: { value: new THREE.Vector3() } }]),
    vertexShader: `varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `varying vec3 vW; uniform float uT; uniform vec3 uS; uniform highp sampler2D uHt;\n#include <fog_pars_fragment>
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float ht(vec2 w){ vec2 g = clamp(w+vec2(${LX}.,${LZ}.), vec2(0.), vec2(${NX - 2}.,${NZ - 2}.)); ivec2 i = ivec2(g); vec2 f = fract(g); return mix(mix(texelFetch(uHt,i,0).r, texelFetch(uHt,i+ivec2(1,0),0).r,f.x), mix(texelFetch(uHt,i+ivec2(0,1),0).r, texelFetch(uHt,i+ivec2(1,1),0).r,f.x), f.y); }
void main(){ float prof = -ht(vW.xz); if(prof < -.02) discard; vec2 q = vW.xz*vec2(1.25,1.9); float e = .10; vec2 c = vec2(uT*1.1,uT*.22);
 float a = n2(q+c)+.6*n2(q*2.7-c*1.6), bx = n2(q+c+vec2(e,0.))+.6*n2((q+vec2(e,0.))*2.7-c*1.6), bz = n2(q+c+vec2(0.,e))+.6*n2((q+vec2(0.,e))*2.7-c*1.6);
 vec3 N = normalize(vec3((a-bx)*.95, 1., (a-bz)*.95)); vec3 V = normalize(cameraPosition-vW); float F = .06+.94*pow(1.-max(dot(N,V),0.),4.);
 vec3 R = reflect(-V,N); vec3 ciel = mix(vec3(.55,.50,.43), vec3(.16,.27,.42), smoothstep(0.,.6,R.y)); vec3 fond = mix(vec3(.24,.22,.13), vec3(.035,.105,.115), smoothstep(0.,.42,prof))*(.80+.32*a);
 vec3 col = mix(fond, ciel, clamp(F*1.15,0.,1.)); col += vec3(1.,.82,.5)*pow(max(dot(R,normalize(uS)),0.),90.)*1.6; float ec = smoothstep(.10,.0,prof+.05*(a-.7))*.55; col = mix(col, vec3(.9,.86,.76), ec);
 gl_FragColor = vec4(col, clamp(.50+prof*1.6+F*.5+ec,0.,.96)); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
  me.uniforms.uT = temps; me.uniforms.uHt.value = tH; M.eau = me; const eau = new THREE.Mesh(ge, me); eau.position.y = EAU; eau.renderOrder = 1; sc.add(eau);

  // montagnes
  { const na = 300, nr = 22, p = [], c = [], id = []; for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) { const a = i / na * Math.PI * 2, t = j / nr, r = 176 + t * 260, u = Math.cos(a) * 2.1, v = Math.sin(a) * 2.1, rid = 1 - Math.abs(2 * fbm(u * 2.6 + t * 2.1 + 9, v * 2.6 + t * 1.7 + 4, 6) - .95); const h = -16 + lisse(t, 0, .75) * (20 + 92 * Math.pow(rid, 2.6)) + (16 * bruit(u * 9, v * 9 + t * 6) + 9 * bruit(u * 23, v * 23 + t * 15)) * t; p.push(Math.cos(a) * r, h, Math.sin(a) * r * 1.06); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + na + 1; id.push(a, a + 1, b, a + 1, b + 1, b); } g.setIndex(id); g.computeVertexNormals(); const n = g.attributes.normal, L = new THREE.Vector3(-.72, .5, -.35).normalize();
    for (let i = 0; i < n.count; i++) { let ny = n.getY(i), s = ny < 0 ? -1 : 1, l = Math.max(0, (n.getX(i) * L.x + ny * L.y + n.getZ(i) * L.z) * s), y = p[i * 3 + 1], ne = lisse(y + 26 * bruit(i * .37, 2), 54, 72) * lisse(ny * s, .42, .62), f = lisse(y, 24, 4); let C = [mel(.185, .13, f), mel(.17, .16, f), mel(.175, .075, f)].map(q => q * (.75 + .5 * bruit(i * .9, y * .5))); C = C.map((q, k) => mel(q, [.86, .88, .95][k], ne)); const e = .20 + l * 1.15, br = .26 + .36 * Math.floor(i / (na + 1)) / nr; c.push(...C.map((q, k) => mel(q * e * [1.16, 1, .84][k], [.30, .335, .40][k], br))); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); sc.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }))); }

  // ciel
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: temps, uS: { value: new THREE.Vector3(-.72, .42, -.35).normalize() } }, vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*viewMatrix*vec4(position+cameraPosition*vec3(1.,0.,1.),1.); }', fragmentShader: `varying vec3 vD; uniform float uT; uniform vec3 uS; float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n2(p); p=p*2.1+3.1; a*=.5; } return s; }
void main(){ vec3 d = normalize(vD); float y = max(d.y,0.); vec3 c = mix(vec3(.92,.70,.46), vec3(.52,.60,.70), smoothstep(0.,.26,y)); c = mix(c, vec3(.17,.31,.55), smoothstep(.15,.75,y)); float s = max(dot(d,uS),0.); c += vec3(1.,.62,.25)*(pow(s,8.)*.40+pow(s,90.)*.8)+vec3(1.,.9,.7)*smoothstep(.9985,.9992,s)*4.; vec2 q = d.xz/(d.y+.16)*1.5; float n = smoothstep(.47,.82,fb(q+uT*.006)); c = mix(c, mix(vec3(.60,.50,.50), vec3(1.15,.93,.70), .35+.65*pow(s,2.)+.2*fb(q*2.)), n*.85*smoothstep(.02,.18,d.y)); gl_FragColor = vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); ciel.frustumCulled = false; ciel.renderOrder = -1; sc.add(ciel); M.ciel = ciel;

  // arbres
  const pin = () => { const B = new Bati(); B.fut(0, 0, 0, .26, .10, 5, [.17, .11, .07], 1, 6, false); const n = 8; for (let k = 0; k < n; k++) { const t = k / (n - 1), y = 1.1 + t * 5.6, r = 2.05 * Math.pow(1 - t, .8) + .28, h = 1.75 - t * .35, s = 12, w = hasard() * 6; for (let j = 0; j < s; j++) { const a = j / s * 6.283 + w, b = (j + 1) / s * 6.283 + w, R0 = i => r * (i % 2 ? 1.12 : .72) * (.88 + .24 * bruit(i * 1.7 + k * 5, 3)), ra = R0(j % s), rb = R0((j + 1) % s), ya = y - (j % 2 ? .52 : .05), yb = y - ((j + 1) % 2 ? .52 : .05), f = .85 + hasard() * .3, C = [.115 * f, .175 * f, .062 * f], C2 = [.035, .065, .028]; const i = B.v([Math.sin(a) * ra, ya, Math.cos(a) * ra], [Math.sin(a), .75, Math.cos(a)], [0, 0], C, 5); B.v([Math.sin(b) * rb, yb, Math.cos(b) * rb], [Math.sin(b), .75, Math.cos(b)], [0, 0], C, 5); B.v([0, y + h, 0], [Math.sin(a), .9, Math.cos(a)], [0, 0], C2, 5); B.i.push(i, i + 1, i + 2); } } return B.geo(); };
  const chene = () => { // houppiers faits de vraies feuilles
    const B = new Bati(); B.fut(0, 0, 0, .40, .22, 3.4, [.19, .13, .085], 1, 7, false).repere(0, 2.6, 0, .6, 0, -.7).fut(0, 0, 0, .15, .06, 2.2, [.19, .13, .085], 1, 5, false).fin().repere(0, 2.4, 0, 2.8, 0, -.75).fut(0, 0, 0, .15, .06, 2.1, [.19, .13, .085], 1, 5, false).fin();
    for (const [x, y, z, r] of [[0, 4.9, 0, 1.75], [1.6, 4.1, .5, 1.25], [-1.5, 4.2, -.5, 1.3], [.3, 3.9, -1.6, 1.2], [-.2, 3.8, 1.55, 1.2], [-.3, 6.2, .2, 1.15]]) { const n = Math.round(46 * r); for (let i = 0; i < n; i++) { const u = hasard() * 2 - 1, t = hasard() * 6.283, q = Math.sqrt(1 - u * u), N = [q * Math.cos(t), u, q * Math.sin(t)], R0 = r * (.72 + hasard() * .36), c = new THREE.Vector3(x + N[0] * R0, y + N[1] * R0 * .8, z + N[2] * R0), e = .55 + .55 * lisse(N[1], -.7, .9) + (hasard() - .5) * .25, k = hasard(), C = [mel(.17, .33, k) * e, mel(.20, .215, k) * e, .045 * e], X = new THREE.Vector3(hasard() - .5, hasard() - .5, hasard() - .5).normalize(), Y = new THREE.Vector3(...N).cross(X).normalize(), s = .30 + hasard() * .26; const no = [N[0], N[1] + .35, N[2]]; const v = [[-1, -.2], [0, -1], [1, .1], [.1, 1.1]].map(([a, b]) => B.v(c.clone().addScaledVector(X, a * s).addScaledVector(Y, b * s).toArray(), no, [0, 0], C, 3)); B.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); } }
    return B.geo(); };
  const roc = () => { const B = new Bati(), g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { const V = [0, 1, 2].map(j => { const v = new THREE.Vector3().fromBufferAttribute(p, i + j); return v.multiplyScalar(.75 + .6 * bruit(v.x * 2 + 5, v.y * 2 + v.z * 3 + 5)); }), n = V[1].clone().sub(V[0]).cross(V[2].clone().sub(V[0])).normalize(); B.i.push(...V.map(v => B.v([v.x, v.y * .72, v.z], n.toArray(), [v.x, v.y], [.235, .215, .185], 3))); } return B.geo(); };
  const L = { pin: [], chene: [], roc: [] }; let e = 0;
  while (L.pin.length < 230 && e++ < 6000) { const x = (hasard() - .5) * 250, z = (hasard() - .5) * 330, bo = Math.abs(x) > 88 || Math.abs(z) > 146; const pres = Math.hypot(x, z - FORT.z) < 46 || Math.hypot(x, z - CENDRE.z) < 44; if (!bo || pres && Math.abs(z) < 150 || Math.abs(z - riviere(x)) < 12) continue; if (fbm(x * .05, z * .05, 2) < .30) continue; L.pin.push([x, z, .85 + hasard() * .85]); }
  for (const [gx, gz, n, R] of [[-40, 62, 7, 9], [40, 58, 5, 7], [-58, -14, 7, 9], [48, 22, 5, 7], [30, -56, 6, 8], [-74, -66, 8, 11], [74, -78, 7, 9], [-30, -40, 3, 5], [80, 66, 7, 9], [-82, 78, 7, 9]]) for (let i = 0; i < n; i++) { const a = hasard() * 6.28, r = Math.sqrt(hasard()) * R, x = gx + Math.cos(a) * r, z = gz + Math.sin(a) * r; if (Math.abs(z - riviere(x)) < 9 || Math.hypot(x, z - FORT.z) < 42) continue; const t = hasard() > .45 ? 'chene' : 'pin'; L[t].push([x, z, .8 + hasard() * .5]); poser(x, z, 1.2); }
  for (let i = 0; i < 60; i++) { const x = (hasard() - .5) * 190, z = (hasard() - .5) * 270, r = .35 + hasard() * hasard() * 1.9; if (Math.abs(x - cheminX(z)) < 8 || Math.hypot(x, z - FORT.z) < 46 || Math.hypot(x, z - CENDRE.z) < 40 || MOULINS.some(m => Math.hypot(x - m[0], z - m[1]) < 15)) continue; L.roc.push([x, z, r]); if (r > .9) poser(x, z, r); }
  const mt = matBati; const O = new THREE.Object3D(); for (const [k, g] of [['pin', pin()], ['chene', chene()], ['roc', roc()]]) { const m = new THREE.InstancedMesh(g, mt, L[k].length); L[k].forEach(([x, z, s], i) => { O.position.set(x, hauteur(x, z) - (k === 'roc' ? s * .15 : .15), z); O.rotation.set(0, hasard() * 6.28, 0); O.scale.set(s, s * (.9 + hasard() * .25), s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); const f = .8 + hasard() * .4; m.setColorAt(i, new THREE.Color(f * (k === 'chene' ? .9 + hasard() * .5 : 1), f, f)); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; sc.add(m); }

  forteresse(sc, M); tourDeCendre(sc, M); moulins(sc, M);
  M.parcelles = PARCELLES.map(([x, z]) => { const B = new Bati(); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; B.repere(Math.sin(a) * 5.1, -.12, Math.cos(a) * 5.1, a).boite(0, 0, 0, 1.45, .34, .75, PIERRE).fin(); } B.fut(0, -.1, 0, 4.7, 4.7, .16, [.33, .275, .20], 0, 22); for (const [a, b] of [[-1.4, -1], [1.2, -1.3], [.2, 1.5]]) B.boite(a, .06, b, 1.5, .7, .9, PIERRE2); B.boite(-1.2, .06, 1.2, 2.4, .35, .5, BOIS, 1); const m = maille(B, x, hauteur(x, z), z); sc.add(m); return m; });
  return M;
}

function forteresse(sc, M) {
  let B = new Bati(); const { x: X, z: Z, r: R } = FORT, y0 = 5.2, hm = 6.2;
  const pt = a => [X + Math.sin(a) * R, Z - Math.cos(a) * R]; const T = []; M.tours = [];
  for (const s of [-1, 1]) { const an = [.285, .76, 1.22, 1.72, 2.2].map(a => a * s); an.forEach((a, i) => { const [x, z] = pt(a), g = i === 0, r = g ? 3.3 : 2.5, h = g ? 10.5 : 8.6; B.fut(x, y0 - 3, z, r * 1.18, r, 3.4, PIERRE, 0, 16, false).fut(x, y0 + .4, z, r, r * .97, h, PIERRE2, 0, 16).fut(x, y0 + .4 + h, z, r * 1.2, r * 1.2, .7, PIERRE, 0, 16).couronne(x, y0 + 1.1 + h, z, r * 1.08, PIERRE); if (g) { B.fut(x, y0 + 1.0 + h, z, r * .86, r * .86, 1.9, PIERRE2, 0, 14).fut(x, y0 + 2.9 + h, z, r * 1.22, .05, 5.2, ARDOISE, 2, 16); } for (let k = 0; k < 3; k++) { const b = Math.PI + (k - 1) * 1.1 - a * .0; B.repere(x + Math.sin(b) * (r + .01), y0 + 4 + k, z + Math.cos(b) * (r + .01), b).boite(0, 0, 0, .28, 1.3, .12, [.05, .045, .04], 3).fin(); } poser(x, z, r + .6); T.push([x, z, h]); if (g) M.tours.push([x, y0 + h + 1.5, z]);
      if (i) { const [px, pz] = pt(an[i - 1]), L = Math.hypot(x - px, z - pz), ry = Math.atan2(x - px, z - pz); B.repere((x + px) / 2, y0 - 3, (z + pz) / 2, ry).boite(0, 0, 0, 2.5, hm + 3, L, PIERRE2, 0, .9).boite(0, hm + 3, 0, 2.7, .35, L, PIERRE); const n = Math.round(L / 1.5); for (let k = 0; k < n; k++) for (const e of [-1, 1]) B.boite(e * 1.15, hm + 3.35, -L / 2 + (k + .5) * L / n, .4, .95, L / n * .58, PIERRE2); B.fin(); const m = Math.ceil(L); for (let k = 0; k <= m; k++) poser(mel(px, x, k / m), mel(pz, z, k / m), 1.7); } }); }
  // arche de la porte
  const [gx, gz] = pt(.285); B.boite(0, y0 + 6.6, gz, gx * 2 - 4, 3.2, 3.2, PIERRE2).creneaux(0, y0 + 9.8, gz, gx * 2 - 4, 3.2, PIERRE); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) B.boite(s * (gx - 3.0 - i * .42), y0 + 5.0 + i * .34, gz, .5, 2.2, 2.9, PIERRE); for (let i = 0; i < 9; i++) B.boite(-4 + i, y0 + 5.3, gz, .12, 1.6, .12, [.10, .10, .11], 3);
  // donjon
  sc.add(maille(B)); B = new Bati(); const [dx, dz] = FORT.donjon; B.boite(dx, y0 - 1, dz, 19, 2.2, 17, PIERRE).boite(dx, y0 + 1.2, dz, 15, 9, 13, PIERRE2, 0, .96).creneaux(dx, y0 + 10.2, dz, 14.6, 12.6, PIERRE).boite(dx, y0 + 10.2, dz, 8.6, 7.5, 8.2, PIERRE2, 0, .96).creneaux(dx, y0 + 17.7, dz, 8.5, 8, PIERRE).fut(dx, y0 + 17.7, dz, 2.9, 2.7, 3.6, PIERRE2, 0, 14).fut(dx, y0 + 21.3, dz, 3.5, .06, 6.6, ARDOISE, 2, 14);
  for (const a of [-1, 1]) for (const b of [-1, 1]) B.fut(dx + a * 7.4, y0 - 1, dz + b * 6.4, 1.9, 1.7, 14, PIERRE2, 0, 12).couronne(dx + a * 7.4, y0 + 13, dz + b * 6.4, 1.7, PIERRE, 7).fut(dx + a * 7.4, y0 + 13, dz + b * 6.4, 2.0, .05, 4.4, ARDOISE, 2, 12);
  B.boite(dx, y0 + 1.2, dz - 6.55, 3.2, 4.2, .3, BOIS, 1).boite(dx, y0 + 1.2, dz - 6.45, 4.2, 5.0, .3, PIERRE); for (let i = 0; i < 6; i++) B.boite(dx, y0 - 1 + i * .37, dz - 11.6 + i * .52, 6.4, .37, 1.4, PIERRE); for (const s of [-1, 1]) for (const [y, x] of [[5.6, 4.2], [13, 2.4]]) B.boite(dx + s * x, y0 + y, dz - (y > 10 ? 4.05 : 6.42), .7, 1.7, .12, [1, .66, .28], 4);
  // muraille arrière et maisons du bourg
  M.donjonMesh = maille(B); sc.add(M.donjonMesh); poser(dx, dz, 8.5); poser(dx - 6, dz + 3, 5); poser(dx + 6, dz + 3, 5);
  for (const [x, z] of T.filter((_, i) => i % 5 === 0)) etendard(sc, x, y0 + 18, z, 4.2, 1, 2.2);
  etendard(M.donjonMesh, dx, y0 + 27.4, dz, 5, 1, 3.4); for (const s of [-1, 1]) etendard(sc, s * 4.6, y0, 117, 6.5, 1, 1.9);
}

function tourDeCendre(sc, M) {
  let B = new Bati(); const y0 = 4, [x, z] = CENDRE.tour; const et = [[6.6, 5.6, 7], [5.2, 4.4, 8], [4.1, 3.2, 8], [3.0, 2.5, 7]]; let y = y0 - 1.5; et.forEach(([a, b, h], i) => { B.fut(x, y, z, a, b, h, i % 2 ? NOIR2 : NOIR, 0, 7, true, true); y += h; for (let k = 0; k < 7; k++) { const t = k / 7 * 6.283 + i * .4; B.repere(x + Math.sin(t) * b, y - .6, z + Math.cos(t) * b, t, .75).fut(0, 0, 0, .42, .02, 3.1 - i * .35, NOIR, 0, 4, false, true).fin(); if (k % 2) B.repere(x + Math.sin(t + .45) * (a + b) / 2 * .93, y - h * .55, z + Math.cos(t + .45) * (a + b) / 2 * .93, t + .45).boite(0, 0, 0, .55, 1.9, .3, FEU, 4).fin(); } });
  for (let k = 0; k < 5; k++) { const t = k / 5 * 6.283; B.repere(x + Math.sin(t) * 2.2, y - .3, z + Math.cos(t) * 2.2, t, .28).fut(0, 0, 0, .7, .03, 6.2, NOIR, 0, 5, false, true).fin(); } B.fut(x, y, z, 1.6, 1.2, .6, FEU, 4, 7); M.feu = [x, y + 1.5, z]; poser(x, z, 7); M.tourMesh = maille(B); sc.add(M.tourMesh); B = new Bati();
  const n = 58; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; if (Math.abs(((a + Math.PI) % (Math.PI * 2)) - Math.PI) < .33) continue; const px = CENDRE.x + Math.sin(a) * CENDRE.r, pz = CENDRE.z + Math.cos(a) * CENDRE.r, h = 3.6 + hasard() * 1.8; B.repere(px, y0 - 1.3, pz, a, .22 + hasard() * .12, (hasard() - .5) * .2).fut(0, 0, 0, .52, .36, h, [.10, .07, .05], 1, 6, false).fut(0, h, 0, .36, .02, 1.1, [.16, .12, .08], 1, 6, false).fin(); poser(px, pz, 1.9); }
  M.braseros = []; for (const [bx, bz] of [[-10, -84], [10, -84], [-8, -112], [8, -112]]) { B.fut(bx, y0 - .4, bz, .16, .16, 1.9, NOIR, 3, 5).fut(bx, y0 + 1.4, bz, .3, .8, .6, NOIR, 3, 8).fut(bx, y0 + 1.9, bz, .62, .2, .35, FEU, 4, 8); M.braseros.push([bx, y0 + 2.2, bz]); }
  sc.add(maille(B)); etendard(sc, -11.5, y0 - .5, -83, 6.5, 0, 2); etendard(sc, 11.5, y0 - .5, -83, 6.5, 0, 2);
  M.huttes = HUTTES.map(([hx, hz], i) => { const b = new Bati(); b.fut(0, 0, 0, 4.0, 3.5, 2.0, NOIR2, 0, 8, false, true).fut(0, 2.0, 0, 4.8, .5, 4.2, [.13, .085, .055], 2, 8, false, true); for (let k = 0; k < 8; k++) { const t = k / 8 * 6.283; b.repere(Math.sin(t) * 3.9, 0, Math.cos(t) * 3.9, t, -.22).fut(0, 0, 0, .18, .03, 7.0, [.20, .15, .11], 1, 5, false).fin(); } b.boite(0, 0, 3.7, 1.7, 1.9, .5, FEU, 4); const m = maille(b, hx, hauteur(hx, hz), hz, i === 0 ? .6 : i === 1 ? -.6 : .2); sc.add(m); poser(hx, hz, 4.2); return m; });
}

function moulins(sc, M) {
  M.moulins = MOULINS.map(([x, z], i) => { const B = new Bati(), y = hauteur(x, z); B.fut(0, 0, 0, 2.9, 2.1, 6.2, CREPI, 3, 14).fut(0, 6.2, 0, 2.6, .1, 2.5, [.36, .17, .10], 2, 14).boite(0, 0, 2.75, 1.2, 2, .4, BOIS, 1).boite(0, 3.6, 2.35, .7, .9, .3, [.9, .6, .25], 4); B.repere(6.2, 0, -1.5, .5).boite(0, 0, 0, 3.6, 2, 5, CREPI, 3).toit(0, 2, 0, 3.6, 2, 5, CHAUME, .5).fin(); for (let k = 0; k < 4; k++) B.boite(-4.5 + (k % 2) * 1.1, k > 1 ? .55 : 0, 2 + (k > 1 ? .2 : 0), .9, .55, .6, [.72, .62, .42], 3); const ry = i ? -2.4 : -.7, m = maille(B, x, y, z, ry); sc.add(m); poser(x, z, 3.4); poser(x + Math.cos(ry) * 6.2 - Math.sin(ry) * 1.5, z - Math.sin(ry) * 6.2 - Math.cos(ry) * 1.5, 2.6);
    const A = new Bati(); for (let k = 0; k < 4; k++) A.repere(0, 0, 0, 0, 0, k * Math.PI / 2).boite(0, 0, 0, .18, 5.2, .14, BOIS, 1).boite(.62, .9, .02, 1.15, 4.1, .05, [.86, .80, .66], 3).fin(); A.repere(0, 0, .1, 0, Math.PI / 2).fut(0, 0, 0, .32, .2, .4, BOIS, 1, 8).fin(); const a = maille(A, 0, 6.0, 2.75); m.add(a); const e = etendard(sc, x + (i ? -6 : 6), hauteur(x + (i ? -6 : 6), z + 5), z + 5, 6, 0, 2); return { mesh: m, ailes: a, etendard: e, x, z }; });
}
