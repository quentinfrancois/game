// Les chevelures des scènes filmées : des milliers de brins, pas des bandes. Quelques dizaines de mèches maîtresses pèsent, traînent derrière la tête, se posent sur la nuque,
// les épaules et la robe, et prennent le vent ; tous les autres brins les suivent, chacun entre deux mèches voisines. Mouillés, ils se collent entre eux et au corps, puis sèchent.
// Les mèches viennent des coiffures modelées (outils/personnages/tetes-vivantes/fils.py). Hors des scènes, les figures gardent leurs cheveux dessinés (figures.js).
import * as THREE from '../lib/three.module.min.js';
import { fiche, prendre } from './donnees.js'; import { vent } from './vent.js'; import { ombrer } from './ombres.js'; import { uni } from './nature.js'; import { Os } from './chutes.js'; import { NUQUE } from './regards.js';
import { Anneaux, boudin, placer, fois, poserCorps } from './parure.js'; import { PROJ, PROJ_DECL } from './figures.js'; import { TETES } from './tetes.js'; import { heure } from './paroles.js';

const S = Math.sin, C = Math.cos, H = Math.hypot, borne = (v, a, b) => v < a ? a : v > b ? b : v, mel = (a, b, t) => a + (b - a) * t, lisse = (t, a = 0, b = 1) => { t = borne((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, dh = THREE.DataUtils.fromHalfFloat;
const NN = 24, ML = 12, SEG = 30, NOS = 35, CRANE = [0, 1.688, -.030], AXES = [.0745, .1030, .0975], v_ = [0, 0, 0], w_ = [0, 0, 0];
let META = null, BIN = null; const MODELES = {};
const Ty = { Int16Array, Int8Array, Uint16Array, Uint8Array }, lire = ([o, n, c]) => new Ty[c](BIN, o, n);
export async function chargerChevelures(suivi) { [META, BIN] = await Promise.all([fiche('chevelures'), prendre('chevelures', suivi)]); }
export const coiffee = k => !!META?.[k];
const catmull = (A, o, x, n, c) => { const i = Math.min(n - 2, Math.max(0, Math.floor(x))), f = x - i, b = A[o + i * 3 + c], d = A[o + i * 3 + 3 + c], a = i ? A[o + i * 3 - 3 + c] : 2 * b - d, e = i < n - 2 ? A[o + i * 3 + 6 + c] : 2 * d - b; return b + .5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a))); };

// ce qui ne change pas d'une figure à l'autre : les mèches au repos, sèches et mouillées, et le maillage des brins
function modele(k, at) {
  if (MODELES[k]) return MODELES[k]; const T = META[k], U = 3.2 / 32767, G = T.g, f32 = (a, e) => Float32Array.from(lire(a), v => v * e), D = f32(T.D, U), M = f32(T.M, U), O = f32(T.O, 1 / 127), ao = lire(T.a), te = f32(T.t, 1 / 255), Lg = f32(T.L, 1 / 50000), mob = f32(T.m, 1 / 255), le = lire(T.e), i3 = lire(T.i), w3 = f32(T.w, 1 / 255), L = T.l;
  const m = { k, G, L, D, M, O, ao, te, Lg, mob, le, i3, w3, n: T.n, tresse: T.z || 0, LD: new Float32Array(L * ML * 3), LM: new Float32Array(L * ML * 3), LT: new Float32Array(L * ML), lg: new Float32Array(L), fi: new Float32Array(G * NN * 3) };
  for (let r = 0; r < L; r++) { const g = le[r], lo = Lg[g * 2], li = Lg[g * 2 + 1]; m.lg[r] = (lo - li) / (ML - 1); for (let i = 0; i < ML; i++) { const x = (li + (lo - li) * i / (ML - 1)) / lo * (NN - 1), o = g * NN * 3, q = (r * ML + i) * 3; for (let c = 0; c < 3; c++) { m.LD[q + c] = catmull(D, o, x, NN, c); m.LM[q + c] = catmull(M, o, x, NN, c); } m.LT[r * ML + i] = te[g * NN + Math.round(x)]; } }
  // à chaque point d'un brin, l'endroit de sa mèche maîtresse à la même distance de la racine : un cheveu court ne prend pas le mouvement du bout d'un cheveu long
  for (let g = 0; g < G; g++) { const lo = Lg[g * 2], li = Math.min(Lg[g * 2 + 1], lo); for (let j = 0; j < NN; j++) for (let q = 0; q < 3; q++) m.fi[(g * NN + j) * 3 + q] = borne((lo * j / (NN - 1) - li) / m.lg[i3[g * 3 + q]], 0, ML - 1.001); }
  // le corps que les mèches ne traversent pas : la peau et la robe, sans les bras ni les cheveux
  { const P = at.position, J = at.aOs, W = at.aPoids, t = at.aTete, v = at.aVie, V = [], bras = new Set([7, 8, 9, 10, 11, 12, 13, 15, 16, 17]); for (let i = 0; i < P.count; i++) { const y = P.getY(i), x = P.getX(i); if (y < .96 || y > 1.60 || Math.abs(x) > .24 || v.getW(i) === 7) continue; if (t.getZ(i) < .3 && Math.round(t.getX(i) * 8) === 0) continue; let b = 0; for (let q = 0; q < 4; q++) if (bras.has(J.getComponent(i, q) | 0)) b += W.getComponent(i, q); if (b > .45) continue; V.push(i); }
    const pr = (A, n) => { const o = new Float32Array(V.length * n); V.forEach((i, q) => { for (let c = 0; c < n; c++) o[q * n + c] = A.getComponent(i, c); }); return new THREE.BufferAttribute(o, n); }; m.corps = { position: pr(P, 3), aOs: pr(J, 4), aPoids: pr(W, 4) }; const R = []; for (let y = 1.0; y <= 1.59; y += y > 1.37 ? .028 : .045) R.push([y, mel(-.022, -.040, lisse(y, 1.30, 1.52))]); m.anneaux = R; }
  const B = lire(T.b), Q = lire(T.q), g = m.g = new THREE.InstancedBufferGeometry(), q = [], I = [], SE = T.s || SEG; for (let j = 0; j <= SE; j++) q.push(j / SE, -1, 0, j / SE, 1, 0); for (let j = 0; j < SE; j++) { const a = j * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(I); g.setAttribute('aG', new THREE.InstancedBufferAttribute(Float32Array.from(B), 2)); const qb = new THREE.InstancedInterleavedBuffer(new Uint8Array(Q), 8); g.setAttribute('aQ', new THREE.InterleavedBufferAttribute(qb, 4, 0, true)); g.setAttribute('aR', new THREE.InterleavedBufferAttribute(qb, 4, 4, true));
  return MODELES[k] = m;
}

/* ---------- le dessin d'un brin ---------- */
const BRIN = `attribute vec2 aG; attribute vec4 aQ, aR; uniform highp sampler2D uFil; uniform float uMou, uHau, uGros, uEc, uNg, uTre; varying vec4 vB; varying vec3 vTg, vOu; varying float vAl, vAo, vArg;
vec4 cN(float r, float k){ return texelFetch(uFil, ivec2(int(k+.5), int(r+.5)), 0); }
void fil(float r, float t, out vec4 p, out vec3 d, out vec3 o){ float x = clamp(t, 0., 1.)*${NN - 1}., i = min(floor(x), ${NN - 2}.), f = x-i; vec4 b = cN(r,i), c = cN(r,i+1.), a = i > .5 ? cN(r,i-1.) : 2.*b-c, e = i < ${NN - 3}.5 ? cN(r,i+2.) : 2.*c-b; vec4 m0 = (c-a)*.5, m1 = (e-b)*.5; float f2 = f*f, f3 = f2*f; p = b*(2.*f3-3.*f2+1.)+m0*(f3-2.*f2+f)+c*(3.*f2-2.*f3)+m1*(f3-f2); d = (b*(6.*f2-6.*f)+m0*(3.*f2-4.*f+1.)+c*(6.*f-6.*f2)+m1*(3.*f2-2.*f)).xyz; o = mix(cN(r+uNg,i).xyz, cN(r+uNg,i+1.).xyz, f); }
vec3 brin(out vec3 O, out vec3 T){ float v = position.x, lo = mix(aQ.z, 1., .35*uMou), t = v*lo; vec4 pA, pB; vec3 dA, dB, oA, oB; fil(aG.x, t, pA, dA, oA); fil(aG.y, t, pB, dB, oB);
 float be = aQ.x*(1.-.35*uMou*smoothstep(.1, .5, t)); vec4 P = mix(pA, pB, be); T = normalize(mix(dA, dB, be)+1e-6); O = mix(oA, oB, be); O = normalize(O-T*dot(O, T)+1e-5); vec3 L = cross(T, O);
 float se = aQ.y*97., u = aQ.w*2.56-1.28, h = aR.x*2.-1., la = aR.y*.04, fou = step(.78, aR.z), ug = (floor(u*2.1+.5+.3*sin(se*7.))+.12*sin(se*31.))/2.1, mo = uMou*smoothstep(.03, .38, t)*(1.-.5*fou); // mouillés, les brins se rassemblent en fines mèches pointues
 u = mix(u*(1.-.42*smoothstep(.35, 1., t)), (ug+(u-ug)*.34)*(1.-.62*smoothstep(.25, 1., t)), mo); if(uTre > 0.){ u = h = 0.; } float ep = mix(.0030+.0050*smoothstep(0., .45, t), .0014, mo); P.xyz += L*(u*la*.62)+O*(h*ep+.0030*uMou*(1.-smoothstep(.30, .60, t)));
 float cr = 1.; if(uTre > 0.){ // une tresse : trois brins qui se croisent, faits chacun de quelques dizaines de cheveux
  float Ls = cN(aG.x+uNg, 0.).w, th = 6.2832*(t*Ls/uTre+aR.w*.6667), am = .0062*smoothstep(0., .07, t)*(1.-.45*smoothstep(.72, .94, t)), bo = smoothstep(.95, 1., t), ra_ = (.0010+.0026*sqrt(fract(se*3.3)))*(1.-.4*smoothstep(.7, .94, t))*(1.+2.2*bo), an = se*6.2832; cr = .62+.38*sin(2.*th);
  P.xyz += L*(am*sin(th)+ra_*cos(an))+O*(am*.60*sin(2.*th)+ra_*sin(an)+.0016); T = normalize(T+(L*am*cos(th)+O*am*1.2*cos(2.*th))*(6.2832/uTre)); O = normalize(O*.6+(L*cos(an)+O*sin(an))*.8); }
 float fr = (uTre > 0. ? .18 : 1.)*(1.-.85*mo)*smoothstep(.04, .30, t); P.xyz += (L*sin(t*(21.+9.*sin(se))+se*3.1)+O*cos(t*(17.+7.*sin(se*1.7))+se*5.3))*fr*(.0011+.0022*fract(se*3.7)*t); // chaque brin a sa petite onde
 float ec = (uTre > 0. ? 0. : 1.)*step(.955, fract(se*13.7))*(1.-mo)*min(1., length(dA)*60.); P.xyz += (L*sin(se*5.)+O*(.6+.4*sin(se*9.)))*ec*t*t*.030; // quelques-uns s'échappent
 vAo = clamp(P.w+.30*h*(1.-mo), .12, 1.1)*cr; vB = vec4(t, position.y, fract(se*.617), fract(se*7.13)); vArg = uTre > 0. ? 0. : aR.w; vAl = 1.; return P.xyz; }`;
const BRIN_V = `vec3 bO, bT; vec3 bP = brin(bO, bT); vec3 objectNormal = bO; vTg = normalize(normalMatrix*bT); vOu = normalize(normalMatrix*bO);`;
const BRIN_P = `vec4 bM = modelViewMatrix*vec4(bP, 1.); vec3 bV = normalize(-bM.xyz), bW = normalize(cross(vTg, bV)+1e-6); float nL = step(.55, aR.z)*step(aR.z, .75); /* la naissance des cheveux, le long du front : des poils plus fins, qui naissent peu à peu */ float bL = (.00062+.00050*fract(aQ.y*61.))*(1.-.45*nL)*uGros*uEc*mix(1., 1.35, uMou)*(1.-.75*smoothstep(.62, 1., position.x))*smoothstep(-.02, .05, position.x+.02), bN = .62*(-bM.z)/(projectionMatrix[1][1]*uHau*.5); vAl = clamp(bL/bN, .30, 1.)*mix(1., smoothstep(-.02, .30, position.x), nL); bL = max(bL, bN); bP += (inverse(mat3(modelViewMatrix))*bW)*position.y*bL; vec3 transformed = bP;`;
const COULEUR = `{ float x_ = vB.y, al = vAl*(1.-smoothstep(.55, 1.15, abs(x_))); if(al < .05) discard; float to = clamp(.22+.52*vB.z+.24*smoothstep(.08, .95, vB.x)+.16*(vB.w-.5), 0., 1.); vec3 q = mix(uChA, uChB, to)*mix(.90, 1.12, vB.w)*1.12; if(vArg > .2) q = mix(q, vec3(.46,.44,.42), vArg*.8); float lo_ = dot(q, vec3(.3,.5,.2)); q = mix(q, q*q/max(lo_, .02)*.62, uMou*.75)*mix(1., .50, uMou); q *= mix(.34, 1., smoothstep(.0, .10, vB.x))*mix(.30, 1., clamp(vAo, 0., 1.)); diffuseColor.rgb = q*.82; diffuseColor.a = al; }`;
// la lumière : diffuse à travers la masse, deux reflets étirés en travers des brins, et surtout le contre-jour, qui traverse les bords de la chevelure et les allume
const LUMIERE = `{ vec3 T_ = normalize(vTg), V_ = normalize(vViewPosition), O_ = normalize(vOu), q = diffuseColor.rgb; float a_ = clamp(vAo, 0., 1.), lq = max(dot(q, vec3(.3,.5,.2)), .002); vec3 te = mix(q/lq, vec3(1.), .38), tv = mix(te, vec3(1.), .30); float bord = 1.-abs(dot(O_, V_)), dec = (vB.z-.5)*.22, pR = mix(70., 150., uMou), kR = mix(.055, .30, uMou);
 vec3 tR = normalize(T_+O_*(-.09+dec)), tC = normalize(T_+O_*(.13+dec));
 #define REFLET(L, c, om) { vec3 h_ = normalize(L+V_); float a1 = dot(tR, h_), b1 = dot(tC, h_), w_ = clamp((dot(O_, L)+.30)/1.30, 0., 1.)*om, s1 = pow(max(0., 1.-a1*a1), pR*.5), s2 = pow(max(0., 1.-b1*b1), 16.); so += (c)*w_*(s1*kR*.34+te*min(lq*.9+.005, .055)*s2*.45); float tr = pow(max(0., -dot(L, V_)), 2.)*pow(bord, 1.6)*(.35+.65*a_); so += (c)*tv*min(lq*.9+.010, .15)*tr*(1.-.45*uMou); }
 vec3 so = vec3(0.);
 #if NUM_DIR_LIGHTS > 0
 { float om_ = clamp(dot(reflectedLight.directDiffuse, vec3(.3,.5,.2))/lq*1.6, 0., 1.); REFLET(directionalLights[0].direction, directionalLights[0].color, om_) }
 #endif
 if(uPc.g+uPcd.g > 0.){ vec3 aP = mat3(viewMatrix)*uPde, bP_ = mat3(viewMatrix)*uPdos; float kP = clamp((dot(O_, aP)+.40)/1.40, 0., 1.); so += q*uPc*kP*kP*(.35+.65*a_)*1.5; REFLET(aP, uPc*1.8, a_) REFLET(bP_, uPcd*1.9, 1.) so += uPcd*(.02+.25*q)*pow(bord, 3.)*max(0., dot(O_, bP_)*.6+.4)*a_; }
 reflectedLight.directSpecular = so; reflectedLight.indirectSpecular *= .25*a_; reflectedLight.indirectDiffuse *= .35+.65*a_; }`;
function matiere(k) {
  const ch = TETES[k]?.[1] || [.02, .01, .006, .2, .1, .05], u = { uFil: { value: null }, uMou: { value: 0 }, uHau: { value: 900 }, uGros: { value: 1 }, uEc: { value: 1 }, uNg: { value: 0 }, uTre: { value: 0 }, uChA: { value: new THREE.Vector3(...ch.slice(0, 3)) }, uChB: { value: new THREE.Vector3(...ch.slice(3, 6)) }, uLune: uni.nuit }, m = new THREE.MeshStandardMaterial({ roughness: .62, metalness: 0, envMapIntensity: .8, side: THREE.DoubleSide, alphaToCoverage: true });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u, PROJ); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BRIN).replace('#include <beginnormal_vertex>', BRIN_V).replace('#include <begin_vertex>', BRIN_P); ombrer(s, null, true);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vB; varying vec3 vTg, vOu; varying float vAl, vAo, vArg; uniform vec3 uChA, uChB; uniform float uMou, uLune;\n' + PROJ_DECL).replace('#include <color_fragment>', '#include <color_fragment>\n' + COULEUR).replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(normalize(vOu)*.85+normalize(cross(normalize(vTg), normalize(vViewPosition)))*vB.y*.45+normalize(vViewPosition)*.25), nonPerturbedNormal = normal;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + LUMIERE).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*(.05+.10*uLune);'); };
  m.customProgramCacheKey = () => 'chevelure'; return [m, u];
}

/* ---------- une chevelure vivante ---------- */
class Chevelure {
  constructor(sc, k, at) {
    const m = this.m = modele(k, at), n = m.L * ML; this.k = k; this.p = new Float64Array(n * 3); this.q = new Float64Array(n * 3); this.v = new Float64Array(n * 3); this.c = new Float64Array(n * 3); this.c0 = new Float64Array(n * 3); this.d = new Float32Array(n * 3);
    this.B = new Float64Array(NOS * 12); this.TB = new Float64Array(12); this.TT = new Float64Array(12); this.TP = new Float64Array(12); this.A = new Float64Array(24); this.corps = new Anneaux([m.corps], m.anneaux, .024, .24, () => true, 6); this.frais = true; this.t = 0; this.mou = -1;
    this.T = new Float32Array(NN * m.G * 2 * 4); this.tex = new THREE.DataTexture(this.T, NN, m.G * 2, THREE.RGBAFormat, THREE.FloatType); this.tex.magFilter = this.tex.minFilter = THREE.NearestFilter; for (let i = 0; i < m.G * NN; i++) this.T[i * 4 + 3] = m.ao[i] / 255;
    const g = new THREE.InstancedBufferGeometry(); g.index = m.g.index; for (const a in m.g.attributes) g.setAttribute(a, m.g.attributes[a]); const [mt, u] = matiere(k); this.u = u; u.uFil.value = this.tex; u.uNg.value = m.G; u.uTre.value = m.tresse; for (let g = 0; g < m.G; g++) for (let j = 0; j < NN; j++) this.T[((m.G + g) * NN + j) * 4 + 3] = m.Lg[g * 2]; this.g = g; const M = this.mesh = new THREE.Mesh(g, mt); M.frustumCulled = false; M.castShadow = false; M.receiveShadow = true; M.renderOrder = 3; M.userData.mobile = true; M.visible = false; M.onBeforeRender = r => { u.uHau.value = r.getRenderTarget()?.height || r.domElement.height; }; sc.add(M);
  }
  jeter(sc) { sc.remove(this.mesh); this.g.dispose(); this.mesh.material.dispose(); this.tex.dispose(); }
  // les os de cette image, puis la tête telle que le regard la tourne (les mêmes tours que dans regards.js)
  poser(rg, x, y, z, cap, tang, roul, ec, f0, f1, mx, reg) {
    const D = Os[rg].D, B = this.B; B.fill(0); for (const [f, p] of mx < .995 ? [[f0, 1 - mx], [f1, mx]] : [[f1, 1]]) { const i = Math.floor(f), q = f - i, o = i * NOS * 12, o2 = o + NOS * 12; for (let k = 0; k < 24 * 12; k++) B[k] += p * (q < .001 ? dh(D[o + k]) : dh(D[o + k]) * (1 - q) + dh(D[o2 + k]) * q); }
    this.ec = ec; this.X = x / ec; this.Y = y / ec; this.Z = z / ec; poserCorps(this.TB, this.X, this.Y, this.Z, cap, tang, roul); const nu = NUQUE[rg === 'f' ? 'f' : 'h'], a = reg ? reg[0] : 0, b = reg ? reg[1] : 0, d = -a * .13, ca = C(a), sa = S(a), cb = C(b), sb = S(b), cd = C(d), sd = S(d), R = this.MR ??= new Float64Array(9);
    { const P = (p, q) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(p[i * 3] * q[j] + p[i * 3 + 1] * q[3 + j] + p[i * 3 + 2] * q[6 + j]); return o; }, q = P(P([ca, 0, sa, 0, 1, 0, -sa, 0, ca], [1, 0, 0, 0, cb, sb, 0, -sb, cb]), [cd, -sd, 0, sd, cd, 0, 0, 0, 1]); for (let i = 0; i < 9; i++) R[i] = q[i]; }
    const MG = this.MG ??= new Float64Array(12), o = 60; for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) MG[r * 4 + c] = B[o + r * 4] * R[c] + B[o + r * 4 + 1] * R[3 + c] + B[o + r * 4 + 2] * R[6 + c]; const e = i => nu[i] - R[i * 3] * nu[0] - R[i * 3 + 1] * nu[1] - R[i * 3 + 2] * nu[2]; MG[r * 4 + 3] = B[o + r * 4] * e(0) + B[o + r * 4 + 1] * e(1) + B[o + r * 4 + 2] * e(2) + B[o + r * 4 + 3]; }
    const mul = (A, M, k, Z) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) Z[r * 4 + c] = A[r * 4] * M[k + c] + A[r * 4 + 1] * M[k + 4 + c] + A[r * 4 + 2] * M[k + 8 + c] + (c === 3 ? A[r * 4 + 3] : 0); }; mul(this.TB, MG, 0, this.TT); mul(this.TB, B, 36, this.TP);
  }
  // où les mèches maîtresses voudraient être : celles du crâne suivent la tête, celles qui reposent sur les épaules suivent la poitrine
  viser() { const { LD, LM, LT, L } = this.m, c = this.c, w = this.mou; for (let i = 0, k = 0; i < L * ML; i++, k += 3) { const x = mel(LD[k], LM[k], w), y = mel(LD[k + 1], LM[k + 1], w), z = mel(LD[k + 2], LM[k + 2], w), h = LT[i]; fois(this.TT, x, y, z, v_); if (h < .999) { fois(this.TP, x, y, z, w_); v_[0] = v_[0] * h + w_[0] * (1 - h); v_[1] = v_[1] * h + w_[1] * (1 - h); v_[2] = v_[2] * h + w_[2] * (1 - h); } c[k] = v_[0]; c[k + 1] = v_[1]; c[k + 2] = v_[2]; } }
  tourner(h, s, wx, wz) {
    const { p, q, v, c, c0, m: { L, lg, LD }, TT, corps, A, mou } = this, t = this.t += h, ih = 1 / h, g = 7.4, K = mel(.62, .045, mou), fr = mel(1.5, 4.2, mou), wm = H(wx, wz), am = .30 + .62 * wm, cx = TT[0] * CRANE[0] + TT[1] * CRANE[1] + TT[2] * CRANE[2] + TT[3], cy = TT[4] * CRANE[0] + TT[5] * CRANE[1] + TT[6] * CRANE[2] + TT[7], cz = TT[8] * CRANE[0] + TT[9] * CRANE[1] + TT[10] * CRANE[2] + TT[11], ra = 1 + .28 * S(t * .83) * S(t * .37 + 2) + .16 * S(t * 2.1 + 1);
    for (let r = 0; r < L; r++) { const l = lg[r]; for (let i = 0; i < ML; i++) {
      const k = (r * ML + i) * 3, tx = c0[k] + (c[k] - c0[k]) * s, ty = c0[k + 1] + (c[k + 1] - c0[k + 1]) * s, tz = c0[k + 2] + (c[k + 2] - c0[k + 2]) * s; q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2]; if (!i) { p[k] = tx; p[k + 1] = ty; p[k + 2] = tz; continue; }
      const e = l * i, x = p[k], y = p[k + 1], z = p[k + 2], a = x * 2.6 + z * 1.9, b = y * 5.2, n1 = S(a * 1.7 + b * .6 - t * 2.3) + .6 * S(a * 3.9 - b * .9 - t * 3.7 + 1.3), n2 = S(b * .8 - a * 2.1 - t * 1.9 + 2.1) + .6 * S(a * 4.3 + b - t * 4.4), n3 = S(a * 2.9 + b * 1.1 - t * 2.9 + 4.), ab = lisse(e, .01, .20), ux = (wx * ra + am * .42 * n1) * ab - v[k], uy = am * .22 * n3 * ab - v[k + 1], uz = (wz * ra + am * .42 * n2) * ab - v[k + 2];
      let gx = p[k] - p[k - 3], gy = p[k + 1] - p[k - 2], gz = p[k + 2] - p[k - 1]; const gl = 1 / (H(gx, gy, gz) + 1e-9); gx *= gl; gy *= gl; gz *= gl; const um = H(ux, uy, uz), ut = (ux * gx + uy * gy + uz * gz) * .75, kd = K * um; // l'air pousse en travers du brin, il glisse le long
      const rk = g / Math.max(e, .045) + 340 * Math.exp(-e / .030), dx = tx - x, dy = ty - y, dz = tz - z, f = Math.exp(-h * (fr + 9 * Math.exp(-e / .05)));
      v[k] = v[k] * f + (kd * (ux - ut * gx) + rk * dx) * h; v[k + 1] = v[k + 1] * f + (kd * (uy - ut * gy) + rk * dy) * h; v[k + 2] = v[k + 2] * f + (kd * (uz - ut * gz) + rk * dz) * h; p[k] += v[k] * h; p[k + 1] += v[k + 1] * h; p[k + 2] += v[k + 2] * h;
    }
    // le fil ne s'allonge pas ; le maillon tiré retient celui qui le tire
    for (let it = 0; it < 2; it++) for (let i = 1; i < ML; i++) { const k = (r * ML + i) * 3, a = k - 3, x = p[k] - p[a], y = p[k + 1] - p[a + 1], z = p[k + 2] - p[a + 2], d = H(x, y, z) + 1e-9, e = (d - l) / d * (i > 1 ? .5 : 1); p[k] -= x * e; p[k + 1] -= y * e; p[k + 2] -= z * e; if (i > 1) { p[a] += x * e; p[a + 1] += y * e; p[a + 2] += z * e; } }
    for (let i = 1; i < ML; i++) { const k = (r * ML + i) * 3, a = k - 3; let tc = false;
      { const x = p[k] - cx, y = p[k + 1] - cy, z = p[k + 2] - cz; if (x * x + y * y + z * z < .014) { let u = TT[0] * x + TT[4] * y + TT[8] * z, w = TT[1] * x + TT[5] * y + TT[9] * z, o = TT[2] * x + TT[6] * y + TT[10] * z; const e = (u / AXES[0]) ** 2 + (w / AXES[1]) ** 2 + (o / AXES[2]) ** 2; if (e < 1) { const f = 1 / Math.sqrt(e + 1e-9) - 1; u *= f; w *= f; o *= f; p[k] += TT[0] * u + TT[1] * w + TT[2] * o; p[k + 1] += TT[4] * u + TT[5] * w + TT[6] * o; p[k + 2] += TT[8] * u + TT[9] * w + TT[10] * o; tc = true; }
        // rien ne barre le visage : une mèche de devant reste de son côté
        { const k0 = (r * ML + i) * 3, sg = LD[k0] < 0 ? -1 : 1; u = TT[0] * (p[k] - cx) + TT[4] * (p[k + 1] - cy) + TT[8] * (p[k + 2] - cz); o = TT[2] * (p[k] - cx) + TT[6] * (p[k + 1] - cy) + TT[10] * (p[k + 2] - cz); const mi = Math.min(.056, Math.abs(LD[k0])); if (o > .02 && u * sg < mi) { const f = (mi - u * sg) * sg * .5; p[k] += TT[0] * f; p[k + 1] += TT[4] * f; p[k + 2] += TT[8] * f; } } } }
      if (corps.hors(p, k, .0035)) tc = true; if (boudin(p, k, A, 0, 3, .050)) tc = true; if (boudin(p, k, A, 6, 9, .050)) tc = true; if (boudin(p, k, A, 12, 15, .042)) tc = true; if (boudin(p, k, A, 18, 21, .042)) tc = true;
      const x = p[k] - p[a], y = p[k + 1] - p[a + 1], z = p[k + 2] - p[a + 2], e = l / (H(x, y, z) + 1e-9), X = p[k], Y = p[k + 1], Z = p[k + 2]; p[k] = p[a] + x * e; p[k + 1] = p[a + 1] + y * e; p[k + 2] = p[a + 2] + z * e;
      const mu = tc ? Math.exp(-h * mel(7, 16, mou)) : 1; v[k] = borne((p[k] - q[k]) * ih, -20, 20) * mu; v[k + 1] = borne((p[k + 1] - q[k + 1]) * ih, -20, 20) * mu; v[k + 2] = borne((p[k + 2] - q[k + 2]) * ih, -20, 20) * mu; if (i > 1) { const f = .85 * ih; v[a] -= (p[k] - X) * f; v[a + 1] -= (p[k + 1] - Y) * f; v[a + 2] -= (p[k + 2] - Z) * f; } } }
  }
  vivre(dt, x, z, mou) {
    const neuf = this.frais, r = Os.f.r; if (this.mou < 0 || neuf) this.mou = mou; else this.mou += (mou - this.mou) * Math.min(1, dt * .8); this.corps.suivre(this.B, this.TB); [[7, 8], [8, 9], [11, 12], [12, 13]].forEach(([i, j], n) => { const o = [0, 12, 6, 18][n]; for (const [q, b] of [[0, i], [3, j]]) { const R = r[b] || r[i]; placer(this.B, i, R[0], R[1], R[2], v_); fois(this.TB, v_[0], v_[1], v_[2], v_); this.A[o + q] = v_[0]; this.A[o + q + 1] = v_[1]; this.A[o + q + 2] = v_[2]; } });
    if (!neuf) { const d = H(this.X - this.X0, this.Y - this.Y0, this.Z - this.Z0); if (d > .4) this.frais = true; } this.X0 = this.X; this.Y0 = this.Y; this.Z0 = this.Z; this.c0.set(this.c); this.viser(); const raf = vent.rafale(x, z), k = .42 / Math.sqrt(this.ec), wx = vent.x * raf * k, wz = vent.z * raf * k;
    if (this.frais) { this.frais = false; this.p.set(this.c); this.c0.set(this.c); this.v.fill(0); for (let i = 0; i < 90; i++) this.tourner(1 / 75, 1, wx, wz); } else if (dt > 1e-5) { const n = borne(Math.ceil(dt * (this.pres ? 130 : 75)), 1, 8); for (let s = 1; s <= n; s++) this.tourner(dt / n, s / n, wx, wz); }
    this.ecrire();
  }
  ecrire() {
    const { m: { G, D, M, O, te, mob, i3, w3, fi, L }, T, p, c, d, TT, TP, X, Y, Z, mou: w } = this; for (let i = 0; i < d.length; i++) d[i] = p[i] - c[i]; const N4 = G * NN * 4;
    for (let g = 0, k = 0, o = 0; g < G; g++) { const mo = L ? mob[g] : 0; for (let j = 0; j < NN; j++, k += 3, o += 4) {
      const x = D[k] + (M[k] - D[k]) * w, y = D[k + 1] + (M[k + 1] - D[k + 1]) * w, z = D[k + 2] + (M[k + 2] - D[k + 2]) * w, h = te[g * NN + j], u = 1 - h, ox = O[k], oy = O[k + 1], oz = O[k + 2]; let px = TT[0] * x + TT[1] * y + TT[2] * z + TT[3], py = TT[4] * x + TT[5] * y + TT[6] * z + TT[7], pz = TT[8] * x + TT[9] * y + TT[10] * z + TT[11]; if (u > .001) { px = px * h + u * (TP[0] * x + TP[1] * y + TP[2] * z + TP[3]); py = py * h + u * (TP[4] * x + TP[5] * y + TP[6] * z + TP[7]); pz = pz * h + u * (TP[8] * x + TP[9] * y + TP[10] * z + TP[11]); }
      if (mo > .004) for (let q = 0, e = (g * NN + j) * 3; q < 3; q++) { const f = fi[e + q]; if (f <= 0) break; const i = f | 0, t = f - i, a = (i3[g * 3 + q] * ML + i) * 3, s = (1 - t) * w3[g * 3 + q] * mo, r = t * w3[g * 3 + q] * mo; px += d[a] * s + d[a + 3] * r; py += d[a + 1] * s + d[a + 4] * r; pz += d[a + 2] * s + d[a + 5] * r; }
      T[o] = px - X; T[o + 1] = py - Y; T[o + 2] = pz - Z; const Q = h > .5 ? TT : TP, e = N4 + o; T[e] = Q[0] * ox + Q[1] * oy + Q[2] * oz; T[e + 1] = Q[4] * ox + Q[5] * oy + Q[6] * oz; T[e + 2] = Q[8] * ox + Q[9] * oy + Q[10] * oz; } }
    this.tex.needsUpdate = true;
  }
}
// toutes les chevelures d'une scène
export class Chevelures {
  constructor(sc, so) { this.sc = sc; this.so = so; this.L = new Map(); this.t0 = 0; this.cout = 0; }
  veut(k, m, jeu) { return !!jeu.cine && m < 2600 && coiffee(k); }
  mettre(a, k, rg, x, y, z, cap, tang, roul, ec, f0, f1, mx, reg) { let c = this.L.get(a); if (c && c.k !== k) { c.jeter(this.sc); c = null; } if (!c) this.L.set(a, c = new Chevelure(this.sc, k, this.so.geos[k][0].attributes)); c.vu = 1; c.a = a; c.poser(rg, x, y, z, cap, tang, roul, ec, f0, f1, mx, reg); c.mesh.position.set(x, y, z); c.mesh.scale.setScalar(ec); }
  finir(jeu, cam) {
    if (!this.L.size) return; const t = heure(jeu), dt = borne(t - this.t0, 0, .1); this.t0 = t; if (!jeu.cine) { for (const c of this.L.values()) c.jeter(this.sc); this.L.clear(); return; } const d0 = performance.now();
    for (const c of this.L.values()) { c.mesh.visible = !!c.vu; if (!c.vu) { c.frais = true; continue; } c.vu = 0; const P = c.mesh.position, a = c.a; c.vivre(dt, P.x, P.z, a.mouille ?? lisse(PROJ.uRui.value.x, .12, .85));
      const d = Math.max(1, cam.position.distanceTo(P)), px = c.u.uHau.value / (2 * Math.tan(cam.fov * Math.PI / 360) * d) * c.ec, n = Math.round(c.m.n * borne(px / 820, .16, 1)); c.g.instanceCount = n; c.pres = px > 380; c.u.uGros.value = Math.sqrt(c.m.n / n) ** 1.1; c.u.uEc.value = c.ec; c.u.uMou.value = c.mou; }
    this.cout = mel(this.cout, performance.now() - d0, .05);
  }
}
