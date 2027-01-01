// L'échine : le corps du cheval que l'on monte, et celui de son cavalier, calculés à chaque image au lieu d'être rejoués.
// Les foulées filmées donnent le mouvement des jambes ; par-dessus, l'encolure regarde où l'on va, le dos plie dans le virage,
// les membres s'allongent avec la vitesse, chaque sabot trouve le sol, et le cavalier encaisse tout cela avec ses reins.
import * as THREE from '../lib/three.module.min.js';
import { Os } from './chutes.js';
import { camper, SIEGE, RENE } from './cavalier.js';
import { hauteur } from './monde.js';

const S = Math.sin, C = Math.cos, borne = (v, a, b) => v < a ? a : v > b ? b : v, lisse = (t, a = 0, b = 1) => { t = borne((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dh = THREE.DataUtils.fromHalfFloat, vh = THREE.DataUtils.toHalfFloat, NC = 26, LC = NC * 12, NH = 35, LH = NH * 12;
// les allures filmées : longueur d'une foulée pour un cheval de taille 1 (mesurée sabot posé), et décalage qui fait tomber les mêmes jambes ensemble d'une allure à l'autre
export const ALLURES = { walk: { l: 1.75, o: 0 }, trot: { l: 1.5, o: .27 }, canter: { l: 1.7, o: .92 }, gallop: { l: 6.3, o: .21 } };
// l'instant où chaque sabot se pose, dans la foulée filmée : [antérieur droit, antérieur gauche, postérieur droit, postérieur gauche]
export const POSES = { walk: [.69, .17, .21, .70], trot: [.98, .48, .46, .96], canter: [.49, .18, .10, .93], gallop: [.75, .49, .50, .29] };
// quatre membres, du haut en bas : articulation du haut, os, part de l'écart de sol que chacun rattrape, sabot au repos, milieu de son appui
const MEMBRES = [
  { j: [-.14, 1.16, .46], os: [11, 9, 7, 6], f: [.1, .5, .9, 1], s: [-.13, .0, .62], c: .66, sab: 6 },
  { j: [.16, 1.16, .46], os: [12, 10, 22], f: [.15, .6, 1], s: [.13, .0, .62], c: .66, sab: 22 },
  { j: [-.13, 1.14, -.56], os: [17, 8, 20, 21], f: [.1, .5, .95, 1], s: [-.13, .0, -.66], c: -.58, sab: 20 },
  { j: [.13, 1.14, -.56], os: [18, 23, 24, 25], f: [.1, .5, .9, 1], s: [.13, .0, -.66], c: -.58, sab: 25 },
];
const TRONC = [[13, .11], [14, .48], [15, -.38], [19, -.53]], COU = [[16], [3], [0, 1, 2, 4, 5]], JC = [[.01, 1.57, .59], [.03, 1.82, .84], [.03, 1.96, .97]], SELLE_Z = -.08, LONG = 1.16;

/* ---------- petites transformations rigides, en trois lignes de quatre ---------- */
const T12 = () => new Float64Array(12), IDEM = Float64Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0), t_ = T12(), P3 = new Float64Array(3);
function fois(A, B, o) { for (let i = 0; i < 12; i += 4) { const a = A[i], b = A[i + 1], c = A[i + 2], d = A[i + 3]; for (let j = 0; j < 4; j++) t_[i + j] = a * B[j] + b * B[4 + j] + c * B[8 + j] + (j === 3 ? d : 0); } o.set(t_); return o; }
// tourner autour d'un point : lacet (vers +x), tangage (le nez vers le bas), roulis ; puis ce que faisait déjà l'os d'avant
const r_ = T12();
function autourDe(D, x, y, z, la, ta, ro, o) {
  const cy = C(la), sy = S(la), cx = C(ta), sx = S(ta), cz = C(ro), sz = S(ro);
  r_[0] = cy * cz + sy * sx * sz; r_[1] = -cy * sz + sy * sx * cz; r_[2] = sy * cx; r_[4] = cx * sz; r_[5] = cx * cz; r_[6] = -sx; r_[8] = -sy * cz + cy * sx * sz; r_[9] = sy * sz + cy * sx * cz; r_[10] = cy * cx;
  r_[3] = x - r_[0] * x - r_[1] * y - r_[2] * z; r_[7] = y - r_[4] * x - r_[5] * y - r_[6] * z; r_[11] = z - r_[8] * x - r_[9] * y - r_[10] * z; return fois(D, r_, o);
}
const ou = (M, b, p, o = P3) => { const k = b * 12; for (let i = 0; i < 3; i++) o[i] = M[k + i * 4] * p[0] + M[k + i * 4 + 1] * p[1] + M[k + i * 4 + 2] * p[2] + M[k + i * 4 + 3]; return o; };
const poserOs = (M, b, D) => { const k = b * 12; for (let i = 0; i < 12; i += 4) { const a = D[i], b_ = D[i + 1], c = D[i + 2], d = D[i + 3]; for (let j = 0; j < 4; j++) t_[i + j] = a * M[k + j] + b_ * M[k + 4 + j] + c * M[k + 8 + j] + (j === 3 ? d : 0); } for (let i = 0; i < 12; i++) M[k + i] = t_[i]; };

/* ---------- ce qu'un cheval vivant garde d'une image à l'autre ---------- */
export const vieDe = () => ({
  ph: 0, pr: 0, w: { walk: 0, trot: 0, canter: 0, gallop: 0 }, rep: 1, sautP: 0, sautF: 0, cabP: 0, ext: 1, al: 'idle', w_: 0, acc: 0,
  courbe: 0, regard: 0, tete: 0, frein: 0, brout: 0, souffle: 0, effort: 0, dy: [0, 0, 0, 0], tang: 0, calme: 0, oeil: 0, oeilT: 0,
});

export const Echine = {
  F: null, As: null, clips: null, D: null,
  // les lignes libres de la table des poses du cheval ; celles du cavalier sont prises parmi celles des corps qui tombent
  preparer(ch) { this.ch = ch; this.clips = ch.clips; this.D = ch.D; this.As = ch.assise; this.F = new Float32Array(ch.fin * LC); for (let i = 0; i < this.F.length; i++) this.F[i] = dh(ch.D[i]); this.libres = Array.from({ length: ch.libres }, (_, i) => ch.fin + i); Os.cheval = { D: ch.D, table: ch.os, y0: 1e9, y1: 0, libres: [] }; },
  prendre() { return this.libres?.pop(); }, rendre(l) { if (l !== undefined && !this.libres.includes(l)) this.libres.push(l); },
  // ajoute une allure filmée, à sa phase, pour la part k
  meler(cl, ph, k) { const c = this.clips[cl], f = c.start + (c.loop ? (ph - Math.floor(ph)) * c.n : borne(ph, 0, 1) * (c.n - 1)), i = Math.floor(f), t = f - i, a = i * LC, F = this.F, A = this.As; for (let q = 0; q < LC; q++) M[q] += (F[a + q] + (F[a + LC + q] - F[a + q]) * t) * k; for (let q = 0; q < 4; q++) as[q] += (A[i * 4 + q] + (A[i * 4 + 4 + q] - A[i * 4 + q]) * t) * k; },
  // la longueur d'une foulée en ce moment, pour une taille de 1 : la vitesse divisée par elle donne la cadence, et les sabots ne glissent pas
  foulee(V) { let l = 0, n = 0; for (const k in V.w) { l += V.w[k] * ALLURES[k].l; n += V.w[k]; } return Math.max(.35, l) * V.ext; },
  // a : le cheval ; V : sa vie ; ec : sa taille ; sol : chercher le terrain sous chaque sabot
  cheval(a, V, ec, ligne) {
    M.fill(0); as.fill(0); const s = Math.max(V.sautP, V.cabP), r = 1 - s; if (V.rep > .001) this.meler('idle', V.pr, V.rep * r); for (const k in V.w) if (V.w[k] > .001) this.meler(k, V.ph + ALLURES[k].o, V.w[k] * r); if (V.sautP > .001 || V.cabP > .001) this.meler('jump', V.cabP > V.sautP ? 5 / 17 : V.sautF, s);
    /* le dos : il plie dans le virage, centré sous la selle */
    const k0 = V.courbe, plie = (z, D) => { const u = borne(z, -.75, .62) - SELLE_Z, la = k0 * u, x = k0 * u * u * .5; DX[3] = x; return autourDe(DX, 0, 1.3, z, la, 0, 0, D); };
    for (const [b, z] of TRONC) poserOs(M, b, plie(z, D0)); if (V.souffle) { const e = V.souffle; for (let j = 0; j < 4; j++) M[13 * 12 + j] *= 1 + e; }
    /* les membres : foulée allongée ou raccourcie, sabots sur le terrain, aplomb dans les pentes, jambes en avant au freinage */
    const sc = S(a.cap), cc = C(a.cap), st = S(a.tang), sr = S(a.roul), air = V.sautP > .3 || V.cabP > .05; V.hy = V.hz = 0;
    for (let i = 0; i < 4; i++) { const m = MEMBRES[i], av = i < 2; plie(m.j[2], D0); ou(M, m.sab, m.s, h_); const marche = 1 - V.rep, al = (V.ext - 1) * (h_[2] - m.c) * marche; let fi = -Math.asin(borne(al / LONG, -.5, .5)); if (!air) fi += -a.tang * .62 - V.frein * (av ? .20 : .34); else if (V.cabP > .01) fi += av ? 0 : V.cabP * .80; if (av) fi -= V.brout * .10 * (i ? 1 : -.7); ou(M, m.os[0], m.j, j_); autourDe(D0, j_[0], j_[1], j_[2], 0, fi, 0, D1); if (!av) { V.hy += (D1[4] * h_[0] + D1[5] * h_[1] + D1[6] * h_[2] + D1[7]) * .5; V.hz += (D1[8] * h_[0] + D1[9] * h_[1] + D1[10] * h_[2] + D1[11]) * .5; } /* où sont les sabots de derrière : c'est sur eux qu'il se cabre */
      let dy = 0; if (!air) { const X = h_[0] * ec, Z = (h_[2] + al) * ec, g = (hauteur(a.x + cc * X + sc * Z, a.z - sc * X + cc * Z) - a.y) / ec; dy = borne(g + st * (h_[2] + al) - sr * h_[0], -.16, .24); } V.dy[i] += (dy - V.dy[i]) * .35; for (let q = 0; q < m.os.length; q++) { if (av && q && q < 3 && V.cabP > .01) { /* cabré, il replie les genoux et bat l'air, une jambe après l'autre */ const c = V.cabP / .8, w = S((V.cabT || 0) * 9 + i * 2.6); pli_[0] = m.s[0]; pli_[1] = q === 1 ? .92 : .50; pli_[2] = q === 1 ? .46 : .58; ou(M, m.os[q], pli_, j_); autourDe(D1, j_[0], j_[1], j_[2], 0, (q === 1 ? -.35 - .30 * w : 1.35 + .35 * w) * c, 0, D1); } D2.set(D1); D2[7] += V.dy[i] * m.f[q]; poserOs(M, m.os[q], D2); } }
    /* l'encolure : trois charnières ; elle regarde le virage, se dresse au freinage, s'allonge au galop, descend brouter */
    const ho = V.hoche = borne(as[2] * (V.w.walk * 1.5 + V.w.canter * .9 + V.w.gallop * .55), -.15, .15); /* l'encolure est son balancier : elle plonge quand l'avant se pose, elle remonte quand l'arrière pousse */ plie(.60, D0); D0[7] -= V.brout * .11; D0[11] += V.brout * .03; for (let i = 0; i < 3; i++) { ou(M, COU[i][0], JC[i], j_); const la = V.regard * LA[i]; autourDe(D0, j_[0], j_[1], j_[2], la, (V.tete + ho) * TA[i] + V.brout * BR[i], -la * .25, D0); for (const b of COU[i]) poserOs(M, b, D0); } ou(M, 16, JC[1], j_); V.ny = j_[1] - 1.82; V.nz = j_[2] - .84; ou(M, 15, BOUT, V.rb ??= new Float64Array(3)); /* ce que l'encolure tire de rênes */
    const k = ligne * LC, D = this.D; for (let q = 0; q < LC; q++) D[k + q] = vh(borne(M[q], -60, 60)); for (let q = 0; q < 4; q++) this.As[ligne * 4 + q] = as[q]; const O = Os.cheval; if (O.table.pret) { O.y0 = Math.min(O.y0, ligne); O.y1 = Math.max(O.y1, ligne); } else O.table.needsUpdate = true;
  },
  // le cavalier : son corps est calculé dans cavalier.js ; une pose filmée (le cor, l'instant où il se met en selle) peut encore s'y fondre
  homme(a, so, V, ligne) {
    const g = a.geo || a.T.geo, rig = so.rig(g), O = Os[rig], D = O.D, K = so.clips[g], dt = V.dt || 0, k = ligne * LH, cl = a.clB === 'selleCor' ? 1 : 0; V.dt = 0; V.film = V.film === undefined ? 1 : borne(V.film + (cl - V.film > 0 ? dt * 5 : -dt * 3.2), cl, 1); const ec = SANS.has(g) ? 0 : PELTE.has(g) ? .5 : 1; if (ec) { const q = this.ecus_[g] ??= mesurerEcu(so.geos[g]?.[0]); RENE.rx = q[0]; RENE.ry = q[1]; } camper(M, O, V, a, as, dt, V.dr?.arme ?? this.arme(a), ec);
    if (V.film > .002 && K[a.clB]) { const c = K[a.clB], f = c.start + (c.loop ? (a.phB - Math.floor(a.phB)) * c.n : borne(a.phB, 0, 1) * (c.n - 1)), i = Math.floor(f), t = f - i, p = i * LH, e = V.film * V.film * (3 - 2 * V.film); for (let q = 0; q < LH; q++) { const u = dh(D[p + q]), x = u + (dh(D[p + LH + q]) - u) * t + (q % 12 === 7 ? as[0] - SIEGE[0] : q % 12 === 11 ? as[1] - SIEGE[1] : 0); M[q] += (x - M[q]) * e; } }
    for (let q = 0; q < LH; q++) D[k + q] = vh(borne(M[q], -60, 60)); if (O.table.pret) { O.y0 = Math.min(O.y0 ?? 1e9, ligne); O.y1 = Math.max(O.y1 ?? 0, ligne); } else O.table.needsUpdate = true; return V.cav;
  },
  ecus_: {},
  sansEcu(a) { return SANS.has(a.geo || a.T.geo); },
  lame(a) { return LAMES.has(a.geo || a.T.geo); },
  arme(a) { return a.T.famille === 'arc' ? 'arc' : this.lame(a) ? 'epee' : 'lance'; },
  siege(ligne) { const A = this.As, i = ligne * 4; A[i] = SIEGE[0]; A[i + 1] = SIEGE[1]; A[i + 2] = A[i + 3] = 0; },
};
// la taille du bouclier de chacun : demi-largeur et demi-hauteur
function mesurerEcu(g) { const q = [.3, .3], A = g?.attributes; if (!A?.aOs) return [.46, .46]; for (let v = 0; v < A.position.count; v++) if (A.aOs.getX(v) === 23 && A.aPoids.getX(v) > .9) { q[0] = Math.max(q[0], Math.abs(A.position.getX(v))); q[1] = Math.max(q[1], Math.abs(A.position.getY(v))); } return q; }
const PELTE = new Set(['penthesilee', 'amazone']); /* le petit bouclier des Amazones se porte plus près du dos */
const LAMES = new Set(['ulysse', 'patrocle', 'penthesilee', 'amazone', 'hermes', 'hephaistos', 'demeter']), SANS = new Set(['nestor', 'paris', 'priam', 'calchas', 'apollon', 'artemis', 'helene', 'cassandre', 'zeus', 'poseidon', 'hera', 'hades', 'dionysos', 'demeter', 'hermes', 'hephaistos', 'aphrodite']);
const BOUT = [0, 1.94, .235]; /* là où finissent les rênes, au repos */
const LA = [.40, .34, .26], TA = [.55, .25, .20], BR = [1.14, .24, -.52], DX = Float64Array.from(IDEM);
const M = new Float64Array(Math.max(LC, LH)), as = new Float64Array(4), D0 = T12(), D1 = T12(), D2 = T12(), h_ = new Float64Array(3), j_ = new Float64Array(3), pli_ = new Float64Array(3);
