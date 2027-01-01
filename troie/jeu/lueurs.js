// La nuit, les feux éclairent vraiment : une petite carte de lueurs vue du ciel, lue par tous les matériaux du jeu. Un incendie, lui, éclaire aussi en plein jour. Et où poser les flammes (flammes.js).
import * as THREE from '../lib/three.module.min.js';
import { uni } from './nature.js';
import { Flammes } from './flammes.js';
import { temps } from './troupes.js';
import { hauteur, TROIE } from './monde.js';
import { braises, PLANS, maille } from './bati.js';
import { foyers, allumes } from './foyers.js';
import { brume } from './brume.js';

const X0 = -110, Z0 = -228, LX = 220, LZ = 504, NX = 220, NZ = 504, POR = 15; export const CARTE = { X0, Z0, LX, LZ, NX, NZ };
export class Lueurs {
  constructor(sc, uE, NB) {
    this.f = new Float32Array(NX * NZ * 4); this.d = new Uint8Array(NX * NZ * 4); this.t = new THREE.DataTexture(this.d, NX, NZ, THREE.RGBAFormat); this.t.magFilter = this.t.minFilter = THREE.LinearFilter; this.U = { uLu: { value: this.t }, uLn: uni.nuit, uLt: temps, uLj: { value: 0 } }; this.n = 0;
    this.fl = new Flammes(sc, uE, NB); this.n0 = this.nb = this.ns = 0; this.fixes = []; this.vifs = []; this.cite = []; this.decor = [];
  }
  // là où rien ne brûle, la carte garde la hauteur du sol et une pulsation qui change lentement d'un lieu à l'autre : les torches s'y ajoutent (torches.js)
  static onde(k) { return 255 * (.5 + .25 * Math.sin((k % NX) * .021) + .25 * Math.sin(k / NX * .017)); }
  // feux : [x, y, z, taille, force, incendie]
  poser(L) {
    const { f, d } = this; f.fill(0); Lueurs.sol ??= Uint8Array.from({ length: NX * NZ }, (_, k) => Math.max(0, Math.min(255, (hauteur(X0 + (k % NX + .5) * LX / NX, Z0 + (Math.floor(k / NX) + .5) * LZ / NZ) + 6) * 5.3))); L.forEach(([x, y, z, , q, jour]) => { if (!q) return; const i0 = Math.floor((x - X0) / LX * NX), j0 = Math.floor((z - Z0) / LZ * NZ), r = Math.ceil(POR); for (let j = Math.max(0, j0 - r); j <= Math.min(NZ - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(NX - 1, i0 + r); i++) { const c = Math.hypot((i + .5) / NX * LX + X0 - x, (j + .5) / NZ * LZ + Z0 - z), v = q * Math.max(0, 1 / (1 + (c / 4) ** 2) - 1 / (1 + (POR / 4) ** 2)), k = (j * NX + i) * 4; f[k] += v; f[k + 1] += v * y; f[k + 2] += v * ((x * 7.31 + z * 3.77) % 1 + 1) % 1; if (jour) f[k + 3] += v; } });
    for (let k = 0; k < NX * NZ; k++) { const o = k * 4, v = f[o]; d[o] = 255 * (1 - Math.exp(-v * 1.1)); d[o + 1] = v ? Math.max(0, Math.min(255, (f[o + 1] / v + 4) * 5.3)) : Lueurs.sol[k]; d[o + 2] = v ? 255 * f[o + 2] / v : Lueurs.onde(k); d[o + 3] = 255 * (1 - Math.exp(-f[o + 3] * 1.1)); }
    this.t.needsUpdate = true; this.fl.vider(); this.fixes = []; for (const [x, y, z, t] of L) if (t && this.fl.n < 160) { this.fl.mettre(x, y - (t > 1.5 ? .34 : .12) * t, z, t * 1.15, 0, -1, -Lueurs.soir(x, z)); this.fl.semer(x, y, z, t * .3, t > 1.5 ? 12 : 2); this.fixes.push(t > 1.5 ? [x, z, .55, 80] : [x, z, .16 + .10 * t, 26]); } this.fl.fixer(); this.fl.envoyer(); this.n0 = this.ns = this.fl.n;
  }
  // les vasques et les autels des bâtiments : leur feu est noté dans leur forme (bati.js). M : une chose posée dans le monde
  static feuxDe(o, L = []) { const F = o?.geometry?.userData.feux; if (F && o.visible) { o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements, k = Math.hypot(e[0], e[1], e[2]); for (const [x, y, z, t, l = 1] of F) L.push([e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14], Math.min(2.4, t * k), Math.min(1.5, .5 + t * k * .6) * l]); } return L; }
  // deux feux au même endroit n'en font qu'un : on garde le plus grand
  static sansDouble(L) { const V = new Map(), O = []; for (const f of L) { const i = Math.round(f[0]), j = Math.round(f[2]); let k = -1; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) k = Math.max(k, V.get((i + a) * 4096 + j + b) ?? -1); if (k >= 0) { if (f[3] > O[k][3] * 1.2) O[k] = f; continue; } V.set(i * 4096 + j, O.length); O.push(f); } return O; }
  // vasques, autels et feux de camp ne brûlent que la nuit. On les allume l'un après l'autre : à quel degré d'obscurité vient le tour de celui-ci
  static soir(x, z) { const h = Math.sin(x * 7.13 + z * 3.31) * 437.5; return .28 + .22 * (h - Math.floor(h)); }
  // les feux du décor, de la cité et des camps que l'on a vus (une flamme se verrait à travers le noir) ; ne change que si l'un d'eux s'allume ou s'éteint
  recenser(jeu) {
    const nuit = uni.nuit.value, F = []; let n = 0; if (nuit > .28) {
      const L = [...this.decor]; for (const b of jeu.batis || []) if (b.pret && !b.mort && !b.trace && b.mesh?.visible && b.mesh.geometry?.userData.feux) Lueurs.feuxDe(b.mesh, L); if (jeu.M.bivouac) Lueurs.feuxDe(jeu.M.bivouac, L);
      for (const f of Lueurs.sansDouble(L)) if (nuit > Lueurs.soir(f[0], f[2]) && brume.vu(f[0], f[2])) { F.push(f); n += f[0] * .7 + f[1] * .13 + f[2] * .01 + f[3]; }
    } if (n !== this.nR) { this.nR = n; this.cite = F; } return n;
  }
  // la nuit du sac de Troie : ses maisons sont cousues en une seule pièce, on refait la forme de celle qui brûle pour savoir où sont ses fenêtres et son toit. Le palais s'embrase à mesure qu'il cède
  troie(jeu, M, dt) {
    braises.value = Math.max(0, braises.value - dt * .2); const I = jeu.incendies || [], T = jeu.acte === 6 && jeu.tourN; if (!I.length && !T) return jeu.brasiers || []; const L = [...(jeu.brasiers || [])];
    for (const m of I) { const [x, y, z, i, ry, k] = m, b = m.feu ??= (() => { const e = maille(PLANS.maison(undefined, i), x, y, z, ry); e.scale.setScalar(k); return { x, z, r: 4.2, h: 6.4, feu: .15, mesh: e }; })(); b.feu = Math.min(.95, b.feu + dt * .05); L.push(b); }
    if (T && M.palais && T.pv < T.max * .85) { const b = M.palaisFeu ??= { x: TROIE.palais[0], z: TROIE.palais[1], r: 11, h: 22, feu: 0, mesh: M.palais }; b.feu = Math.min(1, 1.1 - T.pv / T.max); L.push(b); } return L;
  }
  // ce qu'un bâtiment en feu jette de lumière autour de lui
  static eclats(b) { const q = .5 + 1.1 * b.feu, y = hauteur(b.x, b.z) + 2.6, r = b.r * .85; return [[b.x, y, b.z, 0, 1.6 * q, 1], ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([c, s]) => [b.x + c * r, y, b.z + s * r, 0, .9 * q, 1])]; }
  // les bâtiments en feu : des langues sortent des fenêtres et lèchent les murs, le toit s'embrase d'un seul tenant, et les braises partent dans le vent
  bruler(L, sols, A = [], V = [], J = []) {
    const F_ = this.fl, S = this.vifs = []; F_.vider(this.n0); if (L.length) braises.value = 1; this.U.uLj.value = L.length || sols.length || A.length ? 1 : 0;
    for (const b of L) {
      const F = foyers(b), m = allumes(b, F), k = (.55 + .45 * b.feu) * Math.min(2.4, .75 + b.r * .16), y0 = hauteur(b.x, b.z), H = Math.max(3, b.h || 5), nb = 1 + 2.4 * b.feu; let h = -1e9, X = 0, Z = 0, t = 0; for (let i = 0; i < m; i++) { const [x, y, z, sx, sz, f] = F[i], c = Math.min(1, (m - i) * .45) * k, v = (i * .618) % 1; X += x; Z += z; t++; h = Math.max(h, y);
        const e = .62 + .50 * Math.min(1, Math.max(0, (y - y0) / H)); // le feu monte : plus on est haut, plus il est grand
        if (f) F_.mettre(x + sx * .42, y - .55, z + sz * .42, c * (.70 + .30 * v)); else if (i % 3 === 1) F_.mettre(x, y - .10 * c, z, c * e * (1.05 + .75 * v)); else F_.mettre(x, y - .12 * c, z, c * e * (.95 + .60 * v), 1);
        F_.semer(x + sx * .4, y + .4 * c, z + sz * .4, c, nb); }
      if (t) { F_.rougir(X / t, h + .5, Z / t, b.r * (.9 + .9 * b.feu)); S.push([b.x, b.z, .35 + .65 * b.feu, 78]); }
    }
    for (const s of sols) { const k = Math.min(1, s.t * 3, (s.T - s.t) * 1.2), y = hauteur(s.x, s.z); for (let i = 0; i < 9; i++) { const a = i * 2.399, r = Math.sqrt(i / 9) * s.r; F_.mettre(s.x + Math.cos(a) * r, y - .05, s.z + Math.sin(a) * r, (i % 2 ? 1.75 : 1.45) * (1.15 - .4 * r / s.r) * k, 1 - i % 2); } F_.semer(s.x, y + .3, s.z, s.r * 1.5 * k, 18 * k); F_.rougir(s.x, y + 1, s.z, s.r * 1.7 * k); S.push([s.x, s.z, .6 * Math.max(0, k), 60]); }
    for (const a of A) { const k = a.feu * a.ech; for (let i = 0; i < 7; i++) { const w = i * 2.4 + a.x, q = i ? (1.0 + (i % 3) * .55) * a.ech : 0; F_.mettre(a.x + Math.cos(w) * q, a.y + (i ? .7 + i * .52 : 0) * a.ech, a.z + Math.sin(w) * q, k * (i ? 2.7 - i * .2 : 1.6) * (.85 + .3 * ((i * .618 + a.tein) % 1)), i % 3 === 0 ? 1 : 0); } F_.semer(a.x, a.y + 3 * a.ech, a.z, 2.4 * a.ech, 16 * a.feu); F_.rougir(a.x, a.y + 3 * a.ech, a.z, 6 * k); S.push([a.x, a.z, .55 * a.feu, 70]); }
    for (const v of V) F_.mettre(...v); J.forEach(([x, y, z, t], i) => F_.mettre(x, y, z, t, 0, i * .37 % 1));
    this.nb = F_.n - this.n0; this.ns = F_.n; F_.envoyer();
  }
  // ce que l'on entend d'ici : le crépitement des feux proches (v), le grondement des grands brasiers (g), et de quel côté (p)
  ecouter(son) {
    const O = this.ecoute ??= { v: 0, g: 0, p: 0 }, [u, w, h] = son.oreille; let v = 0, g = 0, p = 0; for (const E of [this.fixes, this.nb ? this.vifs : [], this.portees || []]) for (const [x, z, f, r] of E) { const d = Math.hypot(x - u, z - w) + h * .30; if (d >= r) continue; const k = f * (1 - d / r) ** 1.3, a = k * k; v += a; p += son.pan(x, z) * a; if (f > .5) g += a; }
    O.p = v ? p / v : 0; O.v = Math.min(1, Math.sqrt(v)); O.g = Math.min(1, Math.sqrt(g)); return O;
  }
  eclairer(o) { o.traverse(e => { for (const m of [e.material].flat()) if (m && (m.isMeshStandardMaterial || m.isMeshLambertMaterial) && !m.userData.lueur) { m.userData.lueur = true; const cle = m.customProgramCacheKey() + '|lueur', ob = m.onBeforeCompile, U = this.U; m.customProgramCacheKey = () => cle; m.onBeforeCompile = (s, r) => { ob.call(m, s, r); Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uLu; uniform float uLn, uLt, uLj;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
if (uLn > .02 || uLj > .5) { vec3 oF = cameraPosition - vViewPosition*mat3(viewMatrix); vec4 lF = texture2D(uLu, (oF.xz-vec2(${X0}.,${Z0}.))/vec2(${LX}.,${LZ}.)); float hF = (oF.y-lF.g*48.1+4.)/7.5; float oL = 1.; if(lF.r > .015){ vec2 eF = (oF.xz-vec2(${X0}.,${Z0}.))/vec2(${LX}.,${LZ}.); vec3 dF = vec3(textureLod(uLu, eF+vec2(${(1 / LX).toFixed(6)},0.), 0.).r-textureLod(uLu, eF-vec2(${(1 / LX).toFixed(6)},0.), 0.).r, 0., textureLod(uLu, eF+vec2(0.,${(1 / LZ).toFixed(6)}), 0.).r-textureLod(uLu, eF-vec2(0.,${(1 / LZ).toFixed(6)}), 0.).r)*7.; dF.y = .55; oL = .30+.95*max(0., dot(normalize(dF), normalize(normal*mat3(viewMatrix)))); } reflectedLight.directDiffuse += diffuseColor.rgb*mix(vec3(1.,.44,.13), vec3(1.10,.27,.045), min(1., lF.a*1.6))*((lF.r*lF.r*2.6+lF.r*.5)*(1.-.72*lF.a)*uLn+(lF.a*lF.a*.62+lF.a*.26)*(1.+.25*uLn))*exp(-hF*hF)*oL*(.84+.09*sin(uLt*9.3+lF.b*50.)+.06*sin(uLt*23.+lF.b*90.)+.10*sin(uLt*3.7+lF.b*31.)*sin(uLt*1.9+lF.b*17.)); }`); }; m.needsUpdate = true; } }); }
}
