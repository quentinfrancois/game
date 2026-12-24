// La nature : matières du sol, ciel, montagnes, rivière, herbes hautes, arbres et rochers.
import * as THREE from '../lib/three.module.min.js';
import { temps } from './troupes.js';

const base = new URL('../donnees/', import.meta.url);
const image = f => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = new URL(f, base).href; });
export const MAT = {}; // tout ce qui est chargé une fois : textures et modèles d'arbres
export const uni = { ciel: { value: null }, soleil: { value: new THREE.Vector3() }, regard: { value: new THREE.Vector4() }, bruit: { value: null } };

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
  let n = 0; const un = async p => { const r = await p; suivi?.(++n / 9); return r; };
  [MAT.sol, MAT.bati, MAT.ciel, MAT.vagues, MAT.feuilles, MAT.ecorce, MAT.herbes, MAT.monts, MAT.arbres] = await Promise.all([un(couches('sol', 8)), un(couches('bati', 6)), un(tex('ciel.webp')), un(tex('vagues.webp')), un(tex('feuilles.webp', true, false)), un(tex('ecorce.webp', true)), un(tex('herbes.webp', true, false)), un(image('monts.webp')),
    un(Promise.all([fetch(new URL('arbres.json', base)).then(r => r.json()), fetch(new URL('arbres.bin', base)).then(r => r.arrayBuffer())]))]);
  // la transparence des feuillages ne doit pas « baver » : couleurs déjà étalées sous l'alpha
  for (const t of [MAT.feuilles, MAT.herbes]) { t.premultiplyAlpha = false; t.needsUpdate = true; }
  MAT.ciel.minFilter = THREE.LinearFilter; MAT.ciel.generateMipmaps = false; MAT.ciel.wrapT = THREE.ClampToEdgeWrapping; uni.ciel.value = MAT.ciel;
  // bruit doux qui se répète : ombres des nuages, variations du sol
  const S = 256, d = new Uint8Array(S * S * 4), per = new Uint8Array(512); let g = 77; const R = () => (g = (g * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 256; i++) per[i] = R() * 256; per.copyWithin(256, 0);
  const no = (x, y, P) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (p, q) => per[per[((p % P) + P) % P] + ((q % P) + P) % P] / 255; return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const f = (F, o) => { let s = 0, a = .5; for (let k = 0; k < 5; k++) { s += a * no(i / S * F + o, j / S * F + o, F); F *= 2; a *= .5; } return s / .97; }; const o = (j * S + i) * 4; d[o] = f(4, 0) * 255; d[o + 1] = f(8, 3) * 255; d[o + 2] = f(16, 5) * 255; d[o + 3] = 255; }
  const b = new THREE.DataTexture(d, S, S); b.wrapS = b.wrapT = THREE.RepeatWrapping; b.magFilter = THREE.LinearFilter; b.minFilter = THREE.LinearMipmapLinearFilter; b.generateMipmaps = true; b.needsUpdate = true; uni.bruit.value = b;
}
// ombre des nuages qui passent ; s'applique à tout le paysage
export const NUAGE = 'uniform sampler2D uBr; uniform float uT; float nuage(vec2 p){ return mix(.66, 1.06, smoothstep(.36,.60, texture2D(uBr, p*.0030+vec2(uT*.0016,uT*.0007)).r)); }\n';
// ce qui frôle la caméra s'efface, tout le reste demeure plein
export const VOILE = 'float voile(vec3 w){ return smoothstep(6.5,3.5,length(w-cameraPosition)); }\nfloat trame(){ vec2 px = mod(floor(gl_FragCoord.xy), 4.); return fract(px.x*.25+px.y*.5+floor(px.y*.5)*.125+.0625+px.x*px.y*.31); }\n';

// Matières sans répétition : le sol est pavé d'hexagones, chacun pioche ailleurs dans l'image (décalée, tournée),
// et les morceaux se rejoignent par les creux et les bosses. Aucun motif ne revient à intervalle régulier.
export const SANS = `
vec4 hx(ivec2 c, int l){ uint n = uint(c.x+4096)*1597334673U ^ uint(c.y+4096)*3812015801U ^ uint(l+7)*2798796415U; n ^= n>>15; n *= 2246822519U; n ^= n>>13; uvec4 r = uvec4(n, n*1664525U+1013904223U, n*22695477U+1U, n*134775813U+7U); r ^= r>>16; return vec4(r & 65535U)/65535.; }
vec3 hW; ivec2 hV[3];
void hexa(vec2 p){ vec2 s = vec2(p.x-.57735027*p.y, 1.15470054*p.y); ivec2 b = ivec2(floor(s)); vec3 t = vec3(fract(s), 0.); t.z = 1.-t.x-t.y; float e = step(0., -t.z), f = 2.*e-1.; int i = int(e); hW = vec3(-t.z*f, e-t.y*f, e-t.x*f); hW *= hW; hW *= hW; hW /= hW.x+hW.y+hW.z; hV[0] = b+ivec2(i,i); hV[1] = b+ivec2(i,1-i); hV[2] = b+ivec2(1-i,i); }
`;
// teinte de l'herbe : touffes plus claires ou plus sombres, à toutes les échelles, fixes dans le décor
export const TEINTE = `
vec3 teinte(vec2 p){ vec3 a = texture2D(uBr, p*.0105).rgb, b = texture2D(uBr, mat2(.8,.6,-.6,.8)*p*.047+.4).rgb, c = texture2D(uBr, mat2(.28,.96,-.96,.28)*p*.163+.7).rgb; float L = 1.+.16*(a.r-.5)+.30*(b.b-.5)+.62*(c.g-.5)+.62*(c.b-.5), y = .5*(b.g-.5)+.6*(c.r-.5); return L*vec3(1.+.42*y, 1.+.06*y, 1.-.40*y); }
vec2 ecart(vec2 p){ return (texture2D(uBr, p*.071+.2).rg-.5)*5.+(texture2D(uBr, p.yx*.29+.6).gb-.5)*1.9; }
`;

/* ---------- le ciel ---------- */
export const CIEL = `uniform sampler2D uCi; uniform vec3 uSo; vec3 ciel(vec3 d){ float u = (atan(d.z,d.x)-atan(uSo.z,uSo.x))/6.2831853+.594; float v = acos(clamp(d.y,-1.,1.))/3.14159265*1024./560.; vec3 e = texture2D(uCi, vec2(u, clamp(v,.002,.998))).rgb; e = pow(e, vec3(2.2)); return e/max(vec3(.03), 1.-e)*vec3(1.75,1.68,1.60); }\n`;
export function creerCiel(sc, S) {
  uni.soleil.value.copy(S);
  const m = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uCi: uni.ciel, uSo: uni.soleil }, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*viewMatrix*vec4(position+cameraPosition*vec3(1.,0.,1.),1.); }', fragmentShader: `varying vec3 vD;\n${CIEL}
void main(){ vec3 d = normalize(vD); vec3 c = ciel(normalize(vec3(d.x, max(d.y,.004), d.z))); float s = max(dot(d,uSo),0.); c = mix(c, vec3(.86,.80,.72), smoothstep(.16,-.02,d.y)*.55); c += vec3(1.,.78,.46)*(pow(s,24.)*.22+pow(s,260.)*1.2); c = mix(c, vec3(.32,.29,.20), smoothstep(-.02,-.14,d.y)); gl_FragColor = vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = -1; sc.add(m); return m;
}

/* ---------- le sol ---------- */
// 0 herbe, 1 prairie sèche, 2 terre, 3 roche, 4 galets, 5 cendres, 6 sous-bois, 7 pavés
export const SOL_GLSL = `
precision highp sampler2DArray; uniform sampler2DArray uSC, uSN; ${NUAGE}${SANS}${TEINTE}
const float EC[8] = float[8](3.6, 3.6, 4.6, 9., 3.2, 6.5, 4.6, 3.6);
void couche(int i, float w, vec2 p, vec2 dx, vec2 dy, inout vec3 C, inout vec2 N, inout float S){ float e = EC[i]; for(int k = 0; k < 3; k++){ float h = hW[k]; if(h < .05) continue; vec4 r = hx(hV[k], i); float a = i == 3 ? 0. : r.z*6.2832, co = cos(a), si = sin(a); mat2 R = mat2(co,-si,si,co)/e; vec3 q = vec3(R*p+r.xy, float(i)); vec2 qx = R*dx, qy = R*dy;
 vec4 n = textureGrad(uSN, q, qx, qy); vec3 c = textureGrad(uSC, q, qx, qy).rgb; float f = w*w*h*(.16+n.b*n.b); vec2 g = vec2(n.r*2.-1., 1.-n.g*2.)*R*e; C += c*(.93+.14*r.w)*f; N += vec2(g.x,-g.y)*f; S += f; } }
// pavés : chaque rang glisse à sa façon, les joints restent nets
const float PR[13] = float[13](.0156,.0938,.1582,.2305,.3008,.3672,.4551,.5469,.6191,.6895,.7871,.8633,.9434);
void paves(float w, vec2 p, vec2 dx, vec2 dy, inout vec3 C, inout vec2 N, inout float S){ vec2 q = p/3.6; float v = fract(q.y); int l = int(floor(q.y))*13-1; for(int k = 0; k < 13; k++) l += int(v > PR[k]); vec4 r = hx(ivec2(l, 3), 7); vec3 u = vec3(q.x+r.x, q.y, 7.); vec4 n = textureGrad(uSN, u, dx/3.6, dy/3.6); vec3 c = textureGrad(uSC, u, dx/3.6, dy/3.6).rgb; float f = w*w*(.10+n.b*n.b); C += c*f; N += (n.rg*2.-1.)*f; S += f; }
vec3 loin(int i, vec2 p, float e){ vec2 dx = dFdx(p)/e, dy = dFdy(p)/e; hexa(p/e*1.7); vec3 C = vec3(0.); float S = 0.; for(int k = 0; k < 3; k++){ if(hW[k] < .05) continue; vec4 r = hx(hV[k], i+20); C += textureGrad(uSC, vec3(p/e+r.xy, float(i)), dx, dy).rgb*hW[k]; S += hW[k]; } return C/S; }
`;
export function matiereSol(W0, W1, LX, LZ) {
  const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uSC: { value: MAT.sol.c }, uSN: { value: MAT.sol.n }, uW0: W0, uW1: W1, uBr: uni.bruit, uT: temps });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aS; varying vec2 vS; varying vec3 vW, vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vS = aS; vNw = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#define UVM vec2(${(.5 / LX).toFixed(7)},${(.5 / LZ).toFixed(7)})`+'\nvarying vec2 vS; varying vec3 vW, vNw; uniform sampler2D uW0, uW1; vec3 gN; float braise = 0.;\n' + SOL_GLSL)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(2.2,.42,.05)*braise*(.75+.35*sin(uT*1.3+vW.x*.7+vW.z*.5));')
      .replace('#include <map_fragment>', `{ vec3 Nw = normalize(vNw); vec2 p = vW.xz, dx = dFdx(p), dy = dFdy(p), sv = vS+ecart(p)*UVM; vec4 a = texture2D(uW0, sv), b = texture2D(uW1, sv); vec3 C = vec3(0.); vec2 N = vec2(0.); float S = 1e-5;
 vec3 gr = texture2D(uBr, p*.0105).rgb, gm = texture2D(uBr, p.yx*.043+.4).rgb, te = teinte(p); float pe = 1.-smoothstep(.66,.84, Nw.y+.10*(gm.b-.5)); a.w = max(a.w, pe); a.xyz *= 1.-pe; b *= 1.-pe;
 // la terre remonte par endroits entre les pavés, les cailloux affleurent sur les chemins
 float us = smoothstep(.50,.66, gm.g*.6+gm.b*.4)*b.w*.75; a.z += us; b.w -= us*.75; float ga = smoothstep(.55,.70, gm.r*.5+gm.b*.5)*a.z*.55; b.x += ga; a.z -= ga*.4;
 hexa(p*.47); if(a.x > .02) couche(0, a.x, p, dx, dy, C, N, S); if(a.y > .02) couche(1, a.y, p, dx, dy, C, N, S); if(a.z > .02) couche(2, a.z, p, dx, dy, C, N, S);
 if(b.x > .02) couche(4, b.x, p, dx, dy, C, N, S); if(b.y > .02) couche(5, b.y, p, dx, dy, C, N, S); if(b.z > .02) couche(6, b.z, p, dx, dy, C, N, S); if(b.w > .02) paves(b.w, p, dx, dy, C, N, S);
 if(a.w > .02){ bool cx = abs(Nw.x) > abs(Nw.z); vec2 q = cx ? vW.zy : vW.xy; if(Nw.y > .86) q = p; hexa(q*.19); couche(3, a.w, q, dFdx(q), dFdy(q), C, N, S); }
 C /= S; N /= S; { float he = clamp(a.x+a.y+b.z*.6, 0., 1.); C *= mix(vec3(1.+.7*(dot(te,vec3(.3333))-1.)), te, he); } float mo = smoothstep(.55,.05,vW.y)*(1.-a.x*.5); C *= 1.-.42*mo;
 { float cr = abs(texture2D(uBr, p*.021+.13).g-.5)+.35*abs(texture2D(uBr, p*.09).b-.5); braise = b.y*b.y*smoothstep(.060,.018,cr)*smoothstep(.42,.62,gr.r); C = mix(C, C*vec3(.45,.36,.34), b.y*smoothstep(.13,.05,cr)); } diffuseColor.rgb = C*nuage(p); gN = normalize(Nw+vec3(N.x,0.,-N.y)*(1.05-.35*(a.x+a.y))); }`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(gN,0.)).xyz);');
  }; return m;
}

/* ---------- montagnes sculptées par l'érosion ---------- */
export function creerMonts(sc, LX, LZ, relief, q) {
  const S = 512, k = document.createElement('canvas'); k.width = k.height = S; const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(MAT.monts, 0, 0); const d = x.getImageData(0, 0, S, S).data, h = new Float32Array(S * S), M = 1400 / S; for (let i = 0; i < S * S; i++) h[i] = ((d[i * 4] << 4 | d[i * 4 + 1] >> 4) / 4095) * 280 - 30;
  const li = (t, a, b) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); }, lire = (X, Z) => { const u = Math.min(S - 1.01, Math.max(0, X / M + S / 2)), v = Math.min(S - 1.01, Math.max(0, Z / M + S / 2)), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * S + i; return (h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + S] * (1 - a) + h[o + S + 1] * a) * b; };
  const haut = (X, Z) => { const dx = Math.max(0, Math.abs(X) - LX), dz = Math.max(0, Math.abs(Z) - LZ), e = Math.hypot(dx, dz); const g = lire(X, Z) * 1.0; if (e > 75) return g; return relief(X, Z) * (1 - li(e, 0, 75)) + (g + 12) * li(e, 0, 75) - 12 * li(e, 40, 75) * 0; };
  const N = new Uint8Array(S * S * 4); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const o = j * S + i, gx = (h[o + (i < S - 1)] - h[o - (i > 0)]) / 2 / M, gz = (h[o + (j < S - 1 ? S : 0)] - h[o - (j ? S : 0)]) / 2 / M, l = Math.sqrt(gx * gx + gz * gz + 1); N[o * 4] = 127.5 - gx / l * 127.5; N[o * 4 + 1] = 127.5 + 127.5 / l; N[o * 4 + 2] = 127.5 - gz / l * 127.5; N[o * 4 + 3] = d[o * 4 + 2]; }
  const tn = new THREE.DataTexture(N, S, S); tn.magFilter = THREE.LinearFilter; tn.minFilter = THREE.LinearMipmapLinearFilter; tn.generateMipmaps = true; tn.anisotropy = 4; tn.needsUpdate = true;
  const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uSC: { value: MAT.sol.c }, uSN: { value: MAT.sol.n }, uN: { value: tn }, uBr: uni.bruit, uT: temps }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; attribute float aB; varying float vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vB = aB;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vB; uniform sampler2D uN; vec3 gN;\n' + SOL_GLSL).replace('#include <map_fragment>', `{ vec2 p = vW.xz; vec4 t = texture2D(uN, p/1400.+.5); vec3 n = normalize(t.rgb*2.-1.); vec2 q = abs(n.x) > abs(n.z) ? vW.zy : vW.xy; vec3 br = texture2D(uBr, p*.006).rgb;
 vec4 r1 = texture(uSN, vec3(q/34., 3.)), r2 = texture(uSN, vec3(q/9., 3.)); vec3 ro = loin(3, q, 34.)*.6+loin(3, q.yx, 9.)*.4; ro = mix(ro, vec3(dot(ro, vec3(.33)))*vec3(.98,1.,1.06), .45)*(.62+.75*r1.b);
 vec3 he = mix(loin(0, p, 16.), loin(1, p, 27.), smoothstep(.35,.65,br.g))*(.75+.5*br.r); float ny = n.y+.16*(br.b-.5)+.10*(r1.b-.5);
 vec3 c = mix(ro, he, smoothstep(.70,.86,ny)*smoothstep(118.,60.,vW.y+40.*(br.r-.5))); float fo = smoothstep(.66,.80,ny)*smoothstep(.38,.55,br.g)*smoothstep(80.,46.,vW.y)*smoothstep(8.,20.,vW.y); c = mix(c, vec3(.028,.050,.020)*(.6+1.1*texture(uSN, vec3(p/11.,4.)).b), fo*.88);
 float ne = smoothstep(84.,112.,vW.y+34.*(br.b-.5))*smoothstep(.58,.76,ny+.05); c = mix(c, vec3(.86,.89,.95), ne); diffuseColor.rgb = c*mix(1., nuage(p), .7); vec2 dn = (r1.rg*2.-1.)*.5+(r2.rg*2.-1.)*.35; gN = normalize(n+vec3(dn.x, 0., -dn.y)*(1.-ne*.7)); }`).replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(gN,0.)).xyz);');
  };
  // quatre bandes autour du champ de bataille
  const pas = q.detail < 1 ? 11 : 7.5, bande = (x0, x1, z0, z1) => { const nx = Math.round((x1 - x0) / pas), nz = Math.round((z1 - z0) / pas), P = [], B = [], I = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const X = x0 + (x1 - x0) * i / nx, Z = z0 + (z1 - z0) * j / nz; P.push(X, haut(X, Z), Z); B.push(0); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 1)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); const e = new THREE.Mesh(g, m); sc.add(e); };
  const E = 690; bande(-E, -LX, -E, 0); bande(-E, -LX, 0, E); bande(LX, E, -E, 0); bande(LX, E, 0, E); bande(-LX, LX, -E, -LZ); bande(-LX, LX, LZ, E); return haut;
}

/* ---------- la rivière ---------- */
export function creerEau(sc, M, LX, LZ, NX, NZ, tH, GL_HT, courbe) {
  const g = new THREE.PlaneGeometry(LX * 2 + 120, 120, 1, 1); g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uHt: { value: null }, uV: { value: null }, uCi: { value: null }, uBr: { value: null }, uSC: { value: null } }]),
    vertexShader: `varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `precision highp sampler2DArray; varying vec3 vW; uniform sampler2D uV; uniform highp sampler2D uHt; uniform sampler2DArray uSC; ${NUAGE}${CIEL}\n#include <fog_pars_fragment>\n${GL_HT}
vec3 vague(vec2 p, vec2 f, float e, float t){ // deux phases qui se relaient : le courant avance sans jamais s'étirer
 float a = fract(t), b = fract(t+.5); vec3 n1 = texture2D(uV, (p-f*(a-.5)*3.2)*e).xyz*2.-1., n2 = texture2D(uV, (p-f*(b-.5)*3.2)*e+.37).xyz*2.-1.; return mix(n1, n2, abs(a*2.-1.)); }
void main(){ vec2 p = vW.xz; float fond = ht(p); if(fond > .03) discard; float prof = -fond; float x = p.x; float pe = ${courbe}; vec2 f = normalize(vec2(1., pe)); float bord = smoothstep(.0,.34,prof); f *= mix(.35,1.,bord);
 float ph = texture2D(uBr, p*.05).g; vec3 n1 = vague(p, f*1.35, .115, uT*.23+ph), n2 = vague(p.yx+7., f.yx*1.8, .31, uT*.36+ph); vec3 N = normalize(vec3((n1.xy*.75+n2.yx*.55).x, 3.1, (n1.xy*.75+n2.yx*.55).y));
 vec3 V = normalize(cameraPosition-vW); float F = .035+.965*pow(1.-max(dot(N,V),0.),5.); vec3 R = reflect(-V,N); R.y = abs(R.y)+.03; vec3 re = min(ciel(normalize(R)), vec3(2.2))*.80;
 // le lit de galets se voit à travers l'eau claire
 vec2 rf = p+N.xz*prof*1.1; float pr = max(0., -ht(rf)); vec3 lit = texture(uSC, vec3(rf/3.2, 4.)).rgb*.62; vec3 abs_ = exp(-vec3(3.0,1.15,1.05)*pr*1.75/max(.30,V.y)); vec3 eau = mix(vec3(.026,.082,.070), lit, abs_); float ca = pow(1.-abs(n1.x-n2.y), 9.)*smoothstep(.0,.2,pr)*smoothstep(.62,.2,pr); eau += vec3(.55,.62,.45)*ca*.22;
 float nu = nuage(p); vec3 c = mix(eau*nu*1.35, re, clamp(F,0.,1.)); vec3 H = normalize(V+uSo); c += vec3(1.,.86,.62)*pow(max(dot(N,H),0.),420.)*7.*nu+vec3(1.,.86,.62)*pow(max(dot(N,H),0.),60.)*.10*nu;
 float ec = texture2D(uBr, (p-f*uT*.9)*.16).b*.6+texture2D(uBr, (p-f*uT*1.3)*.42+.5).g*.55; float ri = smoothstep(.15,.0,prof-.05*sin(uT*1.1+ph*20.))*smoothstep(.46,.72,ec)+smoothstep(.74,.90,ec)*.14*smoothstep(.2,.4,prof); c = mix(c, vec3(.92,.93,.90)*nu, clamp(ri,0.,1.)*.85);
 float al = smoothstep(-.03,.05,prof); gl_FragColor = vec4(c, al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
  Object.assign(m.uniforms, { uT: temps, uHt: { value: tH }, uV: { value: MAT.vagues }, uCi: uni.ciel, uSo: uni.soleil, uBr: uni.bruit, uSC: { value: MAT.sol.c } }); const e = new THREE.Mesh(g, m); e.renderOrder = 1; sc.add(e); M.eau = m;
}

/* ---------- herbes et fleurs ---------- */
// L'herbe est plantée dans le décor, carré par carré, partout où l'œil porte : rien ne suit la caméra.
// Au loin, chaque touffe s'efface à sa propre distance et celles qui restent sont un peu plus larges.
const CASE = 5, PALIERS = [[46, 1, 2, 3], [92, .66, 1, 3], [160, .26, 1, 2], [250, .13, 1, 2]]; // distance, part des touffes, segments, lames croisées
export function creerHerbes(sc, M, q, LX, LZ, tH, GL_HT, W0, W1, uVe) {
  const NT = q.touffes, NX = Math.ceil(LX * 2 / CASE), NZ = Math.ceil(LZ * 2 / CASE), uD = { value: 1 }, uZ = { value: 1 };
  // semis : chaque nouvelle touffe se place le plus loin possible des précédentes, le carré se raccorde à lui-même
  let g0 = 4321; const H = () => (g0 = (g0 * 16807) % 2147483647) / 2147483647, P = []; for (let i = 0; i < NT; i++) { let m = -1, b = null; for (let k = 0; k < 14 + i; k++) { const x = H(), z = H(); let d = 9; for (const p of P) { let u = Math.abs(p[0] - x), v = Math.abs(p[1] - z); u = Math.min(u, 1 - u); v = Math.min(v, 1 - v); d = Math.min(d, u * u + v * v); } if (d > m) { m = d; b = [x, z]; } } P.push(b); }
  const aO = new Float32Array(NT * 4); P.forEach((p, i) => aO.set([p[0], p[1], (i + .5) / NT, H()], i * 4));
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: .40, alphaToCoverage: true }); mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: temps, uW0: W0, uW1: W1, uVe, uHt: { value: tH }, uHe: { value: MAT.herbes }, uBr: uni.bruit, uD, uZ });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aO; attribute vec2 aH; attribute vec3 iC; uniform float uD, uZ; uniform sampler2D uW0, uW1, uVe; uniform highp sampler2D uHt; varying vec2 vU; varying vec3 vCo; varying vec2 vXZ; varying vec3 vMe;\n${NUAGE}${SANS}${TEINTE}${GL_HT} float hz(vec2 w){ return texelFetch(uHt, ivec2(clamp(w+vec2(${LX}.5,${LZ}.5), vec2(1.), vec2(${LX * 2 - 1}.,${LZ * 2 - 1}.))), 0).r; }`)
      .replace('#include <beginnormal_vertex>', `vec4 hc = hx(ivec2(iC.xy), 11); vec2 uc = aO.xy; if(hc.z > .5) uc = uc.yx; if(hc.w > .5) uc.x = 1.-uc.x; vec2 wo = iC.xy+fract(uc+hc.xy)*${CASE.toFixed(1)}; vec3 objectNormal = normalize(vec3(hz(wo-vec2(1.,0.))-hz(wo+vec2(1.,0.)), 2., hz(wo-vec2(0.,1.))-hz(wo+vec2(0.,1.))));`)
      .replace('#include <begin_vertex>', `vec2 uw = (wo+ecart(wo)+vec2(${LX}.,${LZ}.))/vec2(${LX * 2}.,${LZ * 2}.); vec4 ve = texture2D(uVe, uw), so = texture2D(uW0, uw); vec3 gm = texture2D(uBr, wo.yx*.043+.4).rgb; float yo = ht(wo);
 float dens = ve.r, sorte = floor(texture2D(uVe, (wo+vec2(${LX}.,${LZ}.))/vec2(${LX * 2}.,${LZ * 2}.)).g*4.+.5), r = fract(aO.w+hc.x*7.31+aO.z*3.7), rg = hc.y*.13+aO.z; float d = length(cameraPosition-vec3(wo.x,yo,wo.y))*uZ, fin = min(248., 30.*pow(aO.z, -.77)*uD*iC.z), k = smoothstep(.10,.55, dens-fract(r*5.3+rg)*.35)*smoothstep(fin, fin*.70, d); if(sorte < .5) k *= smoothstep(.12,.62,so.x+so.y+texture2D(uW1, uw).b); float am = clamp(pow(max(d,30.)/30., .36), 1., 1.5);
 float fle = smoothstep(.47,.62, texture2D(uBr, wo*.019+.15).b*.5+gm.r*.5); float ca = r < .60 ? 0. : 1.; if(r > .93 && fract(r*41.) < fle*.8+.06) ca = fract(r*173.) < .45 ? 2. : fract(r*173.) < .8 ? 4. : 5.; float hh = ca < .5 ? .50 : ca < 1.5 ? .58 : .74; hh *= .74+.52*gm.b;
 if(sorte > .5 && sorte < 1.5){ ca = r < .34 ? 3. : r < .8 ? 0. : 1.; hh = r < .34 ? .80 : .5; } if(sorte > 1.5 && sorte < 2.5 && r > .45){ ca = 6.; hh = 1.35; } if(sorte > 2.5){ ca = 7.; hh = 1.12; k = step(.06, dens)*smoothstep(fin, fin*.8, d); }
 hh *= (.66+.38*fract(r*7.3))*(sorte > 1.5 ? 1.25 : 1.)*mix(1., am, .5); float la = (ca > 6.5 ? 1.25 : .92)*am*(.80+.4*fract(r*23.)); float an = (r+rg)*50.; mat2 ro = mat2(cos(an),-sin(an),sin(an),cos(an)); vec3 pp = vec3(ro*position.xz*la*mix(.5,1.,k), position.y*hh*k).xzy;
 float ra = texture2D(uBr, wo*.012-vec2(uT*.055,uT*.02)).r; float ven = (smoothstep(.35,.75,ra)*.85+.10*sin(uT*2.3+wo.x*.9+r*6.)+.06*sin(uT*4.1+wo.y*1.7)); float fl = aH.y*aH.y*hh; pp.xz += vec2(.40,.15)*ven*fl*k; pp.y -= ven*ven*.10*fl*k;
 vec3 transformed = pp+vec3(wo.x, yo-.04, wo.y); if(k < .03) transformed = vec3(wo.x, -90., wo.y); vXZ = wo;
 vU = (vec2(mod(ca,4.), floor(ca/4.))+vec2(.015+.97*aH.x, .995-.985*aH.y))*vec2(.25,.5); float sec = so.y/max(.01,so.x+so.y); vCo = mix(vec3(.0804,.1274,.0260)*vec3(.80,.84,.75), vec3(.1441,.1568,.0361), sec)*teinte(wo); if(sorte < .5) vCo = mix(vec3(.118,.098,.040), vCo, smoothstep(.25,.85,so.x+so.y+.5*texture2D(uW1, uw).b)); vMe = vec3(ca, aH.y, smoothstep(24.,80.,d));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vU; varying vec3 vCo; varying vec2 vXZ; varying vec3 vMe; uniform sampler2D uHe;\n' + NUAGE).replace('#include <map_fragment>', `vec4 he = texture2D(uHe, vU); vec2 dt = fwidth(vU*vec2(1024.,512.)); he.a *= 1.+.28*max(0., log2(max(dt.x,dt.y))); float ca = floor(vMe.x+.5), y = vMe.y;
 float brin = clamp(dot(he.rgb, vec3(.25,.68,.07))/.140, .45, 1.75); brin = mix(brin, 1.+(brin-1.)*.45, vMe.z); vec3 c = vCo*mix(1., brin, smoothstep(.0,.40,y))*mix(vec3(.97), vec3(.93,.97,.84), y);
 if(ca > 3.5 && ca < 5.5) c = mix(c, he.rgb*1.05, smoothstep(.38,.58,y)); else if(ca > 1.5 && ca < 2.5) c = mix(c, he.rgb*.8, smoothstep(.5,.8,y)); else if(ca > 6.5) c = he.rgb*.72; else if(ca > 2.5) c = mix(vCo, he.rgb*vec3(.95,.92,.8), smoothstep(.0,.3,y));
 diffuseColor = vec4(c*nuage(vXZ), min(1.,he.a));`).replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  // un maillage par palier de distance : toutes les touffes d'un carré d'un coup
  const lots = PALIERS.map(([, part, seg, lames], n) => {
    const N = Math.ceil(NT * part), p = [], h = [], o = [], id = []; for (let t = 0; t < N; t++) for (let l = 0; l < lames; l++) { const a = l / lames * Math.PI + .3, c = Math.cos(a), s = Math.sin(a), b = p.length / 3; for (let j = 0; j <= seg; j++) for (const e of [-1, 1]) { const u = j / seg, pen = .30 * u * (l % 2 ? 1 : -1); p.push(e * .5 * c - s * pen, u, e * .5 * s + c * pen); h.push((e + 1) / 2, u); o.push(aO[t * 4], aO[t * 4 + 1], aO[t * 4 + 2], aO[t * 4 + 3]); } for (let j = 0; j < seg; j++) { const i = b + j * 2; id.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); } }
    const max = [420, 1000, 2200, 4200][n], g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(h, 2)); g.setAttribute('aO', new THREE.Float32BufferAttribute(o, 4)); g.setIndex(id); const ic = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); ic.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iC', ic); g.instanceCount = 0;
    const e = new THREE.Mesh(g, mat); e.frustumCulled = false; e.receiveShadow = true; e.renderOrder = 3; sc.add(e); return { e, g, ic, max, n: 0 };
  });
  // carrés où il pousse quelque chose, avec leur altitude ; les blés restent denses plus loin
  const V = uVe.value.image.data, VW = uVe.value.image.width, VH = uVe.value.image.height, T = tH.image.data, TW = tH.image.width, vie = new Float32Array(NX * NZ), haut = new Float32Array(NX * NZ);
  const relever = (i, j) => { const u0 = Math.max(0, Math.floor(((i * CASE - 1.5) / (LX * 2)) * VW)), u1 = Math.min(VW - 1, Math.ceil((((i + 1) * CASE + 1.5) / (LX * 2)) * VW)), v0 = Math.max(0, Math.floor(((j * CASE - 1.5) / (LZ * 2)) * VH)), v1 = Math.min(VH - 1, Math.ceil((((j + 1) * CASE + 1.5) / (LZ * 2)) * VH)); let m = 0, b = 0; for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) { const o = (v * VW + u) * 4; if (V[o] > m) m = V[o]; if (V[o + 1] > 160 && V[o] > 20) b = 1; } vie[j * NX + i] = m > 24 ? b ? 2.6 : 1 : 0; const y = T[Math.min(tH.image.height - 1, Math.round((j + .5) * CASE)) * TW + Math.min(TW - 1, Math.round((i + .5) * CASE))]; haut[j * NX + i] = Number.isFinite(y) ? y : 0; };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) relever(i, j);
  const sph = new THREE.Sphere(new THREE.Vector3(), 4.6);
  M.herbe = { uD, lots, replanter(x, z, r) { const i0 = Math.max(0, Math.floor((x - r + LX) / CASE)), i1 = Math.min(NX - 1, Math.floor((x + r + LX) / CASE)), j0 = Math.max(0, Math.floor((z - r + LZ) / CASE)), j1 = Math.min(NZ - 1, Math.floor((z + r + LZ) / CASE)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) relever(i, j); },
    dessiner(cam, fr) {
      const k = uZ.value = Math.tan(cam.fov * Math.PI / 360) / .364, C = cam.position, R = 252 / k; for (const l of lots) l.n = 0; const i0 = Math.max(0, Math.floor((C.x - R + LX) / CASE)), i1 = Math.min(NX - 1, Math.floor((C.x + R + LX) / CASE)), j0 = Math.max(0, Math.floor((C.z - R + LZ) / CASE)), j1 = Math.min(NZ - 1, Math.floor((C.z + R + LZ) / CASE));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const n = j * NX + i, v = vie[n]; if (!v) continue; const x = i * CASE - LX, z = j * CASE - LZ, y = haut[n]; sph.center.set(x + 2.5, y + .5, z + 2.5); const d = (Math.hypot(sph.center.x - C.x, y - C.y, sph.center.z - C.z) - 3.6) * k; if (d > 250 || !fr.intersectsSphere(sph)) continue; const e = d / (v * uD.value); let q = e < PALIERS[0][0] ? 0 : e < PALIERS[1][0] ? 1 : e < PALIERS[2][0] ? 2 : 3; let l = lots[q]; while (l.n >= l.max && q < 3) l = lots[++q]; if (l.n >= l.max) continue; const o = l.n++ * 3, A = l.ic.array; A[o] = x; A[o + 1] = z; A[o + 2] = v; }
      for (const l of lots) { l.g.instanceCount = l.n; l.e.visible = l.n > 0; l.ic.clearUpdateRanges(); l.ic.addUpdateRange(0, l.n * 3); l.ic.needsUpdate = true; }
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
    for (const n in meta) { const E = meta[n], p = geo(E.lod[0], 90), l = geo(E.lod[1], 420), o = geo(E.lod[1], 90); this.esp[n] = { h: E.h, l: E.l, lots: [mesh(p, mat, null, false), mesh(l, mat, omb, true), mesh(o, inv, omb, true)] }; }
    this.sph = new THREE.Sphere();
  }
  habit(s, om) {
    Object.assign(s.uniforms, { uT: temps, uFe: { value: MAT.feuilles }, uEc: { value: MAT.ecorce }, uBr: uni.bruit, uSo: uni.soleil });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aQ, iA, iB; varying vec2 vU; varying vec4 vQ; varying vec3 vMo; varying float vR; uniform float uT; uniform sampler2D uBr; mat3 mA;
mat3 pose(){ float c = cos(iA.w), s = sin(iA.w); mat3 Y = mat3(c,0.,-s, 0.,1.,0., s,0.,c); float a = iB.y, ca = cos(a), sa = sin(a), k = cos(iB.z), l = sin(iB.z); vec3 u = vec3(k,0.,l); mat3 K = mat3(0.,u.z,-u.y, -u.z,0.,u.x, u.y,-u.x,0.); mat3 T = mat3(1.)+K*sa+K*K*(1.-ca); return T*Y; }`)
      .replace('#include <beginnormal_vertex>', 'mA = pose(); vec3 objectNormal = mA*normal.xyz;')
      .replace('#include <begin_vertex>', `${om ? 'mA = pose();' : ''} vec3 pl = position.xyz*24.*iB.x; float ra = texture2D(uBr, iA.xz*.012-vec2(uT*.055,uT*.02)).r; float ph = iA.w*9.; float am = aQ.y*aQ.y; vec3 ve = vec3(.42,0.,.16)*(.25+ra)*am*(.8+.5*sin(uT*1.25+ph+pl.y*.15)); ve += aQ.x*am*.075*vec3(sin(uT*3.1+aQ.w*40.+pl.x), sin(uT*2.7+aQ.w*60.), cos(uT*3.4+aQ.w*50.+pl.z))*(.4+ra); vec3 transformed = mA*pl+ve*(1.-min(1.,abs(iB.y)))+iA.xyz; vU = uv; vQ = aQ; vMo = transformed; vR = iB.w;`);
    const decl = '#include <common>\nvarying vec2 vU; varying vec4 vQ; varying vec3 vMo; varying float vR; uniform sampler2D uFe, uEc; uniform vec3 uSo;\n';
    if (om) s.fragmentShader = s.fragmentShader.replace('#include <common>', decl).replace('#include <map_fragment>', 'if(vQ.x > .5) diffuseColor.a = texture2D(uFe, vU).a*1.25;');
    else s.fragmentShader = s.fragmentShader.replace('#include <common>', decl + NUAGE + VOILE).replace('#include <map_fragment>', `float vo = voile(vMo); if(vo*.93 > trame()) discard; if(vQ.x > .5){ vec4 f = texture2D(uFe, vU); vec2 dt = fwidth(vU*1024.); f.a *= 1.+.30*max(0., log2(max(dt.x,dt.y))); float v1 = fract(vR*7.13), v2 = fract(vR*3.71); f.rgb *= mix(vec3(.86,.98,.66), vec3(1.28,1.10,.58), v1*.62+vQ.w*.22)*(.82+.34*v2)*(.84+.30*vQ.w); f.rgb *= vQ.z*vQ.z*1.05+.10; diffuseColor = vec4(f.rgb*nuage(vMo.xz), min(1.,f.a)); }
 else { float co = floor(vQ.w*255.+.5); vec3 e = texture2D(uEc, vec2((co+.03+.94*abs(fract(vU.x*.5)*2.-1.))/3., vU.y*.35)).rgb; diffuseColor = vec4(e*(.35+.85*vQ.z)*nuage(vMo.xz), 1.); }`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vQ.x > .5){ vec3 vd = normalize(vMo-cameraPosition); float tr = pow(max(dot(vd, uSo), 0.), 3.); totalEmissiveRadiance += diffuseColor.rgb*vec3(1.25,1.15,.5)*(tr*1.1+.10); }');
  }
  ajouter(x, y, z, esp, ech, extra) { const a = Object.assign({ x, y, z, esp, ech, rot: Math.random() * 6.283, tein: Math.random(), pen: 0, dir: 0 }, extra); this.liste.push(a); return a; }
  dessiner(cam, fr) {
    const px = cam.position.x, py = cam.position.y, pz = cam.position.z, zoom = Math.tan(cam.fov * Math.PI / 360) / .364, D0 = (this.q.detail < 1 ? 30 : 46) / zoom, D1 = 430; const S = this.sph; for (const n in this.esp) for (const l of this.esp[n].lots) l.geometry.instanceCount = 0;
    for (const a of this.liste) {
      const d = Math.hypot(a.x - px, a.y - py, a.z - pz), E = this.esp[a.esp]; if (d > D1 || a.h && d > 110 * (E.h < 3 ? 1 : 9)) continue; S.center.set(a.x, a.y + E.h * a.ech * .5, a.z); S.radius = E.h * a.ech * .62 + (E.h > 3 ? 7 : 1); if (d > 14 && !fr.intersectsSphere(S)) continue;
      const pr = d < D0 * (E.h < 3 ? .8 : 1), L = E.lots; if (pr) { this.poser(L[0], a, 90); this.poser(L[2], a, 90); } else this.poser(L[1], a, 420);
    }
    for (const n in this.esp) for (const l of this.esp[n].lots) { const g = l.geometry, k = g.instanceCount; l.visible = k > 0; for (const c of ['iA', 'iB']) { const t = g.attributes[c]; t.clearUpdateRanges(); t.addUpdateRange(0, k * 4); t.needsUpdate = true; } }
  }
  poser(m, a, max) { const g = m.geometry, i = g.instanceCount; if (i >= max) return; g.instanceCount++; const A = g.attributes.iA.array, B = g.attributes.iB.array, o = i * 4; A[o] = a.x; A[o + 1] = a.y; A[o + 2] = a.z; A[o + 3] = a.rot; B[o] = a.ech; B[o + 1] = a.pen; B[o + 2] = a.dir; B[o + 3] = a.tein; }
}

/* ---------- rochers, avec ou sans veines d'or ---------- */
export function geoRoche(g0, det = 3) {
  let g = g0; const R = () => (g = (g * 16807) % 2147483647) / 2147483647; R(); const I = new THREE.IcosahedronGeometry(1, det), p = I.attributes.position, cle = new Map(), P = [], ix = []; const pl = []; for (let i = 0; i < 11; i++) { const u = R() * 2 - 1, t = R() * 6.283, q = Math.sqrt(1 - u * u); pl.push([q * Math.cos(t), u * .8, q * Math.sin(t), .62 + R() * .34]); }
  for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], k = v.map(q => q.toFixed(3)).join(); let j = cle.get(k); if (j === undefined) { let r = 1.05; for (const [a, b, c, d] of pl) { const s = v[0] * a + v[1] * b + v[2] * c; if (s > .05) r = Math.min(r, d / s); } r *= 1 + .05 * Math.sin(v[0] * 9 + g0) * Math.sin(v[1] * 11) + .03 * Math.sin(v[2] * 21 + v[0] * 13); j = P.length / 3; cle.set(k, j); P.push(v[0] * r, v[1] * r * .8, v[2] * r); } ix.push(j); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(ix); G.computeVertexNormals(); return G;
}
export const matRoche = (or = 0) => {
  const m = new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0 }); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uSC: { value: MAT.sol.c }, uSN: { value: MAT.sol.n }, uBr: uni.bruit, uT: temps });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vNw, vLo;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{ mat4 mm = modelMatrix;
#ifdef USE_INSTANCING
 mm = modelMatrix*instanceMatrix;
#endif
 vW = (mm*vec4(position,1.)).xyz; vNw = normalize(mat3(mm)*normal); vLo = position; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vNw, vLo; vec3 gN; float gO = 0.;\n' + SOL_GLSL).replace('#include <map_fragment>', `{ vec3 n = normalize(vNw), b = pow(abs(n), vec3(4.)); b /= b.x+b.y+b.z; vec3 p = vW/2.6; vec3 c = vec3(0.); vec3 d = vec3(0.); float h = 0.;
 { vec4 t = texture(uSN, vec3(p.zy,3.)); c += b.x*texture(uSC, vec3(p.zy,3.)).rgb; d += b.x*vec3(0., -(t.g*2.-1.), t.r*2.-1.); h += b.x*t.b; } { vec4 t = texture(uSN, vec3(p.xz,3.)); c += b.y*texture(uSC, vec3(p.xz,3.)).rgb; d += b.y*vec3(t.r*2.-1., 0., -(t.g*2.-1.)); h += b.y*t.b; } { vec4 t = texture(uSN, vec3(p.xy,3.)); c += b.z*texture(uSC, vec3(p.xy,3.)).rgb; d += b.z*vec3(t.r*2.-1., -(t.g*2.-1.), 0.); h += b.z*t.b; }
 c = mix(c, vec3(dot(c,vec3(.33)))*vec3(1.02,1.,.96), .5)*(.55+.95*h); vec3 br = texture2D(uBr, vW.xz*.12+vW.y*.05).rgb; float mo = smoothstep(.45,.85, n.y+.55*(br.r-.5))*${or === 1 ? '.25' : or === 2 ? '.12' : '.85'}; c = mix(c, texture(uSC, vec3(vW.xz/2.2,0.)).rgb*.72, mo);
 ${or === 2 ? 'c = mix(c, vec3(dot(c,vec3(.33))), .6)*1.75+.03;' : or ? 'float ve = abs(texture2D(uBr, vLo.xy*.34+vLo.z*.21).g-.5+.12*(h-.5)); gO = smoothstep(.034,.016,ve)*step(-.55,vLo.y); c = mix(c, vec3(.92,.58,.13)*(.55+.8*h), gO);' : ''}
 diffuseColor.rgb *= c*nuage(vW.xz); gN = normalize(n+d*.95); }`).replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(gN,0.)).xyz);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .28, gO);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = gO*.9;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.42,.22,.03)*gO*(.55+.25*sin(uT*2.+vLo.x*5.));');
  }; m.customProgramCacheKey = () => 'roche' + or; return m;
};
