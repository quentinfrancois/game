// L'eau de la cité : des conduites de terre cuite courent sous les rues, on ne voit que les fontaines. La citerne suffit à tout nourrir.
import * as THREE from '../lib/three.module.min.js';
import { sol, LX, LZ, bloque } from './monde.js';
import { Bati, matBati } from './bati.js';
import { uni, NUAGE } from './nature.js';
import { temps } from './troupes.js';
import { Averse, duree } from './cataractes.js'; import { HAUT_V } from './modeles.js';

const PIERRE = [[.90, .80, .62], [.84, .74, .57], [.95, .86, .69]], BRONZE = [.80, .58, .28], VISE = 1.1, S = Math.sin, C = Math.cos;
const FRONT = { value: -99 }, VOIR = { value: 0 }; // jusqu'où l'eau est arrivée depuis la citerne, et si l'on montre les conduites

/* ----- les conduites, visibles seulement quand on s'occupe de l'eau ----- */
let mC = null; const matiereConduite = () => mC ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uT: temps, uF: FRONT, uV: VOIR }, vertexShader: 'attribute vec3 aL; varying vec3 vL; void main(){ vL = aL; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vL; uniform float uT, uF, uV; void main(){ float y = abs(vL.y), w = smoothstep(vL.z-6., vL.z, uF), co = smoothstep(1.,.25,y), on = pow(.5+.5*sin(vL.x*1.05-uT*4.2), 5.), ti = smoothstep(.45,.55,abs(fract(vL.x*.45)-.5)*2.); vec3 c = mix(vec3(.93,.80,.58), mix(vec3(.30,.68,.92), vec3(.86,.97,1.), on*.9), w); float a = mix(ti*.55*smoothstep(1.,.6,y), co*(.40+.55*on), w)*uV; if(a < .004) discard; gl_FragColor = vec4(c, a);
#include <colorspace_fragment>
}` });

/* ----- l'eau qui tombe : filets, bassins et ronds dans l'eau ----- */
let mJ = null; const matiereJet = () => mJ ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: temps, uBr: uni.bruit, uNu: uni.nuit, uF: FRONT }, vertexShader: 'attribute vec4 aK; varying vec4 vK; varying vec3 vW; void main(){ vK = aK; vW = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec4 vK; varying vec3 vW; uniform float uNu, uF; ${NUAGE}
void main(){ float w = smoothstep(vK.w-5., vK.w, uF), a = 0., j = 1.-.86*uNu; vec3 c = vec3(1.);
 if(vK.z < .5){ float r = length(vK.xy); if(r > 1.) discard; float n = texture2D(uBr, vW.xz*.9+vec2(uT*.31,-uT*.23)).g, an = pow(.5+.5*sin(r*17.-uT*12.), 3.)*(1.-r); a = (smoothstep(.50,.10,r+(n-.5)*.9)*.95+an*.60)*w; c = vec3(.92,.97,.98); }
 else if(vK.z < 1.5){ float n = texture2D(uBr, vec2(vK.x*.07+vW.x*.13, vK.y*.30-uT*.95)).g*.6+texture2D(uBr, vec2(vK.x*.16+vW.z*.2, vK.y*.72-uT*1.7)).b*.4; a = smoothstep(1.,.35,abs(vK.x))*(.42+.75*smoothstep(.40,.58,n))*w; c = mix(vec3(.58,.80,.86), vec3(1.,1.,.98), smoothstep(.42,.60,n)); }
 else { float r = length(vK.xy*vec2(1.,1.2)), n = texture2D(uBr, vW.xz*.55+vec2(uT*.09,uT*.06)).g*.6+texture2D(uBr, vW.zx*1.2-vec2(uT*.13,0.)).b*.4, o = sin(r*22.-uT*11.)*exp(-r*2.6); c = mix(vec3(.10,.085,.060), vec3(.045,.23,.26)+vec3(.32,.42,.42)*smoothstep(.50,.70,n+o*.16)+vec3(.55)*max(0.,o)*.5, w); a = mix(.55, .94, w); }
 if(a < .01) discard; gl_FragColor = vec4(c*nuage(vW.xz)*j, min(a,1.));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
const A0 = p => Math.abs(p[0] * 7.3 + p[2] * 3.1) % 5;
export class Onde { constructor() { this.p = []; this.k = []; this.i = []; }
  v(p, u, v, k, d) { this.p.push(...p); this.k.push(u, v, k, d); return this.p.length / 3 - 1; }
  // un filet : il part à plat, puis tombe ; deux rubans croisés pour le voir de partout
  filet(a, b, e, d, h = 0) { const n = 7, dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, T = [[dz / l, 0, -dx / l], [dx / l * .5, .86, dz / l * .5]]; for (const t of T) { let L = 0, o = null; for (let i = 0; i <= n; i++) { const s = i / n, q = [a[0] + dx * s, a[1] + (b[1] - a[1]) * s * s + h * 4 * s * (1 - s), a[2] + dz * s], w = e * (1 + s * .7); if (o) L += Math.hypot(q[0] - o[0], q[1] - o[1], q[2] - o[2]); o = q; const j = this.v([q[0] - t[0] * w, q[1] - t[1] * w, q[2] - t[2] * w], -1, L, 1, d); this.v([q[0] + t[0] * w, q[1] + t[1] * w, q[2] + t[2] * w], 1, L, 1, d); if (i) this.i.push(j - 2, j - 1, j + 1, j - 2, j + 1, j); } } }
  // une nappe qui dévale : elle suit des points, de plus en plus large
  voile(P, lat, w0, w1) { (this.A ??= new Averse()).devale(P, [lat[0], lat[2]], w0, w1, { e: .06 }); }
  rond(c, r, d) { const j = this.v([c[0] - r, c[1], c[2] - r], -1, -1, 0, d); this.v([c[0] + r, c[1], c[2] - r], 1, -1, 0, d); this.v([c[0] + r, c[1], c[2] + r], 1, 1, 0, d); this.v([c[0] - r, c[1], c[2] + r], -1, 1, 0, d); this.i.push(j, j + 2, j + 1, j, j + 3, j + 2); }
  bassin(P, c, d) { const j = this.p.length / 3; for (const q of P) this.v(q, q[0] - c[0], q[2] - c[2], 2, d); this.i.push(j, j + 1, j + 2, j, j + 2, j + 3); }
  maille() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(this.k, 4)); g.setIndex(this.i); const m = new THREE.Mesh(g, matiereJet()); m.renderOrder = 4; if (this.A) { const a = this.A.maille(); m.add(a); g.addEventListener('dispose', () => a.geometry.dispose()); } return m; }
}

/* ----- les fontaines de quartier, adossées aux maisons, et les jets des grandes fontaines ----- */
export class Fontaines {
  constructor(M, sc) { this.M = M; this.sc = sc; this.sig = ''; }
  // une façade libre, au bord d'une rue pavée
  murs(maisons, garde) {
    const L = [], M = this.M; for (const q of maisons) { if (q.w < 7 && q.d < 7) continue; const c = C(q.ry), s = S(q.ry), g = Math.abs(Math.round(q.x * 7 + q.z * 13)); for (let k = 0; k < 4; k++) { const f = (g + k * 3) % 4, [nx, nz] = [[1, 0], [-1, 0], [0, -1], [0, 1]][f], m = nx ? q.w / 2 : q.d / 2, t = (nx ? q.d : q.w) * .5 - 1.7, u = ((g % 5) / 4 - .5) * Math.max(0, t) * 1.2, lx = nx * m - nz * u, lz = nz * m + nx * u, X = q.x + lx * c + lz * s, Z = q.z - lx * s + lz * c, ax = nx * c + nz * s, az = -nx * s + nz * c;
      if (!M.dalle(X + ax * 1.6, Z + az * 1.6) || bloque(X + ax * 2.3, Z + az * 2.3) || bloque(X + ax * 3.1, Z + az * 3.1)) continue; if (L.some(e => Math.hypot(e[0] - X, e[1] - Z) < 15) || garde.some(b => Math.hypot(b.x - X, b.z - Z) < b.r + 3.5)) continue; L.push([X, Z, Math.atan2(ax, az)]); break; } if (L.length >= 16) break; } return L;
  }
  refaire(maisons, grandes, res) {
    const L = this.murs(maisons, grandes), dist = (x, z) => res.length ? Math.min(...res.map(r => Math.hypot(r.x - x, r.z - z))) : 1e4, sig = [...L.map(e => e.map(v => v.toFixed(1))), ...grandes.map(b => b.genre + (b.niv || 0) + b.x + ',' + b.z), res.map(b => b.x)].join('|'); if (sig === this.sig) return; this.sig = sig; this.vider(); this.M.vives?.oter('fo'); if (!L.length && !grandes.length) return; const B = new Bati(), W = new Onde(), E = [];
    for (const [x, z, a] of L) { const y = sol(x + S(a) * .8, z + C(a) * .8), d = dist(x, z), P = (u, h, v) => [x + u * C(a) + v * S(a), y + h, z - u * S(a) + v * C(a)], p = PIERRE[Math.abs(Math.round(x + z)) % 3], p2 = PIERRE[2]; B.graine(); B.repere(x, y, z, a).boite(0, -.3, .12, 1.34, 1.92, .30, p, 3).boite(0, 1.62, .15, 1.62, .13, .42, p2, 3).boite(0, 1.75, .14, 1.02, .16, .34, p2, 3).boite(0, 1.91, .13, .46, .13, .28, p2, 3)
        .boite(0, -.3, .98, 1.56, .82, .17, p, 7).boite(-.70, -.3, .60, .17, .82, .78, p, 7).boite(.70, -.3, .60, .17, .82, .78, p, 7).boite(0, -.2, .58, 1.3, .34, .74, [.16, .14, .11], 3).boite(0, 1.02, .34, .20, .20, .20, BRONZE, 3).boite(0, -.28, 1.30, 1.9, .34, .55, p2, 7).fin();
      W.bassin([P(-.62, .40, .26), P(.62, .40, .26), P(.62, .40, .90), P(-.62, .40, .90)], P(0, .40, .62), d); W.filet(P(0, 1.10, .44), P(0, .40, .66), .055, d); W.rond(P(0, .425, .64), .30, d); E.push([...P(0, .42, .64), .2]); }
    for (const b of grandes) { if (b.genre === 'vigie') { const a = b.ry || 0, y = b.y ?? sol(b.x, b.z), d = dist(b.x, b.z), h = HAUT_V[b.niv || 0] - .36, P = (u, h, v) => [b.x + u * C(a) + v * S(a), y + h, b.z - u * S(a) + v * C(a)]; { const [x, y1, z] = P(2.95, h, 1.32); (W.A ??= new Averse()).tombe({ x, y: y1, z, ux: S(a), uz: C(a), w: .17, y1: y + 1.09, v: .88 / duree(y1, y + 1.09), r: .7, f: .9 }); } E.push([...P(2.95, 1.09, 2.2), 1.3]); continue; } // le trop-plein du château d'eau
      const k = b.genre === 'fontaine' ? 1.05 : 1.1, y = b.mesh?.position.y ?? sol(b.x, b.z), a = b.ry || 0, d = b.genre === 'fontaine' ? dist(b.x, b.z) : 0, P = (u, h, v) => [b.x + (u * C(a) + v * S(a)) * k, y + h * k, b.z + (-u * S(a) + v * C(a)) * k]; if (b.genre === 'citerne') { for (let i = -1; i <= 1; i++) { W.filet(P(i * 1.9, 1.12, 2.84), P(i * 1.9, .66, 3.14), .085, d); W.rond(P(i * 1.9, .665, 3.12), .34, d); E.push([...P(i * 1.9, .66, 3.12), .6]); } continue; }
      for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2; W.filet(P(S(t) * 1.20, 1.44, C(t) * 1.20), P(S(t) * 1.62, .60, C(t) * 1.62), .10, d); W.rond(P(S(t) * 1.64, .585, C(t) * 1.64), .36, d); E.push([...P(S(t) * 1.64, .59, C(t) * 1.64), .7]); } for (let i = 0; i < 8; i++) { const t = (i + .5) / 8 * Math.PI * 2; W.filet(P(S(t) * 2.42, .80, C(t) * 2.42), P(S(t) * .92, 1.45, C(t) * .92), .05, d, .95); W.rond(P(S(t) * .90, 1.45, C(t) * .90), .22, d); E.push([...P(S(t) * .90, 1.46, C(t) * .90), .5]); } }
    if (L.length) { const g = B.geo(); g.userData.bords = []; const m = this.m = new THREE.Mesh(g, matBati); m.castShadow = m.receiveShadow = true; this.sc.add(m); this.M.fixer(m); } this.w = W.maille(); this.sc.add(this.w); this.L = L; this.M.vives?.rues(E);
  }
  vider() { if (this.m) { this.M.detacher(this.m); this.sc.remove(this.m); this.m.geometry.dispose(); this.m = null; } if (this.w) { this.sc.remove(this.w); this.w.geometry.dispose(); this.w = null; } }
}

/* ----- le réseau ----- */
// tas binaire minuscule : [coût, case]
class Tas { constructor() { this.k = []; this.v = []; } get n() { return this.k.length; }
  met(k, v) { const K = this.k, V = this.v; let i = K.length; K.push(k); V.push(v); while (i) { const p = i - 1 >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; }
  prend() { const K = this.k, V = this.v, r = V[0]; this.kd = K[0]; const k = K.pop(), v = V.pop(), n = K.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = k; V[i] = v; } return r; } }

export class Conduites {
  constructor(M, sc) { this.M = M; const { DV, RU } = M.dalles; this.f = -99; this.vu = 0; this.D = o => DV[o] < RU[o] ? DV[o] : RU[o]; this.sc = sc; this.sig = ''; const { PW, PH } = M.dalles; this.N = new Float32Array(PW * PH); this.V = new Uint32Array(PW * PH); this.P = new Int32Array(PW * PH); this.tour = 0; }
  // sources : [x, z, r] ; cibles : [x, z, r, sans bassin]
  tracer(sources, cibles) {
    const { AR, PW, PH } = this.M.dalles, { N, V, P } = this, X = i => ((i + .5) / PW - .5) * LX * 2, Z = j => ((j + .5) / PH - .5) * LZ * 2, I = x => Math.floor((x + LX) / (LX * 2) * PW), J = z => Math.floor((z + LZ) / (LZ * 2) * PH), pris = this.pris = new Map(), lignes = [], pas = LX * 2 / PW, G = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414]], gene = new Map();
    const libre = o => { let g = gene.get(o); if (g === undefined) { g = bloque(X(o % PW), Z(o / PW | 0)); gene.set(o, g); } return !g; }, cout = o => { const d = this.D(o) / 40; return d > 1.8 || !libre(o) ? 0 : 1 + 2.6 * Math.min(1, Math.abs(d - VISE) / 1.1); };
    const anneau = (x, z, r0, r1) => { const L = []; for (let j = J(z - r1); j <= J(z + r1); j++) for (let i = I(x - r1); i <= I(x + r1); i++) { const o = j * PW + i, d = Math.hypot(X(i) - x, Z(j) - z); if (d <= r1 && d >= r0 && this.D(o) < 72 && libre(o)) L.push([d, o]); } return L.sort((a, b) => a[0] - b[0]); };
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
  rd(x, z) { const { PW, PH } = this.M.dalles, D = this.D, u = (x + LX) / (LX * 2) * PW - .5, v = (z + LZ) / (LZ * 2) * PH - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * PW + i; return ((D(o) * (1 - a) + D(o + 1) * a) * (1 - b) + (D(o + PW) * (1 - a) + D(o + PW + 1) * a) * b) / 40; }
  // de belles courbes, qui gardent leur distance au bord de la rue
  lisser(Q) {
    const re = (P, e) => { const C = [0]; for (let i = 1; i < P.length; i++) C.push(C[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = C.at(-1), n = Math.max(2, Math.round(T / e)), R = []; for (let k = 0, i = 0; k <= n; k++) { const d = T * k / n; while (i < P.length - 2 && C[i + 1] < d) i++; const t = Math.min(1, Math.max(0, (d - C[i]) / (C[i + 1] - C[i] || 1))); R.push([P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t]); } return R; };
    let P = re(Q, .8); const doux = n => { for (let k = 0; k < n; k++) P = P.map((p, i) => i && i < P.length - 1 ? [p[0] * .4 + (P[i - 1][0] + P[i + 1][0]) * .3, p[1] * .4 + (P[i - 1][1] + P[i + 1][1]) * .3] : p); };
    doux(8); for (let k = 0; k < 5; k++) { P = P.map((p, i) => { if (!i || i === P.length - 1) return p; const d = this.rd(...p); if (d < .45 || d > 2.3) return p; const e = .9, gx = (this.rd(p[0] + e, p[1]) - this.rd(p[0] - e, p[1])) / (2 * e), gz = (this.rd(p[0], p[1] + e) - this.rd(p[0], p[1] - e)) / (2 * e), g = Math.hypot(gx, gz); if (g < .45) return p; const s = (VISE - d) * .6 / g; return [p[0] + gx / g * s, p[1] + gz / g * s]; }); doux(4); } doux(3); return re(P, .86);
  }

  // des rubans de lumière sous le pavé. On ne les voit que lorsque l'on regarde l'eau : leur tracé, long à chercher, attend ce moment
  refaire(sources, cibles) { this.dem = [sources, cibles]; }
  montrer() {
    if (!this.dem) return; const [sources, cibles] = this.dem, E = this.M.dalles.EA; this.dem = null; const cle = [E.v, E.n, sources.join(';'), cibles.join(';')].join('|'); if (cle === this.cle) return; this.cle = cle;
    const L = sources.length ? this.tracer(sources, cibles) : [], sig = L.map(l => l.Q.length + ':' + l.Q[0].map(v => v.toFixed(1)) + ':' + l.Q.at(-1).map(v => v.toFixed(1))).join('|'); if (sig === this.sig) return; this.sig = sig; this.lignes = L; this.vider(); if (!L.length) return;
    const p = [], l = [], ix = [], dist = q => Math.min(...sources.map(s => Math.hypot(s[0] - q[0], s[1] - q[1]))); for (const { Q } of L) { let d = 0; for (let i = 0; i < Q.length; i++) { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / n * .46, nz = (b[0] - a[0]) / n * .46, D = dist(Q[i]); if (i) d += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); const j = p.length / 3; for (const e of [-1, 1]) { const x = Q[i][0] + nx * e, z = Q[i][1] + nz * e; p.push(x, sol(x, z) + .14, z); l.push(d, e, D); } if (i) ix.push(j - 2, j - 1, j, j, j - 1, j + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(l, 3)); g.setIndex(ix); const m = this.w = new THREE.Mesh(g, matiereConduite()); m.renderOrder = 3; m.visible = false; this.sc.add(m); m.material.side = THREE.DoubleSide;
  }
  vider() { if (this.w) { this.sc.remove(this.w); this.w.geometry.dispose(); this.w = null; } }
}
// l'eau gagne la cité de proche en proche ; coupée, elle se retire vite
export function couler(dt, plein, voir, C_) { if (voir) C_?.montrer(); FRONT.value = plein ? Math.min(400, Math.max(-2, FRONT.value) + dt * 13) : Math.max(-9, Math.min(90, FRONT.value) - dt * 45); VOIR.value += ((voir ? 1 : 0) - VOIR.value) * Math.min(1, dt * 3.2); if (C_?.w) C_.w.visible = VOIR.value > .02; }
