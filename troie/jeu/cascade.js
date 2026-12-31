// Le fond de la gorge du Scamandre : le fleuve y naît d'une grande cascade, qui dévale la falaise, se brise sur un éboulis et remplit un bassin.
// Rien ne s'y joue : on ne marche pas si loin. C'est ce que l'on voit quand on remonte le fleuve.
import * as THREE from '../lib/three.module.min.js';
import { MAT, uni, NUAGE, MASQUE, VOILE, SOMMETS, masquer, geoRoche, matRoche } from './nature.js';
import { NIVEAU, BASSIN } from './eau.js';
import { temps } from './troupes.js'; import { auPied } from './parois.js'; import { NAPPE_, NAPPE } from './cataractes.js';

const paroi_ = (x, z) => auPied(x, z)[0];
const mel = (a, b, t) => a + (b - a) * t, lisse = (t, a, b) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
/* ----- le sol au-delà de la grille : des berges de pierre plus basses, et la cuvette du bassin ----- */
export const auFond = (bruit, LZ) => (x, z, y) => { if (z > -LZ - .5) return y; const k = lisse(-z, LZ, LZ + 26), q = Math.hypot(x - BASSIN[0], z - BASSIN[1] - 3) + 3 * (bruit(x * .16 + 4, z * .16) - .5); let h = y > 0 ? y * .66 + 2.6 * (bruit(x * .19, z * .19) - .5) + 1.3 * (bruit(x * .47, z * .47) - .5) : y; h = mel(-2.6, h, lisse(q, 8, 17)); return mel(y, h, k); };

// ce qui pousse sur les corniches, là où l'eau tombe
export const sousChute = (x, z) => CHUTES.some(c => Math.abs((x - c.x) * c.dz - (z - c.z) * c.dx) < c.w[1] * 1.3 + .8 && Math.abs((x - c.x) * c.dx + (z - c.z) * c.dz) < 22);

/* ----- les eaux : des nappes posées sur la roche, qui en suivent chaque marche ----- */
// [x, z] le pied, [dx, dz] vers où elle tombe, h0 d'où elle part, demi-largeurs en haut, à mi-pente et en bas
const CHUTES = [{ x: -202, z: -431, dx: .20, dz: .98, h0: 33, w: [4.4, 6.0, 9.5], n: 28 }, { x: -178.5, z: -420, dx: -.52, dz: .854, h0: 22, w: [.7, 1.2, 1.9], n: 6 }, { x: -221, z: -417, dx: .93, dz: .37, h0: 17, w: [.6, 1.0, 1.6], n: 6 }];
// le ruisseau du plateau : ses rangs, en mètres derrière la crête ; puis les pierres de ses rives [côté, recul, taille], les plus grosses là où il sourd
const RU = [10.4, 9.4, 8.4, 7.4, 6.4, 5.4, 4.5, 3.7, 3.0, 2.3, 1.7, 1.2, .8, .4, .1], RIVE = [[0, 10.4, 1.5], [-.7, 10, 1.3], [.8, 10, 1.4], [-1, 8.4, .8], [1, 8.2, .6], [-1, 7, .5], [1, 6.6, .9], [-1, 5.4, .9], [1, 5, .5], [-1, 3.8, .55], [1, 3.4, .7], [-1, 2.2, 1.1], [1, 1.9, 1.2], [-1.05, 1.0, .7], [1.05, .7, .6]];
// l'éboulis, dans le repère de la grande chute : de côté, hauteur, en avant, tailles, tour
const PORTE = 6, BLOCS = [[-1.5, 4.2, 1.5, 6.6, 7.6, 5.0, .3], [6.8, 2.6, 1.8, 5.2, 6.4, 4.6, 1.9], [-8.6, 2.4, 1.6, 5.4, 5.6, 4.8, 4.1], [2.6, .6, 6.2, 4.2, 4.2, 3.2, 2.7], [-5.4, .4, 6.0, 3.8, 3.4, 3.4, 5.2], [9.4, .2, 6.0, 3.4, 3.2, 3.0, .8], [-6.4, .5, 9.0, 2.9, 3.0, 2.4, 4.4], [5.4, .3, 9.4, 3.1, 2.6, 2.3, 5.0], [-13.6, 1.2, 3.4, 4.6, 6.4, 4.2, 3.3], [14.2, 1.0, 2.6, 4.4, 5.6, 4.0, 1.2], [-1.4, -.4, 9.6, 2.3, 1.7, 1.9, 1.1], [6.2, -.5, 10.0, 1.9, 1.6, 1.6, 3.9], [-9.4, -.4, 9.4, 2.4, 2.1, 2.2, .5], [-16.0, -.2, 9.6, 2.6, 2.4, 2.4, 2.2], [15.8, -.1, 8.6, 2.7, 2.7, 2.4, 4.8], [2.6, -.5, 14.4, 1.2, 1.0, 1.1, 2.0], [-7.0, -.5, 15.2, 1.4, 1.2, 1.2, 3.0], [12.2, -.4, 14.2, 1.8, 1.7, 1.6, 5.6], [-15.0, -.3, 16.2, 1.9, 1.7, 1.7, .9]];

export function creerCascade(sc, M, relief) {
  const F = CHUTES[0], lx = F.dz, lz = -F.dx, mo = matRoche(0), G = [3, 11, 29].map(k => geoRoche(1200 + k * 7, 3)), P2 = [5, 17, 23].map(k => geoRoche(1300 + k * 7, 2)), semer = (g, l) => { if (!l.length) return; const m = new THREE.InstancedMesh(g, mo, l.length); l.forEach((q, k) => m.setMatrixAt(k, q)); m.userData.semis = false; m.computeBoundingSphere(); sc.add(m); }, blocs = BLOCS.map(([u, h, v, a, b, c, t], i) => { const m = new THREE.Mesh(G[i % 3], mo); m.position.set(F.x + lx * u + F.dx * v, NIVEAU + h, F.z + lz * u + F.dz * v); m.scale.set(a, b, c); m.rotation.y = t; m.updateMatrixWorld(); return m; }); G.forEach((g, i) => semer(g, blocs.filter((_, k) => k % 3 === i).map(m => m.matrix.clone())));
  { let s = 8123; const A = () => (s = (s * 16807) % 2147483647) / 2147483647, L = [[], [], []], O = new THREE.Object3D(); for (let i = 0; i < 150; i++) { const x = -238 + A() * 92, z = -354 - A() * 74, h = relief(x, z), q = A(), t = .35 + q * q * 1.9; if (h < -.9 || h > 13 || paroi_(x, z) < 1.5 || h > 3 && A() < .55) continue; O.position.set(x, h + t * .08, z); O.rotation.set(A() * .5, A() * 6.3, A() * .5); O.scale.set(t * (.8 + A() * .5), t * (.7 + A() * .6), t); O.updateMatrix(); L[i % 3].push(O.matrix.clone()); } L.forEach((l, i) => semer(P2[i], l)); }
  // la roche telle qu'elle est dessinée : on la touche du doigt, de l'aval vers l'amont
  const murs = M.falaises.filter(f => { const s = f.geometry.boundingSphere; return Math.hypot(s.center.x + 200, s.center.z + 428) < s.radius + 24; }), R = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3(), P = [], K = [], Q = [], I = [], J = [];
  const taille = k => blocs.forEach((m, i) => { m.scale.set(...BLOCS[i].slice(3, 6)).multiplyScalar(k); m.updateMatrix(); m.updateMatrixWorld(true); }); taille(1.12); // l'eau coule sur des rochers un peu plus gros que ceux que l'on voit : aucun ne la perce
  for (const [ic, c] of CHUTES.entries()) {
    const cx = c.dz, cz = -c.dx, H = []; for (let h = c.h0; h > 15; h -= .6) H.push(h); for (let h = 15; h > NIVEAU - .5; h -= .42) H.push(h); const la = h => h > 15 ? mel(c.w[1], c.w[0], (h - 15) / (c.h0 - 15)) : mel(c.w[2], c.w[1], h / 15), N = c.n, nt = ic ? 0 : RU.length, m = nt + H.length, V = new Float32Array((N + 1) * m), Y = new Float32Array((N + 1) * m), LA = j => j < nt ? mel(c.w[0], 1.7, lisse(RU[j], 1.5, 9)) : la(H[j - nt]); d.set(-c.dx, 0, -c.dz);
    for (let i = 0; i <= N; i++) { const u = (i / N * 2 - 1) * 1.35; let v = -99, vy = 1, ph = c.h0; for (let j = nt; j < m; j++) { const h = Y[i * m + j] = H[j - nt], X = c.x + cx * u * la(h), Z = c.z + cz * u * la(h), D0 = ic ? 11 : 26; o.set(X + c.dx * D0, h, Z + c.dz * D0); R.set(o, d); R.far = 90; const sur = ic ? murs : [...murs, ...blocs.slice(0, PORTE)]; let r = v; for (const b of h > 15 ? [0] : [0, .5, 1]) { o.y = h - b; const t = R.intersectObjects(sur, false)[0]; if (t) r = Math.max(r, D0 - t.distance + (h > 15 ? .60 : .40)); } const dh = ph - h, dt = dh / vy; ph = h; vy = Math.min(26, vy + 7 * dt); let l = v < -90 ? r : v + 1.1 * dt; if (r >= l) { l = r; vy = Math.max(1.6, vy * .55); } v = l; V[i * m + j] = v; } }
    // d'une colonne à l'autre, la nappe ne se déchire pas
    for (let k = 0; k < 2; k++) { const W = V.slice(); for (let i = 0; i <= N; i++) for (let j = nt; j < m; j++) { const a = W[Math.max(0, i - 1) * m + j], b = W[Math.min(N, i + 1) * m + j], q = W[i * m + j]; V[i * m + j] = Math.max(q, (a + b + 2 * q) / 4); } }
    // en haut, un ruisseau court sur le plateau et passe la crête : on le pose sur l'herbe, puis on lisse d'un bord à l'autre
    if (nt) { d.set(0, -1, 0); R.far = 60; for (let i = 0; i <= N; i++) { const u = (i / N * 2 - 1) * 1.35; let y = c.h0 + .2; for (let j = nt - 1; j >= 0; j--) { const v = V[i * m + nt] - .25 - RU[j], w = LA(j); o.set(c.x + cx * u * w + c.dx * v, 60, c.z + cz * u * w + c.dz * v); R.set(o, d); const t = R.intersectObjects(murs, false)[0]; y = Math.max(y, t ? t.point.y + .16 : y); V[i * m + j] = v; Y[i * m + j] = y; } const k = RU.findIndex(q => q < 1.5), yl = Y[i * m + k]; for (let j = k; j < nt; j++) Y[i * m + j] = yl + .04 - .11 * (RU[k] - RU[j]) ** 2; }
      for (let k = 0; k < 3; k++) { const W = Y.slice(); for (let i = 0; i <= N; i++) for (let j = 0; j < nt; j++) Y[i * m + j] = Math.max(W[i * m + j], (W[Math.max(0, i - 1) * m + j] + W[Math.min(N, i + 1) * m + j] + 2 * W[i * m + j]) / 4); }
      const L = [[], [], []], O = new THREE.Object3D(), A = k => Math.abs(Math.sin(k * 127.1) * 43758.5) % 1; RIVE.forEach(([e, r, t], k) => { const j = RU.reduce((a, q, i) => Math.abs(q - r) < Math.abs(RU[a] - r) ? i : a, 0), i = e < 0 ? 0 : e > 0 ? N : N / 2, w = LA(j), u = e * 1.12, v = V[i * m + j]; O.position.set(c.x + cx * u * w + c.dx * v, Y[i * m + j] - .16 + t * .12, c.z + cz * u * w + c.dz * v); O.rotation.set(A(k) * .5, A(k + 9) * 6.3, A(k + 5) * .5); O.scale.set(t * (.9 + A(k + 3) * .5), t * (.65 + A(k + 7) * .35), t); O.updateMatrix(); L[k % 3].push(O.matrix.clone()); }); L.forEach((l, i) => semer(P2[i], l)); }
    // l'heure : depuis combien de temps cette eau a quitté le haut, et depuis combien de temps elle s'est brisée ; d'une colonne à l'autre, elle varie peu
    const T = new Float32Array((N + 1) * m), B = new Float32Array((N + 1) * m); for (let i = 0; i <= N; i++) { for (let j = 0; j < nt; j++) { T[i * m + j] = -(RU[j] + .25) / 2.4; B[i * m + j] = .3; } let vy = 3, t = 0, b = .4; for (let j = nt + 1; j < m; j++) { const dh = H[j - nt - 1] - H[j - nt], dv = Math.max(0, V[i * m + j] - V[i * m + j - 1]), l = Math.hypot(dh, dv), ch = Math.min(1, Math.max(0, dv / dh - .5)); vy = Math.min(22, Math.sqrt(vy * vy + 2 * 7 * dh * .7)) * (1 - .5 * ch); vy = Math.max(3, vy); const dt = l / vy; t += dt; b = Math.max(.25, (b + dt) * (1 - .7 * ch)); T[i * m + j] = t; B[i * m + j] = b; } }
    for (const A of [T, B]) for (let k = 0; k < 14; k++) { const W = A.slice(); for (let i = 0; i <= N; i++) for (let j = 0; j < m; j++) A[i * m + j] = (W[Math.max(0, i - 1) * m + j] + W[Math.min(N, i + 1) * m + j] + 2 * W[i * m + j]) / 4; }
    for (const e of ic ? [0] : [0, 1]) { const b0 = P.length / 3, j0 = e ? nt : 0, fin = (e ? nt + H.findIndex(h => h < 11) : m) - j0; for (let i = 0; i <= N; i++) { const u = (i / N * 2 - 1) * 1.35; let ch = 0; for (let k = 0; k < fin; k++) { const j = j0 + k, h = Y[i * m + j], bas = c.h0 - h, v = V[i * m + j] + e * lisse(bas, 1, 6) * (.7 + .5 * Math.sin(i * 1.7) * Math.sin(h * .11 + i)), w = LA(j); let ra = 1; if (j) { const dv = V[i * m + j] - V[i * m + j - 1], dh = Y[i * m + j - 1] - h, l = Math.hypot(dv, dh); ra = Math.max(0, dh) / l; if (j > nt) ch = Math.max(ch * Math.exp(-dh * .55), Math.min(1, Math.max(0, dv / dh - (h > 15 ? 1.4 : .9)) * .8)); } else ra = 0;
      const fo = e ? lisse(bas, 1.5, 7) : j < nt ? lisse(RU[j], 10.4, 8.6) : ic ? lisse(bas, 0, 1.6) : 1; P.push(c.x + cx * u * w + c.dx * v, h, c.z + cz * u * w + c.dz * v); K.push(u, T[i * m + j] - e * .15, w, e + ic * 2 + .4 * (1 - fo)); Q.push(ch, ra, B[i * m + j]); if (!ic && !e && Math.abs(u) < 1 && ch > .5 && h < 15 && i % 2 === 0) J.push([P.at(-3), h, P.at(-1), ch]); if (i && k) { const a = b0 + (i - 1) * fin + k - 1, b = a + fin; I.push(a, a + 1, b, b, a + 1, b + 1); } } } }
    const n = Math.round(N / 2); c.pied = [c.x + c.dx * V[n * m + m - 2], c.z + c.dz * V[n * m + m - 2]];
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I); g.computeBoundingSphere(); const e = new THREE.Mesh(g, matiere()); e.renderOrder = 3; e.matrixAutoUpdate = false; sc.add(e);
  return M.cascade = { e, blocs, jets: J, pieds: CHUTES.map(c => [...c.pied, c.w[2], c.dx, c.dz]) };
}

const matiere = () => { const s = { uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: temps, uBr: uni.bruit, uNu: uni.nuit, uDo: uni.dore, uNa: NAPPE } }; masquer(s); return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: s.uniforms, vertexShader: `attribute vec4 aK; attribute vec3 aQ; varying vec4 vK; varying vec3 vQ, vW;
#include <fog_pars_vertex>
void main(){ vK = aK; vQ = aQ; vW = position; vec4 mvPosition = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mvPosition;
#include <fog_vertex>
}`, fragmentShader: `varying vec4 vK; varying vec3 vQ, vW; uniform float uNu, uDo; ${NUAGE}${MASQUE}${NAPPE_}
#include <fog_pars_fragment>
void main(){
  float u = vK.x, x = u*vK.z, s = uT-vK.y, id = floor(vK.w+.5), e = mod(id, 2.), k = id*.37, ch = vQ.x, plat = 1.-smoothstep(.25,.75,vQ.y), bas = smoothstep(15.,2.,vW.y), petit = step(1.5,id), fo = 1.-clamp((vK.w-id)*2.5,0.,1.), g = mix(4.2, 1.5, petit), h = sqrt(g);
  // la même eau que les petites chutes, mais grande : les cordes sont plus larges et tombent plus lentement. Des paquets partent d'en haut et gardent leur forme jusqu'au bassin
  float b0 = texture2D(uBr, vec2(x*.021+k, s*.055)).g, p = texture2D(uBr, vec2(x*.060+k+b0*.12, s*.19)).g, ag = clamp(vQ.z/h, .18, .95);
  vec3 q = eau2(x/g+k*3.+(b0-.5)*.5, s/h, ag), f = eau2(x/(g*.36)+k, s/(h*.62), .45+.3*ag); float bord = abs(u)+(p-.5)*.95+(b0-.5)*.6-.10*bas, corps = smoothstep(1.08,.42,bord)*fo;
  float d = q.x*.75+q.y*.45+f.x*.42+f.y*.35, paq = smoothstep(.34,.66,p); d = max(0., d*mix(.45,1.5,paq)-.30*(1.-.7*bas)-(.25+1.8*smoothstep(26.,11.,vW.y))*e+ch*.9*(.4+q.x*.4))*corps; if(petit > .5) d = max(0., q.x+q.y*.8-.2)*smoothstep(1.1,.3,abs(u)+(p-.5)*.6)*fo;
  float a = max(1.-exp(-d*1.25), corps*.34*(1.-e)*(1.-petit)), bl = 1.-exp(-d*.95);
  vec3 c = mix(vec3(.17,.27,.28), vec3(.80,.89,.92), bl); c = mix(c, mix(vec3(.10,.22,.22), vec3(.84,.92,.92), smoothstep(.5,1.6,d)), plat*(1.-ch)*.8);
  float jour = .56+.44*smoothstep(12.,30.,vW.y)+.20*q.z+.14*f.z+.10*smoothstep(1.,2.4,d); c *= jour*mix(1.,nuage(vW.xz),.5); c = mix(c, c*vec3(1.05,.90,.74), uDo*.5); c *= mix(vec3(1.), vec3(.30,.41,.54), uNu);
  // la pierre mouillée, de part et d'autre
  float mo = fo*(1.-e)*smoothstep(1.34,.92,abs(u)+(b0-.5)*.5)*.52; vec3 so = vec3(.055,.052,.044)*(1.-.85*uNu); float al = a+mo*(1.-a); c = mix(so, c, a/max(al,.001)); al *= 1.-masque(vW); if(al < .012) discard; gl_FragColor = vec4(c, al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
${SOMMETS(2)}
}` }); };
