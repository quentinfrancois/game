// Les murs portent l'eau : un aqueduc touche un rempart ou un fort, et l'eau court dans une fine rigole de pierre, sous le chemin de ronde, côté cour.
// Elle traverse les tours et passe les portes par un conduit caché ; elle s'arrête net à une brèche. De n'importe quel autre pan, un aqueduc peut repartir.
import * as THREE from '../lib/three.module.min.js'; import { sol, bloque, LX, LZ } from './monde.js'; import { Bati, matBati, CALC2, MARBRE, OR, BRONZE } from './bati.js'; 
import { TRACES, RIGOLE, FLOT, biais, courbe, pans, pilier, verser, entree } from './reseau.js'; import { NIVEAUX, monde, portesDe } from './fort.js'; import { Jaillir } from './vives.js'; import { BATIS } from './cite.js';

const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, mel = (a, b, t) => a + (b - a) * t, borne = (v, a, b) => Math.max(a, Math.min(b, v)), VITE = 26, LB = 1.80, NX = LX * 2 + 1;
// la rigole d'un fort : de la face du mur à la lèvre, et l'eau sous le chemin de ronde
const RIG_F = nf => nf < 2 ? { a: .95, b: 1.74, y: -.62 } : { a: 1.34, b: 2.04, y: -.44 };
const N_ = [0, 1, 0];

/* ---------- ce que l'on dessine ---------- */
// une bande d'eau, d'un point à l'autre, à la largeur w ; u : le chemin parcouru, pour que le courant avance du bon côté
const bandeau = (E, a, b, w, u0, u1) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = (b[2] - a[2]) / l * w, nz = -(b[0] - a[0]) / l * w, j = E.v([a[0] - nx, a[1], a[2] - nz], N_, [u0, 0], FLOT, 5); E.v([b[0] - nx, b[1], b[2] - nz], N_, [u1, 0], FLOT, 5); E.v([b[0] + nx, b[1], b[2] + nz], N_, [u1, 1], FLOT, 5); E.v([a[0] + nx, a[1], a[2] + nz], N_, [u0, 1], FLOT, 5); E.i.push(j, j + 1, j + 2, j, j + 2, j + 3); };
// la même, le long d'un mur : entre les distances v0 et v1 de son axe, chaque bout coupé selon sa propre normale, pour que deux tronçons se touchent sans se chevaucher
const couloir = (E, p, q, v0, v1, u0, u1) => { const nx = q.nx * p.nx + q.nz * p.nz < 0 ? p.nx : q.nx, nz = q.nx * p.nx + q.nz * p.nz < 0 ? p.nz : q.nz, s = (q.z - p.z) * p.nx - (q.x - p.x) * p.nz > 0, [a, b] = s ? [v0, v1] : [v1, v0], j = E.v([p.x + p.nx * a, p.y, p.z + p.nz * a], N_, [u0, 0], FLOT, 5); E.v([q.x + nx * a, q.y, q.z + nz * a], N_, [u1, 0], FLOT, 5); E.v([q.x + nx * b, q.y, q.z + nz * b], N_, [u1, 1], FLOT, 5); E.v([p.x + p.nx * b, p.y, p.z + p.nz * b], N_, [u0, 1], FLOT, 5); E.i.push(j, j + 1, j + 2, j, j + 2, j + 3); };
// une nappe qui tombe, visible des deux côtés
const nappe = (E, x, y, z, ux, uz, w, y1, u0, elan = .8) => { const n = 6, P = k => { const t = k / n; return [x + ux * elan * t, mel(y, y1, t * t), z + uz * elan * t, w * (1 - .22 * t)]; }; let l = u0; for (let k = 0; k < n; k++) { const p = P(k), q = P(k + 1), d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) * .8, N = [ux * .7, .7, uz * .7]; for (const f of [1, -1]) { const u = f * uz, v = -f * ux, j = E.v([p[0] - u * p[3], p[1], p[2] - v * p[3]], N, [l, 0], FLOT, 5); E.v([q[0] - u * q[3], q[1], q[2] - v * q[3]], N, [l + d, 0], FLOT, 5); E.v([q[0] + u * q[3], q[1], q[2] + v * q[3]], N, [l + d, 1], FLOT, 5); E.v([p[0] + u * p[3], p[1], p[2] + v * p[3]], N, [l, 1], FLOT, 5); E.i.push(j, j + 1, j + 2, j, j + 2, j + 3); } l += d; } };
// le regard : un petit bassin posé sur la rigole, là où l'aqueduc et le mur se rejoignent. L'eau y bouillonne, puis déborde des deux côtés ; devant : elle entre ou sort par là
const LR = 2.3, HR = .22, regard = (B, n, a, nv, devant, LR) => { const L = nv > 1 ? OR : MARBRE, M = nv ? MARBRE : CALC2, z = a + .56; B.graine(); B.repere(n.x, n.y, n.z, Math.atan2(n.nx, n.nz)); B.boite(0, -.66, z, LR * .62, .24, .74, M, 3).boite(0, -.42, z, LR, .24, 1.16, M, 7);
  const f = (x, l) => B.boite(x, -.20, z + .52, l, .58, .16, M, 3).boite(x, .38, z + .52, l + .1, .07, .25, L, 3); if (devant) { const j = LR * .174; for (const s of [-1, 1]) f(s * (LR - j) / 2, j); } else f(0, LR); if (LR < 2.5) for (const s of [-1, 1]) B.boite(s * (LR / 2 - .08), -.20, z, .14, .36, 1.0, M, 3); B.fin(); };
const regardEau = (E, n, a, b, LR) => { const nx = n.nx, nz = n.nz, P = (u, v, y) => [n.x + nz * u + nx * v, n.y + y, n.z - nx * u + nz * v], h = LR / 2, q = (A, B_, D, F, N, l) => { const j = E.v(A, N, [0, 0], FLOT, 5); E.v(B_, N, [0, 1], FLOT, 5); E.v(D, N, [l, 1], FLOT, 5); E.v(F, N, [l, 0], FLOT, 5); E.i.push(j, j + 1, j + 2, j, j + 2, j + 3); }; for (const s of [-1, 1]) { const [v0, v1] = s > 0 ? [a, a + 1.02] : [a + 1.02, a], [w0, w1] = s > 0 ? [a, b] : [b, a], N = [nz * s * .7, .7, -nx * s * .7]; q(P(0, v0, HR), P(0, v1, HR), P(s * h, v1, HR), P(s * h, v0, HR), N_, h); q(P(s * h, w0, HR), P(s * h, w1, HR), P(s * (h + .22), w1, .01), P(s * (h + .22), w0, .01), N, .35); } };
// la bouche : un cadre de marbre dans la face du mur, et l'ombre du conduit
const bouche = (B, n, v, nv, s = 1, k = 1) => { const w = .93 * k + .04 * (k - 1); B.repere(n.x + n.nx * v, n.y, n.z + n.nz * v, Math.atan2(n.nx * s, n.nz * s)); const M = nv ? MARBRE : CALC2; for (const q of [-1, 1]) B.boite(q * w, -.78, 0, .34, 1.22, .52, M, 3); B.boite(0, -.78, 0, w * 2 - .3, .30, .46, M, 3).boite(0, .42, 0, w * 2 + .44, .20, .62, nv > 1 ? OR : M, 3).boite(0, -.10, -.02, w * 2 - .34, .52, .36, [.035, .03, .026], 3); aspis_(B, nv, w); B.fin(); };
const aspis_ = (B, nv, w) => { for (const q of [-1, 1]) B.repere(q * w, -.14, .27, 0, Math.PI / 2).fut(0, 0, 0, .15, .11, .07, nv ? OR : BRONZE, 3, 10).fin(); };

// où une ligne de cap (dx, dz), qui passe à v0 de l'axe au droit de n, coupe la face située à v ; et de combien elle s'y élargit
const percee = (n, dx, dz, v, v0 = 0) => { const c = dx * n.nx + dz * n.nz, t = Math.abs(c) < .4 ? 0 : (v - v0) / c; return { ...n, x: n.x + dx * t - n.nx * (v - v0), z: n.z + dz * t - n.nz * (v - v0), k: Math.min(1.7, 1 / Math.max(.4, Math.abs(c))) }; };

/* ---------- les murs, vus comme des conduites ---------- */
export const Rigoles = {
  // chaque suite de pans debout : des points tous les deux mètres, la face intérieure, le niveau de l'eau, et le chemin depuis le bout
  mursDEau_() {
    const L = []; for (const c of this.traces || []) {
      if (c.type !== 'rempart' || !c.F) continue; const n = c.pas.length, ok = k => c.pas[k]?.pret && !c.pas[k].mort, R = []; let cur = null; for (let k = 0; k < n; k++) { if (!ok(k)) { cur = null; continue; } if (!cur) R.push(cur = []); cur.push(k); } const boucle = c.ferme && R.length === 1 && R[0].length === n; if (c.ferme && R.length > 1 && ok(0) && ok(n - 1)) R[0].unshift(...R.pop());
      for (const K of R) { const m = { cle: 'r' + c.id + ':' + K[0], c, boucle, S: [], a: RIGOLE(c.nv).a, b: RIGOLE(c.nv).b, nv: c.nv || 0 }, y0 = TRACES.rempart.ch + RIGOLE(c.nv).y; let u = 0; for (const k of K) { const s = c.pas[k], F = c.F[k], ya = sol(...s.a), yb = sol(...s.b), q = Math.max(2, Math.round(F.l / 1.9)), fin = k === K.at(-1); for (let i = 0; i < q + (fin ? 1 : 0); i++) { const t = i / q, [x, z] = F.P(t), N = F.N(t); m.S.push({ x, z, y: mel(ya, yb, t) + y0, nx: -N[0] * s.e, nz: -N[1] * s.e, u: u + t * F.l, ouvert: i < q && !s.porte_, k }); } u += F.l; } m.L = u;
        if (!boucle) { const av = c.ferme ? c.pas[(K[0] - 1 + n) % n] : c.pas[K[0] - 1], ap = c.ferme ? c.pas[(K.at(-1) + 1) % n] : c.pas[K.at(-1) + 1]; m.breches = [!!av?.mort, !!ap?.mort]; } L.push(m); }
    }
    for (const f of this.forts) if (f.pret) L.push(...this.mursFort_(f)); return L;
  },
  mursFort_(f) {
    const nf = f.nf || 1, { w, d, z0, ch } = NIVEAUX[nf], R = RIG_F(nf), G = portesDe(nf), T = [], coin = nf < 2 ? 1.6 : 2.4, large = nf < 2 ? 2.4 : 4, tours = (f.occ || []).filter(o => o[2] > 2.4); let u = 0; for (const [u0, v0, u1, v1, a] of [[-w, d, w, d, 0], [w, d, w, z0, Math.PI / 2], [w, z0, -w, z0, Math.PI], [-w, z0, -w, d, -Math.PI / 2]]) {
      const l = Math.hypot(u1 - u0, v1 - v0), q = Math.round(l / 1.6), du = (u1 - u0) / l, dv = (v1 - v0) / l; for (let i = 0; i < q; i++) { const s = i / q * l, p = s + l / q / 2, [x, z] = monde(f, u0 + du * s, v0 + dv * s), [px, pz] = monde(f, u0 + du * p, v0 + dv * p), [ix, iz] = [-S(a), -C(a)], pres = m => p < coin + m || p > l - coin - m || G.some(([gu, gv, c, e]) => Math.abs(S(c - a)) < .1 && C(c - a) > 0 && Math.abs((gu - u0) * du + (gv - v0) * dv - p) < e + coin + m); T.push({ x, z, y: f.y + ch + R.y, nx: ix * C(f.ry) + iz * S(f.ry), nz: -ix * S(f.ry) + iz * C(f.ry), u: u + s, ouvert: !pres(0), serre: pres(large) || tours.some(o => Math.hypot(o[0] - px, o[1] - pz) < o[2] + 1.3), mort: !!(f.pans?.nf === nf && f.pans.some(o => o.mort) && this.panDe(f, px, pz).mort) }); } u += l;
    }
    const base = { f, a: R.a, b: R.b, nv: nf > 2 ? 1 : 0 }, n = T.length; if (!T.some(p => p.mort)) return [{ ...base, cle: 'f' + this.idFort_(f) + ':0', boucle: true, S: [...T, { ...T[0], u, ouvert: false }], L: u }];
    const i0 = T.findIndex((p, i) => p.mort && !T[(i + 1) % n].mort), L = []; if (i0 < 0) return L; let m = null; for (let k = 1; k <= n; k++) { const i = (i0 + k) % n, p = T[i], v = p.u + (i0 + k >= n ? u : 0); if (p.mort) { if (m) { m.S.push({ ...p, u: v, ouvert: false }); m = null; } continue; } if (!m) L.push(m = { ...base, cle: 'f' + this.idFort_(f) + ':' + i, S: [], breches: [true, true] }); m.S.push({ ...p, u: v }); } for (const m of L) { const v = m.S[0].u; for (const p of m.S) p.u -= v; m.L = m.S.at(-1).u; } return L;
  },
  idFort_(f) { return f.id_ ??= Math.round(f.x * 7 + f.z * 13); },
  // le point d'un mur le plus proche ; dedans : de quel côté l'on se trouve
  surMur_(m, x, z) {
    let r = null, d0 = 1e9; for (let i = 0; i + 1 < m.S.length; i++) { const p = m.S[i], q = m.S[i + 1]; if (!p.ouvert || p.serre) continue; const dx = q.x - p.x, dz = q.z - p.z, t = borne(((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz || 1), 0, 1), a = p.x + dx * t, b = p.z + dz * t, d = Math.hypot(a - x, b - z); if (d < d0) { d0 = d; r = { x: a, z: b, y: mel(p.y, q.y, t), nx: p.nx, nz: p.nz, u: mel(p.u, q.u, t), d, k: p.k }; } }
    if (r) r.dedans = (x - r.x) * r.nx + (z - r.z) * r.nz > 0; return r;
  },
  prochainMur_(M, x, z, max) { let r = null; for (const m of M) { const n = this.surMur_(m, x, z); if (n && n.d < (m.f ? 21 : max) && (!m.f || !n.dedans) && (!r || n.d < r.n.d)) r = { m, n }; } return r; },

  /* ----- qui touche quoi ? ----- */
  // le pas s passe-t-il par-dessus le mur m ?
  croiseMur_(s, m) { const F = s.trace?.F?.[s.k] || courbe([s.a, s.b], 0, false), Q = [0, 1, 2, 3, 4, 5].map(i => F.P(i / 5)); let e = null; for (let i = 0; i + 1 < m.S.length && !e; i++) { const p = m.S[i], q = m.S[i + 1]; if (!p.ouvert || Math.abs(p.x - s.x) + Math.abs(p.z - s.z) > 14) continue; const dx = q.x - p.x, dz = q.z - p.z; for (let j = 0; j < 5; j++) { const [ax, az] = Q[j], bx = Q[j + 1][0] - ax, bz = Q[j + 1][1] - az, D = bx * dz - bz * dx; if (Math.abs(D) < .1) continue; const t = ((p.x - ax) * dz - (p.z - az) * dx) / D, v = ((p.x - ax) * bz - (p.z - az) * bx) / D; if (t < 0 || t >= 1 || v < 0 || v >= 1) continue; const l = Math.hypot(bx, bz); e = { s, bout: null, i: s.k + (j + t) / 5, m, dx: bx / l, dz: bz / l, n: { x: p.x + dx * v, z: p.z + dz * v, y: mel(p.y, q.y, v), nx: p.nx, nz: p.nz, u: mel(p.u, q.u, v), d: 0, k: p.k } }; break; } } return e; },
  // les bouts libres d'un aqueduc posés contre un mur, et les pans qui le traversent
  contacts_(K, M) {
    const L = [], B = this.batis.filter(b => b.camp && b.pret && !b.mort && !b.trace && (b.genre === 'citerne' || BATIS[b.genre]?.debit)); for (const s of K) for (const bout of [0, 1]) { const q = bout ? s.b : s.a; if (K.some(t => t !== s && [t.a, t.b].some(u => Math.hypot(u[0] - q[0], u[1] - q[1]) < 1.2)) || B.some(b => Math.hypot(b.x - q[0], b.z - q[1]) < b.r + 3.4)) continue; const r = this.prochainMur_(M, q[0], q[1], 6.2); if (!r || !r.m.f && this.croiseMur_(s, r.m)) continue; const k = r.m.f ? L.findIndex(c => c.m === r.m) : -1; if (k < 0) L.push({ s, bout, i: s.k + bout, ...r }); else if (r.n.d < L[k].n.d) L[k] = { s, bout, i: s.k + bout, ...r }; } // un seul raccord par fort
    for (const m of M) if (!m.f) for (const s of K) {
      if (L.some(q => q.s === s && q.m === m)) continue; const e = this.croiseMur_(s, m); if (e) L.push(e);
    }
    return L;
  },
  // l'eau gagne de proche en proche : la source, l'aqueduc, le mur, un autre aqueduc
  courirMurs_(P) {
    const M = this.murs_ = this.mursDEau_(), file = [], long = q => q.K.some(s => !s.avant) ? q.K.reduce((v, s) => v + s.l, 0) / VITE : 0, entrer = (q, c, t) => { const m = c.m; if (!m.E) { m.E = []; m.t = t; m.src = new Set(); file.push(m); } m.E.push(c); for (const s of q.src) m.src.add(s); }; for (const q of P) { q.C = this.contacts_(q.K, M); q.src = q.S; q.t = 0; }
    for (const q of P) if (q.S.length) for (const c of q.C) entrer(q, c, long(q)); const vus = new Set(P.filter(q => q.S.length)); while (file.length) { const m = file.shift(); for (const q of P) { if (vus.has(q)) continue; const V = q.C.filter(c => c.m === m); if (!V.length) continue; vus.add(q); q.via = V.map(c => ({ x: c.bout === null ? c.n.x : (c.bout ? c.s.b : c.s.a)[0], z: c.bout === null ? c.n.z : (c.bout ? c.s.b : c.s.a)[1], fort: m.f, m })); q.src = [...m.src]; q.t = m.t + (this.rigoles?.get(m.cle)?.plein >= 1 ? 0 : Math.min(...V.map(c => this.chemin_(m, c.n.u))) / VITE); for (const c of q.C) if (c.m !== m && !c.m.E) entrer(q, c, q.t + long(q)); } }
    // une citerne au pied d'un mur qui coule s'y remplit sans rien d'autre
    for (const m of M) if (m.E) { m.cit = []; for (const b of this.batis) if (b.genre === 'citerne' && b.camp && b.pret && !b.mort) { const n = this.surMur_(m, b.x, b.z); if (n && n.dedans && n.d < b.r + 6.2 && !P.some(q => q.C.some(c => c.m === m) && q.D.includes(b))) m.cit.push({ b, n }); } }
    this.nouer_(M, P); return M;
  },
  chemin_(m, u) { let d = 1e9; for (const c of m.E) { let e = Math.abs(u - c.n.u); if (m.boucle) e = Math.min(e, m.L - e); d = Math.min(d, e); } return d; },
  // les pans où se dresse une échelle : un sur trois, ou le voisin quand un aqueduc passe là
  echelles_(c) { const R = new Set(), n = c.pas.length, G = c.gene, libre = k => k < n && k >= 0 && !G.has(k) && !c.pas[k].porte_; for (const s of c.pas) if (s.k % 3 === 1 || n < 3) { const k = !G?.has(s.k) ? s.k : [1, -1, 2, -2].map(d => s.k + d).find(libre) ?? s.k; R.add(k); } return R; },
  ecarterEchelles_() { const N = new Map(); for (const { m, n } of this.noeuds_) for (const s of m.c.pas) if (Math.hypot(s.x - n.x, s.z - n.z) < 3.8) (N.get(m.c) || N.set(m.c, new Set()).get(m.c)).add(s.k); for (const [c, G] of N) { const E = this.echelles_(c); c.gene = new Set([...(c.gene || []), ...G]); if ([...this.echelles_(c)].join() !== [...E].join()) c.sale = true; } },
  // l'aqueduc monte ou descend en douceur pour arriver au niveau du bassin
  lierMurs_(P) {
    this.ecarterEchelles_(); this.nouerMurs_(P);
    const par = new Map(); for (const q of P) for (const c of q.C) { const T = c.s.trace; if (!par.has(T)) par.set(T, []); par.get(T).push({ i: c.i, h: c.n.y + (c.m.E?.includes(c) ? .10 : -.20), bout: c.bout, m: c.m, n: c.n }); }
    for (const c of this.traces || []) { if (!TRACES[c.type].eau) continue; const L = (par.get(c) || []).sort((a, b) => a.i - b.i), V = c.voies = L.length ? c.voies || [] : []; c.liens = L; const cle = [...L.map(q => [q.i.toFixed(2), q.h.toFixed(2), q.bout, q.n.x.toFixed(1), q.n.z.toFixed(1), q.m.nv, q.m.f?.douves ? 1 : 0].join()), ...V.map(v => [v.k, v.i0, v.g, v.vers ? 1 : 0, v.vide ? 'v' : v.h.toFixed(2) + v.b.map(t => t.toFixed(1)).join(' ')].join())].join(';');
      if (cle !== (c.cleM || '')) { c.cleM = cle; c.H = this.niveaux(c.P, 1, [...V.filter(v => !v.vide).map(v => ({ i: v.k, h: v.h + (v.vers ? .10 : -.10) })), ...L.filter(q => q.m.f)].sort((a, b) => a.i - b.i)); c.sale = true; } this.tenirPiles_(c, this.sautes_(c).pile); }
  },

  /* ----- le raccord d'un fort : du dernier pilier à ses murs ----- */
  // B : la pierre, E : l'eau, et alors un seul bout à la fois : celui d'où elle part, ou celui où elle arrive. Rend les nappes qui débordent dans les douves
  raccorder_(B, E, c, fin, arrive) {
    const nT = c.pas.length, N = []; for (const { bout, h, m, n } of c.liens) {
      if (!m.f) continue; const s = c.pas[bout ? nT - 1 : 0]; if (E && (bout !== fin || !s.eau) || !s.pret || s.mort) continue;
      const p = c.P[bout ? nT : 0], v = -.7, g = [n.x + n.nx * v, n.z + n.nz * v], l = Math.hypot(g[0] - p[0], g[1] - p[1]), d = arrive ? c.D[nT] : 0; if (l < .3) continue; const ou = w => percee(n, (g[0] - p[0]) / l, (g[1] - p[1]) / l, w, v);
      // jusqu'au fort, une seule grande arche par-dessus les douves ; sans douves, un pilier la soutient au milieu
      const F = courbe([p, g], 0, false), D = m.f.douves, nv = c.nv || 0, T = []; if (D) for (let i = 1; i < 40; i++) { const [x, z] = F.P(i / 40); if (D.pris.has((Math.round(z) + LZ) * NX + Math.round(x) + LX)) T.push(i / 40); } const t = T[T.length >> 1], [x, z] = F.P(t || .5), Q = F.N(t || .5), ry = Math.atan2(g[0] - p[0], g[1] - p[1]);
      if (B) { for (let i = 1; i < 6; i++) for (const a of this.arbresSous(...F.P(i / 6), 2.2)) this.abattre(a, true); if (D) pans.aqueduc(B, F, h, h, 0, false, nv, Math.min(5.2, l * .30, h - sol(...p) - 1.6)); else { for (const [a, b] of [[p, [x, z]], [[x, z], g]]) pans.aqueduc(B, courbe([a, b], 0, false), h, h, 0, false, nv); pilier(B, x, z, h, ry, false, nv); } { const v = m.f.nf > 1 ? -1.72 : -1.3, q = ou(v); bouche(B, q, v, m.nv, -1, q.k); } if (t) for (const q of [-1, 1]) B.repere(x + Q[0] * q * .86, h, z + Q[1] * q * .86, ry).boite(0, .02, 0, .50, .30, 1.5, nv ? MARBRE : CALC2, 3).fin(); }
      if (E) { for (let i = 0; i < 4; i++) { const a = arrive ? i / 4 : 1 - i / 4, b = arrive ? a + .25 : a - .25, A = F.P(a), Z = F.P(b); bandeau(E, [A[0], h + .15, A[1]], [Z[0], h + .15, Z[1]], .5, d + (arrive ? a : -a) * l, d + (arrive ? b : -b) * l); }
        // au-dessus des douves, le conduit laisse déborder une nappe de chaque côté
        if (t && arrive) for (const q of [-1, 1]) { const y = m.f.y - .78; nappe(E, x + Q[0] * q * .60, h + .34, z + Q[1] * q * .60, Q[0] * q, Q[1] * q, .62, y, d + t * l, 1.3); N.push([x + Q[0] * q * 1.9, y, z + Q[1] * q * 1.9, Q[0] * q, Q[1] * q]); } }
    } return N;
  },

  /* ----- la rigole en eau ----- */
  // après chaque changement : ce qui coule se redessine, ce qui n'a pas bougé reste
  coulerMurs_(net) {
    const R = this.rigoles ??= new Map(), M = this.murs_ || [], vus = new Set(), mere = k => k.split(':')[0], A = new Map(); for (const [k, r] of R) if (r.long * r.plein > (A.get(mere(k)) || 0)) A.set(mere(k), r.long * r.plein); let neuf = 0; for (const m of M) {
      if (!m.E) continue; vus.add(m.cle); const cle = [m.S.length, m.L.toFixed(1), m.nv, m.breches, m.c ? m.c.pas.map(s => s.porte_ ? 1 : 0).join('') : m.f.nf, ...m.E.map(c => c.n.u.toFixed(1) + (c.bout === null ? 'x' : c.n.dedans ? 'i' : 'e')), ...this.partants_(m).map(q => 'p' + q.n.u.toFixed(1)), ...m.cit.map(q => q.n.u.toFixed(1)), ...this.noeuds_.filter(o => o.m === m).map(o => o.cle)].join('|'), av = R.get(m.cle); if (av?.cle === cle) continue; if (av) this.tarirMur_(av); else if (!net) neuf++; const deja = A.get(mere(m.cle)); R.set(m.cle, this.dessinerRigole_(m, cle, net ? 1 : deja ? Math.min(1, deja / m.L) : -m.t * VITE / Math.max(20, m.L / 2)));
    }
    for (const [k, r] of R) if (!vus.has(k)) { this.tarirMur_(r); R.delete(k); } if (neuf && !this.murDit_) { this.murDit_ = true; this.dire('info', 'L’eau court sur les murs : un aqueduc peut repartir de n’importe quel pan.'); }
  },
  // les aqueducs qui repartent de ce mur
  partants_(m) { const L = []; for (const c of this.traces || []) for (const q of c.liens || []) if (q.m === m && !m.E.some(e => e.s.trace === c && Math.abs(e.i - q.i) < .01)) L.push(q); return L; },
  tarirMur_(r) { this.sc.remove(r.w); r.w.geometry.dispose(); if (r.p) { this.sc.remove(r.p); r.p.geometry.dispose(); } this.M.vives?.oter(r.lot); },
  dessinerRigole_(m, cle, plein) {
    const E = new Bati(), P = new Bati(), T = [], w = (m.b - m.a) / 2, o = m.a + w, d = u => this.chemin_(m, u), N = m.c ? this.noeuds_.filter(o => o.m === m) : [], J = Jaillir, G = new Map(), lot = (x, z) => { const k = Math.round(x / 34) + ',' + Math.round(z / 34); return G.get(k) || G.set(k, { L: [], x: Math.round(x / 34) * 34, z: Math.round(z / 34) * 34 }).get(k); }, sons = [];
    // la rigole s'arrête au bord de chaque bassin
    const hors = (a, b) => { let I = [[a, b]]; for (const { n } of N) for (const x of m.boucle ? [n.u, n.u - m.L, n.u + m.L] : [n.u]) I = I.flatMap(([p, q]) => x + LB <= p || x - LB >= q ? [[p, q]] : [[p, x - LB], [x + LB, q]].filter(([p, q]) => q - p > .02)); return I; }, entre = (p, q, t) => ({ ...p, x: mel(p.x, q.x, t), z: mel(p.z, q.z, t), y: mel(p.y, q.y, t), u: mel(p.u, q.u, t) });
    for (let i = 0; i + 1 < m.S.length; i++) { const p = m.S[i], q = m.S[i + 1], l = q.u - p.u; if (!p.ouvert) continue; for (const [u0, u1] of N.length ? hors(p.u, q.u) : [[p.u, q.u]]) { const a = u0 > p.u ? entre(p, q, (u0 - p.u) / l) : p, b = u1 < q.u ? entre(p, q, (u1 - p.u) / l) : q, u = (u0 + u1) / 2, s = d(u0) <= d(u1); T.push([d(u), s ? a : b, s ? b : a, p, Math.abs(u1 - u0)]); } }
    for (const o of N) T.push([d(o.n.u) - .5, o]); T.sort((a, b) => a[0] - b[0]);
    // un fort garde ses petits regards ; un rempart a ses châteaux d'eau
    const REG = m.c ? [] : [...m.E, ...this.partants_(m), ...m.cit].map(({ n, bout, dx, dz }) => bout === null ? { n: percee(n, dx, dz, m.a + .56), devant: true } : { n: { ...n, k: 1 }, devant: n.dedans });
    for (const { n, devant } of REG) { regard(P, n, m.a, m.nv, devant, LR * n.k); const x = n.x + n.nx * (m.a + .5), z = n.z + n.nz * (m.a + .5), L = lot(x, z).L; J.ronds(L, x, n.y + HR + .02, z, 5, { t: .42, r: .45, vie: 1.1, op: .5 }); J.gouttes(L, x, n.y + HR, z, 9, { v: 1.2, r: .4, vie: .36, t: .055, fond: n.y + HR - .02 }); sons.push({ x, z, f: .5, r: 32 }); }
    let k = 0; for (const [u, a, b, n, l] of T) { if (!b) { this.eauNoeud_(E, a, lot, sons); continue; } couloir(E, a, b, m.a + .01, m.b - .01, Math.max(0, u - l / 2), u + l / 2); if (k++ % 9 === 4) { const x = mel(a.x, b.x, .5) + n.nx * (m.b + .2), z = mel(a.z, b.z, .5) + n.nz * (m.b + .2), y = sol(x, z); J.gouttes(lot(x, z).L, x, a.y - .1, z, 3, { v: .04, r: .05, vie: Math.sqrt(2 * Math.max(.5, a.y - y) / 8), t: .05, jeu: .06, fond: y, op: .8 }); } if (k % 16 === 8) sons.push({ x: a.x, z: a.z, f: .24, r: 26 }); }
    for (const { n } of REG) regardEau(E, n, m.a, m.b, LR * n.k);
    // au bord d'une brèche, l'eau se jette dans le vide
    if (m.breches) for (const e of [0, 1]) { if (!m.breches[e]) continue; const p = e ? m.S.at(-1) : m.S[0], q = e ? m.S.at(-2) : m.S[1], l = Math.hypot(p.x - q.x, p.z - q.z) || 1, ux = (p.x - q.x) / l, uz = (p.z - q.z) / l, r = m.f ? .1 : 2.2, v = m.f ? o : 1.0, x = p.x + ux * r + p.nx * v, z = p.z + uz * r + p.nz * v, y1 = sol(x + ux, z + uz) + .05; nappe(E, x, p.y, z, ux, uz, .30, y1, d(p.u), 1.1); const L = lot(x, z).L; J.gouttes(L, x + ux * 1.1, y1, z + uz * 1.1, 22, { v: 1.9, r: .3, dx: ux * .5, dz: uz * .5, vie: .5, t: .08, fond: y1 - .1 }); J.ronds(L, x + ux * 1.2, y1 + .06, z + uz * 1.2, 5, { t: .9, r: .4, op: .4 }); J.brume(L, x + ux * 1.1, y1 + .3, z + uz * 1.1, 3, { t: .7, op: .16 }); sons.push({ x, z, f: .7, r: 40 }); }
    for (const { b, n } of m.cit) { const no = N.find(o => o.cit.includes(b)), f = no ? this.becNoeud_(no, b) : [n.x + n.nx * (m.a + 1.0), n.z + n.nz * (m.a + 1.0)]; const g = entree(f, b), X = f[0] + g.ux * (g.l + .6), Z = f[1] + g.uz * (g.l + .6), e = lot(X, Z).L; if (!no) verser(P, null, f, n.y - .20, b, 0); verser(null, E, f, n.y - .19, b, d(n.u)); J.gouttes(e, X, g.y, Z, 26, { v: 1.8, r: .34, dx: g.ux * .5, dz: g.uz * .5, vie: .5, t: .08, fond: g.y }); J.brume(e, X, g.y + .3, Z, 4, { t: .8, r: .4, op: .18 }); sons.push({ x: X, z: Z, f: .7, r: 40 }); }
    const nom = 'ri' + m.cle.replace(/\W/g, '-'); let j = 0; if (this.M.vives) { for (const e of G.values()) this.M.vives.poser(nom + '_' + j++, e.x, e.z, 24, e.L, 1.1); for (const s of sons) this.M.vives.sons.push({ ...s, cle: nom }); }
    const g = E.geo(); g.userData.bords = []; const W = new THREE.Mesh(g, matBati); W.receiveShadow = true; this.sc.add(W); const r = { cle, w: W, p: null, lot: nom, n: g.index.count, plein, long: m.L, L: Math.max(20, m.L / 2) }; if (plein < 1) g.setDrawRange(0, Math.floor(r.n * Math.max(0, plein) / 6) * 6); if (P.p.length) { const h = P.geo(); h.userData.bords = []; r.p = new THREE.Mesh(h, matBati); r.p.castShadow = r.p.receiveShadow = true; this.sc.add(r.p); } return r;
  },
  // la pierre des rigoles d'un fort : elle suit ses murs et ses brèches
  tenirRigoles(dt) {
    this.pasR_ = (this.pasR_ || 0) + 1;
    for (const r of this.rigoles?.values() || []) if (r.plein < 1) { r.plein = Math.min(1, r.plein + dt * VITE / r.L); r.w.geometry.setDrawRange(0, Math.floor(r.n * Math.max(0, r.plein) / 6) * 6); }
    if ((this.rigT = (this.rigT || 0) - dt) > 0) return; this.rigT = .5; const F = this.rigF ??= new Map(), V = this.forts.filter(f => f.pret); for (const f of V) { const cle = [f.nf || 1, f.x, f.z, f.ry, f.y, f.pans?.nf === (f.nf || 1) ? f.pans.map(p => p.mort ? 1 : 0).join('') : ''].join(), av = F.get(f); if (av?.cle === cle) continue; if (av) { this.sc.remove(av.m); av.m.geometry.dispose(); } this.eauSale = true; F.set(f, { cle, m: this.rigoleFort_(f) }); } for (const [f, r] of F) if (f.mort || !V.includes(f)) { this.sc.remove(r.m); r.m.geometry.dispose(); F.delete(f); this.eauSale = true; }
  },
  rigoleFort_(f) {
    const B = new Bati(), nv = f.nf > 2 ? 1 : 0, M = nv ? MARBRE : CALC2, L = nv ? OR : MARBRE; for (const m of this.mursFort_(f)) { let i = 0; const { a, b } = m; while (i + 1 < m.S.length) { if (!m.S[i].ouvert) { i++; continue; } let j = i; while (j + 1 < m.S.length && m.S[j].ouvert && m.S[j].nx === m.S[i].nx && m.S[j].nz === m.S[i].nz && m.S[j].u - m.S[i].u < 6.5) j++; const p = m.S[i], q = m.S[j], A = [p.x, p.z], Z = [q.x, q.z], l = Math.hypot(Z[0] - A[0], Z[1] - A[1]) || 1, s = ((Z[1] - A[1]) * p.nx - (Z[0] - A[0]) * p.nz) / l > 0 ? 1 : -1, y = p.y, bi = (u0, u1, y0, y1, c, k) => biais(B, A, Z, s > 0 ? u0 : -u1, s > 0 ? u1 : -u0, y + y0, y + y1, y + y0, y + y1, c, k); B.graine(); bi(a - .1, b - .16, -.52, -.34, M, 3); bi(a - .1, b + .16, -.34, -.14, M, 7); bi(b, b + .16, -.14, .16, L, 3); i = j; } }
    const m = new THREE.Mesh(B.geo(), matBati); m.geometry.userData.bords = []; m.castShadow = m.receiveShadow = true; this.sc.add(m); return m;
  },

  /* ----- tracer en s'aidant des murs ----- */
  // un tracé qui finit au pied d'un rempart s'y accroche
  accrocherMur_(L) {
    if (L.length < 2) return L; const k = this.t + ':' + this.batis.length; if (this.mursK_ !== k) { this.mursK_ = k; this.mursV_ = this.mursDEau_().filter(m => m.c); } const M = this.mursV_; if (!M.length) return L; const pris = p => this.batis.some(b => b.camp && !b.trace && !b.tourDe && (b.genre === 'citerne' || BATIS[b.genre]?.debit) && Math.hypot(b.x - p[0], b.z - p[1]) < b.r + 6) || this.batis.some(b => b.genre === 'aqueduc' && !b.mort && [b.a, b.b].some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 3.2));
    const un = P => { const p = P.at(-1); if (pris(p)) return P; const r = this.prochainMur_(M, p[0], p[1], 7.5); if (!r) return P; const n = this.posteMur_(r.m, r.n), loin = P.findLast(q => Math.hypot(q[0] - n.x, q[1] - n.z) > 5) || P[0], c = (loin[0] - n.x) * n.nx + (loin[1] - n.z) * n.nz > 0 ? 1 : -1, g = [n.x + n.nx * c * 3.1, n.z + n.nz * c * 3.1], Q = P.slice(0, -1); while (Q.length > 1 && (Math.hypot(Q.at(-1)[0] - n.x, Q.at(-1)[1] - n.z) < 6.5 || ((Q.at(-1)[0] - n.x) * n.nx + (Q.at(-1)[1] - n.z) * n.nz) * c < 0 && Math.hypot(Q.at(-1)[0] - n.x, Q.at(-1)[1] - n.z) < 12)) Q.pop(); return [...Q, g]; };
    return un(un(L).reverse()).reverse();
  },
  // le chemin le plus court passe-t-il par un mur ? [les morceaux à bâtir, leur longueur]
  parLeMur_(s, d, max) {
    if (d.genre !== 'citerne') return null; const coule = m => this.murs_?.some(q => q.cle === m.cle && q.E); let r = null; for (const m of this.mursDEau_()) {
      const n1 = this.surMur_(m, s.x, s.z), n2 = this.surMur_(m, d.x, d.z), e = m.f ? 17 : 3.1, eau = coule(m); if (!n1 || !n2 || n2.dedans !== !m.f || !eau && (n1.dedans || Math.abs(n1.u - n2.u) < 24)) continue; const direct = !m.f && n2.d < d.r + 6.2; if (eau && direct) return null; const l1 = eau ? 0 : Math.max(0, n1.d - s.r - e), l2 = direct ? 0 : Math.max(0, n2.d - d.r - e), l = l1 + l2; if (l > max - 12 || r && l >= r.l) continue; const L = [];
      const roche = k => { if (!m.f) return false; for (let i = 5; i < 17; i++) { const x = k.x + k.nx * c_ * i, z = k.z + k.nz * c_ * i; if (bloque(x, z) && !m.f.douves?.pris.has((Math.round(z) + LZ) * NX + Math.round(x) + LX) && !this.arbresSous(x, z, 2.2).length) return true; } return false; }, c_ = -1;
      const jambe = (q, n, c) => { for (const sur of m.f ? [1, 0] : [0]) for (const o of [0, 5, -5, 11, -11, 18, -18]) { const k = m.S.reduce((a, b) => b.ouvert && Math.abs(b.u - n.u - o) < Math.abs(a.u - n.u - o) ? b : a, m.S.find(b => b.ouvert)); if (k.serre || sur && roche(k)) continue; const b = [k.x + k.nx * c * e, k.z + k.nz * c * e], v = Math.hypot(b[0] - q.x, b[1] - q.z) || 1, a = [q.x + (b[0] - q.x) / v * (q.r + 2.4), q.z + (b[1] - q.z) / v * (q.r + 2.4)], P = this.tracerEntre('aqueduc', a, b); if (this.passe('aqueduc', P)) return this.piliers('aqueduc', P); } return null; };
      if (!eau) { const Q = jambe(s, n1, -1); if (!Q || Q.length < 2) continue; L.push(Q); } if (!direct) { const Q = jambe(d, n2, m.f ? -1 : 1); if (!Q || Q.length < 2) continue; L.push(Q); } if (L.length) r = { l, L };
    } return r;
  },
  // un rempart en eau plus proche du fort que la source ? l'aqueduc en repart
  depuisMur_(f, max) {
    let r = null; for (const m of this.murs_ || []) { if (!m.c || !m.E) continue; const q = this.surMur_(m, f.x, f.z); if (!q) continue; for (const b of this.arriveeFort(f, q.x, q.z).filter((p, i) => i % 3 === 0).slice(0, 5)) { const n = this.surMur_(m, ...b), l = n.d; if (l > max - 12 || r && l >= r.l) continue; const c = n.dedans ? 1 : -1, P = this.tracerEntre('aqueduc', [n.x + n.nx * c * 3.1, n.z + n.nz * c * 3.1], b); if (this.passe('aqueduc', P)) r = { l, P }; } } return r;
  },
  // un mur, une source ou un aqueduc en eau au bout de ce tracé ? 2 : il coule déjà, 1 : il attend l'eau
  murAuBout_(p) { const r = this.prochainMur_(this.murs_ || this.mursDEau_(), p[0], p[1], 6.2); return !r ? 0 : r.m.E ? 2 : 1; },
  traverseMur_(Q) { const M = this.murs_ || []; for (let i = 1; i < Q.length; i++) { const s = { k: i - 1, a: Q[i - 1], b: Q[i], x: (Q[i][0] + Q[i - 1][0]) / 2, z: (Q[i][1] + Q[i - 1][1]) / 2 }, L = this.contacts_([s], M).filter(q => q.bout === null); if (L.length) return L[0].m.E ? 2 : 1; } return 0; },
  ditMur(s) { if (s.trace.type !== 'rempart' || !s.pret) return ''; const m = this.murs_?.find(m => m.c === s.trace && m.S.some(p => p.k === s.k)); return m?.E ? '<p>L’eau court dans sa rigole. Un aqueduc peut repartir d’ici.</p>' : '<p>Fais-y arriver un aqueduc : ce mur portera l’eau tout autour.</p>'; },
};
