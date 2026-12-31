// Le cheval de Troie en image : un corps sculpté planche par planche (outils/cheval-geant), dont tout le détail tient dans deux images.
// Image de couleur, ombres des creux comprises. Image de relief : rouge et vert penchent la surface, bleu dit la matière
// (sous .1 la fente et la braise du ventre, vers .14 l'œil, vers .28 la gemme et l'ivoire, .42 l'émail, .50 le bois, .75 l'étoffe et la corde, au-delà de .9 le bronze).
import * as THREE from '../lib/three.module.min.js';
import { prendre } from './donnees.js';
import { habiller, derouler, Troupe, Silhouette } from './troupes.js';
import { uni } from './nature.js';
import { poses } from './chevaltroie.js';
import { OS_T } from './gestestroie.js';

const D = new URL('../donnees/', import.meta.url), V = 1;
export async function chargerTroie(suivi) {
  const tl = new THREE.TextureLoader(), tex = (f, srgb) => new Promise((ok, ko) => tl.load(new URL(`${f}.webp?v=${V}`, D).href, t => { t.flipY = false; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; ok(t); }, undefined, ko));
  const [meta, bin, map, relief] = await Promise.all([fetch(new URL(`cheval-troie.json?v=${V}`, D)).then(r => r.json()), prendre('cheval-troie', suivi), tex('cheval-troie', true), tex('cheval-troie-relief')]), Ty = { Int16Array, Uint16Array, Uint8Array }, lire = k => { const [o, n, c] = meta.table[k]; return new Ty[c](bin, o, n); };
  const geos = meta.finesses.map((_, l) => {
    const P = lire('p' + l), n = P.length / 4, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) p[i * 3 + c] = P[i * 4 + c] / 32767 * 2.5;
    const g = new THREE.BufferGeometry(), N = new THREE.InterleavedBuffer(lire('n' + l), 4); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(N, 3, 0, true)); g.setAttribute('aEtoffe', new THREE.InterleavedBufferAttribute(N, 1, 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(lire('u' + l), 2, true)); g.setAttribute('aOs', new THREE.BufferAttribute(lire('j' + l), 4)); g.setAttribute('aPoids', new THREE.BufferAttribute(lire('w' + l), 4, true)); g.setIndex(new THREE.BufferAttribute(lire('i' + l), 1)); return g;
  });
  const { D: F, clips } = poses(), H = new Uint16Array(F.length); for (let i = 0; i < F.length; i++) H[i] = THREE.DataUtils.toHalfFloat(F[i]); const d = derouler(H, OS_T.length, clips); return { map, relief, geos, os: d.os, clips: d.clips };
}

// la housse brodée pend sur les flancs : elle bat au rythme du pas et se gonfle au vent
const HOUSSE = 'if(aEtoffe > .5){ float k = 1.-smoothstep(1.10,1.60,pR.y), s = sign(pR.x), g = nappe(iPos.xz); pR.x += s*k*(.010+.030*iSou.y*(.6+.4*sin(iSou.x+pR.z*9.))+.022*g*(.5+.5*sin(uT*2.1+pR.z*14.+pR.y*5.))); pR.z += k*(iSou.w*.10+.012*g*sin(uT*1.7+pR.y*11.)); }';
const HAUT = 'if(iVar.y > 0.) pR.y = min(pR.y, iVar.y+.02);'; // tant qu'il se bâtit, rien ne dépasse
const PLACE = 'vec3 transformed = mM*(vec3(dot(oA, pR), dot(oB, pR), dot(oC, pR))*iRot.z)+iPos.xyz;';
function matTroie({ map, relief, os }) {
  const paire = habiller(new THREE.MeshStandardMaterial({ map, normalMap: relief, roughness: 1, metalness: 0, envMapIntensity: 2.2, side: THREE.DoubleSide }), os, {
    sommet: '\nattribute float aEtoffe;', pos: { normale: `
vec4 oA, oB, oC; osser(oA, oB, oC); mat3 mM = poseMonde(); vec4 pR = vec4(position, 1.); ${HOUSSE}
vRepos = position; vInst = iVar; vEclat = iRot.w; vec3 objectNormal = mM*vec3(dot(oA.xyz, normal), dot(oB.xyz, normal), dot(oC.xyz, normal));`, place: PLACE },
    ombre: `vec4 oA, oB, oC; osser(oA, oB, oC); mat3 mM = poseMonde(); vec4 pR = vec4(position, 1.); ${HAUT} vRepos = position; vInst = iVar; vEclat = 0.; ${PLACE}`,
    fragDecl: 'uniform float uNuT; vec3 gRel; float gFer, gBois, gBr, gFume; float hg(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); } float ng(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(hg(i),hg(i+vec3(1,0,0)),f.x),mix(hg(i+vec3(0,1,0)),hg(i+vec3(1,1,0)),f.x),f.y),mix(mix(hg(i+vec3(0,0,1)),hg(i+vec3(1,0,1)),f.x),mix(hg(i+vec3(0,1,1)),hg(i+vec3(1,1,1)),f.x),f.y),f.z); }',
    // le fil du bois, qui ne se dessine que de tout près ; puis la suie et les planches arrachées, à mesure des coups reçus (vInst.x)
    frag: `{ if(vInst.y > 0. && vRepos.y+(hg(floor(vRepos*vec3(7.,0.,5.)))-.5)*.30 > vInst.y) discard;
 gRel = texture2D(normalMap, vNormalMapUv).xyz; gFer = smoothstep(.86,.94,gRel.b); gBois = smoothstep(.45,.48,gRel.b)*(1.-smoothstep(.54,.60,gRel.b)); gBr = 1.-smoothstep(.07,.12,gRel.b);
 vec3 q = vRepos*vec3(70.,70.,14.); float w = max(fwidth(q.x), max(fwidth(q.y), fwidth(q.z))), fi = 1.-smoothstep(.35,1.2,w); if(fi > .01) diffuseColor.rgb *= 1.+(ng(q)*.6+ng(q*2.7)*.4-.5)*.40*fi*gBois;
 float n = ng(vRepos*3.1)*.55+ng(vRepos*8.3)*.30+ng(vRepos*21.)*.15; gFume = vInst.x > .01 ? 1.-smoothstep(-.10,.16,n-vInst.x*.62) : 0.; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.20,.17,.155)+.004, gFume*(.92-.35*gFer)); diffuseColor.rgb *= mix(mix(1., 1.28, gBois), 1.45, gFer); }`,
    rug: 'roughnessFactor = gRel.b < .46 && vRepos.y > 1.74 && vRepos.z > .85 && gRel.b > .11 ? .20 : gRel.b < .46 && diffuseColor.b > diffuseColor.r*1.1 ? .24 : mix(mix(.80, .92, smoothstep(.60,.70,gRel.b)), .36, gFer); roughnessFactor = mix(roughnessFactor, .95, gFume*.8);',
  }), f = paire[0].onBeforeCompile;
  paire[0].onBeforeCompile = (s, r) => { f(s, r); s.uniforms.uNuT = uni.nuit; s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = gFer*.78*(1.-gFume*.7);')
    .replace('#include <normal_fragment_maps>', '{ vec3 n = vec3(gRel.xy*2.-1., 0.); n.xy *= normalScale; n.z = sqrt(max(.04, 1.-dot(n.xy, n.xy))); normal = normalize(tbn*n); }')
    // les lampes des guerriers derrière les fentes, et la braise des yeux de béryl : à peine le jour, bien visibles la nuit
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float oe = vRepos.y > 1.78 && vRepos.z > .85 ? smoothstep(.10,.13,gRel.b)*(1.-smoothstep(.17,.21,gRel.b)) : 0., v = .82+.18*sin(uT_*7.3+vRepos.z*5.)*sin(uT_*4.1+1.3); totalEmissiveRadiance += (vec3(1.,.36,.07)*gBr*(.12+1.25*uNuT)*v+vec3(.30,.95,.78)*oe*(.10+1.2*uNuT+vInst.z*1.6))*(vInst.y > 0. ? 0. : 1.); }').replace('uniform float uNuT;', 'uniform float uNuT; uniform float uT_;'); s.uniforms.uT_ = s.uniforms.uT; };
  const c = paire[0].customProgramCacheKey; paire[0].customProgramCacheKey = () => 'troie' + c(); return paire;
}
export class VueTroie {
  constructor(t, sc) { this.t = t; const m = matTroie(t); this.tr = t.geos.map((g, i) => new Troupe(g, m, 2, sc, i === 3 || i === 2, 2)); this.tr[2].mesh.castShadow = false; this.tr[3].mesh.castShadow = true; this.sil = new Silhouette(t.geos[3], t.os, 2, sc); this.toutes = [...this.tr, this.sil]; this.neuf = 2; }
  vider() { for (const q of this.toutes) q.vider(); if (this.neuf) { this.neuf--; for (const q of this.tr) q.mettre(0, -400, 0, 0, 0, 0, .01, 0, 0, 0, 1, 0, 0, 0, 0, 0); } } // il passe une fois sous terre pendant le chargement : tout est prêt quand il entre en scène
  envoyer() { for (const q of this.toutes) q.envoyer(); }
  mettre(a, R, S_, m, d) {
    const E = a.ech, gd = E * E * d, l = m < 150 * gd ? 0 : m < 1100 * gd ? 1 : m < 4200 * gd ? 2 : 3, [f0, f1, mx] = R.paire(this.t.clips, a.clA, a.phA, a.clB, a.phB, a.mx), y = a.y + (a.ty || 0), h = a.batir_ > 0 ? a.batir_ * 2.5 : 0, q = [a.x, y, a.z, a.cap, a.tang + (a.pa || 0), a.pr || 0, E];
    this.tr[l].mettre(...q, a.eclat || -(a.bat?.elu || 0), f0, f1, mx, a.id % 97 / 97, a.mal || 0, h, a.rage || 0, 0, a.jup); if (l < 3) this.tr[3].ombre(...q, 0, f0, f1, mx, 0, 0, h, 0, 0); if (S_) this.sil.mettre(...q, 0, f0, f1, mx, 0, S_[0], S_[1], S_[2], 0);
  }
}
