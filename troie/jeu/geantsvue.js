// Les géants en image : des corps sculptés en millions de facettes (outils/geants), dont tout le détail tient dans deux images.
// Image de couleur, ombres des creux comprises. Image de relief : rouge et vert penchent la surface, bleu dit la matière
// (sous .3 l'œil mouillé, vers .55 la peau, vers .75 le poil, la corde et l'écorce, au-delà de .9 le métal).
import * as THREE from '../lib/three.module.min.js';
import { prendre } from './donnees.js';
import { habiller } from './troupes.js'; import { Os } from './chutes.js';

const D = new URL('../donnees/', import.meta.url), V = 1;
export async function chargerGeants(suivi) {
  const tl = new THREE.TextureLoader(), tex = (f, srgb) => new Promise((ok, ko) => tl.load(new URL(`${f}.webp?v=${V}`, D).href, t => { t.flipY = false; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; ok(t); }, undefined, ko));
  const [meta, bin] = await Promise.all([fetch(new URL(`geants.json?v=${V}`, D)).then(r => r.json()), prendre('geants', suivi)]), Ty = { Int16Array, Uint16Array, Uint8Array }, lire = k => { const [o, n, c] = meta.table[k]; return new Ty[c](bin, o, n); }, R = {};
  await Promise.all(Object.keys(meta.types).map(async nom => {
    const [map, relief] = await Promise.all([tex('geant-' + nom, true), tex(`geant-${nom}-relief`)]);
    R[nom] = { map, relief, geos: meta.types[nom].finesses.map((f, l) => {
      const k = nom + l, P = lire(k + '_p'), n = P.length / 4, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) p[i * 3 + c] = P[i * 4 + c] / 32767 * 2.5;
      const g = new THREE.BufferGeometry(), N = new THREE.InterleavedBuffer(lire(k + '_n'), 4); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(N, 3, 0, true)); g.setAttribute('aEtoffe', new THREE.InterleavedBufferAttribute(N, 1, 3, true));
      g.setAttribute('uv', new THREE.BufferAttribute(lire(k + '_u'), 2, true)); g.setAttribute('aOs', new THREE.BufferAttribute(lire(k + '_j'), 4)); g.setAttribute('aPoids', new THREE.BufferAttribute(lire(k + '_w'), 4, true)); g.setIndex(new THREE.BufferAttribute(lire(k + '_i'), 1)); return g;
    }) };
  }));
  return R;
}

// les peaux du pagne : lourdes, elles traînent derrière la hanche et se soulèvent à peine
const PAGNE = `if(aEtoffe > .5 && iSou.x != 0. && pR.y < 1.){ float L = 1.-pR.y, k = smoothstep(.02,.22,L), A = min(iSou.y,1.2), g = nappe(iPos.xz); vec2 r = pR.xz+vec2(0.,.03), d = r/max(length(r),.06); float an = atan(d.x,d.y);
 vec2 q = (iSou.zw*.8+ventDe()*g*(.10+.05*sin(uT*1.7+an*2.)))*L*k; float re = dot(q,d); if(re < 0.) q -= d*re*.9; pR.xz += q+d*k*L*(.10*A+.035*(.4+A)*sin(an*5.+iSou.x+uT*.9)); pR.y += dot(q,q)*.8; }`;
export function matGeant({ map, relief }, os, { env = 2.3, peau = 1, braise = 0 } = {}) {
  const paire = habiller(new THREE.MeshStandardMaterial({ map, normalMap: relief, roughness: 1, metalness: 0, envMapIntensity: env }), os, {
    sommet: '\nattribute float aEtoffe;', pos: { normale: `
vec4 oA, oB, oC; osser(oA, oB, oC); mat3 mM = poseMonde(); vec4 pR = vec4(position, 1.); ${PAGNE}
vRepos = position; vInst = iVar; vEclat = iRot.w; vec3 objectNormal = mM*vec3(dot(oA.xyz, normal), dot(oB.xyz, normal), dot(oC.xyz, normal));`, place: 'vec3 transformed = mM*(vec3(dot(oA, pR), dot(oB, pR), dot(oC, pR))*iRot.z)+iPos.xyz;' },
    fragDecl: 'vec3 gRel; float gPeau, gFer, gGrain; float hg(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); } float ng(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(hg(i),hg(i+vec3(1,0,0)),f.x),mix(hg(i+vec3(0,1,0)),hg(i+vec3(1,1,0)),f.x),f.y),mix(mix(hg(i+vec3(0,0,1)),hg(i+vec3(1,0,1)),f.x),mix(hg(i+vec3(0,1,1)),hg(i+vec3(1,1,1)),f.x),f.y),f.z); }',
    // le grain de la peau : des pores qui ne se dessinent que de tout près
    frag: `{ gRel = texture2D(normalMap, vNormalMapUv).xyz; gFer = smoothstep(.86,.94,gRel.b); gPeau = smoothstep(.36,.46,gRel.b)*(1.-smoothstep(.62,.70,gRel.b)); vec3 q = vRepos*260.; float w = max(fwidth(q.x), max(fwidth(q.y), fwidth(q.z))), fi = 1.-smoothstep(.35,1.2,w); gGrain = fi > .01 ? (ng(q)*.6+ng(q*2.3)*.4-.5)*fi : 0.; diffuseColor.rgb *= 1.+gGrain*.34*(1.-gFer); diffuseColor.rgb *= mix(vec3(${peau.toFixed(3)}), vec3(1.7), gFer); }`,
    rug: 'roughnessFactor = mix(mix(.12, .56, smoothstep(.22,.42,gRel.b)), .92, smoothstep(.62,.72,gRel.b)); roughnessFactor = clamp(mix(roughnessFactor, .40, gFer)-gGrain*.22, .1, 1.);',
  }), f = paire[0].onBeforeCompile;
  paire[0].onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = gFer*.74;')
    .replace('#include <normal_fragment_maps>', '{ vec3 n = vec3(gRel.xy*2.-1., 0.); n.xy *= normalScale; n.z = sqrt(max(.04, 1.-dot(n.xy, n.xy))); normal = normalize(tbn*n); }')
    // la lumière passe un peu sous la peau : l'ombre y vire au rouge au lieu de tomber dans le gris
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float fr = pow(1.-abs(dot(normal, normalize(vViewPosition))), 3.); totalEmissiveRadiance += diffuseColor.rgb*vec3(1.,.42,.26)*gPeau*(.035+.10*fr);' + (braise ? ` totalEmissiveRadiance += diffuseColor.rgb*vec3(1.,.55,.25)*(1.-smoothstep(.13,.20,gRel.b))*(${braise.toFixed(2)}+vInst.x*1.1);` : '') + ' }'); };
  const c = paire[0].customProgramCacheKey; paire[0].customProgramCacheKey = () => 'geant' + braise + c(); return paire;
}
// Le nouveau corps prend la place de l'ancien, dans les mêmes os : gestes, chutes et silhouettes suivent sans rien changer.
export function dresserGeants(so, G) {
  for (const nom in G) { const g = G[nom], m = matGeant(g, so.os.h, { braise: nom === 'minotaure' ? .6 : 0 }); so.geos[nom] = g.geos.slice(0, 3); so.loin[nom] = g.geos[3]; so.mats[nom] = m; delete so.matsLoin[nom]; so.clips[nom] ??= so.clips.cyclope; } const rig = so.rig; so.rig = n => G[n] ? 'h' : rig(n); const r = Os.rig; Os.rig = n => G[n] ? 'h' : r(n);
}
