// L'atelier de siège et ses catapultes : les mêmes machines que celles du fort, montées sur quatre roues. Leurs servants les poussent, puis remontent les servir.
// Elles forment une troupe d'un seul membre : on les choisit, on les envoie et on les perd comme une troupe, et on les vise comme une catapulte (voir catapultes.js).
import * as THREE from '../lib/three.module.min.js';
import { Bati, PLANS, garnir, maille, aspis, BOIS, BOISC, BRONZE, BRIQUE, TUILE, PIERRE, PIERRE2, RONDIN, BLEU, ROUGE } from './bati.js';
import { hauteur, bloque } from './monde.js'; import { ecarter } from './empreintes.js'; import { pied } from './fort.js';
import { machineC, PONT_S, POSE_, PORTEE, PRES } from './catapultes.js';

const R = Math.random, S = Math.sin, C = Math.cos, H = Math.hypot, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v, mel = (a, b, t) => a + (b - a) * t, angle = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; }, vive = b => !!b && !b.mort && b.membres.length > 0;
const E_ = .95, SOL = 1.22, ROUE = .575, CUIR = [.27, .15, .08], CORDE = [.47, .35, .19], CHENE = [.30, .185, .095]; // sa taille, la hauteur du plateau au-dessus du sol et le rayon des roues, à l'échelle de la machine
const AVANT = 1.25, ARRIERE = -2.05, BARRE = -3.66, MAIN = BARRE - .80 / E_; // les essieux, la barre que l'on pousse, la place de ceux qui poussent
const FLANC = 1.72 * E_, NEZ = 1.95 * E_, DOS = 3.05 * E_, QUEUE = (-MAIN + .45) * E_;
export const CATA_MAX = 8;
export const CATAPULTE = { nom: 'Catapulte', famille: 'inf', geo: 'helepole', n: 1, pop: 3, pv: 900, deg: 0, vit: 3.1, portee: 62, cad: 1, echelle: 1.75, geant: 1, tour: 1, cata: 1, cmd: 0, cout: { nour: 60, bois: 160, fer: 60 }, temps: 26, corps: 2.0, role: 'Roule où tu l’envoies, puis lance des rochers. Fragile : garde des hommes devant elle' };

/* ---------- la machine sur ses roues ---------- */
// le plateau de la machine est à zéro, le sol est à -SOL
PLANS.e_mobile = () => {
  const B = machineC(true);
  for (const s of [-1, 1]) {
    B.boite(s * .74, -.40, -.52, .28, .60, 4.86, CHENE, 1); for (const z of [-2.86, 1.80]) B.boite(s * .74, -.42, z, .33, .64, .12, BRONZE, 3); // les deux longerons
    for (const z of [AVANT, ARRIERE]) B.boite(s * .74, ROUE - SOL - .17, z, .34, .36, .46, BOISC, 1).boite(s * .74, ROUE - SOL - .19, z, .37, .09, .50, BRONZE, 3); // les paliers des essieux
    for (const d of [-.30, .30]) B.boite(s * 1.80, -1.02, -.95 + d, .07, 1.08, .07, BOIS, 1); for (const y of [-.94, -.62, -.30]) B.boite(s * 1.82, y, -.95, .15, .06, .62, BOISC, 1); // l'échelle par où montent les servants
    B.boite(s * 1.55, .05, -2.88, .14, .50, .14, BOIS, 1).boite(s * 1.55, .37, -3.30, .11, .12, .86, BOISC, 1).boite(s * 1.55, .35, BARRE, .16, .17, .17, BRONZE, 3);
    B.repere(s * .74, -.10, 1.96, 0, Math.PI / 2).fut(0, 0, 0, .11, .11, .05, BRONZE, 3, 12, false).fin(); // les anneaux de halage
  }
  for (const z of [1.66, -.30, -2.74]) B.boite(0, -.34, z, 1.30, .24, .20, BOISC, 1); B.repere(-1.86, .43, BARRE, 0, 0, -Math.PI / 2).fut(0, 0, 0, .075, .075, 3.72, RONDIN, 1, 10).fin();
  B.fut(.30, -.74, -2.98, .13, .17, .27, BOIS, 1, 10).fut(.30, -.58, -2.98, .165, .17, .04, CORDE, 3, 10, false).boite(.30, -.47, -2.98, .03, .22, .03, CORDE, 3); // le seau de graisse des moyeux
  return B;
};
// un essieu et ses deux roues pleines, bandées de cuir et clouées de bronze : il tourne d'un bloc
PLANS.e_essieu = () => {
  const B = new Bati(); B.repere(-1.50, 0, 0, 0, 0, -Math.PI / 2).fut(0, 0, 0, .085, .085, 3.0, BOIS, 1, 8).fin();
  for (const s of [-1, 1]) { B.repere(s * 1.25, 0, 0, 0, 0, -s * Math.PI / 2).fut(0, 0, 0, ROUE - .02, ROUE - .02, .17, BOIS, 1, 22, true, true).fut(0, .015, 0, ROUE, ROUE, .14, CUIR, 3, 22, false); for (const y of [-.035, .17]) { for (const d of [-.25, .25]) B.boite(d, y, 0, .12, .035, .88, BOISC, 1); B.boite(0, y, 0, .74, .03, .10, BOISC, 1); } B.fut(0, .12, 0, .17, .12, .20, BRONZE, 3, 12); for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU; B.fut(S(a) * .49, .17, C(a) * .49, .030, .020, .03, BRONZE, 3, 6); } B.fin(); } return B;
};
/* ---------- l'atelier de siège : une halle haute, une machine en chantier, une grue qui tient un bras de catapulte ---------- */
PLANS.siege = (b_, v = 0) => {
  const B = new Bati().echelle(1.15), L = 9.0, P = 5.4, h = 4.5, z0 = -3.0; B.boite(0, -.5, z0, L + .5, .72, P + .5, PIERRE, 0).boite(0, -.5, 2.6, 7.6, .62, 5.0, PIERRE2, 7).boite(0, .2, z0 - P / 2 + .1, L, 3.3, .46, PIERRE2, 0); for (const s of [-1, 1]) B.boite(s * (L / 2 - .2), .2, z0 - 1.2, .42, 3.3, P - 2.4, PIERRE2, 0).boite(s * (L / 2 - .2), 3.5, z0 - 1.2, .36, 1.0, P - 2.5, BRIQUE, 9); B.boite(0, 3.5, z0 - P / 2 + .1, L - .1, 1.0, .40, BRIQUE, 9);
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * (L - .5) / 3; B.boite(x, .2, z0 + P / 2 - .1, .32, h - .2, .32, RONDIN, 1); if (i < 3) B.boite(x, h - .1, z0, .24, .26, P, BOIS, 1); for (const s of [-1, 1]) if (Math.abs(x + s * .8) < L / 2) B.repere(x + s * .08, h - 1.25, z0 + P / 2 - .1, 0, 0, -s * .75).boite(0, 0, 0, .15, 1.5, .15, BOIS, 1).fin(); }
  B.boite((L - .5) / 2, h - .1, z0, .24, .26, P, BOIS, 1); for (const z of [z0 + P / 2 - .1, z0 - P / 2 + .1]) B.boite(0, h, z, L + .1, .30, .34, BOIS, 1); B.repere(0, h + .28, z0, Math.PI / 2).toit(0, 0, 0, P + .2, 1.75, L - .2, TUILE, .55, BRIQUE).fin(); for (const s of [-1, 1]) aspis(B, s * 1.42, 3.0, z0 + P / 2 + .12, 0, .42, s > 0 ? ROUGE : BLEU, 0);
  // sous la halle, l'établi, les roues toutes neuves et les écheveaux de tendons
  B.boite(-2.9, 1.0, z0 - .7, 2.4, .14, 1.0, BOISC, 1); for (const s of [-1, 1]) for (const t of [-1, 1]) B.boite(-2.9 + s * 1.0, .2, z0 - .7 + t * .36, .14, .82, .14, BOIS, 1); B.repere(-3.3, 1.14, z0 - .6, .5).boite(0, 0, 0, 1.0, .05, .24, BRONZE, 3).fin().repere(-2.3, 1.14, z0 - .8, -.3).boite(0, 0, 0, .8, .12, .26, BOIS, 1).fin();
  for (const [x, a] of [[2.0, .16], [3.2, .20]]) B.repere(x, .78, z0 - 1.95, 0, Math.PI / 2 - a).fut(0, -.08, 0, .56, .56, .16, BOIS, 1, 20, true, true).fut(0, -.07, 0, .585, .585, .13, CUIR, 3, 20, false).fut(0, -.02, 0, .15, .12, .18, BRONZE, 3, 10).fin();
  for (let i = 0; i < 6; i++) B.repere(-.9 + i * .34, 2.9, z0 - P / 2 + .42, 0, Math.PI / 2).fut(0, 0, 0, .15, .15, .07, i % 2 ? [.47, .35, .19] : [.60, .47, .28], 3, 12, false).fin(); B.boite(0, 3.06, z0 - P / 2 + .40, 2.4, .07, .12, BOIS, 1);
  // dans la cour, la machine en chantier : son châssis et ses montants, sans bras ni roues, posée sur deux tréteaux
  const X = -.9, Z = 2.2; for (const d of [-1.2, 1.2]) { B.boite(X, .62, Z + d, 2.3, .16, .20, BOISC, 1); for (const s of [-1, 1]) for (const t of [-1, 1]) B.repere(X + s * .95, .1, Z + d + t * .22, 0, -t * .32).boite(0, 0, 0, .12, .62, .12, BOIS, 1).fin(); }
  for (const s of [-1, 1]) B.boite(X + s * .74, .78, Z, .26, .34, 3.7, BOIS, 1).boite(X + s * .74, .76, Z + 1.75, .31, .38, .14, BRONZE, 3).repere(X + s * .74, 1.1, Z + 1.0, 0, -.10).boite(0, 0, 0, .26, 1.98, .34, BOISC, 1).fin().repere(X + s * .74, 1.1, Z - .40, 0, .74).boite(0, 0, 0, .15, 1.66, .15, BOISC, 1).fin(); for (const z of [-1.7, -.5, 1.6]) B.boite(X, .84, Z + z, 1.3, .22, .22, BOISC, 1); B.boite(X, 2.86, Z + .80, 1.9, .28, .34, BOIS, 1);
  // la grue : trois mâts, une poulie, et le bras de bois pendu à sa corde, la fronde en bas
  const U = 2.9, W = 2.3, T = 6.0, e = 1.5; for (let k = 0; k < 3; k++) { const a = .5 + k * 2.0944; B.repere(U + S(a) * e, .05, W + C(a) * e, a, -Math.atan2(e, T)).fut(0, 0, 0, .15, .10, H(e, T) + .25, RONDIN, 1, 8).fin(); } B.fut(U, T - .25, W, .21, .21, .42, BOIS, 1, 8).boite(U, T - .85, W, .32, .46, .18, BOIS, 1).boite(U, 4.3, W, .05, T - 5.1, .05, [.5, .42, .28], 3);
  B.repere(U, 4.35, W, .7, Math.PI, .16).boite(0, 0, 0, .25, 2.6, .28, BOISC, 1, .78); for (const y of [.35, .9, 1.4, 1.9]) B.boite(0, y, 0, .29 - y * .03, .12, .32 - y * .03, [.47, .35, .19], 3); B.boite(0, 2.28, 0, .21, .30, .23, BRONZE, 3).repere(-.25, 2.5, 0, 0, 0, -Math.PI / 2).fut(0, 0, 0, .05, .05, .50, BRONZE, 3, 8).fin(); B.joindre(PLANS.e_fronde(), 0, 2.5, 0); B.fin();
  // les rochers taillés, en pyramide
  for (const [x, y, z, q] of [[-4.0, .12, 2.0, .46], [-4.0, .12, 2.95, .44], [-4.0, .12, 3.9, .46], [-4.75, .12, 2.5, .42], [-4.7, .12, 3.45, .44], [-4.3, .74, 2.5, .42], [-4.3, .74, 3.4, .42], [-4.35, 1.28, 2.95, .38]]) B.repere(x, y, z, x * 3 + z).fut(0, 0, 0, q * .55, q, q * .62, [.43, .39, .31], 3, 8).fut(0, q * .62, 0, q, q * .92, q * .42, [.43, .39, .31], 3, 8, false).fut(0, q * 1.04, 0, q * .92, q * .40, q * .52, [.45, .41, .33], 3, 8).fin();
  return garnir(B, ['planches', 'buches', 'echelle', 'caisses'], { graine: 11 + v, tri: (x, z) => z < 1 });
};

const V_ = new THREE.Vector3(), EU = new THREE.Euler();
const PAS_C = 2.54, VITE_S = 3.6, LENT_S = 2.1; // foulée de course, vitesse des servants qui descendent, temps du plus long trajet
// le chemin de chacun entre le plateau et la barre : [de côté, vers l'avant, hauteur : 1 sur le plateau, 0 au sol]
const SENTIER = [
  [[-1.66, -.95, 1], [-2.12, -.95, 0], [-2.25, -3.5, 0], [-1.15, MAIN, 0]],
  [[1.66, -.95, 1], [2.12, -.95, 0], [2.25, -3.5, 0], [1.15, MAIN, 0]],
  [[1.05, -2.80, 1], [1.70, -2.74, 1], [2.20, -2.74, 0], [2.20, MAIN - .75, 0], [0, MAIN - .80, 0], [0, MAIN, 0]],
];

export const Siege = {
  /* ----- naître et disparaître ----- */
  dresserCataR_(a) { if (a.engin) return; a.ry = a.cap; a.y = hauteur(a.x, a.z); a.essieux = null; this.monterCata(a, SOL * E_, E_); a.ch = 1; const g = this.geos.e_essieu ??= PLANS.e_essieu().geo(); a.essieux = [AVANT, ARRIERE].map(z => { const m = maille(g, 0, ROUE - SOL, z); m.userData.mobile = true; a.engin.add(m); return m; }); a.sol_ = 0; a.v = 0; a.engin.rotation.order = 'YXZ'; this.poserCataR_(a, 0); },
  oterCataR_(a) { if (a.engin) { this.sc.remove(a.engin); a.engin = null; } a.servants_ = null; },
  // son nom pour les ordres : elle bouge, sa place ne suffit pas
  nbCatas_() { let n = 0; for (const b of this.bats) if (b.camp && b.T.cata) n++; for (const b of this.batis) for (const f of b.file || []) if (f.type === 'catapulte') n++; return n; },

  /* ----- rouler, puis servir ----- */
  menerCataR_(a, b, dt) {
    const T = a.T; if (a.px !== undefined) { a.x = a.px; a.z = a.pz; } /* personne ne la pousse, que ses servants */ if (!a.engin) this.dresserCataR_(a); a.coup = 1; a.touche = 0; a.tang = a.pr = a.roul = 0; b.pasG = T.vit; this.veillerCataR_(a, b, dt);
    const dx = b.x - a.x, dz = b.z - a.z, d = H(dx, dz), va = a.lt > .9 && !a.pointe && d > 1.1 && (b.route.length > 0 || d > 2.2); let v1 = 0, cap = a.cap;
    if (va) {
      a.routeR_ = 1; if (a.but) a.but = null; if (a.ch > .32 && a.ch < POSE_) a.ch = Math.max(.31, a.ch - dt * 1.3); /* il repose d'abord la pierre */ else { a.sol_ = Math.min(1, a.sol_ + dt / LENT_S); a.sens_ = 1; }
      if (a.sol_ > .96) { cap = Math.atan2(dx, dz); v1 = T.vit * (b.bonus > 0 ? 1.15 : 1) * borne(1.3 - Math.abs(angle(cap - a.cap)) * 1.5, 0, 1) * borne(d / 2.5, .3, 1) * this.elan(b); }
    } else if (a.v < .05) { if (a.routeR_) { a.routeR_ = 0; a.vise = b.capFin ?? a.cap; b.capFin = undefined; } a.sol_ = Math.max(0, a.sol_ - dt / LENT_S); a.sens_ = -1; }
    const s0 = a.cap; if (!va && a.v < .05 && a.sol_ < .5) { this.servirCata(a, dt); a.v = 0; a.cap = a.engin.rotation.y; a.wG = angle(a.cap - s0) / Math.max(dt, 1e-3); }
    else { const e = angle(cap - a.cap), w = Math.abs(e) < .02 ? 0 : borne(e * 1.9, -.85, .85); a.wG = (a.wG || 0) + (w - (a.wG || 0)) * Math.min(1, dt * 3); a.cap += a.wG * dt; a.v = Math.max(0, a.v + borne(v1 - a.v, -dt * 2.6, dt * 1.5)); this.avancerCataR_(a, b, dt); a.engin.rotation.y = a.vise = a.cap; this.bougerCata_(a, dt); }
    b.cap = a.cap; this.ecarterCataR_(a, dt); this.poserCataR_(a, dt);
  },
  avancerCataR_(a, b, dt) {
    const s = S(a.cap), c = C(a.cap), p = a.v * dt; a.vx = s * a.v; a.vz = c * a.v; if (!p) return; a.etroit_ = Math.max(0, (a.etroit_ || 0) - dt); const r = a.etroit_ > 0 ? .7 : 1.45; let x = a.x + s * p, z = a.z + c * p; const E = ecarter(x, z, r); if (E) { const l = H(E[0], E[1]), k = l > dt * 2.4 ? dt * 2.4 / l : 1; x += E[0] * k; z += E[1] * k; } const fait = bloque(x, z) ? 0 : H(x - a.x, z - a.z); if (fait) { a.x = x; a.z = z; }
    const u = fait ? Math.max(0, (x - a.px) * s + (z - a.pz) * c) : 0; if (u < p * .35) { a.coince_ = (a.coince_ || 0) + dt; if (a.coince_ > 1) a.etroit_ = 3; if (a.coince_ > 5) { a.coince_ = 0; b.route = []; b.x = a.x; b.z = a.z; a.v = 0; if (b.ordre === 'aller') { b.ordre = 'garder'; b.poste = [a.x, a.z]; } if (b.camp) this.dire('info', 'La catapulte ne passe pas par là.'); } } else a.coince_ = 0;
    a.pas_ = (a.pas_ || 0) + u; for (const m of a.essieux) m.rotation.x += u / (ROUE * E_);
    if ((a.gemT = (a.gemT || 0) - dt) <= 0) { a.gemT = .7 + R() * .7; this.craquer(a, .16); } if (R() < dt * 7) { const k = R() < .5 ? -1 : 1, l = R() < .5 ? AVANT : ARRIERE; this.fx.poussiere(a.x + (s * l + c * k * 1.35) * E_, a.y + .1, a.z + (c * l - s * k * 1.35) * E_, -s * a.v * .4, -c * a.v * .4, .8); }
  },
  // elle suit la pente, et recule d'un cran quand le bras frappe
  poserCataR_(a, dt) {
    const g = a.engin; a.px = a.x; a.pz = a.z; if (!g) return; const s = S(a.cap), c = C(a.cap), h = (u, v) => hauteur(a.x + c * u + s * v, a.z - s * u + c * v), f = h(0, AVANT * E_), k = h(0, ARRIERE * E_), l = h(-1.3, -.4), q = h(1.3, -.4), y = f + (k - f) * AVANT / (AVANT - ARRIERE), m = dt ? Math.min(1, dt * 7) : 1;
    a.y += (y - a.y) * m; a.pen = (a.pen || 0) + (borne(Math.atan2(k - f, (AVANT - ARRIERE) * E_), -.28, .28) - (a.pen || 0)) * m; a.gite = (a.gite || 0) + (borne(Math.atan2(q - l, 2.6), -.2, .2) - (a.gite || 0)) * m;
    const rx = g.position.x - a.x, rz = g.position.z - a.z, ry = g.position.y - a.y - a.hE, sec = a.lt < .9 ? 1 : 0; a.ebr = Math.max(0, (a.ebr || 0) - dt * 1.6); const t = this.t * 23, o = a.ebr * .02 + (a.v > .3 ? .004 : 0); g.rotation.set(a.pen + S(t) * o, a.cap, a.gite + C(t * .83) * o); V_.set(0, a.hE, 0).applyEuler(EU.set(a.pen, a.cap, a.gite, 'YXZ')); g.position.set(a.x + V_.x + (sec ? rx : 0), a.y + V_.y + (sec ? borne(ry, 0, .1) : 0), a.z + V_.z + (sec ? rz : 0)); g.visible = !a.bat.cache;
  },
  // un point du plateau ou du sol derrière elle : sa hauteur dans le monde
  hautServant_(a, x, z, k, wx, wz) { const s = S(a.gite), c = C(a.gite), p = a.pen || 0, y = a.engin.position.y + ((x * s + PONT_S * c) * C(p) - z * S(p)) * a.eE; return k >= 1 ? y : mel(hauteur(wx, wz), y, k); },
  // entre le plateau et la barre : où il en est, à pied
  descendreServant_(a, i, x, z, w, cl, ph) {
    const P = [[x, z, 1], ...SENTIER[i]], h = this.tailleS_(a) / a.eE; let L = 0; const D = [0]; for (let k = 1; k < P.length; k++) D.push(L += H(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); const t = borne(a.sol_ * LENT_S * VITE_S * (L < 6 ? .82 : 1), 0, L);
    if (t >= L || t <= .01) { if (t <= .01) return [x, z, w, cl, ph, 1]; const va = a.v > .12; return [P.at(-1)[0], MAIN, 0, va ? 'gPousse' : 'vRepos', va ? (a.pas_ || 0) / 1.06 + i * .37 : -1, 0]; }
    let k = 1; while (D[k] < t) k++; const A = P[k - 1], B = P[k], u = (t - D[k - 1]) / (D[k] - D[k - 1] || 1), sens = a.sens_ > 0 ? 0 : Math.PI, saut = A[2] !== B[2]; return [mel(A[0], B[0], u), mel(A[1], B[1], u), Math.atan2(B[0] - A[0], B[1] - A[1]) + sens, 'vCourse', (a.sens_ > 0 ? t : L - t) / h / PAS_C * 1.15 + i * .3, saut ? 1 - u * u : A[2]];
  },
  // personne ne reste sous ses roues ni parmi ceux qui la poussent
  ecarterCataR_(a, dt) { const s = S(a.cap), c = C(a.cap), L = FLANC + .45, A = NEZ + .45, P = a.sol_ > 0 ? QUEUE : DOS + .45; this.autour(a.x, a.z, 5.6, q => { if (q === a || q.T.corps || q.etat !== 'vif' || q.sur || q.vole) return; const x = q.x - a.x, z = q.z - a.z, u = x * c - z * s, w = x * s + z * c; if (Math.abs(u) >= L || w >= A || w <= -P) return; const du = L - Math.abs(u), av = A - w, ar = w + P, m = Math.min(du, av, ar), p = Math.min(m, 3.4 * dt), k = u < 0 ? -1 : 1; m === du ? this.bouger(q, c * k * p, -s * k * p) : m === av ? this.bouger(q, s * p, c * p) : this.bouger(q, -s * p, -c * p); }); },
  bordsCataR_(a, f) { const s = S(a.cap), c = C(a.cap), p = (u, v, r) => f(a.x + c * u + s * v, a.z - s * u + c * v, r, 90); for (const v of [1.05, -.45, -1.95]) { p(-.55, v, 1.15); p(.55, v, 1.15); } if (a.sol_ > .3) for (const u of [-1.1, 0, 1.1]) p(u, MAIN * E_, .6); },

  /* ----- où elle s'arrête, sur quoi elle tire ----- */
  placeCataR_(x, z) { const ok = (u, v) => !bloque(u, v) && !ecarter(u, v, 1.9); if (ok(x, z)) return [x, z]; for (let r = 1; r < 26; r += 1.5) for (let i = 0; i < 16; i++) { const w = i / 16 * TAU, u = x + S(w) * r, v = z + C(w) * r; if (ok(u, v)) return [u, v]; } return [x, z]; },
  // la troupe ou le bâtiment qu'on lui a désigné passe avant tout le reste
  proieOrdre_(a) {
    const b = a.bat, c = b.cible; if (!c || c.mort) return undefined; if (c.membres) { if (b.ordre !== 'attaquer' || !vive(c)) return undefined; const L = c.membres.filter(q => q.etat === 'vif' && H(q.x - a.x, q.z - a.z) > PRES + 2 && H(q.x - a.x, q.z - a.z) < PORTEE - 4); if (!L.length) return null; const q = L[R() * L.length | 0]; let nous = false; this.autour(q.x, q.z, 7, m => { if (m.camp === a.camp) nous = true; }); return nous ? null : q; }
    const p = pied(c, a.x, a.z), d = H(c.x - a.x, c.z - a.z), q = d < PORTEE ? c : p; if (H(q.x - a.x, q.z - a.z) > PORTEE || d < PRES) return undefined; let nous = false; this.autour(q.x, q.z, 7, m => { if (m.camp === a.camp) nous = true; }); return nous ? null : { x: q.x, z: q.z, vx: 0, vz: 0, mur: 1 };
  },

  /* ----- les coups, la fin ----- */
  veillerCataR_(a, b, dt) {
    const perdu = (a.pv0 ?? a.pv) - a.pv; if (perdu > 30) { a.ebr = Math.min(1.5, (a.ebr || 0) + perdu / 120); this.craquer(a, .5); for (let i = 0; i < 3; i++) this.fx.copeaux(a.x + (R() - .5) * 3, a.y + 1 + R() * 2, a.z + (R() - .5) * 3); } a.pv0 = a.pv;
    a.calme = b.contact_ > this.t || perdu > 1 ? 0 : (a.calme || 0) + dt; if (a.calme > 9 && a.pv < a.T.pv && a.sol_ === 0) a.pv = Math.min(a.T.pv, a.pv + a.T.pv * .006 * dt);
  },
  // ses pièces tombent, chacune selon son poids, et ses servants avec elle
  abattreCataR_(a) {
    const g = a.engin; if (!g || a.finie) return; a.finie = 1; a.acte = null; this.craquer(a, 1); this.son.jouer('chute', a.x, a.z); this.trembler(a.x, a.z, .22); this.fx.boum(a.x, a.y + .5, a.z, 14); this.perdreServants(a); g.updateMatrixWorld(true); const F = []; for (const m of [g, a.bras, a.treuil, ...a.essieux]) F.push([m.geometry, m.matrixWorld.clone()]);
    const G = this.gravats, o = { x: a.x, z: a.z, y: a.y, r: 2.6, h: 3.6, genre: 'catapulte', nb: 54 }, T = G?.preparer(o, F); if (T) { T.der = G.coup(T, { x: a.x - S(a.cap) * 9, z: a.z - C(a.cap) * 9 }); T.quand(() => this.sc.remove(g)); G.ecrouler(o); } else { this.ruines ??= []; this.ruines.push({ m: g, t: 0, y: g.position.y, a: 1.2, r: 3 }); }
    for (let i = 0; i < 9; i++) { const w = i / 9 * TAU; this.fx.poussiere(a.x + S(w) * 2, a.y + R() * 1.5, a.z + C(w) * 2, S(w) * 8, C(w) * 8, 1.2); } if (a.camp) this.dire('alerte', 'Une catapulte est détruite !');
  },
};
