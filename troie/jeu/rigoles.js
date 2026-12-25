// Les rigoles : un filet d'eau entre deux rangs de pierres, d'un seul côté de la rue, de la citerne à chaque bâtiment.
import * as THREE from '../lib/three.module.min.js';
import { sol, LX, LZ, bloque } from './monde.js';
import { Bati, matBati } from './bati.js';
import { uni, NUAGE } from './nature.js';
import { temps } from './troupes.js';
import { ombrer } from './ombres.js';

const LEVRE = [[.70, .62, .48], [.64, .57, .45], [.74, .65, .50], [.60, .54, .44]], DALLE = [[.72, .64, .50], [.66, .59, .47], [.76, .67, .52]];
const EAU = .23, BORD = .19, VISE = 1.30; // demi-largeur de l'eau, largeur d'une lèvre, place dans la rue (le bord du pavé est à 2)

/* ----- l'eau ----- */
let matEau = null; const matiereEau = tR => {
  if (matEau) return matEau; const m = matEau = new THREE.MeshStandardMaterial({ roughness: .10, metalness: 0 }); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uBr: uni.bruit, uT: temps, uRo: { value: tR }, uNu: uni.nuit });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aL; varying vec2 vL; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = aL; vP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vL; varying vec3 vP; uniform sampler2D uRo; uniform float uNu; float gW = 0.; vec2 gO = vec2(0.);\n' + NUAGE)
      .replace('#include <color_fragment>', `{ float w = smoothstep(.15,.75, texture2D(uRo, vP.xz/vec2(${LX * 2}.,${LZ * 2}.)+.5).g), y = vL.y, v = 1.-.5*y*y, fr = max(fwidth(vL.x), .001), pr = smoothstep(.55,.12,fr);
 float f1 = texture2D(uBr, vec2(vL.x*.115-uT*.21*v, y*.085+.31)).g, f2 = texture2D(uBr, vec2(vL.x*.29-uT*.40*v+f1*.14, y*.15+.72)).b, f3 = texture2D(uBr, vec2(vL.x*.62-uT*.62, y*.23+.11)).r;
 vec3 fond = mix(vec3(.118,.100,.070), vec3(.062,.066,.050), smoothstep(.35,.65,f1))*(.8+.5*f3), ea = mix(fond*vec3(.50,.95,.98), vec3(.016,.092,.112), smoothstep(1.,.2,abs(y))*.85); float fil = smoothstep(.56,.70, f2*.60+f1*.42)*pr, ec = smoothstep(.60,.72, f2*.5+f3*.5)*pr;
 ea += vec3(.20,.30,.32)*fil+vec3(.62,.70,.68)*ec*.75; ea = mix(ea, vec3(.30,.46,.54)*(1.-.85*uNu), .17+.12*(f2-.5)); ea *= mix(.55,1., smoothstep(1.02,.62,abs(y)));
 diffuseColor.rgb = mix(vec3(.135,.112,.080)*(.65+.7*f3)*mix(.5,1.,smoothstep(1.,.5,abs(y))), ea, w)*nuage(vP.xz); gW = w; gO = vec2(f2-.5, f1-.5)*pr; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.95, .16, gW);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal+vec3(gO.x,gO.y,0.)*1.1*gW);'); ombrer(s);
  }; return m;
};

/* ----- le réseau ----- */
// tas binaire minuscule : [coût, case]
class Tas { constructor() { this.k = []; this.v = []; } get n() { return this.k.length; }
  met(k, v) { const K = this.k, V = this.v; let i = K.length; K.push(k); V.push(v); while (i) { const p = i - 1 >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; }
  prend() { const K = this.k, V = this.v, r = V[0]; this.kd = K[0]; const k = K.pop(), v = V.pop(), n = K.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = k; V[i] = v; } return r; } }

export class Rigoles {
  constructor(M, sc) { this.M = M; this.sc = sc; this.sig = ''; const { PW, PH } = M.dalles; this.N = new Float32Array(PW * PH); this.V = new Uint32Array(PW * PH); this.P = new Int32Array(PW * PH); this.tour = 0; }
  // sources : [x, z, r] ; cibles : [x, z, r, sans bassin]
  tracer(sources, cibles) {
    const { DV, AR, PW, PH } = this.M.dalles, { N, V, P } = this, X = i => ((i + .5) / PW - .5) * LX * 2, Z = j => ((j + .5) / PH - .5) * LZ * 2, I = x => Math.floor((x + LX) / (LX * 2) * PW), J = z => Math.floor((z + LZ) / (LZ * 2) * PH), pris = this.pris = new Map(), lignes = [], pas = LX * 2 / PW, G = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414]], gene = new Map();
    const libre = o => { let g = gene.get(o); if (g === undefined) { g = bloque(X(o % PW), Z(o / PW | 0)); gene.set(o, g); } return !g; }, cout = o => { const d = DV[o] / 40; return d > 1.8 || !libre(o) ? 0 : 1 + 2.6 * Math.min(1, Math.abs(d - VISE) / 1.1); };
    const anneau = (x, z, r0, r1) => { const L = []; for (let j = J(z - r1); j <= J(z + r1); j++) for (let i = I(x - r1); i <= I(x + r1); i++) { const o = j * PW + i, d = Math.hypot(X(i) - x, Z(j) - z); if (d <= r1 && d >= r0 && DV[o] < 72 && libre(o)) L.push([d, o]); } return L.sort((a, b) => a[0] - b[0]); };
    for (const [x, z, r] of sources) for (const [, o] of anneau(x, z, r * .7, r + 1.9)) pris.set(o, [x, z, r]);
    const C = cibles.map(c => { let A = anneau(c[0], c[1], c[2] * .8, c[2] + 1.4); if (!A.length) A = anneau(c[0], c[1], c[2] * .8, c[2] + 3); let m = 1e9; for (const [, o] of A) if (AR[o] < m) m = AR[o]; return { c, A, m }; }).filter(q => q.A.length).sort((a, b) => a.m - b.m);
    for (const { c, A } of C) {
      if (A.some(([, o]) => pris.has(o))) { if (c[3] || sources.some(s => Math.hypot(s[0] - c[0], s[1] - c[1]) < 1)) continue; } const t = ++this.tour, T = new Tas(); let fin = -1; const d0 = A[0][0]; for (const [d, o] of A) { V[o] = t; N[o] = (d - d0) * 1.4; P[o] = -1; T.met(N[o], o); }
      while (T.n) { const o = T.prend(); if (T.kd > N[o] + 1e-4) continue; if (pris.has(o)) { fin = o; break; } const i = o % PW, j = o / PW | 0; if (i < 2 || j < 2 || i > PW - 3 || j > PH - 3) continue; for (const [a, b, l] of G) { const q = (j + b) * PW + i + a, k = cout(q); if (!k) continue; const n = T.kd + l * k; if (V[q] !== t || n < N[q] - 1e-4) { V[q] = t; N[q] = n; P[q] = o; T.met(n, q); } } }
      if (fin < 0) { pris.set(A[0][1], null); continue; } let L = []; for (let o = fin; o >= 0; o = P[o]) L.push(o); const src = pris.get(fin); for (const o of L) for (const e of [0, 1, -1, PW, -PW]) if (!pris.has(o + e)) pris.set(o + e, null); if (L.length < 3) continue;
      let Q = L.map(o => [X(o % PW), Z(o / PW | 0)]); // de l'eau vers le bâtiment
      if (src) { const l = Math.hypot(Q[0][0] - src[0], Q[0][1] - src[1]) || 1; Q.unshift([src[0] + (Q[0][0] - src[0]) / l * src[2] * .84, src[1] + (Q[0][1] - src[1]) / l * src[2] * .84]); } else { const p = this.proche(lignes, Q[0]); if (p) Q[0] = p; }
      Q = this.lisser(Q); let l = 0; for (let i = 1; i < Q.length; i++) l += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); if (l < 1.2) continue; lignes.push({ Q, l, src: !!src, bassin: !c[3], sec: AR[fin] > 1e8 });
    } return lignes;
  }
  proche(L, p) { let m = 3.4, r = null; for (const { Q } of L) for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))), x = a[0] + dx * t, z = a[1] + dz * t, d = Math.hypot(p[0] - x, p[1] - z); if (d < m) { m = d; r = [x, z]; } } return r; }
  rd(x, z) { const { DV, PW, PH } = this.M.dalles, u = (x + LX) / (LX * 2) * PW - .5, v = (z + LZ) / (LZ * 2) * PH - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * PW + i; return ((DV[o] * (1 - a) + DV[o + 1] * a) * (1 - b) + (DV[o + PW] * (1 - a) + DV[o + PW + 1] * a) * b) / 40; }
  // de belles courbes, qui gardent leur distance au bord de la rue
  lisser(Q) {
    const re = (P, e) => { const C = [0]; for (let i = 1; i < P.length; i++) C.push(C[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = C.at(-1), n = Math.max(2, Math.round(T / e)), R = []; for (let k = 0, i = 0; k <= n; k++) { const d = T * k / n; while (i < P.length - 2 && C[i + 1] < d) i++; const t = Math.min(1, Math.max(0, (d - C[i]) / (C[i + 1] - C[i] || 1))); R.push([P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t]); } return R; };
    let P = re(Q, .8); const doux = n => { for (let k = 0; k < n; k++) P = P.map((p, i) => i && i < P.length - 1 ? [p[0] * .4 + (P[i - 1][0] + P[i + 1][0]) * .3, p[1] * .4 + (P[i - 1][1] + P[i + 1][1]) * .3] : p); };
    doux(8); for (let k = 0; k < 5; k++) { P = P.map((p, i) => { if (!i || i === P.length - 1) return p; const d = this.rd(...p); if (d < .45 || d > 2.3) return p; const e = .9, gx = (this.rd(p[0] + e, p[1]) - this.rd(p[0] - e, p[1])) / (2 * e), gz = (this.rd(p[0], p[1] + e) - this.rd(p[0], p[1] - e)) / (2 * e), g = Math.hypot(gx, gz); if (g < .45) return p; const s = (VISE - d) * .6 / g; return [p[0] + gx / g * s, p[1] + gz / g * s]; }); doux(4); } doux(3); return re(P, .86);
  }

  /* ----- la pierre et l'eau ----- */
  mailler(lignes) {
    const B = new Bati(), W = { p: [], n: [], l: [], i: [] }, Y = (x, z) => Math.max(sol(x, z), (sol(x + .5, z) + sol(x - .5, z) + sol(x, z + .5) + sol(x, z - .5)) / 4), quad = (a, b, c, d, n, col, l) => { const i = B.v(a, n, [0, 0], col, 7); B.v(b, n, [l, 0], col, 7); B.v(c, n, [l, .3], col, 7); B.v(d, n, [0, .3], col, 7); B.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    let g = 5; const A = () => (g = (g * 16807) % 2147483647) / 2147483647, dalle = (x, z, ry, u, v, e = .11, y) => { B.graine(); B.repere(x, (y ?? Y(x, z)) - .16, z, ry + (A() - .5) * .10, (A() - .5) * .03, (A() - .5) * .03).boite(0, 0, 0, u, .16 + e, v, DALLE[A() * 3 | 0], 7, .95).fin(); };
    for (const { Q, src, bassin } of lignes) {
      const n = Q.length, T = Q.map((p, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }), H = Q.map(p => Y(...p)); for (let k = 0; k < 2; k++) for (let i = 1; i < n - 1; i++) H[i] = Math.max(H[i], (H[i - 1] + H[i + 1]) / 2);
      // là où l'on traverse la rue, le conduit passe sous des dalles ; ailleurs un petit pont de loin en loin
      const D = Q.map(p => this.rd(...p) < .72), couv = new Uint8Array(n); for (let i = 0; i < n;) { if (!D[i]) { i++; continue; } let j = i; while (j < n && D[j]) j++; if (j - i <= 7) for (let k = i; k < j; k++) couv[k] = 1; i = j; } let dep = 0; for (let i = 0; i < n; i++) { if (couv[i]) dep = 0; else if (++dep > 11 && i < n - 4) { couv[i] = 1; dep = 0; } } if (!src) couv[0] = 1;
      const L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const P = (i, u, y) => [Q[i][0] - T[i][1] * u, H[i] + y, Q[i][1] + T[i][0] * u];
      for (let i = 0; i < n - 1; i++) { const c = LEVRE[A() * 4 | 0], c2 = LEVRE[A() * 4 | 0], l = L[i + 1] - L[i], fin_ = .02 / Math.max(l, .1);
        for (const [s, col] of [[-1, c], [1, c2]]) { B.graine(); const y = .125 + A() * .035, e = BORD * (.9 + A() * .35), a = s * EAU, b = s * (EAU + e), up = [0, 1, 0], ni = [T[i][1] * s, 0, -T[i][0] * s], ne = [-ni[0], 0, -ni[2]], Pi = (q, u, y_) => { const k = q ? i + 1 : i, o = P(k, u, y_), v = q ? -fin_ : fin_; return [o[0] + (Q[i + 1][0] - Q[i][0]) * v, o[1], o[2] + (Q[i + 1][1] - Q[i][1]) * v]; };
          const a0 = Pi(0, a, y - .015), a1 = Pi(1, a, y - .015), b0 = Pi(0, b, y), b1 = Pi(1, b, y); if (s > 0) quad(a0, b0, b1, a1, up, col, l); else quad(b0, a0, a1, b1, up, col, l); const f = (p0, p1, y0, m) => { const q0 = [p0[0], y0 + H[i], p0[2]], q1 = [p1[0], y0 + H[i + 1], p1[2]]; quad(q0, q1, p1, p0, m, col, l); }; f(a0, a1, -.05, ni); f(b0, b1, -.3, ne); }
        const j = W.p.length / 3; for (const k of [i, i + 1]) for (const s of [-1, 1]) { W.p.push(...P(k, s * (EAU + .02), .055)); W.n.push(0, 1, 0); W.l.push(L[k], s); } W.i.push(j, j + 1, j + 3, j, j + 3, j + 2); }
      for (let i = 0; i < n; i++) if (couv[i]) dalle(Q[i][0], Q[i][1], Math.atan2(T[i][0], T[i][1]), 1.02 + A() * .10, .74 + A() * .10, .165, H[i]);
      if (!src) dalle(Q[0][0], Q[0][1], Math.atan2(T[0][0], T[0][1]), 1.08, 1.08, .19, H[0]);
      if (bassin) { const [x, z] = Q[n - 1], y = H[n - 1]; B.graine(); B.fut(x, y - .3, z, .74, .70, .56, DALLE[0], 7, 10).fut(x, y + .02, z, .50, .50, .02, [.10, .09, .07], 3, 10).fut(x, y + .26, z, .70, .54, .02, DALLE[2], 7, 10, false); const j = W.p.length / 3; W.p.push(x, y + .275, z); W.n.push(0, 1, 0); W.l.push(L[n - 1], 0); for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI * 2; W.p.push(x + Math.sin(a) * .52, y + .275, z + Math.cos(a) * .52); W.n.push(0, 1, 0); W.l.push(L[n - 1] + Math.cos(a) * .5, Math.sin(a) * .8); if (k) W.i.push(j, j + k, j + k + 1); } }
    }
    return { B, W };
  }
  refaire(sources, cibles) {
    const L = this.tracer(sources, cibles), sig = L.map(l => l.Q.length + ':' + l.Q[0].map(v => v.toFixed(1)) + ':' + l.Q.at(-1).map(v => v.toFixed(1))).join('|'); if (sig === this.sig) return; this.sig = sig; this.lignes = L; this.vider(); if (!L.length) return; const { B, W } = this.mailler(L), g = B.geo(); g.userData.bords = []; const m = this.m = new THREE.Mesh(g, matBati); m.receiveShadow = true; this.sc.add(m);
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(W.p, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(W.n, 3)); e.setAttribute('aL', new THREE.Float32BufferAttribute(W.l, 2)); e.setIndex(W.i); const w = this.w = new THREE.Mesh(e, matiereEau(this.M.dalles.tR)); w.receiveShadow = true; this.sc.add(w);
  }
  vider() { for (const k of ['m', 'w']) if (this[k]) { this.sc.remove(this[k]); this[k].geometry.dispose(); this[k] = null; } }
}
