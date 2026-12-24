// Chevaux et soldats : des centaines de personnages animés, dessinés en quelques appels.
// Chaque pose est rangée dans une petite texture ; la carte graphique plie les corps elle-même.
import * as THREE from '../lib/three.module.min.js';

export const temps = { value: 0 };

/* ---------- Outil commun : maillage articulé répété N fois ---------- */
const GLSL_OS = `
uniform highp sampler2D uOs;
attribute vec4 aOs, aPoids;
attribute vec4 iPos;   // x, y, z, cap
attribute vec4 iRot;   // tangage, roulis, échelle, éclat
attribute vec4 iAnim;  // image A, image B, mélange, hasard
attribute vec4 iVar;   // robe, élan, r, g/b
varying vec3 vRepos; flat varying vec4 vInst; varying float vEclat;
void lireOs(int f, int j, float w, inout vec4 a, inout vec4 b, inout vec4 c){
  a += w*texelFetch(uOs, ivec2(j*3, f), 0); b += w*texelFetch(uOs, ivec2(j*3+1, f), 0); c += w*texelFetch(uOs, ivec2(j*3+2, f), 0);
}
void osser(inout vec4 a, inout vec4 b, inout vec4 c){
  a = b = c = vec4(0.);
  float m = iAnim.z;
  for(int k=0;k<4;k++){ float w = aPoids[k]; if(w < .003) continue; int j = int(aOs[k]+.5);
    if(m < .995) lireOs(int(iAnim.x+.5), j, w*(1.-m), a, b, c);
    if(m > .005) lireOs(int(iAnim.y+.5), j, w*m, a, b, c); }
}
mat3 poseMonde(){
  float cy=cos(iPos.w), sy=sin(iPos.w), cx=cos(iRot.x), sx=sin(iRot.x), cz=cos(iRot.y), sz=sin(iRot.y);
  mat3 Y = mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy);
  mat3 X = mat3(1.,0.,0., 0.,cx,sx, 0.,-sx,cx);
  mat3 Z = mat3(cz,sz,0., -sz,cz,0., 0.,0.,1.);
  return Y*X*Z;
}`;
const GLSL_NORMALE = `
vec4 oA, oB, oC; osser(oA, oB, oC); mat3 mM = poseMonde();
vRepos = position; vInst = iVar; vEclat = iRot.w;
vec3 objectNormal = mM * vec3(dot(oA.xyz, normal), dot(oB.xyz, normal), dot(oC.xyz, normal));`;
const GLSL_POS = `
vec4 pR = vec4(position, 1.); PRE_POS
vec3 transformed = mM * (vec3(dot(oA, pR), dot(oB, pR), dot(oC, pR)) * iRot.z) + iPos.xyz;`;
const GLSL_POS_OMBRE = `
vec4 oA, oB, oC; osser(oA, oB, oC); mat3 mM = poseMonde(); vec4 pR = vec4(position, 1.);
vRepos = position; vInst = iVar; vEclat = 0.;
vec3 transformed = mM * (vec3(dot(oA, pR), dot(oB, pR), dot(oC, pR)) * iRot.z) + iPos.xyz;`;

function habiller(mat, os, { sommet = '', pos = null, ombre = null, fragDecl = '', frag = '', rug = '' } = {}) {
  mat.onBeforeCompile = s => {
    s.uniforms.uOs = { value: os }; s.uniforms.uT = temps;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uT;\n' + GLSL_OS + sommet)
      .replace('#include <beginnormal_vertex>', pos ? pos.normale : GLSL_NORMALE)
      .replace('#include <begin_vertex>', pos ? pos.place : GLSL_POS.replace('PRE_POS', ''));
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRepos; flat varying vec4 vInst; varying float vEclat;\n' + fragDecl)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + frag)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rug)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.42,.32,.20)*max(vEclat,0.);');
  };
  mat.customProgramCacheKey = () => frag + sommet + (pos ? 'p' : '') + rug;
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  d.onBeforeCompile = s => {
    s.uniforms.uOs = { value: os }; s.uniforms.uT = temps;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uT;\n' + GLSL_OS + sommet)
      .replace('#include <begin_vertex>', ombre || GLSL_POS_OMBRE);
  };
  d.customProgramCacheKey = () => 'ombre' + (ombre ? sommet : '');
  return [mat, d];
}

export class Troupe {
  constructor(geo, mats, max, scene, ombre = true) {
    const g = new THREE.InstancedBufferGeometry();
    g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    this.tab = {};
    for (const k of ['iPos', 'iRot', 'iAnim', 'iVar']) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); this.tab[k] = a;
    }
    this.max = max; this.n = 0; this.geo = g;
    this.mesh = new THREE.Mesh(g, mats[0]); this.mesh.customDepthMaterial = mats[1];
    this.mesh.frustumCulled = false; this.mesh.castShadow = ombre; this.mesh.receiveShadow = true; scene.add(this.mesh);
  }
  vider() { this.n = 0; }
  mettre(x, y, z, cap, tang, roul, ech, eclat, fa, fb, mel, has, v0, v1, v2, v3) {
    if (this.n >= this.max) return; const o = this.n++ * 4;
    let t = this.tab.iPos.array; t[o] = x; t[o + 1] = y; t[o + 2] = z; t[o + 3] = cap;
    t = this.tab.iRot.array; t[o] = tang; t[o + 1] = roul; t[o + 2] = ech; t[o + 3] = eclat;
    t = this.tab.iAnim.array; t[o] = fa; t[o + 1] = fb; t[o + 2] = mel; t[o + 3] = has;
    t = this.tab.iVar.array; t[o] = v0; t[o + 1] = v1; t[o + 2] = v2; t[o + 3] = v3;
  }
  envoyer() {
    this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0;
    for (const k in this.tab) { const a = this.tab[k]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; }
  }
}

function textureOs(data, os, images) {
  const t = new THREE.DataTexture(data, os * 3, images, THREE.RGBAFormat, THREE.FloatType);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}

/* ================= LES CHEVAUX ================= */
// Robes : sombre, clair, extrémités (crins des jambes), crinière
export const ROBES = [
  { nom: 'gris pommelé', s: [.05, .05, .055], c: [.72, .70, .68], p: [.035, .035, .04], k: [.62, .60, .56] },
  { nom: 'bai',          s: [.105, .032, .010], c: [.42, .150, .048], p: [.012, .010, .009], k: [.012, .010, .010] },
  { nom: 'alezan',       s: [.17, .050, .012], c: [.60, .215, .060], p: [.20, .065, .018], k: [.55, .27, .10] },
  { nom: 'noir',         s: [.010, .009, .010], c: [.075, .066, .070], p: [.008, .008, .009], k: [.010, .010, .012] },
  { nom: 'bai brun',     s: [.030, .013, .007], c: [.20, .080, .034], p: [.010, .008, .008], k: [.010, .009, .009] },
  { nom: 'blanc',        s: [.50, .48, .46], c: [.98, .95, .90], p: [.62, .59, .56], k: [1., .97, .90] },
  { nom: 'isabelle',     s: [.34, .17, .050], c: [.84, .56, .24], p: [.36, .19, .07], k: [.95, .86, .66] },
];
const tabGLSL = k => ROBES.map(r => `vec3(${r[k].map(v => v.toFixed(4)).join(',')})`).join(',');

const ROBE_DECL = `
const vec3 R_S[7] = vec3[7](${tabGLSL('s')}); const vec3 R_C[7] = vec3[7](${tabGLSL('c')}); const vec3 R_P[7] = vec3[7](${tabGLSL('p')});
float gCuir = 0., gDrap = 0., gOr = 0.;
float hh(float n){ return fract(sin(n*91.345)*47453.5453); }`;
const ROBE_FRAG = `{
  vec3 q = vRepos; float has = floor(vInst.w); int rb = int(vInst.x+.5);
  float L = dot(diffuseColor.rgb, vec3(.34)); float bruit = L;
  vec3 robe = mix(R_S[rb], R_C[rb], smoothstep(.02,.62,L));
  float jambe = (1.-smoothstep(.42,.80,q.y));
  float museau = smoothstep(1.33,1.45,q.z)*(1.-smoothstep(1.95,2.05,q.y));
  float oreille = smoothstep(2.20,2.27,q.y);
  robe = mix(robe, R_P[rb]*(.55+bruit*1.3), clamp(jambe*.96 + museau*.75 + oreille*.55, 0., 1.));
  // balzanes et liste blanches, au hasard
  float cote = step(0.,q.x)*2. + step(.2,q.z);
  if(rb != 5 && hh(has*7.+cote) > .62) robe = mix(robe, vec3(.78,.75,.70), 1.-smoothstep(.20,.26+.05*sin(q.z*60.),q.y));
  float ax = dot(q-vec3(0.,2.2,1.10), vec3(0.,-.78,.62));
  if(rb != 5 && hh(has*3.) > .5) robe = mix(robe, vec3(.80,.77,.72), smoothstep(.034,.022,abs(q.x))*smoothstep(1.10,1.16,q.z)*step(1.80,q.y)*step(.07,ax));
  robe = mix(robe, vec3(.10,.075,.05), 1.-smoothstep(.055,.07,q.y));   // sabots
  if(q.y>1.95 && q.z>1.1 && L<.035) robe = vec3(.01,.007,.006);        // oeil
  // tapis de selle brodé
  float bas = 1.03 + .10*smoothstep(.05,-.62,q.z);
  float dz = min(q.z+.70, .30-q.z), dy = q.y-bas; float dT = min(dz,dy);
  float dansTorse = step(abs(q.x),.4)*step(.86,q.y);
  float aa = max(fwidth(q.z)+fwidth(q.y), .004);
  { vec3 drap = vec3(vInst.z, floor(vInst.y)/255., fract(vInst.y)); float in_ = smoothstep(-aa*.5, aa*.5, dT)*dansTorse; gDrap = in_;
    vec3 et = drap*(.80+.35*smoothstep(.2,.6,L)); vec2 e = vec2(q.z+.46, q.y-1.24); float re = length(e);
    float ga = smoothstep(.012-aa,.012+aa,dT)*(1.-smoothstep(.052-aa,.052+aa,dT)); ga = max(ga, 1.-smoothstep(.012,.012+aa,abs(re-.085))); ga = max(ga, 1.-smoothstep(.034,.034+aa,re)); ga *= 1.-smoothstep(.05,.12,aa);
    robe = mix(robe, mix(et, vec3(.78,.50,.14), ga), in_); gOr = ga*in_; }
  // sangle, collier de chasse, bride
  float cuir = 0.;
  if(q.y < bas && q.y > .80 && abs(q.z-.13) < .035) cuir = 1.;
  if(q.z > .28 && q.y > 1.05 && q.y < 1.5 && abs(q.y-(1.33-.35*(q.z-.30))) < .026) cuir = 1.;
  if(q.y > 1.62 && q.z > .92){
    if(abs(ax-.40) < .013 || abs(ax-.10) < .012) cuir = 1.;
    float tr = dot(q-vec3(0.,2.2,1.10), vec3(0.,.62,.78)); if(ax>.08 && ax<.41 && abs(tr+.055) < .012) cuir = 1.;
  }
  if(cuir > 0.){ robe = vec3(.075,.030,.013); gCuir = 1.; }
  diffuseColor.rgb = robe;
}`;

export async function chargerCheval(suivi) {
  const base = new URL('../donnees/', import.meta.url);
  const [meta, bin] = await Promise.all([
    fetch(new URL('cheval.json', base)).then(r => r.json()),
    fetch(new URL('cheval.bin', base)).then(async r => {
      const lec = r.body.getReader(), bouts = []; let n = 0;
      for (;;) { const { done, value } = await lec.read(); if (done) break; bouts.push(value); n += value.length; suivi?.(Math.min(1, n / 372576)); }
      const u = new Uint8Array(n); let o = 0; for (const b of bouts) { u.set(b, o); o += b.length; } return u.buffer;
    }),
  ]);
  const T = { Int16Array, Int8Array, Uint16Array, Uint8Array };
  const lire = k => { const [o, n, c] = meta.table[k]; return new T[c](bin, o, n); };
  const tl = new THREE.TextureLoader(); const tex = (f, srgb) => new Promise((ok, ko) => tl.load(new URL(f, base).href, t => { t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; ok(t); }, undefined, ko));
  const [robe, relief] = await Promise.all([tex('robe.webp', true), tex('relief.webp', false)]);
  const n = meta.sommets, P = Float32Array.from(lire('pos'), v => v / 32767 * 3), U = Float32Array.from(lire('uv'), v => v / 65535 * 2);
  const at = { position: new THREE.BufferAttribute(P, 3), uv: new THREE.BufferAttribute(U, 2), aOs: new THREE.BufferAttribute(Float32Array.from(lire('jo')), 4), aPoids: new THREE.BufferAttribute(Float32Array.from(lire('we'), v => v / 255), 4) };
  const nb = lire('nor'), N = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) N[i * 3 + k] = nb[i * 4 + k] / 127; at.normal = new THREE.BufferAttribute(N, 3);
  const geos = [0, 1, 2].map(l => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(lire('idx' + l).slice(), 1)); return g; });
  const H = lire('os'), F = new Float32Array(H.length); for (let i = 0; i < H.length; i++) F[i] = THREE.DataUtils.fromHalfFloat(H[i]);
  const os = textureOs(F, meta.os, meta.images);
  const fab = (nm) => habiller(new THREE.MeshStandardMaterial({ map: robe, normalMap: nm ? relief : null, normalScale: new THREE.Vector2(1.15, 1.15), roughness: .52, metalness: 0 }), os, {
    fragDecl: ROBE_DECL, frag: ROBE_FRAG, rug: 'roughnessFactor = gOr>.5 ? .38 : gDrap>.5 ? .92 : gCuir>0. ? .5 : roughnessFactor;',
  });
  return { meta, geos, mats: [fab(true), fab(true), fab(false)], crins: crins(P, at, os, meta), clips: meta.clips, assise: meta.assise };
}

/* Crinière et queue : mèches effilées, soulevées par la vitesse */
function crins(P, at, os, meta) {
  const J = at.aOs.array, W = at.aPoids.array, n = P.length / 3;
  const pos = [], jo = [], we = [], a = [], b = [], nor = [], idx = [];
  const proche = (x, y, z) => { let m = 9, mi = 0; for (let i = 0; i < n; i++) { const d = (P[i * 3] - x) ** 2 + (P[i * 3 + 1] - y) ** 2 + (P[i * 3 + 2] - z) ** 2; if (d < m) { m = d; mi = i; } } return mi; };
  const crete = z => { let m = -9; for (let i = 0; i < n; i++) if (Math.abs(P[i * 3 + 2] - z) < .05 && Math.abs(P[i * 3]) < .045 && P[i * 3 + 1] > m) m = P[i * 3 + 1]; return m; };
  let g = 7; const h = () => (g = (g * 16807) % 2147483647) / 2147483647;
  const meche = (x, y, z, type, cote, L, l, seg) => {
    const v = proche(x, y, z), d = pos.length / 3, r = h();
    for (let s = 0; s <= seg; s++) for (let k = 0; k < 2; k++) {
      const t = s / seg; pos.push(x, y, z); for (let q = 0; q < 4; q++) { jo.push(J[v * 4 + q]); we.push(W[v * 4 + q]); }
      a.push(t, k * 2 - 1, L, l * Math.pow(1 - t, .55) * (type ? 1 : .55 + 1.1 * Math.sin(Math.min(1, t * 1.6) * 1.9))); b.push(type, cote, r, h() * 0); nor.push(cote * .6, .8, 0);
    }
    for (let s = 0; s < seg; s++) { const i = d + s * 2; idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
  };
  for (let i = 0; i < 20; i++) meche((h() - .5) * .07, 1.44 + (h() - .5) * .05, -.80 + (h() - .5) * .04, 0, (h() - .5) * 2, .80 + h() * .32, .045, 8);
  for (let i = 0; i < 34; i++) { const t = i / 33, z = .40 + t * .70, y = crete(z) - .012; for (const c of [1, -1]) meche(c * .012, y, z, 1, c * (.75 + h() * .5), .20 + .13 * Math.sin(t * 2.6) + h() * .07, .034, 4); }
  for (let i = 0; i < 6; i++) meche((h() - .5) * .05, crete(1.13) - .01, 1.14, 2, (h() - .5) * 2, .22 + h() * .08, .026, 4);
  const G = new THREE.BufferGeometry(); G.setIndex(idx);
  G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  G.setAttribute('aOs', new THREE.Float32BufferAttribute(jo, 4)); G.setAttribute('aPoids', new THREE.Float32BufferAttribute(we, 4));
  G.setAttribute('aA', new THREE.Float32BufferAttribute(a, 4)); G.setAttribute('aB', new THREE.Float32BufferAttribute(b, 4));
  const sommet = `
attribute vec4 aA, aB; varying float vT, vR;
vec3 crin(out vec3 nn){
  vec4 a,b,c; osser(a,b,c); vec4 p = vec4(position,1.); vec3 r = vec3(dot(a,p),dot(b,p),dot(c,p));
  float e = clamp(iRot.w < -.5 ? 0. : fract(iVar.w), 0., 1.), t = aA.x, L = aA.z, ph = iAnim.w*40. + aB.z*6., c0 = aB.y; vec3 A, B, l;
  float w = uT*(4.+7.*e);
  if(aB.x < .5){ A = mix(vec3(c0*.10,.02,-.62), vec3(c0*.20,.34,-.92), e); B = mix(vec3(c0*.04,-.92,.40), vec3(c0*.16,-.30,-.10), e); l = vec3(.8,.35*c0,.2); }
  else if(aB.x < 1.5){ A = mix(vec3(c0*.62,.12,-.02), vec3(c0*.42,.62,-.72), e); B = mix(vec3(-c0*.10,-1.05,-.02), vec3(c0*.10,-.42,-.62), e); l = vec3(0.,.25,1.); }
  else { A = mix(vec3(c0*.25,.10,.55), vec3(c0*.35,.50,-.30), e); B = mix(vec3(0.,-1.05,.10), vec3(0.,-.30,-.40), e); l = vec3(1.,0.,.1); }
  vec3 o = L*(A*t + B*t*t);
  float amp = t*t*L*(.10+.24*e);
  o += amp*vec3(sin(w*.8-t*3.+ph), .8*sin(w-t*4.2+ph*1.7), .25*sin(w*.6+ph));
  nn = normalize(vec3(aB.y*.7, .9, -.2) + .35*(A+2.*B*t));
  return r + o + normalize(l)*aA.y*aA.w*(1.+.5*aB.z);
}`;
  const pos_ = {
    normale: `mat3 mM = poseMonde(); vec3 nC; vec3 pC = crin(nC); vRepos = position; vInst = iVar; vEclat = 0.; vT = aA.x; vR = aB.z; vec3 objectNormal = mM*nC;`,
    place: `vec3 transformed = mM*(pC*iRot.z) + iPos.xyz;`,
  };
  const mats = habiller(new THREE.MeshStandardMaterial({ roughness: .5, side: THREE.DoubleSide }), os, {
    sommet, pos: pos_, ombre: `mat3 mM = poseMonde(); vec3 nC; vec3 pC = crin(nC); vRepos = position; vInst = iVar; vEclat = 0.; vT = 0.; vR = 0.; vec3 transformed = mM*(pC*iRot.z) + iPos.xyz;`,
    fragDecl: `varying float vT, vR; const vec3 R_K[7] = vec3[7](${tabGLSL('k')});`,
    frag: `diffuseColor.rgb = R_K[int(vInst.x+.5)]*(.62+.55*vR)*(.75+.45*vT);`,
  });
  return { geo: G, mats };
}

/* ================= LES SOLDATS ================= */
// Armures, visages et armes viennent d'un même atlas ; la zone « étoffe » prend la couleur de l'armée.
// style : éclat du métal, clarté des étoffes et cuirs, teinte froide du métal, usure
const STYLES = {
  epee: [2.1, 1.05, 1, 0], lance: [2.0, 1, 1, 0], arc: [1.6, 1, 1, 0], cavalier: [2.35, 1, 1, 0], ysoline: [2.1, 1.25, 0, 0],
  pillard: [.55, .30, 0, 1], piquier: [.50, .42, 0, 1], archerNoir: [.6, .34, 0, 1], colosse: [.42, .30, 0, 1],
};
export async function chargerSoldats(suivi) {
  const base = new URL('../donnees/', import.meta.url); const tl = new THREE.TextureLoader();
  const tex = (f, srgb) => new Promise((ok, ko) => tl.load(new URL(f, base).href, t => { t.flipY = false; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; ok(t); }, undefined, ko));
  const [meta, bin, map, mat, rel, emb] = await Promise.all([
    fetch(new URL('soldats.json', base)).then(r => r.json()),
    fetch(new URL('soldats.bin', base)).then(async r => { const lec = r.body.getReader(), bouts = []; let n = 0; for (;;) { const { done, value } = await lec.read(); if (done) break; bouts.push(value); n += value.length; suivi?.(Math.min(1, n / 2.6e6)); } const u = new Uint8Array(n); let o = 0; for (const b of bouts) { u.set(b, o); o += b.length; } return u.buffer; }),
    tex('soldats-couleur.webp', true), tex('soldats-matiere.webp'), tex('soldats-relief.webp'), tex('embleme.png'),
  ]);
  const Ty = { Int16Array, Int8Array, Uint16Array, Uint8Array }, lire = k => { const [o, n, c] = meta.table[k]; return new Ty[c](bin, o, n); };
  const os = {}; for (const r of ['h', 'f']) { const h = lire('os_' + r), F = new Float32Array(h.length); for (let i = 0; i < h.length; i++) F[i] = THREE.DataUtils.fromHalfFloat(h[i]); os[r] = textureOs(F, meta.os, meta.rigs[r].images); }
  const geos = {}, mats = {}, clips = {};
  for (const n in meta.types) {
    const T = meta.types[n], P = lire(n + '_p'), p = new Float32Array(T.sommets * 3); for (let i = 0; i < T.sommets; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = P[i * 4 + k] / 32767 * 3.2;
    const at = { position: new THREE.BufferAttribute(p, 3), normal: new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(lire(n + '_n'), 4), 3, 0, true), uv: new THREE.BufferAttribute(lire(n + '_u'), 2, true), aOs: new THREE.BufferAttribute(lire(n + '_j'), 4), aPoids: new THREE.BufferAttribute(lire(n + '_w'), 4, true) };
    geos[n] = [0, 1, 2].map(l => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(lire(n + '_i' + l), 1)); return g; });
    const sty = { value: new THREE.Vector4(...STYLES[n]) }; const m = new THREE.MeshStandardMaterial({ map, normalMap: rel, roughnessMap: mat, metalnessMap: mat, roughness: 1, metalness: 1, envMapIntensity: STYLES[n][3] ? 1.5 : 2.6 });
    const paire = habiller(m, os[T.rig], {
      fragDecl: 'uniform vec4 uSty; float gM = 0.; float hs(float n){ return fract(sin(n*91.345)*47453.5453); }',
      frag: `{ vec4 ma = texture2D(roughnessMap, vRoughnessMapUv); vec3 eq = vec3(vInst.z, floor(vInst.y)/255., fract(vInst.y)); float has = floor(vInst.w); vec3 c = diffuseColor.rgb; float L = dot(c, vec3(.3,.5,.2)); float me = smoothstep(.35,.75,ma.b); gM = me;
 vec3 acier = mix(c, vec3(L)*vec3(.96,1.,1.06), uSty.z)*uSty.x; vec3 etoffe = c*uSty.y*(.86+.28*hs(has)); vec3 x = mix(etoffe, acier, me); x = mix(x, eq*(L*2.75)*(.85+.3*hs(has+3.)), smoothstep(.25,.7,ma.r));
 if(uSty.w > .5){ float ro = sin(vRepos.x*41.+has)*sin(vRepos.y*37.)*sin(vRepos.z*43.+has); x = mix(x, x*vec3(1.35,.72,.45), me*smoothstep(.05,.45,ro)*.8); }
 diffuseColor.rgb = x; }`,
      rug: 'roughnessFactor = clamp(roughnessFactor*(uSty.w > .5 ? 1.15 : mix(1.,.82,gM)), .22, 1.);',
    });
    const ob = paire[0].onBeforeCompile; paire[0].onBeforeCompile = (s, r) => { ob(s, r); s.uniforms.uSty = sty; }; mats[n] = paire; clips[n] = meta.rigs[T.rig].clips;
  }
  return { geos, mats, clips, pas: meta.pas, capes: { h: cape(os.h, emb), f: cape(os.f, emb) }, rig: n => meta.types[n].rig };
}

/* Capes : un drap accroché aux épaules, qui tombe, ondule et s'envole avec la vitesse.
   iVar.x choisit la coupe : 0 garde, 1 cavalier, 2 Ysoline, 3 pèlerine d'archer, 4 haillon, 5 colosse */
function cape(os, emb) {
  const nu = 8, nv = 9, p = [], c = [], n = [], jo = [], we = [], id = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv; p.push(u * .185, 1.515 - .035 * u * u, -.165 + .085 * u * u); c.push(u, v); n.push(0, 0, -1); jo.push(3, 0, 0, 0); we.push(1, 0, 0, 0); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; id.push(a, a + 1, b, a + 1, b + 1, b); }
  const G = new THREE.BufferGeometry(); G.setIndex(id); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('aC', new THREE.Float32BufferAttribute(c, 2)); G.setAttribute('aOs', new THREE.Float32BufferAttribute(jo, 4)); G.setAttribute('aPoids', new THREE.Float32BufferAttribute(we, 4));
  const sommet = `
attribute vec2 aC; varying vec2 vC; varying float vOmb;
const float C_L[6] = float[6](1.08, 1.12, 1.28, .62, .70, 1.10); const float C_E[6] = float[6](.13, .22, .26, .15, .10, .16); const float C_M[6] = float[6](0.,1.,1.,0.,0.,0.); const float C_Z[6] = float[6](.205,.205,.175,.180,.190,.215);
vec3 drap(vec4 a, vec4 b, vec4 c, float u, float v){
  int k = int(iVar.x+.5); float L = C_L[k], e = clamp(fract(iVar.w), 0., 1.), mo = C_M[k], ph = iAnim.w*40.; float el = mo > .5 ? smoothstep(.12,.75,e) : smoothstep(.10,.55,e)*.62;
  vec4 p = vec4(u*(k == 5 ? .26 : .19), 1.525-.045*u*u, -C_Z[k]+.11*u*u, 1.); vec3 P = vec3(dot(a,p),dot(b,p),dot(c,p)); vec3 bas = -vec3(a.y,b.y,c.y), dos = -vec3(a.z,b.z,c.z);
  vec3 A = mix(vec3(u*C_E[k], -1., -.15), vec3(u*C_E[k]*.8, -.30, -1.), el), B = mix(vec3(0.,0.,-.05), vec3(0.,-.34,.10), el);
  float couche = smoothstep(.72,.25,-bas.y); A = mix(A, bas+dos*.06+vec3(u*.12,0.,0.), couche); B *= 1.-couche;
  vec3 o = L*(A*v + B*v*v); float w = uT*(2.2+6.5*el);
  float pli = sin(u*8.5+ph)*.030+sin(u*15.+ph*2.)*.012; o += dos*(-pli)*v*(1.+el);
  o.y += v*v*L*(.05+.10*el)*sin(w-v*4.4+ph)*el; o.z += v*v*L*.035*sin(w*.8-v*3.+ph); o.x += v*v*L*(.03+.07*el)*sin(w*.66-v*2.6+ph*1.7);
  vec3 q = P + o;
  if(mo > .5){ float lim = .955-.10*abs(u)*abs(u)-.05*v; float d = lim-q.y; if(d > -.06){ float s = d < .06 ? (d+.06)*(d+.06)/.24 : d; q.y += s; q.z -= s*.92; } }
  q.y = max(q.y, .03+.02*sin(u*6.+v*9.)); return q; }
vec3 poserDrap(out vec3 nn){ vec4 a,b,c; osser(a,b,c); float e = .04; vec3 q = drap(a,b,c,aC.x,aC.y); vec3 du = drap(a,b,c,aC.x+e,aC.y)-q, dv = drap(a,b,c,aC.x,aC.y+e)-q; nn = normalize(cross(du,dv)+vec3(0.,1e-5,0.)); vC = aC; return q*iRot.z; }`;
  const pos = { normale: 'mat3 mM = poseMonde(); vec3 nC; vec3 pC = poserDrap(nC); vRepos = position; vInst = iVar; vEclat = 0.; vec3 objectNormal = mM*nC;', place: 'vec3 transformed = mM*pC + iPos.xyz;' };
  const mats = habiller(new THREE.MeshStandardMaterial({ roughness: .88, side: THREE.DoubleSide, alphaMap: null }), os, {
    sommet, pos, ombre: 'mat3 mM = poseMonde(); vec3 nC; vec3 pC = poserDrap(nC); vRepos = position; vInst = iVar; vEclat = 0.; vec3 transformed = mM*pC + iPos.xyz;',
    fragDecl: 'varying vec2 vC; uniform sampler2D uEmb; float gB = 0.; float hc(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float nc(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hc(i),hc(i+vec2(1,0)),f.x),mix(hc(i+vec2(0,1)),hc(i+vec2(1,1)),f.x),f.y); }',
    frag: `{ int k = int(vInst.x+.5); vec3 eq = vec3(vInst.z, floor(vInst.y)/255., fract(vInst.y)); vec2 q = vC; float aa = max(fwidth(q.x), .004), av = max(fwidth(q.y), .003); float tr = .90+.10*sin(q.x*260.)*sin(q.y*300.)*(1.-smoothstep(.004,.02,aa));
 float usu = .80+.35*nc(q*vec2(5.,7.)+floor(vInst.w)); vec3 c = eq*tr*usu*1.15;
 if(k == 4 || k == 5){ float bo = .90-.22*nc(vec2(q.x*7.+floor(vInst.w),1.))-.10*nc(vec2(q.x*19.,4.)); if(q.y > bo || (q.y > .45 && nc(q*vec2(6.,8.)+floor(vInst.w)*3.) > .83)) discard; c = mix(c*.55, vec3(.035,.028,.025), .45+.35*nc(q*9.)); }
 else { float bx = 1.-abs(q.x), by = 1.-q.y; float g = max(1.-smoothstep(.09-aa,.09+aa,bx), 1.-smoothstep(.05-av,.05+av,by)); float g2 = max((1.-smoothstep(.015,.015+aa,abs(bx-.15))), (1.-smoothstep(.007,.007+av,abs(by-.085)))*step(.09,bx)); g = max(g, g2*step(.05,by)*step(.09,bx)); if(k == 3) g *= .6; gB = g; c = mix(c, k == 2 ? vec3(.55,.33,.08) : vec3(.62,.40,.12), g*.92);
  if(k == 1 || k == 2 || k == 0){ vec2 e = vec2(-(q.x)*.95+.5, (q.y-(k == 0 ? .30 : .24))/(k == 2 ? .40 : .46)); float cr = cos(.48), sr = sin(.48); e = mat2(cr,-sr,sr,cr)*(e-.5)+.5; if(all(greaterThan(e, vec2(.02))) && all(lessThan(e, vec2(.98)))){ float m = texture2D(uEmb, e).a; c = mix(c, k == 2 ? vec3(.55,.33,.08) : vec3(.80,.74,.60), m*.92); } } }
 if(!gl_FrontFacing) c *= .55; diffuseColor.rgb = c; }`,
    rug: 'roughnessFactor = mix(.9, .5, gB);',
  });
  const ob = mats[0].onBeforeCompile; mats[0].onBeforeCompile = (s, r) => { ob(s, r); s.uniforms.uEmb = { value: emb }; };
  return { geo: G, mats };
}
