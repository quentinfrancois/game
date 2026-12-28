// Les créatures de légende, mises en image : Cerbère, le lion de Némée, le Minotaure, et les ailes de Pégase.
import * as THREE from '../lib/three.module.min.js';
import { prendre } from './donnees.js';
import { habiller, derouler, Troupe, Silhouette, temps } from './troupes.js';

const S = Math.sin, C = Math.cos, mel = (a, b, t) => a + (b - a) * t;

export async function chargerCreatures(suivi) {
  const base = new URL('../donnees/', import.meta.url), [meta, bin, map] = await Promise.all([fetch(new URL('creatures.json?v=1', base)).then(r => r.json()), prendre('creatures', suivi), new Promise((ok, ko) => new THREE.TextureLoader().load(new URL('creatures.webp?v=1', base).href, t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = false; ok(t); }, undefined, ko))]);
  const Ty = { Int16Array, Int8Array, Uint16Array, Uint8Array }, lire = k => { const [o, n, c] = meta.table[k]; return new Ty[c](bin, o, n); }, R = { map, geos: {}, os: {}, clips: {} };
  for (const n in meta.types) { const T = meta.types[n], P = lire(n + '_p'), p = new Float32Array(T.sommets * 3); for (let i = 0; i < T.sommets; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = P[i * 4 + k] / 32767 * 2.5; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(lire(n + '_n'), 4), 3, 0, true)); g.setAttribute('uv', new THREE.BufferAttribute(lire(n + '_u'), 2, true)); g.setAttribute('aOs', new THREE.BufferAttribute(lire(n + '_j'), 4)); g.setAttribute('aPoids', new THREE.BufferAttribute(lire(n + '_w'), 4, true)); g.setIndex(new THREE.BufferAttribute(lire(n + '_i'), 1)); R.geos[n] = g; if (T.os) { const d = derouler(lire(n + '_os'), T.os, T.clips); R.os[n] = d.os; R.clips[n] = d.clips; } }
  return R;
}

// le pelage : un grain fin de près, une lueur dans les yeux ; iVar.x éclaire, iVar.y couvre d'or, iVar.z rougit les yeux
const POIL = { fragDecl: 'float gLu = 0.; float hp(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float np(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hp(i),hp(i+vec2(1,0)),f.x),mix(hp(i+vec2(0,1)),hp(i+vec2(1,1)),f.x),f.y); }',
  frag: `{ gLu = 1.-diffuseColor.a; diffuseColor.a = 1.; vec2 q = vMapUv*vec2(1536.,512.); float fi = 1.-smoothstep(.15,1.1,max(fwidth(q.x),fwidth(q.y))*.8); float gr = np(q*vec2(.9,.34))*.6+np(q*vec2(2.1,.8))*.4; diffuseColor.rgb *= vInst.x*mix(1., .74+.52*gr, fi); }`,
  rug: 'roughnessFactor = .80;' };
const matPoil = (map, os) => { const p = habiller(new THREE.MeshStandardMaterial({ map, roughness: .8, envMapIntensity: 2.4 }), os, POIL), f = p[0].onBeforeCompile; p[0].onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.,.42,.07)*gLu*(1.1+vInst.z*2.2)*diffuseColor.rgb*2.6;'); }; return p; };

/* ---------- les ailes ----------
   Chaque plume part d'un point du bras et s'ouvre en éventail. Repliée, l'aile se couche le long du flanc ;
   ouverte, elle bat depuis l'épaule et la main suit avec un temps de retard. */
function plumes() {
  const pos = [], aP = [], aQ = [], aR = [], idx = []; let g = 7; const h = () => (g = (g * 16807) % 2147483647) / 2147483647;
  const plume = (cote, s, L, la, ao, af, dessus, ton) => { const nu = 2, nv = 7, d = pos.length / 3, r = h(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(0, 0, 0); aP.push(s, j / nv, i / nu * 2 - 1, cote); aQ.push(L * (.95 + r * .1), la, ao, af); aR.push(dessus, ton, r); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = d + j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } };
  for (const c of [-1, 1]) {
    for (let i = 0; i < 11; i++) { const t = i / 10; plume(c, mel(.64, 1, t), mel(1.02, 1.30, S(t * 2.2)) * (1 - .10 * t * t), .115 - .02 * t, mel(1.95, .34, Math.pow(t, .85)), mel(3.02, 2.92, t), .000 + t * .012, .10 + t * .22); }   // rémiges de la main
    for (let i = 0; i < 12; i++) { const t = i / 11; plume(c, mel(.05, .64, t), mel(.70, .98, t), .125, mel(2.75, 1.98, t), mel(3.0, 2.98, t), -.004 - .004 * (i % 2), .06 + .05 * h()); }                                      // rémiges du bras
    for (let i = 0; i < 17; i++) { const t = i / 16; plume(c, mel(.03, .97, t), mel(.44, .60, S(t * 2.6)), .105, mel(2.70, .62, t * t), 2.96, .022, .03 + .05 * h()); }
    for (let i = 0; i < 19; i++) { const t = i / 18; plume(c, mel(.02, .95, t), .32, .095, mel(2.62, .80, t * t), 2.90, .042, .02 + .04 * h()); }
    for (let i = 0; i < 21; i++) { const t = i / 20; plume(c, mel(0, .98, t), .19, .080, mel(2.5, 1.0, t), 2.84, .060, .02 * h()); }
  }
  const G = new THREE.BufferGeometry(); G.setIndex(idx); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); G.setAttribute('aP', new THREE.Float32BufferAttribute(aP, 4)); G.setAttribute('aQ', new THREE.Float32BufferAttribute(aQ, 4)); G.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 3)); return G;
}
const AILE = `
attribute vec4 aP, aQ; attribute vec3 aR; varying vec4 vPl; varying float vTon;
vec3 bras(float s, float o){ // le bras : épaule, coude, poignet, bout ; couché ou déployé
  vec3 E = mix(vec3(.13,.02,-.36), vec3(.54,.28,-.17), o), W = mix(vec3(.21,.14,.13), vec3(1.20,.40,.22), o), T = mix(vec3(.25,-.10,-.34), vec3(1.92,.34,.04), o); vec3 S0 = vec3(0.);
  return s < .33 ? mix(S0,E,s/.33) : s < .64 ? mix(E,W,(s-.33)/.31) : mix(W,T,(s-.64)/.36); }
vec3 battre(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x*c-p.y*s, p.x*s+p.y*c, p.z); }
vec3 aile(float lon, float lat, out vec3 dir){
  float o = iVar.x, s = aP.x, an = mix(aQ.w, aQ.z, o); vec3 d = vec3(sin(an), mix(-.30,.02,o), cos(an)); d = normalize(d); vec3 n = normalize(vec3(mix(.92,-.10,o), 1., .06)); vec3 l = normalize(cross(n, d));
  float L = aQ.x*mix(.70,1.08,o), w = aQ.y*mix(.80,1.,o)*pow(sin(clamp(.10+lon*.82,0.,1.)*3.14159), .45); vec3 p = bras(s, o)+n*(aR.x+.004*lat*lat); p += d*L*lon + l*lat*w*(1.-.25*step(0.,lat)*lon) - n*abs(lat)*w*.16;
  float pli = iVar.z*s*(.4+lon); p.y += L*lon*lon*mix(-.10, .06, o)+pli*.55; p.y += .010*sin(iVar.w*3.+s*9.+lon*3.)*lon*(1.+o*2.); p = battre(p, iVar.y*(.70+.55*s)*o); dir = d; return p; }`;
const POSE_AILE = `
vec4 oA, oB, oC; osser(oA, oB, oC); mat3 mM = poseMonde(); vec3 dd; float co = aP.w; vec3 p0 = aile(aP.y, aP.z, dd), p1 = aile(aP.y+.04, aP.z, dd), p2 = aile(aP.y, aP.z+.08, dd); vec3 nA = normalize(cross(p1-p0, p2-p0)+vec3(0.,1e-5,0.)); if(nA.y < 0.) nA = -nA;
vec3 ra = vec3(.17, 1.50, .16); vec4 pR = vec4(vec3((ra.x+p0.x)*co, ra.y+p0.y, ra.z+p0.z), 1.); vec3 nR = vec3(nA.x*co, nA.y, nA.z); vRepos = p0; vInst = iVar; vPl = vec4(aP.x, aP.y, aP.z, aR.z); vTon = aR.y;`;

export class Creatures {
  constructor(cr, so, ch, sc) {
    this.cr = cr; this.so = so; this.ch = ch; this.tr = {}; this.sil = {};
    for (const k of ['cerbere', 'lion']) { this.tr[k] = new Troupe(cr.geos[k], matPoil(cr.map, cr.os[k]), 3, sc); this.sil[k] = new Silhouette(cr.geos[k], cr.os[k], 3, sc); }
    this.tete = new Troupe(cr.geos.taureau, matPoil(cr.map, so.os.h), 3, sc); this.silT = new Silhouette(cr.geos.taureau, so.os.h, 3, sc);
    // les ailes prennent les os du garrot : elles suivent la course sans jamais flotter
    const G = plumes(), P = ch.geos[0].attributes.position.array, J = ch.geos[0].attributes.aOs.array, W = ch.geos[0].attributes.aPoids.array, N = G.attributes.position.count, jo = new Float32Array(N * 4), we = new Float32Array(N * 4); let v = 0, m = 9; for (let i = 0; i < P.length / 3; i++) { const d = P[i * 3] ** 2 + (P[i * 3 + 1] - 1.55) ** 2 + (P[i * 3 + 2] - .12) ** 2; if (d < m) { m = d; v = i; } } for (let i = 0; i < N; i++) for (let q = 0; q < 4; q++) { jo[i * 4 + q] = J[v * 4 + q]; we[i * 4 + q] = W[v * 4 + q]; } G.setAttribute('aOs', new THREE.BufferAttribute(jo, 4)); G.setAttribute('aPoids', new THREE.BufferAttribute(we, 4));
    const place = 'vec3 transformed = mM*(vec3(dot(oA,pR),dot(oB,pR),dot(oC,pR))*iRot.z)+iPos.xyz;';
    this.aile = new Troupe(G, habiller(new THREE.MeshStandardMaterial({ roughness: .62, side: THREE.DoubleSide, envMapIntensity: 1.9 }), ch.os, { sommet: AILE, pos: { normale: POSE_AILE + ' vEclat = iRot.w; vec3 objectNormal = mM*vec3(dot(oA.xyz,nR),dot(oB.xyz,nR),dot(oC.xyz,nR));', place }, ombre: POSE_AILE + ' vEclat = 0.; ' + place,
      fragDecl: 'varying vec4 vPl; varying float vTon; float hb(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }',
      frag: `{ float t = vPl.y, u = vPl.z, f = 1.-smoothstep(.02,.22,fwidth(u)); float bord = .93+.07*sin(t*46.+vPl.w*30.+abs(u)*9.); if(abs(u) > bord || t > 1.-.10*abs(u)*abs(u)) discard; float ra = 1.-smoothstep(.03,.09,abs(u)); float ba = .5+.5*sin((t*2.2-abs(u)*.55)*95.+vPl.w*20.);
 vec3 c = mix(vec3(.93,.90,.86), vec3(.66,.63,.62), clamp(vTon*1.5*smoothstep(.45,1.,t),0.,1.)); c = mix(c, vec3(.80,.74,.66), .35*smoothstep(.35,0.,t)); c *= mix(1., .90+.10*ba, f); c = mix(c, vec3(.74,.66,.54), ra*.55*f); c *= .80+.20*smoothstep(0.,.35,t); diffuseColor.rgb = c; }` }), 3, sc);
    this.toutes = [...Object.values(this.tr), ...Object.values(this.sil), this.tete, this.silT, this.aile];
  }
  vider() { for (const t of this.toutes) t.vider(); }
  envoyer() { for (const t of this.toutes) t.envoyer(); }
  // Cerbère et le lion : un pelage, un squelette, et la silhouette quand un mur les cache
  bete(a, R, S_) { const k = a.T.creature, [f0, f1, mx] = R.paire(this.cr.clips[k], a.clA, a.phA, a.clB, a.phB, a.mx), ec = a.ech; this.tr[k].mettre(a.x, a.y + a.ty, a.z, a.cap, a.tang + (a.pa || 0), a.pr || 0, ec, a.eclat || -(a.bat?.elu || 0), f0, f1, mx, (a.id % 97) / 97, a.clair ?? 1, 0, a.rage || 0, 0); if (S_) this.sil[k].mettre(a.x, a.y + a.ty, a.z, a.cap, a.tang, 0, ec, 0, f0, f1, mx, 0, S_[0], S_[1], S_[2], 0); }
  // la tête du Minotaure, posée sur l'os de la tête du colosse
  cornes(a, x, y, z, cap, tang, roul, ec, f0, f1, mx, S_) { this.tete.mettre(x, y, z, cap, tang, roul, ec, a.eclat || -(a.bat?.elu || 0), f0, f1, mx, 0, a.clair ?? 1.15, 0, a.rage || 0, 0); if (S_) this.silT.mettre(x, y, z, cap, tang, roul, ec, 0, f0, f1, mx, 0, S_[0], S_[1], S_[2], 0); }
  ailes(a, x, y, z, cap, tang, roul, ec, fa, fb, mx) { const w = a.aile; this.aile.mettre(x, y, z, cap, tang, roul, ec, a.eclat || -(a.bat?.elu || 0), fa, fb, mx, 0, w.o, w.a, w.b, temps.value); }
}
// le corps du Minotaure : celui du colosse, sans sa tête
export function corpsMinotaure(so) { const L = so.geos.cyclope; if (!L || so.geos.minotaure) return; const sans = g => { if (!g) return g; const I = g.index.array, J = g.attributes.aOs, W = g.attributes.aPoids, P = g.attributes.position, tete = i => { let t = 0; for (let c = 0; c < 4; c++) if (J.getComponent(i, c) === 5) t += W.getComponent(i, c); return t > .45 || P.getY(i) > 1.60 && Math.abs(P.getX(i)) < .17; }, N = []; for (let i = 0; i < I.length; i += 3) if (!(tete(I[i]) || tete(I[i + 1]) || tete(I[i + 2]))) N.push(I[i], I[i + 1], I[i + 2]); const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(new THREE.BufferAttribute(I.constructor.from(N), 1)); return h; }; so.geos.minotaure = L.map(sans); so.mats.minotaure = so.mats.cyclope; if (so.loin?.cyclope) { so.loin.minotaure = sans(so.loin.cyclope); so.matsLoin.minotaure = so.matsLoin.cyclope; } so.clips.minotaure = so.clips.cyclope; const r = so.rig; so.rig = n => n === 'minotaure' ? 'h' : r(n); }
