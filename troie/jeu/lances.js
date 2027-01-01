// Ce que portent les pompiers : le casque de bronze, le chariot et sa pompe à deux cylindres, le tuyau de cuir qui gonfle quand l'eau arrive, la lance et son jet.
// Le jet suit la vraie courbe d'un jet d'eau : sa vitesse ne dépend que de la hauteur d'eau qui le pousse (v² = 2 g h), et on le lève juste assez pour toucher le feu.
import * as THREE from '../lib/three.module.min.js';
import { Bati, BRONZE, BOIS, BOISC, BLEU, NOIR } from './bati.js';
import { hauteur } from './monde.js';
import { uni, NUAGE } from './nature.js'; import { NAPPE, NAPPE_ } from './cataractes.js';
import { temps } from './troupes.js';
import { Os } from './chutes.js';
import { G } from './pompiers.js';

const MAX = 10, HOM = 60, ANN = 190, COT = 8, PAS = .6, L12 = 35 * 12, TAU = Math.PI * 2, S = Math.sin, C = Math.cos, H = Math.hypot, dh = THREE.DataUtils.fromHalfFloat, mel = (a, b, t) => a + (b - a) * t, borne = (v, a, b) => v < a ? a : v > b ? b : v, lisse = (v, a, b) => { v = borne((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const CUIR = [.27, .15, .075], CUIR2 = [.17, .092, .045], LANCE = 1.45, V = new THREE.Vector3(), D = new THREE.Vector3(), E = new THREE.Euler(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), T = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), B = new Float64Array(12);

// bois ciré, cuir et bronze : le grain est pris dans la forme, il ne glisse donc pas quand l'objet bouge
const matiere = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uBr = uni.bruit; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLo = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLo; uniform sampler2D uBr; float gBz = 0.;').replace('#include <color_fragment>', '#include <color_fragment>\n{ gBz = smoothstep(.16,.24, diffuseColor.r-diffuseColor.b)*smoothstep(.40,.52, diffuseColor.r); float a = texture2D(uBr, vec2(vLo.x*.9+vLo.y*.23, vLo.z*.16+vLo.y*.71)).g, b = texture2D(uBr, vLo.zy*1.7+vLo.x*.6).b; diffuseColor.rgb *= mix(.62+.76*a, .78+.44*b, gBz); }').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .36, gBz);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = gBz*.72;'); }; m.customProgramCacheKey = () => 'pompiers'; return m; };

/* ----- les formes ----- */
// le pilos : le bonnet de bronze des Grecs, conique, avec un couvre-nuque de cuir et un bandeau bleu
function casque() { // autour du crâne, dans le repère du squelette au repos
  const b = new Bati(), P = [[-.005, .148, BRONZE], [.012, .150, BRONZE], [.028, .126, BRONZE], [.030, .1265, BLEU], [.058, .1225, BLEU], [.060, .121, BRONZE], [.115, .098, BRONZE], [.165, .062, BRONZE], [.200, .028, BRONZE], [.222, .008, BRONZE]]; for (let i = 0; i < P.length - 1; i++) b.fut(0, P[i][0], 0, P[i][1], P[i + 1][1], P[i + 1][0] - P[i][0] || .001, P[i][2], 3, 18, i === P.length - 2); b.fut(0, .218, 0, .016, .010, .030, BRONZE, 3, 8);
  for (let i = -3; i <= 3; i++) { const a = Math.PI + i * .27; b.repere(S(a) * .128, -.10, C(a) * .128, a, -.12).boite(0, 0, 0, .048, .12, .012, CUIR2, 10).fin(); } return b.geo();
}
function chariot() { // l'essieu à l'origine, le timon vers +z
  const b = new Bati(); for (const s of [-1, 1]) { b.repere(s * .46, .84, -1.0, s * -.045, -.135).boite(0, 0, 1.65, .10, .13, 3.35, BOISC, 1).fin(); b.boite(s * .47, .92, -.1, .09, .16, 1.9, BOIS, 1); for (const z of [-.95, .15]) b.boite(s * .47, .95, z, .07, .55, .07, BOIS, 1); b.boite(s * .47, 1.44, -.40, .06, .08, 1.3, BOISC, 1); }
  b.boite(0, 1.30, 2.32, 1.15, .09, .09, BOISC, 1).boite(0, .56, 0, 1.36, .12, .12, BOIS, 1); for (const z of [-.95, -.35, .3, .95]) b.boite(0, .88, z, 1.0, .07, .16, BOISC, 1); b.boite(0, .95, 0, .98, .04, 2.0, BOIS, 1);
  // le tambour, son tuyau enroulé
  b.repere(-.40, 1.42, -.40, 0, 0, -Math.PI / 2).fut(0, 0, 0, .16, .16, .80, BOIS, 1, 12); for (const y of [0, .77]) b.fut(0, y, 0, .54, .54, .035, BRONZE, 3, 20); for (let i = 0; i < 6; i++) b.fut(0, .05 + i * .12, 0, .43 + (i & 1) * .035, .43 + (i & 1) * .035, .115, i & 1 ? CUIR : CUIR2, 10, 18, false); b.fin();
  // la pompe : deux cylindres de bronze, un caisson, la sortie
  b.boite(0, .98, .78, .80, .34, .48, BOIS, 1); for (const s of [-1, 1]) b.fut(s * .20, 1.30, .78, .115, .115, .42, BRONZE, 3, 14).fut(s * .20, 1.68, .78, .135, .135, .05, BRONZE, 3, 14).fut(s * .20, 1.30, .78, .14, .14, .05, BRONZE, 3, 14); b.fut(0, 1.30, .78, .06, .05, .66, BRONZE, 3, 10).boite(0, 1.90, .78, .12, .14, .30, BRONZE, 3); b.repere(0, 1.14, 1.0, 0, Math.PI / 2).fut(0, 0, 0, .075, .09, .20, BRONZE, 3, 10).fin();
  // deux seaux derrière, une hache et une échelle au flanc
  for (const s of [-1, 1]) b.fut(s * .25, .62, -1.20, .12, .16, .30, s > 0 ? CUIR : BOISC, 1, 10).fut(s * .25, .90, -1.20, .165, .165, .03, BRONZE, 3, 10, false); for (const y of [.98, 1.24]) b.boite(.58, y, -.35, .05, .05, 2.0, BOISC, 1); for (let i = 0; i < 6; i++) b.boite(.58, .98, -1.2 + i * .34, .04, .28, .04, BOIS, 1);
  b.boite(-.57, 1.04, -.1, .045, .045, 1.3, BOISC, 1).boite(-.57, .96, .48, .03, .22, .16, BRONZE, 3); for (const s of [-1, 1]) b.boite(s * .42, 0.02, 1.62, .06, 1.05, .06, BOIS, 1); return b.geo(); // la béquille
}
function roue() { const b = new Bati(), n = 10, R = .62; b.repere(0, 0, 0, 0, 0, Math.PI / 2); b.fut(0, -.05, 0, R, R, .10, BOISC, 1, 24, false).fut(0, -.05, 0, R - .09, R - .09, .10, BOIS, 1, 24, false).fut(0, -.055, 0, R + .012, R + .012, .035, BRONZE, 3, 24, false).fut(0, -.13, 0, .10, .085, .26, BRONZE, 3, 12); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, c = (i + 1) / 24 * TAU; for (const y of [-.05, .05]) b.quad([S(a) * (R - .09), y, C(a) * (R - .09)], [S(c) * (R - .09), y, C(c) * (R - .09)], [S(c) * R, y, C(c) * R], [S(a) * R, y, C(a) * R], BOISC, 1); } for (let i = 0; i < n; i++) b.repere(0, 0, 0, i / n * TAU).boite(0, -.022, .30, .05, .044, .52, BOIS, 1).fin(); b.fin(); return b.geo(); }
function balancier() { const b = new Bati(); b.boite(0, 0, 0, 2.7, .08, .08, BOISC, 1); for (const s of [-1, 1]) b.boite(s * 1.32, -.02, 0, .07, .07, .75, BOIS, 1).boite(s * .20, -.42, 0, .035, .42, .035, BRONZE, 3); return b.geo(); }
function lance() { const b = new Bati(); b.repere(0, 0, 0, 0, Math.PI / 2); b.fut(0, -.06, 0, .115, .115, .12, BRONZE, 3, 12).fut(0, .06, 0, .085, .062, .62, BRONZE, 3, 12, false).fut(0, .30, 0, .078, .078, .16, CUIR2, 10, 12, false).fut(0, .68, 0, .085, .085, .05, BRONZE, 3, 12).fut(0, .73, 0, .060, .036, .60, BRONZE, 3, 12, false).fut(0, 1.33, 0, .050, .062, .12, BRONZE, 3, 12, false); b.fin(); b.boite(0, -.20, .92, .035, .20, .05, BRONZE, 3); return b.geo(); }
// la prise : une colonne de bronze coudée, sa vanne sur le dessus
function prise() { const b = new Bati(); b.fut(0, -.4, 0, .26, .22, .52, BRONZE, 3, 14).fut(0, .1, 0, .11, .11, .74, BRONZE, 3, 12).fut(0, .80, 0, .15, .15, .12, BRONZE, 3, 12).fut(0, .92, 0, .035, .035, .22, BRONZE, 3, 8); b.repere(0, .72, 0, 0, Math.PI / 2).fut(0, 0, 0, .10, .10, .34, BRONZE, 3, 12).fut(0, .30, 0, .14, .14, .10, BRONZE, 3, 12).fin(); return b.geo(); }
function volant() { const b = new Bati(); b.fut(0, 0, 0, .21, .21, .035, BRONZE, 3, 18, false).fut(0, 0, 0, .175, .175, .035, BRONZE, 3, 18, false); for (let i = 0; i < 3; i++) b.repere(0, 0, 0, i * Math.PI / 3).boite(0, .008, 0, .38, .022, .035, BRONZE, 3).fin(); return b.geo(); }
function raccord() { const b = new Bati(); b.repere(0, 0, 0, 0, Math.PI / 2).fut(0, -.16, 0, .155, .155, .32, BRONZE, 3, 12, false).fut(0, -.17, 0, .18, .18, .06, BRONZE, 3, 12, false).fut(0, .11, 0, .18, .18, .06, BRONZE, 3, 12, false).fin(); return b.geo(); }

/* ----- le jet ----- */
const matiereJet = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: temps, uBr: uni.bruit, uNu: uni.nuit, uPx: { value: .002 }, uNa: NAPPE, uSo: uni.soleil }, vertexShader: `attribute vec4 aP, aV, aK; uniform float uT, uPx; varying vec3 vQ; varying vec4 vK; varying vec3 vW; varying float vT;
void main(){ float t = mix(aP.w, aV.w, position.x), sp = length(aV.xyz), d = t*sp; vec3 p = aP.xyz+aV.xyz*t; p.y -= ${(G / 2).toFixed(2)}*t*t; vec3 ve = aV.xyz-vec3(0.,${G.toFixed(2)}*t,0.), oe = cameraPosition-p; float l = length(oe); vec3 co = normalize(cross(ve, oe)); float w = aK.y*(.050+.0135*d*(1.+.25*d*.06)), mi = l*uPx*mix(1.3,2.6,step(1.5,aK.y));
  float o = t-uT; p += co*(sin(o*7.+aK.x*9.)+.6*sin(o*17.+aK.x*23.))*.0075*d*(aK.y-.6); p.y += sin(o*11.+aK.x*31.)*.005*d*aK.y; vK = aK; vK.w *= min(1., .42+.58*w/mi); w = max(w, mi); p += co*w*position.y; vQ = vec3(position.y, d, w*position.y); vT = t; vW = p; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `varying vec3 vQ; varying vec4 vK; varying vec3 vW; varying float vT; uniform float uNu; uniform vec3 uSo; ${NUAGE}${NAPPE_}
void main(){ // la même eau calculée que les chutes : lisse à la sortie du bronze, puis des cordes, puis des gouttes
  float x = abs(vQ.x), s = (uT-vT)*3.1, br = min(1., vQ.y*.05), age = .10+vQ.y*.030+vK.y*.07; vec3 q = eau2(vQ.z*1.5+vK.x*7.3, s+vK.x*3.1, age);
  float bord = smoothstep(1., mix(.55,.0,br), x+(1.-min(1.,q.x))*.35*br), d = max(0., q.x*.95+q.y*.9-.30*br)*bord, a = (1.-exp(-d*1.5))*vK.w; a = max(a, (1.-br)*(1.-br)*smoothstep(1.,.5,x)*.88*vK.w*step(vK.y,1.1));
  if(a < .012) discard; float bl = 1.-exp(-d*.9), fa = .5+.5*normalize(uSo).y; vec3 c = mix(vec3(.30,.47,.52), vec3(.93,.98,1.), mix(.55,bl,.75))*(.72+.26*fa+.20*q.z)*nuage(vW.xz)*(1.-.80*uNu)+vec3(1.,.46,.13)*vK.z*(.25+.75*bl)*smoothstep(2.,14.,vQ.y)*(.10+.42*uNu); gl_FragColor = vec4(c, min(1.,a));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
const COUCHES = [[1, 1.0], [2.3, .62], [3.3, .40], [5.2, .17]]; // le cœur du jet, deux voiles qui s'effilochent, une brume

// la matrice d'un os, à la pose que l'on dessine
export function lireOs(D_, k, f0, f1, mx, B) { B.fill(0); for (const [f, p] of mx < .995 ? [[f0, 1 - mx], [f1, mx]] : [[f1, 1]]) { const i = Math.floor(f), q = f - i, o = i * L12 + k * 12; for (let j = 0; j < 12; j++) B[j] += p * (q < .001 ? dh(D_[o + j]) : mel(dh(D_[o + j]), dh(D_[o + L12 + j]), q)); } return B; }

export class Lances {
  constructor(sc) {
    this.sc = sc; this.n = 0; this.J = new Map(); this.mat = matiere(); const inst = (g, n) => { const m = new THREE.InstancedMesh(g, this.mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.castShadow = m.receiveShadow = true; sc.add(m); return m; };
    this.F = { casque: inst(casque(), HOM), chariot: inst(chariot(), MAX), roue: inst(roue(), MAX * 2), balancier: inst(balancier(), MAX), lance: inst(lance(), MAX), prise: inst(prise(), MAX), volant: inst(volant(), MAX), raccord: inst(raccord(), MAX * 11) };
    this.tuyaux = [this.tuyau()]; const g = this.g = new THREE.InstancedBufferGeometry(), N = 44, p = [], I = []; for (let i = 0; i <= N; i++) for (const s of [-1, 1]) p.push(i / N, s, 0); for (let i = 0; i < N; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); for (const k of ['aP', 'aV', 'aK']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * COUCHES.length * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = 0; this.jet = new THREE.Mesh(g, matiereJet()); this.jet.frustumCulled = false; this.jet.renderOrder = 6; this.jet.visible = false; sc.add(this.jet);
  }
  // un tuyau : un ruban d'anneaux, refait à mesure qu'il se déroule
  tuyau() {
    const g = new THREE.BufferGeometry(), at = (k, n) => { const a = new THREE.BufferAttribute(new Float32Array(ANN * (COT + 1) * n), n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }, p = at('position', 3), n = at('normal', 3), c = at('color', 3), I = []; for (let i = 0; i < ANN; i++) for (let j = 0; j <= COT; j++) { const k = i * (COT + 1) + j, v = .84 + .30 * ((i * 7 + (i / 4 | 0) * 3) % 5) / 5, q = j === 0 || j === COT ? CUIR2 : CUIR; c.setXYZ(k, q[0] * v, q[1] * v, q[2] * v); if (i && j < COT) I.push(k - COT - 1, k, k - COT, k, k + 1, k - COT); }
    g.setIndex(I); g.setDrawRange(0, 0); const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.visible = false; this.sc.add(m); return { m, g, p, n };
  }
  vider() { this.n = 0; }
  os(D_, k, f0, f1, mx) { return lireOs(D_, k, f0, f1, mx, B); }
  // un pompier vient d'être dessiné : son casque suit sa tête, et l'on retient où sont ses mains
  porter(a, rg, x, y, z, cap, tang, roul, ec, f0, f1, mx) {
    const O = Os[rg], P = O.D; Q.setFromEuler(E.set(tang, cap, roul, 'YXZ')); if (this.n < HOM) { this.os(P, 5, f0, f1, mx); const r = O.r[5]; M.compose(V.set(x, y, z), Q, T.setScalar(ec)); M2.set(B[0], B[1], B[2], B[3], B[4], B[5], B[6], B[7], B[8], B[9], B[10], B[11], 0, 0, 0, 1); M.multiply(M2).multiply(M2.makeRotationX(-.10).setPosition(CAS[0] + r[0], CAS[1] + r[1], CAS[2] + r[2])); this.F.casque.setMatrixAt(this.n++, M); }
    if (!a.tient && !a.geste) return; const L = a.mains ??= [[0, 0, 0], [0, 0, 0]]; [9, 13].forEach((k, i) => { this.os(P, k, f0, f1, mx); const r = O.r[k]; V.set(B[0] * r[0] + B[1] * r[1] + B[2] * r[2] + B[3], B[4] * r[0] + B[5] * r[1] + B[6] * r[2] + B[7], B[8] * r[0] + B[9] * r[1] + B[10] * r[2] + B[11]).multiplyScalar(ec).applyQuaternion(Q); L[i][0] = V.x + x; L[i][1] = V.y + y; L[i][2] = V.z + z; }); a.mainsT = temps.value;
  }
  // tout est dessiné : on pose les chariots, les tuyaux, les lances et les jets
  finir(jeu, cam) {
    const dT = borne(temps.value - (this.t0 ?? temps.value), 0, 1); this.t0 = temps.value;
    if (jeu !== this.jeu) { this.jeu = jeu; this.J.clear(); } const F = this.F, n = { chariot: 0, roue: 0, balancier: 0, lance: 0, prise: 0, volant: 0, raccord: 0 }; let nt = 0; this.nj = 0; this.portees = []; const E_ = jeu.demo ? [] : jeu.bats.filter(b => b.T.equipe && !b.cache && b.membres.length);
    for (const b of E_) {
      const m = b.m, ch = b.chariot; if (ch && n.chariot < MAX) {
        const y = hauteur(ch.x, ch.z), av = hauteur(ch.x + S(ch.cap) * 1.6, ch.z + C(ch.cap) * 1.6), ta = -Math.atan2(av - y, 1.6) - (ch.pen = mel(ch.pen ?? 0, ch.tenu ? 0 : .02, .1)); Q.setFromEuler(E.set(ta, ch.cap, 0, 'YXZ')); M.compose(V.set(ch.x, y, ch.z), Q, T.setScalar(1)); F.chariot.setMatrixAt(n.chariot++, M);
        for (const s of [-1, 1]) { M2.makeRotationX(ch.roue || 0).setPosition(s * .68, .62, 0); F.roue.setMatrixAt(n.roue++, M2.premultiply(M)); } const po = m?.pr?.k === 'pompe' && m.ouvert ? S(temps.value * 4.2) * .20 : .06; M2.makeRotationZ(po).setPosition(0, 1.98, .78); F.balancier.setMatrixAt(n.balancier++, M2.premultiply(M)); }
      if (!m || !m.K || !m.P) { this.fermer(b, dT, cam); continue; } const [kx, kz] = m.K, kh = hauteur(kx, kz), an = Math.atan2(m.S[0] - kx, m.S[1] - kz), A = b.membres[0];
      if (m.pr.k !== 'pompe' && m.ph !== 'part' && m.ph !== 'va' && n.prise < MAX) { m.mont = Math.min(1, (m.mont || 0) + dT * 3); M.compose(V.set(kx, kh, kz), Q.setFromEuler(E.set(0, an, 0, 'YXZ')), T.setScalar(m.mont)); F.prise.setMatrixAt(n.prise++, M); m.tourV = (m.tourV || 0) + (m.ouvert && m.t < 1.8 || m.ph === 'branche' ? dT * 4 : 0); M2.makeRotationY(m.tourV).setPosition(0, 1.12, 0); F.volant.setMatrixAt(n.volant++, M2.premultiply(M)); }
      if (m.P.length < 1 || m.ph === 'part' || m.ph === 'va' || m.ph === 'branche') { this.fermer(b, dT, cam); continue; }
      // la lance dans ses deux mains : vers le feu si elle arrose, devant lui s'il court
      const frais = A.mains && temps.value - A.mainsT < .3, cx = S(A.cap), cz = C(A.cap), e = A.ech || 1.42, mi = frais ? [(A.mains[0][0] + A.mains[1][0]) / 2, (A.mains[0][1] + A.mains[1][1]) / 2, (A.mains[0][2] + A.mains[1][2]) / 2] : [A.x + cx * .45, (A.y ?? hauteur(A.x, A.z)) + 1.05 * e, A.z + cz * .45];
      const v = Math.sqrt(2 * G * .86 * Math.max(3, m.h || 6)), X = m.ph === 'arrose' && m.vise ? this.viser(mi, m.vise, v) : [cx, m.ph === 'roule' ? -.35 : .22, cz], l = H(...X), W = m.dir ??= [...X], k = 1 - Math.exp(-dT * 9); for (let i = 0; i < 3; i++) W[i] += (X[i] / l - W[i]) * k; D.set(W[0], W[1], W[2]).normalize(); const ex = D.x, ey = D.y, ez = D.z, O = [mi[0] - ex * .55, mi[1] - ey * .55, mi[2] - ez * .55];
      if (n.lance < MAX) { Q.setFromEuler(E.set(-Math.asin(borne(ey, -1, 1)), Math.atan2(ex, ez), 0, 'YXZ')); M.compose(V.set(...O), Q, T.setScalar(1)); F.lance.setMatrixAt(n.lance++, M); }
      const h = [[0, O[1]]]; b.membres.slice(1).forEach((a, i) => { const d = (i + 1) * 2.15; if (a.tient && m.L > d + 1.5 && H(a.x - A.x, a.z - A.z) < d + 1.4) h.push([d, hauteur(a.x, a.z) + (a.mains && temps.value - a.mainsT < .3 ? (a.mains[0][1] + a.mains[1][1]) / 2 - a.y : .92 * (a.ech || 1.42))]); }); h.push([h.at(-1)[0] + 2.0, null]);
      n.raccord = this.derouler(nt++, m.P, [O[0] - ex * .05, O[1] - ey * .05, O[2] - ez * .05], m.L, m.eau, 1 - (m.vide || 0), h, m.pr.k === 'pompe' ? 1.14 : .74, m.ouvert, 1, n.raccord, an);
      const ouvre = m.ouvert && m.ph === 'arrose', j = this.J.get(b) || {}; if (ouvre) { j.on = 1; j.a = 0; j.P = [O[0] + ex * LANCE, O[1] + ey * LANCE, O[2] + ez * LANCE]; j.V = [ex * v, ey * v, ez * v]; j.fin = m.vise ? H(m.vise[0] - j.P[0], m.vise[2] - j.P[2]) / Math.max(1, v * H(ex, ez)) : 1.5; j.b = Math.min(j.fin, (j.b || 0) + dT); j.feu = borne(m.c?.feu || 0, 0, 1); this.J.set(b, j); this.jeter(j, cam); } else this.fermer(b, dT, cam);
    }
    for (const [b] of this.J) if (!E_.includes(b)) this.fermer(b, dT, cam);
    if (jeu.tuyauxPerdus?.length) { jeu.tuyauxPerdus = jeu.tuyauxPerdus.filter(q => jeu.t - q.t < 24); for (const q of jeu.tuyauxPerdus) { const z = q.P.at(-1); n.raccord = this.derouler(nt++, q.P, null, q.L, 0, 0, [[0, hauteur(z[0], z[1])], [2, null]], .1, 0, lisse(jeu.t - q.t, 24, 20), n.raccord, 0); } }
    for (; nt < this.tuyaux.length; nt++) this.tuyaux[nt].m.visible = false; n.casque = this.n; for (const k in F) { const m = F[k], c = n[k] || 0; m.count = c; m.visible = c > 0; if (c) m.instanceMatrix.needsUpdate = true; }
    if ((this.rode = (this.rode || 0) + 1) < 4) { // les premières images dessinent tout une fois, réduit à rien : au premier incendie, rien n'est plus à préparer
      M.makeScale(0, 0, 0); for (const k in F) if (!F[k].count) { F[k].setMatrixAt(0, M); F[k].count = 1; F[k].visible = F[k].instanceMatrix.needsUpdate = true; } const o = this.tuyaux[0]; if (!o.m.visible) { o.g.setDrawRange(0, 3); o.m.visible = true; } if (!this.nj) { const { aP, aV, aK } = this.g.attributes; aP.setXYZW(0, 0, -50, 0, 0); aV.setXYZW(0, 0, 0, 0, 0); aK.setXYZW(0, 0, 0, 0, 0); this.nj = 1; } }
    const N = this.nj; this.jet.visible = N > 0; this.g.instanceCount = N; if (N) for (const k of ['aP', 'aV', 'aK']) this.g.attributes[k].needsUpdate = true;
  }
  // la direction qui fait tomber le jet sur le point visé : la plus tendue des deux courbes
  viser(p, q, v) { const x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], d = Math.max(.5, H(x, z)), v2 = v * v, r = Math.max(0, v2 * v2 - G * (G * d * d + 2 * y * v2)), t = Math.atan2(v2 - Math.sqrt(r), G * d), c = C(t); return [x / d * c, S(t), z / d * c]; }
  // la vanne se ferme : la fin du jet s'envole et retombe
  fermer(b, dT, cam) { const j = this.J.get(b); if (!j) return; if (j.on) { j.on = 0; } j.a += dT; if (j.a >= j.b) { j.b = 0; j.a = 0; this.J.delete(b); return; } this.jeter(j, cam); }
  jeter(j, cam) {
    if (!(j.b > .01)) return; const { aP, aV, aK } = this.g.attributes; for (let i = 0; i < COUCHES.length && this.nj < MAX * COUCHES.length; i++) { const k = this.nj++, [w, a] = COUCHES[i]; aP.setXYZW(k, ...j.P, j.a); aV.setXYZW(k, ...j.V, j.b); aK.setXYZW(k, (i * .37 + (j.g ??= Math.random())) % 1, w, j.feu, a); } this.portees.push([j.P[0], j.P[2]]); this.jet.material.uniforms.uPx.value = 2 * Math.tan(cam.fov * Math.PI / 360) / innerHeight;
  }
  // P : la trace au sol ; fin : où il entre dans la lance ; h : à quelle hauteur on le porte, en partant de la lance
  derouler(i, P, fin, L, eau, plein, h, h0, ouvert, vie, nr, an) {
    if (i >= MAX || P.length < 1) return nr; const o = this.tuyaux[i] ??= this.tuyau(), N = P.length, X = this.X ??= new Float32Array((ANN + 8) * 3), t = temps.value; let n = Math.min(N, ANN - 6); const s0 = N - n; for (let k = 0; k < n; k++) { const p = P[s0 + k], a = P[Math.max(0, s0 + k - 1)], b = P[Math.min(N - 1, s0 + k + 1)], c = P[Math.max(0, s0 + k - 2)], d = P[Math.min(N - 1, s0 + k + 2)]; X[k * 3] = (c[0] + 2 * a[0] + 3 * p[0] + 2 * b[0] + d[0]) / 9; X[k * 3 + 1] = p[2]; X[k * 3 + 2] = (c[1] + 2 * a[1] + 3 * p[1] + 2 * b[1] + d[1]) / 9; }
    if (!s0) { X[0] = P[0][0] + S(an) * .3; X[2] = P[0][1] + C(an) * .3; } if (fin) { const q = P[N - 1], l = H(fin[0] - q[0], fin[2] - q[1]), z = Math.min(4, Math.ceil(l / PAS)); for (let k = 1; k <= z; k++, n++) { const u = k / z; X[n * 3] = mel(q[0], fin[0], u); X[n * 3 + 1] = q[2]; X[n * 3 + 2] = mel(q[1], fin[2], u); } if (n < 2) { X[3] = fin[0]; X[4] = X[1]; X[5] = fin[2]; n = 2; } }
    if (n < 2) { o.m.visible = false; return nr; } const d = this.Dd ??= new Float32Array(ANN + 8); d[n - 1] = 0; for (let k = n - 2; k >= 0; k--) d[k] = d[k + 1] + H(X[k * 3] - X[k * 3 + 3], X[k * 3 + 2] - X[k * 3 + 5]); const tot = d[0], pa = o.p.array, na = o.n.array; let w = 0, jt = 8;
    for (let k = 0; k < n; k++) {
      const a = Math.max(0, k - 1) * 3, b = Math.min(n - 1, k + 1) * 3; let tx = X[b] - X[a], tz = X[b + 2] - X[a + 2]; const l = H(tx, tz) || 1; tx /= l; tz /= l; const e = d[k], s = tot - e, g = plein * lisse(s - eau, .8, -.8), puls = ouvert ? .010 * S(s * 2.1 - t * 11) * g : 0, rh = mel(.165, .128, g) * vie + puls, rv = mel(.042, .128, g) * vie + puls, sol = X[k * 3 + 1];
      let li = 0; for (let q = 0; q < h.length - 1; q++) { const [u0, y0] = h[q], [u1, y1] = h[q + 1]; if (e < u0 || e > u1) continue; const f = (e - u0) / (u1 - u0), h0_ = y0 - sol, h1 = y1 === null ? 0 : y1 - sol; li = y1 === null ? h0_ * (1 - f) * (1 - f) : mel(h0_, h1, f * f * (3 - 2 * f)) - .16 * 4 * f * (1 - f) * (1 - .6 * g); } if (s < 1.7) li = Math.max(li, h0 * (1 - s / 1.7) ** 2);
      const co = Math.min(1, li / .9) * (e < .8 ? e / .8 : 1) * (s < 1.7 ? s / 1.7 : 1) * .42, on = e > 5 && s > 2.5 ? .11 * S(s * .55 + i * 2) * (.35 + .65 * g) : 0, x = X[k * 3] - tz * (co + on), y = sol + li + rv * (li > .05 ? .4 : 1) + .012, z = X[k * 3 + 2] + tx * (co + on);
      for (let j = 0; j <= COT; j++) { const r = j / COT * TAU, c = C(r), q = S(r), f = w * 3; pa[f] = x + tz * c * rh; pa[f + 1] = y + q * rv; pa[f + 2] = z - tx * c * rh; let nx = c / rh, ny = q / Math.max(.02, rv); const nl = H(nx, ny); nx /= nl; ny /= nl; na[f] = tz * nx; na[f + 1] = ny; na[f + 2] = -tx * nx; w++; }
      if (s >= jt && nr < MAX * 11 && e > .6) { jt += 8; const pe = Math.atan2(X[b + 1] - X[a + 1], l); M.compose(V.set(x, y, z), Q.setFromEuler(E.set(-pe, Math.atan2(tx, tz), 0, 'YXZ')), T.set(mel(1.05, 1, g) * vie, mel(.55, 1, g) * vie, 1)); this.F.raccord.setMatrixAt(nr++, M); }
    }
    o.p.needsUpdate = o.n.needsUpdate = true; o.g.setDrawRange(0, (n - 1) * COT * 6); o.m.visible = true; return nr;
  }
  // le bruit des jets s'ajoute à celui des chutes d'eau
  entendre(son, O) { if (!this.portees?.length) return O; const [u, v, h] = son.oreille; let c = O.c * O.c, p = O.pc * c; for (const [x, z] of this.portees) { const d = H(x - u, z - v) + h * .22; if (d >= 80) continue; const k = .62 * (1 - d / 80) ** 1.3; c += k * k; p += son.pan(x, z) * k * k; } O.c = Math.min(1, Math.sqrt(c)); O.pc = c ? p / c : 0; return O; }
}
// où poser le casque par rapport à l'os de la tête
const CAS = [0, .10, .02];
