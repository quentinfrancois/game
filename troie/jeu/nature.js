// La nature : matières du sol, ciel, montagnes, rivière, herbes hautes, arbres et rochers.
import * as THREE from '../lib/three.module.min.js';
import { brume } from './brume.js';
import { temps } from './troupes.js';
import { prendre } from './donnees.js';
import { ombrer } from './ombres.js';
import { NUEE, AZ, SO } from './lumiere.js';
import { PIED } from './ancrage.js'; import { ILE } from './chapitre.js';

const base = new URL('../donnees/', import.meta.url);
const image = f => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = new URL(f + '?v=6', base).href; });
export const MAT = {}; // tout ce qui est chargé une fois : textures et modèles d'arbres
export const uni = { ciel: { value: null }, soleil: { value: new THREE.Vector3() }, regard: { value: new THREE.Vector4() }, bruit: { value: null }, nuit: { value: 0 }, saison: { value: new THREE.Vector4(1, 0, 0, 0) }, dore: { value: 0 }, pave: { value: new THREE.Vector4(0, 0, 0, 1e4) } }; // nuit : 0 plein jour, 1 nuit noire

// bandes d'images → textures en couches
async function couches(nom, n) {
  const [c, r] = await Promise.all([image(nom + '-couleur.webp'), image(nom + '-relief.webp')]), S = 512, A = new Uint8Array(S * S * 4 * n), B = new Uint8Array(S * S * 4 * n);
  const k = document.createElement('canvas'); k.width = S * 3; k.height = S; const x = k.getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < n; i++) {
    x.drawImage(c, 0, i * S, S, S, 0, 0, S, S); A.set(x.getImageData(0, 0, S, S).data, i * S * S * 4);
    x.drawImage(r, 0, i * S, S * 3, S, 0, 0, S * 3, S); const d = x.getImageData(0, 0, S * 3, S).data; let o = i * S * S * 4; for (let v = 0; v < S; v++) for (let u = 0; u < S; u++, o += 4) { const p = (v * S * 3 + u) * 4; B[o] = d[p]; B[o + 1] = d[p + S * 4]; B[o + 2] = d[p + S * 8]; B[o + 3] = 255; }
  }
  const t = (d, srgb) => { const q = new THREE.DataArrayTexture(d, S, S, n); q.format = THREE.RGBAFormat; q.wrapS = q.wrapT = THREE.RepeatWrapping; q.magFilter = THREE.LinearFilter; q.minFilter = THREE.LinearMipmapLinearFilter; q.generateMipmaps = true; q.anisotropy = 6; if (srgb) q.colorSpace = THREE.SRGBColorSpace; q.needsUpdate = true; return q; };
  return { c: t(A, true), n: t(B, false) };
}
const tex = async (f, srgb, rep = true) => { const t = new THREE.Texture(await image(f)); t.flipY = false; t.wrapS = t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 6; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
export async function chargerNature(suivi) {
  [MAT.sol, MAT.bati, MAT.ciel, MAT.vagues, MAT.feuilles, MAT.ecorce, MAT.herbes, MAT.monts, MAT.arbres, MAT.statues] = await Promise.all([couches('sol', 8), couches('bati', 8), tex('ciel.webp'), tex('vagues.webp'), tex('feuilles.webp', true, false), tex('ecorce.webp', true), tex('herbes.webp', true, false), image('monts.webp'),
    Promise.all([fetch(new URL('arbres.json?v=5', base)).then(r => r.json()), prendre('arbres', suivi)]),
    Promise.all([fetch(new URL('statues.json', base)).then(r => r.json()), fetch(new URL('statues.bin', base)).then(r => r.arrayBuffer())])]);
  // la transparence des feuillages ne doit pas « baver » : couleurs déjà étalées sous l'alpha
  for (const t of [MAT.feuilles, MAT.herbes]) { t.premultiplyAlpha = false; t.needsUpdate = true; }
  MAT.ciel.minFilter = THREE.LinearFilter; MAT.ciel.generateMipmaps = false; MAT.ciel.wrapT = THREE.ClampToEdgeWrapping; uni.ciel.value = MAT.ciel;
  // bruit doux qui se répète : ombres des nuages, variations du sol
  const S = 256, d = new Uint8Array(S * S * 4), per = new Uint8Array(512); let g = 77; const R = () => (g = (g * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 256; i++) per[i] = R() * 256; per.copyWithin(256, 0);
  const no = (x, y, P) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (p, q) => per[per[((p % P) + P) % P] + ((q % P) + P) % P] / 255; return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const f = (F, o) => { let s = 0, a = .5; for (let k = 0; k < 5; k++) { s += a * no(i / S * F + o, j / S * F + o, F); F *= 2; a *= .5; } return s / .97; }; const o = (j * S + i) * 4; d[o] = f(4, 0) * 255; d[o + 1] = f(8, 3) * 255; d[o + 2] = f(16, 5) * 255; d[o + 3] = 255; }
  const b = new THREE.DataTexture(d, S, S); b.wrapS = b.wrapT = THREE.RepeatWrapping; b.magFilter = THREE.LinearFilter; b.minFilter = THREE.LinearMipmapLinearFilter; b.generateMipmaps = true; b.needsUpdate = true; uni.bruit.value = b;
}
// ombre des nuages qui passent. Ce qui reçoit les ombres la reçoit avec elles (ombres.js) ; l'eau et les lointains la lisent ici
export const NUAGE = 'uniform sampler2D uBr; uniform float uT;' + NUEE + `
#ifdef USE_SHADOWMAP
float nuage(vec2 p){ return .97; }
#else
float nuage(vec2 p){ return mix(.60,1.04, nuee(vec3(p.x,0.,p.y))); }
#endif
`;
// Le modelé de la prairie : des bosses et des creux de deux à vingt mètres, que le soleil bas éclaire d'un côté. x : la pente vers le soleil, y : la hauteur
export const MODELE = `
vec2 modele(vec2 p){ vec3 a = texture2D(uBr, (p+${AZ}*1.6)*.0155+.37).rgb, b = texture2D(uBr, (p-${AZ}*1.6)*.0155+.37).rgb, d = a-b; return vec2(dot(d, vec3(.30,.45,1.10)), dot(a+b, vec3(.25,.15,.10))); }
// les creux gardent l'eau, plus verts et plus sombres ; les bosses sèchent au soleil
vec3 creux(float h, float k){ return mix(vec3(1.), .74*mix(vec3(.865,.92,.845), vec3(1.11,1.06,.99), smoothstep(.34,.66,h)), k); }
`;
// ce qui frôle la caméra s'efface, tout le reste demeure plein
export const VOILE = 'float voile(vec3 w){ return smoothstep(6.5,3.5,length(w-cameraPosition))*smoothstep(-2.5,-1.5,w.y-cameraPosition.y); }\nfloat trame(){ vec2 px = mod(floor(gl_FragCoord.xy), 4.); return fract(px.x*.25+px.y*.5+floor(px.y*.5)*.125+.0625+px.x*px.y*.31); }\n';

// Matières sans répétition : le sol est pavé d'hexagones, chacun pioche ailleurs dans l'image (décalée, tournée),
// et les morceaux se rejoignent par les creux et les bosses. Aucun motif ne revient à intervalle régulier.
export const SANS = `
vec4 hx(ivec2 c, int l){ uint n = uint(c.x+4096)*1597334673U ^ uint(c.y+4096)*3812015801U ^ uint(l+7)*2798796415U; n ^= n>>15; n *= 2246822519U; n ^= n>>13; uvec4 r = uvec4(n, n*1664525U+1013904223U, n*22695477U+1U, n*134775813U+7U); r ^= r>>16; return vec4(r & 65535U)/65535.; }
vec3 hW; ivec2 hV[3];
void hexa(vec2 p){ vec2 s = vec2(p.x-.57735027*p.y, 1.15470054*p.y); ivec2 b = ivec2(floor(s)); vec3 t = vec3(fract(s), 0.); t.z = 1.-t.x-t.y; float e = step(0., -t.z), f = 2.*e-1.; int i = int(e); hW = vec3(-t.z*f, e-t.y*f, e-t.x*f); hW *= hW; hW *= hW; hW /= hW.x+hW.y+hW.z; hV[0] = b+ivec2(i,i); hV[1] = b+ivec2(i,1-i); hV[2] = b+ivec2(1-i,i); }
// le filtrage complet coûte dix fois plus cher : il ne sert que tout près, en lumière rasante ; ailleurs, un seul niveau de l'image suffit
vec4 lireC(sampler2DArray t, vec3 q, vec2 dx, vec2 dy){ float A = max(dot(dx,dx),dot(dy,dy)), c = max(abs(dx.x*dy.y-dx.y*dy.x), A*.04); return A > 2.6*c && A < 3e-4 ? textureGrad(t, q, dx, dy) : textureLod(t, q, .5*log2(c*262144.)-.25); }
`;
// les saisons : printemps, été, automne, hiver, chacune avec sa part
export const SAISON = `
uniform vec4 uSa;
vec3 saisonHerbe(vec3 c, float n){ float l = dot(c, vec3(.36,.52,.12)); c = mix(c, c*vec3(.80,1.14,.80), uSa.x*.8); c = mix(c, l*vec3(1.92,1.46,.62), uSa.y*clamp(.45+.9*n,0.,1.)*.85); c = mix(c, l*vec3(1.72,1.14,.56), uSa.z*clamp(.25+n,0.,1.)*.75); return mix(c, l*vec3(1.35,1.26,1.06), uSa.w*.6); }
const vec3 NEIGE = vec3(.84,.885,.95);
`;
// teinte de l'herbe : touffes plus claires ou plus sombres, à toutes les échelles, fixes dans le décor
export const TEINTE = `
vec3 teinte(vec2 p){ vec3 a = texture2D(uBr, p*.0105).rgb, b = texture2D(uBr, mat2(.8,.6,-.6,.8)*p*.047+.4).rgb, c = texture2D(uBr, mat2(.28,.96,-.96,.28)*p*.163+.7).rgb; float L = 1.+.12*(a.r-.5)+.16*(b.b-.5)+.34*(c.g-.5)+.30*(c.b-.5), y = .5*(a.g-.5)+.35*(b.g-.5); return L*vec3(1.+.30*y, 1.+.03*y, 1.-.25*y); }
vec2 ecart(vec2 p){ return (texture2D(uBr, p*.071+.2).rg-.5)*5.+(texture2D(uBr, p.yx*.29+.6).gb-.5)*1.9; }
`;

/* ---------- le ciel ---------- */
export const CIEL = `uniform sampler2D uCi; uniform vec3 uSo; uniform float uNu, uDo; float hci(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
vec3 ciel(vec3 d){ float u = (atan(d.z,d.x)-atan(uSo.z,uSo.x))/6.2831853+.594; float v = acos(clamp(d.y,-1.,1.))/3.14159265*1024./560.; vec3 e = texture2D(uCi, vec2(u, clamp(v,.002,.998))).rgb; e = pow(e, vec3(2.2)); e = e/max(vec3(.03), 1.-e)*vec3(1.75,1.68,1.60); if(uDo > .004){ float L = dot(e, vec3(.33)), b = 1.-smoothstep(-.02,.52,d.y), so = .5+.5*dot(normalize(d.xz+1e-4), normalize(uSo.xz)); vec3 az = mix(vec3(.27,.36,.60), mix(vec3(1.05,.52,.40), vec3(1.95,1.02,.36), so*so), pow(b,1.6)), nu = mix(vec3(1.10,.62,.50), vec3(2.05,1.22,.56), so)*(.45+.55*min(L,1.5)); float nua = 1.-smoothstep(.02,.34,(e.b-e.r)/max(e.b,.02)); e = mix(e, mix(az, nu, nua*(1.-.55*b)), uDo*.90); } if(uNu < .004) return e; float L = dot(e, vec3(.33)); vec3 n = mix(vec3(.050,.082,.150), vec3(.010,.020,.052), smoothstep(0.,.55,d.y))+vec3(.55,.68,1.)*min(L,1.6)*.022; return mix(e, n, uNu); }\n`;
export function creerCiel(sc, S) {
  uni.soleil.value.copy(S);
  const m = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uCi: uni.ciel, uSo: uni.soleil, uNu: uni.nuit, uDo: uni.dore, uT: temps }, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*viewMatrix*vec4(position+cameraPosition*vec3(1.,0.,1.),1.); }', fragmentShader: `varying vec3 vD; uniform float uT;\n${CIEL}
void main(){ vec3 d = normalize(vD); vec3 c = ciel(normalize(vec3(d.x, max(d.y,.004), d.z))); float s = max(dot(d,uSo),0.); c = mix(c, mix(vec3(.90,.84,.74), vec3(1.55,.86,.42), uDo), smoothstep(.16,-.02,d.y)*(.55+.2*uDo)*(1.-uNu)); c += mix(vec3(1.,.78,.46), vec3(1.6,.80,.30), uDo)*(pow(s,24.)*.22+pow(s,260.)*1.2+uDo*pow(s,6.)*.28)*(1.-uNu); c = mix(c, vec3(.32,.36,.40)*(1.-.94*uNu), smoothstep(-.02,-.14,d.y));
 if(uNu > .02 && d.y > 0.){ vec3 g = d*190., i = floor(g), f = fract(g)-.5; float h = hci(i), e = smoothstep(.988,1.,h)*smoothstep(.34,.04,length(f+.5*(vec3(hci(i+3.),hci(i+5.),hci(i+9.))-.5))); c += vec3(.85,.92,1.)*e*(1.2+1.6*fract(h*917.))*(.75+.25*sin(uT*2.+h*4000.))*smoothstep(.02,.20,d.y)*uNu; vec3 lu = normalize(vec3(-.62,.42,-.66)); float m = dot(d,lu); c += vec3(.95,.97,1.)*(smoothstep(.99935,.99955,m)*2.2+pow(max(m,0.),900.)*.35+pow(max(m,0.),40.)*.05)*uNu; } gl_FragColor = vec4(c*(1.-.45*uNu),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = -1; sc.add(m); return m;
}

/* ---------- le sol ---------- */
// 0 herbe, 1 prairie sèche, 2 terre, 3 roche, 4 galets, 5 cendres, 6 sous-bois, 7 pavés
export const SOL_GLSL = `
precision highp sampler2DArray; uniform sampler2DArray uSC, uSN; ${NUAGE}${SANS}${TEINTE}${MODELE}${SAISON}
float dune(vec2 p){ return texture2D(uBr, p*.0085+.31).r+texture2D(uBr, p.yx*.027+.12).b*.55; }
const float EC[8] = float[8](8.0, 8.0, 4.6, 9., 3.2, 6.5, 4.6, 3.6);
float gPx = 0., gLo = 0.; // gPx : taille d'un point de l'écran au sol ; gLo, 1 : trop loin pour voir le relief des touffes et des cailloux
void couche(int i, float w, vec2 p, vec2 dx, vec2 dy, inout vec3 C, inout vec2 N, inout float S){ float e = EC[i], lo = i == 2 || i == 4 ? smoothstep(.050,.085,gPx) : i < 2 ? smoothstep(.055,.095,gPx) : gLo; for(int k = 0; k < 3; k++){ float h = hW[k]-mix(.05,.14,gLo); if(h <= 0.) continue; vec4 r = hx(hV[k], i); float a = i == 3 ? 0. : r.z*6.2832, co = cos(a), si = sin(a); mat2 R = mat2(co,-si,si,co)/e; vec3 q = vec3(R*p+r.xy, float(i)); vec2 qx = R*dx, qy = R*dy;
 vec4 n = vec4(.5,.5,.6,1.); if(lo < 1.) n = mix(lireC(uSN, q, qx, qy), n, lo); vec3 c = lireC(uSC, q, qx, qy).rgb; float f = w*w*h*(.16+n.b*n.b); vec2 g = vec2(n.r*2.-1., 1.-n.g*2.)*R*e; C += c*(.93+.14*r.w)*f; N += vec2(g.x,-g.y)*f; S += f; } }
// pavés : chaque rang glisse à sa façon, les joints restent nets
const float PR[13] = float[13](.0156,.0938,.1582,.2305,.3008,.3672,.4551,.5469,.6191,.6895,.7871,.8633,.9434);
void paves(float w, vec2 p, vec2 dx, vec2 dy, inout vec3 C, inout vec2 N, inout float S){ vec2 q = p/3.6; float v = fract(q.y); int l = int(floor(q.y))*13-1; for(int k = 0; k < 13; k++) l += int(v > PR[k]); vec4 r = hx(ivec2(l, 3), 7); vec3 u = vec3(q.x+r.x, q.y, 7.); vec4 n = lireC(uSN, u, dx/3.6, dy/3.6); vec3 c = lireC(uSC, u, dx/3.6, dy/3.6).rgb; float f = w*w*(.10+n.b*n.b); C += c*f; N += (n.rg*2.-1.)*f; S += f; }
// dalles irrégulières posées dans la terre : c0 le coeur de la pierre, jo la distance au joint, di vers la voisine
vec2 h2d(vec2 p){ vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q += dot(q, q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
void dalles(vec2 p, vec2 E, out vec2 c0, out float jo, out vec2 di, out vec2 id){ vec2 q = p/E+vec2(.18*sin(p.y*.31),0.), i = floor(q), f = fract(q), R[9]; float d1 = 99.; int m = 0;
 for(int k = 0; k < 9; k++){ vec2 g = vec2(float(k%3)-1., float(k/3)-1.), o = .5+.33*(h2d(i+g)*2.-1.); R[k] = (g+o-f)*E; float d = dot(R[k],R[k]); if(d < d1){ d1 = d; m = k; } }
 vec2 a = R[m]; jo = 9.; di = vec2(0.); for(int k = 0; k < 9; k++){ if(k == m) continue; vec2 b = R[k]-a; float l = length(b), e = dot(a+b*.5, b)/l; if(e < jo){ jo = e; di = b/l; } } c0 = p+a; id = i+vec2(float(m%3)-1., float(m/3)-1.); }
// place d'apparat : longues dalles taillées, rangs décalés
void carreaux(vec2 p, vec2 E, out vec2 c0, out float jo, out vec2 di, out vec2 id){ float l = floor(p.y/E.y); vec2 hl = h2d(vec2(l,3.7)); E.x *= .72+.62*hl.y; float x = p.x/E.x+hl.x*7., k = floor(x), a0 = (h2d(vec2(k,l)).x-.5)*.46, a1 = (h2d(vec2(k+1.,l)).x-.5)*.46, f = x-k; if(f < a0){ k -= 1.; a1 = a0; a0 = (h2d(vec2(k,l)).x-.5)*.46; f += 1.; } else if(f > 1.+a1){ k += 1.; a0 = a1; a1 = (h2d(vec2(k+1.,l)).x-.5)*.46; f -= 1.; } float g = f-a0, d = 1.+a1-f, y = p.y-(l+.5)*E.y; vec2 a = vec2(min(g,d)*E.x, E.y*.5-abs(y)); jo = min(a.x,a.y); di = a.x < a.y ? vec2(g < d ? -1. : 1.,0.) : vec2(0.,sign(y)); c0 = p-vec2((f-.5*(1.+a0+a1))*E.x, y); id = vec2(k,l); }
vec3 loin(int i, vec2 p, float e){ vec2 dx = dFdx(p)/e, dy = dFdy(p)/e; hexa(p/e*1.7); vec3 C = vec3(0.); float S = 0.; for(int k = 0; k < 3; k++){ if(hW[k] < .05) continue; vec4 r = hx(hV[k], i+20); C += lireC(uSC, vec3(p/e+r.xy, float(i)), dx, dy).rgb*hW[k]; S += hW[k]; } return C/S; }
`;
export function matiereSol(W0, W1, LX, LZ, uRo) {
  const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uSC: { value: MAT.sol.c }, uSN: { value: MAT.sol.n }, uW0: W0, uW1: W1, uRo, uBr: uni.bruit, uT: temps, uSa: uni.saison, uPv: uni.pave, uSo: uni.soleil, uNt: uni.nuit }, PIED);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aS; varying vec2 vS; varying vec3 vW, vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vS = aS; vNw = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#define UVM vec2(${(.5 / LX).toFixed(7)},${(.5 / LZ).toFixed(7)})`+'\nvarying vec2 vS; varying vec3 vW, vNw; uniform sampler2D uW0, uW1, uPi, uFo, uRo; uniform vec4 uPv; uniform vec3 uSo; uniform float uNt; vec3 gN, luit = vec3(0.); float braise = 0.;\n' + SOL_GLSL)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(2.2,.42,.05)*braise*(.75+.35*sin(uT*1.3+vW.x*.7+vW.z*.5))+luit;')
      .replace('#include <map_fragment>', `{ vec3 Nw = normalize(vNw); vec2 p = vW.xz, dx = dFdx(p), dy = dFdy(p), sv = vS+ecart(p)*UVM; vec4 a = texture2D(uW0, sv), b = texture2D(uW1, sv); vec3 C = vec3(0.); vec2 N = vec2(0.); float S = 1e-5;
 vec3 gr = texture2D(uBr, p*.0105).rgb, gm = texture2D(uBr, p.yx*.043+.4).rgb, te = teinte(p); float pe = 1.-smoothstep(.52,.77, Nw.y+.30*(gm.b-.5)+.16*(gm.r-.5)); a.w = max(a.w*smoothstep(.90,.70,Nw.y), pe); a.xyz *= 1.-pe; b *= 1.-pe; { float su = 1.-min(1., a.x+a.y+a.z+a.w+b.x+b.y+b.z+b.w); a.y += max(0.,su); }
 // la grève : au ras de l'eau, l'herbe cède aux galets, puis à la vase sombre
 float gre = smoothstep(1.15,.25, vW.y+(gm.r-.5)*1.5+(gm.g-.5)*.8)*(1.-smoothstep(.2,.7,b.y)); if(gre > .001){ float t = (a.x+a.y+a.z+a.w+b.z+b.w)*gre; a *= 1.-gre; b.zw *= 1.-gre; b.x += t; }
 // au pied des murs : terre tassée et gravats ; là où passent les armées : herbe couchée puis sol nu
 float pi = texture2D(uPi, vS).r; vec2 fo = texture2D(uFo, vS).rg; { float t = smoothstep(.10,.55, pi+(gm.g-.5)*.7+(gm.b-.5)*.5), u = smoothstep(.20,.75, fo.g+(gm.b-.5)*.5); float n = 1.-(1.-t*.88)*(1.-u*.62); float v = a.x+a.y+b.z; a.xy *= 1.-n; b.z *= 1.-n; a.z += v*n; float g = smoothstep(.45,.95, pi+(gm.r-.5)*.6)*.45; b.x += g; a.z += b.w*t*.5; b.w *= 1.-t*.55; }
 // la terre remonte par endroits entre les pavés, les cailloux affleurent sur les chemins
 float us = smoothstep(.50,.66, gm.g*.6+gm.b*.4)*b.w*.75; a.z += us; b.w -= us*.75; float ga = smoothstep(.55,.70, gm.r*.5+gm.b*.5)*a.z*.55; b.x += ga; a.z -= ga*.4;
 vec4 ro = texture2D(uRo, vS); float ru = ro.a*6.375, rd = min(ro.r*6.375, ru), pla = smoothstep(.35,.65,ro.b); vec4 dl = vec4(0.); vec2 dn = vec2(0.); vec3 dc = vec3(0.); float dPv = distance(p, uPv.yz), nv = uPv.x-step(uPv.w, dPv), orP = 0.;
 if(rd < 3.6){ vec2 c0, di, id; float jo; bool gr = pla > .5; { vec2 pw = p+(texture2D(uBr, p*.31).rg-.5)*(nv > .5 ? .05 : gr ? .10 : .22)+(texture2D(uBr, p*.043+.3).rg-.5)*(nv > .5 ? .22 : gr ? .3 : 1.1); carreaux(pw, gr ? vec2(1.55,.98) : nv > .5 ? vec2(1.12,.72) : vec2(.74,.50), c0, jo, di, id); c0 += p-pw; } vec2 h = h2d(id+7.3), h2 = h2d(id*1.7+31.); vec4 rq = texture2D(uRo, vS+(c0-p)*UVM); float ral = rq.a*6.375 < rq.r*6.375-.05 ? 1. : 0., rc = min(rq.r,rq.a)*6.375, px = max(length(dx),length(dy)), net = smoothstep(gr ? .60 : .34,gr ? .14 : .07,px);
  float la = gr ? .016+.014*h2.x : .016+.020*h2.x+.03*smoothstep(1.3,2.3,rc), pl = rc < 1.9+(h.x-.5)*.9-ral*.25*step(.80,h2.x) || rc < 2.9 && h.y > .74+.16*(rc-2.) ? 1. : 0.; if(ral > .5 && h2.y > .93) pl = 0.; float pi_ = smoothstep(la-.012, la+max(.022,px*.7), jo), de = smoothstep(2.25,1.75,rd+(gm.g-.5)*.5);
  vec3 co = gr ? mix(vec3(.520,.440,.325), vec3(.600,.520,.395), h.x) : mix(vec3(.430,.352,.248), vec3(.505,.422,.305), h.x); co = h2.y > .88 ? mix(co, vec3(.450,.325,.230), .45) : h2.y < .12 ? mix(co, vec3(.390,.350,.285), .5) : co; if(ral > .5) co = mix(co, vec3(.400,.318,.215), .45);
  float fin = max(length(dx),length(dy)), bo = 0.;
  if(nv > .5){ // le marbre : dalles claires veinées, une bordure sombre le long des rues ; au second degré, tesselles, médaillons et filets d'or
   la *= .55; pl = ral > .5 ? max(pl, .5*step(rc,1.98)) : smoothstep(1.95+px,1.93-px,rd); de *= smoothstep(2.05,1.90,rd); pi_ = smoothstep(la-.010, la+max(.016,fin*.7), jo);
   vec3 ma = mix(vec3(.640,.605,.530), vec3(.790,.755,.675), h.x); ma = h2.y > .86 ? mix(ma, vec3(.590,.420,.340), .55) : h2.y < .12 ? mix(ma, vec3(.420,.455,.440), .55) : ma; float ve = abs(texture2D(uBr, p*.16+h*5.).g-.5); ma *= 1.-.22*smoothstep(.05,.0,ve)*smoothstep(.12,.03,fin); co = mix(ma, ma*.86, ral);
   bo = (1.-ral)*smoothstep(1.40-fin,1.42+fin,rd)*smoothstep(1.90+fin,1.88-fin,rd); vec3 cb = vec3(.330,.215,.165); vec2 tq = floor(p/.17), tf = fract(p/.17); float ht = h2d(tq).x, ch = mod(tq.x+tq.y,2.), prs = smoothstep(.09,.03,fin), jt = smoothstep(.0,.10,min(min(tf.x,1.-tf.x),min(tf.y,1.-tf.y)));
   if(nv > 1.5){ vec3 mo = mix(vec3(.085,.150,.235), vec3(.640,.590,.470), ch); mo = mix(mo, vec3(.430,.150,.080), step(.80,ht)*ch); cb = mix(vec3(.330,.330,.320), mo*(.82+.3*ht)*mix(.55,1.,jt), prs); float fl = max(smoothstep(.030+fin,.022,abs(rd-1.43)), smoothstep(.030+fin,.022,abs(rd-1.87)))*(1.-ral)*smoothstep(.40,.12,fin); orP = fl; }
   co = mix(co, cb, bo);
   if(gr){ vec2 mc = (floor(p/9.)+.5)*9.; vec4 rm = texture2D(uRo, vS+(mc-p)*UVM); float rr = length(p-mc), an = atan(p.y-mc.y, p.x-mc.x); if(rm.b > .5 && min(rm.r,rm.a)*6.375 < .35 && rr < 2.95 && rd < 1.35){ float aa = max(fin,.012), et = .5+.5*cos(an*8.), st = smoothstep(aa,-aa, rr-(.85+1.05*et*et)), co_ = smoothstep(aa,-aa, rr-.62), an2 = smoothstep(aa,-aa, abs(rr-2.48)-.36), me = smoothstep(-.1,.1, sin(an*28.+step(2.48,rr)*3.1416));
     vec3 cr = nv > 1.5 ? vec3(.700,.640,.510) : vec3(.640,.600,.515), c1 = nv > 1.5 ? vec3(.075,.140,.235) : vec3(.330,.350,.350), c2 = nv > 1.5 ? vec3(.460,.150,.080) : vec3(.470,.310,.245); vec3 mm = mix(cr, c1, st); mm = mix(mm, c2, co_); mm = mix(mm, mix(c1, cr, me), an2); if(nv > 1.5){ mm *= mix(1., (.80+.34*ht)*mix(.60,1.,jt), prs); orP = max(orP, max(smoothstep(.035+aa,.02,abs(rr-2.08)), max(smoothstep(.035+aa,.02,abs(rr-2.88)), smoothstep(.03+aa,.015,abs(rr-.62))))); } co = mix(co, mm, smoothstep(2.95,2.90,rr)); pi_ = mix(pi_, 1., .85); bo = 1.; } } }
  vec3 gn = lireC(uSC, vec3(p/2.6+h*7., 3.), dx/2.6, dy/2.6).rgb; vec4 gm2 = lireC(uSN, vec3(p/2.6+h*7., 3.), dx/2.6, dy/2.6); co *= (nv > .5 ? .86+.62*dot(gn, vec3(.33)) : .78+1.0*dot(gn, vec3(.33)))+.16*(gm.r-.5); { vec3 va = texture2D(uBr, c0*.0137+.21).rgb; co *= mix(vec3(.88,.86,.83), vec3(1.10,1.07,.99), smoothstep(.34,.66,va.g))*mix(vec3(1.07,1.,.88), vec3(1.), smoothstep(.35,.65,va.b)); } co *= 1.-.10*smoothstep(1.0,2.1,rd)*step(nv,.5); co = mix(co, vec3(.80,.50,.13), orP);
  dl = vec4(pl, pl*mix(.90, pi_, net), de*net, jo); dc = co; dn = pl*net*(di*(.42*smoothstep(la+.07,la,jo))+(h2-.5)*(nv > .5 ? .05 : gr ? .10 : .16)+(gm2.rg-.5)*(nv > .5 ? .16 : .45)); }
 if(rd < .45){ C = vec3(.27,.215,.145); S = 1.; } else {
 gPx = max(length(dx),length(dy)); gLo = smoothstep(.030,.052,gPx); hexa(p*.33); if(a.x > .06) couche(0, a.x, p, dx, dy, C, N, S); if(a.y > .06) couche(1, a.y, p, dx, dy, C, N, S); if(a.z > .06) couche(2, a.z, p, dx, dy, C, N, S);
 if(b.x > .06) couche(4, b.x, p, dx, dy, C, N, S); if(b.y > .06) couche(5, b.y, p, dx, dy, C, N, S); if(b.z > .06) couche(6, b.z, p, dx, dy, C, N, S); if(b.w > .02) paves(b.w, p, dx, dy, C, N, S);
 if(a.w > .04){ bool cx = abs(Nw.x) > abs(Nw.z); vec2 q = cx ? vW.zy : vW.xy; if(Nw.y > .86) q = p; hexa(q*.19); vec3 C0 = C; float S0 = S; couche(3, a.w, q, dFdx(q), dFdy(q), C, N, S); vec3 cr = C-C0; float lu = dot(cr, vec3(.33)); float stra = texture2D(uBr, vec2(p.x*.02+p.y*.017, vW.y*.55)).g; C = C0+mix(cr, vec3(lu), .55)*mix(vec3(1.34,.98,.62), vec3(1.10,.74,.46), smoothstep(.35,.62,stra))*(.72+.55*stra); } }
 C /= S; N /= S; { float he = clamp(a.x+a.y+b.z*.6, 0., 1.); C *= mix(vec3(1.+.7*(dot(te,vec3(.3333))-1.)), te*vec3(1.16,1.05,.80), he); C *= 1.-.10*he*fo.r; } C *= 1.-.62*smoothstep(.20,1.,pi); float mo = smoothstep(.62,.02,vW.y+(gm.b-.5)*.34); C *= mix(vec3(1.), vec3(.50,.50,.47), mo);
 if(rd < 3.6){ vec3 te_ = mix(vec3(.310,.248,.168), C*.85, .40); C = mix(C, te_, dl.z*.85); C *= 1.-.16*dl.x*(1.-smoothstep(.0,.06,dl.w)); vec3 du = mix(dc, C*.9+.03, .10+.34*smoothstep(.45,.68, gm.g*.6+gm.b*.4)); C = mix(C, du, dl.y); N = mix(N, vec2(dn.x,-dn.y), max(dl.y, dl.z*.8)); }
 { float cr = abs(texture2D(uBr, p*.021+.13).g-.5)+.35*abs(texture2D(uBr, p*.09).b-.5); C *= 1.+b.y*(.10*(gr.g-.5)-.05*smoothstep(.13,.05,cr)); }
 { float he = clamp(a.x+a.y+b.z*.6, 0., 1.)*(1.-.92*max(dl.y, dl.z*.6)); C = mix(C, saisonHerbe(C, gm.b*.6+gr.g*.5-.1), he);
  if(he > .15){ // vue de loin : de grandes nappes de vert et d'or, le vent qui couche l'herbe par vagues, et des semis de fleurs
   vec3 gv = texture2D(uBr, p*.0047+.37).rgb; float lo = smoothstep(.36,.64,gv.g), ra = smoothstep(.35,.75, texture2D(uBr, p*.012-vec2(uT*.055,uT*.02)).r); C *= mix(vec3(1.), mix(vec3(.80,.93,.74), vec3(1.17,1.08,.92), lo)*(.94+.15*ra), he);
   float fl = smoothstep(.022,.045,gPx)*smoothstep(.55,1.,he)*(uSa.x*1.1+uSa.y*.42+uSa.z*.14)*(1.-uSa.w)*(1.-fo.r); if(fl > .02){ vec3 fg = texture2D(uBr, p*.47+.13).rgb; float mf = texture2D(uBr, p*.019+.15).b*.55+texture2D(uBr, p*.11+.4).g*.45, fam = texture2D(uBr, p*.0083+.7).g+(fg.r-.5)*.3; vec3 pet = fam < .46 ? vec3(.92,.90,.82) : fam < .52 ? vec3(.95,.74,.16) : fam < .58 ? vec3(.36,.38,.82) : vec3(.66,.36,.66);
    C = mix(C, pet*.78, fl*smoothstep(.50,.60,mf)*smoothstep(.60,.72,fg.b)*.55); } } if(uSa.z > .01) C = mix(C, C*vec3(1.25,.80,.52), uSa.z*.5*smoothstep(.52,.72,gm.r*.6+gm.g*.5)*(1.-dl.x));
  if(uSa.w > .01){ // un manteau continu, plus mince dans les rues, tassé là où l'on passe
   float H0 = dune(p), HX = dune(p+vec2(1.3,0.)), HZ = dune(p+vec2(0.,1.3)), fi = texture2D(uBr, p*.11+.7).g-.5, bor = dl.x*smoothstep(1.1,2.9,rd), pa = clamp(fo.g*.8+pi*.35, 0., 1.);
   float ep = .80+.62*(H0-.775)+.16*fi+.10*he-.52*dl.x+.52*bor+.30*dl.x*(1.-dl.y)-.12*b.w-.20*pa+(uSa.w-1.)*.95, ne = smoothstep(.27,.55,ep)*smoothstep(.56,.80,Nw.y)*smoothstep(.5,1.5,vW.y)*(1.-b.y);
   vec3 cn = mix(NEIGE*vec3(.93,.955,1.), NEIGE*1.05, smoothstep(.62,.95,H0)); cn = mix(cn, vec3(.66,.70,.77), clamp(pa*.55+dl.x*.30*(1.-bor), 0., .6)); C = mix(C*mix(1., .80, smoothstep(.10,.27,ep)*(1.-ne)), cn, ne*.97);
   N = mix(N, vec2(H0-HX, HZ-H0)*3.4+(texture2D(uBr, p*.62).rg-.5)*vec2(.16)+(texture2D(uBr, p*2.3).gb-.5)*.10, ne); float gp = max(length(dx),length(dy)); if(gp < .07){ vec2 gq = floor(p*17.); float hg = fract(sin(dot(gq,vec2(12.9898,78.233)))*43758.5453); vec3 vd = normalize(cameraPosition-vW); C += vec3(1.5,1.6,1.9)*step(.975,hg)*pow(.5+.5*sin(hg*917.+dot(vd,vec3(83.,57.,71.))), 24.)*ne*(1.-gp/.07); } } }
${ILE ? ` // la montagne de feu : basalte sombre, cendre, et des braises qui couvent vers le sommet
 { float dv = distance(p, vec2(0.,-244.))+(gm.r-.5)*22.+(gr.g-.5)*30., vo = smoothstep(116.,70.,dv)*(1.-max(dl.x,dl.y)), lu = dot(C, vec3(.33)); C = mix(C, vec3(.115,.098,.092)*(.42+3.0*lu)+vec3(.050,.020,.010)*gm.b, vo*.88); float fi = abs(texture2D(uBr, p*.030+.2).g-.5)+.45*abs(texture2D(uBr, p*.11).b-.5); braise = max(braise, smoothstep(.034,.012,fi)*smoothstep(30.,48.,vW.y)*.55*vo); }
` : ''} vec2 mo_ = modele(p); float he_ = clamp(a.x+a.y+a.z*.55+b.z*.6, 0., 1.)*(1.-max(dl.x,dl.y))*(1.-.7*uSa.w); C *= creux(mo_.y, he_); diffuseColor.rgb = C*nuage(p); gN = normalize(Nw+vec3(N.x,0.,-N.y)*(1.05-(.45+.25*smoothstep(.02,.06,gPx))*(a.x+a.y))-vec3(${AZ}.x,0.,${AZ}.y)*mo_.x*he_);
 if(rd < 3.6 && uPv.x > .5){ vec3 vd = normalize(cameraPosition-vW); if(nv > .5){ float br = pow(max(dot(normalize(gN*vec3(.6,1.,.6)), normalize(vd+uSo)), 0.), 46.); luit = (vec3(1.,.86,.62)*br*(.16+1.5*orP)+vec3(.55,.68,.85)*pow(1.-max(vd.y,0.),4.)*.16)*dl.y*(1.-uNt*.85)*(1.-uSa.w)*nuage(p); luit += vec3(.9,.52,.12)*orP*dl.y*.05; } luit += vec3(1.6,.95,.30)*exp(-pow((dPv-uPv.w+1.2)/1.5,2.))*max(dl.x,dl.y)*step(uPv.w,300.); } }`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(gN,0.)).xyz);'); ombrer(s);
  }; return m;
}

/* ---------- montagnes sculptées par l'érosion ---------- */
export function creerMonts(sc, LX, LZ, relief, q, cote, ile) {
  const S = 512, k = document.createElement('canvas'); k.width = k.height = S; const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(MAT.monts, 0, 0); const d = x.getImageData(0, 0, S, S).data, h = new Float32Array(S * S), M = 1400 / S; for (let i = 0; i < S * S; i++) h[i] = ((d[i * 4] << 4 | d[i * 4 + 1] >> 4) / 4095) * 280 - 30;
  const li = (t, a, b) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); }, lire = (X, Z) => { const u = Math.min(S - 1.01, Math.max(0, X / M + S / 2)), v = Math.min(S - 1.01, Math.max(0, Z / M + S / 2)), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * S + i; return (h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + S] * (1 - a) + h[o + S + 1] * a) * b; };
  // autour de l'île : le fond de la mer, et quelques îlots à l'horizon
  const ILOTS = [[-520, 40, 74, 58], [-430, -330, 60, 40], [470, 190, 66, 46], [560, -260, 90, 74], [60, -620, 80, 52], [-250, 596, 80, 62], [330, 640, 74, 44]], hautIle = (X, Z) => { const e = Math.hypot(Math.max(0, Math.abs(X) - LX), Math.max(0, Math.abs(Z) - LZ)); let g = -9; for (const [x0, z0, r0, h0] of ILOTS) { const d = Math.hypot(X - x0, (Z - z0) * 1.2) / r0; if (d < 1.7) g = Math.max(g, -9 + (h0 + 9) * Math.exp(-d * d * 1.7) * (.84 + .16 * Math.sin(X * .06) * Math.sin(Z * .07))); } return e < 40 ? relief(X, Z) * (1 - li(e, 0, 40)) + g * li(e, 0, 40) : g; };
  const haut = ile ? hautIle : (X, Z) => { const dx = Math.max(0, Math.abs(X) - LX), dz = Math.max(0, Math.abs(Z) - LZ), e = Math.hypot(dx, dz); let g = lire(X, Z); g = g > 24 ? 24 + (g - 24) * .58 : g; { const rive = cote(X), k = li(Z - rive, -170, 20); g = g * (1 - .75 * k) + 6 * k; if (Z > rive - 60) { const m = li(Z - rive, -60, 34); g = g * (1 - m) - 9 * m; } for (const [x0, z0, r0, h0] of [[-250, 596, 80, 62], [-130, 636, 50, 34], [330, 640, 74, 44]]) { const d = Math.hypot(X - x0, (Z - z0) * 1.35) / r0; if (d < 1.6) g = Math.max(g, -9 + (h0 + 9) * Math.exp(-d * d * 1.6) * (.86 + .14 * Math.sin(X * .05) * Math.sin(Z * .06))); } } if (e > 75) return g; return relief(X, Z) * (1 - li(e, 0, 75)) + (g + 12 * (1 - li(Z - cote(X), -90, -20))) * li(e, 0, 75); };
  const N = new Uint8Array(S * S * 4); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const o = j * S + i, gx = (h[o + (i < S - 1)] - h[o - (i > 0)]) / 2 / M, gz = (h[o + (j < S - 1 ? S : 0)] - h[o - (j ? S : 0)]) / 2 / M, l = Math.sqrt(gx * gx + gz * gz + 1); N[o * 4] = 127.5 - gx / l * 127.5; N[o * 4 + 1] = 127.5 + 127.5 / l; N[o * 4 + 2] = 127.5 - gz / l * 127.5; N[o * 4 + 3] = d[o * 4 + 2]; }
  const tn = new THREE.DataTexture(N, S, S); tn.magFilter = THREE.LinearFilter; tn.minFilter = THREE.LinearMipmapLinearFilter; tn.generateMipmaps = true; tn.anisotropy = 4; tn.needsUpdate = true;
  const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uSC: { value: MAT.sol.c }, uSN: { value: MAT.sol.n }, uN: { value: tn }, uBr: uni.bruit, uT: temps, uSa: uni.saison }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; attribute float aB; varying float vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vB = aB;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vB; uniform sampler2D uN; vec3 gN;\n' + SOL_GLSL).replace('#include <map_fragment>', `{ vec2 p = vW.xz; vec4 t = texture2D(uN, p/1400.+.5); vec3 n = normalize(t.rgb*2.-1.); vec2 q = abs(n.x) > abs(n.z) ? vW.zy : vW.xy; vec3 br = texture2D(uBr, p*.006).rgb;
 vec4 r1 = texture(uSN, vec3(q/34., 3.)), r2 = texture(uSN, vec3(q/9., 3.)); vec3 ro = loin(3, q, 34.)*.6+loin(3, q.yx, 9.)*.4; ro = mix(ro, vec3(dot(ro, vec3(.33)))*vec3(1.16,.98,.80), .62)*(.62+.75*r1.b);
 vec3 he = mix(loin(0, p, 16.), loin(1, p, 27.), smoothstep(.35,.65,br.g))*(.75+.5*br.r); he = saisonHerbe(he, br.b*.8); float ny = n.y+.16*(br.b-.5)+.10*(r1.b-.5);
 vec3 c = mix(ro, he, smoothstep(.70,.86,ny)*smoothstep(118.,60.,vW.y+40.*(br.r-.5))); float fo = smoothstep(.66,.80,ny)*smoothstep(.38,.55,br.g)*smoothstep(80.,46.,vW.y)*smoothstep(8.,20.,vW.y); c = mix(c, vec3(.040,.056,.026)*(.6+1.1*texture(uSN, vec3(p/11.,4.)).b), fo*.80); c = mix(c, vec3(.62,.50,.31)*(.8+.4*br.g), smoothstep(5.,1.5,vW.y+2.*(br.b-.5))*step(-60.,vW.z)*smoothstep(200.,250.,vW.z));
 c = mix(c, c*vec3(1.9,.92,.45), uSa.z*fo*.55); float ne = uSa.w*smoothstep(.46,.72,ny)*smoothstep(3.,12.,vW.y); c = mix(c, NEIGE*(.92+.12*br.g), ne*.92); diffuseColor.rgb = c*mix(1., nuage(p), .7); vec2 dn = (r1.rg*2.-1.)*.5+(r2.rg*2.-1.)*.35; gN = normalize(n+vec3(dn.x, 0., -dn.y)*(1.-ne*.7)); }`).replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(gN,0.)).xyz);');
  };
  // quatre bandes autour du champ de bataille
  const pas = q.detail < 1 ? 11 : 8, bande = (x0, x1, z0, z1) => { const nx = Math.round((x1 - x0) / pas), nz = Math.round((z1 - z0) / pas), P = [], B = [], I = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const X = x0 + (x1 - x0) * i / nx, Z = z0 + (z1 - z0) * j / nz; P.push(X, haut(X, Z), Z); B.push(0); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 1)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); const e = new THREE.Mesh(g, m); sc.add(e); };
  const E = 690; bande(-E, -LX, -E, 0); bande(-E, -LX, 0, E); bande(LX, E, -E, 0); bande(LX, E, 0, E); bande(-LX, LX, -E, -LZ); bande(-LX, LX, LZ, E); return haut;
}

/* ---------- la rivière ---------- */
/* ---------- herbes et fleurs ---------- */
// De vrais brins, un par un : chacun a sa taille, sa courbure, sa teinte et sa place, fixes dans le décor.
// Avec la distance ils sont moins nombreux mais jamais plus fins qu'un pixel : l'herbe reste dense, sans scintiller.
const CASE = 4, PLEIN = 14; // carrés de quatre mètres ; en deçà de quatorze mètres, tous les brins sont là
const PALIERS = [[24, 1, 2], [38, 14 / 21, 2], [62, 14 / 34, 1], [100, 14 / 56, 1], [158, 14 / 92, 1], [220, 14 / 148, 1]]; // jusqu'à quelle distance, part des brins, segments
const COMMUN = (LX, LZ, GL_HT) => `\nattribute vec3 iC; uniform float uD, uZ, uE, uH; uniform sampler2D uW0, uW1, uVe, uPi, uFo; uniform highp sampler2D uHt; varying vec3 vCo; varying vec2 vXZ;\n${NUAGE}${SANS}${TEINTE}${MODELE}${SAISON}${GL_HT}
vec3 pente(vec2 w){ return normalize(vec3(ht(w-vec2(.7,0.))-ht(w+vec2(.7,0.)), 1.4, ht(w-vec2(0.,.7))-ht(w+vec2(0.,.7)))); }
#define UVL vec2(${(.5 / LX).toFixed(7)},${(.5 / LZ).toFixed(7)})
vec2 place(vec2 a, vec4 hc){ if(hc.z > .5) a = a.yx; if(hc.w > .5) a.x = 1.-a.x; return iC.xy+fract(a+hc.xy)*${CASE.toFixed(1)}; }
vec3 couleurSol(vec4 so, float veg, vec2 w){ return mix(vec3(.112,.092,.038), mix(vec3(.108,.112,.022), vec3(.300,.215,.058), so.y/max(.01,so.x+so.y))*teinte(w), veg); }
float enneige(vec2 w){ return smoothstep(.27,.55, .90+.62*(texture2D(uBr, w*.0085+.31).r+texture2D(uBr, w.yx*.027+.12).b*.55-.775)+(uSa.w-1.)*.95)*step(.01,uSa.w); }
`;
export function creerHerbes(sc, M, q, LX, LZ, tH, GL_HT, W0, W1, uVe) {
  const NX = Math.ceil(LX * 2 / CASE), NZ = Math.ceil(LZ * 2 / CASE), uD = { value: 1 }, uZ = { value: 1 }, uE = { value: 1500 }, uH = { value: 1 }, NB = Math.round(q.brins * CASE * CASE), U = s => Object.assign(s.uniforms, { uT: temps, uW0: W0, uW1: W1, uVe, uHt: { value: tH }, uBr: uni.bruit, uD, uZ, uE, uH, uSa: uni.saison }, PIED), COM = COMMUN(LX, LZ, GL_HT);
  let g0 = 4321; const H = () => (g0 = (g0 * 16807) % 2147483647) / 2147483647;
  const instances = (g, mat, max) => { const ic = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); ic.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iC', ic); g.instanceCount = 0; const e = new THREE.Mesh(g, mat); e.frustumCulled = false; e.receiveShadow = true; e.renderOrder = 3; sc.add(e); return { e, g, ic, max, n: 0 }; };

  /* brins */
  const mB = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); mB.onBeforeCompile = s => {
    U(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aO; attribute vec2 aH;' + COM + 'vec3 gP;')
      .replace('#include <beginnormal_vertex>', `vec4 hc = hx(ivec2(iC.xy), 11); vec2 wo = place(aO.xy, hc); float tf = 0.; vec2 rt = vec2(0.);
 // la prairie des grandes batailles pousse par touffes : les brins se serrent autour d'un pied, hauts au milieu, couchés vers le dehors
 if(uH > 1.4){ ivec2 ct = ivec2(floor(wo/1.15)); vec4 hq = hx(ct, 41); vec2 ce = (vec2(ct)+.22+.56*hq.xy)*1.15; rt = wo-ce; float e = length(rt); if(hq.z < .80 && fract(aO.w*53.7) < .78){ float am = .34+.26*hq.w; wo = ce+rt*am; tf = (.55+.45*hq.w)*(1.-.75*smoothstep(.0,.75,e)); rt *= 1./max(.12,e); } } vec4 rb = fract(vec4(aO.w+hc.x*7.31, aO.w*37.7+hc.y*3.1, aO.w*91.3+hc.z*5.7, aO.w*211.1+hc.w*9.3)); vec2 uv0 = (wo+vec2(${LX}.,${LZ}.))*UVL, uw = uv0+ecart(wo)*UVL; vec4 ve = texture2D(uVe, uw), so = texture2D(uW0, uw); float sorte = floor(texture2D(uVe, uv0).g*4.+.5); vec3 gm = texture2D(uBr, mat2(.28,.96,-.96,.28)*wo*.163+.7).rgb; float pi = texture2D(uPi, uv0).r; vec2 fo = texture2D(uFo, uv0).rg, mo_ = modele(wo); float yo = ht(wo);
 float veg = clamp(so.x+so.y+.7*texture2D(uW1, uw).b, 0., 1.); vec3 oeil = vec3(wo.x,yo,wo.y)-cameraPosition; float d0 = length(oeil), d = d0*uZ;
 float fin = min(212., ${PLEIN.toFixed(1)}*uD/aO.z), k = smoothstep(.08,.45, ve.r-rb.y*.30)*smoothstep(.10,.55,veg)*smoothstep(fin, fin*.72, d); float mur = smoothstep(.07,.26,pi)*smoothstep(.98,.60,pi)*smoothstep(.47,.60,gm.g*.6+gm.r*.4)*step(.28,rb.y); k = max(k, mur*smoothstep(fin, fin*.72, d)); veg = max(veg, mur*.95); if(sorte > 2.5 && sorte < 3.5 || (sorte > .5 && sorte < 1.5 || sorte > 3.5) && rb.y > .5) k = 0.; k *= smoothstep(1.02,.72, pi+(rb.z-.5)*.3);
 vec3 objectNormal = vec3(0.,1.,0.); vec3 nS = normalize(pente(wo)-vec3(${AZ}.x,0.,${AZ}.y)*mo_.x);`)
      .replace('#include <begin_vertex>', `float t = aH.y, folle = max(mur, smoothstep(.10,.34,pi)*smoothstep(.95,.55,pi)); float hh = (.11+.20*gm.g+.15*rb.y*rb.y+.30*smoothstep(.56,.70,gm.g*.5+gm.r*.5)*rb.w)*(sorte > 1.5 ? 1.35 : 1.)*(1.+1.15*folle*step(.45,rb.w)); float appui = max(fo.r, fo.g*.75); hh *= k*(uH > 1.4 ? uH*mix(.62, 1.75, tf) : uH)*(1.-.62*appui);
 float an = rb.x*6.2832; vec2 ch = (texture2D(uBr, wo*.061+.31).rg-.5)*3.2, dir = normalize(vec2(cos(an),sin(an))*.8+ch+rt*2.2); float pen = (.35+.75*rb.z)*(1.+1.6*appui);
 float ra = texture2D(uBr, wo*.012-vec2(uT*.055,uT*.02)).r; float ven = smoothstep(.35,.75,ra)*.62+.10*sin(uT*2.1+wo.x*.9+rb.x*6.)*ra+.05*sin(uT*3.7+wo.y*1.7);
 vec2 vu = normalize(oeil.xz+1e-4), cote = vec2(-vu.y,vu.x); float to = (rb.w-.5)*1.3; cote = vec2(cote.x*cos(to)-cote.y*sin(to), cote.x*sin(to)+cote.y*cos(to)); float la = max((.020+.012*rb.z)*(.4+.6*uH), (uH > 1.4 ? 2.5 : 1.7)*d0/uE)*smoothstep(.0,.15,k);
 vec3 rep = vec3(wo.x, yo-.02, wo.y); vec3 transformed = rep+vec3(dir.x,0.,dir.y)*pen*hh*t*t+vec3(.92,0.,.35)*ven*hh*t*t*.9; transformed.y += hh*(t-.22*pen*t*t); transformed.xz += cote*aH.x*la*(1.-.82*t*t); gP = rep+nS*.10; if(k < .03) transformed = vec3(wo.x,-90.,wo.y); vXZ = wo;
 vec3 base = couleurSol(so, veg, wo); float sec = step(.955-.05*fo.g, rb.z); vec3 c = base*(.78+.44*rb.y)*vec3(1.+.16*(rb.w-.5),1.,1.-.20*(rb.w-.5)); c = mix(c, vec3(.23,.19,.085), sec*.8); float clair = mix(.46, 1.62, t); clair = mix(clair, 1.12, smoothstep(40.,150.,d)); if(uH > 1.4){ float pr_ = 1.-.62*smoothstep(26.,70.,d); clair = mix(1., clair, pr_); clair *= mix(1., mix(.66, 1.62, t), tf*pr_); c = mix(c, c*vec3(1.16,1.06,.72)+vec3(.030,.026,.004), tf*mix(.55, t, pr_)); } float lo_ = smoothstep(52.,120.,d); { float lo = lo_; c = mix(c, base*1.02, lo*.80); clair = mix(clair, 1.04, lo*.85); } c = saisonHerbe(c, rb.y*.5+gm.b*.5); { float ng = enneige(wo); hh *= 1.-.5*ng; transformed.y -= hh*t*.45*ng; c = mix(c, NEIGE*.92, ng*(.55+.4*t)); } vCo = c*creux(mo_.y, veg*(1.-uSa.w))*clair*(1.-.45*smoothstep(.25,.95,pi)*(1.-t*.6)); { float dos = .5+.5*dot(vu, ${AZ}), ta_ = t*t*(1.-lo_); vCo *= mix(vec3(1.), vec3(1.30,1.34,.86), 1.1*dos*ta_*(1.-uSa.w)); }`)
      .replace('#include <defaultnormal_vertex>', 'objectNormal = normalize(nS+.22*vec3(cos(aO.w*77.),0.,sin(aO.w*77.)));\n#include <defaultnormal_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCo; varying vec2 vXZ;\n' + NUAGE).replace('#include <map_fragment>', 'diffuseColor.rgb = vCo*nuage(vXZ);').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); ombrer(s, 'gP');
  };
  // places des brins : suite régulière brouillée, n'importe quel début de liste couvre déjà tout le carré
  const aO = new Float32Array(NB * 4); for (let i = 0; i < NB; i++) { const e = .9 / Math.sqrt(i + 1); aO.set([(i * .7548776662 + (H() - .5) * e + 9) % 1, (i * .5698402910 + (H() - .5) * e + 9) % 1, (i + .5) / NB, H()], i * 4); }
  const MAX = [260, 420, 900, 1700, 3000, 4200], lots = PALIERS.map(([, part, seg], n) => { const N = Math.ceil(NB * part), h = [], o = [], id = []; for (let i = 0; i < N; i++) { const b = h.length / 2, aj = (a, t) => { h.push(a, t); o.push(aO[i * 4], aO[i * 4 + 1], aO[i * 4 + 2], aO[i * 4 + 3]); }; aj(-.5, 0); aj(.5, 0); if (seg > 1) { aj(-.5, .5); aj(.5, .5); aj(0, 1); id.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4); } else { aj(0, 1); id.push(b, b + 1, b + 2); } } const g = new THREE.InstancedBufferGeometry(), v = h.length / 2; g.setAttribute('position', new THREE.BufferAttribute(new Uint8Array(v * 3), 3)); g.setAttribute('normal', g.attributes.position); g.setAttribute('aH', new THREE.Float32BufferAttribute(h, 2)); g.setAttribute('aO', new THREE.Float32BufferAttribute(o, 4)); g.setIndex(id); return instances(g, mB, MAX[n]); });

  /* fleurs : petites corolles, par familles */
  const mF = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); mF.onBeforeCompile = s => {
    U(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aO; attribute vec3 aP;' + COM + 'vec3 gP;').replace('#include <beginnormal_vertex>', `vec4 hc = hx(ivec2(iC.xy), 23); vec2 wo = place(aO.xy, hc), wm = wo; float bq = 0.;
 // jamais deux bouquets pareils : traînées étirées au hasard, plus ou moins serrées, denses au cœur des semis, avec des fleurs isolées autour
 if(uH > 1.4){ vec2 wd = wo+(texture2D(uBr, wo*.043+.23).rg-.5)*5.; ivec2 ct = ivec2(floor(wd/2.7)); vec4 hq = hx(ct, 57), hs = hx(ct, 83); vec2 ce = (vec2(ct)+.5)*2.7+wo-wd; float seul = fract(aO.w*23.7+hc.x*3.7), sm = texture2D(uBr, wo*.0125+.62).g*.6+texture2D(uBr, wo*.031+.2).b*.4;
  float az = hs.x*6.2832; vec2 ax = vec2(cos(az),sin(az)), dd = wo-ce; float se = mix(.22,.95,hs.y*hs.y), al = mix(.25,1.,hs.z); if(seul < .72) wo = ce+(hq.xy-.5)*1.7+ax*dot(dd,ax)*min(1.25,se*1.5)+vec2(-ax.y,ax.x)*dot(dd,vec2(-ax.y,ax.x))*se*al; float dru = smoothstep(.40,.60,sm); bq = seul < .72 ? step(hq.z, .06+.52*dru)*step(fract(aO.w*71.3+hc.y), .35+.65*hs.w) : step(fract(aO.w*131.9+hc.z*5.1), .05+.30*dru); }
 // massifs semés sur la carte : vus de haut, une nuée de petites fleurs serrées remplace les touffes en carton
 float mas = step(3.5, floor(texture2D(uVe, (wm+vec2(${LX}.,${LZ}.))*UVL).g*4.+.5)), haut_; if(mas > .5) wo = wm; haut_ = smoothstep(.45,.80, normalize(cameraPosition-vec3(wo.x,ht(wo),wo.y)).y); vec4 rb = fract(vec4(aO.w+hc.x*7.31, aO.w*37.7+hc.y*3.1, aO.w*91.3+hc.z*5.7, aO.w*211.1+hc.w*9.3)); vec2 uv0 = (wo+vec2(${LX}.,${LZ}.))*UVL, uw = uv0+ecart(wo)*UVL; vec4 ve = texture2D(uVe, uw), so = texture2D(uW0, uw); float sorte = floor(texture2D(uVe, uv0).g*4.+.5), yo = ht(wo); vec2 fo = texture2D(uFo, uv0).rg; float mf = texture2D(uBr, wo*.019+.15).b*.55+texture2D(uBr, wo*.11+.4).g*.45; vec3 objectNormal = vec3(0.,1.,0.);
 float d0 = length(vec3(wo.x,yo,wo.y)-cameraPosition), d = d0*uZ, k = (mas > .5 ? step(rb.w, .25+1.1*smoothstep(.15,.75,ve.r))*(.35+.65*haut_) : (uH > 1.4 ? bq : smoothstep(.52,.60,mf+rb.y*.12-.04))*step(.35,ve.r)*step(.6,so.x+so.y)*step(rb.w, (uH > 1.4 ? .75 : .16)+1.1*so.x)*step(sorte,.5))*smoothstep(uH > 1.8 ? 100. : uH > 1.4 ? 76. : 64.,uH > 1.8 ? 66. : uH > 1.4 ? 50. : 36.,d)*(1.-.9*fo.r)*step(texture2D(uPi,uv0).r,.5)*step(rb.z, uSa.x*1.1+uSa.y*.42+uSa.z*.14); if(aO.z > .6) k *= smoothstep(29.,22.,d);`)
      .replace('#include <begin_vertex>', `float fam = texture2D(uBr, wo*.0083+.7).g+(rb.x-.5)*.22; if(uH > 1.4) fam = fam < .64 ? .30 : fam; else if(so.y > so.x*1.4) fam = .58; vec3 pet = fam < .43 ? vec3(.92,.90,.82) : fam < .50 ? vec3(.95,.70,.06) : fam < .56 ? vec3(.30,.36,.86) : fam < .61 ? vec3(.80,.09,.05) : vec3(.70,.34,.66); if(mas > .5){ float qm = texture2D(uBr, wo*.031+.27).g+(rb.y-.5)*.07; pet = (qm < .47 ? vec3(.34,.20,.62) : qm < .60 ? vec3(.74,.36,.46) : vec3(.84,.76,.56))*(.72+.5*rb.x); fam = .7; } float ra = texture2D(uBr, wo*.012-vec2(uT*.055,uT*.02)).r, ven = smoothstep(.35,.75,ra)*.10+.02*sin(uT*2.3+wo.x+rb.x*6.); float ry = max((.036+.044*rb.z*rb.z)*(fam < .43 ? 1. : .85), (uH > 1.4 ? 1.10+1.0*rb.z : 2.3)*d0/uE)*k, hh = (.17+.20*rb.w)*k*uH; float an = rb.x*6.28, ti = .35+.4*rb.y; vec3 p = vec3(aP.x*cos(an)-aP.z*sin(an), aP.y, aP.x*sin(an)+aP.z*cos(an)); vec2 il = vec2(cos(an*3.),sin(an*3.)); p.y += dot(p.xz,il)*ti;
 vec3 transformed = vec3(wo.x+ven, yo+hh, wo.y+ven*.4)+p*ry; gP = vec3(wo.x,yo+.15,wo.y); if(k < .05) transformed = vec3(wo.x,-90.,wo.y); vXZ = wo; vCo = aP.y > .3 ? (fam < .43 ? vec3(.90,.58,.05) : pet*.45) : pet;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCo; varying vec2 vXZ;\n' + NUAGE).replace('#include <map_fragment>', 'diffuseColor.rgb = vCo*nuage(vXZ);').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); ombrer(s, 'gP');
  };
  // de près, dix facettes et toutes les fleurs ; au-delà de trente mètres, cinq facettes et six fleurs sur dix, un peu plus larges
  const semis = [...Array(q.fleurs)].map((_, i) => [H(), H(), (i + .5) / q.fleurs, H()]), fleurs = [[1, 10, 420], [.6, 5, 1600]].map(([part, m, max]) => { const p = [], o = [], id = []; for (const a of semis.slice(0, Math.ceil(q.fleurs * part))) { const b = p.length / 3, aj = (x, y, z) => { p.push(x, y, z); o.push(...a); }; aj(0, .4, 0); for (let k = 0; k < m; k++) { const t = k / m * 6.2832, r = m > 5 ? k % 2 ? .52 : 1 : .86; aj(Math.cos(t) * r, 0, Math.sin(t) * r); } for (let k = 0; k < m; k++) id.push(b, b + 1 + k, b + 1 + (k + 1) % m); } const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Uint8Array(p.length), 3)); g.setAttribute('normal', g.attributes.position); g.setAttribute('aP', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(o, 4)); g.setIndex(id); return instances(g, mF, max); });

  /* roseaux, fougères et blés : touffes en carton découpé */
  const NT = 40, mC = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: .40, alphaToCoverage: true }); mC.onBeforeCompile = s => {
    U(s); s.uniforms.uHe = { value: MAT.herbes }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aO; attribute vec2 aH; varying vec2 vU; varying vec2 vMe;' + COM + 'vec3 gP;')
      .replace('#include <beginnormal_vertex>', `vec4 hc = hx(ivec2(iC.xy), 11); vec2 wo = place(aO.xy, hc); vec3 objectNormal = pente(wo);`)
      .replace('#include <begin_vertex>', `vec2 uv0 = (wo+vec2(${LX}.,${LZ}.))*UVL, uw = uv0+ecart(wo)*UVL; vec4 ve = texture2D(uVe, uw), so = texture2D(uW0, uw); vec3 gm = texture2D(uBr, wo.yx*.043+.4).rgb; float yo = ht(wo); vec2 fo = texture2D(uFo, uv0).rg; float dens = ve.r, sorte = floor(texture2D(uVe, uv0).g*4.+.5), r = fract(aO.w+hc.x*7.31+aO.z*3.7), rg = hc.y*.13+aO.z; float d = length(cameraPosition-vec3(wo.x,yo,wo.y))*uZ, fin = min(230., 34.*pow(aO.z, -.77)*uD*iC.z), k = smoothstep(.10,.55, dens-fract(r*5.3+rg)*.35)*smoothstep(fin, fin*.70, d);
 float am = clamp(pow(max(d,30.)/30., .36), 1., 1.5), ca = 0., hh = .5; if(sorte < .5) k = 0.; else if(sorte < 1.5){ ca = 3.; hh = .80; if(r > .55) k = 0.; } else if(sorte < 2.5){ ca = 6.; hh = 1.05; if(r < .45) k = 0.; } else if(sorte > 3.5){ float q = texture2D(uBr, wo*.031+.27).g+(rg-.5)*.10; ca = q < .47 ? 0. : q < .60 ? 1. : 2.; hh = ca > 1.5 ? .92 : .84; if(r > .46) k = 0.; } else { ca = 7.; hh = 1.12; k = step(.06, dens)*smoothstep(fin, fin*.8, d); } { float tq = fract(r*41.7+rg*9.); if(ca < 2.5) k *= step(tq, uSa.x*1.1+uSa.y*.8+uSa.z*.35+uSa.w*.16); else if(ca > 6.5) hh *= uSa.x*.62+uSa.y*1.06+uSa.z*(.30+.12*tq)+uSa.w*.20; } if(ca < 2.5) k *= mix(smoothstep(82.,46.,d), smoothstep(128.,84.,d), smoothstep(.42,.72, (cameraPosition.y-yo)/max(1.,length(cameraPosition-vec3(wo.x,yo,wo.y))))); k *= smoothstep(1.,.7,texture2D(uPi,uv0).r);
 hh *= (.80+.42*fract(r*7.3))*mix(1., am, .5)*(1.-.5*fo.r); float la = 1.25*am*(.80+.4*fract(r*23.)); float an = (r+rg)*50.; mat2 ro = mat2(cos(an),-sin(an),sin(an),cos(an)); vec3 pp = vec3(ro*position.xz*la*mix(.5,1.,k), position.y*hh*k).xzy;
 // les touffes fleuries se tournent et se couchent vers le regard : vues de haut, ce sont des bouquets, pas des traits
 float hv = aH.y; if(ca > 2.5){ vec3 oe = cameraPosition-vec3(wo.x,yo,wo.y); float el = clamp(oe.y/length(oe), 0., 1.), co = smoothstep(.45,.80,el); vec2 hz = normalize(oe.xz+1e-4), dr = vec2(hz.y,-hz.x); float tw = (r-.5)*1.1; dr = vec2(dr.x*cos(tw)-dr.y*sin(tw), dr.x*sin(tw)+dr.y*cos(tw)); float tt = .86*el; vec3 bb = vec3(dr.x,0.,dr.y)*(aH.x-.5)*la*k+(vec3(0.,sqrt(1.-tt*tt),0.)-vec3(hz.x,0.,hz.y)*tt)*aH.y*hh*k; vec2 ec = (vec2(fract(r*17.3+normal.x*.37), fract(rg*29.1+normal.x*.61))-.5)*1.1; bb.xz += ec*step(.5,normal.x); pp = mix(pp, bb, co); }
 // les massifs fleuris, eux, montrent leurs têtes : de petits éclats posés à plat sur l'herbe, tournés et éparpillés au hasard
 else { vec3 oe = cameraPosition-vec3(wo.x,yo,wo.y); float co = smoothstep(.42,.72, oe.y/length(oe)), nl = normal.x*1.37+r*9.1, tw = fract(nl*3.71+rg*5.3)*6.2832, gr_ = la*(.42+.34*fract(nl*7.9))*(ca > 1.5 ? .42 : ca < .5 ? .85 : 1.); vec2 u = vec2(cos(tw),sin(tw)), ec = vec2(fract(nl*5.17+rg*2.9), fract(nl*2.63+rg*7.7))-.5; vec3 bb = vec3((u*(aH.x-.5)+vec2(-u.y,u.x)*(aH.y-.5)*.8)*gr_*k+ec*1.7, hh*(.45+.3*fract(nl*4.3))*k).xzy; pp = mix(pp, bb, co); hv = mix(aH.y, .52+.48*aH.y, co); }
 float ra = texture2D(uBr, wo*.012-vec2(uT*.055,uT*.02)).r; float ven = (smoothstep(.35,.75,ra)*.85+.10*sin(uT*2.3+wo.x*.9+r*6.)+.06*sin(uT*4.1+wo.y*1.7)); float fl = aH.y*aH.y*hh; vec3 pr = pp; pp.xz += vec2(.40,.15)*ven*fl*k; pp.y -= ven*ven*.10*fl*k;
 vec3 transformed = pp+vec3(wo.x, yo-.04, wo.y); gP = pr+vec3(wo.x, yo, wo.y); if(k < .03) transformed = vec3(wo.x, -90., wo.y); vXZ = wo;
 vU = (vec2(mod(ca,4.), floor(ca/4.))+vec2(.015+.97*aH.x, .995-.985*hv))*vec2(.25,.5); vCo = couleurSol(so, 1., wo); vCo = saisonHerbe(vCo, gm.b); vCo = mix(vCo, NEIGE*.85, enneige(wo)*.6); vMe = vec2(ca, hv);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vU; varying vec3 vCo; varying vec2 vXZ; varying vec2 vMe; uniform sampler2D uHe;\n' + SAISON + NUAGE).replace('#include <map_fragment>', `vec4 he = texture2D(uHe, vU); vec2 dt = fwidth(vU*vec2(1024.,512.)); he.a *= 1.+.28*max(0., log2(max(dt.x,dt.y))); float ca = floor(vMe.x+.5), y = vMe.y;
 float brin = clamp(dot(he.rgb, vec3(.25,.68,.07))/.140, .45, 1.75); vec3 c = vCo*mix(1., brin, smoothstep(.0,.40,y))*mix(vec3(.97), vec3(.93,.97,.84), y);
 if(ca > 6.5){ float l = dot(he.rgb, vec3(.33)); c = he.rgb*.72; c = mix(c, l*vec3(.34,.62,.13), uSa.x*(.92-.25*y)); c = mix(c, l*vec3(.70,.52,.30), uSa.z*.8); c = mix(c, NEIGE*(.7+.3*y), uSa.w*.75); } else if(ca < 2.5) { vec3 f = he.rgb; float g = dot(f, vec3(.35,.45,.20)); f = mix(vec3(g), f, ca < .5 ? .62 : ca < 1.5 ? .74 : .70)*(ca < .5 ? vec3(.95,.92,.98) : ca < 1.5 ? vec3(.92) : vec3(.74,.70,.60)); c = mix(vCo, f, smoothstep(.0,.55,y)*(.55+.45*step(.3,fract(vXZ.x*.37+vXZ.y*.61)))); } else if(ca < 3.5) c = mix(vCo, he.rgb*vec3(.95,.92,.8), smoothstep(.0,.3,y)); diffuseColor = vec4(c*nuage(vXZ), min(1.,he.a));`).replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); ombrer(s, 'gP');
  };
  const aT = new Float32Array(NT * 4); for (let i = 0; i < NT; i++) aT.set([(i * .7548776662 + H() * .1) % 1, (i * .5698402910 + H() * .1) % 1, (i + .5) / NT, H()], i * 4);
  const cartes = [[60, 1, 3], [250, .45, 2]].map(([, part, lames], n) => { const N = Math.ceil(NT * part), p = [], nl = [], h = [], o = [], id = []; for (let t = 0; t < N; t++) for (let l = 0; l < lames; l++) { const a = l / lames * Math.PI + .3, c = Math.cos(a), s = Math.sin(a), b = p.length / 3; for (let j = 0; j <= 1; j++) for (const e of [-1, 1]) { const pen = .30 * j * (l % 2 ? 1 : -1); p.push(e * .5 * c - s * pen, j, e * .5 * s + c * pen); h.push((e + 1) / 2, j); nl.push(l, 0, 0); o.push(aT[t * 4], aT[t * 4 + 1], aT[t * 4 + 2], aT[t * 4 + 3]); } id.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nl, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(h, 2)); g.setAttribute('aO', new THREE.Float32BufferAttribute(o, 4)); g.setIndex(id); return instances(g, mC, n ? 1400 : 500); });

  // ce qui pousse dans chaque carré : 1 herbe, 2 roseaux ou fougères, 4 blé
  const V = uVe.value.image.data, VW = uVe.value.image.width, VH = uVe.value.image.height, T = tH.image.data, TW = tH.image.width, vie = new Uint8Array(NX * NZ), haut = new Float32Array(NX * NZ);
  const relever = (i, j) => { const u0 = Math.max(0, Math.floor(((i * CASE - 1.5) / (LX * 2)) * VW)), u1 = Math.min(VW - 1, Math.ceil((((i + 1) * CASE + 1.5) / (LX * 2)) * VW)), v0 = Math.max(0, Math.floor(((j * CASE - 1.5) / (LZ * 2)) * VH)), v1 = Math.min(VH - 1, Math.ceil((((j + 1) * CASE + 1.5) / (LZ * 2)) * VH)); let b = 0; for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) { const o = (v * VW + u) * 4; if (V[o] < 24) continue; const t = V[o + 1]; b |= t < 32 ? 1 : t < 160 || t > 230 ? 3 : 4; } vie[j * NX + i] = b; const y = T[Math.min(tH.image.height - 1, Math.round((j + .5) * CASE)) * TW + Math.min(TW - 1, Math.round((i + .5) * CASE))]; haut[j * NX + i] = Number.isFinite(y) ? y : 0; };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) relever(i, j);
  const sph = new THREE.Sphere(new THREE.Vector3(), 3.7), tous = [...lots, ...cartes, ...fleurs]; const mettre = (l, x, z, v) => { const o = l.n++ * 3, A = l.ic.array; A[o] = x; A[o + 1] = z; A[o + 2] = v; };
  M.herbe = { uD, uH, lots, tous, replanter(x, z, r) { const i0 = Math.max(0, Math.floor((x - r + LX) / CASE)), i1 = Math.min(NX - 1, Math.floor((x + r + LX) / CASE)), j0 = Math.max(0, Math.floor((z - r + LZ) / CASE)), j1 = Math.min(NZ - 1, Math.floor((z + r + LZ) / CASE)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) relever(i, j); },
    dessiner(cam, fr, px) {
      const k = uZ.value = Math.tan(cam.fov * Math.PI / 360) / .364, C = cam.position, R = 216 / k; uE.value = px; for (const l of tous) l.n = 0; const i0 = Math.max(0, Math.floor((C.x - R + LX) / CASE)), i1 = Math.min(NX - 1, Math.floor((C.x + R + LX) / CASE)), j0 = Math.max(0, Math.floor((C.z - R + LZ) / CASE)), j1 = Math.min(NZ - 1, Math.floor((C.z + R + LZ) / CASE));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const n = j * NX + i, v = vie[n]; if (!v) continue; const x = i * CASE - LX, z = j * CASE - LZ, y = haut[n]; sph.center.set(x + 2, y + .4, z + 2); const d = (Math.hypot(sph.center.x - C.x, y - C.y, sph.center.z - C.z) - 3) * k; if (d > 214 || !brume.vu(x + 2, z + 2) || !fr.intersectsSphere(sph)) continue;
        if (v & 3) { const e = d / uD.value; let q = 0; while (q < 5 && e > PALIERS[q][0]) q++; while (q < 5 && lots[q].n >= lots[q].max) q++; if (lots[q].n < lots[q].max) mettre(lots[q], x, z, 1); if (d < (uH.value > 1.8 ? 102 : uH.value > 1.4 ? 78 : 68) && v & 1) { const l = fleurs[d < 27 && fleurs[0].n < fleurs[0].max ? 0 : 1]; if (l.n < l.max) mettre(l, x, z, 1); } }
        if (v & 6) { const l = cartes[d < 60 * (v & 4 ? 1.8 : 1) ? 0 : 1]; if (l.n < l.max) mettre(l, x, z, v & 4 ? 2.6 : 1); } }
      for (const l of tous) { l.g.instanceCount = l.n; l.e.visible = l.n > 0; l.ic.clearUpdateRanges(); l.ic.addUpdateRange(0, l.n * 3); l.ic.needsUpdate = true; }
    } };
}

/* ---------- arbres et buissons ---------- */
export class Foret {
  constructor(sc, q) {
    const [meta, bin] = MAT.arbres; this.q = q; this.esp = {}; this.liste = [];
    const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: .45, alphaToCoverage: true }); mat.onBeforeCompile = s => this.habit(s, false);
    const omb = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, alphaTest: .5 }); omb.onBeforeCompile = s => this.habit(s, true); const inv = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const geo = (L, max) => { const g = new THREE.InstancedBufferGeometry(), at = (r, T, n, k, no) => g.setAttribute(k, new THREE.BufferAttribute(new T(bin, r[0], r[1]), n, no)); at(L.p, Int16Array, 4, 'position', true); at(L.o, Int8Array, 4, 'normal', true); g.setAttribute('uv', new THREE.Float16BufferAttribute(new Uint16Array(bin, L.u[0], L.u[1]), 2)); at(L.q, Uint8Array, 4, 'aQ', true); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, L.i[0], L.i[1]), 1)); for (const k of ['iA', 'iB']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = 0; return g; };
    const mesh = (g, m, d, om) => { const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.castShadow = om; e.receiveShadow = m !== inv; if (d) e.customDepthMaterial = d; sc.add(e); return e; };
    for (const n in meta) { const E = meta[n], p = geo(E.lod[0], 90), l = geo(E.lod[1], 420), o = geo(E.lod[1], 90); this.esp[n] = { h: E.h, l: E.l, lots: [mesh(p, mat, null, false), mesh(l, mat, null, false), mesh(o, inv, omb, true)] }; } this.omb = omb; this.geo = geo; this.meta = meta;
    this.sph = new THREE.Sphere();
  }
  // copies invisibles de tous les arbres, pour la carte d'ombres fixe
  fantomes(sc) { const F = {}; for (const n in this.meta) { const e = new THREE.Mesh(this.geo(this.meta[n].lod[1], Math.max(1, this.liste.filter(a => a.esp === n).length + 90)), this.omb); e.frustumCulled = false; e.matrixAutoUpdate = false; sc.add(e); F[n] = e; } return F; }
  semerFantomes(F, z, R, U) { for (const n in F) F[n].geometry.instanceCount = 0; for (const a of this.liste) { if (a.mort || a.sol) continue; if (z) { const u = R.x * a.x + R.z * a.z, v = U.x * a.x + U.y * a.y + U.z * a.z; if (u < z[0] - 14 || u > z[2] + 14 || v < z[1] - 26 || v > z[3] + 14) continue; } this.poser(F[a.esp], a, 1e9); } for (const n in F) { const g = F[n].geometry; F[n].visible = g.instanceCount > 0; for (const c of ['iA', 'iB']) { g.attributes[c].clearUpdateRanges(); g.attributes[c].needsUpdate = true; } } }
  habit(s, om) {
    Object.assign(s.uniforms, { uT: temps, uFe: { value: MAT.feuilles }, uEc: { value: MAT.ecorce }, uBr: uni.bruit, uSo: uni.soleil, uNu: uni.nuit, uSa: uni.saison });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aQ, iA, iB; varying vec2 vU; varying vec4 vQ; varying vec3 vMo; varying float vR, vC; uniform float uT; uniform sampler2D uBr; mat3 mA;
mat3 pose(){ float c = cos(iA.w), s = sin(iA.w); mat3 Y = mat3(c,0.,-s, 0.,1.,0., s,0.,c); float a = iB.y, ca = cos(a), sa = sin(a), k = cos(iB.z), l = sin(iB.z); vec3 u = vec3(k,0.,l); mat3 K = mat3(0.,u.z,-u.y, -u.z,0.,u.x, u.y,-u.x,0.); mat3 T = mat3(1.)+K*sa+K*K*(1.-ca); return T*Y; }`)
      .replace('#include <beginnormal_vertex>', 'mA = pose(); vec3 objectNormal = mA*normal.xyz;')
      .replace('#include <begin_vertex>', `${om ? 'mA = pose();' : ''} vec3 pl = position.xyz*24.*iB.x; float ra = texture2D(uBr, iA.xz*.012-vec2(uT*.055,uT*.02)).r; float ph = iA.w*9.; float am = aQ.y*aQ.y; vec3 ve = vec3(.42,0.,.16)*(.25+ra)*am*(.8+.5*sin(uT*1.25+ph+pl.y*.15)); ve += aQ.x*am*.075*vec3(sin(uT*3.1+aQ.w*40.+pl.x), sin(uT*2.7+aQ.w*60.), cos(uT*3.4+aQ.w*50.+pl.z))*(.4+ra); vec3 transformed = mA*pl+${om ? 'vec3(0.)' : 've'}*(1.-min(1.,abs(iB.y)))+iA.xyz; vU = uv; vQ = aQ; vMo = transformed; vR = fract(iB.w); vC = floor(iB.w)/16.;`);
    const decl = '#include <common>\nvarying vec2 vU; varying vec4 vQ; varying vec3 vMo; varying float vR, vC; uniform sampler2D uFe, uEc; uniform vec3 uSo; uniform float uNu;\n' + SAISON;
    if (!om) ombrer(s, 'mA*pl+iA.xyz');
    if (om) s.fragmentShader = s.fragmentShader.replace('#include <common>', decl).replace('#include <map_fragment>', 'if(vQ.x > .5){ if(fract(vQ.w*23.+vQ.z*5.+vR*3.) < vC*1.12-.1) discard; diffuseColor.a = texture2D(uFe, vU).a*1.25; if(vU.y < .5 && fract(vQ.w*37.+vR*11.) < uSa.w*.80) discard; }');
    else s.fragmentShader = s.fragmentShader.replace('#include <common>', decl + NUAGE + VOILE).replace('#include <map_fragment>', `float vo = voile(vMo); if(vo*.93 > trame()) discard; float bru = 0.; if(vQ.x > .5){ float hb = fract(vQ.w*23.+vQ.z*5.+vR*3.); if(hb < vC*1.12-.1) discard; bru = smoothstep(.0,.30,vC)*(1.-smoothstep(.0,.35,hb-vC)); vec4 f = texture2D(uFe, vU); vec2 dt = fwidth(vU*1024.); f.a *= 1.+.30*max(0., log2(max(dt.x,dt.y))); float v1 = fract(vR*7.13), v2 = fract(vR*3.71); f.rgb *= mix(vec3(1.02,.94,.66), vec3(1.34,1.06,.62), v1*.62+vQ.w*.22)*(.82+.34*v2)*(.84+.30*vQ.w); if(vU.x < .5 && vU.y > .5) f.rgb *= vec3(.60,.56,.62); else if(vU.y < .5) f.rgb *= vec3(.78,.74,.72); float cad = vU.y < .5 ? 1. : vU.x > .5 ? step(fract(vR*5.3), .62) : 0., ha = fract(vQ.w*37.+vR*11.), lf = dot(f.rgb, vec3(.34,.56,.10));
  if(vU.y < .5 && ha < uSa.w*.80) discard; f.rgb = mix(f.rgb, f.rgb*vec3(1.02,1.22,.86), uSa.x*(vU.y < .5 ? .8 : .35)); f.rgb = mix(f.rgb, f.rgb*vec3(1.16,1.02,.82), uSa.y*.7);
  if(cad > .5){ vec3 au = v1 < .34 ? vec3(3.3,.72,.16) : v1 < .70 ? vec3(3.5,1.50,.20) : vec3(3.1,2.15,.32); f.rgb = mix(f.rgb, lf*au*(.80+.45*ha), uSa.z*.93); float fl = step(ha, vU.y < .5 ? .46 : .26)*smoothstep(.30,.62,vQ.z); f.rgb = mix(f.rgb, mix(vec3(.95,.42,.55), vec3(.97,.74,.78), v2)*(.50+1.1*lf*3.), uSa.x*fl*.9); }
  f.rgb = mix(f.rgb, NEIGE*(.75+.6*lf*2.), uSa.w*smoothstep(.45,.95,vQ.z)*step(.30,fract(ha*7.1))*.80); f.rgb *= vQ.z*vQ.z*1.05+.10; f.rgb = mix(f.rgb, vec3(.055,.034,.020), min(1.,bru+smoothstep(.1,.6,vC)*.75)); diffuseColor = vec4(f.rgb*nuage(vMo.xz), min(1.,f.a)); }
 else { float co = floor(vQ.w*255.+.5); vec3 e = texture2D(uEc, vec2((co+.03+.94*abs(fract(vU.x*.5)*2.-1.))/3., vU.y*.35)).rgb; e = mix(e, e*vec3(.16,.14,.13), smoothstep(.05,.6,vC)); diffuseColor = vec4(e*(.35+.85*vQ.z)*nuage(vMo.xz), 1.); }`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vQ.x > .5){ vec3 vd = normalize(vMo-cameraPosition); float tr = pow(max(dot(vd, uSo), 0.), 3.); totalEmissiveRadiance += diffuseColor.rgb*vec3(1.25,1.15,.5)*(tr*1.1+.10)*(1.-uNu); }');
  }
  ajouter(x, y, z, esp, ech, extra) { const a = Object.assign({ x, y, z, esp, ech, rot: Math.random() * 6.283, tein: Math.random(), pen: 0, dir: 0 }, extra); this.liste.push(a); return a; }
  dessiner(cam, fr) {
    const px = cam.position.x, py = cam.position.y, pz = cam.position.z, zoom = Math.tan(cam.fov * Math.PI / 360) / .364, D0 = (this.q.detail < 1 ? 30 : 46) / zoom, D1 = 430; const S = this.sph; for (const n in this.esp) for (const l of this.esp[n].lots) l.geometry.instanceCount = 0;
    for (const a of this.liste) {
      const d = Math.hypot(a.x - px, a.y - py, a.z - pz), E = this.esp[a.esp]; if (d > D1 || a.h && d > 110 * (E.h < 3 ? 1 : 9)) continue; S.center.set(a.x, a.y + E.h * a.ech * .5, a.z); S.radius = E.h * a.ech * .62 + (E.h > 3 ? 7 : 1); if (!brume.vu(a.x, a.z) || d > 14 && !fr.intersectsSphere(S)) continue;
      const pr = d < D0 * (E.h < 3 ? .8 : 1), L = E.lots; this.poser(L[pr ? 0 : 1], a, pr ? 90 : 420); if (a.mort) this.poser(L[2], a, 90);
    }
    for (const n in this.esp) for (const l of this.esp[n].lots) { const g = l.geometry, k = g.instanceCount; l.visible = k > 0; for (const c of ['iA', 'iB']) { const t = g.attributes[c]; t.clearUpdateRanges(); t.addUpdateRange(0, k * 4); t.needsUpdate = true; } }
  }
  poser(m, a, max) { const g = m.geometry, i = g.instanceCount; if (i >= max) return; g.instanceCount++; const A = g.attributes.iA.array, B = g.attributes.iB.array, o = i * 4; A[o] = a.x; A[o + 1] = a.y; A[o + 2] = a.z; A[o + 3] = a.rot; B[o] = a.ech; B[o + 1] = a.pen; B[o + 2] = a.dir; B[o + 3] = a.suie ? Math.min(.998, a.tein) + Math.round(a.suie * 16) : a.tein; }
}

/* ---------- rochers, avec ou sans veines d'or ---------- */
export function geoRoche(g0, det = 3) {
  let g = g0; const R = () => (g = (g * 16807) % 2147483647) / 2147483647; R(); const I = new THREE.IcosahedronGeometry(1, det), p = I.attributes.position, cle = new Map(), P = [], ix = []; const pl = []; for (let i = 0; i < 15; i++) { const u = R() * 2 - 1, t = R() * 6.283, q = Math.sqrt(1 - u * u); pl.push([q * Math.cos(t), u * .8, q * Math.sin(t), .50 + R() * R() * .46]); }
  for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], k = v.map(q => q.toFixed(3)).join(); let j = cle.get(k); if (j === undefined) { let r = 1.05; for (const [a, b, c, d] of pl) { const s = v[0] * a + v[1] * b + v[2] * c; if (s > .05) r = Math.min(r, d / s); } r *= 1 + .05 * Math.sin(v[0] * 9 + g0) * Math.sin(v[1] * 11) + .03 * Math.sin(v[2] * 21 + v[0] * 13); j = P.length / 3; cle.set(k, j); P.push(v[0] * r, v[1] * r * .8, v[2] * r); } ix.push(j); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(ix); G.computeVertexNormals(); return G;
}
export const matRoche = (or = 0) => {
  const m = new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0 }); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uSC: { value: MAT.sol.c }, uSN: { value: MAT.sol.n }, uBr: uni.bruit, uT: temps, uSa: uni.saison });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vNw, vLo;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{ mat4 mm = modelMatrix;
#ifdef USE_INSTANCING
 mm = modelMatrix*instanceMatrix;
#endif
 vW = (mm*vec4(position,1.)).xyz; vNw = normalize(mat3(mm)*normal); vLo = position; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vNw, vLo; vec3 gN; float gO = 0.;\n' + SOL_GLSL).replace('#include <map_fragment>', `{ vec3 n = normalize(vNw), b = pow(abs(n), vec3(4.)); b /= b.x+b.y+b.z; vec3 p = vW/2.6; vec3 c = vec3(0.); vec3 d = vec3(0.); float h = 0.;
 { vec4 t = texture(uSN, vec3(p.zy,3.)); c += b.x*texture(uSC, vec3(p.zy,3.)).rgb; d += b.x*vec3(0., -(t.g*2.-1.), t.r*2.-1.); h += b.x*t.b; } { vec4 t = texture(uSN, vec3(p.xz,3.)); c += b.y*texture(uSC, vec3(p.xz,3.)).rgb; d += b.y*vec3(t.r*2.-1., 0., -(t.g*2.-1.)); h += b.y*t.b; } { vec4 t = texture(uSN, vec3(p.xy,3.)); c += b.z*texture(uSC, vec3(p.xy,3.)).rgb; d += b.z*vec3(t.r*2.-1., -(t.g*2.-1.), 0.); h += b.z*t.b; }
 c = mix(c, vec3(dot(c,vec3(.33)))*${or === 2 ? 'vec3(1.02,1.,.96)' : 'vec3(1.32,.96,.62)'}, ${or === 2 ? '.5' : '.74'})*(${or === 2 ? '.55+.95*h' : '.42+.86*h'}); vec3 br = texture2D(uBr, vW.xz*.12+vW.y*.05).rgb; float mo = smoothstep(.45,.85, n.y+.55*(br.r-.5))*${or === 1 ? '.25' : or === 2 || or === 3 ? '.12' : '.85'}; c = mix(c, saisonHerbe(texture(uSC, vec3(vW.xz/2.2,0.)).rgb*.72, br.g), mo); c = mix(c, NEIGE*(.9+.15*br.g), uSa.w*smoothstep(.42,.72, n.y+.5*(br.r-.5))*.92);
 ${or === 2 ? 'c = mix(c, vec3(dot(c,vec3(.33))), .6)*1.75+.03;' : or === 3 ? 'c = mix(c, vec3(dot(c,vec3(.33))), .7)*vec3(.50,.45,.44);' : or ? 'float ve = abs(texture2D(uBr, vLo.xy*.34+vLo.z*.21).g-.5+.12*(h-.5)); gO = smoothstep(.034,.016,ve)*step(-.55,vLo.y); c = mix(c, vec3(.92,.58,.13)*(.55+.8*h), gO);' : ''}
 diffuseColor.rgb *= c*nuage(vW.xz); gN = normalize(n+d*.95); }`).replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(gN,0.)).xyz);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .28, gO);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = gO*.9;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.42,.22,.03)*gO*(.55+.25*sin(uT*2.+vLo.x*5.));'); ombrer(s);
  }; m.customProgramCacheKey = () => 'roche' + or; return m;
};
