// Les grandes falaises : une maille légère, et sur elle le relief, les creux et l'ombre du soleil sculptés d'avance (outils/falaises/sculpter.py).
// La même roche que la gorge de l'accueil. Vue de derrière, elle s'efface : la caméra n'est jamais enfermée dans la montagne.
import * as THREE from '../lib/three.module.min.js';
import { temps } from './troupes.js';
import { MAT, uni, SOL_GLSL, SOMMETS, VOILE, MASQUE, masquer } from './nature.js';
import { COURBE, hautParoi } from './parois.js';

const base = new URL('../donnees/', import.meta.url), V = '?v=1';
const image = f => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = new URL(f + V, base).href; });
let D = null;
export async function chargerFalaises() {
  const [meta, bin, im] = await Promise.all([fetch(new URL('falaises.json' + V, base)).then(r => r.json()), fetch(new URL('falaises.bin' + V, base)).then(r => r.arrayBuffer()), image('falaises.webp')]);
  // quatre bandes grises superposées : pente le long de la paroi, pente vers le haut, creux, soleil
  const { w, h } = meta, k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d', { willReadFrequently: true }), T = new Uint8Array(w * h * 4);
  for (let c = 0; c < 4; c++) { x.drawImage(im, 0, c * h, w, h, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; for (let i = 0, o = c; i < w * h * 4; i += 4, o += 4) T[o] = d[i]; } k.width = k.height = 0;
  const t = new THREE.DataTexture(T, w, h); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; D = { meta, bin, t };
}

// la pierre : calcaire doré, lits clairs et sombres, coulures sous les marches, un peu de vert là où la terre tient
const PIERRE = `
vec3 pierre(vec3 w, vec3 n, float ao, vec3 br, vec3 bf, vec3 bg){ vec2 q = abs(n.x) > abs(n.z) ? w.zy : w.xy; float lit = texture2D(uBr, vec2((w.x+w.z)*.0016, w.y*.021+br.r*.10)).g, lit2 = texture2D(uBr, vec2((w.x-w.z)*.004+.3, w.y*.094)).b;
 vec3 c = mix(vec3(.500,.360,.215), vec3(.640,.520,.365), smoothstep(.30,.66,lit)); c = mix(c, vec3(.440,.395,.335), smoothstep(.48,.72,br.g)*.75); c = mix(c, vec3(.560,.330,.185), smoothstep(.55,.75,br.b)*.42); c *= .84+.34*lit2;
 vec3 g1 = loin(3, q, 11.), g2 = loin(3, q.yx*vec2(1.,1.)+3.7, 3.1); float gr = dot(g1, vec3(.33))*.55+dot(g2, vec3(.33))*.45; c *= .52+1.55*gr;
 float cou = texture2D(uBr, vec2((w.x+w.z)*.055, w.y*.0045)).g; c *= 1.-.34*smoothstep(.50,.72,cou)*(1.-smoothstep(.45,.8,n.y)); c = mix(c, c*vec3(.70,.60,.52), 1.-smoothstep(.25,.75,ao));
 float ve = smoothstep(.62,.86, n.y+.55*(bf.g-.5)+.25*(bg.b-.5)); vec3 he = mix(vec3(.190,.200,.062), vec3(.420,.335,.140), smoothstep(.35,.65,br.g*.5+bf.b*.5)); he = saisonHerbe(he, bf.b); c = mix(c, he*(.75+.6*gr), ve*.88); return mix(c, NEIGE*(.88+.2*bf.g), uSa.w*smoothstep(.34,.60,n.y+.2*(bf.g-.5))*.95); }`;
export function creerFalaises(sc, M) {
  const { meta: { nc, nr }, bin, t } = D, n = (nc + 1) * nr, pos = new Int16Array(bin, 0, n * 3), uv = new Uint16Array(bin, n * 6, n * 2), ex = new Int8Array(bin, n * 10, n * 4), tg = new Int8Array(bin, n * 14, n * 2);
  const mat = new THREE.MeshLambertMaterial(); mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uFa: { value: t }, uSC: { value: MAT.sol.c }, uSN: { value: MAT.sol.n }, uBr: uni.bruit, uT: temps, uSa: uni.saison, uSo: uni.soleil }); masquer(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aE; attribute vec2 aT; varying vec3 vW, vNw; varying vec2 vF, vTa; varying float vK;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(aE.xyz);').replace('#include <begin_vertex>', 'vec3 transformed = position; vW = position; vNw = objectNormal; vF = uv; vTa = aT; vK = aE.w;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vNw; varying vec2 vF, vTa; varying float vK; uniform sampler2D uFa; uniform vec3 uSo; vec3 gN; float gA = 1., gV = 1.;\n' + SOL_GLSL + VOILE + MASQUE + PIERRE)
      .replace('#include <map_fragment>', `if(masque(vW) > trame()) discard; { vec4 f = texture2D(uFa, vF); vec2 e = f.rg*2.-1.; vec3 ta = normalize(vec3(vTa.x,0.,vTa.y)); vec3 nw = normalize(ta*e.x+vec3(0.,e.y,0.)+vec3(-ta.z,0.,ta.x)*sqrt(max(.02,1.-dot(e,e)))); float k = clamp(vK, 0., 1.); vec3 br = texture2D(uBr, vW.xz*.0060+vW.y*.0013).rgb, bf = texture2D(uBr, vec2(vW.x+vW.z,vW.y+vW.x*.4)*.036).rgb, bg = texture2D(uBr, vec2(vW.x-vW.z,vW.y-vW.z*.3)*.21).rgb;
 vec3 vn = normalize(vNw+vec3(bf.r-.5,0.,bf.g-.5)*.5*k); gN = normalize(mix(nw, vn, smoothstep(0.,.5,k))); gA = mix(f.b, .92, smoothstep(0.,.5,k)); gV = mix(f.a, 1., smoothstep(0.,.5,k));
 vec2 q = abs(gN.x) > abs(gN.z) ? vW.zy : vW.xy; vec3 d1 = texture(uSN, vec3(q/6.5, 3.)).rgb; gN = normalize(gN+(ta*(d1.r*2.-1.)+vec3(0.,1.-d1.g*2.,0.))*.42*(1.-k)); vec3 c = pierre(vW, gN, gA, br, bf, bg); float mo = smoothstep(2.2,.0,vW.y+(bg.g-.5)*1.6); c *= mix(vec3(1.), vec3(.46,.45,.42), mo); diffuseColor.rgb = c*mix(1., nuage(vW.xz), .75); }`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(gN,0.)).xyz);')
      .replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse *= mix(gA*.5+.5, gV*(gA*.35+.65), step(0., dot(gN,uSo))); reflectedLight.indirectDiffuse *= gA*(.80+.42*clamp(gN.y*.5+.6,0.,1.)); { float pl = 1.-smoothstep(0.,38.,vW.y); reflectedLight.indirectDiffuse += diffuseColor.rgb*vec3(.30,.21,.10)*pl*gA*max(0.,uSo.y)*.55; }')
      .replace('#include <fog_fragment>', SOMMETS(2));
  };
  // en tronçons, pour ne dessiner que ce qui se voit
  const pas = 32; M.falaises = []; for (let c0 = 0; c0 < nc; c0 += pas) {
    const c1 = Math.min(nc, c0 + pas), m = (c1 - c0 + 1) * nr, a = c0 * nr, g = new THREE.BufferGeometry(), P = new Float32Array(m * 3), I = []; for (let i = 0; i < m * 3; i++) P[i] = pos[a * 3 + i] / 32;
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv.slice(a * 2, (a + m) * 2), 2, true)); g.setAttribute('aE', new THREE.BufferAttribute(ex.slice(a * 4, (a + m) * 4), 4, true)); g.setAttribute('aT', new THREE.BufferAttribute(tg.slice(a * 2, (a + m) * 2), 2, true));
    for (let i = 0; i < c1 - c0; i++) for (let j = 0; j < nr - 1; j++) { const o = i * nr + j; I.push(o, o + nr, o + 1, o + nr, o + nr + 1, o + 1); } g.setIndex(I); g.computeBoundingSphere(); const e = new THREE.Mesh(g, mat); e.matrixAutoUpdate = false; sc.add(e); M.falaises.push(e);
  }
  // l'ombre portée : un mur plus bas que la falaise, pour que le couchant n'avale pas la plaine. Il ne se voit jamais, il entre dans la carte d'ombres
  { const P = [], I = []; COURBE.forEach(([x, z, h], i) => { if (Math.abs(x) > 330 || z > 340) return; const a = COURBE[Math.max(0, i - 1)], b = COURBE[Math.min(COURBE.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, k = P.length / 3, y = Math.min(h * .42, 40) * (.72 + .3 * Math.sin(i * .9) * Math.sin(i * .37 + 2) + .18 * Math.sin(i * 2.3)); P.push(x - nx * 5, -8, z - nz * 5, x - nx * 9, y, z - nz * 9); if (k) I.push(k - 2, k - 1, k, k, k - 1, k + 1); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const e = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); e.castShadow = true; e.visible = true; e.layers.set(5); sc.add(e); }
}
export const verdure = () => D.meta.veg;
