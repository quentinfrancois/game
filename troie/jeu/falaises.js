// Les grandes falaises : une maille légère, et sur elle le relief, les creux et l'ombre du soleil sculptés d'avance (outils/falaises/sculpter.py).
// La même roche que la gorge de l'accueil. Vue de derrière, elle s'efface : la caméra n'est jamais enfermée dans la montagne.
import * as THREE from '../lib/three.module.min.js';
import { temps } from './troupes.js';
import { uFi, VEINES } from './veines.js'; import { MAT, uni, SOL_GLSL, TEINTE, SOMMETS, VOILE, MASQUE, masquer } from './nature.js';
import { COURBE, creteA } from './parois.js'; import { SO } from './lumiere.js';

const base = new URL('../donnees/', import.meta.url), V = '?v=2';
const image = f => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = new URL(f + V, base).href; });
let D = null;
export async function chargerFalaises() {
  const [meta, bin, im] = await Promise.all([fetch(new URL('falaises.json' + V, base)).then(r => r.json()), fetch(new URL('falaises.bin' + V, base)).then(r => r.arrayBuffer()), image('falaises.webp')]);
  // quatre couches de colonnes ; dans chacune, quatre bandes grises superposées : pente le long de la paroi, pente vers le haut, creux, soleil
  const { w, h, nl } = meta, k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d', { willReadFrequently: true }), T = new Uint8Array(w * h * nl * 4);
  for (let c = 0; c < nl * 4; c++) { x.drawImage(im, 0, c * h, w, h, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; for (let i = 0, o = (c >> 2) * w * h * 4 + (c & 3); i < w * h * 4; i += 4, o += 4) T[o] = d[i]; } k.width = k.height = 0;
  const t = new THREE.DataArrayTexture(T, w, h, nl); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; D = { meta, bin, t };
}

// la pierre : calcaire doré, lits clairs et sombres, coulures sous les marches, un peu de vert là où la terre tient
const PIERRE = `
vec3 pierre(vec3 w, vec3 n, float ao, vec3 br, vec3 bf, vec3 bg){ vec2 q = n.y > .75 ? w.xz : abs(n.x) > abs(n.z) ? w.zy : w.xy; float lit = texture2D(uBr, vec2((w.x+w.z)*.0040, w.y*.050+br.r*.16)).g, lit2 = texture2D(uBr, vec2((w.x-w.z)*.010+.3, w.y*.23+bf.r*.05)).b;
 vec3 c = mix(vec3(.445,.325,.200), vec3(.570,.480,.355), smoothstep(.34,.62,lit)); c = mix(c, vec3(.480,.450,.400), smoothstep(.48,.70,br.g)*.62); c = mix(c, vec3(.560,.335,.170), smoothstep(.50,.72,br.b*.6+bf.b*.4)*.45); c *= .80+.40*lit2;
 vec3 g1 = loin(3, q, 6.2), g2 = loin(3, q.yx+3.7, 2.1); float gr = dot(g1, vec3(.33))*.55+dot(g2, vec3(.33))*.45; c *= .56+1.45*gr;
 float cou = texture2D(uBr, vec2((w.x+w.z)*.085, w.y*.011)).g; c *= 1.-.24*smoothstep(.52,.74,cou)*(1.-smoothstep(.45,.8,n.y)); c = mix(c, c*vec3(.74,.64,.55), 1.-smoothstep(.20,.70,ao));
 if(gK < .5) c = mix(veiner(c, w, n), c, smoothstep(.05,.45,gK));
 float ve = smoothstep(.60,.80, n.y+.06-.42*smoothstep(.05,.30,gK)+.62*smoothstep(.55,1.,gK)+1.1*(bf.g-.5)+.9*(bg.b-.5)); if(gK > .05){ float fe = min(abs(texture2D(uBr, w.xz*.055+.3).g-.5), abs(texture2D(uBr, w.zx*.080+.7).r-.5)*1.2); c *= mix(1., .80*(.72+.28*smoothstep(.0,.030,fe))*(.62+.80*bg.r), smoothstep(.05,.35,gK)); } if(ve > .01){ vec3 he = mix(loin(0, w.xz, 7.), loin(1, w.xz, 11.), smoothstep(.30,.66,br.g*.5+bf.b*.5))*teinteMur(w.xz); he = saisonHerbe(he, bf.b); c = mix(c, he, ve*.94); } return mix(c, NEIGE*(.88+.2*bf.g), uSa.w*smoothstep(.34,.60,n.y+.2*(bf.g-.5))*.95); }`;
// la colonne voulue dans la bonne couche, sans couture au passage de l'une à l'autre
const LIRE = (nl, w, b, h) => `
vec4 mur(vec2 f){ float g = f.x*${(nl * (w - 2 * b)).toFixed(1)}, c = clamp(floor(g/${(w - 2 * b).toFixed(1)}), 0., ${(nl - 1).toFixed(1)}); vec2 d = vec2(${(nl * (w - 2 * b) / w).toFixed(6)}, 1.); return textureGrad(uFa, vec3((g-c*${(w - 2 * b).toFixed(1)}+${b.toFixed(1)})/${w.toFixed(1)}, clamp(f.y, ${(.5 / h).toFixed(5)}, ${(1 - .5 / h).toFixed(5)}), c), dFdx(f)*d, dFdy(f)*d); }`;
export function creerFalaises(sc, M) {
  const { meta: { nc, nr, nl, w: LG, b: BD, h: HT }, bin, t } = D, n = (nc + 1) * nr, pos = new Int16Array(bin, 0, n * 3), uv = new Uint16Array(bin, n * 6, n * 2), ex = new Int8Array(bin, n * 10, n * 4), tg = new Int8Array(bin, n * 14, n * 2);
  const mat = new THREE.MeshLambertMaterial(); mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uFa: { value: t }, uSC: { value: MAT.sol.c }, uSN: { value: MAT.sol.n }, uBr: uni.bruit, uTe: uni.teinte, uT: temps, uSa: uni.saison, uSo: uni.soleil, uFi }); masquer(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aE; attribute vec2 aT; varying vec3 vW, vNw; varying vec2 vF, vTa; varying float vK;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(aE.xyz);').replace('#include <begin_vertex>', 'vec3 transformed = position; vW = position; vNw = objectNormal; vF = uv; vTa = aT; vK = aE.w;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vNw; varying vec2 vF, vTa; varying float vK; uniform highp sampler2DArray uFa; uniform vec3 uSo; vec3 gN; float gA = 1., gV = 1., gK = 0.;\n' + SOL_GLSL + (SOL_GLSL.includes('vec3 teinte(') ? '' : TEINTE) + '\nvec3 teinteMur(vec2 p){ return teinte(p)*vec3(1.28,1.26,1.16); }\n' + VOILE + MASQUE + LIRE(nl, LG, BD, HT) + VEINES + PIERRE)
      .replace('#include <map_fragment>', `if(masque(vW) > trame()) discard; { vec4 f = mur(vF); vec2 e = f.rg*2.-1.; vec3 ta = normalize(vec3(vTa.x,0.,vTa.y)); vec3 nw = normalize(ta*e.x+vec3(0.,e.y,0.)+vec3(-ta.z,0.,ta.x)*sqrt(max(.02,1.-dot(e,e)))); float k = clamp(vK, 0., 1.); gK = k; vec3 br = texture2D(uBr, vW.xz*.0090+vW.y*.0040).rgb, bf = mix(texture2D(uBr, vec2(vW.x+vW.z,vW.y+vW.x*.4)*.062).rgb, texture2D(uBr, vW.xz*.062).rgb, k), bg = mix(texture2D(uBr, vec2(vW.x-vW.z,vW.y-vW.z*.3)*.33).rgb, texture2D(uBr, vW.zx*.33).rgb, k);
 vec3 vn = normalize(vNw+vec3(bf.r-.5,0.,bf.g-.5)*.5*k); gN = normalize(mix(nw, vn, smoothstep(0.,.5,k))); gA = mix(f.b, .92, smoothstep(0.,.5,k)); gV = mix(mix(f.a, smoothstep(.22,.74,f.b), smoothstep(.985,.90,dot(uSo,${SO}))), 1., smoothstep(0.,.5,k)); // le soleil gravé vaut pour le matin ; ensuite, seuls les creux restent à l'ombre

 vec2 q = k > .5 ? vW.xz : abs(gN.x) > abs(gN.z) ? vW.zy : vW.xy; vec3 d1 = texture(uSN, vec3(q/3.4, 3.)).rgb; gN = normalize(gN+(ta*(d1.r*2.-1.)+vec3(0.,1.-d1.g*2.,0.))*.38*(1.-k)); vec3 c = pierre(vW, gN, gA, br, bf, bg); float mo = smoothstep(2.2,.0,vW.y+(bg.g-.5)*1.6); c *= mix(vec3(1.), vec3(.46,.45,.42), mo); diffuseColor.rgb = c*mix(1., nuage(vW.xz), .75); }`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(gN,0.)).xyz);')
      .replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse *= mix(gA*.5+.5, gV*(gA*.35+.65), step(0., dot(gN,uSo))); reflectedLight.indirectDiffuse *= gA*(1.02+.42*clamp(gN.y*.5+.6,0.,1.)); reflectedLight.indirectDiffuse += diffuseColor.rgb*vec3(.30,.22,.12)*(1.-.5*clamp(gN.y,0.,1.))*gA*max(0.,uSo.y)*.62;')
      .replace('#include <fog_fragment>', SOMMETS(2));
  };
  // en tronçons, pour ne dessiner que ce qui se voit
  const pas = 32; M.falaises = []; for (let c0 = 0; c0 < nc; c0 += pas) {
    const c1 = Math.min(nc, c0 + pas), m = (c1 - c0 + 1) * nr, a = c0 * nr, g = new THREE.BufferGeometry(), P = new Float32Array(m * 3), I = []; for (let i = 0; i < m * 3; i++) P[i] = pos[a * 3 + i] / 32;
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv.slice(a * 2, (a + m) * 2), 2, true)); g.setAttribute('aE', new THREE.BufferAttribute(ex.slice(a * 4, (a + m) * 4), 4, true)); g.setAttribute('aT', new THREE.BufferAttribute(tg.slice(a * 2, (a + m) * 2), 2, true));
    for (let i = 0; i < c1 - c0; i++) for (let j = 0; j < nr - 1; j++) { const o = i * nr + j; I.push(o, o + nr, o + 1, o + nr, o + nr + 1, o + 1); } g.setIndex(I); g.computeBoundingSphere(); const e = new THREE.Mesh(g, mat); e.matrixAutoUpdate = false; sc.add(e); M.falaises.push(e);
  }
  // l'ombre portée : un mur un peu plus bas que la falaise, pour que le couchant n'avale pas la plaine. Il ne se voit jamais, il entre dans la carte d'ombres
  { const P = [], I = []; COURBE.forEach(([x, z, h], i) => { if (Math.abs(x) > 330 || z > 340) return; const a = COURBE[Math.max(0, i - 1)], b = COURBE[Math.min(COURBE.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, k = P.length / 3, y = creteA(i) - h * (.22 + .16 * Math.sin(i * .9) * Math.sin(i * .37 + 2) + .10 * Math.sin(i * 2.3)); P.push(x - nx * 4, -8, z - nz * 4, x - nx * 6, y, z - nz * 6); if (k) I.push(k - 2, k - 1, k, k, k - 1, k + 1); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const e = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); e.castShadow = true; e.visible = true; e.layers.set(5); sc.add(e); }
}
export const verdure = () => D.meta.veg;
