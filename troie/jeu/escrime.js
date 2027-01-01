// L'escrime : les coups d'épée et de lance. Quelques poses clés, comme un dessinateur les poserait (le poids, le buste, la lame, le bouclier, les pieds),
// puis le corps est calculé pour chaque squelette et rangé dans la table des poses. En jeu, un coup ne coûte donc rien de plus qu'avant.
import * as THREE from '../lib/three.module.min.js';
import { GREFFES_F } from './gestesfetes.js';

const D = Math.PI / 180, NOS = 35, IPS = 30, borne = (v, a, b) => v < a ? a : v > b ? b : v;
const BASSIN = 0, S1 = 1, S2 = 2, S3 = 3, COU = 4, TETE = 5, ARME = 22, ECU = 23;
const BRAS = [[6, 7, 8, 9, 1], [10, 11, 12, 13, -1]], JAMBE = [[14, 15, 16, 17], [18, 19, 20, 21]]; // gauche, droite
const PORTE = [[24, 9], [25, 9], [26, 9], [27, 13], [28, 13], [29, 13], [30, 3], [31, 3], [32, 13], [33, 3], [34, 13]]; // ce que portent les mains et le dos

/* ---------- petits calculs ; matrices 3 x 3 en lignes ---------- */
const V = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], P = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lg = a => Math.hypot(a[0], a[1], a[2]), U = a => { const l = lg(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mul = (A, C) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = A[i * 3] * C[j] + A[i * 3 + 1] * C[3 + j] + A[i * 3 + 2] * C[6 + j]; return o; }, ap = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]], tr = A => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
const autour = (u, a) => { const c = Math.cos(a), s = Math.sin(a), k = 1 - c, [x, y, z] = u; return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k]; };
const vers = (a, b, max = 9, part = 1) => { const x = X(a, b), s = lg(x), t = Math.min(Math.atan2(s, dot(a, b)) * part, max); return s < 1e-6 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : autour(U(x), t); }; // la plus courte rotation de a vers b, bornée
const euler = (l, t, r) => mul(mul(autour([0, 1, 0], l * D), autour([1, 0, 0], t * D)), autour([0, 0, 1], r * D)); // lacet, inclinaison vers l'avant, roulis
const entre = (A, C, k) => { const M = mul(C, tr(A)), a = Math.acos(borne((M[0] + M[4] + M[8] - 1) / 2, -1, 1)); return a < 1e-5 ? A : mul(autour(U([M[7] - M[5], M[2] - M[6], M[3] - M[1]]), a * k), A); };
const cap = (az, el) => [Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), Math.cos(az * D) * Math.cos(el * D)]; // direction : 0 devant, positif vers la gauche ; hauteur
const repere = (d, n, d0, n0) => { const c = X(d, n), c0 = X(d0, n0), o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = d[i] * d0[j] + n[i] * n0[j] + c[i] * c0[j]; return o; };
const autourDe = (f, a, b) => { const p = U(P(a, f, -dot(a, f))), qb = P(b, f, -dot(b, f)), q = U(qb); return [Math.atan2(dot(f, X(p, q)), dot(p, q)), lg(qb)]; }; // de combien tourner autour de f pour amener a du côté de b
// deux os articulés : le coude (ou le genou) sort du côté de k
function plier(s, h, a, b, k) { let d = V(h, s), l = lg(d); const m = (a + b) * .997; if (l > m) { h = P(s, d, m / l); d = V(h, s); l = m; } const u = U(d), x = (a * a - b * b + l * l) / (2 * l), y = Math.sqrt(Math.max(0, a * a - x * x)), q = U(P(k, u, -dot(k, u))), c = P(P(s, u, x), q, y); return { c, h, n: U(X(u, [-q[0], -q[1], -q[2]])), d: U(V(c, s)), f: U(V(h, c)) }; }

/* ---------- une pose devient un corps ---------- */
// b bassin [x, y, z, lacet, inclinaison, roulis] ; t buste [lacet, inclinaison, roulis] ; h tête [lacet, inclinaison]
// g, d pieds gauche et droit [x, z, ouverture, levé, talon] ; m main de l'arme [azimut, hauteur, allonge] ; a la lame [azimut, hauteur]
// pm, ps : à la place de m et s, un point exact où poser la main droite, la main gauche
// s main du bouclier ; n où regarde le bouclier ; cm, cs où pointent les coudes ; k la hampe glisse dans la main ; r avance du corps entier
function corps(Q, p) {
  const r = Q.r, O = new Float64Array(NOS * 12), pose = (b, M, q) => { const t = V(q, ap(M, r[b])), o = b * 12; for (let i = 0; i < 3; i++) { O[o + i * 4] = M[i * 3]; O[o + i * 4 + 1] = M[i * 3 + 1]; O[o + i * 4 + 2] = M[i * 3 + 2]; O[o + i * 4 + 3] = t[i]; } }, os = (b, pb, M, q) => P(q, ap(M, V(r[b], r[pb])));
  const Mb = euler(p.b[3], p.b[4], p.b[5]), Mt = euler(...p.t), Mh = euler(p.h[0], p.h[1], 0), e = Q.taille; let pb = [p.b[0], r[0][1] + p.b[1] * e, r[0][2] + (p.b[2] - p.r[0]) * e];
  // les pieds d'abord : ils sont posés ; si la jambe est trop courte le talon se lève, puis le bassin descend
  const pieds = [p.g, p.d].map(f => ({ f, q: null })); for (let essai = 0; essai < 14; essai++) { let long = 0; pieds.forEach((o, i) => { const [ha, , ch, pt] = JAMBE[i], [x, z, ou, lev] = o.f; let ta = o.f[4]; for (let k = 0; k < 9; k++) { const My = euler(ou, 0, 0), Mf = euler(ou, ta, 0), bout = P([x * e, r[pt][1] + lev, (z - p.r[0]) * e], ap(My, [r[pt][0] - r[ch][0], 0, r[pt][2] - r[ch][2]])), an = P(bout, ap(Mf, V(r[ch], r[pt]))), han = os(ha, BASSIN, Mb, pb), exc = lg(V(an, han)) - Q.jambe * .992; o.q = { My, Mf, an, bout, han }; if (exc <= 0) break; if (k === 8) long = Math.max(long, exc); ta += 6; } }); if (!long) break; pb = P(pb, [0, -Math.max(.008, long * .8), 0]); }
  pose(BASSIN, Mb, pb); pieds.forEach((o, i) => { const [ha, ge, ch, pt] = JAMBE[i], { My, Mf, an, bout, han } = o.q, k = U(P(euler(o.f[2] * .65 + p.b[3] * .35, 0, 0).filter((_, j) => j % 3 === 2), [0, 1, 0], .05)), J = plier(han, an, Q.cuisse, Q.mollet, k), n0 = [1, 0, 0], d0 = [0, -1, 0]; pose(ha, repere(J.d, J.n, d0, n0), han); pose(ge, repere(J.f, J.n, d0, n0), J.c); pose(ch, Mf, J.h); pose(pt, My, bout); });
  // le dos se tord petit à petit, du bassin aux épaules
  let q = os(S1, BASSIN, Mb, pb), M = entre(Mb, Mt, .34); pose(S1, M, q); q = os(S2, S1, M, q); M = entre(Mb, Mt, .7); pose(S2, M, q); q = os(S3, S2, M, q); pose(S3, Mt, q); const p3 = q; q = os(COU, S3, Mt, p3); M = entre(Mt, Mh, .45); pose(COU, M, q); pose(TETE, Mh, os(TETE, COU, M, q));
  bras(Q, O, Mt, p3, p, 3); porter(Q, O, p.sans ? 0 : 1); return O;
}
// les deux bras, l'arme et le bouclier, depuis des épaules déjà posées ; qui : 1 le bouclier, 2 l'arme, 3 les deux
function bras(Q, O, Mt, p3, p, qui) {
  const r = Q.r, pose = (b, M, q) => { const t = V(q, ap(M, r[b])), o = b * 12; for (let i = 0; i < 3; i++) { O[o + i * 4] = M[i * 3]; O[o + i * 4 + 1] = M[i * 3 + 1]; O[o + i * 4 + 2] = M[i * 3 + 2]; O[o + i * 4 + 3] = t[i]; } }, os = (b, pb, M, q) => P(q, ap(M, V(r[b], r[pb])));
  BRAS.forEach(([cl, ha, av, ma, c], i) => {
    if (!(qui & 1 << i)) return; const vise = i ? p.pm : p.ps, e0 = vise && V(P([0, 0, 0], vise, Q.taille), os(ha, S3, Mt, p3)); let [az, el, al] = i ? p.m : p.s, but = cap(az, el); if (vise) { but = U(e0); al = lg(e0) / Q.bras; } /* pm, ps : un point où poser la main */ const Mc = mul(vers(ap(Mt, [c, 0, 0]), but, 22 * D, .20), Mt), pc = os(cl, S3, Mt, p3), pe = os(ha, cl, Mc, pc), J = plier(pe, vise ? P([0, 0, 0], vise, Q.taille) : P(pe, but, al * Q.bras), Q.haut, Q.avant, U(i ? p.cm : p.cs)), d0 = [c, 0, 0], n0 = [0, -c, 0], M0 = repere(J.f, J.n, d0, n0); pose(cl, Mc, pc);
    if (i) { // la main tourne autour de l'avant-bras, puis le poignet casse un peu, puis l'arme joue dans la paume
      const l = cap(...p.a), [ph, force] = autourDe(J.f, ap(M0, Q.lame), l), t = ph * borne(force * 2.2, 0, 1), M1 = mul(autour(J.f, t), M0), Mm = mul(vers(ap(M1, Q.lame), l, 46 * D), M1), Ma = mul(mul(vers(ap(Mm, Q.lame), l), Mm), Q.prise); pose(ha, mul(autour(J.d, t * .12), repere(J.d, J.n, d0, n0)), pe); pose(av, mul(autour(J.f, t * .5), M0), J.c); pose(ma, Mm, J.h); const w = P(P(J.h, ap(Mm, V(Q.paume, r[ma]))), l, p.k[0]), o = ARME * 12, u = p.sans ? 0 : 1 /* les mains nues */; for (let k = 0; k < 3; k++) { O[o + k * 4] = Ma[k * 3] * u; O[o + k * 4 + 1] = Ma[k * 3 + 1] * u; O[o + k * 4 + 2] = Ma[k * 3 + 2] * u; O[o + k * 4 + 3] = w[k]; }
    } else { const nn = cap(...p.n), [t] = autourDe(J.f, ap(M0, Q.face), nn), M1 = mul(autour(J.f, t), M0), M2 = mul(mul(vers(ap(M1, Q.face), nn, 58 * D), M1), Q.sangle), fa = ap(M2, [0, 0, 1]), Me = mul(autour(fa, autourDe(fa, ap(M2, [0, 1, 0]), [0, 1, 0])[0]), M2); // l'emblème reste droit
      pose(ha, repere(J.d, J.n, d0, n0), pe); pose(av, mul(autour(J.f, t * .8), M0), J.c); pose(ma, M1, J.h); let w = P(J.c, ap(M1, V(Q.poignee, r[av]))); const dep = dot(V(J.h, w), fa) + .055, o = ECU * 12; if (dep > 0) w = P(w, fa, dep); // le poing reste derrière le bouclier
      const s = p.sans ? 0 : 1; for (let k = 0; k < 3; k++) { O[o + k * 4] = Me[k * 3] * s; O[o + k * 4 + 1] = Me[k * 3 + 1] * s; O[o + k * 4 + 2] = Me[k * 3 + 2] * s; O[o + k * 4 + 3] = w[k]; } }
  });
}
function porter(Q, O, u = 1) { // u à 0 : ce qu'il porterait disparaît, mains nues
  for (const [o, h, rel] of Q.porte) { const a = h * 12, b = o * 12; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) O[b + i * 4 + j] = O[a + i * 4] * rel[j] + O[a + i * 4 + 1] * rel[4 + j] + O[a + i * 4 + 2] * rel[8 + j] + (j === 3 ? O[a + i * 4 + 3] : 0); if (!u) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) O[b + i * 4 + j] = 0; }
}
// un geste déjà filmé (la marche, la course, la selle) dont on ne refait que les bras : les jambes et le dos restent ceux du film
function greffer(Q, F, p, qui) { const O = Float64Array.from(F), o = S3 * 12, M = [0, 1, 2].flatMap(i => [F[o + i * 4], F[o + i * 4 + 1], F[o + i * 4 + 2]]), t = [F[o + 3], F[o + 7], F[o + 11]]; bras(Q, O, M, P(ap(M, Q.r[S3]), t), p, qui); porter(Q, O, p.sans ? 0 : 1); return O; }
// le squelette : ses longueurs, et comment il tient ses armes (lu sur une pose existante)
function squelette(repos, T) {
  const r = repos, L = (a, b) => lg(V(r[a], r[b])), m = b => [0, 1, 2].flatMap(i => [T[b * 12 + i * 4], T[b * 12 + i * 4 + 1], T[b * 12 + i * 4 + 2]]), t = b => [3, 7, 11].map(i => T[b * 12 + i]), rel = (o, h) => [mul(tr(m(h)), m(o)), ap(tr(m(h)), V(t(o), t(h)))], [prise, paume] = rel(ARME, 13), [sangle, poignee] = rel(ECU, 8);
  return { r, haut: L(7, 8), avant: L(8, 9), bras: L(7, 8) + L(8, 9), cuisse: L(14, 15), mollet: L(15, 16), jambe: L(14, 15) + L(15, 16), taille: r[0][1] / .9491, prise, paume, sangle, poignee, lame: ap(prise, [0, 0, 1]), face: ap(sangle, [0, 0, 1]), porte: PORTE.map(([o, h]) => { const [A, q] = rel(o, h); return [o, h, [A[0], A[1], A[2], q[0], A[3], A[4], A[5], q[1], A[6], A[7], A[8], q[2]]]; }) };
}

/* ---------- les poses clés ---------- */
const GARDE = { b: [-.02, -.075, 0, -24, 3, 0], t: [-22, 7, 0], h: [-2, 2], g: [.115, .21, 8, 0, 0], d: [-.14, -.25, -52, 0, 6], m: [-46, -48, .60], a: [14, 38], s: [6, -20, .60], n: [8, 4], cm: [-.7, -.45, -.65], cs: [.75, -.7, .1], k: [0], r: [0] };
const suite = (...K) => { let p = GARDE; return K.map(([t, o]) => [t, p = { ...p, ...o }]); };
const LANCIER = { ...GARDE, m: [-66, -30, .56], a: [5, 5], cm: [-.55, -.3, -.8], n: [6, 4] };
const COUPS = {
  // taille de haut en bas, de droite à gauche
  epeeA: { d: .98, K: suite([0, {}],
    [.13, { b: [-.03, -.06, -.05, -40, 0, 0], t: [-50, -4, -4], h: [-6, 2], m: [-112, 34, .80], a: [-168, 48], s: [16, -10, .72], n: [6, 6], cm: [-.5, -.75, -.4], g: [.115, .27, 6, .07, -8] }],
    [.21, { b: [0, -.12, .13, -8, 5, 2], t: [6, 16, 3], h: [-3, 6], m: [-14, 8, .97], a: [-34, 22], s: [34, -20, .62], n: [16, 2], cm: [-.8, -.6, 0], g: [.13, .50, 4, 0, 0] }],
    [.29, { b: [.03, -.15, .17, 10, 7, 2], t: [36, 22, 5], h: [2, 8], m: [46, -30, .86], a: [66, -34], s: [52, -26, .54], n: [30, 0], cm: [-.7, -.3, .5], r: [.17] }],
    [.42, { b: [.03, -.145, .17, 12, 7, 2], t: [38, 20, 4], m: [58, -34, .74], a: [92, -30], r: [.23] }],
    [.98, { ...GARDE, b: [-.02, -.075, .30, -24, 3, 0], g: [.115, .51, 8, 0, 0], d: [-.14, .05, -52, 0, 6], r: [.30] }]), pas: [[.52, .05], [.80, 0]] },
};
COUPS.epeeB = { d: .98, K: suite([0, { ...COUPS.epeeA.K[4][1], r: [0], b: [.03, -.145, -.05, 12, 7, 2], g: [.13, .27, 4, 0, 0], d: [-.14, -.42, -52, 0, 10] }],
    [.11, { b: [.04, -.13, -.05, 20, 5, 2], t: [50, 14, 5], h: [4, 6], m: [72, -6, .66], a: [138, 10], s: [40, -24, .56], n: [28, 2], cm: [-.3, .2, .9] }],
    [.21, { b: [0, -.135, .10, -2, 5, 0], t: [2, 11, 0], h: [0, 5], m: [8, 2, .97], a: [34, 2], s: [48, -24, .60], n: [34, 2], cm: [-.8, -.3, .3], g: [.13, .42, 4, 0, 0], r: [.05] }],
    [.29, { b: [-.03, -.13, .12, -20, 4, -2], t: [-32, 8, -3], h: [-3, 4], m: [-60, 6, .96], a: [-74, 10], s: [38, -20, .62], n: [22, 4], cm: [-.7, -.7, -.2], r: [.14] }],
    [.42, { b: [-.03, -.12, .12, -24, 4, -2], t: [-40, 7, -3], m: [-78, 2, .88], a: [-104, 24], r: [.16] }],
    [.98, { ...GARDE, b: [-.02, -.075, .21, -24, 3, 0], g: [.115, .42, 8, 0, 0], d: [-.14, -.04, -52, 0, 6], r: [.21] }]), pas: [[.50, .05], [.78, 0]] };
// de tout son poids, par-dessus la tête
COUPS.epeeC = { d: 1.22, K: suite([0, { ...COUPS.epeeB.K[4][1], r: [0], b: [-.03, -.12, -.04, -24, 4, -2], g: [.115, .26, 6, 0, 0], d: [-.14, -.40, -52, 0, 8] }],
    [.16, { b: [-.02, -.03, -.06, -26, -5, 0], t: [-30, -14, 0], h: [-4, -6], m: [-42, 66, .84], a: [172, 46], s: [18, 0, .74], n: [8, 14], cm: [-.8, .2, -.3], g: [.12, .34, 4, .16, -12] }],
    [.26, { b: [-.02, .00, .06, -22, -4, 0], t: [-22, -14, 0], h: [-2, -2], m: [-18, 80, .92], a: [176, 34], g: [.12, .62, 4, .12, -10], r: [.10] }],
    [.37, { b: [.02, -.20, .34, -2, 12, 0], t: [8, 30, 0], h: [0, 2], m: [4, 4, .98], a: [2, 16], s: [58, -36, .60], n: [44, -6], cm: [-.9, -.3, .1], g: [.13, .70, 4, 0, 0], d: [-.14, -.30, -40, 0, 24], r: [.24] }],
    [.45, { b: [.03, -.24, .38, 4, 15, 0], t: [12, 40, 0], h: [2, 0], m: [12, -36, .95], a: [8, -30], r: [.32] }],
    [.62, { b: [.03, -.235, .38, 4, 15, 0], t: [12, 38, 0], m: [13, -38, .92], a: [9, -33], r: [.36] }],
    [1.22, { ...GARDE, b: [-.02, -.075, .48, -24, 3, 0], g: [.115, .70, 8, 0, 0], d: [-.14, .23, -52, 0, 6], r: [.48] }]), pas: [[.70, .06], [1.0, 0]] };

// la lance : un coup droit à hauteur de poitrine, un coup plongeant par-dessus le bouclier, puis un large balayage
COUPS.lanceA = { d: .92, K: suite([0, LANCIER],
    [.13, { b: [-.03, -.09, -.07, -44, 2, 0], t: [-54, 4, -2], h: [-4, 3], m: [-108, -4, .66], a: [4, 0], cm: [-.6, -.1, -.9], s: [8, -14, .72], g: [.115, .27, 6, .06, -8], k: [-.10] }],
    [.21, { b: [.01, -.15, .17, 6, 5, 0], t: [24, 15, 2], h: [0, 5], m: [-8, 4, .99], a: [1, -2], cm: [-.8, -.6, 0], s: [48, -22, .52], n: [26, 2], g: [.13, .54, 4, 0, 0], k: [.12] }],
    [.29, { b: [.02, -.16, .20, 9, 5, 0], t: [30, 16, 2], a: [1, -3], k: [.18], r: [.18] }],
    [.44, { b: [0, -.13, .19, -14, 4, 0], t: [-16, 10, 0], m: [-64, -12, .62], a: [5, 3], cm: [-.55, -.3, -.8], s: [16, -18, .60], n: [10, 4], k: [0], r: [.24] }],
    [.92, { ...LANCIER, b: [-.02, -.075, .30, -24, 3, 0], g: [.115, .51, 8, 0, 0], d: [-.14, .05, -52, 0, 6], r: [.30] }]), pas: [[.48, .05], [.76, 0]] };
COUPS.lanceB = { d: .92, K: suite([0, { ...COUPS.lanceA.K[4][1], r: [0], b: [0, -.13, -.05, -14, 4, 0], g: [.115, .27, 4, 0, 0], d: [-.14, -.42, -52, 0, 10] }],
    [.13, { b: [-.03, -.05, -.08, -42, -2, 0], t: [-50, -6, -3], h: [-4, 6], m: [-84, 46, .74], a: [5, -8], cm: [-.8, -.3, -.6], s: [6, -10, .72], k: [-.08] }],
    [.21, { b: [.01, -.14, .10, 4, 7, 0], t: [22, 20, 3], h: [0, 8], m: [-10, 20, .98], a: [2, -14], cm: [-.95, .1, 0], s: [46, -24, .52], n: [28, 0], g: [.13, .44, 4, 0, 0], k: [.12], r: [.06] }],
    [.29, { b: [.02, -.15, .13, 8, 8, 0], t: [28, 23, 3], a: [2, -17], k: [.18], r: [.15] }],
    [.44, { b: [0, -.12, .12, -14, 4, 0], t: [-14, 11, 0], m: [-62, 10, .64], a: [5, 0], cm: [-.7, -.3, -.7], s: [16, -18, .60], n: [10, 4], k: [0], r: [.18] }],
    [.92, { ...LANCIER, b: [-.02, -.075, .23, -24, 3, 0], g: [.115, .44, 8, 0, 0], d: [-.14, -.02, -52, 0, 6], r: [.23] }]), pas: [[.48, .05], [.76, 0]] };
COUPS.lanceC = { d: 1.22, K: suite([0, { ...COUPS.lanceB.K[4][1], r: [0], b: [0, -.12, -.06, -14, 4, 0], g: [.115, .26, 4, 0, 0], d: [-.14, -.41, -52, 0, 10] }],
    [.20, { b: [-.05, -.09, -.10, -48, 2, -2], t: [-62, 2, -5], h: [-10, 4], m: [-104, 14, .90], a: [-104, 12], cm: [-.4, -.8, -.4], s: [2, -10, .74], n: [0, 6], k: [.34], g: [.12, .36, 4, .05, -8] }],
    [.34, { b: [0, -.17, .16, -6, 5, 2], t: [2, 12, 2], h: [-2, 5], m: [-24, 2, .98], a: [-22, 0], cm: [-.8, -.6, 0], s: [38, -20, .58], n: [22, 2], k: [.42], g: [.14, .60, 6, 0, 0], r: [.14] }],
    [.45, { b: [.05, -.19, .24, 18, 6, 3], t: [44, 16, 5], h: [6, 6], m: [44, -8, .92], a: [62, -6], cm: [-.7, -.4, .5], s: [58, -8, .56], n: [40, 4], r: [.24] }],
    [.62, { b: [.05, -.185, .24, 20, 6, 3], t: [48, 15, 5], m: [50, -12, .86], a: [74, -8], r: [.30] }],
    [1.22, { ...LANCIER, b: [-.02, -.075, .40, -24, 3, 0], g: [.115, .61, 8, 0, 0], d: [-.14, .15, -52, 0, 6], r: [.40] }]), pas: [[.70, .06], [1.0, 0]] };
// en garde : on respire, on déplace son poids, la pointe cherche une ouverture
const veiller = (G, da) => ({ d: 2.6, loop: 1, K: [[0, G], [1.3, { ...G, b: [.015, -.095, .02, -21, 4, 0], t: [-18, 9, 1], h: [2, 3], m: [G.m[0] + 4, G.m[1] + 5, G.m[2] + .03], a: [G.a[0] - 5, G.a[1] + da], s: [9, -17, .62] }], [2.6, G]] });
// le mur : le bouclier monte devant le visage, la lance passe à côté, pointe en avant ; aux derniers rangs, elle passe par-dessus les têtes
const MUR = { ...GARDE, b: [-.02, -.13, .02, -26, 6, 0], t: [-30, 12, 0], h: [0, 0], g: [.13, .34, 8, 0, 0], d: [-.15, -.34, -48, 0, 10], m: [-74, -12, .58], a: [3, -1], cm: [-.7, -.2, -.8], s: [16, 4, .74], n: [4, 6], cs: [.7, -.75, .1] };
const souffle = (G, da) => ({ d: 2.6, loop: 1, K: [[0, G], [1.3, { ...G, b: [G.b[0] + .012, G.b[1] - .014, G.b[2] + .012, G.b[3] + 2, G.b[4], 0], m: [G.m[0] + 3, G.m[1] + 2, G.m[2] + .03], a: [G.a[0] - 2, G.a[1] + da], s: [G.s[0] + 1, G.s[1] - 2, G.s[2]] }], [2.6, G]] });
COUPS.murLance = souffle(MUR, 2); COUPS.murHaut = souffle({ ...MUR, b: [-.02, -.06, 0, -22, 3, 0], t: [-26, 6, 0], g: [.12, .24, 8, 0, 0], d: [-.14, -.27, -50, 0, 6], m: [-66, 4, .60], a: [4, 31] }, 3); COUPS.lanceG2 = souffle({ ...LANCIER, m: [-66, -14, .58], a: [4, 34] }, 4);
// la lance pointée en marchant, en courant et à cheval : [le film, les bras, qui]
const EN_HAUT = { m: [-62, -14, .58], a: [3, 40], cm: [-.55, -.3, -.8], k: [0] }, /* les rangs de derrière : la pointe passe au-dessus des têtes */ EN_AVANT = { m: [-62, -34, .58], a: [3, 1], cm: [-.55, -.3, -.8], k: [0] }, EN_CRI = { m: [-58, 52, .86], a: [2, 66], cm: [-.95, .1, -.35], k: [0] }, EN_MUR = { m: MUR.m, a: [3, 0], cm: MUR.cm, s: MUR.s, n: MUR.n, cs: MUR.cs, k: [0] };
const EN_TUYAU = { m: [-34, -50, .60], a: [6, 10], cm: [-.8, -.3, -.7], s: [-10, -34, .72], n: [0, -60], cs: [.85, -.5, .1], k: [0] };
const GREFFES = { brandirLance: ['lanceCourse', EN_CRI, 2], brandirEpee: ['course', EN_CRI, 2], brandirSprint: ['sprint', EN_CRI, 2], murMarche: ['defLanceMarche', EN_MUR, 3], lancePointe: ['lanceCourse', EN_AVANT, 2], marchePointe: ['lanceMarche', EN_AVANT, 2], courseHaute: ['lanceCourse', EN_HAUT, 2], marcheHaute: ['lanceMarche', EN_HAUT, 2], murMarcheHaut: ['defLanceMarche', { ...EN_MUR, m: [-66, 4, .60], a: [4, 34] }, 3], selleGarde: ['selleDef', { m: [-58, -38, .60], a: [4, 1], cm: [-.7, -.2, -.7], k: [0] }, 2], vCourseLance: ['vCourse', EN_TUYAU, 3], vMarcheLance: ['vMarche', EN_TUYAU, 3], ...GREFFES_F };
// par-dessus l'épaule du camarade de devant : la main haute, la hampe passe au-dessus des casques
// les pompiers : la lance à deux mains contre la poussée de l'eau, le tuyau porté à la hanche, la vanne qu'on tourne, la pompe à balancier
const JET = { ...GARDE, b: [-.01, -.13, .05, -16, 9, 0], t: [-12, 13, 0], h: [6, -6], g: [.13, .38, 6, 0, 0], d: [-.17, -.36, -46, 0, 8], m: [-26, -46, .60], a: [4, 24], cm: [-.8, -.3, -.7], s: [-6, -20, .80], n: [0, -60], cs: [.85, -.5, .1] }, TIENT = { ...JET, b: [-.02, -.10, -.02, -12, 4, 0], t: [-10, 9, 0], h: [6, 0], m: [-38, -56, .66], s: [-22, -40, .82] };
COUPS.jetEau = { d: 1.8, loop: 1, K: [[0, JET], [.45, { ...JET, b: [-.018, -.140, .038, -17, 8, .6], m: [-25, -44, .59], s: [-5, -18, .79] }], [.95, { ...JET, b: [0, -.128, .058, -15, 10, -.6], t: [-10, 14, 0], s: [-7, -21, .80] }], [1.4, { ...JET, b: [-.014, -.136, .044, -16, 8, .3], m: [-27, -45, .60] }], [1.8, JET]] };
COUPS.tientTuyau = { d: 2.4, loop: 1, K: [[0, TIENT], [.8, { ...TIENT, b: [-.03, -.115, -.035, -13, 3, 0], m: [-37, -55, .64], s: [-21, -38, .80] }], [1.6, { ...TIENT, b: [-.01, -.10, -.01, -11, 5, 0] }], [2.4, TIENT]] };
{ const G = { ...GARDE, b: [0, -.12, .05, 0, 10, 0], t: [0, 24, 0], h: [0, 18], g: [.14, .20, 10, 0, 0], d: [-.15, -.16, -24, 0, 0], cm: [-.9, -.3, -.3], cs: [.9, -.3, -.3], n: [0, -80], a: [0, 10] }, K = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); K.push([i / 8 * 1.3, { ...G, t: [s * 5, 24, 0], m: [-12 + 13 * c, -36 - 6 * s, .74 + .09 * s], s: [12 + 13 * -c, -36 + 6 * s, .74 - .09 * s] }]); } COUPS.vanne = { d: 1.3, loop: 1, K }; }
{ const G = { ...GARDE, g: [.15, .22, 10, 0, 0], d: [-.16, -.20, -22, 0, 4], cm: [-.9, -.3, -.2], cs: [.9, -.3, -.2], n: [0, -80], a: [80, 4] }, H = { ...G, b: [0, -.05, .02, 0, 2, 0], t: [0, 6, 0], h: [0, 4], m: [-10, 6, .86], s: [10, 6, .86] }, L = { ...G, b: [0, -.22, .02, 0, 16, 0], t: [0, 40, 0], h: [0, 10], m: [-9, -44, .92], s: [9, -44, .92] }; COUPS.pompe = { d: 1.496, loop: 1, K: [[0, H], [.748, L], [1.496, H]] }; }
const LANCIER_H = { ...LANCIER, m: [-66, -14, .58], a: [4, 34] }; COUPS.estocH = { d: .92, K: suite([0, LANCIER_H],
    [.13, { b: [-.03, -.05, -.07, -40, 0, 0], t: [-48, -2, -3], h: [-4, 4], m: [-88, 56, .92], a: [5, 6], cm: [-.9, .1, -.6], s: [6, -12, .66], k: [-.06] }],
    [.21, { b: [.01, -.07, .10, 2, 4, 0], t: [16, 6, 2], m: [-24, 58, .99], a: [2, -2], cm: [-.95, .2, 0], s: [36, -20, .56], n: [22, 2], k: [.12] }],
    [.29, { b: [.02, -.08, .13, 5, 5, 0], t: [22, 8, 2], a: [2, -4], k: [.18] }],
    [.44, { b: [0, -.08, .06, -14, 3, 0], t: [-14, 4, 0], m: [-62, 36, .76], a: [4, 12], cm: [-.8, -.1, -.6], s: [14, -18, .60], n: [10, 4], k: [.04] }],
    [.92, LANCIER_H]) };
COUPS.epeeG = veiller(GARDE, 9); COUPS.lanceG = veiller(LANCIER, 4);
// l'esquive : un bond ramassé, tête rentrée derrière le bouclier
COUPS.bond = { d: .56, K: suite([0, {}],
    [.08, { b: [0, -.20, .02, -10, 16, 0], t: [-8, 32, 0], h: [0, 8], g: [.10, .34, 4, .10, -14], d: [-.12, -.52, -18, .10, 48], m: [-112, -30, .80], a: [-48, 6], cm: [-.5, 0, -.8], s: [6, -8, .52], n: [4, 16] }],
    [.24, { b: [0, -.24, .06, -6, 18, 0], t: [-4, 34, 0], g: [.10, .46, 4, .05, -8], d: [-.12, -.62, -14, .20, 58] }],
    [.34, { b: [0, -.29, .04, -12, 12, 0], t: [-10, 28, 0], g: [.11, .32, 6, 0, 0], d: [-.13, -.34, -30, .02, 34], m: [-90, -40, .68], a: [-34, 14] }],
    [.56, GARDE]) };
// un coup reçu : le buste recule, le bouclier remonte
COUPS.encaisse = { d: .42, K: suite([0, {}], [.07, { b: [-.02, -.10, -.09, -34, -5, 0], t: [-38, -13, -5], h: [-14, -10], m: [-70, -40, .66], s: [2, -2, .46], n: [6, 14] }], [.18, { b: [-.02, -.10, -.06, -30, -1, 0], t: [-30, -3, -2], h: [-6, 0] }], [.42, GARDE]) };
// les soldats tiennent leur rang : même coup, puis le pied avant revient à sa place
const surPlace = (C, G = GARDE) => ({ d: C.d, K: C.K.map(([t, p], i) => i === C.K.length - 1 || !i ? [t, G] : [t, { ...p, r: [0] }]), retour: C.pas });
COUPS.tailleA = surPlace(COUPS.epeeA); COUPS.tailleB = surPlace(COUPS.epeeB); COUPS.tailleC = surPlace(COUPS.epeeC); COUPS.estocA = surPlace(COUPS.lanceA, LANCIER); COUPS.estocB = surPlace(COUPS.lanceB, LANCIER); COUPS.garde = COUPS.epeeG;

/* ---------- entre deux poses clés : des courbes sans à-coup ---------- */
const RETARD = { b: -.018, g: 0, d: 0, r: 0, t: 0, h: -.01, m: .012, a: .026, s: .01, n: .01, cm: .012, cs: 0, k: .01 }; // le bassin part, le buste suit, la lame arrive la dernière
function lire(K, c, i, t) {
  const n = K.length, y = k => K[k][1][c][i], x = k => K[k][0]; if (t <= x(0)) return y(0); if (t >= x(n - 1)) return y(n - 1); let k = 0; while (t > x(k + 1)) k++; const h = x(k + 1) - x(k), d = j => j < 0 || j > n - 2 ? 0 : (y(j + 1) - y(j)) / (x(j + 1) - x(j)), m = j => { if (j <= 0 || j >= n - 1) return 0; const a = d(j - 1), b = d(j); return a * b <= 0 ? 0 : 3 * (x(j + 1) - x(j - 1)) / ((2 * x(j + 1) - x(j) - x(j - 1)) / a + (x(j + 1) + x(j) - 2 * x(j - 1)) / b); };
  const s = (t - x(k)) / h, a = s * s * (3 - 2 * s); return y(k) * (1 - a) + y(k + 1) * a + h * (m(k) * s * (1 - s) * (1 - s) - m(k + 1) * s * s * (1 - s));
}
const pose = (C, t) => { const p = {}; for (const c in GARDE) p[c] = GARDE[c].map((_, i) => lire(C.K, c, i, t - RETARD[c])); const L = C.pas || C.retour; if (L) { const [a, b] = L, k = borne((t - a[0]) / (b[0] - a[0]), 0, 1); (C.pas ? p.d : p.g)[3] += Math.sin(k * Math.PI) * a[1]; } return p; };

// de combien le corps avance entre deux instants d'un coup, et combien dure ce coup
export const avance = (k, t0, t1) => { const K = COUPS[k]?.K; return K ? lire(K, 'r', 0, t1) - lire(K, 'r', 0, t0) : 0; }, duree = k => COUPS[k]?.d || 1;
// toutes les poses d'un squelette : { D : la table, clips : où trouver chaque coup }
// films : ce qui est déjà filmé pour ce squelette, et image(i) qui en lit une
// plus : les gestes des géants (gestesgeants.js), sur un cycle de 0 à 1
const BOUT = 1.05, GROS = .12, massue = (Q, p) => { // la massue ne s'enfonce pas dans la terre ; quand il la traîne, elle la touche tout le temps
  for (let i = 0; ; i++) { const M = corps(Q, p), y = M[ARME * 12 + 7] + M[ARME * 12 + 6] * BOUT - GROS, e = p.sol ? p.sol - y : p.ras ? (.03 - y) * p.ras : Math.max(0, .02 - y); if (i > 6 || Math.abs(e) < .004 || p.ras && p.ras < 1 && i) return M; p.a[1] = borne(p.a[1] + e / BOUT / Math.max(.35, Math.cos(p.a[1] * D)) / D, -86, 86); } };
export function forger(repos, T, films, image, plus) {
  const Q = squelette(repos, T), noms = Object.keys(COUPS), gr = Object.keys(GREFFES).filter(k => films[GREFFES[k][0]]), n = noms.reduce((s, k) => s + Math.round(COUPS[k].d * IPS) + (COUPS[k].loop ? 0 : 1), 0) + gr.reduce((s, k) => s + films[GREFFES[k][0]].n, 0), H = new Uint16Array(n * NOS * 12), clips = {}, h = THREE.DataUtils.toHalfFloat; let o = 0;
  for (const k of noms) { const C = COUPS[k], u = Math.round(C.d * IPS), m = u + (C.loop ? 0 : 1); clips[k] = { start: o, n: m, loop: C.loop || 0 }; for (let i = 0; i < m; i++) { const M = corps(Q, pose(C, i / u * C.d)); for (let j = 0; j < M.length; j++) H[(o + i) * NOS * 12 + j] = h(M[j]); } o += m; }
  for (const k of gr) { const [de, p, qui] = GREFFES[k], c = films[de]; clips[k] = { ...c, start: o }; for (let i = 0; i < c.n; i++) { const M = greffer(Q, image(c.start + i), p, qui); for (let j = 0; j < M.length; j++) H[(o + i) * NOS * 12 + j] = h(M[j]); } o += c.n; }
  if (!plus) return { H, n, clips };
  const L = Object.entries(plus).map(([k, C]) => [k, C, C.n || 72]), H2 = new Uint16Array((n + L.reduce((s, q) => s + q[2], 0)) * NOS * 12); H2.set(H);
  for (const [k, C, m] of L) { clips[k] = { start: o, n: m, loop: C.loop || 0 }; for (let i = 0; i < m; i++) { const u = i / (C.loop ? m : m - 1), p = C.f ? C.f(u) : pose(C, u), Z = C.sol; if (C.sans) p.sans = 1; if (Z) p.ras = borne(Math.min(u - Z[0], Z[1] - u) / Z[2], 0, 1); const M = massue(Q, p); for (let j = 0; j < M.length; j++) H2[(o + i) * NOS * 12 + j] = h(M[j]); } o += m; }
  return { H: H2, n: o, clips };
}
