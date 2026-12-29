// La nuit, les feux éclairent vraiment : une petite carte de lueurs vue du ciel, lue par tous les matériaux du jeu. Un incendie, lui, éclaire aussi en plein jour. Et où poser les flammes (flammes.js).
import * as THREE from '../lib/three.module.min.js';
import { uni } from './nature.js';
import { Flammes } from './flammes.js';
import { temps } from './troupes.js';
import { hauteur } from './monde.js';
import { braises } from './bati.js';
import { foyers, allumes } from './foyers.js';

const X0 = -110, Z0 = -228, LX = 220, LZ = 504, NX = 220, NZ = 504, POR = 15;
export class Lueurs {
  constructor(sc) {
    this.f = new Float32Array(NX * NZ * 4); this.d = new Uint8Array(NX * NZ * 4); this.t = new THREE.DataTexture(this.d, NX, NZ, THREE.RGBAFormat); this.t.magFilter = this.t.minFilter = THREE.LinearFilter; this.U = { uLu: { value: this.t }, uLn: uni.nuit, uLt: temps, uLj: { value: 0 } }; this.n = 0;
    this.fl = new Flammes(sc); this.n0 = this.nb = 0;
  }
  // feux : [x, y, z, taille, force, incendie]
  poser(L) {
    const { f, d } = this; f.fill(0); L.forEach(([x, y, z, , q, jour]) => { if (!q) return; const i0 = Math.floor((x - X0) / LX * NX), j0 = Math.floor((z - Z0) / LZ * NZ), r = Math.ceil(POR); for (let j = Math.max(0, j0 - r); j <= Math.min(NZ - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(NX - 1, i0 + r); i++) { const c = Math.hypot((i + .5) / NX * LX + X0 - x, (j + .5) / NZ * LZ + Z0 - z), v = q * Math.max(0, 1 / (1 + (c / 4) ** 2) - 1 / (1 + (POR / 4) ** 2)), k = (j * NX + i) * 4; f[k] += v; f[k + 1] += v * y; f[k + 2] += v * ((x * 7.31 + z * 3.77) % 1 + 1) % 1; if (jour) f[k + 3] += v; } });
    for (let k = 0; k < NX * NZ; k++) { const o = k * 4, v = f[o]; d[o] = 255 * (1 - Math.exp(-v * 1.1)); d[o + 1] = v ? Math.max(0, Math.min(255, (f[o + 1] / v + 4) * 5.3)) : 0; d[o + 2] = v ? 255 * f[o + 2] / v : 0; d[o + 3] = 255 * (1 - Math.exp(-f[o + 3] * 1.1)); }
    this.t.needsUpdate = true; this.fl.vider(); for (const [x, y, z, t] of L) if (t && this.fl.n < 110) this.fl.mettre(x, y - .34 * t, z, t * 1.15); this.fl.envoyer(); this.n0 = this.fl.n;
  }
  // ce qu'un bâtiment en feu jette de lumière autour de lui
  static eclats(b) { const q = .5 + 1.1 * b.feu, y = hauteur(b.x, b.z) + 2.6, r = b.r * .85; return [[b.x, y, b.z, 0, 1.6 * q, 1], ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([c, s]) => [b.x + c * r, y, b.z + s * r, 0, .9 * q, 1])]; }
  // les bâtiments en feu : des langues qui sortent des fenêtres et lèchent les murs, des nappes qui courent sur le toit et se rejoignent
  bruler(L, sols, A = [], V = [], J = []) {
    const F_ = this.fl; F_.vider(this.n0); braises.value = L.length ? 1 : Math.max(0, braises.value - .004); this.U.uLj.value = L.length || sols.length || A.length ? 1 : 0;
    for (const b of L) {
      const F = foyers(b), m = allumes(b, F), k = (.55 + .45 * b.feu) * Math.min(2.4, .75 + b.r * .16), y0 = hauteur(b.x, b.z), H = Math.max(3, b.h || 5); let h = -1e9, X = 0, Z = 0, t = 0; for (let i = 0; i < m; i++) { const [x, y, z, sx, sz, f] = F[i], c = Math.min(1, (m - i) * .45) * k, v = (i * .618) % 1; X += x; Z += z; t++; h = Math.max(h, y);
        const e = .62 + .50 * Math.min(1, Math.max(0, (y - y0) / H)); // le feu monte : plus on est haut, plus il est grand
        if (f) F_.mettre(x + sx * .42, y - .55, z + sz * .42, c * (.70 + .30 * v)); else if (i % 3 === 1) F_.mettre(x, y - .10 * c, z, c * e * (1.05 + .75 * v)); else F_.mettre(x, y - .12 * c, z, c * e * (.95 + .60 * v), 1); }
      if (t) F_.rougir(X / t, h + .5, Z / t, b.r * (.9 + .9 * b.feu));
    }
    for (const s of sols) { const k = Math.min(1, s.t * 3, (s.T - s.t) * 1.2), y = hauteur(s.x, s.z); for (let i = 0; i < 9; i++) { const a = i * 2.399, r = Math.sqrt(i / 9) * s.r; F_.mettre(s.x + Math.cos(a) * r, y - .05, s.z + Math.sin(a) * r, (i % 2 ? 1.75 : 1.45) * (1.15 - .4 * r / s.r) * k, 1 - i % 2); } F_.rougir(s.x, y + 1, s.z, s.r * 1.7 * k); }
    for (const a of A) { const k = a.feu * a.ech; for (let i = 0; i < 7; i++) { const w = i * 2.4 + a.x, q = i ? (1.0 + (i % 3) * .55) * a.ech : 0; F_.mettre(a.x + Math.cos(w) * q, a.y + (i ? .7 + i * .52 : 0) * a.ech, a.z + Math.sin(w) * q, k * (i ? 2.7 - i * .2 : 1.6) * (.85 + .3 * ((i * .618 + a.tein) % 1)), i % 3 === 0 ? 1 : 0); } F_.rougir(a.x, a.y + 3 * a.ech, a.z, 6 * k); }
    for (const v of V) F_.mettre(...v); J.forEach(([x, y, z, t], i) => F_.mettre(x, y, z, t, 0, i * .37 % 1));
    this.nb = F_.n - this.n0; F_.envoyer();
  }
  eclairer(o) { o.traverse(e => { for (const m of [e.material].flat()) if (m && (m.isMeshStandardMaterial || m.isMeshLambertMaterial) && !m.userData.lueur) { m.userData.lueur = true; const cle = m.customProgramCacheKey() + '|lueur', ob = m.onBeforeCompile, U = this.U; m.customProgramCacheKey = () => cle; m.onBeforeCompile = (s, r) => { ob.call(m, s, r); Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uLu; uniform float uLn, uLt, uLj;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
if (uLn > .02 || uLj > .5) { vec3 oF = cameraPosition - vViewPosition*mat3(viewMatrix); vec4 lF = texture2D(uLu, (oF.xz-vec2(${X0}.,${Z0}.))/vec2(${LX}.,${LZ}.)); float hF = (oF.y-lF.g*48.1+4.)/7.5; reflectedLight.directDiffuse += diffuseColor.rgb*mix(vec3(1.,.44,.13), vec3(1.05,.33,.07), min(1., lF.a*1.6))*((lF.r*lF.r*2.6+lF.r*.5)*uLn+(lF.a*lF.a*2.2+lF.a*.5)*(1.-.6*uLn))*exp(-hF*hF)*(.86+.10*sin(uLt*9.3+lF.b*50.)+.06*sin(uLt*23.+lF.b*90.)); }`); }; m.needsUpdate = true; } }); }
}
