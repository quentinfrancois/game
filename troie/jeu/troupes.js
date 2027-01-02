// Chevaux et soldats : des centaines de personnages animés, dessinés en quelques appels.
// Chaque pose est rangée dans une petite texture ; la carte graphique plie les corps elle-même.
import { Os, preparerChutes } from './chutes.js'; import { ancrer } from './foulee.js'; import * as THREE from '../lib/three.module.min.js';
import { forger } from './escrime.js'; import { RENE } from './cavalier.js'; import { GESTES_G } from './gestesgeants.js'; import { GESTES_S } from './gestesservants.js'; import { GESTES_F, GESTES_FH } from './gestesfetes.js'; import { fiche, prendre } from './donnees.js'; import { chargerChevelures } from './chevelure.js'; import { NYMPHES } from './chapitre.js'; import { alleger, matLoin } from './loin.js'; import './brume.js'; import { ombrer } from './ombres.js'; import { texEcu, texCape, couleursFanion, uHabits, DECL_HABITS, LIRE_HABITS } from './fanion.js'; import { CHAIR, DECL, VENT } from './chairs.js'; import { FIGURE, PEAU, RELIEF_PEAU, TETE_HEROS, RELIEF_HEROS, DECL_HEROS, GRAIN, BANDES, ENCOLURE, LUSTRE, SATIN, VENT_FIGURE, TOMBER, TOMBE, pendre, HOMME, vetir, PROJ, PROJ_DECL, PROJECTEURS } from './figures.js'; import { PARLER, PARLER_HEROS, DECL_PARLER, expressions } from './paroles.js'; import { TOURNER, PLACER_TETE, NUQUE } from './regards.js'; import { vent } from './vent.js'; import { uni } from './nature.js'; import { chargerTetes, gestesDe, COLS, teteDe, matiereTete, poserTete, VISAGES, DECL_TETE, POSER, POSER_NYMPHE, VIVRE_MECHES, RELIEF_TETE, VIVRE } from './tetes.js';

export const temps = { value: 0 };

/* ---------- Outil commun : maillage articulé répété N fois ---------- */
const GLSL_OS = `
uniform highp sampler2D uOs;
attribute vec4 aOs, aPoids;
attribute vec4 iPos;   // x, y, z, cap
attribute vec4 iRot;   // tangage, roulis, échelle, éclat
attribute vec4 iAnim;  // image A, image B, mélange, hasard
attribute vec4 iVar;   // robe, élan, r, g/b
attribute vec4 iSou;   // étoffes et crins : phase de l'onde, élan lissé, balancement, rebond
varying vec3 vRepos; flat varying vec4 vInst; varying float vEclat;
void lireOs(float f, int j, float w, inout vec4 a, inout vec4 b, inout vec4 c){
  vec2 t = 1./vec2(textureSize(uOs, 0)); vec2 q = vec2(float(j*3)+.5, f+.5)*t; // entre deux lignes, le filtrage donne la pose intermédiaire
  a += w*textureLod(uOs, q, 0.); b += w*textureLod(uOs, q+vec2(t.x,0.), 0.); c += w*textureLod(uOs, q+vec2(2.*t.x,0.), 0.);
}
void osser(inout vec4 a, inout vec4 b, inout vec4 c){
  a = b = c = vec4(0.);
  float m = iAnim.z;
#ifdef JAMBES
  // le bassin et les jambes tournent vers le chemin, le buste garde son cap : on marche de côté sans glisser
  if(iVar.x != 0.){ for(int k=0;k<4;k++){ float w = aPoids[k]; if(w < .003) continue; int j = int(aOs[k]+.5); vec4 u = vec4(0.), v = u, s = u;
    if(m < .995) lireOs(iAnim.x, j, w*(1.-m), u, v, s); if(m > .005) lireOs(iAnim.y, j, w*m, u, v, s);
    float t = iVar.x*(j > 13 && j < 22 ? 1. : j == 0 ? .8 : j == 1 ? .4 : j == 2 ? .12 : 0.), co = cos(t), si = sin(t); a += co*u+si*s; b += v; c += co*s-si*u; } return; }
#endif
  for(int k=0;k<4;k++){ float w = aPoids[k]; if(w < .003) continue; int j = int(aOs[k]+.5);
    if(m < .995) lireOs(iAnim.x, j, w*(1.-m), a, b, c);
    if(m > .005) lireOs(iAnim.y, j, w*m, a, b, c); }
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
// un porteur de torche (hasard au-dessus de 1) a rangé son arme : ses sommets se replient dans la main (torches.js)
const RANGEE = 'if(iAnim.w > 1. && int(aOs.x+.5) == 22) pR = vec4(0., 0., 0., 1.);';
const GLSL_POS = `
vec4 pR = vec4(position, 1.); PRE_POS
${RANGEE}
vec3 transformed = mM * (vec3(dot(oA, pR), dot(oB, pR), dot(oC, pR)) * iRot.z) + iPos.xyz;`;
const GLSL_POS_OMBRE = `
vec4 oA, oB, oC; osser(oA, oB, oC); mat3 mM = poseMonde(); vec4 pR = vec4(position, 1.);
vRepos = position; vInst = iVar; vEclat = 0.;
${RANGEE}
vec3 transformed = mM * (vec3(dot(oA, pR), dot(oB, pR), dot(oC, pR)) * iRot.z) + iPos.xyz;`;

// le vent passe sur la plaine par nappes : tous les hommes d'un même endroit le prennent en même temps
const NAPPES = `
uniform vec4 uAirV; // le vent commun : direction pliée par la force, force, pli
float nappe(vec2 p){ float f = uAirV.z; return smoothstep(.10,1.05, .62*sin(uT*.62+p.x*.050+p.y*.032)+.50*sin(uT*.27-p.x*.021+p.y*.055)+.5*(f-1.))*min(1.3,.5+.5*f); }
vec2 ventDe(){ float c = cos(iPos.w), s = sin(iPos.w); vec2 W = uAirV.xy/uAirV.w; return vec2(W.x*c-W.y*s, W.x*s+W.y*c); }`;
/* Tuniques et ptéryges : l'étoffe pend à la ceinture comme un balancier. iSou = phase, élan, balancement de côté, balancement en long.
   Elle s'évase et claque en courant, traîne quand l'homme part, revient quand il s'arrête, et ne rentre jamais dans les jambes. */
const JUPE = (robe, neuf) => `{ vec2 zu = uv*2048.; if(iSou.x != 0. && pR.y < 1.02 && ${neuf ? 'aVie.w > 5.5' : robe ? '(zu.x > 512. && zu.x < 1024. && zu.y > 1024. && zu.y < 1536. || zu.x > 1024. && zu.x < 1536. && zu.y > 512. && zu.y < 1536.)' : 'zu.x > 1024. && zu.x < 1536. && zu.y > 512. && zu.y < 1536.'}){
 float L = 1.02-pR.y, k = smoothstep(.02,.16,L), w = iSou.x, ph = iAnim.w*40., g = nappe(iPos.xz), A = min(iSou.y*1.25+.66*g, 1.5)${neuf ? '*.58' : ''}; vec2 r = pR.xz+vec2(0.,.02); float R = max(length(r), .06); vec2 d = r/R, t = vec2(d.y,-d.x); float an = atan(d.x,d.y), dos = .5-.5*d.y;
 float f1 = an*4.+ph-w, f2 = an*7.+ph*2.-w*1.7, am = min(L,.42)*k*(.06+.32*A), ev = am*(.66+.38*sin(f1)+.26*sin(f2))+min(L,.5)*k*A*(.27*dos+.10*(1.-dos)), de = am*(1.52*cos(f1)+1.82*cos(f2));
 vec2 q = (iSou.zw+ventDe()*g*(.16+.09*sin(uT*3.1+ph)))*min(L,.55)*k; float re = dot(q,d); if(re < 0.) q -= d*re*.96; pR.xz += d*ev+q; pR.y += dot(q,q)/max(2.*L,.1)+k*A*(.040*dos*L/.35+.018*sin(w*2.));
 float co = dot(nR.xz,d) < 0. ? -1. : 1.; nR.xz -= t*(de/R)*co*.8; nR.y -= co*(ev+dot(q,d))/max(L,.12)*.7; nR = normalize(nR); }
 // la cuisse s'amincit un peu sous l'étoffe : elle ne la perce plus en courant
 else if(iSou.x != 0. && pR.y > .58 && pR.y < 1. && abs(pR.x) < .24 && ${neuf ? 'aTete.x > .1 && aTete.x < .2' : '(zu.x < 1024. && zu.y < 1024. || zu.x < 512. && zu.y >= 1024. && zu.y < 1536.)'}){ float c = pR.x < 0. ? -.095 : .095; pR.xz = mix(pR.xz, vec2(c,-.01), .17*smoothstep(.58,.74,pR.y)*smoothstep(.02,.05,abs(pR.x))); } }`;
// Le bronze poli : il prend l'éclat du soleil, le ciel en haut, la terre sombre en bas. Sans ce partage, il restait un brun uni
const BRONZE = `if(metalnessFactor > .02){ float ry = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix).y; reflectedLight.directSpecular *= 1.+1.2*metalnessFactor; reflectedLight.indirectSpecular *= mix(vec3(1.), mix(vec3(.50,.40,.30), vec3(1.75,1.68,1.55), smoothstep(-.18,.42,ry)), metalnessFactor); }`;
export function habiller(mat, os, { sommet = '', pos = null, ombre = null, fragDecl = '', frag = '', rug = '', jambes = false } = {}) {
  const JB = jambes ? '\n#define JAMBES\n' : '';
  mat.onBeforeCompile = s => {
    s.uniforms.uOs = { value: os }; s.uniforms.uT = temps; s.uniforms.uAirV = vent.U.uAirV; Object.assign(s.uniforms, uHabits, RENE, PROJ, TOMBE); s.uniforms.uLune = uni.nuit;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uT;\n' + JB + GLSL_OS + NAPPES + sommet)
      .replace('#include <beginnormal_vertex>', pos ? pos.normale : GLSL_NORMALE)
      .replace('#include <begin_vertex>', pos ? pos.place : GLSL_POS.replace('PRE_POS', ''));
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRepos; flat varying vec4 vInst; varying float vEclat; uniform float uLune; float gMi = 0., fond_ = 1.;\n' + PROJ_DECL + fragDecl)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + frag)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rug)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + PROJECTEURS(mat.isMeshStandardMaterial) + 'totalEmissiveRadiance *= mix(.22, 1., fond_); if(gMi > 0.) totalEmissiveRadiance += gMi*uLune*max(diffuseColor.rgb*.28/(1.+1.2*max(diffuseColor.r, diffuseColor.g)), vec3(.024,.031,.045)); /* la nuit, la lune prend sur les étoffes de la cité : de très haut, on sait encore qui est à soi */ totalEmissiveRadiance += vec3(.42,.32,.20)*max(vEclat,0.); if(vEclat < 0.) totalEmissiveRadiance += vec3(1.25,.76,.22)*pow(1.-abs(dot(normalize(normal), normalize(vViewPosition))), 2.4)*-vEclat;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + (mat.isMeshStandardMaterial ? BRONZE : '')); ombrer(s, null, true);
  };
  mat.customProgramCacheKey = () => frag + sommet + (pos ? 'p' + pos.place.length + '/' + pos.normale.length : '') + rug + JB;
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  d.onBeforeCompile = s => {
    s.uniforms.uOs = { value: os }; s.uniforms.uT = temps; s.uniforms.uAirV = vent.U.uAirV; Object.assign(s.uniforms, RENE, TOMBE);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uT;\n' + JB + GLSL_OS + NAPPES + sommet)
      .replace('#include <begin_vertex>', ombre || GLSL_POS_OMBRE);
  };
  d.customProgramCacheKey = () => 'ombre' + JB + (ombre ? sommet + ombre.length : '');
  return [mat, d];
}

export class Troupe {
  constructor(geo, mats, max, scene, ombre = true, souple = false) {
    const g = new THREE.InstancedBufferGeometry();
    g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    this.pas = souple === 2 ? 28 : souple ? 20 : 16; this.max = max; this.n = this.nV = this.o = 0; this.geo = g; this.loger();
    this.mesh = new THREE.Mesh(g, mats[0]); this.mesh.customDepthMaterial = mats[1];
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.mesh.castShadow = ombre; this.mesh.receiveShadow = true; scene.add(this.mesh);
  }
  // tout ce qui change d'un homme à l'autre tient dans un seul tampon : un seul envoi par image et par troupe
  loger() {
    const T = new Float32Array(this.max * this.pas); if (this.t) T.set(this.t); this.t = T; const b = this.tampon = new THREE.InstancedInterleavedBuffer(T, this.pas, 1); b.setUsage(THREE.DynamicDrawUsage);
    for (const [i, k] of ['iPos', 'iRot', 'iAnim', 'iVar', 'iSou', 'iReg', 'iExp'].entries()) if (i * 4 < this.pas) this.geo.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4)); this.geo._maxInstanceCount = undefined;
  }
  vider() { this.n = this.o = 0; }
  // une plus grosse armée que prévu : on fait de la place, personne ne disparaît
  agrandir() { this.max *= 2; this.loger(); }
  mettre(x, y, z, cap, tang, roul, ech, eclat, fa, fb, mel, has, v0, v1, v2, v3, s, r) {
    if (this.n >= this.max) this.agrandir(); const o = this.n++ * this.pas, t = this.t; poser(t, o, x, y, z, cap, tang, roul, ech, eclat, fa, fb, mel, has, v0, v1, v2, v3); if (this.pas > 16) { const q = o + 16; if (s) { t[q] = s[0]; t[q + 1] = s[1]; t[q + 2] = s[2]; t[q + 3] = s[3]; } else t[q] = t[q + 1] = t[q + 2] = t[q + 3] = 0; if (this.pas > 20) { if (r) for (let i = 0; i < 8; i++) t[q + 4 + i] = r[i]; else t.fill(0, q + 4, q + 12); } }
  }
  // une ombre sans corps : l'homme est dessiné ailleurs, plus finement, mais c'est ce corps léger qui porte son ombre
  ombre(x, y, z, cap, tang, roul, ech, eclat, fa, fb, mel, has, v0, v1, v2, v3) {
    if (!this.tO) { this.tO = new Float32Array(this.max * 16); this.mesh.onBeforeRender = () => { this.geo.instanceCount = this.nV; }; this.mesh.onBeforeShadow = () => { this.geo.instanceCount = this.n; }; }
    if ((this.o + 1) * 16 > this.tO.length) { const T = new Float32Array(this.tO.length * 2); T.set(this.tO); this.tO = T; } poser(this.tO, this.o++ * 16, x, y, z, cap, tang, roul, ech, eclat, fa, fb, mel, has, v0, v1, v2, v3);
  }
  envoyer() {
    this.nV = this.n; if (this.o) { while (this.n + this.o > this.max) this.agrandir(); this.t.set(this.tO.subarray(0, this.o * 16), this.n * 16); this.n += this.o; }
    this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0 && !this.cache; if (!this.n) return; const b = this.tampon; b.clearUpdateRanges(); b.addUpdateRange(0, this.n * this.pas); b.needsUpdate = true;
  }
}
function poser(t, o, x, y, z, cap, tang, roul, ech, eclat, fa, fb, mel, has, v0, v1, v2, v3) { t[o] = x; t[o + 1] = y; t[o + 2] = z; t[o + 3] = cap; t[o + 4] = tang; t[o + 5] = roul; t[o + 6] = ech; t[o + 7] = eclat; t[o + 8] = fa; t[o + 9] = fb; t[o + 10] = mel; t[o + 11] = has; t[o + 12] = v0; t[o + 13] = v1; t[o + 14] = v2; t[o + 15] = v3; }

/* Silhouettes : ce qu'un mur, un toit ou un arbre cache se dessine en aplat de couleur, cerné d'un trait clair.
   La couleur n'est posée que là où quelque chose est devant (profondeur « plus loin »), une seule fois par pixel. */
function matSilhouette(os, trait) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uOs: { value: os } }, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, depthFunc: THREE.GreaterDepth, side: trait ? THREE.DoubleSide : THREE.FrontSide,
    vertexShader: GLSL_OS + `
varying vec3 vC; void main(){ vec4 oA,oB,oC; osser(oA,oB,oC); mat3 mM = poseMonde(); vec4 pR = vec4(position,1.); vRepos = position; vInst = iVar; vEclat = 0.; vC = iVar.xyz;
 vec3 p = mM*(vec3(dot(oA,pR),dot(oB,pR),dot(oC,pR))*iRot.z)+iPos.xyz; vec3 n = normalize(mM*vec3(dot(oA.xyz,normal),dot(oB.xyz,normal),dot(oC.xyz,normal))+vec3(0.,1e-4,0.));
 vec4 v = viewMatrix*vec4(p,1.); ${trait ? 'v.xyz += (viewMatrix*vec4(n,0.)).xyz*clamp(-v.z*.0021,.028,.16);' : ''} gl_Position = projectionMatrix*v; vec4 w = projectionMatrix*vec4(v.xy, v.z+1.1, 1.); gl_Position.z = w.z/w.w*gl_Position.w; }`,
    fragmentShader: `varying vec3 vRepos; flat varying vec4 vInst; varying float vEclat; varying vec3 vC; void main(){ float r = step(vC.g, .35); /* l'ennemi reste d'un rouge franc : éclairci, il virait au rose */ gl_FragColor = ${trait ? 'vec4(mix(mix(vC, vec3(1.), .45), vec3(.86,.10,.03), r), mix(.55,.62,r))' : 'vec4(mix(vC, vec3(.74,.03,.01), r), mix(.16,.32,r))'}; }`,
  });
  m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = THREE.NotEqualStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp; return m;
}
function lireTrait() { try { return localStorage.getItem('kleos-traits') === '1'; } catch { return false; } }
export class Silhouette extends Troupe {
  constructor(geo, os, max, scene) { super(geo, [matSilhouette(os, false), null], max, scene, false); this.mesh.receiveShadow = false; this.mesh.renderOrder = 1; this.trait = new THREE.Mesh(this.geo, matSilhouette(os, true)); this.trait.frustumCulled = false; this.trait.renderOrder = 1.5; scene.add(this.trait); }
  static voir = lireTrait(); // au choix dans la pause, éteintes d'office
  static sans = false; envoyer() { super.envoyer(); if (Silhouette.sans || !Silhouette.voir) this.mesh.visible = false; this.trait.visible = this.mesh.visible; }
}

// chaque mouvement reçoit une ligne de plus : la première s'il tourne en boucle, la dernière sinon
export function derouler(H, os, clips, assise, libres = 0) {
  const L = os * 12, noms = Object.keys(clips), total = noms.reduce((s, k) => s + clips[k].n + 1, 0) + libres, D = new Uint16Array(total * L), A = assise ? new Float32Array(total * 4) : null, C = {}; let o = 0;
  for (const k of noms) { const c = clips[k], fin = c.start + (c.loop ? 0 : c.n - 1); D.set(H.subarray(c.start * L, (c.start + c.n) * L), o * L); D.set(H.subarray(fin * L, (fin + 1) * L), (o + c.n) * L); if (A) for (let i = 0; i <= c.n; i++) for (let q = 0; q < 4; q++) A[(o + i) * 4 + q] = assise[(i < c.n ? c.start + i : fin) * 4 + q]; C[k] = { ...c, start: o }; o += c.n + 1; }
  const t = new THREE.DataTexture(D, os * 3, total, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; t.onUpdate = () => { t.pret = true; }; return { os: t, clips: C, assise: A, D, fin: o };
}

/* ================= LES CHEVAUX ================= */
// Robes : sombre, clair, extrémités (crins des jambes), crinière
export const ROBES = [
  { nom: 'gris pommelé', s: [.05, .05, .055], c: [.72, .70, .68], p: [.035, .035, .04], k: [.62, .60, .56] },
  { nom: 'bai',          s: [.105, .032, .010], c: [.42, .150, .048], p: [.012, .010, .009], k: [.012, .010, .010] },
  { nom: 'alezan',       s: [.17, .050, .012], c: [.60, .215, .060], p: [.20, .065, .018], k: [.55, .27, .10] },
  { nom: 'noir',         s: [.010, .009, .010], c: [.075, .066, .070], p: [.008, .008, .009], k: [.010, .010, .012] },
  { nom: 'bai brun',     s: [.030, .013, .007], c: [.20, .080, .034], p: [.010, .008, .008], k: [.010, .009, .009] },
  { nom: 'blanc',        s: [.20, .185, .17], c: [.60, .565, .505], p: [.25, .225, .205], k: [.56, .52, .44] },
  { nom: 'isabelle',     s: [.34, .17, .050], c: [.84, .56, .24], p: [.36, .19, .07], k: [.95, .86, .66] },
];
const tabGLSL = k => ROBES.map(r => `vec3(${r[k].map(v => v.toFixed(4)).join(',')})`).join(',');

const ROBE_DECL = DECL_HABITS + `
const vec3 R_S[7] = vec3[7](${tabGLSL('s')}); const vec3 R_C[7] = vec3[7](${tabGLSL('c')}); const vec3 R_P[7] = vec3[7](${tabGLSL('p')});
float gCuir = 0., gDrap = 0., gOr = 0., gOeil = 0.; vec3 gVif = vec3(0.); uniform float uT;
float hp(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); } float np(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(hp(i),hp(i+vec3(1,0,0)),f.x),mix(hp(i+vec3(0,1,0)),hp(i+vec3(1,1,0)),f.x),f.y),mix(mix(hp(i+vec3(0,0,1)),hp(i+vec3(1,0,1)),f.x),mix(hp(i+vec3(0,1,1)),hp(i+vec3(1,1,1)),f.x),f.y),f.z); }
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
  // le poil : des mèches fines couchées dans le sens du corps, et de larges nuances
  { float fl = max(fwidth(q.y), fwidth(q.z)), pr = 1.-smoothstep(.002,.008,fl); if(pr > .01) robe *= mix(1., .80+.24*np(q*(q.y < .9 ? vec3(150.,26.,150.) : vec3(120.,95.,24.)))+.16*np(q*vec3(11.,11.,7.)), pr); }
  // la tête : paupières et naseaux sombres, un oeil humide, l'intérieur de la bouche
  if(q.z > 1.05 && q.y > 1.6){ vec2 uc = fract(vMapUv); vec3 dc = diffuseColor.rgb; float yx = abs(q.x-.0235)-.090, dO = length(vec3(yx*.8, q.y-2.055, (q.z-1.213)*.85));
    robe *= mix(1., mix(.16, 1., smoothstep(.02,.20,L)), step(.5,uc.x)*step(uc.y,.95)*smoothstep(1.12,1.2,q.z)); robe *= 1.+.16*smoothstep(.030,.052,dO)*smoothstep(.078,.056,dO)*step(2.055,q.y); robe = mix(robe, vec3(.085,.070,.063), smoothstep(.043,.028,dO)*.80); /* la paupière : un trait sombre, pas un trou */
    if(uc.x < .09 && uc.y > .76 && uc.y < .86){ // l'oeil : un grand iris brun sombre et doux, la pupille couchée, un peu de blanc au coin, et la lumière du ciel dedans. Il cligne de temps en temps
      vec2 e = vec2(q.z-1.216, q.y-2.055); float ri = length(e*vec2(1.,1.06)), an = atan(e.y, e.x), fib = .78+.44*hh(floor(an*26.))*smoothstep(.006,.020,ri); vec3 iris = mix(vec3(.235,.108,.040), vec3(.072,.030,.013), smoothstep(.008,.026,ri))*fib; iris *= 1.+1.1*smoothstep(.006,-.018,e.y);
      robe = mix(iris, vec3(.34,.27,.225), smoothstep(.0262,.0285,ri)); robe *= 1.-.85*smoothstep(.0225,.0262,ri)*smoothstep(.0305,.0270,ri); robe = mix(robe, vec3(.0035,.0035,.006), smoothstep(1.12,.88,length(e/vec2(.0135,.0078))));
      float cl = fract(uT*.17+hh(has+2.)), pa = smoothstep(0.,.013,cl)*smoothstep(.040,.022,cl), ba = mix(.040, -.040, pa); robe *= .42+.58*smoothstep(ba, ba-.020, e.y); /* l'ombre des cils */ float fe = smoothstep(ba-.0015, ba+.0015, e.y);
      float ec = smoothstep(.0088,.0056,length(e-vec2(-.0062,.0100)))+.38*smoothstep(.0046,.0022,length(e-vec2(.0086,-.0092))); gVif = (vec3(1.05,1.05,1.)*ec+vec3(.16,.19,.24)*smoothstep(.024,.010,length((e-vec2(0.,.014))*vec2(.62,1.5)))*.5)*(1.-fe); robe = mix(robe, vec3(.050,.038,.032), fe); gOeil = 1.-fe; }
    else if(uc.x < .12 && uc.y > .13 && uc.y < .385 || uc.x > .46 && uc.x < .556 && uc.y > .475 && uc.y < .535) robe = vec3(.020,.011,.009);
    else if(uc.x > .88 && uc.y > .67 && uc.y < .881) robe = vec3(.050,.034,.024)*(.5+L); }
  // tapis de selle brodé
  float bas = 1.03 + .10*smoothstep(.05,-.62,q.z);
  float dz = min(q.z+.70, .30-q.z), dy = q.y-bas; float dT = min(dz,dy);
  float dansTorse = step(abs(q.x),.4)*step(.86,q.y);
  float aa = max(fwidth(q.z)+fwidth(q.y), .004);
  { ${LIRE_HABITS} vec3 drap = eq; float in_ = smoothstep(-aa*.5, aa*.5, dT)*dansTorse; gDrap = in_; if(mien || chef) gMi = in_;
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

const serrer = J => { for (let i = 0; i < J.length; i++) if (J[i] === 1 || J[i] === 2 || J[i] === 4 || J[i] === 5) J[i] = 0; return J; }; // mâchoires, lèvres et menton : soudés au crâne
export async function chargerCheval(suivi) {
  const base = new URL('../donnees/', import.meta.url);
  const [meta, bin] = await Promise.all([
    fetch(new URL('cheval.json?v=5', base)).then(r => r.json()),
    prendre('cheval', suivi),
  ]);
  const T = { Int16Array, Int8Array, Uint16Array, Uint8Array };
  const lire = k => { const [o, n, c] = meta.table[k]; return new T[c](bin, o, n); };
  const tl = new THREE.TextureLoader(); const tex = (f, srgb) => new Promise((ok, ko) => tl.load(new URL(f, base).href, t => { t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; ok(t); }, undefined, ko));
  const [robe, relief] = await Promise.all([tex('robe.webp?v=5', true), tex('relief.webp', false)]);
  const n = meta.sommets, P = Float32Array.from(lire('pos'), v => v / 32767 * 3), U = Float32Array.from(lire('uv'), v => v / 65535 * 2);
  // le modèle est livré retourné comme un gant (faces vers l'intérieur) : on voyait le flanc opposé par le dedans, les dents à travers les joues et la selle à travers l'épaule. On remet l'endroit, sans les dents
  const dents = new Uint8Array(n); for (let i = 0; i < n; i++) { const y = P[i * 3 + 1], z = P[i * 3 + 2], u = U[i * 2] % 1, v = U[i * 2 + 1] % 1; if (z > 1.28 && y > 1.68 && y < 1.84 && (u < .12 && v > .13 && v < .385 || u > .88 && v > .67 && v < .881)) dents[i] = 1; }
  const endroit = I => { const R = new I.constructor(I.length); let k = 0; for (let i = 0; i < I.length; i += 3) if (!dents[I[i]]) { R[k++] = I[i]; R[k++] = I[i + 2]; R[k++] = I[i + 1]; } return R.slice(0, k); };
  const at = { position: new THREE.BufferAttribute(P, 3), uv: new THREE.BufferAttribute(U, 2), aOs: new THREE.BufferAttribute(serrer(Float32Array.from(lire('jo'))), 4), aPoids: new THREE.BufferAttribute(Float32Array.from(lire('we'), v => v / 255), 4) };
  const nb = lire('nor'), N = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) N[i * 3 + k] = nb[i * 4 + k] / 127; at.normal = new THREE.BufferAttribute(N, 3);
  const geos = [0, 1, 2].map(l => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(endroit(lire('idx' + l)), 1)); return g; });
  const dl = derouler(lire('os'), meta.os, meta.clips, meta.assise, 3), os = dl.os; // trois lignes libres : les poses calculées du cheval que l'on monte
  // de près, la selle est un vrai objet : on ne la peint sur la robe que de loin
  const nue = ROBE_FRAG.replace(/  \/\/ tapis de selle brodé[\s\S]*?(?=  diffuseColor\.rgb = robe;)/, '');
  const fab = (nm) => habiller(new THREE.MeshStandardMaterial({ map: robe, normalMap: nm ? relief : null, normalScale: new THREE.Vector2(1.15, 1.15), roughness: .52, metalness: 0 }), os, {
    fragDecl: ROBE_DECL, frag: nm ? nue : ROBE_FRAG, rug: 'totalEmissiveRadiance += gVif*(1.-.72*uLune); roughnessFactor = gOeil>.5 ? .12 : gOr>.5 ? .38 : gDrap>.5 ? .92 : gCuir>0. ? .5 : roughnessFactor;',
  });
  return { os, meta, geos, mats: [fab(true), fab(true), fab(false)], crins: crins(P, at, os, meta), selle: await selle(meta, os, base, P), clips: dl.clips, assise: dl.assise, D: dl.D, fin: dl.fin, libres: 3 };
}

/* Ce que porte le cheval d'un Grec : un tapis brodé aux couleurs du cavalier, une toison sanglée par-dessus, la bride et les rênes.
   Ni selle ni étriers, ils n'existaient pas encore : le modèle en a, on les laisse de côté, avec les courroies de croupe. */
const OTES = [[1176, 2677], [2678, 3203], [3503, 4015]];
const sansSelle = I => { const r = []; for (let i = 0; i < I.length; i += 3) if (!OTES.some(([a, b]) => I[i] >= a && I[i] <= b)) r.push(I[i], I[i + 1], I[i + 2]); return new I.constructor(r); };
async function selle(meta, os, base, C) {
  const bin = await (await fetch(new URL('selle.bin', base))).arrayBuffer(), T = { Int16Array, Int8Array, Uint16Array, Uint8Array }, lire = k => { const [o, n, c] = meta.selle.table[k]; return new T[c](bin, o, n); }, n = meta.selle.sommets, q = lire('p'), P = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = q[i * 4 + k] / 32767 * 3;
  { const N = lire('n'), Q = lire('u'); for (let i = 0; i < n; i++) if (Q[i * 4 + 2] === 6) for (let k = 0; k < 3; k++) P[i * 3 + k] += N[i * 4 + k] / 127 * .016; } // la toison passe franchement au-dessus du tapis brodé
  // les rênes longent l'encolure au lieu d'y entrer
  { const flanc = (c, y, z) => { let m = 0; for (let i = 0; i < C.length; i += 3) { const a = Math.abs(C[i + 1] - y), b = Math.abs(C[i + 2] - z); if (a < .07 && b < .09) m = Math.max(m, (C[i] - .0235) * c * (1 - .25 * Math.max(a / .07, b / .09))); } return m; }, Q = lire('u');
    for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (Q[i * 4 + 2] !== 0 || z < .2 || z > 1.17 || y < 1.70 || y > 1.97 || z > 1.06 && y > 1.86) continue; const c = x > .0235 ? 1 : -1, a = (x - .0235) * c, k = Math.min(1, (z - .2) / .22); P[i * 3] = x + c * k * Math.max(0, flanc(c, y, z) + .018 - a); } }
  const fils = lire('u').slice(); // pour chaque point des rênes, l'écart de leur fil au milieu de l'encolure : le programme graphique s'en sert pour les tenir hors du cou
  { const L = []; for (let i = 0; i < n; i++) if (fils[i * 4 + 2] === 0 && P[i * 3 + 2] > .2 && P[i * 3 + 2] < 1 && P[i * 3 + 1] > 1.69) L.push(i); for (const i of L) { const x = P[i * 3] - .0235, z = P[i * 3 + 2]; let s = 0, k = 0; for (const j of L) { const q = P[j * 3] - .0235; if (q * x > 0 && Math.abs(P[j * 3 + 2] - z) < .03) { s += q; k++; } } fils[i * 4 + 3] = Math.max(-127, Math.min(127, Math.round(s / (k || 1) * 600))); } }
  const at = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(lire('n'), 4, true), aOs: new THREE.BufferAttribute(serrer(lire('j').slice()), 4), aPoids: new THREE.BufferAttribute(lire('w'), 4, true), aU: new THREE.BufferAttribute(fils, 4) };
  const geos = [0, 1].map(l => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(sansSelle(lire('i' + l)), 1)); return g; });
  const paire = habiller(new THREE.MeshStandardMaterial({ roughness: .6, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 1.6 }), os, {
    sommet: 'attribute vec4 aU; varying vec3 vUm;', fragDecl: `${DECL_HABITS} varying vec3 vUm; float gMe = 0., gRu = .6; float hq(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float nq(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y); }`,
    frag: `{ int k = int(vUm.z+.5); vec2 q = vUm.xy; vec3 p = vRepos; ${LIRE_HABITS} float g = nq(p.zy*38.+p.x*30.), g2 = nq(p.zy*7.+p.x*9.);
 if(k == 0){ diffuseColor.rgb = vec3(.072,.031,.014)*(.62+.45*g+.5*g2); gRu = .56+.2*g; } else if(k == 1){ float bo = min(1.-abs(q.x), min(q.y,1.-q.y)*2.); float co = smoothstep(.06,.075,bo)*(1.-smoothstep(.095,.11,bo)); diffuseColor.rgb = mix(vec3(.120,.053,.023)*(.62+.45*g+.5*g2), vec3(.62,.44,.20), co*step(.4,fract(q.x*22.+q.y*22.))*.8); gRu = .46+.2*g; }
 else if(k == 2){ diffuseColor.rgb = vec3(.86,.55,.17)*(.72+.4*g); gMe = .95; gRu = .30+.15*g; } else if(k == 3){ diffuseColor.rgb = vec3(.62,.63,.66)*(.7+.45*g); gMe = .95; gRu = .32; } else if(k == 6){ // la peau de bête : panthère pour les héros, toison brune pour les autres ; quatre pattes, un bord déchiqueté
   float bd = nq(vec2(q.y*9.+g2*2., q.x*3.))*.10+nq(vec2(q.y*31., q.x*17.))*.05, pa = smoothstep(.085,.045,abs(q.y-.86))+smoothstep(.085,.045,abs(q.y-.14)); if(abs(q.x) > .74+.24*pa+bd-.05 || q.y < bd*.55 || q.y > 1.-bd*.4) discard;
   float poil = nq(vec2(q.x*150., q.y*34.))*.6+nq(vec2(q.x*260., q.y*70.))*.4, cr = abs(q.x); vec2 s = vec2(q.x*.43, q.y*.65)*17.; s += vec2(nq(s*1.3),nq(s*1.3+7.))*.55; vec2 ce = floor(s); float m = 9., no = 0.; for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ vec2 o = ce+vec2(float(i),float(j)), h = vec2(hq(o),hq(o+5.3)); vec2 d = s-(o+.15+.7*h); d *= 1.+.35*(h.yx-.5); float l = length(d); if(l < m){ m = l; no = h.x+atan(d.y,d.x)*.3; } }
   float an = smoothstep(.13,.07,abs(m-.27-.04*sin(no*19.)))*step(-.55,sin(no*9.+1.)), pt = smoothstep(.20,.13,m), ta = mix(an, pt, smoothstep(.55,.8,cr)+smoothstep(.10,.05,cr)*.8); vec3 pan = mix(vec3(.30,.135,.036), vec3(.50,.32,.155), smoothstep(.25,.95,cr+.2*g2)); pan = mix(pan, pan*vec3(.72,.60,.50), smoothstep(.27,.15,m)); pan = mix(pan, vec3(.055,.028,.016), clamp(ta,0.,1.)*.93);
   vec3 mou = vec3(.20,.115,.062)*(.6+.7*nq(p.zx*62.+p.y*40.)+.3*g2); diffuseColor.rgb = (vInst.x > 4. ? pan : mou)*(.74+.46*poil); gRu = .88; }
 else { float bx = 1.-abs(q.x), bz = min(q.y,1.-q.y)*1.02/.86; float b = min(bx*1.45, bz), aa = max(fwidth(b), .003); float ga = smoothstep(.030-aa,.030+aa,b)*(1.-smoothstep(.115-aa,.115+aa,b)); ga *= .55+.45*step(.35, abs(sin((q.x+q.y*.7)*46.))); ga = max(ga, smoothstep(.150-aa,.150+aa,b)*(1.-smoothstep(.170-aa,.170+aa,b))); vec2 e = vec2((q.y-.22)*1.02, (abs(q.x)-.60)*1.62); float re = length(e), ar = max(fwidth(re), .004); ga = max(ga, 1.-smoothstep(.012,.012+ar,abs(re-.118))); ga = max(ga, (1.-smoothstep(.0,ar, re-.052-.030*cos(atan(e.y,e.x)*8.)))); float l = .5+.5*sin(p.z*150.)*sin(p.y*150.+p.x*150.); diffuseColor.rgb = mix(eq*(.72+.34*g2+.10*l), vec3(.74,.48,.15)*(.8+.3*g), ga); gRu = mix(.9,.45,ga); gMe = ga*.35; if(mien || chef) gMi = 1.; } }`,
    rug: 'roughnessFactor = gRu;',
  });
  const ob = paire[0].onBeforeCompile; paire[0].onBeforeCompile = (s, r) => { ob(s, r); s.vertexShader = s.vertexShader.replace('attribute vec4 aU;', 'uniform vec4 uRene; uniform vec3 uReneP; attribute vec4 aU;').replace('vRepos = position;', 'vRepos = position; vUm = vec3(aU.xy/127., aU.z);').replace(/(vec3 transformed = mM[^;]*;)/, `$1
 if(uRene.w > .001 && aU.z < .5 && position.z > .21 && position.z < .99 && position.y > 1.70 && distance(iPos.xz, uReneP.xz) < .8){ float kr = clamp(1.-(position.z-.235)/.755, 0., 1.); float kx = smoothstep(.55, 1., kr); vec3 dR = vec3((uRene.x-sign(position.x-.0235)*.088)*kx, uRene.yz*kr-vec2(.03*sin(kr*3.1416), 0.))*uRene.w;
   mat3 mO = mat3(oA.xyz, oB.xyz, oC.xyz); vec3 qR = vec3(aU.w/600., position.yz)+mO*dR; float cR = 1.57+.5*(qR.z-.2)+.62*max(0., qR.z-.42), lR = (1.-smoothstep(.03, .11, abs(qR.x)))*max(0., cR+.035-qR.y); // dans le repère du cou au repos : la crête, puis la largeur du cou à cette hauteur
   dR += vec3(sign(qR.x)*max(0., .137*sqrt(clamp((cR-qR.y-lR)/.22, 0., 1.))+.018-abs(qR.x)), lR, 0.)*mO; transformed += mM*(dR*iRot.z); } /* les deux rênes se rejoignent dans le poing du cavalier que l'on incarne */`); s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = gMe;'); };
  return { geos, mats: paire };
}

/* Crinière, toupet et queue : de grandes nappes souples. L'onde avance à rythme continu
   (la phase est cumulée image après image) et chaque nappe est d'un seul tenant. */
function crins(P, at, os) {
  const J = at.aOs.array, W = at.aPoids.array, n = P.length / 3, pos = [], jo = [], we = [], a = [], b = [], nor = [], idx = [];
  const proche = (x, y, z) => { let m = 9, mi = 0; for (let i = 0; i < n; i++) { const d = (P[i * 3] - x) ** 2 + (P[i * 3 + 1] - y) ** 2 + (P[i * 3 + 2] - z) ** 2; if (d < m) { m = d; mi = i; } } return mi; };
  const crete = z => { let m = -9; for (let i = 0; i < n; i++) if (Math.abs(P[i * 3 + 2] - z) < .05 && Math.abs(P[i * 3]) < .045 && P[i * 3 + 1] > m) m = P[i * 3 + 1]; return m; };
  const flanc = (cote, y, z) => { let m = 0; for (let i = 0; i < n; i++) if (Math.abs(P[i * 3 + 1] - y) < .035 && Math.abs(P[i * 3 + 2] - z) < .05) m = Math.max(m, P[i * 3] * cote); return m; };
  const som = (x, y, z, v, t, u, L, la, type, cote, r, ec = 0) => { pos.push(x, y, z); for (let q = 0; q < 4; q++) { jo.push(J[v * 4 + q]); we.push(W[v * 4 + q]); } a.push(t, u, L, la); b.push(type, cote, r, ec); nor.push(cote * .8, .6, 0); };
  const grille = (nu, nv, d) => { for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = d + j * (nu + 1) + i, l = k + nu + 1; idx.push(k, k + 1, l, k + 1, l + 1, l); } };
  // crinière : deux épaisseurs à droite, une plus courte à gauche
  const nu = 26, Z = [...Array(nu + 1)].map((_, i) => { const z = .36 + i / nu * .80; return [z, crete(z)]; }); for (let k = 0; k < 2; k++) for (let i = 1; i < nu; i++) Z[i][1] = (Z[i - 1][1] + Z[i][1] * 2 + Z[i + 1][1]) / 4; const V = Z.map(([z, y]) => proche(0, y, z));
  for (const [cote, long, nv, r] of [[1, 1, 7, .15], [1, .80, 6, .75], [-1, .62, 5, .45]]) { const d = pos.length / 3, ecarts = Z.map(([z, y], i) => { const L = (.36 + .15 * Math.sin(i / nu * 2.7) - .12 * (1 - i / nu) ** 4) * long; let e = 0; for (let k = 2; k <= nv; k++) { const t = k / nv, Y = y + L * (.16 * t - 1.10 * t * t), zz = z - L * .06 * t, X = .010 + r * .016 + L * (.54 * t - .14 * t * t), f = flanc(cote, Y, zz); if (f > 0) e = Math.max(e, (f + .014 + r * .012 - X) / (t * L)); } return e; }); for (let k = 0; k < 2; k++) for (let i = 1; i < nu; i++) ecarts[i] = Math.max(ecarts[i], (ecarts[i - 1] + ecarts[i + 1]) / 2); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = j / nv, u = i / nu, L = (.36 + .15 * Math.sin(u * 2.7) - .12 * (1 - u) ** 4) * long; som(cote * (.010 + r * .016), Z[i][1] - .010 + r * .008, Z[i][0], V[i], t, u, L, 0, 1, cote, r, ecarts[i]); } grille(nu, nv, d); }
  // toupet
  { const v = proche(0, crete(1.13), 1.14), d = pos.length / 3; for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) som((i / 4 - .5) * .075, crete(1.13) - .006, 1.15, v, j / 4, i / 4, .27, 0, 2, 0, .5); grille(4, 4, d); }
  // queue : trois nappes croisées autour d'une même courbe
  { const v = proche(0, 1.45, -.80); for (let k = 0; k < 3; k++) { const d = pos.length / 3; for (let j = 0; j <= 12; j++) for (let i = 0; i <= 3; i++) som(0, 1.455, -.795, v, j / 12, i / 3, 1.06, .030 + .085 * Math.sin(Math.PI * Math.min(1, j / 12 * .92 + .06)), 0, k, .3 + k * .2); grille(3, 12, d); } }
  const G = new THREE.BufferGeometry(); G.setIndex(idx);
  G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('aOs', new THREE.Float32BufferAttribute(jo, 4)); G.setAttribute('aPoids', new THREE.Float32BufferAttribute(we, 4)); G.setAttribute('aA', new THREE.Float32BufferAttribute(a, 4)); G.setAttribute('aB', new THREE.Float32BufferAttribute(b, 4));
  const sommet = `
attribute vec4 aA, aB; varying vec3 vCr;
vec3 crin(out vec3 nn){
  vec4 a,b,c; osser(a,b,c); vec4 p = vec4(position,1.); vec3 r = vec3(dot(a,p),dot(b,p),dot(c,p));
  float e = iSou.y, t = aA.x, u = aA.y, L = aA.z, w = iSou.x, la = iSou.z, c0 = aB.y; vec3 A, B, o, d;
  if(aB.x < .5){ // queue
    A = mix(vec3(la*.25,.10,-.52), vec3(la*.35,.30,-.98), e); B = mix(vec3(la*.35,-1.02,.36), vec3(la*.8,-.44,.02), e); o = L*(A*t+B*t*t); float am = L*t*(.35+t)*(.055+.085*e);
    o += am*vec3(sin(w-t*3.4), .55*sin(w*1.31-t*4.1+1.)+iSou.w*.8, 0.); d = normalize(A+2.*B*t); vec3 X = vec3(1.,0.,0.), Y = normalize(cross(d,X)); float an = c0*2.0944+.35; vec3 l = X*cos(an)+Y*sin(an); nn = normalize(cross(d,l)*.55+Y*.6+vec3(0.,.35,0.)); return r+o+l*(u*2.-1.)*aA.w*(1.+.35*(1.-e)*t); }
  if(aB.x < 1.5){ // crinière : chaque point suit ses voisins, l'onde court de la nuque au garrot
    float r0 = sin(u*9.+aB.z*7.)*.06+sin(u*23.+aB.z*3.)*.035, me = .5+.5*sin(u*33.+aB.z*11.+w*.13)*sin(u*19.+aB.z*23.); e *= mix(.50, 1.08, me)*(1.-.30*aB.z); /* chaque mèche se soulève à sa façon : une crinière au vent, pas une nappe */ A = mix(vec3(c0*(.60+r0),.16,-.04), vec3(c0*(.42+r0),.50,-.62), e); B = mix(vec3(-c0*(.14+r0),-1.10,-.02), vec3(c0*.10,-.74,-.34), e); A.x += la*.35+c0*aB.w*(1.-.6*e); o = L*(A*t+B*t*t);
    float am = L*t*(.045+.115*e); o += am*vec3(c0*.8*sin(w+u*4.6-t*2.), sin(w*1.17+u*5.4-t*2.6+aB.z*2.)+iSou.w, .45*sin(w*.9+u*3.8)); d = normalize(A+2.*B*t); nn = normalize(cross(vec3(0.,0.,1.), d)*-c0+vec3(c0*.35,.55,0.)+vec3(0.,0.,1.)*r0*4.); return r+o; }
  A = mix(vec3(la*.2,.16,.62), vec3(la*.4,.62,-.10), e); B = mix(vec3(0.,-1.12,.02), vec3(0.,-.62,-.55), e); A.x += (u-.5)*.5; o = L*(A*t+B*t*t)+L*t*(.05+.09*e)*vec3(sin(w+u*2.),sin(w*1.2+u),0.); nn = normalize(vec3((u-.5),.5,.8)); return r+o;
}`;
  const mats = habiller(new THREE.MeshStandardMaterial({ roughness: .55, side: THREE.DoubleSide, alphaToCoverage: true }), os, {
    sommet, pos: { normale: 'mat3 mM = poseMonde(); vec3 nC; vec3 pC = crin(nC); vRepos = position; vInst = iVar; vEclat = 0.; vCr = vec3(aA.xy, aB.x+aB.z*.5); vec3 objectNormal = mM*nC;', place: 'vec3 transformed = mM*(pC*iRot.z) + iPos.xyz;' },
    ombre: 'mat3 mM = poseMonde(); vec3 nC; vec3 pC = crin(nC); vRepos = position; vInst = iVar; vEclat = 0.; vCr = vec3(0.); vec3 transformed = mM*(pC*iRot.z) + iPos.xyz;',
    fragDecl: `varying vec3 vCr; const vec3 R_K[7] = vec3[7](${tabGLSL('k')}); float h1(float n){ return fract(sin(n*127.1)*43758.5453); } float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }`,
    frag: `{ float ty = floor(vCr.z), gr = fract(vCr.z)*40.+ty*17., t = vCr.x, u = vCr.y, F = ty < .5 ? 5. : ty < 1.5 ? 46. : 7.; float net = 1.-smoothstep(.25,.8, fwidth(u*F*3.));
 // chaque mèche finit en pointe, à sa longueur : les jours s'ouvrent peu à peu vers le bout au lieu de trancher une nappe
 float x = u*F, on = .06*sin(t*5.+gr+x*.35), m1 = n1(x*.55+gr+on*4.), m2 = n1(x*2.3+gr*1.7+on*7.), m3 = n1(x*6.1+gr*2.3+on*9.); float bas = ty < .5 ? .78+.22*m1 : .56+.30*m1+.14*m2; float s = t/bas, jour = m2*.45+m3*.55, seuil = mix(-.05, .86, smoothstep(.38,1.02,s));
 float al = mix(step(s, 1.), clamp((jour-seuil)/max(fwidth(jour-seuil), .02)+.5, 0., 1.), net); if(al < .08 || s > 1.04) discard; diffuseColor.a = al;
 float br = mix(.5, m3*.55+n1(x*13.+gr*3.+on*12.)*.25+m2*.20, net); vec3 c = R_K[int(vInst.x+.5)]; diffuseColor.rgb = c*(.34+1.02*br)*mix(.62, 1.10, smoothstep(0.,.55,t)); if(!gl_FrontFacing) diffuseColor.rgb *= .8; }`,
    rug: 'roughnessFactor = .5;',
  });
  return { geo: G, mats };
}

/* ================= LES SOLDATS ================= */
// Armures, visages et armes viennent d'un même atlas ; la zone « étoffe » prend la couleur de l'armée.
// style : éclat du métal, clarté des étoffes et de la peau, reflet froid, usure, puis teinte du métal
const BZ = [1.02, .98, .92], DO = [1.12, 1.06, .78], SB = [.42, .36, .34], RG = [1.05, .84, .66];
// peau, cheveux et étoffes, vus de près : la zone de l'atlas dit de quoi il s'agit
// des statues qui marchent : 0 chair, 1 marbre, 2 bronze, 3 ivoire et or. Chaque peuple a la sienne
export const STATUES = {}; const matiereDe = k => STATUES[k] ??= { value: 0 };
const SCULPTER = `
 if(uStat > .5){ bool zYeux = zo.x >= 1792. && zo.y >= 1280. && zo.y < 1536.; if(zPeau || zPoil || zYeux){ gPe = 0.; gPo = 0.; gSt = 1.; float v1 = n3(pr*vec3(5.,7.,5.)+has), v2 = n3(pr*vec3(17.,23.,17.)), ve = smoothstep(.46,.50,v1*.7+v2*.3)*(1.-smoothstep(.50,.56,v1*.7+v2*.3)), g = n3(pr*61.);
  if(uStat < 1.5){ x = mix(vec3(.70,.645,.565), vec3(.50,.475,.455), ve*.55)*(.90+.14*g); if(zPoil) x *= .86; gRs = .52; gMs = 0.; }
  else if(uStat < 2.5){ float pa = smoothstep(.34,.58,v1*.5+v2*.5), li = clamp(dot(c, vec3(.3,.5,.2))*2.2, .55, 1.25); x = mix(vec3(.62,.36,.12), vec3(.155,.325,.26)*(.8+.45*g), pa*.88)*li; if(zPoil) x *= .72; gRs = mix(.30,.58,pa); gMs = mix(.95,.35,pa); }
  else { x = vec3(.86,.74,.54)*(.92+.12*g); gRs = .36; gMs = 0.; if(zPoil){ x = vec3(.86,.56,.17)*(.8+.35*v2); gRs = .34; gMs = .95; } } }
  else if(gEt < .5 && me < .5 && gM < .5 && uStat != 2.){ float cu = 1.-smoothstep(.02,.16,abs(L-.09)); float ec = max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b); if(pr.y > .85 && pr.y < 1.52 && abs(pr.x) < .30 && uStat < 1.5) x = mix(x, (uStat < 1.5 ? vec3(.70,.645,.56) : vec3(.80,.58,.24))*(.55+L*3.2), smoothstep(.30,.10,L)*.85); } }`;
// le héros à cheval porte le casque de parure.js : ses cheveux se serrent dessous, et la coiffe de son modèle rentre dans le crâne
const SOUS_CASQUE = `
 if(uCasq.w > .5 && (aTete.z > .3 || aTete.x > .46) && distance(iPos.xz, uReneP.xz) < .9){ float oT = 0.; for(int k=0;k<4;k++) if(int(aOs[k]+.5) == 5 || int(aOs[k]+.5) == 4) oT += aPoids[k]; if(oT > .5){ vec3 qC = pR.xyz-uCasq.xyz; float tC = abs(atan(qC.x, qC.z));
  bool chC = aTete.z > .77 || aTete.z < .3 && aTete.x < .55; if(!chC && (aTete.z < .3 || aTete.z > .60)) pR.xyz = uCasq.xyz+vec3(0.,-.03,-.02)+qC*.25; else { float hC = chC ? 1. : smoothstep(.95, 1.25, tC), bC = chC ? .026-.191*smoothstep(.42,.72,tC) : .026-.096*smoothstep(.84,1.12,tC)-.095*smoothstep(1.62,2.25,tC), eC = length(vec3(qC.x/.066, max(qC.y,0.)/.100, qC.z/(qC.z > 0. ? .078 : mix(.070, .086, smoothstep(-.09,-.01,qC.y))))); if(eC > 1.) pR.xz = mix(pR.xz, uCasq.xz+qC.xz/eC, hC*smoothstep(bC-.060, bC-.016, qC.y)); if(eC > 1. && qC.y > 0.) pR.y = mix(pR.y, uCasq.y+qC.y/eC, hC); } } }`;
const MATIERES = rig => `
float gSt = 0., gRs = .5, gMs = 0., gEc = 0.; uniform sampler2D uEcu; uniform float uStat; uniform vec3 uTonK; uniform float uCol[7]; uniform vec4 uCui, uCuiZ; uniform vec3 uCuiC;
float gEt = 0., gPe = 0., gPo = 0.; const float DY = ${rig === 'f' ? '-.041' : '0.'};
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
#ifdef LOIN
float n3(vec3 p){ return .5; }
float plisFins(vec3 p){ return .0036; }
#else
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float plisFins(vec3 p){ float a = atan(p.x, p.z+.02); return sin(a*31.+n3(p*vec3(7.,3.,7.)+vInst.w)*6.)*.00075+n3(p*vec3(26.,9.,26.))*.0030+n3(p*vec3(9.,5.,9.)+3.)*.0042; }
#endif
float gauss(float x, float c, float w){ x = (x-c)/w; return exp(-x*x); }`;
const PEINDRE = civ => `
 vec2 zo = vMapUv*2048.; vec3 pr = vRepos;
 bool zPeau = zo.x < 1024. && zo.y < 1024. || zo.x < 512. && zo.y >= 1024. && zo.y < 1536.;
 bool zEt = zo.x >= 1024. && zo.x < 1536. && zo.y >= 512. && zo.y < 1024. || zo.x >= 512. && zo.x < 1024. && zo.y >= 1024. && zo.y < 1536., zEt2 = zo.x >= 1664. && zo.x < 1792. && zo.y >= 1920.;
 bool zPoil = zo.x >= 1536. && zo.y >= 1024. && zo.y < 1536. && !(zo.x >= 1792. && zo.y >= 1280.) || zo.x >= 1024. && zo.x < 1536. && zo.y >= 1920.;
 float yc = 0.; if(uCol[0] > .1 && abs(pr.x) < .19 && pr.y > 1.2){ float th = atan(pr.x, pr.z+.02); yc = uCol[0]+uCol[1]*cos(th)+uCol[2]*sin(th)+uCol[3]*cos(2.*th)+uCol[4]*sin(2.*th)+uCol[5]*cos(3.*th)+uCol[6]*sin(3.*th); }
 bool zCol = zPeau && pr.y < yc && pr.y > yc-.16;
 // la cuirasse a une vraie coupe : encolure ronde, bretelles et emmanchures nettes, un liseré tout autour
 float dCu = -1.; if(uCui.x > .5 && pr.y > 1.30 && abs(pr.x) < .34){ vec3 q = pr/uCui.y; float a = abs(q.x), av = smoothstep(-.050,.0,q.z), ry = mix(.050,.116,av), yb = mix(1.545,1.532,av); vec2 v = vec2(a/.090, min(q.y-yb,0.)/ry); float e = max(length(v),1e-3); dCu = min((e-1.)*e/max(length(vec2(v.x/.090, v.y/ry)),1e-3), mix(.225,uCuiZ.x > 1500. ? .186 : .166,smoothstep(1.35,1.44,q.y))-a); if(q.y > 1.60) dCu = -1.; }
 bool zCu = uCui.x > .5 && zo.x >= uCuiZ.x && zo.x < uCuiZ.z && zo.y >= uCuiZ.y && zo.y < uCuiZ.w && pr.y > 1.30 && pr.y < 1.57*uCui.y && abs(pr.x) < .34, zSu = zPeau && dCu > 0. && uCui.x > .5;
 if(zCu && (dCu < 0. || uCuiZ.x > 1500. && pr.y > 1.36 && abs(pr.x) > .164)) discard;
 if(zSu){ x = uCuiC*(uCui.x < 1.5 ? uMt*uSty.x : vec3(uSty.y*(.86+.28*hs(has))))*(.72+1.3*L)*(.93+.14*n3(pr*37.)); gSt = 1.; gRs = uCui.z; gMs = uCui.w; gM = gMs; }
 if((zCu || zSu) && dCu > 0.){ float ae = max(length(fwidth(pr))*.7, .0007), li = smoothstep(.0125+ae,.0125-ae,dCu), ri = smoothstep(.0045+ae,.0,abs(dCu-.0150)); x = mix(x, uCui.x < 1.5 ? uCuiC*uMt*uSty.x*vec3(1.22,1.16,1.) : x*vec3(.52,.44,.40), li); x *= 1.-.62*ri; }
 if(zPeau && !zCol && !zSu){ gPe = 1.; float te = smoothstep(1.53+DY,1.58+DY,pr.y), ton = hs(has+7.); vec3 pe = uTonK.r > 0. ? c*uTonK*mix(vec3(1.06), vec3(.78,.71,.66), ton*ton) : c*mix(vec3(1.10,1.10,1.12), vec3(.74,.66,.60), ton*ton)*uSty.y; pe = mix(pe, pe*vec3(.97,.90,.84), n3(pr*vec3(14.,9.,14.))*.35);
  float ax = abs(pr.x); float jo = gauss(ax,.050,.022)*gauss(pr.y,1.658+DY,.020)*smoothstep(.03,.08,pr.z)*te; pe *= mix(vec3(1.), vec3(1.06,.88,.84), jo*.7); pe *= mix(vec3(1.), vec3(1.03,.90,.87), gauss(ax,0.,.014)*gauss(pr.y,1.668+DY,.012)*te*.5);
  float le = smoothstep(.0085,.004,abs(pr.y-1.632-DY+.004*smoothstep(0.,.024,ax)))*smoothstep(.027,.017,ax)*smoothstep(.075,.088,pr.z)*te; pe *= mix(vec3(1.), ${'vec3(1.0,.72,.68)'}, le*.85); x = pe; }
 else if(zSu){}
 else if(zPoil){ gPo = 1.; float n = n3(pr*vec3(70.,34.,70.)); ${civ ? 'vec3 po = c; float cho = hs(has+13.); if(L < .20) po = L*(cho < .42 ? vec3(1.15,.80,.58) : cho < .68 ? vec3(2.7,1.45,.75) : cho < .86 ? vec3(3.6,2.3,1.1) : vec3(.72,.62,.60)); x = po*(.62+.85*n);' : 'x = c*uSty.y*(.62+.85*n);'} }
 else if(zEt || zEt2 || zCol){ gEt = 1.; vec2 lo = zCol ? vec2(.2,.3) : zEt2 ? (zo-vec2(1664.,1920.))/128. : zo.x >= 1024. ? (zo-vec2(1024.,512.))/512. : (zo-vec2(512.,1024.))/512.;
  vec3 b = eq; ${civ ? 'if(zEt2){ float ch = hs(floor(has)+29.); b = ch < .24 ? vec3(.62,.55,.42) : ch < .42 ? vec3(.44,.13,.075) : ch < .58 ? vec3(.10,.17,.30) : ch < .74 ? vec3(.55,.31,.08) : ch < .88 ? vec3(.20,.24,.11) : vec3(.27,.09,.17); }' : 'if(zEt2 && !mien && !chef) b = vec3(.66,.61,.52);'}
  float ta = n3(pr*vec3(8.,6.,8.)+has)*.5+n3(pr*31.)*.5; float px = max(fwidth(pr.y), fwidth(pr.x)+fwidth(pr.z)), tr = sin((pr.x+pr.z)*1500.)*sin(pr.y*1500.)*(1.-smoothstep(.0008,.0022,px));
  b *= .86+.26*ta+.07*tr; float lum = dot(b, vec3(.3,.55,.15)); vec3 li_ = lum > .30 ? b*vec3(.42,.20,.13)+vec3(.06,.01,.0) : mix(vec3(.72,.64,.48), vec3(.70,.46,.14), step(.55,hs(has+41.))); if((mien || chef) && lum > .30) li_ = uLis;
  float v = lo.y, aa = max(fwidth(v), .002), ba = smoothstep(.930-aa,.930+aa,v)*(1.-smoothstep(.975-aa,.975+aa,v)); ba = max(ba, smoothstep(.900-aa,.900+aa,v)*(1.-smoothstep(.910-aa,.910+aa,v))); if(fract(lo.x*92.) < .5 && v > .945 && v < .960) ba *= .15; b = mix(b, li_, ba*.9*(1.-smoothstep(.02,.06,aa)));
  if(zCol){ float F = yc-pr.y, eo = F/max(length(vec2(dFdx(F), dFdy(F))), 1e-6)*sqrt(.5*(dot(dFdx(pr),dFdx(pr))+dot(dFdy(pr),dFdy(pr)))), ae = max(length(fwidth(pr))*.7, .0006); b = mix(b, li_, smoothstep(.0105+ae,.0105-ae,eo)*.9*(1.-smoothstep(.004,.012,ae))); }
  float cr = plisFins(pr); b *= .80+.36*smoothstep(.0015,.0065,cr); x = b*uSty.y*.86; if((lo.x > .5 || !gl_FrontFacing) && !zCol) x *= yc > 0. && pr.y > yc-.07 ? .8 : .34; }
 else if(zo.x >= 1920. && zo.y >= 1536. && zo.y < 1664.){ float an = atan(pr.z, pr.y-1.715), n = n3(vec3(an*46., pr.x*150., 3.))*.65+n3(vec3(an*110., pr.x*260., 9.))*.35; x = pan*(.52+.78*n)*uSty.y; gPo = 1.; }`;
// le bouclier des troupes du joueur porte son fanion, à la place du soleil, de la fourmi, du cheval ou de la peau de bœuf
const ECU = `
 bool lanieres = zo.x >= 1280. && zo.x < 1536. && zo.y > 1056. && zo.y < 1264.; if(mien || chef) gMi = gEt > .5 || lanieres && me < .35 || zo.x >= 1920. && zo.y >= 1536. && zo.y < 1664. ? 1. : 0.;
 if((mien || chef) && lanieres && zo.y < 1196.) x = mix(x, eq*(L*1.95)*(.85+.3*hs(has+3.)), (1.-smoothstep(.25,.7,ma.r))*(1.-me)); // les lanières de lin de la jupe, teintes elles aussi
 { vec2 ex = dFdx(vMapUv)*8.6, ey = dFdy(vMapUv)*8.6; if(zo.y >= 1536. && zo.x < 512. && mien){ bool ro = zo.x < 256. || zo.y < 1792.; vec2 ce = vec2(zo.x < 256. ? 128. : 384., zo.y < 1792. ? 1664. : 1920.), ec = (zo-ce)/(ro ? 109. : 122.); float re = length(ec);
  if(!ro || re < 1.){ vec3 em = textureGrad(uEcu, ec*.5+.5, ex, ey).rgb; float us = n3(pr*vec3(19.,23.,19.)+has), ra = n3(pr*vec3(90.,30.,90.)+has*2.); em = max(mix(vec3(dot(em, vec3(.3,.55,.15))), em, 1.28), 0.)*(1.36+.30*(us-.5)*2.)*(.90+.20*hs(has+5.)); em = em/(1.+.42*max(em.r, max(em.g, em.b))); em *= mix(1., .80, smoothstep(.70,1.,re)*float(ro)); em = mix(em, vec3(.30,.20,.10), smoothstep(.80,.92,ra)*smoothstep(.45,.75,us)*.55); x = em; gSt = 1.; gEc = 1.; gMi = .8; gRs = .56; gMs = 0.; gM = 0.; } } }`;
const RELIEF = `
#ifndef LOIN
if(gEt > .5){ vec3 gx = dFdx(-vViewPosition), gy = dFdy(-vViewPosition); float he = plisFins(vRepos), hx = dFdx(he), hy = dFdy(he); normal = nonPerturbedNormal; vec3 r1 = cross(gy, normal), r2 = cross(normal, gx); float de = dot(gx, r1); normal = normalize(abs(de)*normal-sign(de)*(hx*r1+hy*r2)*1.15); }
else if(gPo > .5) normal = normalize(mix(nonPerturbedNormal, normal, .5));
else if(gEc > .5) normal = nonPerturbedNormal;
#endif
`;
// En plein soleil, une peau claire brûlait : plus de grain, plus de joues, un aplat crème. La lumière reçue plafonne en douceur, le teint et ses détails restent
const PLEIN_SOLEIL = `
#if NUM_DIR_LIGHTS > 0
if(gTe > .5 && gTe < 1.5 && (vTete.z > .3 || gTe > 1.2)){ float nS = dot(normalize(vNormal), directionalLights[0].direction), dS = smoothstep(.02, .68, nS); reflectedLight.directDiffuse *= dS*mix(vec3(1.22,.86,.72), vec3(1.), dS); reflectedLight.directSpecular *= dS; } // en lumière rasante le soleil glisse sur la joue et le nez, réchauffé par la peau : jamais une tache au bord net
#endif
if(gTe > .5 && gTe < 1.5 && gF9 > .4 && gHum < .5){ float aS = max(dot(diffuseColor.rgb, vec3(.3,.5,.2)), .02), kS = dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse, vec3(.3,.5,.2))/aS, eS = max(0., kS-.46), cS = smoothstep(.17, .32, dot(uTon, vec3(.3,.5,.2))), rS = kS > .46 ? mix(1., (.46+eS/(1.+eS/.42))/kS, cS) : 1.; reflectedLight.directDiffuse *= rS; reflectedLight.indirectDiffuse *= rS; reflectedLight.directSpecular *= mix(.55, mix(1., rS, .6), cS); }
if(uBlc > 0. && gTe > .5 && gTe < 1.5){ vec3 aB = max(diffuseColor.rgb, vec3(.01)); reflectedLight.directDiffuse = aB*blanchir(reflectedLight.directDiffuse/aB); reflectedLight.indirectDiffuse = aB*blanchir(reflectedLight.indirectDiffuse/aB); reflectedLight.directSpecular = blanchir(reflectedLight.directSpecular); reflectedLight.indirectSpecular = blanchir(reflectedLight.indirectSpecular); }`;
const LUEUR = `
{ float nv = 1.-clamp(dot(normal, normalize(vViewPosition)), 0., 1.); totalEmissiveRadiance += gPe*diffuseColor.rgb*(vec3(.045,.016,.008)+vec3(.12,.065,.040)*nv*nv) + gEt*diffuseColor.rgb*.22*nv*nv*nv; }`;
// type (1 métal, 2 cuir ou lin), taille, rugosité, éclat ; puis la zone de l'atlas et la couleur
const ANAT = [1024, 128, 1280, 512], LIN = [1536, 128, 1664, 512], BRZ = [.52, .285, .092], CUIRASSES = Object.fromEntries([...'hoplite myrmidon dardanien cavalier'.split(' ').map(k => [k, [[1, 1, .40, .94], ANAT, BRZ]]), ...'achille hector agamemnon menelas diomede enee patrocle idomenee'.split(' ').map(k => [k, [[1, 1, .40, .94], ANAT, BRZ]]), ...['garde'].map(k => [k, [[2, 1, .84, 0], LIN, [.629, .521, .374]]]), ...['ajax', 'hephaistos'].map(k => [k, [[2, 1.03, .67, 0], [1408, 1536, 1536, 1664], [.129, .052, .018]]])]);
const CIVILS = new Set(['villageois', 'ouvrier', 'ancien', 'villageoise', 'paysanne', 'matrone']);
const STYLES = {
  hoplite: [1.9, .90, 0, 0, BZ], myrmidon: [1.5, .92, 0, 0, SB], archer: [1.8, .94, 0, 0, BZ], cavalier: [1.8, .90, 0, 0, BZ], 
  villageois: [1.6, 1.2, 0, 0, BZ], villageoise: [1.6, 1.25, 0, 0, BZ], ouvrier: [1.6, 1.12, 0, 0, BZ], ancien: [1.6, 1.15, 0, 0, BZ], paysanne: [1.6, 1.2, 0, 0, BZ], matrone: [1.6, 1.25, 0, 0, BZ], cocher: [1.6, 1.15, 0, 0, BZ],
  garde: [1.5, .98, 0, 0, RG], dardanien: [1.5, 1.0, 0, 0, RG], archerTroyen: [1.5, 1.0, 0, 0, RG], amazone: [1.7, 1.18, 0, 0, BZ], cyclope: [1.0, .82, 0, 0, SB],
};
const STH = { achille: [2.3, 1.22, 0, 0, DO], agamemnon: [2.1, 1.15, 0, 0, DO], hector: [1.9, 1.10, 0, 0, RG], ares: [1.5, 1.05, 0, 0, SB], hades: [1.2, 1.0, 0, 0, SB], zeus: [2.4, 1.30, 0, 0, DO], hera: [2.2, 1.22, 0, 0, DO], athena: [2.3, 1.22, 0, 0, DO], apollon: [2.3, 1.28, 0, 0, DO] }, STD = [1.9, 1.18, 0, 0, BZ];
export async function chargerSoldats(suivi) {
  const base = new URL('../donnees/', import.meta.url); const tl = new THREE.TextureLoader();
  const tex = (f, srgb) => new Promise((ok, ko) => tl.load(new URL(f, base).href, t => { t.flipY = false; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; ok(t); }, undefined, ko));
  const [meta, bin, metaH, binH, map, mat, rel, emb] = await Promise.all([
    fiche('soldats'),
    prendre('soldats', suivi), fiche('heros'), prendre('heros', suivi),
    tex('soldats-couleur.webp', true), tex('soldats-matiere.webp'), tex('soldats-relief.webp'), tex('soleil.png'), chargerTetes(base, suivi),
  ]), [metaM, binM] = await Promise.all([fiche('hommes'), prendre('hommes', suivi)]); const [metaN, binN, , metaD, binD] = NYMPHES ? await Promise.all([fiche('nymphes'), prendre('nymphes', suivi), chargerChevelures(suivi), fiche('dame'), prendre('dame', suivi)]) : [null, null]; const trois = k => Promise.all([tex(k + '-couleur.webp', true), tex(k + '-relief.webp'), tex(k + '-matiere.webp')]), atlas = { h: await trois('hommes'), f: NYMPHES ? await trois('femmes') : null }; const [metaC, binC] = await Promise.all([fetch(new URL('chutes.json', base)).then(r => r.json()), fetch(new URL('chutes.bin', base)).then(r => r.arrayBuffer())]);
  const Ty = { Int16Array, Int8Array, Uint16Array, Uint8Array }, lire = k => { const [q, b] = k in metaM.table ? [metaM, binM] : k in meta.table ? [meta, bin] : metaN && k in metaN.table ? [metaN, binN] : [metaH, binH], [o, n, c] = q.table[k]; return new Ty[c](b, o, n); }; Object.assign(meta.types, metaH.types, metaN?.types, metaM.types);
  const os = {}; for (const r of ['h', 'f']) { const F = lire('os_' + r), G = meta.rigs[r]; const X = metaC[r], L = meta.os * 12, g0 = G.clips.gardeEpee.start * L, lue = i => Float64Array.from(F.subarray(i * L, (i + 1) * L), THREE.DataUtils.fromHalfFloat), E = forger(X.repos, G.tenue || lue(G.clips.gardeEpee.start), G.clips, lue, r === 'h' ? { ...GESTES_G, ...GESTES_S, ...GESTES_F, ...GESTES_FH } : GESTES_F), exF = r === 'f' && metaN ? lire('ex_f') : [], dF = F.length + (X.images + E.n) * L, daF = r === 'f' && metaN ? new Uint16Array(binD) : [], H = new Uint16Array(dF + exF.length + daF.length); H.set(exF, dF); H.set(daF, dF + exF.length); H.set(F); H.set(new Uint16Array(binC, X.debut * 2, X.images * L), F.length); H.set(E.H, F.length + X.images * L); for (const k in X.clips) G.clips[k] = { ...X.clips[k], start: X.clips[k].start + G.images }; for (const k in E.clips) G.clips[k] = { ...E.clips[k], start: E.clips[k].start + G.images + X.images }; if (exF.length) for (const [k, c] of Object.entries(metaN.clips_f)) G.clips[k] = { ...c, start: c.start + dF / L }; if (daF.length) for (const [k, c] of Object.entries(metaD.clips)) G.clips[k] = { ...c, start: c.start + (dF + exF.length) / L }; /* des mouvements filmés sur une vraie femme : outils/personnages/mouvements */ const n = r === 'h' ? 80 : 20, dl = derouler(H, meta.os, G.clips, null, n); os[r] = dl.os; G.clips = dl.clips; preparerChutes(r, dl.D, dl.clips, dl.os, dl.fin, n, X.repos); ancrer(r); } Os.rig = n => meta.types[n]?.rig;
  const geos = {}, mats = {}, clips = {}, loin = {}, matsLoin = {};
  for (const nom of [...Object.keys(meta.types), ...Object.values(VISAGES).flat()]) {
    const n = nom.split('~')[0], seul = nom !== n, T = meta.types[n]; if (!T || seul && !teteDe(nom)) continue; const NF = T.neuf ? atlas[T.rig] : null, lu = T.tenue ? vetir(lire, n, T) : k => lire(n + k), P = lu('_p'), p = new Float32Array(T.sommets * 3); for (let i = 0; i < T.sommets; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = P[i * 4 + k] / 32767 * 3.2;
    const at = { position: new THREE.BufferAttribute(p, 3), normal: new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(lu('_n'), 4), 3, 0, true), uv: new THREE.BufferAttribute(lu('_u'), 2, true), aOs: new THREE.BufferAttribute(lu('_j'), 4), aPoids: new THREE.BufferAttribute(lu('_w'), 4, true) };
    if (NF) { at.aTete = new THREE.BufferAttribute(lu('_t'), 4, true); at.aVie = new THREE.BufferAttribute(lu('_v'), 4); } const TT = teteDe(nom), MT = TT && matiereTete(nom); let ats = at, idx = [0, 1, 2].map(l => T.lods && l >= T.lods || seul && l ? null : lu('_i' + l)); if (TT && !T.entier) [ats, idx] = poserTete(nom, at, idx);
    geos[nom] = idx.map(I => { if (!I) return null; const g = new THREE.BufferGeometry(); for (const k in ats) g.setAttribute(k, ats[k]); g.setIndex(new THREE.BufferAttribute(I, 1)); return g; });
    const PX = T.expr ? expressions(lu('_m'), T.expr) : null, PH = !PX && TT?.expr ? expressions(gestesDe(TT), TT.expr) : null; if (PX) MT.uTete.value.w = T.nue === 2 ? -1 : T.nue ? 0 : 1, MT.uTete.value.y = 1.12; matiereDe(n); const NH = NF && T.rig === 'h', HN = NH && PH && TT.neuve, CH = NF && !NH ? FIGURE : CHAIR[n], NY = meta.types[n].rig === 'f' && CH, VT = NF ? VENT_FIGURE(false) : VENT, ST = STYLES[n] || STH[n] || STD, sty = { value: new THREE.Vector4(...ST.slice(0, 4)) }, tm = { value: new THREE.Vector3(...ST[4]) }; const m = new THREE.MeshStandardMaterial({ map: NF ? NF[0] : map, normalMap: NF ? NF[1] : rel, roughnessMap: NF ? NF[2] : mat, metalnessMap: NF ? NF[2] : mat, roughness: 1, metalness: 1, envMapIntensity: ST[3] ? 1.5 : 2.6, side: NF ? THREE.DoubleSide : THREE.FrontSide, shadowSide: NF ? THREE.BackSide : null, alphaToCoverage: !!NF });
    const paire = habiller(m, os[T.rig], { jambes: true, sommet: (NF ? '\nattribute vec4 aVie;\n' : '') + (NF && NY ? TOMBER + '\n' : '') + (TT ? '\nuniform vec4 uCasq; uniform vec3 uReneP;\n' : '') + (PX || PH ? DECL_PARLER + '\n' : ''),
      pos: { normale: 'vec4 pR = vec4(position, 1.); vec3 nR = normal; ' + (NY ? NF ? VENT_FIGURE() : '' : JUPE(T.rig === 'f', NH)) + (PX || HN ? PARLER : PH ? PARLER_HEROS : '') + (TT ? TOURNER : '') + GLSL_NORMALE.replace(/, normal\)/g, ', nR)'), place: (NF && NY ? pendre : x => x)(GLSL_POS).replace('vec4 pR = vec4(position, 1.); PRE_POS', (NY && !NF ? VT : '') + (TT ? (PX ? '' : HN ? VIVRE_MECHES : VIVRE(!NY)) + SOUS_CASQUE + PLACER_TETE : '')) }, ombre: NY ? (NF ? pendre : x => x)(GLSL_POS_OMBRE).replace('vRepos = position;', VT + ' vRepos = position;') : null,
      fragDecl: DECL_HABITS + 'uniform vec4 uSty; uniform vec3 uMt; float gM = 0.; float hs(float n){ return fract(sin(n*91.345)*47453.5453); }' + (CH ? '\n' + DECL : MATIERES(T.rig)) + (TT ? DECL_TETE : '') + (HN ? DECL_HEROS : TT && CH !== FIGURE ? GRAIN : '') + (CH === FIGURE ? ENCOLURE : '') + (PX ? 'uniform vec3 uIris;' : ''),
      frag: `{ vec4 ma = texture2D(roughnessMap, vRoughnessMapUv); ${LIRE_HABITS} float has = floor(vInst.w); vec3 c = diffuseColor.rgb; float L = dot(c, vec3(.3,.5,.2)); float me = smoothstep(.35,.75,ma.b); gM = me;
 vec3 acier = c*uMt*uSty.x; vec3 etoffe = c*uSty.y*(.86+.28*hs(has)); vec3 x = mix(etoffe, acier, me); x = mix(x, eq*(L*2.75)*(.85+.3*hs(has+3.)), smoothstep(.25,.7,ma.r));
 if(uSty.w > .5){ float ro = sin(vRepos.x*41.+has)*sin(vRepos.y*37.)*sin(vRepos.z*43.+has); x = mix(x, x*vec3(1.35,.72,.45), me*smoothstep(.05,.45,ro)*.8); }
 ${CH ? '' : (NH ? `if(vTete.x < .56 && vTete.z < .3){ ${HOMME} } else {` : '') + PEINDRE(CIVILS.has(n)) + SCULPTER + ECU + (NH ? ' }' : '')} diffuseColor.rgb = x; ${CH || ''} ${PX ? PEAU : HN ? TETE_HEROS + (n === 'agamemnon' ? BANDES : '') : TT ? (NY ? POSER_NYMPHE(POSER) : POSER) + (CH ? ' if(gTe > .5){ gRu = gHum > .5 ? .14 : gHum < 0. ? mix(.52, 1., -gHum) : .52; gMe = 0.; gE = uLune*diffuseColor.rgb*(gTe < 1.5 ? .16 : .09); if(uTete.x < -.5 && gTe < 1.5 && gHum < .5) gE += diffuseColor.rgb*vec3(.085,.030,.014); }' : ' if(gTe > .5){ gPe = gTe < 1.5 ? 1. : 0.; gPo = gTe < 1.5 || gTe > 2.5 ? 0. : 1.; gEt = 0.; gM = 0.; if(gTe > 1.5 && uTete.x < -.5){ gSt = 1.; gMs = gTe > 2.5 ? .62 : 0.; gRs = gTe > 2.5 ? .36 : .70; } }') : ''} ${CH ? '' : 'if(gPe > .5){ float lp = dot(diffuseColor.rgb, vec3(.35,.55,.10)); diffuseColor.rgb = mix(vec3(lp), diffuseColor.rgb, TEINT_VRAI)*vec3(.97,.95,.92); }'.replace('TEINT_VRAI', TT && NH ? '(uTete.x < -.5 ? 1. : .86)' : '.86')} }`, // la chair : hâlée, pas orange
      rug: 'roughnessFactor = clamp(roughnessFactor*(uSty.w > .5 ? 1.15 : mix(1.,.82,gM)), .22, 1.);' + (CH ? ' if(gRu >= 0.) roughnessFactor = gRu;' : ' if(gPe > .5) roughnessFactor = .60; ' + (TT ? 'if(gHum > .5) roughnessFactor = .14; ' : '') + 'if(gPo > .5) roughnessFactor = .52; if(gEt > .5) roughnessFactor = .93; if(gSt > .5) roughnessFactor = gRs;'),
    });
    const ob = paire[0].onBeforeCompile; paire[0].onBeforeCompile = (s, r) => { ob(s, r); s.uniforms.uSty = sty; s.uniforms.uMt = tm; s.uniforms.uStat = matiereDe(n); s.uniforms.uEcu = { value: texEcu() }; { const K = CUIRASSES[n] || [[0, 1, 0, 0], [0, 0, 0, 0], [0, 0, 0]]; s.uniforms.uCui = { value: new THREE.Vector4(...K[0]) }; s.uniforms.uCuiZ = { value: new THREE.Vector4(...K[1]) }; s.uniforms.uCuiC = { value: new THREE.Vector3(...K[2]) }; } s.uniforms.uCol = { value: COLS[nom] || new Float32Array(7) }; s.uniforms.uTonK = { value: TT ? new THREE.Vector3(TT.ton[0] / .431, TT.ton[1] / .184, TT.ton[2] / .078).multiply(MT.uHale.value).multiplyScalar(MT.uTete.value.y) : new THREE.Vector3() }; if (PH) Object.assign(s.uniforms, PH); if (HN) Object.assign(s.uniforms, { uIris: { value: new THREE.Vector3(...TT.iris) }, uLev: { value: TT.levre } }); if (PX) Object.assign(s.uniforms, PX, { uIris: { value: new THREE.Vector3(...(TT.iris || [.14, .09, .045])) }, uLev: { value: TT.levre || 1.57 }, uOurlet: { value: T.ourlet || 0 }, uOurV: { value: T.ourlet || 0 } }); if (TT) { MT.montrer?.(); for (const k in MT) if (k !== 'montrer') s.uniforms[k] = MT[k]; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aTete, iReg;' + (NF ? '' : ' attribute vec4 aVie;') + ' uniform vec3 uOeil, uNuque; uniform float uOurV; varying vec4 vTete;').replace(RANGEE, q => q + (NF && NY ? ' if(iAnim.w > 2. && aTete.z < .3 && int(aVie.w+.5) != 8 && int(aTete.x*8.+.5) == 4) pR.xyz += (vec3(0., 1.688, -.030)-pR.xyz)*.034; /* le fond des cheveux se serre contre le crâne, sous les brins */' : '')).replace('#include <project_vertex>', 'vTete = aTete;' + (NF && NY ? ' if(iAnim.w > 2. && aTete.z < .3 && int(aVie.w+.5) != 8 && int(aTete.x*8.+.5) == 4) vTete.w = aTete.w > .1 || aVie.z > 0. ? 9. : -.2; /* ses brins sont dessinés un par un (chevelure.js) : il ne reste ici que le fond, contre le crâne ; les cils (aVie.w = 8) restent */' : '') + '\n#include <project_vertex>' + (NF && NY ? '\n{ float rF = ' + (PX ? 'abs(aTete.z-.36) < .03 ? .14*(1.-.95*smoothstep(.0, .35, dot(mM[2], normalize(cameraPosition-iPos.xyz)))*(uOurV > 0. ? smoothstep(.02, -.03, position.y-uOurV) : smoothstep(.0, .05, .870-15.*(position.x-.105)*(position.x-.105)-position.y))) : aTete.z < .3 && aTete.x > .2 && aTete.x < .3 && position.y < .9 ? .34*smoothstep(.0, .09, -dot((mM*vec3(position.x, 0., position.z+.02)).xz, normalize((cameraPosition-iPos.xyz).xz)))' : 'aTete.x > .06 && aTete.x < .19 && abs(aTete.y-.30) < .05 ? .20') + ' : 0.; if(rF > 0.){ vec4 jF = projectionMatrix*(mvPosition-vec4(0., 0., rF*iRot.z*smoothstep(.06, .15, position.y), 0.)); gl_Position.z = jF.z/jF.w*gl_Position.w; } } // la jambe reste derrière la robe : quand elle avance, elle ne passe pas au travers. Vue de face, dans l\'ouverture, rien ne la couvre : elle garde sa place, sinon le pan de derrière perce en pointillés. Le pan le plus loin de l\'œil recule tout entier ; choisi pli par pli, il laissait des traits sombres dans les plis' : '')); } if (NF) s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', `#ifdef USE_SHADOWMAP
{ float cN = ${NY ? 'aTete.z < .3 && abs(aTete.x-.25) < .03 ? smoothstep(1.09, 1.15, position.y) : aTete.z > .45 && aTete.z < .55 ? 1.4*smoothstep(1.53, 1.57, position.y)*smoothstep(-.02, .03, position.z) : 0.' : 'smoothstep(1.36, 1.44, position.y)*(1.-smoothstep(1.55, 1.61, position.y))*(aTete.z > .45 && aTete.z < .55 || aTete.z < .3 && abs(aTete.x-.125) < .03 ? 1. : 0.)'}; worldPosition.xyz += inverseTransformDirection(transformedNormal, viewMatrix)*.04*cN; } // au pied du cou des hommes et au corsage des femmes, l'ombre se lit un peu au-dessus de la peau : deux surfaces s'y touchent et se feraient de l'ombre en facettes
#endif
#include <shadowmap_vertex>`); if (!CH) s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(gPe+gPo+gEt > .5) metalnessFactor = 0.; if(gSt > .5) metalnessFactor = gMs;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + RELIEF + (TT ? (HN ? RELIEF_HEROS : RELIEF_TETE) + LUSTRE('vTete.x') : '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (PH ? LUEUR.replace('vec3(.045,.016,.008)', 'vec3(.085,.039,.023)') : LUEUR) + (HN ? 'totalEmissiveRadiance += gE;' : '')); if (TT) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 = gF9;'); if (CH && TT) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (PX ? RELIEF_PEAU : RELIEF_TETE) + (NF ? LUSTRE('vMapUv.x') : '')); if (NF && TT) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + (PX || HN ? PLEIN_SOLEIL : '') + SATIN); if (PX) for (const q of ['vertexShader', 'fragmentShader']) s[q] = s[q].replace('varying vec3 vRepos', 'centroid varying vec3 vRepos'); /* au bord d'un pli, la coupe du vêtement se lit dans la facette, pas à côté : sinon des pointillés */ if (CH) s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(gMe >= 0.) metalnessFactor = gMe;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gE;'); }; mats[nom] = paire; clips[nom] = meta.rigs[T.rig].clips; if (geos[nom][1]) { loin[nom] = await alleger(geos[nom][2] || geos[nom][1], 440); if (loin[nom] !== (geos[nom][2] || geos[nom][1])) matsLoin[nom] = [matLoin(paire[0]), paire[1]]; }
  }
  return { geos, mats, loin, matsLoin, clips, os, pas: meta.pas, continu: true, capes: { hl: cape(os.h, emb, 6, 7), fl: cape(os.f, emb, 6, 7), h: cape(os.h, emb), f: cape(os.f, emb), r: cape(os.h, emb, 12, 8), a: cape(os.f, emb, 12, 8) }, rig: n => meta.types[n].rig, visages: VISAGES };
}

/* ================= LE GIBIER ET LES MOUTONS ================= */
export async function chargerBetes(suivi) {
  const base = new URL('../donnees/', import.meta.url), [meta, bin, map] = await Promise.all([fetch(new URL('betes.json?v=6', base)).then(r => r.json()), prendre('betes', suivi), new Promise((ok, ko) => new THREE.TextureLoader().load(new URL('betes.webp?v=6', base).href, t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ok(t); }, undefined, ko))]);
  const Ty = { Int16Array, Int8Array, Uint16Array, Uint8Array }, lire = k => { const [o, n, c] = meta.table[k]; return new Ty[c](bin, o, n); }, h = lire('os'), tous = {}; for (const n in meta.types) for (const k in meta.types[n].clips) tous[n + '/' + k] = meta.types[n].clips[k]; const dl = derouler(h, meta.os, tous), os = dl.os, geos = {}, clips = {};
  for (const n in meta.types) { const T = meta.types[n], P = lire(n + '_p'), p = new Float32Array(T.sommets * 3); for (let i = 0; i < T.sommets; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = P[i * 4 + k] / 32767 * 3.2; const at = { position: new THREE.BufferAttribute(p, 3), normal: new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(lire(n + '_n'), 4), 3, 0, true), uv: new THREE.BufferAttribute(lire(n + '_u'), 2, true), aOs: new THREE.BufferAttribute(lire(n + '_j'), 4), aPoids: new THREE.BufferAttribute(lire(n + '_w'), 4, true) }; geos[n] = [0, 1].map(l => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(lire(n + '_i' + l), 1)); return g; }); clips[n] = Object.fromEntries(Object.keys(T.clips).map(k => [k, dl.clips[n + '/' + k]])); }
  const mats = habiller(new THREE.MeshStandardMaterial({ map, roughness: .92, envMapIntensity: 2.2 }), os, { frag: '{ float L = dot(diffuseColor.rgb, vec3(.34)); vec3 fauve = L*mix(vec3(1.82,1.02,.44), vec3(1.55,1.05,.56), vInst.y); float so = smoothstep(.12,.30, max(diffuseColor.r-diffuseColor.b,0.)/max(L*2.,.02)); diffuseColor.rgb = mix(diffuseColor.rgb, fauve, so)*vInst.x; }' }); return { geos, mats, clips };
}

/* Capes : un drap accroché aux épaules, qui tombe, ondule et s'envole avec la vitesse.
   iVar.x choisit la coupe : 0 garde, 1 cavalier, 2 héros, 3 pèlerine ; 10 de plus, elle porte le fanion de la cité */
function cape(os, emb, nu = 26, nv = 16) { // les cavaliers portent la même, en moins de mailles
  const p = [], c = [], n = [], jo = [], we = [], id = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv; p.push(u * .185, 1.515 - .035 * u * u, -.165 + .085 * u * u); c.push(u, v); n.push(0, 0, -1); jo.push(3, 0, 0, 0); we.push(1, 0, 0, 0); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; id.push(a, a + 1, b, a + 1, b + 1, b); }
  const G = new THREE.BufferGeometry(); G.setIndex(id); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('aC', new THREE.Float32BufferAttribute(c, 2)); G.setAttribute('aOs', new THREE.Float32BufferAttribute(jo, 4)); G.setAttribute('aPoids', new THREE.Float32BufferAttribute(we, 4));
  const sommet = `
attribute vec2 aC; varying vec2 vC; varying float vOmb; float gPli = 0.; uniform vec3 uReneP; uniform vec4 uBou, uBouN;
const float C_L[6] = float[6](1.08, 1.12, 1.28, .62, .70, 1.10); const float C_E[6] = float[6](.13, .22, .26, .15, .10, .16); const float C_M[6] = float[6](0.,1.,1.,0.,0.,0.); const float C_Z[6] = float[6](.205,.205,.175,.180,.190,.215);
vec3 drap(vec4 a, vec4 b, vec4 c, float u, float v){
  int k = int(mod(iVar.x, 10.)+.5); float L = C_L[k], e = iSou.y, mo = C_M[k], ph = iAnim.w*40.; float g = nappe(iPos.xz); float el = max(mo > .5 ? smoothstep(.10,.62,e) : smoothstep(.08,.48,e)*.72, g*.46*(1.-smoothstep(.72,.25,b.y)));
  vec4 p = vec4(u*(k == 5 ? .26 : .19), 1.525-.045*u*u, -C_Z[k]+.11*u*u, 1.); vec3 P = vec3(dot(a,p),dot(b,p),dot(c,p)); vec3 bas = -vec3(a.y,b.y,c.y), dos = -vec3(a.z,b.z,c.z);
  vec3 A = mix(vec3(u*C_E[k], -1., -.15), vec3(u*C_E[k]*.8, -.30, -1.), el), B = mix(vec3(0.,0.,-.05), vec3(0.,-.34,.10), el);
  float couche = smoothstep(.72,.25,-bas.y); A = mix(A, bas+dos*.06+vec3(u*.12,0.,0.), couche); B *= 1.-couche;
  vec3 o = L*(A*v + B*v*v); float w = iSou.x; vec3 cote = vec3(a.x,b.x,c.x); o += cote*(iSou.z*L*v*v*1.05); vec2 vt = ventDe()*g*(1.-couche); o += (cote*vt.x+dos*max(-vt.y,-.15))*L*v*v*(.62+.20*sin(uT*3.3+ph))*(1.-.45*el);
  float pli = (sin(u*10.5+ph+.5*sin(v*2.+ph))*.040+sin(u*19.+ph*2.)*.013)*smoothstep(-.1,.5,v)*(1.-.25*el); gPli = pli/.045; o += dos*(-pli)*(.4+.6*v)*(1.+el); o -= cote*u*.05*v*(1.-el);
  float fo = .4*g+e; float bd = 1.+.45*u*u, cl = v*sqrt(v+.02); o.y += L*el*(cl*bd*((.045+.140*el)*sin(w*1.15-v*6.0+u*.8)+.060*el*sin(w*1.9-v*8.8-u*1.9+1.))+v*v*(iSou.w*.85+.07*el)); o.z += v*v*L*(.040+.050*fo)*sin(w*.8-v*2.4+1.+u*.9); o.x += v*v*L*(.036+.110*fo)*sin(w*.66-v*2.6+u*.8+2.);
  vec3 q = P + o;
  if(mo > .5){ // à cheval : au vent quand il court, posée sur le troussequin et la croupe quand il s'arrête
    float lim = mix(1.06, .92, smoothstep(-.28,-.60,q.z))-.12*u*u; float d = lim-q.y; if(d > -.08 && q.z > -1.05){ float s = d < .08 ? (d+.08)*(d+.08)/.32 : d; q.y += s; q.z -= s*.5; }
    float s = L*v; vec2 p1 = vec2(1.085,-.305), p2 = vec2(.965,-.64), p3 = vec2(.74,-.87), g = s < .46 ? mix(P.yz, p1, s/.46) : s < .80 ? mix(p1, p2, (s-.46)/.34) : s < 1.10 ? mix(p2, p3, (s-.80)/.30) : p3-vec2(s-1.10, .02);
    float ct = smoothstep(.15,.65,s); vec3 r0 = vec3(P.x+u*.15*v+iSou.z*.10*v*v, g.x-.20*u*u*ct+(pli*.8+.012*sin(w*.7-v*3.))*ct, g.y-pli*(1.-ct)); q = mix(r0, q, el);
    if(uBouN.w > .01 && distance(iPos.xz, uReneP.xz) < .9){ vec3 k_ = q-uBou.xyz; float h_ = dot(k_, uBouN.xyz), r_ = length(k_-h_*uBouN.xyz); q -= uBouN.xyz*max(0., h_+.05)*(1.-smoothstep(uBou.w-.03, uBou.w+.20, r_))*uBouN.w; } } // le bouclier pendu dans le dos la plaque ; elle ne s'envole qu'au-delà de son bord
  else { vec3 dz = vec3(a.z,b.z,c.z), r = q-vec3(a.w,b.w,c.w); float lx = abs(a.x*r.x+b.x*r.y+c.x*r.z), ly = a.y*r.x+b.y*r.y+c.y*r.z, li = .187+.042*smoothstep(1.18,1.06,ly)-.10*smoothstep(.15,.27,lx)+pli*.3, d = dot(dz, r)+li; if(d > -.02) q -= dz*((d < .02 ? (d+.02)*(d+.02)/.08 : d)*smoothstep(1.57,1.49,ly)); } // le vent la plaque sur le dos sans qu'elle entre dans la cuirasse ni dans le ceinturon
  q.y = max(q.y, .03+.02*sin(u*6.+v*9.)); return q; }
vec3 poserDrap(out vec3 nn){ vec4 a,b,c; osser(a,b,c); float e = .04; vec3 q = drap(a,b,c,aC.x,aC.y); vOmb = gPli; vec3 du = drap(a,b,c,aC.x+e,aC.y)-q, dv = drap(a,b,c,aC.x,aC.y+e)-q; nn = normalize(cross(du,dv)+vec3(0.,1e-5,0.)); vC = aC; return q*iRot.z; }`;
  const pos = { normale: 'mat3 mM = poseMonde(); vec3 nC; vec3 pC = poserDrap(nC); vRepos = position; vInst = iVar; vEclat = 0.; vec3 objectNormal = mM*nC;', place: 'vec3 transformed = mM*pC + iPos.xyz;' };
  const mats = habiller(new THREE.MeshStandardMaterial({ roughness: .88, side: THREE.DoubleSide, alphaMap: null }), os, {
    sommet, pos, ombre: 'mat3 mM = poseMonde(); vec3 nC; vec3 pC = poserDrap(nC); vRepos = position; vInst = iVar; vEclat = 0.; vec3 transformed = mM*pC + iPos.xyz;',
    fragDecl: 'varying vec2 vC; varying float vOmb; uniform sampler2D uEmb, uCape; uniform vec3 uTrait; float gB = 0.; float hc(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float nc(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hc(i),hc(i+vec2(1,0)),f.x),mix(hc(i+vec2(0,1)),hc(i+vec2(1,1)),f.x),f.y); }',
    frag: `{ bool mien = vInst.x > 9.5; int k = int(mod(vInst.x, 10.)+.5); vec3 eq = vec3(vInst.z, floor(vInst.y)/255., fract(vInst.y)); vec2 q = vC; float aa = max(fwidth(q.x), .004), av = max(fwidth(q.y), .003); float tr = .90+.10*sin(q.x*260.)*sin(q.y*300.)*(1.-smoothstep(.004,.02,aa));
 float usu = .80+.35*nc(q*vec2(5.,7.)+floor(vInst.w)); vec3 fa = texture2D(uCape, vec2(.5-q.x*.5, q.y)).rgb; vec3 c = mien ? fa*tr*usu*(k == 2 ? 1.25 : 1.75) : eq*tr*usu*(k == 2 ? .66 : 1.15);
 if(k == 4 || k == 5){ float bo = .90-.22*nc(vec2(q.x*7.+floor(vInst.w),1.))-.10*nc(vec2(q.x*19.,4.)); if(q.y > bo || (q.y > .45 && nc(q*vec2(6.,8.)+floor(vInst.w)*3.) > .83)) discard; c = mix(c*.55, vec3(.035,.028,.025), .45+.35*nc(q*9.)); }
 else { float bx = 1.-abs(q.x), by = 1.-q.y; float g = max(1.-smoothstep(.09-aa,.09+aa,bx), 1.-smoothstep(.05-av,.05+av,by)); float g2 = max((1.-smoothstep(.015,.015+aa,abs(bx-.15))), (1.-smoothstep(.007,.007+av,abs(by-.085)))*step(.09,bx)); g = max(g, g2*step(.05,by)*step(.09,bx)); if(k == 3) g *= .6; g = 1.-smoothstep(.032-av,.032+av,by); g = max(g, (1.-smoothstep(.006,.006+av,abs(by-.055)))); gB = g; c *= mix(.40, 1.22, smoothstep(-1.05, .95, -vOmb))*(1.-.18*q.y); c = mix(c, (mien ? uTrait*.62 : vec3(.52,.32,.09))*mix(.6, 1.1, smoothstep(-1., 1., -vOmb)), g*.85);
  if(k == 1){ vec2 e = vec2(-(q.x)*.95+.5, (q.y-(k == 0 ? .30 : .24))/(k == 2 ? .40 : .46)); float cr = cos(.48), sr = sin(.48); e = mat2(cr,-sr,sr,cr)*(e-.5)+.5; if(all(greaterThan(e, vec2(.02))) && all(lessThan(e, vec2(.98)))){ float m = texture2D(uEmb, e).a; c = mix(c, k == 2 ? vec3(.55,.33,.08) : vec3(.80,.74,.60), m*.92); } } }
 if(!gl_FrontFacing) c = mix(c*.55, vec3(.075,.036,.022), (1.-smoothstep(.10, .22, vC.y))*(1.-smoothstep(.45, .62, abs(vC.x)))); /* derrière le cou, la doublure est dans l'ombre : pas de pointe de couleur dans l'encolure */ diffuseColor.rgb = c; if(mien) gMi = .7; }`,
    rug: 'roughnessFactor = mix(.9, .5, gB);',
  });
  const ob = mats[0].onBeforeCompile; mats[0].onBeforeCompile = (s, r) => { ob(s, r); s.uniforms.uEmb = { value: emb }; s.uniforms.uCape = { value: texCape() }; s.uniforms.uTrait = { value: couleursFanion.trait }; };
  return { geo: G, mats };
}
