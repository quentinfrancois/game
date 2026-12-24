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
#define NUANCE (.80+.24*gr.r+.16*gm.g)
precision highp sampler2DArray; uniform sampler2DArray uSC, uSN; ${NUAGE}
const float EC[8] = float[8](3.6, 3.6, 4.6, 9., 3.2, 6.5, 4.6, 3.6);
void couche(int i, float w, vec2 p, vec2 dx, vec2 dy, inout vec3 C, inout vec2 N, inout float S){ float e = EC[i]; vec4 n = textureGrad(uSN, vec3(p/e, float(i)), dx/e, dy/e); vec3 c = textureGrad(uSC, vec3(p/e, float(i)), dx/e, dy/e).rgb; float k = w*(.12+n.b*n.b+w); C += c*k; N += (n.rg*2.-1.)*k; S += k; }
`;
export function matiereSol(W0, W1) {
  const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uSC: { value: MAT.sol.c }, uSN: { value: MAT.sol.n }, uW0: W0, uW1: W1, uBr: uni.bruit, uT: temps });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aS; varying vec2 vS; varying vec3 vW, vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vS = aS; vNw = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vS; varying vec3 vW, vNw; uniform sampler2D uW0, uW1; vec3 gN; float braise = 0.;\n' + SOL_GLSL)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(2.2,.42,.05)*braise*(.75+.35*sin(uT*1.3+vW.x*.7+vW.z*.5));')
      .replace('#include <map_fragment>', `{ vec4 a = texture2D(uW0, vS), b = texture2D(uW1, vS); vec3 Nw = normalize(vNw); vec2 p = vW.xz, dx = dFdx(p), dy = dFdy(p); vec3 C = vec3(0.); vec2 N = vec2(0.); float S = 1e-4;
 vec3 gr = texture2D(uBr, p*.0105).rgb, gm = texture2D(uBr, p.yx*.043+.4).rgb; float pe = 1.-smoothstep(.66,.84, Nw.y+.10*(gm.b-.5)); a.w = max(a.w, pe); a.xyz *= 1.-pe; b *= 1.-pe;
 if(a.x > .012){ couche(0, a.x*.72, p, dx, dy, C, N, S); vec2 q = mat2(.8,.6,-.6,.8)*p*.41; couche(0, a.x*.42, q, mat2(.8,.6,-.6,.8)*dx*.41, mat2(.8,.6,-.6,.8)*dy*.41, C, N, S); }
 if(a.y > .012){ couche(1, a.y*.72, p, dx, dy, C, N, S); vec2 q = mat2(.8,.6,-.6,.8)*p*.41; couche(1, a.y*.42, q, mat2(.8,.6,-.6,.8)*dx*.41, mat2(.8,.6,-.6,.8)*dy*.41, C, N, S); } if(a.z > .012) couche(2, a.z, p, dx, dy, C, N, S);
 if(a.w > .012){ vec2 q = abs(Nw.x) > abs(Nw.z) ? vW.zy : vW.xy, qx = abs(Nw.x) > abs(Nw.z) ? dFdx(vW.zy) : dFdx(vW.xy), qy = abs(Nw.x) > abs(Nw.z) ? dFdy(vW.zy) : dFdy(vW.xy); if(Nw.y > .86){ q = p; qx = dx; qy = dy; } couche(3, a.w, q, qx, qy, C, N, S); }
 if(b.x > .012) couche(4, b.x, p, dx, dy, C, N, S); if(b.y > .012){ couche(5, b.y*.6, p, dx, dy, C, N, S); vec2 q = mat2(.6,.8,-.8,.6)*p*.37; couche(5, b.y*.55, q, mat2(.6,.8,-.8,.6)*dx*.37, mat2(.6,.8,-.8,.6)*dy*.37, C, N, S); } if(b.z > .012) couche(6, b.z, p, dx, dy, C, N, S); if(b.w > .012) couche(7, b.w, p, dx, dy, C, N, S);
 C /= S; N /= S; C *= NUANCE; float mo = smoothstep(.55,.05,vW.y)*(1.-a.x*.5); C *= 1.-.42*mo;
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
 vec4 r1 = texture(uSN, vec3(q/34., 3.)), r2 = texture(uSN, vec3(q/9., 3.)); vec3 ro = texture(uSC, vec3(q/34., 3.)).rgb*.6+texture(uSC, vec3(q/9., 3.)).rgb*.4; ro = mix(ro, vec3(dot(ro, vec3(.33)))*vec3(.98,1.,1.06), .45)*(.62+.75*r1.b);
 vec3 he = mix(texture(uSC, vec3(p/16., 0.)).rgb, texture(uSC, vec3(p/30., 1.)).rgb, smoothstep(.35,.65,br.g))*(.75+.5*br.r); float ny = n.y+.16*(br.b-.5)+.10*(r1.b-.5);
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
// Chaque touffe prend exactement la couleur du sol à son pied : l'œil ne voit ni bord ni zone.
export function creerHerbes(sc, M, q, LX, LZ, tH, GL_HT, W0, uVe) {
  const uC = { value: new THREE.Vector2() }; M.centreHerbe = uC.value; M.herbes = [];
  const couche = (nb, S, ech, proche) => {
    const g = new THREE.InstancedBufferGeometry(), p = [], h = [], id = []; const seg = proche ? 2 : 1, np = 3; for (let k = 0; k < np; k++) { const a = k / np * Math.PI + .3, c = Math.cos(a), s = Math.sin(a), o = p.length / 3; for (let j = 0; j <= seg; j++) for (const e of [-1, 1]) { const t = j / seg, pen = .30 * t * (k % 2 ? 1 : -1); p.push(e * .5 * c - s * pen, t, e * .5 * s + c * pen); h.push((e + 1) / 2, t); } for (let j = 0; j < seg; j++) { const i = o + j * 2; id.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(h, 2)); g.setIndex(id);
    // semis régulier : une touffe par case, décalée au hasard
    const n = Math.floor(Math.sqrt(nb)), N = n * n, o = new Float32Array(N * 4), cases = [...Array(N).keys()]; for (let i = N - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[cases[i], cases[j]] = [cases[j], cases[i]]; } for (let i = 0; i < N; i++) { const c = cases[i]; o[i * 4] = ((c % n) + .1 + .8 * Math.random()) * S / n; o[i * 4 + 1] = ((c / n | 0) + .1 + .8 * Math.random()) * S / n; o[i * 4 + 2] = Math.random(); o[i * 4 + 3] = Math.random(); } g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = N;
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: .40, alphaToCoverage: true }); m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uC, uT: temps, uW0: W0, uVe, uHt: { value: tH }, uHe: { value: MAT.herbes }, uBr: uni.bruit });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aO; attribute vec2 aH; uniform vec2 uC; uniform sampler2D uW0, uVe; uniform highp sampler2D uHt; varying vec2 vU; varying vec3 vCo; varying vec2 vXZ; varying vec2 vMe;\n${NUAGE}${GL_HT} float hz(vec2 w){ return texelFetch(uHt, ivec2(clamp(w+vec2(${LX}.5,${LZ}.5), vec2(1.), vec2(${LX * 2 - 1}.,${LZ * 2 - 1}.))), 0).r; }`)
        .replace('#include <beginnormal_vertex>', `vec2 wo = uC + mod(aO.xy-uC, ${S.toFixed(1)}) - ${(S / 2).toFixed(1)}; vec3 objectNormal = normalize(vec3(hz(wo-vec2(1.,0.))-hz(wo+vec2(1.,0.)), 2., hz(wo-vec2(0.,1.))-hz(wo+vec2(0.,1.))));`)
        .replace('#include <begin_vertex>', `vec2 uw = (wo+vec2(${LX}.,${LZ}.))/vec2(${LX * 2}.,${LZ * 2}.); vec4 ve = texture2D(uVe, uw), so = texture2D(uW0, uw); vec3 gr = texture2D(uBr, wo*.0105).rgb, gm = texture2D(uBr, wo.yx*.043+.4).rgb;
 float dens = ve.r, sorte = floor(ve.g*4.+.5), bord = 1.-smoothstep(${(S * .20).toFixed(1)},${(S * .5).toFixed(1)}, length(wo-uC)); float r = aO.w, k = smoothstep(.10,.55, dens-aO.z*.35)*bord;
 float ca = r < .55 ? 0. : r < .955 ? 1. : r < .967 ? 2. : r < .984 ? 4. : 5.; float hh = ca < .5 ? .50 : ca < 1.5 ? .60 : .78; hh *= .82+.36*gm.b;
 if(sorte > .5 && sorte < 1.5){ ca = r < .34 ? 3. : r < .8 ? 0. : 1.; hh = r < .34 ? .80 : .5; } if(sorte > 1.5 && sorte < 2.5 && r > .45){ ca = 6.; hh = 1.35; } if(sorte > 2.5){ ca = 7.; hh = 1.12; k = step(.06, dens)*step(.02,bord); }
 hh *= ${ech.toFixed(2)}*(.80+.4*fract(r*7.3)); float la = (ca > 6.5 ? 1.25 : 1.30)*${ech.toFixed(2)}; float an = aO.z*50.; mat2 ro = mat2(cos(an),-sin(an),sin(an),cos(an)); vec3 pp = vec3(ro*position.xz*la*mix(.6,1.,k), position.y*hh*k).xzy;
 float ra = texture2D(uBr, wo*.012-vec2(uT*.055,uT*.02)).r; float ven = (smoothstep(.35,.75,ra)*.85+.10*sin(uT*2.3+wo.x*.9+r*6.)+.06*sin(uT*4.1+wo.y*1.7)); float fl = aH.y*aH.y*hh; pp.xz += vec2(.40,.15)*ven*fl*k; pp.y -= ven*ven*.10*fl*k;
 vec3 transformed = pp+vec3(wo.x, ht(wo)-.04, wo.y); if(k < .02) transformed.y = -90.; vXZ = wo;
 vU = (vec2(mod(ca,4.), floor(ca/4.))+vec2(.015+.97*aH.x, .995-.985*aH.y))*vec2(.25,.5); float sec = so.y/max(.01,so.x+so.y); vCo = mix(vec3(.0804,.1274,.0260)*vec3(.80,.84,.75), vec3(.1441,.1568,.0361), sec)*NUANCE_H; vMe = vec2(ca, aH.y);`.replace('NUANCE_H', '(.80+.24*gr.r+.16*gm.g)'));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vU; varying vec3 vCo; varying vec2 vXZ; varying vec2 vMe; uniform sampler2D uHe;\n' + NUAGE).replace('#include <map_fragment>', `vec4 he = texture2D(uHe, vU); vec2 dt = fwidth(vU*vec2(1024.,512.)); he.a *= 1.+.28*max(0., log2(max(dt.x,dt.y))); float ca = floor(vMe.x+.5), y = vMe.y;
 float brin = clamp(dot(he.rgb, vec3(.25,.68,.07))/.140, 0., 2.2); vec3 c = vCo*mix(1., brin, smoothstep(.0,.40,y))*mix(vec3(.97), vec3(.93,.97,.84), y);
 if(ca > 3.5 && ca < 5.5) c = mix(c, he.rgb*1.05, smoothstep(.38,.58,y)); else if(ca > 1.5 && ca < 2.5) c = mix(c, he.rgb*.8, smoothstep(.5,.8,y)); else if(ca > 6.5) c = he.rgb*.72; else if(ca > 2.5) c = mix(vCo, he.rgb*vec3(.95,.92,.8), smoothstep(.0,.3,y));
 diffuseColor = vec4(c*nuage(vXZ), min(1.,he.a));`).replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
    const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.receiveShadow = true; e.renderOrder = 3; sc.add(e); M.herbes.push(e); return e;
  };
  couche(q.herbe, 56, .74, true); couche(q.herbe * 1.5, 150, 1.05, false);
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
