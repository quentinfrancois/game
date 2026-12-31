// Les gestes du cheval de Troie. Un corps de planches : chaque pièce tourne autour de son moyeu de bronze, rien ne plie.
// Une pose dit où va le tronc et où se posent les quatre sabots ; les jambes trouvent seules leurs angles, comme celles d'un vrai cheval.
// Unité : la hauteur du modèle (2,3 de la terre aux oreilles). x à gauche, y en haut, z devant. Jambes : avant gauche, avant droite, arrière gauche, arrière droite.
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, RD = Math.PI / 180, borne = (v, a, b) => v < a ? a : v > b ? b : v, lisse = (t, a, b) => { t = borne((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const J = { tronc: [0, 1.2, 0], cou1: [0, 1.46, .55], cou2: [0, 1.69, .70], cou3: [0, 1.90, .83], tete: [0, 2.06, .96], machoire: [0, 1.95, 1.03], oreille: [.055, 2.19, 1.08], epaule: [.178, 1.22, .57], avantbras: [.178, .93, .53], canon: [.178, .60, .56], sabot: [.178, .205, .56], cuisse: [.186, 1.28, -.47], jambe: [.186, .99, -.56], canonP: [.186, .62, -.752], sabotP: [.186, .205, -.735], queue1: [0, 1.5, -.8], queue2: [0, 1.36, -1], queue3: [0, 1.08, -1.08], queue4: [0, .8, -1.09], trappe: [.155, .845, 0], cordes: [0, .88, 0] };
export const OS_T = ['tronc', 'cou1', 'cou2', 'cou3', 'tete', 'machoire', 'oreilleG', 'oreilleD', 'epauleG', 'avantbrasG', 'canonG', 'sabotG', 'epauleD', 'avantbrasD', 'canonD', 'sabotD', 'cuisseG', 'jambeG', 'canonPG', 'sabotPG', 'cuisseD', 'jambeD', 'canonPD', 'sabotPD', 'queue1', 'queue2', 'queue3', 'queue4', 'trappeG', 'trappeD', 'cordes'];
const N = OS_T.length, PIVOT = [0, 1.24, -.50], JAMBES = [8, 12, 16, 20], POINTE = [.735, -.565]; // la pince du sabot, devant et derrière

/* ---------- petites matrices : 9 nombres, ligne par ligne ---------- */
const mul = (a, b) => { const r = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; };
const va = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const RX = a => [1, 0, 0, 0, C(a), -S(a), 0, S(a), C(a)], RY = a => [C(a), 0, S(a), 0, 1, 0, -S(a), 0, C(a)], RZ = a => [C(a), -S(a), 0, S(a), C(a), 0, 0, 0, 1], tourner = (p, w, r) => mul(mul(RY(w * RD), RX(p * RD)), RZ(r * RD));
const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], moins = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], long = a => Math.hypot(a[0], a[1], a[2]), pt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* ---------- une pose ----------
   t : le tronc avance, monte, glisse (z, y, x) ; r : pique du nez, tourne, roule, en degrés, autour des hanches
   n : l'encolure, pièce par pièce, puis la tête (degrés vers le bas) ; w, k : elle tourne et se penche ; g : elle pivote dès la base ; m mâchoire, o oreilles, q queue (relevée, de côté)
   j : quatre jambes [de côté, en haut, devant, bascule du sabot, part du corps] ; à 1, le sabot suit le tronc au lieu de rester au sol
   h : la trappe, c : les cordes */
const REPOS = { t: [0, 0, 0], r: [0, 0, 0], n: [0, 0, 0, 0], w: 0, k: 0, m: 0, o: 0, q: [0, 0], j: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], h: 0, c: 0, g: 0 };
const plat = p => { const q = { ...REPOS, ...p }; return [...q.t, ...q.r, ...q.n, q.w, q.k, q.m, q.o, ...q.q, ...q.j.flatMap(j => [j[0] || 0, j[1] || 0, j[2] || 0, j[3] || 0, j[4] || 0]), q.h, q.c, q.g]; };
export let manque = 0; export const razManque = () => { manque = 0; }; // de combien un sabot a manqué sa place : l'atelier le surveille

export function poser(v, M, o = 0) {
  const R = new Array(N), P = new Array(N), rot = tourner(v[3], v[4], v[5]), dep = [v[2], v[1], v[0]], tr = p => plus(plus(va(rot, moins(p, PIVOT)), PIVOT), dep); R[0] = rot; P[0] = tr(J.tronc);
  const fils = (i, k, par, jp, r) => { P[i] = plus(P[par], va(R[par], moins(k, jp))); R[i] = mul(R[par], r); };
  // l'encolure : quatre pièces qui se partagent le mouvement
  fils(1, J.cou1, 0, J.tronc, tourner(v[6], v[10] * .22 + v[38], v[11] * .2)); fils(2, J.cou2, 1, J.cou1, tourner(v[7], v[10] * .26 + v[38] * .4, v[11] * .25)); fils(3, J.cou3, 2, J.cou2, tourner(v[8], v[10] * .26, v[11] * .25)); fils(4, J.tete, 3, J.cou3, tourner(v[9], v[10] * .26, v[11] * .3)); fils(5, J.machoire, 4, J.tete, RX(v[12] * RD));
  for (const c of [1, -1]) fils(c > 0 ? 6 : 7, [c * J.oreille[0], J.oreille[1], J.oreille[2]], 4, J.tete, tourner(-v[13], c * v[13] * .5, 0));
  // les jambes : l'épaule accompagne, puis genou en avant ou jarret en arrière
  for (let k = 0; k < 4; k++) {
    const av = k < 2, c = k & 1 ? -1 : 1, i = JAMBES[k], q = 16 + k * 5, A = (av ? ['epaule', 'avantbras', 'canon', 'sabot'] : ['cuisse', 'jambe', 'canonP', 'sabotP']).map(n => [c * J[n][0], J[n][1], J[n][2]]), w = v[q + 4], pince = [A[3][0], 0, POINTE[av ? 0 : 1]];
    const rs = RX(v[q + 3] * RD), sol = plus(plus(pince, [v[q], v[q + 1], v[q + 2]]), va(rs, moins(A[3], pince))), corps = tr(plus(A[3], [v[q], v[q + 1], v[q + 2]])), T = [0, 1, 2].map(e => sol[e] + (corps[e] - sol[e]) * w), O = tr(A[0]); let d = moins(T, O), D = long(d) || 1e-6; const L = [0, 1, 2].map(e => long(moins(A[e + 1], A[e]))), y = d.map(e => -e / D);
    let x = va(rot, [1, 0, 0]); const s = pt(x, y); x = [x[0] - y[0] * s, x[1] - y[1] * s, x[2] - y[2] * s]; const lx = long(x); x = x.map(e => e / lx); const z = croix(x, y), B = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; // un repère le long de la jambe : elle plie dans ce plan
    const al = [0, 1, 2].map(e => Math.atan2(A[e + 1][2] - A[e][2], A[e][1] - A[e + 1][1])), D0 = long(moins(A[3], A[0])), tot = L[0] + L[1] + L[2], u = Math.max(0, 1 - D / D0), pl = av ? -1 : 1; let b1 = al[0] * borne(1 - (D / D0 - 1) * 30, 0, 1) + pl * Math.min(1.25, u * 2.1), r = 0, py = 0, pz = 0;
    for (let e = 0; e < 24; e++) { py = -C(b1) * L[0]; pz = S(b1) * L[0]; r = Math.hypot(-D - py, -pz); if (r < (L[1] + L[2]) * .9995) break; b1 *= .8; } if (r > L[1] + L[2]) { manque = Math.max(manque, r - L[1] - L[2]); r = (L[1] + L[2]) * .9999; } const mn = Math.abs(L[1] - L[2]) + .12; if (r < mn) r = mn;
    const g = Math.atan2(-pz, D + py), e2 = Math.acos(borne((L[1] ** 2 + r * r - L[2] ** 2) / (2 * L[1] * r), -1, 1)), b2 = g + (av ? e2 : -e2), qy = py - C(b2) * L[1], qz = pz + S(b2) * L[1], b3 = Math.atan2(-qz, D + qy);
    [b1, b2, b3].forEach((b, e) => { R[i + e] = mul(B, RX(al[e] - b)); }); P[i] = O; P[i + 1] = plus(O, va(B, [0, py, pz])); P[i + 2] = plus(O, va(B, [0, qy, qz])); P[i + 3] = plus(P[i + 2], va(R[i + 2], moins(A[3], A[2])));
    const cr = mul(R[i + 2], RX(v[q + 3] * RD * .6)); R[i + 3] = w < .001 ? rs : melR(rs, cr, w);
  }
  fils(24, J.queue1, 0, J.tronc, tourner(-v[14] * .3, v[15] * .2, 0)); fils(25, J.queue2, 24, J.queue1, tourner(-v[14] * .3, v[15] * .3, 0)); fils(26, J.queue3, 25, J.queue2, tourner(-v[14] * .25, v[15] * .4, 0)); fils(27, J.queue4, 26, J.queue3, tourner(-v[14] * .15, v[15] * .5, 0));
  for (const c of [1, -1]) fils(c > 0 ? 28 : 29, [c * J.trappe[0], J.trappe[1], 0], 0, J.tronc, RZ(c * v[36] * 98 * RD)); fils(30, J.cordes, 0, J.tronc, mul([rot[0], rot[3], rot[6], rot[1], rot[4], rot[7], rot[2], rot[5], rot[8]], [1, 0, 0, 0, 1, 0, 0, 0, 1])); { const e = Math.max(.004, v[37]); R[30] = R[30].map(x => x * e); }
  for (let i = 0; i < N; i++) { const n = OS_T[i], b = /^queue|^cou|^cordes/.test(n) ? n : n.replace(/[GD]$/, ''), q = J[b] || J[n], c = /D$/.test(n) ? -1 : 1, j = [c * q[0], q[1], q[2]], t = moins(P[i], va(R[i], j)), k = o + i * 12; for (let a = 0; a < 3; a++) { M[k + a * 4] = R[i][a * 3]; M[k + a * 4 + 1] = R[i][a * 3 + 1]; M[k + a * 4 + 2] = R[i][a * 3 + 2]; M[k + a * 4 + 3] = t[a]; } }
  return M;
}
// passer d'une orientation à une autre : mélange des axes, puis on les remet d'équerre
function melR(a, b, t) { const m = a.map((v, i) => v + (b[i] - v) * t); let y = [m[1], m[4], m[7]], z = [m[2], m[5], m[8]]; const ly = long(y) || 1; y = y.map(e => e / ly); let x = croix(y, z); const lx = long(x) || 1; x = x.map(e => e / lx); z = croix(x, y); return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; }

/* ---------- les allures ---------- */
// le pas d'un cheval : l'arrière gauche, l'avant gauche, l'arrière droit, l'avant droit ; toujours deux ou trois sabots par terre
function allure(u, { L, B, haut, ph, bas, coup, nuque, roulis }) {
  const w = TAU * u, pied = k => { let v = u - ph[k]; v -= Math.floor(v); const a = L * B * .5, av = k < 2; if (v < B) { const t = v / B, l = lisse(t, .72, 1); return [0, 0, a - 2 * a * t, 30 * l, 0]; } // posé : il recule sous le corps, puis roule sur la pince
    const t = (v - B) / (1 - B), e = t * t * (3 - 2 * t) * .8 + t * .2, m = Math.pow(S(Math.PI * Math.pow(t, .82)), 1.15); return [(k & 1 ? .02 : -.02) * S(t * Math.PI), haut * m, -a + 2 * a * e, 30 * (1 - lisse(t, .02, .2)) + (av ? 58 : 44) * S(Math.PI * Math.min(1, t * 1.25)) * (t < .8 ? 1 : 0) - 6 * lisse(t, .7, .95) * (1 - lisse(t, .95, 1)), 0]; };
  return { t: [.012 * S(2 * w + .6), -bas + coup * C(2 * (w - TAU * .06)), .012 * C(w - .5)], r: [1.4 * S(2 * w + .3), 1.6 * S(w), roulis * C(w - .4)], n: [nuque * S(2 * w - .4) + 4, nuque * .8 * S(2 * w - .8), nuque * .5 * S(2 * w - 1.2), -2 - nuque * .6 * S(2 * w - 1.6)], w: -2.5 * S(w), k: 1.5 * C(w), m: 0, o: 4 * S(w * 2), q: [6 + 3 * S(2 * w), 9 * S(w - .8)], j: [0, 1, 2, 3].map(pied), h: 0, c: 0 };
}
const PH_PAS = [.25, .75, 0, .5], PH_TROT = [0, .5, .5, 0];
// il tourne sur place en levant un sabot après l'autre
const pivot = u => { const w = TAU * u, p = k => { let v = u - PH_PAS[k]; v -= Math.floor(v); const t = borne((v - .70) / .30, 0, 1), m = S(t * Math.PI); return [.05 * m * (k & 1 ? -1 : 1), .13 * m, .02 * m, 42 * m, 0]; }; return { t: [0, -.030 + .008 * C(4 * w), .016 * C(w - .5)], r: [1.2 * S(2 * w), 0, 2 * C(w - .4)], n: [5 + 2 * S(2 * w), 2, 0, -2], w: 6 * S(w), k: 2 * C(w), o: 5 * S(3 * w), q: [6, 12 * S(w - .8)], j: [0, 1, 2, 3].map(p) }; };
// au repos : le poids passe d'une hanche à l'autre, la tête cherche, une oreille tourne, un sabot gratte la terre
const repos = u => { const w = TAU * u, p = S(w), g = lisse(u, .52, .57) * (1 - lisse(u, .80, .86)), v = (u - .56) / .26 * 2, t = v - Math.floor(v), gr = u > .56 && u < .82 ? 1 : 0, z = gr ? t < .45 ? .20 * lisse(t, 0, .45) : .20 - .34 * lisse(t, .45, .85) + .14 * lisse(t, .85, 1) : 0, y = gr ? .16 * S(Math.min(1, t / .5) * Math.PI) + .02 : 0;
  return { t: [.004 * S(2 * w), -.018 - .006 * p * p - .012 * g, .012 * p - .016 * g], r: [.5 * S(2 * w + 1), .8 * S(w + 1), 1.1 * p], n: [3 + 2 * S(w - .4) + 7 * g, 2 * S(w - .9) + 4 * g, 2 * S(w - 1.3), -3 + 4 * S(2 * w) - 5 * g], w: 17 * S(w - .5) + 6 * S(2 * w + 1), k: 3 * S(w), o: 10 * S(5 * w) * (.5 + .5 * S(w)), q: [3 + 3 * S(2 * w), 16 * S(2 * w) * (.6 + .4 * S(w))], j: [[0, y, z, gr ? 34 * S(Math.min(1, t / .5) * Math.PI) : 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, .028 * lisse(p, .1, .7), .02 * lisse(p, .1, .7), 26 * lisse(p, .1, .7), 0]] }; };

/* ---------- frapper : des poses clés ---------- */
const suite = (...K) => { let p = REPOS; return K.map(([t, o, sec]) => [t, plat(p = { ...p, ...o }), sec]); };
const Z = [0, 0, 0, 0, 0], RETOUR = REPOS;
// d'une clé à l'autre, sans à-coup ; une clé « sèche » arrive à pleine vitesse et s'arrête net
function entre(K, u) {
  let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], t = borne((u - a[0]) / h, 0, 1), P = K[i - 1], Q = K[i + 2], r = new Array(a[1].length);
  for (let k = 0; k < r.length; k++) { const p = a[1][k], q = b[1][k], s = (q - p) / h, pen = (A, B, C_) => { const s0 = (B[1][k] - A[1][k]) / (B[0] - A[0]), s1 = (C_[1][k] - B[1][k]) / (C_[0] - B[0]); return s0 * s1 <= 0 ? 0 : 2 * s0 * s1 / (s0 + s1); }; const m0 = a[2] || !P ? 0 : pen(P, a, b), m1 = b[2] ? s * 2 : Q ? pen(a, b, Q) : 0, t2 = t * t, t3 = t2 * t; r[k] = p * (2 * t3 - 3 * t2 + 1) + m0 * h * (t3 - 2 * t2 + t) + q * (3 * t2 - 2 * t3) + m1 * h * (t3 - t2); }
  return r;
}
// j : jambes avant repliées contre le poitrail, puis jetées vers le sol
const PLIE = (g, d, y = .34, z = .22, s = 62) => [[0, y, z, s, g], [0, y * .86, z * .7, s * .9, d]];
export const GESTES_T = {
  tRepos: { d: 9, loop: 1, f: repos, n: 108 },
  tMarche: { d: 1.6, loop: 1, L: 1.02, f: u => allure(u, { L: 1.02, B: .66, haut: .15, ph: PH_PAS, bas: .052, coup: .010, nuque: 3.4, roulis: 1.7 }), n: 56 },
  tTrot: { d: 1, loop: 1, L: 1.95, f: u => { const p = allure(u, { L: 1.95, B: .42, haut: .25, ph: PH_TROT, bas: .078, coup: -.030, nuque: 2.4, roulis: .8 }); return { ...p, n: [p.n[0] - 6, p.n[1] - 2, p.n[2] + 3, p.n[3] + 10], q: [26, p.q[1]], o: -8 }; }, n: 44 },
  tPivot: { d: 1.6, loop: 1, f: pivot, n: 44 },
  // il se cabre de toute sa hauteur, bat l'air, puis retombe : deux sabots de bronze d'un coup
  tCabre: { d: 1, sol: 1, K: suite([0, {}],
    [.13, { t: [-.06, -.085, 0], r: [-5, 0, 0], n: [8, 8, 8, 14], o: -18, q: [10, 0], j: [[0, .02, .02, 10, 0], [0, .0, 0, 0, 0], Z, Z] }],
    [.26, { t: [-.03, -.15, 0], r: [-27, 0, 1], n: [12, 10, 9, 20], m: 6, j: [...PLIE(1, 1, .30, .10, 48), Z, Z], q: [40, 6] }],
    [.37, { t: [.05, -.145, 0], r: [-47, 1, 2], n: [14, 10, 8, 20], m: 15, j: [...PLIE(1, 1, .42, .26, 66), Z, Z], q: [48, -8] }],
    [.45, { t: [.09, -.125, 0], r: [-51, -1, -1], n: [10, 8, 6, 14], m: 17, j: [[0, .30, .40, 34, 1], [0, .44, .20, 66, 1], Z, Z], q: [44, 4] }],
    [.51, { t: [.10, -.13, 0], r: [-30, 0, 0], n: [12, 12, 10, 14], m: 8, j: [[-.02, .10, .28, 10, .9], [.02, .16, .26, 20, .9], Z, Z], q: [30, 0] }],
    [.56, { t: [.10, -.12, 0], r: [4.5, 0, 0], n: [20, 14, 8, -6], m: 0, o: -14, j: [[-.02, 0, .16, 0, 0], [.02, 0, .20, 0, 0], Z, Z], q: [4, 0] }, 1],
    [.63, { t: [.10, -.20, 0], r: [6, 0, 0], n: [26, 16, 8, -8], q: [-6, 0] }],
    [.76, { t: [.06, -.10, 0], r: [2, 0, 0], n: [10, 6, 4, 0], o: 0, j: [[0, 0, .16, 0, 0], [0, .06, .10, 26, 0], Z, Z], q: [4, 0] }],
    [.88, { t: [.02, -.045, 0], r: [0, 0, 0], n: [4, 2, 0, 0], j: [[0, .06, .07, 26, 0], Z, Z, Z] }], [1, RETOUR]), n: 110 },
  // l'encolure s'abaisse et fauche de droite à gauche, au ras du sol
  tFauche: { d: 1, K: suite([0, {}],
    [.17, { t: [-.05, -.06, .02], r: [3, -9, -2], n: [14, 10, 6, -4], g: -24, w: -14, k: -4, o: -20, j: [[.05, 0, .10, 0, 0], [-.05, 0, .0, 0, 0], Z, Z], q: [14, 14] }],
    [.32, { t: [-.05, -.17, .02], r: [15, -14, -3], n: [36, 24, 14, -40], g: -42, w: -10, k: -6, m: 6, j: [[.07, 0, .14, 0, 0], [-.07, 0, -.02, 0, 0], Z, Z], q: [22, 22] }],
    [.39, { t: [-.05, -.19, .01], r: [17, -14, -3], n: [39, 27, 16, -44], g: -43, w: -4 }],
    [.50, { t: [-.02, -.20, 0], r: [18.5, 2, 0], n: [36, 27, 18, -54], g: 2, w: -10, k: 0, m: 10, q: [22, 0] }],
    [.60, { t: [.0, -.19, -.01], r: [16, 14, 3], n: [37, 26, 16, -46], g: 40, w: 6, k: 8, m: 6, q: [18, -24] }],
    [.72, { t: [0, -.10, -.01], r: [7, 9, 2], n: [18, 13, 8, -14], g: 30, w: 16, k: 6, m: 0, o: 0, j: [[.05, 0, .10, 0, 0], [-.05, 0, .02, 0, 0], Z, Z], q: [10, -14] }],
    [.86, { t: [0, -.05, 0], r: [2, 3, 0], n: [6, 4, 2, 0], g: 8, w: 6, k: 2, j: [[.02, .07, .05, 26, 0], [-.02, 0, 0, 0, 0], Z, Z], q: [6, 0] }], [1, RETOUR]), n: 90 },
  // un sabot de devant, lancé en avant puis planté : pour ceux qui sont dans ses jambes
  tSabot: { d: 1, K: suite([0, {}],
    [.18, { t: [-.05, -.06, -.02], r: [-3, 0, -2], n: [10, 8, 6, 14], o: -16, j: [[0, .30, .06, 66, .2], Z, Z, Z], q: [8, 8] }],
    [.36, { t: [-.06, -.075, -.03], r: [-7, 3, -3], n: [4, 4, 6, 16], j: [[0, .46, .16, 60, .3], Z, Z, Z], q: [20, 10] }],
    [.45, { t: [-.05, -.08, -.03], r: [-6, 2, -3], j: [[0, .30, .46, 10, 0], Z, Z, Z] }],
    [.53, { t: [.0, -.105, -.01], r: [2, -2, -1], n: [16, 10, 6, 2], j: [[0, .06, .44, -8, 0], Z, Z, Z], q: [6, 0] }],
    [.60, { t: [.02, -.12, 0], r: [4, -3, 0], n: [20, 12, 6, -4], j: [[0, 0, .20, 0, 0], Z, Z, Z] }, 1],
    [.70, { t: [.02, -.12, 0], r: [4, -3, 0], n: [16, 10, 6, -2], j: [[0, 0, .05, 0, 0], Z, Z, Z] }],
    [.84, { t: [.01, -.05, 0], r: [1, -1, 0], n: [6, 4, 2, 0], o: 0, j: [[0, .04, .03, 20, 0], Z, Z, Z] }], [1, RETOUR]), n: 80 },
  // la ruade : il pique du nez, ramène ses jambes sous lui et les détend toutes deux derrière
  tRuade: { d: 1, K: suite([0, {}],
    [.15, { t: [.0, -.07, 0], r: [3, 0, 0], n: [14, 8, 4, -6], o: -24, m: 0, w: 22, j: [[0, 0, .05, 0, 0], [0, 0, .02, 0, 0], Z, Z], q: [20, 0] }],
    [.30, { t: [.05, -.05, 0], r: [13, 0, 0], n: [26, 14, 6, -14], w: 10, j: [[0, 0, .05, 0, 0], [0, 0, .02, 0, 0], [0, .30, .20, 40, .4], [0, .30, .22, 40, .4]], q: [46, 0] }],
    [.40, { t: [.08, -.02, 0], r: [24, 0, 0], n: [30, 14, 4, -22], w: 0, m: 10, j: [[0, 0, .05, 0, 0], [0, 0, .02, 0, 0], [0, .34, .22, 60, 1], [0, .34, .24, 60, 1]], q: [60, 0] }],
    [.49, { t: [.10, -.01, 0], r: [27, 0, 0], m: 14, j: [[0, 0, .05, 0, 0], [0, 0, .02, 0, 0], [.02, .36, -.62, 86, 1], [-.02, .38, -.60, 86, 1]], q: [66, 0] }, 1],
    [.56, { t: [.09, -.02, 0], r: [23, 0, 0], j: [[0, 0, .05, 0, 0], [0, 0, .02, 0, 0], [.02, .30, -.52, 80, 1], [-.02, .33, -.50, 80, 1]], q: [50, 8] }],
    [.70, { t: [.05, -.09, 0], r: [6, 0, 0], n: [14, 8, 4, -6], m: 0, j: [[0, 0, .05, 0, 0], [0, 0, .02, 0, 0], [0, .02, -.10, 12, 0], [0, .06, -.04, 20, 0]], q: [14, -6] }],
    [.78, { t: [.02, -.12, 0], r: [1, 0, 0], n: [8, 4, 2, 0], o: 0, j: [[0, 0, .05, 0, 0], [0, 0, .02, 0, 0], [0, 0, -.10, 0, 0], [0, 0, -.04, 0, 0]], q: [6, 0] }],
    [.90, { t: [.0, -.04, 0], r: [0, 0, 0], n: [2, 0, 0, 0], j: [[0, .05, .02, 20, 0], Z, [0, .03, -.05, 18, 0], Z] }], [1, RETOUR]), n: 90 },
  // il hennit : l'encolure se dresse, la mâchoire s'ouvre, la tête se secoue
  tCri: { d: 1, K: suite([0, {}],
    [.20, { t: [-.03, -.05, 0], r: [-4, 0, 0], n: [6, 8, 8, 16], o: -20, j: [[0, .02, 0, 12, 0], Z, Z, Z], q: [16, 0] }],
    [.36, { t: [.0, -.03, 0], r: [-13, 0, 0], n: [-9, -8, -5, -16], w: -8, m: 24, j: [[0, .26, .16, 60, .5], [0, .02, .02, 18, 0], Z, Z], q: [40, 10] }],
    [.48, { r: [-14, 0, 0], n: [-11, -9, -5, -20], w: 12, k: 8, m: 28, j: [[0, .30, .24, 52, .5], [0, .02, .02, 18, 0], Z, Z], q: [44, -12] }],
    [.60, { r: [-12, 0, 0], n: [-9, -8, -4, -16], w: -10, k: -8, m: 25, q: [40, 12] }],
    [.74, { t: [.01, -.08, 0], r: [2, 0, 0], n: [8, 6, 4, 4], w: 0, k: 0, m: 4, o: 0, j: [[0, 0, .10, 0, 0], Z, Z, Z], q: [10, 0] }, 1], [.88, { t: [0, -.04, 0], r: [0, 0, 0], m: 0, j: [[0, .06, .05, 26, 0], Z, Z, Z] }], [1, RETOUR]), n: 80 },
  // il fléchit, le ventre s'ouvre, les cordes tombent
  tOuvre: { d: 1, K: suite([0, {}], [.10, { t: [0, -.10, 0], r: [0, 0, 0], n: [8, 6, 4, 0], o: -8, j: [[.03, 0, .04, 0, 0], [-.03, 0, .04, 0, 0], [.03, 0, -.03, 0, 0], [-.03, 0, -.03, 0, 0]] }], [.14, { h: .06 }], [.22, { h: 1 }, 1], [.25, { h: .90 }], [.28, { h: .98, c: .02 }], [.36, { c: 1 }, 1], [.50, { w: 14, n: [6, 5, 4, 2] }], [.70, { w: -12 }], [.82, { h: .98, c: 1, w: 0 }], [.88, { c: .02 }], [.94, { h: .02, t: [0, -.05, 0], c: 0 }, 1], [1, RETOUR]), n: 100 },
  // sa fin : les genoux cèdent, il s'affaisse, puis tout se couche sur le flanc dans un fracas de planches
  tTombe: { d: 1, K: suite([0, {}],
    [.14, { t: [-.02, -.06, .01], r: [-7, 0, 2], n: [-10, -8, -4, -14], m: 26, o: -20, j: [[0, .10, .06, 40, .3], [0, 0, 0, 0, 0], Z, Z], q: [30, 10] }],
    [.27, { t: [.04, -.14, 0], r: [9, 0, 1], n: [10, 8, 6, -6], m: 14, j: [[0, .02, -.16, 60, 0], [0, .02, -.12, 60, 0], Z, Z], q: [10, 0] }],
    [.38, { t: [.06, -.30, -.02], r: [25, 0, -3], n: [24, 16, 10, -16], m: 8, j: [[.02, .02, -.40, 84, 0], [-.02, .02, -.36, 84, 0], [.02, 0, .10, 0, 0], [-.02, 0, .06, 0, 0]], q: [0, 0] }, 1],
    [.50, { t: [.06, -.40, -.08], r: [17, 0, -12], n: [16, 12, 8, -8], w: 10, m: 12, j: [[.02, .04, -.44, 88, .1], [-.02, .04, -.40, 88, .1], [.02, 0, .22, 0, 0], [-.02, 0, .16, 0, 0]] }],
    [.62, { t: [.04, -.66, -.42], r: [7, 0, -46], n: [6, 6, 4, 0], w: 8, k: -8, h: .1, j: [[0, .16, -.30, 60, .7], [0, .10, -.10, 60, .8], [0, .10, .16, 20, .7], [0, .05, .10, 20, .8]] }],
    [.72, { t: [.0, -.93, -.78], r: [0, 0, -86], n: [4, 2, 0, 0], w: -8, k: -6, h: .7, m: 20, j: [[0, .10, -.10, 50, 1], [0, .04, .14, 30, 1], [0, .06, .10, 20, 1], [0, .04, -.06, 10, 1]], q: [0, -16] }, 1],
    [.77, { t: [.0, -.90, -.79], r: [0, 0, -81], n: [2, 0, 0, -4], w: 4, h: 1, m: 8 }], [.83, { t: [0, -.93, -.80], r: [0, 0, -87], n: [4, 2, 0, 2], w: -9, m: 4, h: .9, o: 0 }, 1], [1, {}]), n: 120 },
};
// toutes les poses, mises bout à bout : [nombres, mouvements]
export function posesTroie() { const L = N * 12, clips = {}, noms = Object.keys(GESTES_T), tot = noms.reduce((s, k) => s + GESTES_T[k].n, 0), D = new Float32Array(tot * L); let o = 0; for (const k of noms) { const g = GESTES_T[k]; clips[k] = { start: o, n: g.n, loop: !!g.loop }; for (let i = 0; i < g.n; i++) { const u = g.loop ? i / g.n : i / (g.n - 1); poser(g.f ? plat(g.f(u)) : entre(g.K, u), D, o * L); o++; } } return { D, clips }; }
export const poseA = (k, u) => { const g = GESTES_T[k]; return poser(g.f ? plat(g.f(u)) : entre(g.K, u), new Float32Array(N * 12)); };
// la durée de chaque geste pour un corps haut de deux mètres ; un géant met la racine de sa taille en plus
export const DUREES_T = { tRepos: 3.3, tCabre: 1.62, tFauche: 1.42, tSabot: 1.12, tRuade: 1.24, tCri: 1.30, tOuvre: 1.95, tTombe: 1.75 };
export const CHEVAL_T = { nom: 'Cheval de Troie', famille: 'inf', geo: 'chevalT', n: 1, pv: 5400, deg: 125, vit: 4.0, portee: 12, cad: 1.5, echelle: 7.6, geant: 1, troie: 1, cmd: 0, cout: 0, corps: 3.2, role: 'Colosse de planches : il se cabre, rue, et ses guerriers sortent de son ventre' };
