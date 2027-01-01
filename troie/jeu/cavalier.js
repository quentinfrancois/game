// Le cavalier : un corps entier calculé à chaque image, posé sur un cheval qui bouge. Aucune pose filmée ici.
// Le bassin épouse le dos du cheval avec un léger retard, les reins encaissent, la poitrine reste presque droite, la tête ne bouge plus ;
// les genoux tiennent les flancs, les jambes pendent libres (les Grecs montaient sans étriers), la main gauche suit l'encolure au bout des rênes,
// la droite porte l'arme et frappe là où est l'ennemi ; l'archer, lui, tient l'arc avec les rênes et tire au galop, de côté ou par-dessus la croupe. Repère : x à gauche, y en haut, z devant, en mètres d'un homme de taille 1.
const S = Math.sin, C = Math.cos, H = Math.hypot, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v, mel = (a, b, t) => a + (b - a) * t, lisse = (t, a = 0, b = 1) => { t = borne((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const M9 = () => new Float64Array(9), V3 = (x = 0, y = 0, z = 0) => Float64Array.of(x, y, z);
// la place du cavalier dans le repère du cheval : hauteur et recul du siège, et le petit décalage de la robe vers la gauche
export const SIEGE = [1.600, -.115], FESSES = .86, AXE = .0235;

/* ---------- petite mécanique ---------- */
// un ressort amorti : il dépasse, il revient, il ne saute jamais
function res(c, k, but, w, z, dt) { const s = c[k] ??= [but, 0], n = Math.max(1, Math.ceil(dt * w / .28)), h = dt / n; for (let i = 0; i < n; i++) { s[1] += ((but - s[0]) * w * w - 2 * z * w * s[1]) * h; s[0] += s[1] * h; } return s[0]; }
const res3 = (c, k, b, w, z, dt, o) => { for (let i = 0; i < 3; i++) o[i] = res(c, k + i, b[i], w, z, dt); return o; };
// lacet vers la gauche, tangage le nez en bas, roulis vers la droite
function rot(la, ta, ro, o) { const cy = C(la), sy = S(la), cx = C(ta), sx = S(ta), cz = C(ro), sz = S(ro); o[0] = cy * cz + sy * sx * sz; o[1] = -cy * sz + sy * sx * cz; o[2] = sy * cx; o[3] = cx * sz; o[4] = cx * cz; o[5] = -sx; o[6] = -sy * cz + cy * sx * sz; o[7] = sy * sz + cy * sx * cz; o[8] = cy * cx; return o; }
const ap = (R, v, o) => { const x = v[0], y = v[1], z = v[2]; o[0] = R[0] * x + R[1] * y + R[2] * z; o[1] = R[3] * x + R[4] * y + R[5] * z; o[2] = R[6] * x + R[7] * y + R[8] * z; return o; };
const unit = v => { const l = H(v[0], v[1], v[2]) || 1e-9; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
const orth = (v, d, o) => { const k = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; o[0] = v[0] - k * d[0]; o[1] = v[1] - k * d[1]; o[2] = v[2] - k * d[2]; return unit(o); }; // v, débarrassé de ce qui suit d
const croix = (a, b, o) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; o[0] = x; o[1] = y; o[2] = z; return o; };
const col = (X, Y, Z, o) => { for (let i = 0; i < 3; i++) { o[i * 3] = X[i]; o[i * 3 + 1] = Y[i]; o[i * 3 + 2] = Z[i]; } return o; };

/* ---------- les gestes de la main droite ---------- */
// p : la main ; d : où pointe l'arme ; c : où va le coude ; g : pouce vers la pointe (1) ou vers le talon de la lance, prise haute (-1)
const PORT = {
  lance: { repos: { p: [-.43, 1.15, .22], d: [.09, .96, .26], c: [-.5, -.6, -.6] }, trot: { p: [-.41, 1.17, .15], d: [.06, .80, .58], c: [-.7, -.35, -.9] }, galop: { p: [-.43, 1.17, .02], d: [.05, .30, .95], c: [-.7, -.1, -1.1] }, garde: { p: [-.37, 1.15, .08], d: [.02, .02, 1], c: [-.6, -.1, -1] }, cri: { p: [-.34, 1.84, .10], d: [.06, .90, .42], c: [-.9, .1, -.1] } },
  epee: { repos: { p: [-.37, 1.06, .22], d: [.06, .80, .60], c: [-.5, -.7, -.6] }, trot: { p: [-.39, 1.13, .15], d: [.02, .76, .62], c: [-.6, -.4, -.8] }, galop: { p: [-.48, 1.13, -.06], d: [-.22, .62, .25], c: [-.7, -.2, -.9] }, garde: { p: [-.46, 1.28, .10], d: [-.05, .80, .30], c: [-.9, -.3, -.5] }, cri: { p: [-.34, 1.84, .10], d: [.06, .90, .42], c: [-.9, .1, -.1] } },
  arc: { repos: { p: [-.27, 1.00, .25], d: [.5, .1, .8], c: [-.7, -.3, -.6] }, trot: { p: [-.28, 1.01, .22], d: [.5, .1, .8], c: [-.7, -.3, -.6] }, galop: { p: [-.30, 1.06, .16], d: [.5, .1, .8], c: [-.7, -.2, -.8] }, garde: { p: [-.27, 1.12, .22], d: [.5, .2, .8], c: [-.8, -.2, -.6] }, cri: { p: [-.34, 1.84, .10], d: [.06, .90, .42], c: [-.9, .1, -.1] } },
};
// la taille : un grand coup descendant, de l'arrière vers l'avant, puis l'arme file derrière. [instant, main, arme, coude]
const TAILLE = { [-1]: [[.00, [-.34, 1.76, -.14], [.20, .66, -.72], [-1, .2, -.3]], [.26, [-.52, 1.64, .22], [-.36, .84, .40], [-1, .1, -.2]], [.42, [-.62, 1.30, .36], [-.74, -.02, .67], [-.8, -.1, -.5]], [.58, [-.58, 1.04, .14], [-.60, -.72, .16], [-.5, -.2, -.9]], [.80, [-.46, 1.02, -.20], [-.34, -.30, -.89], [-.6, .1, -1]], [1, [-.46, 1.04, -.14], [-.3, .05, -.9], [-.6, 0, -1]]],
  1: [[.00, [-.24, 1.80, .02], [-.10, .80, -.58], [-1, .2, .1]], [.26, [-.02, 1.66, .36], [.30, .76, .58], [-.7, .1, .3]], [.42, [.24, 1.36, .46], [.76, .0, .65], [-.3, -.3, .5]], [.58, [.33, 1.12, .32], [.84, -.50, .16], [-.1, -.5, .5]], [.80, [.24, 1.16, .20], [.74, .05, -.66], [-.2, -.6, .5]], [1, [.20, 1.16, .20], [.70, .2, -.5], [-.3, -.6, .4]]] };
const suivreT = (T, u, P, D, E) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < u) i++; const a = T[Math.max(0, i - 1)], b = T[i], c = T[i + 1], d = T[Math.min(T.length - 1, i + 2)], t = borne((u - b[0]) / (c[0] - b[0]), 0, 1), cr = (q, k) => { const p0 = a[q][k], p1 = b[q][k], p2 = c[q][k], p3 = d[q][k]; return .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); }; for (let k = 0; k < 3; k++) { P[k] = cr(1, k); D[k] = cr(2, k); E[k] = cr(3, k); } };

/* ---------- le corps ---------- */
const R0 = M9(), R1 = M9(), RT = M9(), RH = M9(), R2 = M9(), a_ = V3(), b_ = V3(), c_ = V3(), d_ = V3(), e_ = V3(), h_ = V3(), k_ = V3(), n_ = V3(), x_ = V3(), y_ = V3(), z_ = V3(), P_ = V3(), W_ = V3(), E_ = V3(), T_ = V3(), G_ = V3(), F_ = V3(), N_ = V3();
let M, r;
const os = (b, R, p) => { const k = b * 12, q = r[b]; for (let i = 0; i < 3; i++) { M[k + i * 4] = R[i * 3]; M[k + i * 4 + 1] = R[i * 3 + 1]; M[k + i * 4 + 2] = R[i * 3 + 2]; M[k + i * 4 + 3] = p[i] - R[i * 3] * q[0] - R[i * 3 + 1] * q[1] - R[i * 3 + 2] * q[2]; } };
const jo = (b, q, o) => { const k = b * 12; for (let i = 0; i < 3; i++) o[i] = M[k + i * 4] * q[0] + M[k + i * 4 + 1] * q[1] + M[k + i * 4 + 2] * q[2] + M[k + i * 4 + 3]; return o; };
// un objet tenu : son centre, son axe long (z) et son dessus (y)
const objet = (b, p, d, up, kz = 1) => { z_[0] = d[0]; z_[1] = d[1]; z_[2] = d[2]; unit(z_); orth(up, z_, y_); croix(y_, z_, x_); const k = b * 12; for (let i = 0; i < 3; i++) { M[k + i * 4] = x_[i]; M[k + i * 4 + 1] = y_[i]; M[k + i * 4 + 2] = z_[i] * kz; M[k + i * 4 + 3] = p[i]; } };
const long = (i, j) => H(r[i][0] - r[j][0], r[i][1] - r[j][1], r[i][2] - r[j][2]);

// un bras entier : l'épaule est donnée par la poitrine, la main va en p, le coude du côté de c ; d, g : l'axe tenu dans le poing
function bras(g, RC, p, c, d, pr) {
  const cl = g ? 6 : 10, s = g ? 1 : -1, haut = lisse(p[1], 1.35, 1.8), devant = borne(p[2], -.2, .45); rot(s * -devant * .32, 0, s * haut * .34, R0); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R1[i * 3 + j] = RC[i * 3] * R0[j] + RC[i * 3 + 1] * R0[3 + j] + RC[i * 3 + 2] * R0[6 + j];
  os(cl, R1, jo(3, r[cl], a_)); jo(cl, r[cl + 1], a_); const l1 = long(cl + 1, cl + 2), l2 = long(cl + 2, cl + 3); for (let i = 0; i < 3; i++) h_[i] = p[i] - a_[i]; let l = H(h_[0], h_[1], h_[2]); const m = borne(l, Math.abs(l1 - l2) + .09, (l1 + l2) * .992); unit(h_); for (let i = 0; i < 3; i++) P_[i] = a_[i] + h_[i] * m;
  orth(c, h_, k_); const q = (l1 * l1 - l2 * l2 + m * m) / (2 * m), v = Math.sqrt(Math.max(0, l1 * l1 - q * q)); for (let i = 0; i < 3; i++) { e_[i] = a_[i] + h_[i] * q + k_[i] * v; b_[i] = e_[i] - a_[i]; c_[i] = P_[i] - e_[i]; n_[i] = -k_[i]; } unit(b_); unit(c_);
  // le haut du bras, puis l'avant-bras : le pli du coude garde le même axe
  orth(n_, b_, z_); for (let i = 0; i < 3; i++) x_[i] = b_[i] * s; croix(z_, x_, y_); os(cl + 1, col(x_, y_, z_, R1), a_); for (let i = 0; i < 3; i++) { x_[i] = c_[i] * s; N_[i] = y_[i]; } orth(N_, x_, y_); croix(x_, y_, z_); os(cl + 2, col(x_, y_, z_, R1), e_);
  // le poing : il se ferme sur ce qu'il tient sans se casser
  if (d) { for (let i = 0; i < 3; i++) d_[i] = d[i] * pr; const k = Math.abs(d_[0] * c_[0] + d_[1] * c_[1] + d_[2] * c_[2]), t = .85 - .45 * lisse(k, .6, 1); for (let i = 0; i < 3; i++) d_[i] = z_[i] * (1 - t) + d_[i] * t; unit(d_); orth(x_, d_, x_); croix(d_, x_, y_); col(x_, y_, d_, R1); } os(cl + 3, R1, P_); return P_;
}
function jambe(g, dt, c, K, tib, pointe) {
  const t = g ? 14 : 18, s = g ? 1 : -1; jo(0, r[t], a_); const l1 = long(t, t + 1), l2 = long(t + 1, t + 2); for (let i = 0; i < 3; i++) b_[i] = K[i] - a_[i]; unit(b_); for (let i = 0; i < 3; i++) { e_[i] = a_[i] + b_[i] * l1; c_[i] = tib[i]; } unit(c_); for (let i = 0; i < 3; i++) P_[i] = e_[i] + c_[i] * l2;
  n_[0] = s * .62; n_[1] = .18; n_[2] = .9; for (let i = 0; i < 3; i++) y_[i] = -b_[i]; orth(n_, y_, z_); croix(y_, z_, x_); os(t, col(x_, y_, z_, R1), a_); for (let i = 0; i < 3; i++) { N_[i] = x_[i]; y_[i] = -c_[i]; } orth(N_, y_, x_); croix(x_, y_, z_); os(t + 1, col(x_, y_, z_, R1), e_);
  z_[0] = s * .42; z_[1] = -pointe; z_[2] = .9; unit(z_); n_[0] = s * .05; n_[1] = 1; n_[2] = 0; orth(n_, z_, y_); croix(y_, z_, x_); os(t + 2, col(x_, y_, z_, R1), P_); os(t + 3, R1, jo(t + 2, r[t + 3], a_));
}

/* ---------- la masse ---------- */
// Un corps pesant suivi dans le vrai monde, pas dans celui du cheval : il garde son élan. Le cheval part, il reste un instant en arrière ; le dos retombe, il s'écrase puis remonte ; le virage le déporte.
// s : position, vitesse, dernier but ; T : où les muscles voudraient qu'il soit ; wh, wv : leur fermeté, de côté et de haut en bas ; z : ce qu'ils amortissent
function masse(c, k, T, wh, wv, z, dt) {
  let s = c[k]; if (!s || H(T[0] - s[6], T[1] - s[7], T[2] - s[8]) > 1.3) { s = c[k] = Float64Array.of(T[0], T[1], T[2], 0, 0, 0, T[0], T[1], T[2]); return s; } if (dt < 1e-4) { for (let i = 0; i < 3; i++) { s[i] += T[i] - s[6 + i]; s[6 + i] = T[i]; } return s; }
  const n = Math.max(1, Math.ceil(dt * Math.max(wh, wv) / .25)), h = dt / n; for (let i = 0; i < 3; i++) { const w = i === 1 ? wv : wh, tv = (T[i] - s[6 + i]) / dt; let p = s[i], v = s[3 + i] || tv; for (let q = 0; q < n; q++) { v += (w * w * (s[6 + i] + tv * h * q - p) + 2 * z * w * (tv - v)) * h; p += v * h; } s[i] = p; s[3 + i] = v; s[6 + i] = T[i]; } return s;
}
const RR = M9(), OR = V3(), TM = V3(), LM = V3(); // le repère du cheval dans le monde, à l'échelle du cavalier
const monde = (v, o) => { ap(RR, v, o); for (let i = 0; i < 3; i++) o[i] += OR[i]; return o; };
const selon = (s, o) => { const x = s[0] - OR[0], y = s[1] - OR[1], z = s[2] - OR[2]; o[0] = RR[0] * x + RR[3] * y + RR[6] * z; o[1] = RR[1] * x + RR[4] * y + RR[7] * z; o[2] = RR[2] * x + RR[5] * y + RR[8] * z; return o; };
// un point du corps, tel que son poids le laisse en ce moment
const pese = (c, k, v, wh, wv, z, dt, o) => selon(masse(c, k, monde(v, TM), wh, wv, z, dt), o);

/* ---------- ce que fait un cavalier quand rien ne presse ---------- */
// flatter l'encolure, regarder alentour, se rasseoir, soupeser son arme, laisser pendre une jambe : [durée, allure la plus vive]
const MANIES = { caresse: [3.4, 2.6], alentour: [3.2, 6], rasseoir: [1.3, 3], arme: [2.2, 3], poids: [5.5, .3] };
function manies(c, v, calme, dt) {
  const g = c.manie; if (g) { g.t += dt; if (!calme || v > MANIES[g.k][1] + 1.5) g.f = (g.f ?? 1) - dt * 4; if (g.t > MANIES[g.k][0] || g.f <= 0) { c.manie = null; c.manT = 2.5 + Math.random() * 5; } return; }
  if (!calme) { c.manT = Math.max(c.manT || 0, 2); return; } if ((c.manT = (c.manT ?? 2.2) - dt) > 0) return; const L = Object.keys(MANIES).filter(k => v <= MANIES[k][1] && k !== c.manA); if (!L.length) return; const k = c.manA = L[Math.floor(Math.random() * L.length)]; c.manie = { k, t: 0, s: Math.random() < .5 ? -1 : 1 };
}

// M_ : où écrire ; O : le squelette ; V : la vie du cheval ; a : l'homme ; as : le siège en ce moment ; arme : 'lance' ou 'epee'
export function camper(M_, O, V, a, as, dt, arme, bouclier) {
  M = M_; r = O.r; const c = V.cav ??= {}, w = V.w, pas = w.walk, tro = w.trot, can = w.canter, gal = w.gallop, rep = V.rep, J = a.saut_, air = V.sautP, cab = V.cabP / .8, v = a.v, te = (a.tang || 0) + (a.pa || 0), F = V.frein, ph = V.ph * TAU, bal = c.bal = (c.bal || 0) + dt; dt = Math.min(dt, .1);
  const G = V.gs, gu = G ? G.u : 0, gk = c.gk = (c.gk || 0) + borne((G ? 1 : 0) - (c.gk || 0), -dt * 4.5, dt * 9), g1 = lisse(gk); // un geste en cours, et sa part dans le corps
  { const e = a.monte ? 1.4 : a.ech; rot(a.cap, te, a.roul || 0, RR); OR[0] = (a.x + (V.leve ? V.cx || 0 : 0)) / e; OR[1] = (a.y + (a.ty || 0) + (V.leve ? V.cy || 0 : 0)) / e; OR[2] = (a.z + (V.leve ? V.cz || 0 : 0)) / e; }
  manies(c, v, !G && !V.garde && !J && !(a.cri > 0) && !(a.cabre > 0) && F < .3, dt); const ma = c.manie, mk = k => ma?.k === k ? lisse(ma.t, 0, .55) * (1 - lisse(ma.t, MANIES[k][0] - .6, MANIES[k][0])) * (ma.f ?? 1) : 0, mCar = mk('caresse'), mAl = mk('alentour'), mRas = ma?.k === 'rasseoir' ? S(Math.PI * borne(ma.t / 1.3, 0, 1)) * (ma.f ?? 1) : 0, mArm = mk('arme'), mPo = mk('poids'), ms = ma?.s || 1;
  /* il lance son cheval : les talons serrent deux fois, le corps va devant ; l'effort retombe quand l'allure est prise */
  if (V.acc > 1.5 && v < 11 && (c.talT || 0) <= 0 && !J) { c.tal = 0; c.talT = 2.6; } c.talT = (c.talT || 0) - dt; if (c.tal !== undefined) { c.tal += dt / .62; if (c.tal > 1) c.tal = undefined; } const tal = c.tal === undefined ? 0 : Math.max(0, S(c.tal * TAU * 2)) * (1 - c.tal * .4), elan = res(c, 'el', borne(V.acc / 3, -1, 1), 5, .7, dt);
  /* un coup reçu, un coup donné : le corps encaisse */
  if (c.pv !== undefined && a.pv < c.pv - a.T.pv * .012 && c.tr) { const f = borne((c.pv - a.pv) / a.T.pv * 14, .5, 1.6), q = Math.random() * TAU; c.tr[3] += S(q) * f; c.tr[5] += C(q) * f; c.tr[4] -= f * .5; } c.pv = a.pv; if (G && G.M?.toque !== c.toq) { if (c.toq !== undefined && c.tr) { c.tr[3] -= S(a.cap) * 1.1; c.tr[5] -= C(a.cap) * 1.1; if (c.mp_) { c.mp_[3] -= S(a.cap) * 2.2; c.mp_[5] -= C(a.cap) * 2.2; } } c.toq = G.M?.toque; }

  /* le siège : au pas il roule d'une hanche sur l'autre, au trot il rebondit, au petit galop il se balance, au grand galop il se lève et ses jambes amortissent */
  const sy = res(c, 'y', as[0], mel(mel(26, 17, can), 10, gal), mel(.34, .5, gal), dt), lev = .010 * tro + .048 * tro * Math.max(0, C(2 * (ph - 4.0))) + .020 * can + .135 * gal + .10 * air + .05 * gk + .055 * mRas + .03 * tal, sol = as[0] - 1.648, by = Math.max(sol, sy - 1.648 + lev), bz = (as[1] + .115) * (1 + .6 * can) - gal * .075 + air * .05 - F * .05 - elan * .02;
  const sp = as[2], tr = as[3]; const chute = res(c, 'choc', 0, 16, .5, dt); if (V.chocC) { c.choc[1] += 2.2 * V.chocC; V.chocC = 0; } // à la réception, tout le corps descend d'un coup puis remonte
  const hr = .105 * pas * S(ph + 1.2) + .05 * tro * S(ph) + .05 * can * S(ph + .6) + .05 * gal * S(ph + 2.2) + tr * .5 + rep * .018 * S(bal * .7) + mPo * .13 * ms + mRas * .09 * ms, hl = .10 * pas * S(ph + .4) + .05 * can * S(ph) - .09 * can - .06 * gal * S(ph + 1) + mAl * .12 * ms, hx = .016 * pas * S(ph + 1.2) + .012 * tro * S(ph) + .014 * gal * S(ph + 2.2) + mPo * .018 * ms;
  const pBas = res(c, 'pb', sp * mel(1.05, .7, gal) - .05 + .03 * pas + .07 * can + .52 * gal + .22 * air - F * .24 + cab * .18 + .10 * g1 + elan * .07, 24, .55, dt); rot(hl, pBas, hr, R0); P_[0] = AXE + hx; P_[1] = r[0][1] + by - chute * .10; P_[2] = r[0][2] + .04 + bz; os(0, R0, P_); const px = P_[0], py = P_[1], pz = P_[2];
  /* le tronc : une masse tenue par les reins au-dessus du bassin. Les muscles disent où il devrait être, son poids décide du reste */
  const vir = borne((V.e || 0) * .55 + (V.w_ || 0) * .35, -1, 1) * lisse(v, .5, 3), pen = .03 * rep + .02 * pas + .05 * tro + .10 * can + 1.02 * gal - F * .74 + Math.max(0, elan) * .30 + tal * .16 + (J ? J.u < .45 ? .38 : -.10 : 0) + cab * .36 + (G ? G.pen * gk : 0) + (c.gardeK || 0) * .12 + mCar * .30 + mRas * .12, lo = pen - borne(te, -.9, .5) * mel(.72, .68, cab), ro0 = (a.roul || 0) * .30 - vir * .10 + (G ? G.ro * gk : 0) - mPo * .07 * ms - mCar * .10 - hr * .25;
  const LT = .50, k0 = S(lo); T_[0] = px - S(ro0) * LT; T_[1] = py + C(lo) * C(ro0) * LT; T_[2] = pz + k0 * LT; pese(c, 'tr', T_, mel(mel(8.2, 12, gal), 15, g1), mel(mel(15, 12.5, tro), 13.5, gal), mel(mel(.36, .58, gal), .58, g1), dt, LM); const tasse = borne(T_[1] - LM[1], -.10, .12); c.tasse = tasse;
  const dx = borne(LM[0] - px, -.34, .34), dy = Math.max(.15, LM[1] - py), dz = LM[2] - pz, tp = borne(Math.atan2(dz, H(dx, dy)), -1.1, 1.45), tl = borne(Math.atan2(-dx, dy), -.75, .75), pHaut = tp + (tp - pBas) * .30 + tasse * 1.9 + chute * .5 + (c.bal ? .014 * rep * S(bal * 1.35) : 0);
  const tv = res(c, 'tv', borne(vir * .62 + (V.w_ || 0) * .10, -.6, .6) + (G ? G.vr * gk : 0) - hl * 1.15 + mAl * .42 * ms + mCar * -.22, 9.5, .5, dt), tr_ = tl + (tl - hr) * .30;
  // la vague qui monte du bassin : chaque vertèbre suit la précédente
  const ks = [0, .22, .60, 1]; let p = 0; for (let i = 1; i < 4; i++) { const k = ks[i]; rot(mel(hl, tv, k), mel(pBas, pHaut, k), mel(hr, tr_, k), R0); os(i, R0, jo(p, r[i], a_)); p = i; } RT.set(R0);
  /* la tête : le regard reste à l'horizon et précède tout : il va au virage avant les épaules, et les épaules avant le cheval */
  if ((c.reT = (c.reT || 0) - dt) < 0) { c.reT = 1.2 + Math.random() * 3; c.re = Math.random() < .35 ? 0 : (Math.random() - .5) * 1.1; c.rep = Math.random() < .3 ? .14 : 0; } const vis = lisse(v, 0, 5), ly = res(c, 'tl', G && G.yeux !== undefined ? borne(G.yeux, -1.25, 1.25) : borne((V.e || 0) * .85 + (V.w_ || 0) * .25 + (c.re || 0) * mel(.9, .30, vis) + mAl * 1.05 * ms + mCar * .12, -1.25, 1.25), 9, .7, dt);
  const lp = res(c, 'tp', -te * .75 + .04 + (c.rep || 0) * (1 - vis) - (c.gardeK || 0) * .02 + (G ? .18 * gk : 0) + mCar * .42 - F * .06 + (pHaut - lo) * .30 + tasse * 1.1, 13, .42, dt), lr = res(c, 'tro', -(a.roul || 0) * .70 + tr_ * .18 + ro0 * .10, 10, .5, dt);
  rot(mel(tv, ly, .5), mel(pHaut, lp, .52), mel(tr_, lr, .5), R0); os(4, R0, jo(3, r[4], a_)); rot(ly, lp, lr, RH); os(5, RH, jo(4, r[5], a_));
  /* les jambes : le genou tient le flanc ; le bas de la jambe pend et ballotte à son propre rythme, recule au galop, passe devant quand on freine */
  const bj = -.05 * tro - .16 * can - .86 * gal - .55 * air + .42 * F - .18 * cab;
  for (const g of [1, 0]) { const s = g ? 1 : -1, al = S(ph + (g ? 0 : Math.PI)) * (.045 * pas + .03 * tro), po = Math.max(0, mPo * ms * -s); K_[0] = AXE + hx * .4 + s * (.352 + .03 * tal); K_[1] = .625 + by * .32 + .02 * can + .095 * gal - s * hr * .10; K_[2] = .185 + .04 * can + .105 * gal + .06 * F + al * .5 + s * hl * .12 + sp * .05 + .05 * po;
    jo(0, r[g ? 14 : 18], a_); for (let i = 0; i < 3; i++) b_[i] = K_[i] - a_[i]; unit(b_); const l1 = long(g ? 14 : 18, g ? 15 : 19), l2 = long(g ? 15 : 19, g ? 16 : 20); for (let i = 0; i < 3; i++) e_[i] = a_[i] + b_[i] * l1; n_[0] = s * (.045 - .04 * gal - .02 * can + .20 * tal); n_[1] = -1; n_[2] = bj + al + .22 * po - .30 * tal + (G && G.co === s ? .06 : 0) * gk; unit(n_); for (let i = 0; i < 3; i++) T_[i] = e_[i] + n_[i] * l2;
    pese(c, g ? 'jg' : 'jd', T_, mel(6.6, 9.5, Math.max(gal, F)), 15, .26, dt, LM); for (let i = 0; i < 3; i++) N2_[i] = LM[i] - e_[i]; unit(N2_); N2_[0] = s * borne(N2_[0] * s, -.02, .34); N2_[1] = Math.min(N2_[1], -.45); N2_[2] = borne(N2_[2], -.95, .75); jambe(g, dt, c, K_, N2_, .12 + .20 * gal - .34 * F + .22 * rep + borne((N2_[2] - n_[2]) * .9, -.35, .35) + tal * .25); }
  /* la main droite : elle porte l'arme, avec son poids et son retard ; un coup la mène où il faut */
  const A = PORT[arme] || PORT.epee, lent = rep + pas, mou = res(c, 'mou', -tasse * 7, 11, .30, dt), kg = c.gardeK = (c.gardeK || 0) + borne((V.garde ? 1 : 0) - (c.gardeK || 0), -dt * 1.6, dt * 3.2), kc = c.criK = (c.criK || 0) + borne((a.cri > 0 ? 1 : 0) - (c.criK || 0), -dt * 3.5, dt * 5), g0 = lisse(kg), c0 = lisse(kc);
  for (let i = 0; i < 3; i++) { const m = (q) => mel(mel(A.repos[q][i] * lent + A.trot[q][i] * tro + A.galop[q][i] * (can * .8 + gal) + A.trot[q][i] * can * .2, A.garde[q][i], g0), A.cri[q][i], c0); P2_[i] = m('p'); W_[i] = m('d'); E_[i] = m('c'); }
  const vis_ = (o, q) => { h_[0] = q[0]; h_[1] = q[1] - r[1][1]; h_[2] = q[2]; ap(RT, h_, o); jo(1, r[1], a_); for (let i = 0; i < 3; i++) o[i] += a_[i]; return o; }; // un point donné par rapport à la poitrine
  vis_(T_, P2_); P2_[1] = mel(P2_[1], T_[1], .8); P2_[0] = mel(P2_[0], T_[0], .75); P2_[2] = mel(P2_[2], T_[2], .55); P2_[1] += mArm * .20 + .02 * S(ph * 2) * pas; P2_[0] -= mArm * .05; W_[1] += mArm * .5; pese(c, 'mp_', P2_, mel(12, 17, g1), mel(11, 17, g1), .46, dt, P2_); W_[1] += borne(c.mp_[4] - (c.tr[4] || 0), -1.2, 1.2) * .10; res3(c, 'md', W_, 9, .38, dt, W_); E_[0] -= mou * .55; E_[1] += mou * .9; let prise = 1;
  const tir = G?.type === 'arc' ? G : null, tk = tir ? lisse(tir.entree) * (1 - lisse(tir.sortie)) : 0, tire = tir && gu < .52 ? lisse(gu, .20, .46) : 0;
  if (tir) { // l'archer : la main gauche pousse l'arc vers l'ennemi, la droite prend la flèche par-dessus l'épaule, l'encoche, tire la corde jusqu'au menton et lâche
    jo(3, r[7], b_); for (let i = 0; i < 3; i++) V_[i] = tir.cible[i] - b_[i]; unit(V_); const l = (long(7, 8) + long(8, 9)) * .965; for (let i = 0; i < 3; i++) L_[i] = b_[i] + V_[i] * l; /* le poignet gauche */ vis_(N_, CARQ); const n = lisse(gu, .03, .20), f = gu < .52 ? 0 : lisse(gu, .52, .66) * (1 - lisse(gu, .72, 1) * .7); for (let i = 0; i < 3; i++) { const e = L_[i] + V_[i] * (.088 - .20 - .55 * tire - .07); T_[i] = mel(N_[i], e, n) - V_[i] * f * .16; } T_[1] += S(Math.PI * n) * .08; T_[0] -= f * .10; for (let i = 0; i < 3; i++) { P2_[i] = mel(P2_[i], T_[i], tk); W_[i] = mel(W_[i], V_[i], tk); E_[i] = mel(E_[i], COUD[i], tk); } }
  else if (G) { // le coup : d'où part la main, ce qu'elle traverse, et le retour au port d'arme
    const e = lisse(G.entree), s = lisse(G.sortie); if (G.type === 'taille') suivreT(TAILLE[G.co], gu, T_, G_, F_); else { const q = G.co > 0 ? [-.16, 1.74, .10] : [-.42, 1.66, -.14], f = lisse(gu, .10, .42) * (1 - lisse(gu, .55, 1) * .85); for (let i = 0; i < 3; i++) { T_[i] = q[i]; F_[i] = G.co > 0 ? [-.9, .2, .1][i] : [-1, .25, -.5][i]; } vis_(N_, T_); for (let i = 0; i < 3; i++) G_[i] = G.cible[i] - N_[i]; unit(G_); jo(3, r[11], b_); const l = (long(11, 12) + long(12, 13)) * .97; for (let i = 0; i < 3; i++) T_[i] = mel(N_[i], b_[i] + G_[i] * l - (i === 1 ? 0 : 0), f); prise = -1; }
    if (G.type === 'taille') vis_(T_, T_); const t = e * (1 - s); for (let i = 0; i < 3; i++) { P2_[i] = mel(P2_[i], T_[i], t); W_[i] = mel(W_[i], G_[i], t); E_[i] = mel(E_[i], F_[i], t); } if (t < .5) prise = 1; }
  unit(W_); bras(0, RT, P2_, E_, W_, prise); Q_.set(P_); // l'arme passe dans le poing
  ap(R1, V3p(-.088, -.028, 0), b_); for (let i = 0; i < 3; i++) b_[i] += P_[i]; n_[0] = 0; n_[1] = .35; n_[2] = 1; if (G && G.type === 'taille') { n_[0] = TAILLE[G.co][3][2][0] * .2; n_[1] = -.4; } objet(22, b_, W_, Math.abs(W_[2]) > .8 ? HAUT : n_, arme === 'lance' ? .74 : 1); c.pointe ??= V3(); for (let i = 0; i < 3; i++) c.pointe[i] = b_[i] + W_[i] * (arme === 'lance' ? 1.62 : .66);
  /* la main gauche : les rênes, qui suivent l'encolure ; au combat elle lève le bouclier */
  const kb = bouclier ? lisse(c.bk = (c.bk || 0) + borne((V.garde || G || a.cri > 0 ? 1 : 0) - (c.bk || 0), -dt * .9, dt * 2.6)) : 0, flat = mCar * S(Math.PI * borne(ma ? (ma.t - .5) * .8 : 0, 0, 4) * 2) * .07, rn = [mel(.075 + .02 * S(ph) * pas + vir * .10, .125, mCar), mel(1.185 + by * .40 - .02 * gal + (V.ny || 0) * .55 + .045 * gal + F * .09 + tal * .03, 1.50, mCar), mel(.245 + (V.nz || 0) * .75 + .24 * gal + .06 * can - F * .26 + tal * .07 - Math.abs(vir) * .03, .60 + flat, mCar)]; T_[0] = .30; T_[1] = 1.22; T_[2] = .30; vis_(T_, T_); for (let i = 0; i < 3; i++) P3_[i] = mel(rn[i], T_[i], kb); res3(c, 'mg', P3_, 17, .55, dt, P3_); n_[0] = .1; n_[1] = .9; n_[2] = .45; E_[0] = mel(.55, .9, kb) + mou * .55; E_[1] = -.75 + mou * .9; E_[2] = mel(-.6, -.3, kb); F_[0] = n_[0]; F_[1] = n_[1]; F_[2] = n_[2]; if (arme === 'arc') { P3_[0] += .10 * (1 - tk); F_[0] = -.35; F_[1] = .75; F_[2] = .55; G_[0] = .55; G_[1] = -.30; G_[2] = .75; if (tir) { orth(HAUT, V_, N_); N_[0] -= V_[2] * .16; N_[2] += V_[0] * .16; for (let i = 0; i < 3; i++) { P3_[i] = mel(P3_[i], L_[i], tk); F_[i] = mel(F_[i], N_[i], tk); G_[i] = mel(G_[i], V_[i], tk); E_[i] = mel(E_[i], COUG[i], tk); } } U_.set(F_); W_.set(G_); } bras(1, RT, P3_, E_, F_, 1);
  if (arme === 'arc') { /* l'arc dans la paume, sa corde, et la flèche quand elle est prise */
    ap(R1, V3p(.088, -.028, 0), b_); for (let i = 0; i < 3; i++) b_[i] += P_[i]; orth(W_, unit(U_), G_); objet(24, b_, U_, G_); const k = .20 + .55 * tire * tk; for (let i = 0; i < 3; i++) c_[i] = b_[i] - G_[i] * k; objet(25, c_, U_, G_); const fl = tir && gu > .02 && gu < .52 && tir.entree > .5 && tir.sortie === 0, n = lisse(gu, .03, .20); if (fl) { for (let i = 0; i < 3; i++) { h_[i] = mel(Q_[i], c_[i], n); N_[i] = mel(FL0[i], G_[i], n); } objet(26, h_, N_, FLH); } else { M.fill(0, 312, 324); for (let i = 0; i < 3; i++) M[312 + i * 4 + 3] = c_[i]; } }
  if (bouclier) { /* hors du combat, le bouclier pend dans le dos à son baudrier, du côté gauche ; à l'alerte il passe au bras */
    jo(8, r[8], a_); jo(8, r[9], b_); h_[0] = .30; h_[1] = 1.10 - r[1][1]; h_[2] = -.27; ap(RT, h_, c_); jo(1, r[1], d_); T_[0] = .80; T_[1] = -.10 + .05 * S(ph * 1) * (1 - rep); T_[2] = -.58; ap(RT, T_, T_); G_[0] = .96; G_[1] = .04; G_[2] = .30; const arc = S(Math.PI * kb) * .16; for (let i = 0; i < 3; i++) { h_[i] = mel(c_[i] + d_[i], (a_[i] + b_[i]) * .5 + (i === 0 ? .10 : 0), kb) + (i === 0 ? arc : 0); W_[i] = mel(T_[i], G_[i], kb); } /* il bat contre le dos au bout de son baudrier */ pese(c, 'bou', h_, mel(13, 30, kb), mel(12, 30, kb), .34, dt, LM); for (let i = 0; i < 3; i++) { const e = borne(LM[i] - h_[i], -.07, .07); h_[i] += e; W_[i] += i === 1 ? -e * 2.2 : 0; } objet(23, h_, W_, HAUT); }
  for (const [o, p] of SUITE) { const k = o * 12; if (o === 23 && bouclier || arme === 'arc' && o > 23 && o < 27) continue; for (let i = 0; i < 12; i++) M[k + i] = M[p * 12 + i]; }
  return M;
}
const CARQ = V3(-.17, 1.70, -.20), COUD = V3(-.9, .45, -.3), COUG = V3(.5, -.6, -.2), FL0 = V3(.15, .95, -.30), FLH = V3(.1, .9, .3), V_ = V3(), L_ = V3(), Q_ = V3(), U_ = V3(), K_ = V3(), N2_ = V3(), P2_ = V3(), P3_ = V3(), HAUT = V3(0, 1, 0), vp_ = V3(), V3p = (x, y, z) => { vp_[0] = x; vp_[1] = y; vp_[2] = z; return vp_; }, SUITE = [[23, 8], [24, 9], [25, 9], [26, 9], [27, 13], [28, 13], [29, 13], [30, 3], [31, 3], [32, 13], [33, 3], [34, 13]];
