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
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.9,.75,.5)*max(vEclat,0.);');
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
// Os : 0 bassin 1 torse 2 tête 3 bras G 4 avant-bras G 5 bras D 6 avant-bras D 7 cuisse G 8 mollet G 9 cuisse D 10 mollet D 11 cape 12 bas de cape 13 arme 14 bouclier
const PIV = [[0, .95, 0], [0, 1.0, 0], [0, 1.50, 0], [.20, 1.44, 0], [.23, 1.17, 0], [-.20, 1.44, 0], [-.23, 1.17, 0], [.10, .93, 0], [.105, .50, .01], [-.10, .93, 0], [-.105, .50, .01], [0, 1.46, -.12], [0, 1.0, -.17], [-.24, .92, .04], [.26, 1.04, .06]];
const PAR = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9, 1, 11, 6, 4];
const NOS = 15;

function poses() {
  const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, clips = {}, out = []; let f = 0;
  const li = (a, b, t) => a + (b - a) * t, dx = (t, a, b) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mW = Array.from({ length: NOS }, () => new THREE.Matrix4()), e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), u = new THREE.Vector3(1, 1, 1), m = new THREE.Matrix4();
  const clip = (nom, n, boucle, fn) => {
    clips[nom] = { start: f, n, loop: boucle };
    for (let i = 0; i < n; i++, f++) {
      const t = boucle ? i / n : i / (n - 1), o = fn(t) || {}, r = o.r || [0, 0, 0];
      for (let j = 0; j < NOS; j++) {
        const a = o[j] || [0, 0, 0]; e.set(a[0], a[1], a[2], j ? 'XYZ' : 'YXZ'); q.setFromEuler(e); const p = PAR[j];
        if (p < 0) v.set(PIV[j][0] + r[0], PIV[j][1] + r[1], PIV[j][2] + r[2]); else v.set(PIV[j][0] - PIV[p][0], PIV[j][1] - PIV[p][1], PIV[j][2] - PIV[p][2]);
        mW[j].compose(v, q, u); if (p >= 0) mW[j].premultiply(mW[p]);
        const E = m.copy(mW[j]).multiply(new THREE.Matrix4().makeTranslation(-PIV[j][0], -PIV[j][1], -PIV[j][2])).elements;
        out.push(E[0], E[4], E[8], E[12], E[1], E[5], E[9], E[13], E[2], E[6], E[10], E[14]);
      }
    }
  };
  // rot X négative = vers l'avant pour les bras et les cuisses
  const garde = { 3: [-.35, 0, .12], 4: [-1.15, 0, 0], 14: [.0, 0, 0] };
  clip('repos', 24, 1, t => { const s = S(t * TAU) * .02; return { r: [0, s * .3, 0], 1: [s, 0, 0], 2: [-s, S(t * TAU) * .12, 0], ...garde, 5: [-.25 + s, 0, -.10], 6: [-1.05, 0, 0], 13: [1.28, 0, 0], 7: [-.04, 0, .05], 9: [.06, 0, -.05], 11: [.05 + s, 0, 0], 12: [.04, 0, 0] }; });
  const pas = (t, A, G, B, inc, cy) => { const a = t * TAU, s = S(a), c = C(a); return { r: [0, -.02 - cy * Math.abs(s) + cy, 0], 0: [inc, s * .10, 0], 1: [inc * .4, -s * .18, 0], 2: [-inc * 1.2, 0, 0], 7: [-s * A - inc, 0, 0], 8: [Math.max(.08, G * (.5 - .5 * C(a + 2.4))), 0, 0], 9: [s * A - inc, 0, 0], 10: [Math.max(.08, G * (.5 - .5 * C(a + 2.4 + Math.PI))), 0, 0], 3: [s * B * .4 - .35, 0, .12], 4: [-1.2, 0, 0], 5: [-s * B - .15, 0, -.10], 6: [-1.1, 0, 0], 13: [1.15, 0, 0], 11: [.25 + inc + c * c * .08, 0, 0], 12: [.12 + s * s * .15, 0, 0] }; };
  clip('marche', 20, 1, t => pas(t, .42, .65, .25, .04, .03));
  clip('course', 18, 1, t => pas(t, .85, 1.55, .60, .20, .07));
  clip('piquesBasses', 20, 1, t => { const s = S(t * TAU) * .03; return { r: [0, -.10, 0], 0: [.05, -.35, 0], 1: [.12 + s, .15, 0], 2: [-.1, .25, 0], 7: [-.55, 0, .08], 8: [.55, 0, 0], 9: [.35, 0, -.10], 10: [.30, 0, 0], 3: [-.75, 0, .1], 4: [-.75, 0, 0], 5: [.10 + s, 0, -.12], 6: [-1.35, 0, 0], 13: [-.20, .15, 0], 11: [.05, 0, 0] }; });
  clip('taille', 16, 0, t => { const a = dx(t, 0, .38), b = dx(t, .38, .60), c = dx(t, .68, 1), k = (1 - c); return { r: [0, -.05 * b * k, .12 * b * k], 0: [.10 * b * k, (.5 * a - 1.0 * b) * k, 0], 1: [(-.12 * a + .42 * b) * k, (.3 * a - .7 * b) * k, 0], 3: [-.45, 0, .2], 4: [-1.2, 0, 0], 5: [li(-.25, -2.75, a) + 2.15 * b + c * .35 * 1, 0, -.15 - .35 * a * k], 6: [li(-1.05, -1.0, a) + .75 * b * k, 0, 0], 13: [li(1.28, .35, a) + li(0, .9, b) * k + c * .55, 0, 0], 7: [-.35 * b * k, 0, .05], 8: [.35 * b * k, 0, 0], 9: [.30 * b * k, 0, -.05], 11: [.2 + .3 * b * k, 0, 0] }; });
  clip('estoc', 16, 0, t => { const a = dx(t, 0, .35), b = dx(t, .35, .52), c = dx(t, .62, 1), k = 1 - c; return { r: [0, -.10, (-.08 * a + .30 * b) * k], 0: [.05, -.35 + .25 * b * k, 0], 1: [.12 + .22 * b * k, .15, 0], 2: [-.1, .2, 0], 7: [-.55 - .30 * b * k, 0, .08], 8: [.55, 0, 0], 9: [.35 + .2 * b * k, 0, -.10], 10: [.3, 0, 0], 3: [-.75 - .5 * b * k, 0, .1], 4: [-.75 + .4 * b * k, 0, 0], 5: [.10 + (.45 * a - 1.15 * b) * k, 0, -.12], 6: [-1.35 + (-.2 * a + .95 * b) * k, 0, 0], 13: [-.20 - (.25 * a + .05 * b) * k + .25 * b * k, .15, 0], 11: [.1, 0, 0] }; });
  clip('tir', 24, 0, t => { const a = dx(t, .05, .35), b = dx(t, .62, .66), c = dx(t, .75, 1), k = a * (1 - c); return { 0: [0, -.9 * k, 0], 1: [-.10 * k, -.35 * k, 0], 2: [0, 1.15 * k, 0], 3: [li(-.35, -1.75, k), 0, li(.12, 1.0, k)], 4: [li(-1.15, -.05, k), 0, 0], 5: [li(-.25, -1.55, k), 0, li(-.1, -.2, k)], 6: [li(-1.05, -2.35 + 1.0 * b, k), li(0, .9, k) * 1, 0], 13: [1.28, 0, 0], 7: [-.18 * k, 0, .1], 9: [.18 * k, 0, -.1] }; });
  clip('mortAvant', 22, 0, t => { const a = dx(t, 0, .45), b = dx(t, .3, .8); return { r: [0, -.45 * a - .38 * b, .15 * a + .35 * b], 0: [.25 * a + 1.25 * b, .3 * b, 0], 1: [.4 * a - .25 * b, 0, 0], 2: [.5 * a - .6 * b, .5 * b, 0], 7: [-1.1 * a + 1.0 * b, 0, .15], 8: [1.9 * a - 1.6 * b, 0, 0], 9: [-.6 * a + .5 * b, 0, -.2], 10: [1.7 * a - 1.3 * b, 0, 0], 3: [-.6 - 1.4 * b, 0, .6 * b], 4: [-.8 * (1 - b), 0, 0], 5: [-.4 - 1.9 * b, 0, -.5 * b], 6: [-.6 * (1 - b), 0, 0], 13: [.5, 0, 0] }; });
  clip('mortDos', 22, 0, t => { const a = dx(t, 0, .75); return { r: [0, -.80 * a, -.45 * a], 0: [-1.50 * a, .2 * a, 0], 1: [-.25 * a * (1 - a) * 4, 0, 0], 2: [-.3 * a, .6 * a, 0], 7: [-.9 * S(a * 3), 0, .25 * a], 8: [.9 * S(a * 2.8), 0, 0], 9: [-.5 * S(a * 3), 0, -.2 * a], 10: [.6 * S(a * 2.8), 0, 0], 3: [-.4 * (1 - a) - .2, 0, 1.2 * a], 4: [-.9 * (1 - a) - .2, 0, 0], 5: [-.5 * (1 - a), 0, -1.4 * a], 6: [-.7 * (1 - a) - .15, 0, 0], 13: [.9, 0, 0] }; });
  clip('vol', 16, 1, t => { const a = t * TAU; return { 1: [S(a) * .3, 0, 0], 2: [-.4, S(a) * .4, 0], 3: [-1.6 + S(a) * .9, 0, .9], 4: [-.5, 0, 0], 5: [-1.4 - S(a) * .9, 0, -.9], 6: [-.6, 0, 0], 7: [-.6 + S(a) * .6, 0, .3], 8: [.8 + S(a + 1) * .5, 0, 0], 9: [-.4 - S(a) * .6, 0, -.3], 10: [.9, 0, 0], 11: [.8, 0, 0], 13: [.6, 0, 0] }; });
  clip('cri', 24, 1, t => { const s = Math.abs(S(t * Math.PI * 2)); return { r: [0, .02 * s, 0], 1: [-.12, 0, 0], 2: [-.25, 0, 0], 3: [-.6, 0, .3], 4: [-1.1, 0, 0], 5: [-2.6 - .25 * s, 0, -.2], 6: [-.35 + .25 * s, 0, 0], 13: [.15, 0, 0], 7: [-.05, 0, .12], 9: [.05, 0, -.12] }; });
  // en selle : cuisses ouvertes, mollets repliés
  const assis = { 7: [-1.12, 0, .52], 8: [1.10, 0, -.18], 9: [-1.12, 0, -.52], 10: [1.10, 0, .18] };
  clip('selleRepos', 24, 1, t => { const s = S(t * TAU) * .02; return { ...assis, 1: [.03 + s, 0, 0], 2: [-s, S(t * TAU) * .15, 0], 3: [-.55, 0, .16], 4: [-1.0, 0, 0], 5: [-.35, 0, -.22], 6: [-.95, 0, 0], 13: [1.22, 0, 0], 11: [.16, 0, 0], 12: [.05, 0, 0] }; });
  clip('selleGalop', 20, 1, t => { const s = S(t * TAU); return { ...assis, 1: [.30 + s * .07, 0, 0], 2: [-.24 - s * .06, 0, 0], 3: [-.85 + s * .06, 0, .16], 4: [-.80, 0, 0], 5: [-.45, 0, -.25], 6: [-1.0, 0, 0], 13: [.98, 0, 0], 11: [.95 + s * .12, 0, 0], 12: [.25 + C(t * TAU) * .30, 0, 0] }; });
  clip('selleCharge', 20, 1, t => { const s = S(t * TAU); return { ...assis, 1: [.46 + s * .06, .12, 0], 2: [-.38 - s * .05, 0, 0], 3: [-.95 + s * .06, 0, .20], 4: [-.75, 0, 0], 5: [.05, 0, -.28], 6: [-1.30, 0, 0], 13: [-.36 - s * .03, .06, 0], 11: [1.05 + s * .14, 0, 0], 12: [.25 + C(t * TAU) * .32, 0, 0] }; });
  clip('selleFrappe', 16, 0, t => { const a = dx(t, 0, .35), b = dx(t, .35, .58), c = dx(t, .68, 1), k = 1 - c; return { ...assis, 1: [.25 + .25 * b * k, -.45 * b * k + .2 * a * k, -.22 * b * k], 2: [-.2, -.3 * b * k, 0], 3: [-.8, 0, .16], 4: [-.8, 0, 0], 5: [li(-.45, -2.7, a) + 2.4 * b - .15 * c, 0, -.3 - .5 * a * k], 6: [li(-1, -.9, a) + .75 * b * k, 0, 0], 13: [li(.98, .3, a) + .7 * b * k + .68 * c, 0, 0], 11: [.8, 0, 0], 12: [.3, 0, 0] }; });
  clip('selleCor', 24, 0, t => { const k = dx(t, 0, .25) * (1 - dx(t, .8, 1)); return { ...assis, 1: [-.10 * k, 0, 0], 2: [-.45 * k, 0, 0], 3: [-.55, 0, .16], 4: [-1, 0, 0], 5: [li(-.35, -2.85, k), 0, -.25], 6: [li(-.95, -.12, k), 0, 0], 13: [li(1.22, .1, k), 0, 0], 11: [.35, 0, 0], 12: [.15, 0, 0] }; });
  return { data: new Float32Array(out), clips, images: f };
}

class Forge { // assemble tubes, plaques et coques en un seul maillage
  constructor() { this.p = []; this.n = []; this.c = []; this.o = []; this.m = []; this.i = []; }
  s(p, n, c, o, m) { this.p.push(...p); this.n.push(...n); this.c.push(...c); this.o.push(o, 0, 0, 0); this.m.push(...m); return this.p.length / 3 - 1; }
  // coque elliptique : sections [y, rx, rz, z?]
  coque(sec, os, col, mat, seg = 8, x = 0, haut = true, dents = 0) {
    const d = this.p.length / 3, f = typeof os === 'function' ? os : () => os, fc = typeof col === 'function' ? col : () => col;
    sec.forEach(([y, rx, rz, z = 0], k) => { const a = sec[Math.max(0, k - 1)], b = sec[Math.min(sec.length - 1, k + 1)], pen = ((a[1] - b[1]) / ((b[0] - a[0]) || 1e-3));
      for (let j = 0; j <= seg; j++) { const t = j / seg * Math.PI * 2, X = Math.sin(t), Z = Math.cos(t), nn = Math.hypot(X / (rx || .01) * .1, pen, Z / (rz || .01) * .1) || 1; const yy = y - (dents && k === 0 ? (j % 2) * dents : 0);
        this.s([x + X * rx, yy, z + Z * rz], [X, Math.max(-1.5, Math.min(1.5, pen)), Z].map(q => q / Math.hypot(1, Math.max(-1.5, Math.min(1.5, pen)))), fc(y, t), f(y, t), mat); } });
    for (let k = 0; k < sec.length - 1; k++) for (let j = 0; j < seg; j++) { const a = d + k * (seg + 1) + j, b = a + seg + 1; const up = sec[k + 1][0] >= sec[k][0]; up ? this.i.push(a, a + 1, b, a + 1, b + 1, b) : this.i.push(a, b, a + 1, a + 1, b, b + 1); }
    if (haut) { const L = sec[sec.length - 1], c = this.s([x, L[0], L[3] || 0], [0, 1, 0], fc(L[0], 0), f(L[0], 0), mat), a = d + (sec.length - 1) * (seg + 1); for (let j = 0; j < seg; j++) this.i.push(a + j, a + j + 1, c); }
    return this;
  }
  tube(a, b, ra, rb, os, col, mat, seg = 6) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), D = B.clone().sub(A).normalize(), U = Math.abs(D.y) > .9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), X = new THREE.Vector3().crossVectors(U, D).normalize(), Y = new THREE.Vector3().crossVectors(D, X), d = this.p.length / 3;
    for (const [P, r, s] of [[A, ra, 0], [B, rb, 1]]) for (let j = 0; j <= seg; j++) { const t = j / seg * Math.PI * 2, nx = X.clone().multiplyScalar(Math.cos(t)).addScaledVector(Y, Math.sin(t)); this.s(P.clone().addScaledVector(nx, r).toArray(), nx.toArray(), col, os, mat); }
    for (let j = 0; j < seg; j++) { const p = d + j, q = p + seg + 1; this.i.push(p, p + 1, q, p + 1, q + 1, q); }
    if (rb > .012) { const c = this.s(B.toArray(), D.toArray(), col, os, mat); for (let j = 0; j < seg; j++) this.i.push(d + seg + 1 + j, d + seg + 2 + j, c); }
    return this;
  }
  boule(c, r, os, col, mat, ech = [1, 1, 1], seg = 7, an = 5) {
    const d = this.p.length / 3;
    for (let k = 0; k <= an; k++) for (let j = 0; j <= seg; j++) { const a = k / an * Math.PI, t = j / seg * Math.PI * 2, n = [Math.sin(a) * Math.sin(t), -Math.cos(a), Math.sin(a) * Math.cos(t)]; this.s([c[0] + n[0] * r * ech[0], c[1] + n[1] * r * ech[1], c[2] + n[2] * r * ech[2]], n, col, os, mat); }
    for (let k = 0; k < an; k++) for (let j = 0; j < seg; j++) { const a = d + k * (seg + 1) + j, b = a + seg + 1; this.i.push(a, a + 1, b, a + 1, b + 1, b); } return this;
  }
  plaque(pts, ep, os, col, mat, axe = 2) { // polygone plat épais, pts en [u,v]
    for (const s of [1, -1]) { const d = this.p.length / 3, n = [0, 0, 0]; n[axe] = s; let cu = 0, cv = 0; pts.forEach(p => { cu += p[0] / pts.length; cv += p[1] / pts.length; });
      const V = (u, v, e) => axe === 2 ? [u, v, (pts.z || 0) + e] : [(pts.x || 0) + e, v, u];
      this.s(V(cu, cv, s * ep), n, col, os, mat); pts.forEach(p => this.s(V(p[0], p[1], s * ep * .3), n, col, os, mat));
      for (let j = 0; j < pts.length; j++) { const a = d + 1 + j, b = d + 1 + (j + 1) % pts.length; s > 0 ? this.i.push(d, a, b) : this.i.push(d, b, a); } } return this;
  }
  fin() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aOs', new THREE.Float32BufferAttribute(this.o, 4)); const w = new Float32Array(this.o.length); for (let i = 0; i < w.length; i += 4) w[i] = 1; g.setAttribute('aPoids', new THREE.BufferAttribute(w, 4));
    g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.m, 3)); g.setIndex(this.i); return g;
  }
}

// matières : [métal, étoffe d'équipe, braise]
const TIS = [0, 0, 0], MET = [1, 0, 0], EQP = [0, 1, 0], BRA = [0, 0, 1];
function soldat(o) {
  const F = new Forge(), k = o.masse || 1, peau = o.peau || [.50, .30, .20], maille = o.maille || [.30, .31, .34], cuir = o.cuir || [.12, .065, .035], acier = o.acier || [.62, .63, .66], or = [.85, .55, .16], bl = [1, 1, 1];
  // jambes et bottes
  for (const s of [1, -1]) { const c = s > 0 ? 7 : 9, m = c + 1, x = .10 * s;
    F.tube([x, .95, 0], [x * 1.05, .50, .01], .092 * k, .066 * k, c, o.chausses || [.10, .08, .07], TIS); F.boule([x * 1.05, .50, .012], .068 * k, m, o.chausses || [.10, .08, .07], TIS, [1, 1, 1], 6, 4);
    F.tube([x * 1.05, .50, .01], [x * 1.05, .08, -.01], .064 * k, .045 * k, m, cuir, TIS); F.boule([x * 1.05, .045, .05], .058 * k, m, cuir, TIS, [.85, .75, 1.8], 6, 4); }
  // jupe de haubert, torse
  const tu = o.tunique !== false;
  F.coque([[.62, .235 * k, .20 * k], [.80, .205 * k, .165 * k], [1.02, .165 * k, .125 * k]], 0, tu ? bl : (o.toile || maille), tu ? EQP : TIS, 10, 0, false, o.dents || .02);
  F.coque([[.96, .165 * k, .125 * k], [1.12, .180 * k, .135 * k], [1.32, .215 * k, .150 * k], [1.44, .205 * k, .125 * k], [1.51, .085 * k, .075 * k]], 1, (y, t) => y > 1.36 || Math.abs(Math.sin(t)) > .8 ? maille : tu ? bl : (o.toile || maille), o.plastron ? MET : tu ? EQP : TIS, 10);
  if (tu) F.coque([[1.0, .172 * k, .133 * k], [1.045, .172 * k, .133 * k]], 1, cuir, TIS, 10, 0, false);
  // bras
  for (const s of [1, -1]) { const b = s > 0 ? 3 : 5, a = b + 1; F.boule([.205 * s, 1.435, 0], .085 * k, b, o.epaule || maille, o.epaule ? MET : TIS, [1.05, .85, 1]); F.tube([.205 * s, 1.43, 0], [.23 * s, 1.17, 0], .062 * k, .050 * k, b, maille, TIS); F.boule([.23 * s, 1.17, 0], .052 * k, a, maille, TIS, [1, 1, 1], 6, 4); F.tube([.23 * s, 1.17, 0], [.235 * s, .945, .03], .052 * k, .040 * k, a, o.bracier || cuir, TIS); F.boule([.24 * s, .915, .035], .045 * k, a, o.gant || peau, TIS, [1, 1.1, 1], 6, 4); }
  // tête
  F.boule([0, 1.635, .012], .105, 2, peau, TIS, [.86, 1.12, .98], 8, 6);
  if (o.casque === 'nasal') { F.coque([[1.44, .15, .135], [1.54, .118, .118], [1.64, .118, .125, -.012]], 2, maille, TIS, 9, 0, false); F.coque([[1.645, .122, .132], [1.70, .118, .128], [1.77, .085, .092], [1.835, .012, .012]], 2, acier, MET, 9); F.tube([0, 1.70, .128], [0, 1.585, .135], .014, .012, 2, acier, MET, 4); F.coque([[1.64, .127, .138], [1.665, .127, .138]], 2, or, MET, 9, 0, false); }
  if (o.casque === 'panache') { F.coque([[1.44, .15, .135], [1.54, .118, .118], [1.64, .118, .125, -.012]], 2, maille, TIS, 9, 0, false); F.coque([[1.60, .128, .134], [1.70, .122, .132], [1.78, .085, .095], [1.845, .014, .014]], 2, o.acier || acier, MET, 10); F.tube([0, 1.72, .13], [0, 1.56, .145], .018, .014, 2, or, MET, 4); for (const s of [1, -1]) F.plaque(Object.assign([[.05, 1.66], [.115, 1.62], [.10, 1.53], [.045, 1.50]], { x: s * .118 }), .012, 2, or, MET, 0); for (let i = 0; i < 7; i++) { const a = i / 6; F.tube([0, 1.85 - a * .02, .02 - a * .06], [0, 1.99 - a * .24, -.06 - a * .24], .022, .004, 2, bl, EQP, 4); } }
  if (o.casque === 'capuche') { F.coque([[1.45, .165, .150], [1.56, .130, .135, -.01], [1.66, .128, .135, -.02], [1.75, .095, .105, -.035], [1.80, .02, .02, -.06]], 2, bl, EQP, 9); F.boule([0, 1.625, .055], .088, 2, peau, TIS, [.85, 1.05, .8], 7, 5); }
  if (o.casque === 'cornes') { F.coque([[1.52, .125, .13], [1.62, .135, .140], [1.72, .115, .125], [1.80, .03, .03]], 2, acier, MET, 8, 0, true, .06); for (const s of [1, -1]) { F.tube([.10 * s, 1.70, 0], [.22 * s, 1.76, .02], .034, .024, 2, [.20, .17, .13], TIS, 5); F.tube([.22 * s, 1.76, .02], [.27 * s, 1.93, .06], .024, .003, 2, [.24, .20, .15], TIS, 5); } for (const s of [1, -1]) F.boule([.04 * s, 1.645, .125], .017, 2, [1, .30, .05], BRA, [1.4, .7, .6], 5, 3); }
  if (o.casque === 'pointe') { F.coque([[1.50, .130, .135], [1.62, .132, .138], [1.73, .095, .10], [1.98, .006, .006]], 2, acier, MET, 7, 0, true, .05); for (const s of [1, -1]) F.boule([.04 * s, 1.635, .128], .016, 2, [1, .30, .05], BRA, [1.5, .6, .6], 5, 3); }
  if (o.casque === 'brute') { F.boule([0, 1.62, .06], .10, 2, peau, TIS, [1.1, .9, 1.1], 7, 5); F.coque([[1.62, .118, .12], [1.70, .10, .11], [1.76, .03, .03]], 2, acier, MET, 7); for (const s of [1, -1]) { F.boule([.042 * s, 1.655, .150], .016, 2, [1, .35, .05], BRA, [1.3, .8, .7], 5, 3); F.tube([.045 * s, 1.56, .15], [.06 * s, 1.63, .19], .016, .003, 2, [.6, .55, .42], TIS, 4); } }
  if (o.casque === 'couronne') { // Ysoline : cheveux au vent, diadème
    F.coque([[1.48, .10, .09], [1.60, .112, .112, -.015], [1.70, .115, .120, -.015], [1.77, .07, .08, -.02]], 2, [.15, .055, .020], TIS, 10); F.boule([0, 1.625, .045], .092, 2, peau, TIS, [.84, 1.08, .78], 8, 6); F.coque([[1.70, .121, .126, -.01], [1.725, .121, .126, -.01]], 2, or, MET, 9, 0, false); F.tube([0, 1.72, .115], [0, 1.80, .115], .016, .003, 2, or, MET, 4); }
  if (o.cheveux) for (let i = 0; i < 13; i++) { const a = (i / 12 - .5); F.tube([a * .17, 1.68, -.09], [a * .26, 1.42, -.17], .032, .030, 2, [.17 + a * .04, .06 + a * .02, .02], TIS, 4); F.tube([a * .26, 1.42, -.17], [a * .34, 1.12 + Math.abs(a) * .15, -.21], .030, .004, 11, [.24, .09, .03], TIS, 4); }
  // cape
  if (o.cape) { const L = o.cape, c = 7, r = 7, d = F.p.length / 3; for (let j = 0; j <= r; j++) for (let i = 0; i <= c; i++) { const u = i / c - .5, v = j / r, y = 1.475 - v * L, l = .19 + v * .16, pli = Math.sin(i * 2.2) * .018 * v; F.s([u * 2 * l, y, -.115 - Math.cos(u * 3) * .035 - v * .07 + pli], [u * .5, .1, -1], bl, y > 1.0 ? 11 : 12, EQP); } for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) { const a = d + j * (c + 1) + i, b = a + c + 1; F.i.push(a, a + 1, b, a + 1, b + 1, b); } }
  // armes : tenues main droite (os 13), dressées le long de +Z avant rotation
  const X = -.24, Y = .915, Z = .04;
  if (o.arme === 'epee') { F.tube([X, Y, Z - .10], [X, Y, Z + .06], .016, .016, 13, cuir, TIS, 5); F.tube([X - .10, Y, Z + .07], [X + .10, Y, Z + .07], .014, .014, 13, or, MET, 4); F.plaque(Object.assign([[Z + .08, Y - .030], [Z + .80, Y - .020], [Z + .92, Y], [Z + .80, Y + .020], [Z + .08, Y + .030]], { x: X }), .008, 13, [.80, .82, .86], MET, 0); F.boule([X, Y, Z - .12], .024, 13, or, MET, [1, 1, 1], 5, 3); }
  if (o.arme === 'couperet') { F.tube([X, Y, Z - .12], [X, Y, Z + .10], .018, .018, 13, cuir, TIS, 5); F.plaque(Object.assign([[Z + .08, Y - .02], [Z + .20, Y - .06], [Z + .62, Y - .10], [Z + .78, Y - .02], [Z + .60, Y + .035], [Z + .30, Y + .05], [Z + .08, Y + .03]], { x: X }), .010, 13, [.26, .25, .26], MET, 0); }
  if (o.arme === 'lance' || o.arme === 'pique') { const L = o.arme === 'pique' ? 3.1 : 2.15, A = o.arme === 'pique' ? .9 : .85, bois = o.arme === 'pique' ? [.07, .05, .04] : [.28, .17, .08]; F.tube([X, Y, Z - A], [X, Y, Z + L - A], .018, .015, 13, bois, TIS, 5); F.plaque(Object.assign([[Z + L - A, Y - .015], [Z + L - A + .09, Y - .050], [Z + L - A + .36, Y], [Z + L - A + .09, Y + .050], [Z + L - A, Y + .015]], { x: X }), .012, 13, acier, MET, 0); if (o.fanion) { const z = Z + L - A - .05; F.plaque(Object.assign([[z, Y + .02], [z - .02, Y + .36], [z - .16, Y + .24], [z - .30, Y + .34], [z - .32, Y + .02]], { x: X }), .003, 13, bl, EQP, 0); } }
  if (o.arme === 'massue') { F.tube([X, Y, Z - .25], [X, Y, Z + .55], .028, .060, 13, [.12, .08, .05], TIS, 6); F.boule([X, Y, Z + .66], .13, 13, [.14, .13, .13], MET, [1, 1, 1.35], 7, 5); for (let i = 0; i < 9; i++) { const a = i * 2.4, h = (i % 3 - 1) * .10; F.tube([X + Math.cos(a) * .10, Y + Math.sin(a) * .10, Z + .66 + h], [X + Math.cos(a) * .21, Y + Math.sin(a) * .21, Z + .66 + h * 1.3], .025, .003, 13, [.35, .33, .32], MET, 4); } }
  if (o.arc) { const bx = .24, by = .915, bz = .04; let p0 = null; for (let i = 0; i <= 8; i++) { const t = i / 4 - 1, p = [bx, by + .20 * t * t, bz + t * .68]; if (p0) F.tube(p0, p, .016, .016, 4, [.22, .12, .05], TIS, 4); p0 = p; } F.tube([bx, by + .20, bz - .68], [bx, by + .20, bz + .68], .005, .005, 4, [.8, .78, .7], TIS, 3); F.tube([-.08, 1.05, -.17], [.12, 1.52, -.19], .055, .062, 1, cuir, TIS, 6); for (let i = 0; i < 5; i++) F.tube([.10 + (i - 2) * .018, 1.48, -.19 + (i % 2) * .02], [.155 + (i - 2) * .018, 1.62, -.195 + (i % 2) * .02], .006, .012, 1, [.85, .82, .74], TIS, 3); }
  // bouclier sur l'avant-bras gauche
  if (o.bouclier) { const b = o.bouclier, x = .315, cy = 1.02, cz = .05, d = F.p.length / 3, an = 5, sg = 14; for (let r = 0; r <= an; r++) for (let j = 0; j <= sg; j++) { const t = j / sg * Math.PI * 2, R = r / an; let u = Math.sin(t) * R, v = Math.cos(t) * R; if (b === 'ecu') { u *= .27; v *= v < 0 ? .56 : .34; if (v < 0) u *= 1 - Math.pow(-v / .56, 1.6) * .75; } else if (b === 'rond') { u *= .30; v *= .30; } else { u *= .25 * (1 + .12 * Math.sin(t * 5)); v *= .40 * (1 + .10 * Math.cos(t * 4)); } const bomb = .075 * (1 - R * R); const bord = r === an, emb = b !== 'brut' && (r === 1 || r === 0 || (Math.abs(u) < .03 && r > 1 && !bord)); F.s([x + bomb, cy + v, cz + u], [.9, v * .9, u * 1.1], bord ? (b === 'brut' ? [.2, .19, .19] : or) : emb ? or : b === 'brut' ? [.13, .09, .07] : bl, 14, bord || emb ? MET : b === 'brut' ? TIS : EQP); } for (let r = 0; r < an; r++) for (let j = 0; j < sg; j++) { const a = d + r * (sg + 1) + j, c = a + sg + 1; F.i.push(a, c, a + 1, a + 1, c, c + 1); } }
  return F.fin();
}

export function creerSoldats() {
  const P = poses(), os = textureOs(P.data, NOS, P.images);
  const mats = habiller(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, side: THREE.DoubleSide }), os, {
    sommet: 'attribute vec3 aMat; varying vec3 vMat;',
    pos: { normale: GLSL_NORMALE + 'vMat = aMat;', place: GLSL_POS.replace('PRE_POS', '') },
    fragDecl: 'varying vec3 vMat;',
    frag: 'if(vMat.y > .5) diffuseColor.rgb *= vec3(vInst.z, floor(vInst.y)/255., fract(vInst.y)); diffuseColor.rgb *= .86 + .28*fract(floor(vInst.w)*.173);',
    rug: 'roughnessFactor = mix(.88, .34, vMat.x);',
  });
  const oc = mats[0].onBeforeCompile; mats[0].onBeforeCompile = (s, r) => { oc(s, r); s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vMat.x*.78;').replace('totalEmissiveRadiance += vec3(.9', 'totalEmissiveRadiance += vMat.z*vec3(2.4,.55,.06); totalEmissiveRadiance += vec3(.9'); };
  const ob = mats[1].onBeforeCompile; mats[1].onBeforeCompile = (s, r) => { ob(s, r); s.vertexShader = s.vertexShader.replace('vEclat = 0.;', 'vEclat = 0.; vMat = aMat;'); };
  const noir = { peau: [.13, .12, .115], maille: [.075, .070, .072], cuir: [.05, .035, .028], acier: [.20, .19, .20], toile: [.07, .05, .045], chausses: [.05, .04, .04], gant: [.10, .09, .09] };
  const G = {
    epee: soldat({ casque: 'nasal', arme: 'epee', bouclier: 'ecu' }),
    lance: soldat({ casque: 'nasal', arme: 'lance', bouclier: 'rond', epaule: [.55, .56, .6] }),
    arc: soldat({ casque: 'capuche', arc: true, maille: [.17, .11, .06], cape: .55 }),
    cavalier: soldat({ casque: 'panache', arme: 'lance', bouclier: 'rond', cape: .95, epaule: [.6, .61, .65], fanion: true }),
    ysoline: soldat({ casque: 'couronne', cheveux: true, arme: 'epee', cape: 1.15, epaule: [.88, .60, .20], plastron: true, maille: [.72, .73, .78], bracier: [.55, .36, .12], peau: [.62, .40, .29], tunique: true }),
    pillard: soldat({ ...noir, casque: 'cornes', arme: 'couperet', bouclier: 'brut', dents: .10, masse: 1.10 }),
    piquier: soldat({ ...noir, casque: 'pointe', arme: 'pique', dents: .08, epaule: [.22, .21, .22], masse: 1.05 }),
    archerNoir: soldat({ ...noir, casque: 'capuche', arc: true, dents: .10 }),
    colosse: soldat({ ...noir, peau: [.19, .175, .155], maille: [.17, .155, .14], casque: 'brute', arme: 'massue', masse: 1.75, dents: .14, tunique: true }),
  };
  return { geos: G, mats, clips: P.clips };
}
