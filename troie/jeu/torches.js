// Les torches : à la nuit tombée, deux ou trois hommes de chaque troupe rangent leur arme et lèvent une torche. Les voisins marchent dans sa lumière.
// Chacune tient dans la main, là où l'os la porte ; elle reste debout même quand le bras court ou frappe. Si le porteur tombe, un autre homme prend le relais.
import * as THREE from '../lib/three.module.min.js';
import { uni } from './nature.js';
import { temps } from './troupes.js';
import { Os } from './chutes.js';
import { CARTE } from './lueurs.js';

const { X0, Z0, LX, LZ, NX, NZ } = CARTE, NB = 240, LONG = .56, L12 = 35 * 12, ARME = 22 * 12, dh = THREE.DataUtils.fromHalfFloat, borne = (v, a, b) => v < a ? a : v > b ? b : v, mel = (a, b, t) => a + (b - a) * t;
export const PORTENT = new Set(['hoplite', 'myrmidon', 'garde', 'dardanien', 'cavalier', 'amazone', 'archer', 'archerTroyen']);
const V = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), B = new Float64Array(12);
const dyn = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
// à quel degré d'obscurité cette troupe allume les siennes : toutes ne s'allument pas d'un coup
const soir = b => .26 + .16 * ((b.id * .618) % 1);

// un manche de bois, un cercle de bronze, une tête d'étoupe noircie de poix qui rougeoie quand elle brûle
function tailler() {
  const P = [], N = [], C = [], I = [], n = 7; const tronc = (R, c) => { const o = P.length / 3; R.forEach(([y, r, k = c]) => { for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; P.push(Math.cos(a) * r, y, Math.sin(a) * r); N.push(Math.cos(a), 0, Math.sin(a)); C.push(...k); } }); for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const p = o + j * (n + 1) + i; I.push(p, p + n + 1, p + 1, p + 1, p + n + 1, p + n + 2); } };
  tronc([[-.17, .004], [-.17, .017], [.50, .023]], [.16, .095, .05]); tronc([[.47, .024], [.48, .036], [.51, .038], [.52, .026]], [.52, .36, .15]); tronc([[.50, .026], [.535, .045, [.06, .045, .035]], [.60, .053, [.09, .05, .03]], [.665, .047, [.16, .06, .03]], [.70, .030, [.22, .08, .03]], [.715, .003, [.22, .08, .03]]], [.05, .04, .035]);
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I); return G;
}

// un homme est dessiné ici, dans cette pose : V, sa main ; D, où pointe ce qu'elle tient. On le redresse vers (u, 1, w), sauf une part k ; chu : il lâche tout
export function saisir(rg, x, y, z, cap, tang, roul, ec, f0, f1, mx, u, w, k, chu) {
  const T = Os[rg].D; B.fill(0); for (const [f, p] of mx < .995 ? [[f0, 1 - mx], [f1, mx]] : [[f1, 1]]) { const i = Math.floor(f), q = f - i, o = i * L12 + ARME; for (let k = 2; k < 12; k += k % 4 === 2 ? 1 : 3) B[k] += p * (q < .001 ? dh(T[o + k]) : mel(dh(T[o + k]), dh(T[o + L12 + k]), q)); }
  D.set(mel(u, B[2], k), mel(1, B[6], k), mel(w, B[10], k)).normalize(); if (chu) D.lerp(S.set(B[2], B[6], B[10]), chu).normalize(); Q.setFromEuler(E.set(tang, cap, roul, 'YXZ')); D.applyQuaternion(Q); V.set(B[3], B[7], B[11]).multiplyScalar(ec).applyQuaternion(Q); V.x += x; V.y += y; V.z += z; return [V, D];
}
// la même chose de la main gauche, qui tient aussi le bouclier : la hampe passe entre l'homme et son bouclier, sans toucher ni l'un ni l'autre. Par terre (k), elle tombe vers l'extérieur
const osDe = (T, b, f0, f1, mx, o) => { o.fill(0); for (const [f, p] of mx < .995 ? [[f0, 1 - mx], [f1, mx]] : [[f1, 1]]) { const i = Math.floor(f), q = f - i, c = (i * 35 + b) * 12; for (let k = 0; k < 12; k++) o[k] += p * (q < .001 ? dh(T[c + k]) : mel(dh(T[c + k]), dh(T[c + L12 + k]), q)); } return o; }, B2 = new Float64Array(12);
export function saisirGauche(rg, x, y, z, cap, tang, roul, ec, f0, f1, mx, u, w, k) {
  const { D: T, r } = Os[rg], m = osDe(T, 9, f0, f1, mx, B), e = osDe(T, 23, f0, f1, mx, B2), [a, b, c] = r[9], X = a + .09; V.set(m[0] * X + m[1] * b + m[2] * c + m[3], m[4] * X + m[5] * b + m[6] * c + m[7], m[8] * X + m[9] * b + m[10] * c + m[11]);
  S.set(e[2], e[6], e[10]).normalize(); const d = (e[3] - V.x) * S.x + (e[7] - V.y) * S.y + (e[11] - V.z) * S.z; if (d < .08) V.addScaledVector(S, d - .08); D.set(u, 1, w).normalize(); const p = D.dot(S); if (Math.abs(p) > .16) D.addScaledVector(S, -(p - Math.sign(p) * .16)).normalize();
  if (k) D.set(mel(D.x, 1, k), mel(D.y, .05, k), mel(D.z, .4, k)).normalize(); Q.setFromEuler(E.set(tang, cap, roul, 'YXZ')); D.applyQuaternion(Q); V.multiplyScalar(ec).applyQuaternion(Q); V.x += x; V.y += y; V.z += z; return [V, D];
}
// sa propre course, lissée, dans t.u et t.w : ce qu'il tient flotte ou brûle derrière lui
export function courir(t, X, Z) { const h = temps.value, dt = h - t.t; if (dt > 0) { if (dt < .3) { const k = Math.min(1, dt * 7); let u = (X - t.x) / dt, w = (Z - t.z) / dt; const l = Math.hypot(u, w); if (l > 15) { u *= 15 / l; w *= 15 / l; } t.u += (u - t.u) * k; t.w += (w - t.w) * k; } else t.u = t.w = 0; t.t = h; t.x = X; t.z = Z; } }

export class Torches {
  constructor(sc, lueurs, fx) {
    this.lu = lueurs; this.fx = fx; this.L = []; this.n = this.nf = this.t0 = 0; this.tour = 0; this.F = new Float32Array(NB * 8);
    const G = tailler(); this.vif = dyn(NB, 1); G.setAttribute('iVif', this.vif); const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, metalness: .1 });
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float iVif; varying float vVif;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvVif = iVif*smoothstep(.55, .70, position.y);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vVif;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.50, .085, .010)*vVif;'); };
    m.customProgramCacheKey = () => 'torche'; this.mesh = new THREE.InstancedMesh(G, m, NB); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.count = 0; sc.add(this.mesh);
    // leur lumière s'ajoute à la carte des lueurs : la carte graphique recopie celle des feux fixes, puis y pose une tache par torche, à chaque image
    this.rt = new THREE.WebGLRenderTarget(NX, NZ, { depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }); this.sc = new THREE.Scene(); this.cam = new THREE.Camera(); const opt = { depthTest: false, depthWrite: false };
    const plein = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...opt, blending: THREE.NoBlending, uniforms: { u: { value: lueurs.t } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D u; void main(){ gl_FragColor = texelFetch(u, ivec2(gl_FragCoord.xy), 0); }' }));
    const T = new THREE.InstancedBufferGeometry(); T.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); T.setIndex([0, 1, 2, 0, 2, 3]); this.a = dyn(NB, 4); T.setAttribute('aT', this.a); T.instanceCount = 0; this.G = T;
    const taches = new THREE.Mesh(T, new THREE.ShaderMaterial({ ...opt, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uT: temps }, vertexShader: `attribute vec4 aT; uniform float uT; varying vec2 vP, vM; flat varying vec2 vI; const float R = 11.;
void main(){ vP = position.xy*R; vM = aT.xy+vP; float h = aT.x*1.7+aT.y*.9; vI = vec2(aT.w*(.86+.09*sin(uT*8.7+h)+.06*sin(uT*21.+h*2.3)+.07*sin(uT*3.1+h*.7)), (aT.z+4.)*5.3/255.); gl_Position = vec4((vM-vec2(${X0}.,${Z0}.))/vec2(${LX}.,${LZ}.)*2.-1., 0., 1.); }`,
      fragmentShader: `varying vec2 vP, vM; flat varying vec2 vI; void main(){ float r = dot(vP, vP); if(r > 121.) discard; float v = vI.x*(1./(1.+r/7.8)-1./(1.+121./7.8)); vec2 c = vM-vec2(${X0}.,${Z0}.); gl_FragColor = vec4(1., vI.y, .5+.25*sin(c.x*.021)+.25*sin(c.y*.017), 1.-exp(-1.1*v)); }` }));
    plein.frustumCulled = taches.frustumCulled = false; taches.renderOrder = 1; this.sc.add(plein, taches);
  }
  // combien de torches pour une troupe
  static nombre(b) { const n = b.membres.length, T = b.T; return b.civ || b.cache || T.hero || T.geant || T.creature || T.char || !PORTENT.has(T.geo) ? 0 : n > 15 ? 3 : n > 6 ? 2 : n > 2 ? 1 : 0; }
  // la place où l'on aimerait la torche n° s sur n : réparties dans les rangs, jamais côte à côte
  static place(b, s, n) { const N = b.membres.length, w = b.cav ? N > 9 ? 5 : 4 : b.col, r = Math.ceil(N / w) - 1; return [(s + .5) / n * w - .5, n < 2 ? 0 : s % 2 ? 0 : r, w]; }
  choisir(jeu, dt) {
    if (jeu !== this.jeu) { this.jeu = jeu; for (const a of this.L) a.torche = null; this.L = []; } const nuit = jeu.demo ? 0 : uni.nuit.value;
    if (nuit > .26 && this.tour++ % 12 === 0) for (const b of jeu.bats) { if (nuit < soir(b)) continue; const n = Torches.nombre(b); for (let s = 0; s < n; s++) { const p = b.torches?.[s]; if (p && p.etat !== 'mort' && p.bat === b && p.torche) continue; const [i, r, w] = Torches.place(b, s, n); let q = null, k = 1e9; for (const a of b.membres) { if (a.torche || a.enseigne || a.etat === 'mort' || a.rag) continue; const e = Math.hypot(a.i % w - i, (a.i / w | 0) - r); if (e < k) { k = e; q = a; } } if (q) { (b.torches ??= [])[s] = q; q.torche = { v: 0, k: 0, t: -1, x: 0, z: 0, u: 0, w: 0 }; this.L.push(q); } } }
    let n = 0; for (const a of this.L) { const t = a.torche, mort = a.etat === 'mort', on = !mort && a.pv > 0 && nuit > soir(a.bat) - .03 && !jeu.demo; t.v = borne(t.v + dt * (on ? 1.1 : -1.3), 0, 1); t.k = borne(t.k + dt * (mort || a.rag ? 5 : -4), 0, 1); if (!on && !t.v) { if (!mort) a.torche = null; continue; } this.L[n++] = a; } this.L.length = n;
  }
  // un homme vient d'être dessiné ici, dans cette pose : où est sa main, et où pointe ce qu'elle tient ?
  porter(a, rg, x, y, z, cap, tang, roul, ec, f0, f1, mx, m) {
    if (this.n >= NB) return; const t = a.torche; saisir(rg, x, y, z, cap, tang, roul, ec, f0, f1, mx, a.T.cheval ? -.48 : -.30, .38, .16, t.k); // debout, un peu en avant et vers l'extérieur ; par terre, elle suit la main
    const n = this.n; if (m < 16000) { M.compose(V, Q.setFromUnitVectors(Y, D), S.setScalar(ec)); this.mesh.setMatrixAt(this.nf, M); this.vif.setX(this.nf++, t.v); } if (t.v < .02) return;
    const X = V.x + D.x * LONG * ec, Z = V.z + D.z * LONG * ec; courir(t, X, Z);
    const F = this.F, o = n * 8; F[o] = X; F[o + 1] = V.y + D.y * LONG * ec; F[o + 2] = Z; F[o + 3] = ec * t.v; F[o + 4] = (a.id * .618) % 1; F[o + 5] = t.u; F[o + 6] = t.w; F[o + 7] = m; this.n++;
  }
  // un feu sans porteur : l'autel que le vainqueur vient d'allumer
  brasier(d, cx, cy, cz) { if (this.n >= NB) return; const o = this.n++ * 8, F = this.F; F[o] = d.x; F[o + 1] = d.y; F[o + 2] = d.z; F[o + 3] = 1.42 * d.flamme; F[o + 4] = .37; F[o + 5] = F[o + 6] = 0; F[o + 7] = (d.x - cx) ** 2 + (d.y - cy) ** 2 + (d.z - cz) ** 2; }
  vider() { this.n = this.nf = 0; }
  // tous les hommes sont dessinés : on envoie les flammes et la lumière
  finir(r, dt) {
    const { n, F, lu, a } = this, fl = lu.fl; this.mesh.count = this.nf; this.mesh.visible = this.nf > 0; if (this.nf) { this.mesh.instanceMatrix.needsUpdate = true; this.vif.needsUpdate = true; }
    if (!n && !this.avant) return; this.avant = n; fl.lots[0].n = lu.ns; lu.portees = []; if (!n) { lu.U.uLu.value = lu.t; fl.envoyer(); return; }
    for (let i = 0; i < n; i++) { const o = i * 8, x = F[o], y = F[o + 1], z = F[o + 2], v = F[o + 3]; fl.mettre(x, y - .04, z, .34 * v, 0, F[o + 4], Math.min(1, v), F[o + 5], F[o + 6]); a.setXYZW(i, x, z, y, .62 * Math.min(1.2, v)); if (F[o + 7] < 1600 && lu.portees.length < 10) lu.portees.push([x, z, .07, 24]); }
    fl.envoyer(); a.needsUpdate = true; this.G.instanceCount = n; { const i = (Math.random() * n | 0) * 8; if (F[i + 7] < 3000 && Math.random() < dt * Math.min(9, n * .5)) this.fx.braise(F[i], F[i + 1], F[i + 2], .3); }
    const c = r.getRenderTarget(), au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.render(this.sc, this.cam); r.setRenderTarget(c); r.shadowMap.autoUpdate = au; lu.U.uLu.value = this.rt.texture;
  }
}
