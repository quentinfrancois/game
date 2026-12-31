// Là où un aqueduc touche un rempart : un château d'eau rond, accolé au mur. L'aqueduc y arrive sous n'importe quel angle ; l'eau traverse le chemin de ronde
// à ciel ouvert, dans un caniveau de pierre, tombe de l'autre côté dans un second bassin, et de là part la rigole, à gauche et à droite.
import * as THREE from '../lib/three.module.min.js'; import { sol, obstacle } from './monde.js'; import { Bati, matBati, CALC, CALC2, MARBRE, OR, BRONZE, BRIQUE, BLEU, ROUGE } from './bati.js';
import { TRACES, RIGOLE, FLOT, biais, courbe, pans, pilier, entree, verser } from './reseau.js'; import { majPassages } from './bataille.js'; import { Jaillir } from './vives.js';

const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, mel = (a, b, t) => a + (b - a) * t, borne = (v, a, b) => Math.max(a, Math.min(b, v)), HAUT = [0, 1, 0], MOUL = [.70, .645, .54], PALE = [1.16, 1.10, .98], NOIR_ = [.035, .03, .026];
// le bassin : son centre, à partir de l'axe du mur, et son rayon ; ils mordent dans le mur, seul le demi-rond dépasse
const CV = 1.35, RV = nv => nv ? 2.40 : 2.15;

/* ---------- la pierre ---------- */
const face = (B, P, N, U, col, m) => { const [a, b, c] = P, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = N[0], k = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2], j = k < 0 ? [3, 2, 1, 0] : [0, 1, 2, 3], i = B.v(P[j[0]], N[j[0]], U[j[0]], col, m); for (const q of j.slice(1)) B.v(P[q], N[q], U[q], col, m); B.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
// un arc de margelle, de l'angle a0 à a1 (0 : droit devant, dos au mur)
const margelle = (B, R, a0, a1, r0, r1, y0, y1, col, m) => {
  const n = Math.max(1, Math.ceil((a1 - a0) / .16)), P = (a, r, y) => { const [x, z] = R.P(r * S(a), r * C(a)); return [x, y, z]; }, D = (a, s) => { const [x, z] = R.V(S(a) * s, C(a) * s); return [x, 0, z]; }; B.graine();
  for (let i = 0; i < n; i++) { const a = mel(a0, a1, i / n), b = mel(a0, a1, (i + 1) / n); face(B, [P(a, r1, y0), P(b, r1, y0), P(b, r1, y1), P(a, r1, y1)], [D(a, 1), D(b, 1), D(b, 1), D(a, 1)], [[a * r1, 0], [b * r1, 0], [b * r1, y1 - y0], [a * r1, y1 - y0]], col, m); face(B, [P(a, r0, y0), P(b, r0, y0), P(b, r0, y1), P(a, r0, y1)], [D(a, -1), D(b, -1), D(b, -1), D(a, -1)], [[a * r1, 0], [b * r1, 0], [b * r1, y1 - y0], [a * r1, y1 - y0]], col, m); face(B, [P(a, r0, y1), P(b, r0, y1), P(b, r1, y1), P(a, r1, y1)], [HAUT, HAUT, HAUT, HAUT], [[a * r1, 0], [b * r1, 0], [b * r1, r1 - r0], [a * r1, r1 - r0]], col, m); }
  for (const [a, s] of [[a0, -1], [a1, 1]]) { const [x, z] = R.V(C(a) * s, -S(a) * s), N = [x, 0, z]; face(B, [P(a, r0, y0), P(a, r1, y0), P(a, r1, y1), P(a, r0, y1)], [N, N, N, N], [[0, 0], [r1 - r0, 0], [r1 - r0, y1 - y0], [0, y1 - y0]], col, m); }
};
// le repère d'un côté du mur : u le long du mur, w vers le dehors du bassin
const repere = (n, g) => { const ox = n.nx * g, oz = n.nz * g, cx = n.x + ox * CV, cz = n.z + oz * CV; return { cx, cz, ox, oz, ry: Math.atan2(ox, oz), V: (u, w) => [oz * u + ox * w, -ox * u + oz * w], P: (u, w) => [cx + oz * u + ox * w, cz - ox * u + oz * w] }; };
// un bout de courbe, de s à t
const morceau = (F, s, t) => s === 0 && t === 1 ? F : { l: F.l * (t - s), P: k => F.P(mel(s, t, k)), V: k => F.V(mel(s, t, k)), N: k => F.N(mel(s, t, k)) };
const angle = (R, x, z) => Math.atan2((x - R.cx) * R.oz - (z - R.cz) * R.ox, (x - R.cx) * R.ox + (z - R.cz) * R.oz);
// jusqu'où tourne la margelle avant de rencontrer le mur ou la lèvre de la rigole
const fin_ = (g, nv) => Math.acos(((g > 0 ? RIGOLE(nv).b + .08 : 1.40) - CV) / (RV(nv) - .13));
// la tour : le même appareil que les contreforts du rempart, un bandeau, une margelle ouverte là où passe un aqueduc
const tour = (B, R, g, ye, nv, ouvert) => {
  const r = RV(nv), [bx, bz] = R.P(0, r), y0 = Math.min(sol(bx, bz), sol(R.cx, R.cz)), b = ye - .30, { cx, cz } = R, L = nv > 1 ? OR : nv ? MOUL : CALC2;
  if (nv) { B.q = .74; B.fut(cx, y0 - 1.6, cz, r + .06, r - .02, 2.3, CALC2, 7, 28, false).fut(cx, y0 + .7, cz, r - .14, r - .18, b - y0 - 1.3, PALE, 7, 28, false); B.q = 1; B.fut(cx, y0 + .66, cz, r + .02, r - .02, .20, MOUL, 3, 28).fut(cx, b - .62, cz, r - .15, r - .15, .40, BLEU, 3, 28, false).fut(cx, b - .72, cz, r - .06, r - .06, .12, L, 3, 28).fut(cx, b - .24, cz, r - .12, r + .06, .24, MOUL, 3, 28); }
  else { B.q = .74; B.fut(cx, y0 - 1.6, cz, r + .16, r - .08, b - y0 + 1.42, CALC, 7, 26, false); B.q = 1; B.fut(cx, b - .20, cz, r - .02, r + .08, .20, CALC2, 3, 28); }
  const m = fin_(g, nv), O = ouvert.map(a => [a - .40, a + .40]).sort((p, q) => p[0] - q[0]); let a = -m; const arc = (p, q) => { if (q - p < .06) return; margelle(B, R, p, q, r - .28, r, ye - .32, ye + .26, nv ? PALE : CALC2, 7); margelle(B, R, p, q, r - .34, r + .07, ye + .26, ye + .36, nv > 1 ? OR : nv ? MOUL : MARBRE, 3); }; for (const [p, q] of O) { arc(a, Math.min(m, p)); a = Math.max(a, q); } arc(a, m);
};
// le caniveau qui traverse le chemin de ronde, entre deux montants ; une dalle au milieu pour les gardes
const caniveau = (B, n, yW, nv) => {
  const M = nv ? MOUL : CALC2, T = nv > 1 ? OR : MARBRE, P = v => [n.x + n.nx * v, n.z + n.nz * v], a = P(-1.62), b = P(1.60), ry = Math.atan2(n.nx, n.nz); B.graine(); for (const q of [-1, 1]) biais(B, a, b, q > 0 ? .36 : -.54, q > 0 ? .54 : -.36, yW - .10, yW + .19, yW - .10, yW + .19, M, 3); biais(B, P(1.30), P(1.72), -.54, .54, yW - .30, yW + .03, yW - .30, yW + .03, M, 3);
  B.repere(n.x, yW, n.z, ry).boite(0, .19, -.12, 1.16, .07, .86, nv ? PALE : CALC, 7); for (const q of [-1, 1]) B.boite(q * .70, -.10, -1.24, .34, 1.02, .62, nv ? PALE : BRIQUE, nv ? 7 : 9).boite(q * .70, .92, -1.24, .46, .13, .74, T, 3).fut(q * .70, 1.05, -1.24, .15, .04, .22, nv ? OR : BRONZE, 3, 10); B.fin();
};
// l'eau ressort plus bas, par une arche dans la face du mur ; g : de quel côté, v : la face
const arche_ = (B, n, g, v, y, nv) => { const M = nv ? MOUL : CALC2; B.repere(n.x + n.nx * v * g, y, n.z + n.nz * v * g, Math.atan2(n.nx * g, n.nz * g)); B.boite(0, -.35, -.02, .96, .72, .22, NOIR_, 3); for (const q of [-1, 1]) B.boite(q * .60, -.35, .04, .26, .74, .34, M, 3); B.boite(0, .39, .05, 1.62, .17, .42, nv > 1 ? OR : M, 3).fin(); };
// des grilles de bronze dans les dalles : on suit du regard l'eau qui passe dessous
const grilles = (B, n, yW, nv) => { B.repere(n.x, yW, n.z, Math.atan2(n.nx, n.nz)).boite(0, -.10, 0, 1.10, .13, 2.30, nv ? MOUL : CALC2, 3); for (const z of [-.62, .30]) { B.boite(0, .02, z, .70, .025, .66, NOIR_, 3); for (let i = 0; i < 5; i++) B.boite((i - 2) * .15, .035, z, .045, .035, .70, BRONZE, 3); } B.fin(); };

/* ---------- l'eau ---------- */
const plan = (E, P, U) => { const [a, b, c] = P, k = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), j = k < 0 ? [3, 2, 1, 0] : [0, 1, 2, 3], i = E.v(P[j[0]], HAUT, U[j[0]], FLOT, 5); for (const q of j.slice(1)) E.v(P[q], HAUT, U[q], FLOT, 5); E.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
// la surface d'un bassin ; cours(u, w) : [le chemin de l'eau, sa place entre les deux bords]
const surface = (E, R, w0, r, ye, cours) => { const t = Math.sqrt(r * r - w0 * w0), N = 10, M = 5, q = (i, j) => { const u = mel(-t, t, i / N), w1 = Math.sqrt(Math.max(0, r * r - u * u)), w = mel(w0, Math.max(w0, w1), j / M), [x, z] = R.P(u, w); return [[x, ye, z], cours(u, w, j / M)]; }; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const L = [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)]; plan(E, L.map(o => o[0]), L.map(o => o[1])); } };
const ruisseler = (E, a, b, w, u0 = 0) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = (b[2] - a[2]) / l * w, nz = -(b[0] - a[0]) / l * w; plan(E, [[a[0] - nx, a[1], a[2] - nz], [b[0] - nx, b[1], b[2] - nz], [b[0] + nx, b[1], b[2] + nz], [a[0] + nx, a[1], a[2] + nz]], [[u0, 0], [u0 + l, 0], [u0 + l, 1], [u0, 1]]); };

export const Jonctions = {
  // un château d'eau se cale loin des tours et des portes ; les échelles, elles, s'écartent
  posteMur_(m, n) {
    if (!m.c) return n; const c = m.c, T = [...this.batis.filter(b => b.tourDe === c && !b.mort), ...c.pas.filter(s => s.porte_ && !s.mort).flatMap(s => [s.a, s.b].map(q => ({ x: q[0], z: q[1] })))]; let r = n, v = 1e9; const essai = (p, q, t) => { const x = mel(p.x, q.x, t), z = mel(p.z, q.z, t), d = Math.hypot(x - n.x, z - n.z); if (d > 15) return; const e = d + (T.some(b => Math.hypot(b.x - x, b.z - z) < 5) ? 20 : 0) + (m.boucle ? 0 : Math.max(0, 4 - Math.min(mel(p.u, q.u, t), m.L - mel(p.u, q.u, t))) * 4); if (e < v - .01) { v = e; r = { ...n, x, z, y: mel(p.y, q.y, t), nx: p.nx, nz: p.nz, u: mel(p.u, q.u, t), k: p.k }; } };
    m.S.forEach((p, i) => { const q = m.S[i + 1]; if (p.ouvert && q) for (const t of [.17, .5, .83]) essai(p, q, t); }); return r;
  },
  // les raccords d'un même endroit partagent un seul château d'eau
  nouer_(M, P) {
    const N = this.noeuds_ = []; for (const q of P) for (const c of q.C) { if (!c.m.c) continue; const n = this.posteMur_(c.m, c.n); let o = N.find(o => o.m === c.m && Math.hypot(o.n.x - n.x, o.n.z - n.z) < 5.4); if (!o) N.push(o = { m: c.m, n, C: [], cit: [] }); o.C.push(c); c.o = o; c.n = { ...o.n, d: c.n.d, dedans: c.n.dedans }; }
    for (const m of M) for (const q of m.cit || []) { if (!m.c) continue; const n = this.posteMur_(m, q.n); let o = N.find(o => o.m === m && Math.hypot(o.n.x - n.x, o.n.z - n.z) < 5.4); if (!o) N.push(o = { m, n, C: [], cit: [] }); o.cit.push(q.b); q.n = o.n; } return N;
  },
  // l'approche : le dernier pilier gardé, l'angle, et le tracé jusqu'à la margelle
  approcher_(T, c, sens, i0, autres) {
    const P = T.P, nT = P.length - 1, n = c.o.n, v = k => (P[k][0] - n.x) * n.nx + (P[k][1] - n.z) * n.nz, borneI = k => k >= 0 && k <= nT && !autres.some(j => sens < 0 ? j < i0 && k < Math.ceil(j) : j > i0 && k > Math.floor(j)); let g = 0; for (let k = i0; borneI(k) && !g; k += sens) if (Math.abs(v(k)) > 2.4) g = Math.sign(v(k)); g ||= c.n.dedans ? 1 : -1;
    const R = repere(n, g), r = RV(c.m.nv); let k = i0; while (borneI(k) && v(k) * g > -2.4 && Math.abs(k - i0) < 5 && !(v(k) * g > 4.3 && Math.hypot(P[k][0] - R.cx, P[k][1] - R.cz) > r + 2.3)) k += sens; if (!borneI(k) || !(v(k) * g > 4.3)) { k -= sens; if (!borneI(k) || Math.hypot(P[k][0] - R.cx, P[k][1] - R.cz) < r + .9 || v(k) * g < 1) return { g, vide: true, k: i0, i0, sens, c, T }; }
    // une seule courbe : elle quitte le pilier dans le fil de l'aqueduc et entre droit dans le bassin
    const p = P[k], max = g > 0 ? fin_(g, c.m.nv) - .42 : .95, a = borne(angle(R, ...p), -max, max), b = R.P(S(a) * (r - .30), C(a) * (r - .30)), [ux, uz] = R.V(-S(a), -C(a)), l = Math.hypot(b[0] - p[0], b[1] - p[1]), av = P[k + sens] || [2 * p[0] - P[k - sens][0], 2 * p[1] - P[k - sens][1]], ap = P[k - sens] || [2 * p[0] - av[0], 2 * p[1] - av[1]], h = Math.hypot(ap[0] - av[0], ap[1] - av[1]) || 1, T0 = [(ap[0] - av[0]) / h, (ap[1] - av[1]) / h], F = courbe([[b[0] - 2 * T0[0] * l, b[1] - 2 * T0[1] * l], p, b, [p[0] + 2 * ux * l, p[1] + 2 * uz * l]], 1, false);
    return { g, a, k, i0, sens, c, T, b, F, n: Math.max(1, Math.round(l / 8.4)) };
  },
  // tout ce que les raccords changent : les niveaux, les piliers qui sautent, les murs qui s'ouvrent. À refaire à chaque passage de l'eau
  nouerMurs_(P) {
    const par = new Map(), N = this.noeuds_ || []; for (const o of N) o.V = []; for (const q of P) for (const c of q.C) if (c.o) { const T = c.s.trace; (par.get(T) || par.set(T, []).get(T)).push(c); }
    for (const [T, L] of par) { const se = T.sens || 1, nT = T.P.length - 1; T.voies = []; for (const c of L) { const au = L.filter(o => o !== c).map(o => o.i), entre = c.m.E?.includes(c), cotes = c.bout === null ? [[-1, Math.floor(c.i)], [1, Math.min(nT, Math.floor(c.i) + 1)]] : c.bout ? [[-1, c.i]] : [[1, c.i]]; for (const [sens, i0] of cotes) { const v = this.approcher_(T, c, sens, i0, au); v.vers = c.bout === null ? sens < 0 === se > 0 : entre || !c.m.E; T.voies.push(v); c.o.V.push(v); } } }
    for (const o of N) { const nv = o.m.nv, yW = o.n.y - RIGOLE(nv).y + .14, yi = o.n.y; o.yW = yW; o.dehors = o.V.some(v => v.g < 0); o.entree = o.V.some(v => v.g < 0 && v.vers); o.ye = o.entree ? yW + .10 : yi - .26; for (const v of o.V) v.h = v.g > 0 ? v.vers ? yi - .10 : yi - .19 : v.vers ? o.ye - .11 : o.ye - .19; o.cle = [o.n.x.toFixed(1), o.n.z.toFixed(1), nv, o.dehors ? o.entree ? 'e' : 's' : 'i', ...o.V.filter(v => !v.vide).map(v => v.g + ':' + v.a.toFixed(2) + (v.vers ? 'v' : '')).sort(), ...o.cit.map(b => 'c' + Math.round(b.x) + ',' + Math.round(b.z))].join('|'); }
    // les murs s'ouvrent au droit du caniveau et du bassin
    const W = new Map(); for (const o of N) (W.get(o.m.c) || W.set(o.m.c, []).get(o.m.c)).push(o); for (const c of this.traces || []) { if (c.type !== 'rempart') continue; const L = (W.get(c) || []).map(o => ({ x: o.n.x, z: o.n.z, bas: Math.sqrt((RV(o.m.nv) - .13) ** 2 - (RIGOLE(o.m.nv).b + .08 - CV) ** 2) - .04, haut: o.entree })), cle = L.map(q => [q.x.toFixed(1), q.z.toFixed(1), q.haut].join()).sort().join(';'); if (cle !== (c.cleT || '')) { c.cleT = cle; c.trous = L; c.sale = true; this.surCaniveau_(c); } }
    this.batirNoeuds_();
    return par;
  },
  // la pierre des châteaux d'eau, d'un seul tenant par endroit
  batirNoeuds_() {
    const D = this.pierresN ??= new Map(), vus = new Set(); for (const o of this.noeuds_) {
      const id = o.m.cle.split(':')[0] + '@' + o.n.x.toFixed(1) + ',' + o.n.z.toFixed(1); vus.add(id); const av = D.get(id); if (av?.cle === o.cle) continue; if (av) this.oterNoeud_(av); const B = new Bati(), { n, yW } = o, nv = o.m.nv, a = g => o.V.filter(v => v.g === g && !v.vide).map(v => v.a), Ri = repere(n, 1);
      tour(B, Ri, 1, n.y, nv, [...a(1), ...o.cit.map(b => { const e = entree([Ri.cx, Ri.cz], b); return angle(Ri, ...e.g); })]); for (const b of o.cit) verser(B, null, this.becNoeud_(o, b), n.y - .19, b, 0);
      if (o.dehors) { tour(B, repere(n, -1), -1, o.ye, nv, a(-1)); if (o.entree) caniveau(B, n, yW, nv); else { arche_(B, n, -1, nv ? 1.52 : 1.46, n.y + .06, nv); arche_(B, n, 1, nv ? 1.46 : 1.42, n.y + .02, nv); grilles(B, n, yW, nv); } }
      const m = new THREE.Mesh(B.geo(), matBati); m.geometry.userData.bords = []; m.castShadow = m.receiveShadow = true; this.sc.add(m); this.M.fixer(m); D.set(id, { cle: o.cle, m, x: n.x, z: n.z }); this.ecarter({ x: n.x, z: n.z });
    }
    for (const [id, q] of D) if (!vus.has(id)) { this.oterNoeud_(q); D.delete(id); }
  },
  oterNoeud_(q) { this.M.detacher(q.m); this.sc.remove(q.m); q.m.geometry.dispose(); majPassages(q.x, q.z, 8); },
  becNoeud_(o, b) { const R = repere(o.n, 1), e = entree([R.cx, R.cz], b), a = angle(R, ...e.g), r = RV(o.m.nv) - .30; return R.P(S(a) * r, C(a) * r); },
  // l'eau d'un château d'eau : le bassin de dehors, le caniveau, la chute, le bassin d'où part la rigole
  eauNoeud_(E, o, lot, sons) {
    const { n, yW, ye } = o, nv = o.m.nv, r = RV(nv) - .24, J = Jaillir, Ri = repere(n, 1), Ro = repere(n, -1), P = (v, u = 0) => [n.x + n.nx * v + n.nz * u, n.z + n.nz * v - n.nx * u], w0 = 1.42 - CV + .01, bouillon = (x, y, z, k = 1) => { const L = lot(x, z).L; J.gouttes(L, x, y, z, Math.round(16 * k), { v: 1.5, r: .30, vie: .42, t: .062, fond: y - .03 }); J.ronds(L, x, y + .02, z, 4, { t: .75, r: .30, vie: 1.3, op: .42 }); J.brume(L, x, y + .22, z, 2, { t: .55, op: .15 * k }); };
    if (o.dehors && o.entree) { surface(E, Ro, -.34, r, ye, (u, w) => { const d = Math.hypot(u, w + .5); return [5 - d, .5 + .42 * u / (d + .4)]; }); const a = P(-.98), b = P(1.70); ruisseler(E, [a[0], ye - .004, a[1]], [b[0], yW + .07, b[1]], .36, 5); this.nappeN_(E, b[0], yW + .07, b[1], n.nx, n.nz, .36, n.y, 7.6, .34); const [x, z] = P(2.06); bouillon(x, n.y, z, 1.1); }
    // l'eau du bassin s'ouvre en deux et file dans la rigole
    surface(E, Ri, w0, r, n.y, (u, w, t) => [Math.abs(u) * 1.1 + .3 * w, .10 + .80 * t]); for (const v of o.V) if (v.g > 0 && v.vers && !v.vide) { const [x, z] = Ri.P(S(v.a) * (r - .3), C(v.a) * (r - .3)); bouillon(x, n.y, z, .7); }
    if (o.dehors && !o.entree) { const [x, z] = P(nv ? -1.62 : -1.56); this.nappeN_(E, x, n.y + .02, z, -n.nx, -n.nz, .40, ye, 0, .30); surface(E, Ro, .12, r, ye, (u, w) => { const d = Math.hypot(u, w); return [d, .5 + .42 * u / (d + .4)]; }); const [X, Z] = P(-1.95); bouillon(X, ye, Z, .8); }
    for (const v of o.V) if (v.g < 0 && v.vers && !v.vide) { const [x, z] = Ro.P(S(v.a) * (r - .3), C(v.a) * (r - .3)); bouillon(x, ye, z, .8); } sons.push({ x: Ri.cx, z: Ri.cz, f: .6, r: 36 });
  },
  nappeN_(E, x, y, z, ux, uz, w, y1, u0, elan) { const n = 5, P = k => { const t = k / n; return [x + ux * elan * t, mel(y, y1, t * t), z + uz * elan * t]; }; let l = u0; for (let k = 0; k < n; k++) { const p = P(k), q = P(k + 1), d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), N = [ux * .7, .7, uz * .7], j = E.v([p[0] - uz * w, p[1], p[2] + ux * w], N, [l, 0], FLOT, 5); E.v([q[0] - uz * w, q[1], q[2] + ux * w], N, [l + d, 0], FLOT, 5); E.v([q[0] + uz * w, q[1], q[2] - ux * w], N, [l + d, 1], FLOT, 5); E.v([p[0] + uz * w, p[1], p[2] - ux * w], N, [l, 1], FLOT, 5); E.i.push(j, j + 1, j + 2, j, j + 2, j + 3); l += d; } },

  /* ----- l'aqueduc, près du mur : ses derniers pas se redessinent ----- */
  // les pas et les piliers remplacés
  sautes_(c) { const pas = new Set(), pile = new Set(); for (const v of c.voies || []) { const croise = v.c.bout === null; if (croise) pas.add(v.c.s.k); if (!this.vivant_(c, v)) continue; if (v.sens < 0) for (let k = v.k; k <= v.i0; k++) { if (k < v.i0) pas.add(k); if (k > v.k || v.vide) pile.add(k); } else for (let k = v.i0; k <= v.k; k++) { if (k < v.k) pas.add(k); if (k < v.k || v.vide) pile.add(k); } } return { pas, pile }; },
  vivant_(c, v) { const x = v.c.bout === null ? 1 : 0, a = v.sens < 0 ? v.k : v.i0 - x, b = v.sens < 0 ? v.i0 - 1 + x : v.k - 1; for (let k = Math.max(0, a); k <= Math.min(c.pas.length - 1, b); k++) if (!c.pas[k].pret || c.pas[k].mort) return false; return true; },
  voieB_(B, c, v, nv) { if (v.vide || !this.vivant_(c, v)) return; const { n, F } = v, h0 = c.H[v.k]; for (let i = 0; i < n; i++) { const a = mel(h0, v.h, i / n), b = mel(h0, v.h, (i + 1) / n), f = morceau(F, i / n, (i + 1) / n); pans.aqueduc(B, f, a, b, c.D[Math.min(v.k, c.D.length - 1)], false, nv); if (i) pilier(B, ...f.P(0), a, Math.atan2(...f.V(0)), false, nv, i); } },
  // se : dans quel sens court l'eau le long du tracé
  voieE_(E, c, v, flot, se) { if (v.vide || !v.c.s.eau || !this.vivant_(c, v)) return; const { n } = v, h0 = c.H[v.k], F = [...Array(n).keys()].map(i => morceau(v.F, i / n, (i + 1) / n)), T = [...F.keys()], l = F.reduce((s, f) => s + f.l, 0); let d = se > 0 ? c.D[v.k] : c.D.at(-1) - c.D[v.k]; if (!v.vers) { T.reverse(); d = Math.max(0, d - l); } for (const i of T) { flot(E, F[i], mel(h0, v.h, i / n), mel(h0, v.h, (i + 1) / n), d, v.vers ? 1 : -1, false); d += F[i].l; } },
  // les gardes passent le caniveau sur sa dalle
  surCaniveau_(c) { for (const ro of c.rondes || []) for (const p of ro.P) { p[7] ??= p[2]; p[2] = p[7] + (c.trous?.some(q => q.haut && Math.hypot(p[0] - q.x, p[1] - q.z) < 1) ? .28 : 0); } },
  // un pilier qui saute ne gêne plus personne
  tenirPiles_(c, pile) { for (const s of c.pas) { if (!s.pret || s.mort) continue; const L = [[s.k, s.a], [s.k + 1, s.b]].filter(([i]) => !pile.has(i)).map(([, p]) => [p[0], p[1], .7]); if (L.join() === s.occ.map(o => o.join()).join()) continue; for (const o of s.occ) obstacle(...o, -1); s.occ = L; for (const o of L) obstacle(...o, 1); majPassages(s.x, s.z, 7); } },
};
// ce qu'un pan de rempart laisse ouvert : [début, fin] de 0 à 1, une fois ôtés les passages (demi : leur demi-largeur, en mètres)
export const percer = (F, trous, demi) => {
  let I = [[0, 1]]; for (const q of trous || []) { const d = demi(q); if (!d) continue; let t = 0, m = 1e9; for (let i = 0; i <= 24; i++) { const [x, z] = F.P(i / 24), e = Math.hypot(x - q.x, z - q.z); if (e < m) { m = e; t = i / 24; } } if (m > 9) continue; const [x, z] = F.P(t), [a, b] = F.V(t); t += ((q.x - x) * a + (q.z - z) * b) / F.l; const p = t - d / F.l, r = t + d / F.l; I = I.flatMap(([u, v]) => r <= u || p >= v ? [[u, v]] : [[u, p], [r, v]].filter(([u, v]) => v - u > .004)); } return I;
};
