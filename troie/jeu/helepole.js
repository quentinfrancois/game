// L'hélépole en marche : le géant des nôtres. Ici sa conduite ; sa charpente est dans helepolevue.js.
// Elle roule lentement, poussée par ses hommes, tourne sur ses pivots, et ne tire que devant elle : c'est ainsi que Diodore (XX, 91) la décrit.
import * as THREE from '../lib/three.module.min.js';
import { hauteur, bloque, dansEnceinte } from './monde.js'; import { vent, VENT_ROC } from './vent.js';
import { SABORDS, ETAGES, LOURD, DEMI, HAUT_H, BARRES, base_, demi, VueHelepole, pieces } from './helepolevue.js';

const R = Math.random, S = Math.sin, C = Math.cos, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v, angle = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; }, vivante = b => !!b && !b.mort && b.membres.length > 0;
const E_ = .78, COTE = DEMI * E_, G_ = 15; // sa taille, sa demi-largeur au sol, la pesanteur des rochers
const ARC_TIR = .62, PRES = 9; // elle tire droit devant, à 35 degrés près, et jamais au ras de ses roues
const TRAIT = 118, ROC = 190, ROC_R = 3.3, CAD_T = .62, CAD_R = 2.6, SALVE = 45; // force d'un trait, d'un rocher, son étendue ; un trait et un rocher toutes les tant de secondes ; le temps de tout recharger après une salve
export const HELEPOLE = { nom: 'Hélépole', famille: 'inf', geo: 'helepole', n: 1, pv: 6200, deg: 90, vit: 2.6, portee: 52, cad: 1, echelle: 10.5, geant: 1, tour: 1, cmd: 0, cout: 0, corps: +COTE.toFixed(2), role: 'Tour de siège roulante de neuf étages : elle avance lentement et tire par tous ses volets' };
const V = new THREE.Vector3(), W = new THREE.Vector3();

/* ---------- ceux qui la servent ---------- */
// le chemin des escaliers : on monte les munitions à gauche, on redescend à droite
const CHEMIN = (() => { const P = [], well = k => { const w = demi(base_[k]) - .06, pu = Math.min(1.55, w * .36); return [w - .95, -w + (pu + .25) / 2, -w + pu + .62]; }, monte = d => { const L = []; for (let k = 0; k < 8; k++) { const [x0, zc, zd] = well(k), [, , ze] = well(k + 1), y = base_[k], y1 = base_[k + 1]; L.push([d * x0, y, zd], [d * x0, y, zc], [d * .5, y1, zc], [d * .45, y1, Math.max(zd, ze)]); } return L; }; P.push(...monte(-1), ...monte(1).reverse()); const D = [0]; for (let i = 1; i <= P.length; i++) { const a = P[i - 1], b = P[i % P.length]; D.push(D[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); } return { P, D, L: D.at(-1) }; })();
const PORTEURS = 11, RANG = 7;

export const Helepole = {
  /* ----- vivre et rouler ----- */
  menerH(a, b, dt) {
    const T = a.T; if (a.px !== undefined) { a.x = a.px; a.z = a.pz; } /* rien ne la pousse, que ses hommes */ a.coup = 1; a.touche = 0; a.tang = a.pr = a.roul = 0; a.v ??= 0; this.veillerH_(a, b, dt); if (a.batir_) { this.batirH_(a, b, dt); this.ecarterH_(a, dt); return this.poserH_(a, dt); }
    a.oeilT = (a.oeilT || 0) - dt; if (a.oeilT <= 0) { a.oeilT = .45; this.guetterH_(a, b); }
    if (b.ordre === 'aller' && vivante(b.puis)) { const [u, v] = b.puis.centre(); if (Math.hypot(u - a.x, v - a.z) < 31) { b.x = a.x; b.z = a.z; b.attaquer(b.puis); } } /* envoyée sur un ennemi, elle s'arrête à bonne portée */
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), va = d > 1.1 && (b.route.length > 0 || d > 2.2); let v1 = 0, cap = a.cap; b.pasG = T.vit;
    if (va) { cap = Math.atan2(dx, dz); v1 = T.vit * borne(1.25 - Math.abs(angle(cap - a.cap)) * 2.2, 0, 1) * borne(d / 3, .3, 1) * this.elan(b); } else if (a.capV !== undefined) cap = a.capV; else if (b.capFin !== undefined) cap = b.capFin;
    const e = angle(cap - a.cap), w1 = Math.abs(e) < .03 ? 0 : borne(e * .9, -.40, .40); a.wG = (a.wG || 0) + (w1 - (a.wG || 0)) * Math.min(1, dt * 1.6); a.cap += a.wG * dt; b.cap = a.cap; a.v = Math.max(0, a.v + borne(v1 - a.v, -dt * 1.6, dt * .9));
    const s = S(a.cap), c = C(a.cap); let fait = 0; if (a.v > 0) { const p = a.v * dt, mur = [-1, 0, 1].some(u => { const x = a.x + s * (COTE + p) + c * u * COTE * .9, z = a.z + c * (COTE + p) - s * u * COTE * .9; return bloque(x, z) && !this.autourArbre_(x, z); }); if (mur) { a.v = 0; if ((a.coince = (a.coince || 0) + dt) > 1.5) { a.coince = 0; b.route = []; b.x = a.x; b.z = a.z; if (b.ordre === 'aller') { b.ordre = 'garder'; b.poste = [a.x, a.z]; this.dire('info', 'L’hélépole ne passe pas ici : il lui faut la largeur de douze hommes.'); } } } else { a.coince = 0; a.x += s * p; a.z += c * p; fait = p; if ((a.arbT = (a.arbT || 0) - dt) <= 0) { a.arbT = .3; this.coucherArbres(a.x + s * COTE, a.z + c * COTE, COTE + .8, a.cap); } } }
    a.vx = s * a.v; a.vz = c * a.v; for (const r of a.tourV.roues) r.rotation.x += (fait / E_ + r.cote * a.wG * dt * 5.6) / 1.25; a.pas_ = (a.pas_ || 0) + fait + Math.abs(a.wG) * dt * 2.4;
    if (fait || Math.abs(a.wG) > .05) { if ((a.gemT = (a.gemT || 0) - dt) <= 0) { a.gemT = .55 + R() * .6; this.craquer(a, .30 + a.v * .12); if (R() < .4) this.son.jouer('lourd', a.x, a.z); this.trembler(a.x, a.z, .035); } if (R() < dt * (6 + a.v * 9)) { const u = R() < .5 ? -1 : 1, l = (R() * 2 - 1) * COTE; this.fx.poussiere(a.x + s * l + c * u * COTE * .85, a.y + .2, a.z + c * l - s * u * COTE * .85, -s * a.v * .6, -c * a.v * .6, 1.3); } }
    if (a.v > .8) this.ecraserH_(a, dt); this.ecarterH_(a, dt); this.tirsH_(a, b, dt); this.poserH_(a, dt);
  },
  autourArbre_(x, z) { for (const t of this.M.arbres) if (Math.abs(t.x - x) < 2.4 && Math.abs(t.z - z) < 2.4) return true; return false; },
  // elle tient droite, Plutarque s'en étonnait : elle suit à peine la pente ; seuls les coups l'ébranlent
  poserH_(a, dt) {
    a.px = a.x; a.pz = a.z;
    const g = a.tourV.g, s = S(a.cap), c = C(a.cap), h = (u, v) => hauteur(a.x + c * u + s * v, a.z - s * u + c * v), r = COTE * .75, f = h(0, r), k = h(0, -r), l = h(-r, 0), q = h(r, 0), y = (f + k + l + q) / 4, m = Math.min(1, dt * 3); a.y += (y - a.y) * (a.pose_ ? m : 1); a.pen = (a.pen || 0) + (borne(Math.atan2(k - f, 2 * r), -.09, .09) * .8 - (a.pen || 0)) * m; a.gite = (a.gite || 0) + (borne(Math.atan2(q - l, 2 * r), -.09, .09) * .8 - (a.gite || 0)) * m; a.pose_ = 1;
    a.ebr = Math.max(0, (a.ebr || 0) - dt * 1.5); const o = a.ebr * .013, t = this.t * 21; g.position.set(a.x, a.y - .05, a.z); g.rotation.set(a.pen + S(t) * o, a.cap, a.gite + C(t * .83) * o); g.updateMatrixWorld();
    for (const [i, v] of a.tourV.volets.entries()) { v.tenu = Math.max(0, (v.tenu || 0) - dt); const but = v.tenu > 0 ? 1 : 0, d = but - v.ouv; if (d) { v.ouv = borne(v.ouv + Math.sign(d) * Math.min(Math.abs(d), dt * (but ? 3.6 : 1.9)), 0, 1); const p = v.ouv * v.ouv * (3 - 2 * v.ouv); v.rotation.x = v.r0 - p * 1.42; if (!but && !v.ouv && R() < .5) this.son.jouer('pose', a.x, a.z); } void i; }
    this.plaquesH_(a, dt);
  },
  // un point de la tour, dans le monde
  lieuH_(a, x, y, z) { return V.set(x, y, z).applyMatrix4(a.tourV.g.matrixWorld); },

  /* ----- choisir où tirer ----- */
  guetterH_(a, b) {
    const L = a.cibles = [], P = a.T.portee, paix = b.paix; a.dense = 0; if (paix) { a.capV = undefined; return; } const sect = new Float64Array(24); let n = 0;
    for (const u of this.bats) { if (u.camp === a.camp || u.cache || u.paix || u.mort || u.haut || u.dort) continue; for (const q of u.membres) { if (q.etat !== 'vif' || q.vole) continue; const x = q.x - a.x, z = q.z - a.z, d = Math.hypot(x, z); if (d > P) continue; const w = Math.atan2(x, z), g = q.T.geant ? 9 : q.T.hero ? 2 : 1, k = Math.floor((angle(w) / TAU + 1) * 24 + .5) % 24; if (d > PRES) sect[k] += g * (1.3 - d / P); n++; if (d > PRES && Math.abs(angle(w - a.cap)) < ARC_TIR) { L.push(q); if (q.T.geant) a.geant_ = q; if (d < 34) a.dense++; } } }
    if (a.geant_ && (!vivante(a.geant_.bat) || !L.includes(a.geant_))) a.geant_ = null; if (!n) { a.capV = undefined; return; }
    let m = -1, r = 0; for (let i = 0; i < 24; i++) { const v = sect[i] + .8 * (sect[(i + 1) % 24] + sect[(i + 23) % 24]) + .5 * (sect[(i + 2) % 24] + sect[(i + 22) % 24]) - Math.abs(angle(i / 24 * TAU - a.cap)) * 1.5; if (v > m) { m = v; r = i; } } const vu = b.cible?.membres?.length && !b.cible.mort ? b.cible.centre() : null; a.capV = vu && Math.hypot(vu[0] - a.x, vu[1] - a.z) < P + 6 ? Math.atan2(vu[0] - a.x, vu[1] - a.z) : r / 24 * TAU; if (Math.abs(angle(a.capV - a.cap)) < .16) a.capV = a.cap;
  },
  amisLa_(x, z, r) { let n = 0; this.autour(x, z, r, q => { if (q.camp && q.etat !== 'mort') n++; }); return n; },
  tirsH_(a, b, dt) {
    const F = a.file ??= []; a.salveT = Math.max(0, (a.salveT ?? 6) - dt); a.videT = Math.max(0, (a.videT || 0) - dt); a.trT = (a.trT ?? 1) - dt; a.roT = (a.roT ?? 2) - dt; const L = a.cibles || [];
    for (const f of F) { f.t -= dt; const v = a.tourV.volets[f.s.k]; if (v.tenu < .5) v.tenu = Math.max(v.tenu, f.t + .7); if (f.t <= 0 && v.ouv > .6) { f.fait = 1; this.partirH_(a, f); } } if (F.some(f => f.fait || f.t < -3)) a.file = F.filter(f => !f.fait && f.t > -3);
    if (b.salve_ && a.salveT <= 0) { b.salve_ = false; this.salveH(a); } else if (a.salveT <= 0 && a.dense > 38 && R() < dt * .5) this.salveH(a); if (!L.length || a.videT > 0) return;
    if (a.trT <= 0) { a.trT = CAD_T * (.6 + R() * .8); this.viserH_(a, 0); } if (a.roT <= 0) { a.roT = CAD_R * (.7 + R() * .6); this.viserH_(a, 1); }
  },
  viserH_(a, lourd, dans = .5) {
    const P = SABORDS.filter(s => (s.k < LOURD) === !!lourd && !a.file.some(f => f.s === s)); if (!P.length) return; a.file.push({ s: P[R() * P.length | 0], t: dans, lourd });
  },
  // tous les volets se lèvent, du premier étage au dernier, et les vingt-quatre machines tirent
  salveH(a) {
    if (a.salveT > 0) return false; a.salveT = SALVE; a.videT = 5; this.craquer(a, .8); a.file = []; for (const s of SABORDS) a.file.push({ s, t: .55 + s.k * .11 + R() * .28, lourd: s.k < LOURD, salve: 1 }); a.tourV.volets.forEach((v, k) => { v.tenu = 2.3 + k * .11; }); this.son.jouer('chantier', a.x, a.z);
    if (a.camp && !this.salveDite) { this.salveDite = 1; this.dire('info', 'Tous les volets se lèvent : les neuf étages tirent ensemble.'); } return true;
  },
  partirH_(a, f) {
    const L = a.cibles || [], g = a.geant_, s = f.s, p = this.lieuH_(a, s.x, s.y + .1, s.z + .5), p0 = [p.x, p.y, p.z]; let c = null; for (let i = 0; i < 6 && !c; i++) { const q = g && g.etat === 'vif' && R() < (f.lourd ? .62 : .22) ? g : L[R() * L.length | 0]; if (q && q.etat === 'vif' && (q.T.geant || !f.lourd || !this.amisLa_(q.x, q.z, ROC_R + 2.4))) c = q; } if (!c && !f.salve) return;
    let x, z; if (c) { const d = Math.hypot(c.x - p0[0], c.z - p0[2]), t = f.lourd ? .55 + d / 48 : .18 + d / 80; x = c.x + (c.vx || 0) * t * .85; z = c.z + (c.vz || 0) * t * .85; } else { const d = 24 + R() * 22, w = a.cap + (R() - .5) * .8; x = a.x + S(w) * d; z = a.z + C(w) * d; if (this.amisLa_(x, z, 6)) return; }
    this.fx.poussiere(p0[0], p0[1], p0[2], S(a.cap) * 5, C(a.cap) * 5, .6); f.lourd ? this.rocH_(a, p0, x, z, c) : this.traitH_(a, p0, x, z, c);
  },
  traitH_(a, p0, x, z, c) {
    const g = c?.T.geant, d = Math.hypot(x - p0[0], z - p0[2]), T = .18 + d / 80, e = .3 + d * .012; x += (R() - .5) * e * 2; z += (R() - .5) * e * 2; const h = hauteur(x, z), cap = Math.atan2(x - p0[0], z - p0[2]); this.son.jouer('baliste', a.x, a.z);
    this.fx.fleche(p0, [x, h + (g ? c.ech * (.5 + R()) : 1), z], T, false, () => { if (g) { if (c.etat === 'vif') { this.blesser(c, TRAIT * .8, null, S(cap), C(cap)); this.son.jouer('impact', x, z); } return; } const v = []; this.autour(x, z, 1.9, (q, l) => { if (q.camp !== a.camp && q.etat === 'vif') v.push([l, q]); }); v.sort((p, q) => p[0] - q[0]); for (const [, q] of v.slice(0, 2)) this.blesser(q, TRAIT, null, S(cap) * 3, C(cap) * 3); if (v[0]) this.son.jouer('impact', x, z); }); // un trait en perce deux
  },
  // le même rocher que celui des catapultes, plus tendu et plus petit
  rocH_(a, p0, x, z, c) {
    const g = c?.T.geant, q = R() * TAU, l = Math.sqrt(R()) * (g ? 1.6 : 2.4); x += C(q) * l; z += S(q) * l; const d = Math.hypot(x - p0[0], z - p0[2]), T = .55 + d / 48, y1 = hauteur(x, z) + (g ? c.ech * .7 : 0), vy = (y1 - p0[1] + .5 * G_ * T * T) / T, w = vent.pousse(VENT_ROC), co = (g ? 1 : .75 + R() * .4) * .5 * T; /* ses hommes corrigent le vent, à peu près */ this.son.jouer('catapulte', a.x, a.z); a.ebr = Math.max(a.ebr || 0, .25);
    const p = { roc: true, t: R() * 9, pos: p0.slice(), v: [(x - p0[0]) / T - w[0] * co, vy, (z - p0[2]) / T - w[1] * co], w, gros: .95, R: ROC_R, D: ROC, seul: true, T, age: 0, bonds: 0, vus: new Set(), but: [x, z], mene: dt => { if (g && !p.bonds && !p.touche && c.etat === 'vif' && Math.hypot(p.pos[0] - c.x, p.pos[2] - c.z) < c.T.corps * .8 + .5 && p.pos[1] < c.y + c.ech * 1.9) { p.touche = 1; p.vus.add(c); this.frapperRoc_(p, c, ROC * .19, p.v[0] / 20, p.v[2] / 20, 2); this.son.jouer('choc', c.x, c.z); this.fx.boum(p.pos[0], p.pos[1], p.pos[2], 12); p.v[0] *= -.18; p.v[2] *= -.18; p.v[1] = 1.5; } return this.menerRoc_(p, dt); } }; (this.projectiles ??= []).push(p); const vieux = this.projectiles.filter(q => q.roc && q.dort); if (vieux.length > 9) vieux[0].dort = Math.max(vieux[0].dort, 7);
  },
  // ce qui ne s'écarte pas de ses roues est renversé
  ecraserH_(a, dt) {
    if ((a.ecrT = (a.ecrT || 0) - dt) > 0) return; a.ecrT = .2; const s = S(a.cap), c = C(a.cap); this.autour(a.x + s * COTE, a.z + c * COTE, COTE + 1, q => { if (q.camp === a.camp || q.etat !== 'vif' || q.vole || q.T.geant) return; const x = q.x - a.x, z = q.z - a.z, u = x * c - z * s, w = x * s + z * c; if (Math.abs(u) > COTE || w < COTE - 1.4 || w > COTE + .9) return; this.emporter(a, q, s + c * Math.sign(u) * .5, c - s * Math.sign(u) * .5, 3.4 + R() * 2, 2.4, a.T.deg * .6); });
  },

  // personne ne reste sous son plancher ni parmi ceux qui la poussent
  ecarterH_(a, dt) { const s = S(a.cap), c = C(a.cap), L = COTE + .35, P = COTE + 2.9; this.autour(a.x, a.z, COTE * 1.42 + 3, q => { if (q === a || q.T.corps || q.etat !== 'vif' || q.sur || q.vole) return; const x = q.x - a.x, z = q.z - a.z, u = x * c - z * s, w = x * s + z * c; if (Math.abs(u) >= L || w >= L || w <= -P) return; const du = L - Math.abs(u), av = L - w, ar = w + P, m = Math.min(du, av, ar), p = Math.min(m, 4.5 * dt), k = u < 0 ? -1 : 1; m === du ? this.bouger(q, c * k * p, -s * k * p) : m === av ? this.bouger(q, s * p, c * p) : this.bouger(q, -s * p, -c * p); }); },

  /* ----- les coups qu'elle reçoit ----- */
  veillerH_(a, b, dt) {
    const k = a.pv / a.T.pv, perdu = (a.pv0 ?? a.pv) - a.pv; if (perdu > 60) { a.ebr = Math.min(1.6, (a.ebr || 0) + perdu / 260); this.craquer(a, .9); this.fx.copeaux(a.x + (R() - .5) * 8, a.y + 3 + R() * 8, a.z + (R() - .5) * 8); }
    a.mal = borne((.50 - k) / .5, 0, 1); if (a.mal > .1 && !a.batir_) { const p = this.lieuH_(a, 1.5, base_[3], -demi(base_[3]) + 1); this.fx.colonne(a, p.x, p.y, p.z, 1.5 + a.mal, 9 + 9 * a.mal, .25 + .55 * a.mal, [.10, .09, .085], .5 * a.mal); if (a.mal > .35 && R() < dt * 9 * a.mal) { const q = this.lieuH_(a, (R() * 2 - 1) * 3, base_[2 + (R() * 3 | 0)] + .2, -demi(base_[3]) + .6); this.fx.incendie(q.x, q.y, q.z, a.mal); } }
    a.calme = b.contact_ > this.t || perdu > 1 ? 0 : (a.calme || 0) + dt; a.pv0 = a.pv; if (a.calme > 7 && a.pv < a.T.pv) { a.pv = Math.min(a.T.pv, a.pv + a.T.pv * .003 * dt); if (R() < dt * .8) this.son.jouer('chantier', a.x, a.z); }
  },
  // à mesure des coups, les plaques de fer s'arrachent et tombent ; réparée, elle les retrouve
  plaquesH_(a, dt) {
    const v = a.tourV, n = pieces().plaques.length, k = borne((a.pv / a.T.pv - .10) / .86, 0, 1), but = Math.round(n * (.42 + .58 * k)); a.plT = (a.plT || 0) - dt; if (!a.batir_ && a.plT <= 0) { if (v.reste.length > but) { a.plT = .03 + R() * .10; const p = v.arracher(R() * v.reste.length | 0); if (p) this.tomberPlaque_(a, p); } else if (v.reste.length < but) { a.plT = .16; v.remettre(); if (R() < .2) this.son.jouer('marteau', a.x, a.z); } }
    const L = a.chutes; if (!L) return; a.chutes = L.filter(q => { const m = q.m; q.t += dt; if (q.sol) { if (q.t > 6) m.position.y -= dt * .25; if (q.t > 8) { m.visible = false; m.libre = true; return false; } return true; } q.v[1] -= 15 * dt; m.position.x += q.v[0] * dt; m.position.y += q.v[1] * dt; m.position.z += q.v[2] * dt; m.rotation.x += q.w[0] * dt; m.rotation.z += q.w[1] * dt; const h = hauteur(m.position.x, m.position.z); if (m.position.y < h + .12) { m.position.y = h + .10; m.rotation.set(-Math.PI / 2 + (R() - .5) * .3, 0, R() * 6); q.sol = 1; q.t = 0; this.son.jouer('choc', m.position.x, m.position.z); this.fx.poussiere(m.position.x, h, m.position.z, 0, 0, .8); this.autour(m.position.x, m.position.z, 1, z => { if (z.camp !== a.camp && !z.T.geant && z.etat === 'vif') this.blesser(z, 40, null, 0, 0); }); } return true; });
  },
  tomberPlaque_(a, p) { const m = a.tourV.plaqueLibre(); if (!m) return; const o = this.lieuH_(a, ...p.c), s = S(a.cap), c = C(a.cap), x = p.s ? p.s : 0, z = p.s ? 0 : 1; m.visible = true; m.libre = false; m.position.copy(o); m.rotation.set(0, a.cap + (p.s ? p.s * Math.PI / 2 : 0), 0); const f = 1.6 + R() * 2.6; (a.chutes ??= []).push({ m, t: 0, v: [(x * c + z * s) * f, R() * 1.5, (z * c - x * s) * f], w: [(R() - .5) * 7, (R() - .5) * 5] }); },
  craquer(a, f = .5) { this.son.boisG?.(a.x, a.z, f); },
  // les réparateurs qui la suivent clouent des plaques neuves dès qu'elle s'arrête, du côté le plus proche d'eux
  jugerTour_(b, u) {
    const a = u.membres[0]; if (!a || a.batir_ || a.pv >= a.T.pv || a.v > .4 || this.dangerPres_(b, a.x, a.z, (a.T.cata ? 1.7 : COTE) + 6)) { b.places_ = null; for (const q of b.membres) q.job = q.but_ = null; return false; }
    const s = S(a.cap), c = C(a.cap), l = (b.x - a.x) * c - (b.z - a.z) * s > 0 ? 1 : -1, d = l * ((a.T.cata ? 1.7 : COTE) + .9); if (b.ouvrage) this.lacherOuvrage_(b);
    b.places_ = b.membres.map((q, i, L) => { const k = (i - (L.length - 1) / 2) * 2; return [a.x + c * d + s * k, a.z - s * d + c * k, -c * l, s * l]; }); b.places_.unshift(b.places_.splice(b.membres.length >> 1, 1)[0]); this.surPlace_(b); return true;
  },
  taperTour_(b, dt) {
    const a = b.suit.membres[0]; if (!a) return; let n = 0; for (const q of b.membres) { const J = q.job; if (!J || q.etat !== 'vif' || q.v > .9 || Math.hypot(J[0] - q.x, J[1] - q.z) > 1.6) continue; n++; q.versX = q.x + J[2] * 3; q.versZ = q.z + J[3] * 3; q.geste = 'vBatir'; q.tape = (q.tape ?? R()) - dt; if (q.tape > 0) continue; q.tape = 1 + R() * .25; if (R() < .7) this.son.jouer('marteau', q.x, q.z); this.fx.copeaux(q.x + J[2] * .8, q.y + 1.2, q.z + J[3] * .8); }
    if (n && a.pv < a.T.pv) { a.pv = Math.min(a.T.pv, a.pv + 16 * Math.pow(n, .8) * dt); if (a.pv >= a.T.pv) this.dire('info', a.T.cata ? 'La catapulte : comme neuve.' : 'L’hélépole : comme neuve.'); }
  },

  /* ----- les ordres ----- */
  // la boucle de la flèche : elle s'arrête et tire de tous ses étages
  salverH_(b) { const a = b.membres[0]; if (b.T.cata) return void b.aller(a.x, a.z); b.ordre = 'garder'; b.cible = b.riposte = null; b.passe = null; b.route = []; b.poste = b.centre(); [b.x, b.z] = b.poste; if (a.batir_) return; if ((a.salveT || 0) <= 0) b.salve_ = true; else if (b.camp) this.dire('info', `Les machines se rechargent : encore ${Math.ceil(a.salveT)} secondes.`); },
  // aucune porte n'est à sa taille, et il lui faut un sol dégagé
  placeH_(b, x, z) {
    if (b.camp && !this.porteDite && dansEnceinte(x, z)) { this.porteDite = 1; this.dire('info', 'Aucune porte n’est assez large. La vraie mesurait vingt mètres de côté.'); }
    const libre = (u, v) => { for (let i = 0; i < 12; i++) { const w = i / 12 * TAU; for (const r of [COTE * 1.25, COTE * .6]) { const X = u + S(w) * r, Z = v + C(w) * r; if (bloque(X, Z) && !this.autourArbre_(X, Z)) return false; } } return !dansEnceinte(u, v); }; if (libre(x, z)) return [x, z]; for (let r = 2; r < 46; r += 2) for (let i = 0; i < 20; i++) { const w = i / 20 * TAU, u = x + S(w) * r, v = z + C(w) * r; if (libre(u, v)) return [u, v]; } return [x, z];
  },

  /* ----- bâtir et finir ----- */
  dresserH(x, z, cap, vite) { const b = this.creer('helepole', 1, x, z, cap), a = b.membres[0]; a.y = hauteur(a.x, a.z); a.tourV = new VueHelepole(this.sc, E_); b.voie = 0; b.ordre = 'garder'; b.poste = [b.x, b.z]; a.capV = cap; if (!vite) { a.batir_ = .001; a.tourV.montrer(0); b.paix = true; b.egide = 99; } this.poserH_(a, 0); return b; },
  // on la monte étage par étage
  batirH_(a, b, dt) { a.batir_ += dt / 16; a.v = 0; b.route = []; b.cible = null; a.tourV.montrer(a.batir_); const h = a.batir_ * HAUT_H * E_; if (R() < dt * 14) { const w = R() * TAU, r = COTE * (1 - .5 * a.batir_); this.fx.copeaux(a.x + S(w) * r, a.y + h, a.z + C(w) * r); } if (R() < dt * 2.6) this.son.jouer(R() < .5 ? 'chantier' : 'marteau', a.x, a.z); if (R() < dt * 5) this.fx.poussiere(a.x + (R() - .5) * 11, a.y, a.z + (R() - .5) * 11, 0, 0, .8); if (a.batir_ >= 1) { a.batir_ = 0; a.tourV.montrer(1); b.paix = false; b.egide = 0; a.salveT = 4; this.son.jouer('hourra', a.x, a.z); this.dire('info', 'La nouvelle hélépole est prête : elle est à toi.'); } },
  // elle s'effondre pour de vrai : chaque morceau tombe selon son poids
  abattreH(a) {
    const v = a.tourV, b = a.bat; if (!v || a.finie) return; a.finie = 1; a.acte = null; this.craquer(a, 1.4); this.son.jouer('chute', a.x, a.z); this.son.pasG?.(a.x, a.z, 3); this.trembler(a.x, a.z, .8); this.fx.boum(a.x, a.y, a.z, 30); for (const q of a.chutes || []) q.m.visible = false; a.chutes = null;
    const G = this.gravats, o = { x: a.x, z: a.z, y: a.y, r: COTE * 1.35, h: HAUT_H * E_, genre: 'helepole', nb: 210, brulait: a.mal > .3 }, T = G?.preparer(o, v.formes()); if (T) { T.der = G.coup(T, { x: a.x - S(a.cap) * 20, z: a.z - C(a.cap) * 20 }); T.quand(() => v.oter()); G.ecrouler(o); } else { this.ruines ??= []; this.ruines.push({ m: v.g, t: 0, y: v.g.position.y, a: 1.6, r: 12 }); v.libererPlaques(); }
    for (let i = 0; i < 16; i++) { const w = i / 16 * TAU; this.fx.poussiere(a.x + S(w) * COTE, a.y + R() * 6, a.z + C(w) * COTE, S(w) * 16, C(w) * 16, 2); } const s = this.creer('archer', a.camp, a.x - S(a.cap) * (COTE + 5), a.z - C(a.cap) * (COTE + 5), a.cap, 12); s.nom = 'Servants de l’hélépole'; s.ordre = 'garder'; s.poste = [s.x, s.z]; if (b.camp) this.dire('alerte', 'L’hélépole s’écroule ! À Rhodes aussi, les assiégés arrachaient ses plaques à coups de pierres, puis y jetaient le feu.');
  },

  /* ----- ceux qui la poussent et ceux qui y montent ----- */
  majTour(dt) {
    const L = this.enTour ??= []; L.length = 0; for (const b of this.bats) { if (!b.T.tour || b.mort || b.cache) continue; const a = b.membres[0]; if (!a?.tourV || a.batir_ && a.batir_ < 1) continue; const G = a.gens ??= gensH(a), va = a.v > .12 || Math.abs(a.wG || 0) > .05, m = a.mal > .8 ? 5 : 11;
      for (const q of G) { const f = q.f; let x, y, z, cap = a.cap, cl, ph;
        if (q.pousse) { x = q.x; y = 0; z = q.z; cl = va ? 'gPousse' : 'vRepos'; ph = va ? a.pas_ / 1.06 + q.d : f.phB + dt / 4; } else if (q.porte !== undefined) { if (q.porte >= m) continue; q.s = (q.s + dt * 1.05 * q.vit) % CHEMIN.L; const D = CHEMIN.D; let i = q.i || 0; if (D[i] > q.s) i = 0; while (D[i + 1] < q.s) i++; q.i = i; const p = CHEMIN.P[i], r = CHEMIN.P[(i + 1) % CHEMIN.P.length], t = (q.s - D[i]) / (D[i + 1] - D[i]); x = p[0] + (r[0] - p[0]) * t; y = p[1] + (r[1] - p[1]) * t; z = p[2] + (r[2] - p[2]) * t; const w = Math.hypot(r[0] - p[0], r[2] - p[2]) > .05 ? Math.atan2(r[0] - p[0], r[2] - p[2]) : q.w || 0; q.w = (q.w ?? w) + angle(w - (q.w ?? w)) * Math.min(1, dt * 7); cap = a.cap + q.w; cl = 'vMarche'; ph = f.phB + dt * .95 * q.vit; }
        else { x = q.x; y = q.y; z = q.z; const o = a.tourV.volets[q.k].ouv > .1; cl = q.k < 8 && (o || (this.t + q.d * 9) % 9 < 5) ? 'vBatir' : 'vRepos'; ph = f.phB + dt / (cl === 'vBatir' ? 1.15 : 4); }
        const p = q.pousse ? W.set(a.x + (C(a.cap) * x + S(a.cap) * z) * E_, 0, a.z + (C(a.cap) * z - S(a.cap) * x) * E_) : W.copy(this.lieuH_(a, x, y, z)); f.x = p.x; f.z = p.z; f.y = q.pousse ? hauteur(p.x, p.z) : p.y; f.cap = cap; if (f.clB !== cl) { f.clA = f.clB; f.phA = f.phB; f.clB = cl; f.mx = 0; } f.mx = Math.min(1, f.mx + dt * 4); f.phB = ph; f.v = va ? 1 : 0; f.ech = (q.pousse ? 1.26 : q.k > 5 || p.y - a.y > base_[6] * E_ ? 1.08 : 1.2) / (this.loupe || 1); L.push(f); } }
  },
  // son contour, pour que personne ne se tienne dedans : la tour, et derrière elle ceux qui poussent
  bordsH(a, f) { const s = S(a.cap), c = C(a.cap), p = (u, v, r) => f(a.x + c * u + s * v, a.z - s * u + c * v, r, 90), k = COTE - 1.9; for (const u of [-1, -.34, .34, 1]) { p(u * k, k, 1.95); p(u * k, -k, 1.95); if (Math.abs(u) < 1) { p(k, u * k, 1.95); p(-k, u * k, 1.95); } } for (const u of [-.8, -.27, .27, .8]) p(u * COTE, -COTE - 1.6, 1.5); p(0, 0, 1.95); },
};
// les gens de la tour : ceux des barres, ceux des machines, et les porteurs des escaliers
function gensH(a) {
  const L = [], homme = (i, geo) => ({ bat: null, camp: a.camp, T: { geo }, etat: 'vif', range: 1, clA: 'vRepos', clB: 'vRepos', phA: 0, phB: R(), mx: 1, tang: 0, roul: 0, eclat: 0, id: 700 + i * 31, ech: 1.32, ty: 0, v: 0 }); let n = 0;
  for (const z of BARRES) for (let i = 0; i < RANG; i++) L.push({ pousse: 1, x: (i - (RANG - 1) / 2) * 1.72 + (R() - .5) * .2, z: z - 1.02, d: (i % 2) * .5 + R() * .16, f: homme(n++, 'ouvrier') });
  for (const s of SABORDS) if (ETAGES[s.k] > 2.35 && !(s.k > 5 && s.x > 0)) L.push({ k: s.k, x: s.x - .75 + R() * .3, y: base_[s.k], z: s.z - 2.9 + R() * .4, d: R(), f: homme(n++, 'ouvrier') });
  for (const [x, z] of [[-2, 2.2], [.3, 2.3], [2.2, 1.1], [-.6, -.5]]) L.push({ k: 8, x, y: HAUT_H + .07, z, d: R(), f: homme(n++, 'ouvrier') }); // les guetteurs de la terrasse
  for (let i = 0; i < PORTEURS; i++) L.push({ porte: (i * 5) % PORTEURS, s: CHEMIN.L * (i + R() * .5) / PORTEURS, vit: .85 + R() * .3, f: homme(n++, 'ouvrier') }); return L;
}
