// Les catapultes : une par tour de fort, d'autres sur les remparts ou seules. Elles chargent lentement, tirent mal toutes seules, et bien mieux quand le doigt leur montre où frapper.
// La visée : on empoigne le bras. Le doigt tire en arrière, à l'opposé de la cible, et le bras se couche avec lui ; plus on tire, plus le rocher va loin. On voit presque tout le vol, puis un cercle flottant là où il tombera à peu près. Il écrase tout ce qui s'y trouve, les nôtres aussi.
// Le vent emporte le rocher pendant tout son vol. Le trait de visée montre le tir par air calme : au joueur de lire les drapeaux et de viser un peu contre le vent.
// Trois servants la rechargent : deux tournent le treuil, un va chercher la pierre et la pose dans la cuiller.
import * as THREE from '../lib/three.module.min.js';
import { Bati, maille, PLANS, aspis, BOIS, BOISC, BRONZE, CALC, CALC2, BLEU, ROUGE } from './bati.js';
import { hauteur, bloque, aLEau, profond, large } from './monde.js';
import { uni } from './nature.js';
import { vent, VENT_ROC } from './vent.js';
import { AXE_T, COTE_T, TIRE, PENCHE, LACHE, PAS_P, pierreLeve, pierrePorte, pierrePose } from './gestesservants.js';

const H_ = Math.hypot, S = Math.sin, C = Math.cos, R = Math.random, TAU = 6.28319, mel = (a, b, t) => a + (b - a) * t, borne = (v, a, b) => v < a ? a : v > b ? b : v, doux = (t, a = 0, b = 1) => { t = borne((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const CORDE = [.47, .35, .19], CUIR = [.30, .14, .065], CHENE = [.30, .185, .095], CRIN = [.55, .46, .33];
export const PORTEE = 80, PRES = 12; // du plus loin au plus près
export const PONT_C = 1.46; // hauteur du plateau de bois au-dessus de la tour : la machine tourne par-dessus les merlons
const ECRASE = 4.8, ECRASE_AUTO = 4.0, FORCE = 250, FORCE_AUTO = 150, CHARGE = 6, CHARGE_AUTO = 17, CHARGE_DIT = 10, G_ = 15, AXE = .62, RECUL = .50, LONG = 2.5, LF = .36, ARME = -1.25, REPOS = -.10, MOU = .70, CRANS = 6, PIERRE = .76;

// le chargement, de 0 à 1 : quand les servants tournent le treuil, quand la pierre passe dans la fronde ; hauteur du pont où ils marchent
const TREUIL = [.03, .68]; export const POSE_ = .76 + .14 * LACHE, PONT_S = .125;

/* ---------- la machine ---------- */
const pierre_ = B => { for (const [y, a, b, h] of [[-.40, .20, .36, .20], [-.20, .36, .41, .20], [0, .41, .34, .22], [.22, .34, .14, .16]]) B.fut(0, y, 0, a, b, h, [.43, .39, .31], 3, 7, true, true); return B; };
// La machine suit la description d'Ammien Marcellin (XXIII, 4) : deux poutres de chêne bombées, percées pour laisser passer les tendons, un seul bras, une fronde à son bout, et un coussin de crin pour l'arrêter
// l'avant est vers +z ; derrière et sur les côtés, le pont de bois où se tiennent les servants : il tourne avec elle, au-dessus des créneaux
export const machineC = roulante => {
  const B = new Bati(); if (!roulante) B.fut(0, 0, 0, 1.36, 1.36, .10, BOIS, 1, 22).fut(0, .03, 0, 1.40, 1.40, .05, BRONZE, 3, 22, false).fut(0, .10, 0, 1.20, 1.14, .10, BOISC, 1, 22);
  for (const s of [-1, 1]) {
    B.boite(s * .74, .20, -.05, .27, .34, 3.78, CHENE, 1).boite(s * .74, .52, RECUL - .06, .27, .22, 1.60, CHENE, 1, .9).boite(s * .74, .70, RECUL, .26, .34, .98, CHENE, 1, .8); for (const z of [-1.90, 1.80]) B.boite(s * .74, .18, z, .32, .39, .14, BRONZE, 3); for (const z of [-1.02, -.92, -.82, 1.36, 1.46, 1.56]) B.boite(s * .74, .185, z, .31, .375, .07, CORDE, 3); // les deux poutres, bombées là où passent les tendons, cerclées de bronze et de corde
    B.repere(s * .74, .52, 1.06, 0, -.10).boite(0, 0, 0, .26, 1.98, .34, CHENE, 1); for (const y of [1.50, 1.60, 1.70]) B.boite(0, y, 0, .30, .07, .38, CORDE, 3); B.fin(); // montants, liés à la traverse
    B.repere(s * .74, .50, 1.80, 0, -.47).boite(0, 0, 0, .17, 1.86, .17, BOISC, 1).fin().repere(s * .74, .50, -.36, 0, .74).boite(0, 0, 0, .15, 1.72, .15, BOISC, 1).fin(); // jambes de force
    B.repere(s * .87, AXE, RECUL, 0, 0, -s * Math.PI / 2).fut(0, 0, 0, .36, .33, .13, BRONZE, 3, 16).fut(0, .13, 0, .20, .16, .06, BRONZE, 3, 12).fin().repere(s * 1.04, AXE, RECUL, 0, .5).boite(0, -.34, 0, .06, .68, .09, [.30, .27, .25], 3).fin(); // barillets de bronze et leur levier
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, y = S(a), z = C(a); const L = Math.hypot(.54, .10), u = Math.atan2(.10, .54); B.repere(s * .07, AXE + y * .11, RECUL + z * .11, 0, 0, -s * Math.PI / 2).repere(0, 0, 0, 0, z * u, 0).repere(0, 0, 0, 0, 0, s * y * u).fut(0, 0, 0, .062, .075, L, k % 2 ? CORDE : [.38, .28, .15], 3, 6, false).fin().fin().fin(); } // le faisceau de tendons tordus, serré au milieu
    B.boite(s * .74, .54, -1.58, .20, .42, .36, BOIS, 1);
  }
  for (const [z, h] of [[-1.80, .24], [-.62, .18], [1.62, .26]]) B.boite(0, .24, z, 1.40, h, .24, BOISC, 1);
  B.boite(0, 2.24, .87, 1.94, .30, .36, CHENE, 1); for (const s of [-1, 1]) B.boite(s * .93, 2.22, .87, .12, .34, .40, BRONZE, 3);
  B.repere(-.60, 2.36, .58, 0, 0, -Math.PI / 2).fut(0, 0, 0, .16, .25, .16, CRIN, 3, 12).fut(0, .16, 0, .25, .25, .88, CRIN, 3, 12, false).fut(0, 1.04, 0, .25, .16, .16, CRIN, 3, 12); for (const k of [.14, .44, .70, 1.00]) B.fut(0, k, 0, .262, .262, .055, CORDE, 3, 12, false); B.fin(); // le coussin de crin que frappe le bras
  aspis(B, 0, 2.42, 1.10, 0, .44, BLEU, 0);
  // le pont : deux poutres et trois traverses dessous, des planches, un bord, et la réserve de pierres à droite de la cuiller
  for (const s of [-1, 1]) B.boite(s * .60, -.06, -1.75, .20, .12, 2.5, BOIS, 1).boite(s * 1.52, -.06, -1.72, .16, .10, 2.45, BOIS, 1); for (const z of [-.62, -1.95, -2.88]) B.boite(0, -.05, z, 3.42, .11, .18, BOISC, 1);
  for (let i = 0; i < 4; i++) B.boite(0, .05 + (i % 2) * .008, -2.17 - i * .235, 3.50 - (i % 3) * .05, .07, .222, i % 2 ? BOIS : BOISC, 1); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) B.boite(s * (1.06 + i * .245), .05 + (i % 2) * .008, -1.25, .232, .07, 1.60 - (i % 2) * .06, i % 2 ? BOISC : BOIS, 1);
  B.boite(0, .12, -2.99, 3.50, .10, .07, BOISC, 1); for (const s of [-1, 1]) { B.boite(s * 1.71, .12, -1.74, .07, .10, 2.56, BOISC, 1); if (roulante) continue; for (const z of [-2.96, -1.75, -.50]) B.fut(s * 1.71, .05, z, .055, .045, .66, BOIS, 1, 8).fut(s * 1.71, .70, z, .065, .05, .06, BRONZE, 3, 8); for (const [z, l] of [[-2.355, 1.21], [-1.125, 1.25]]) B.boite(s * 1.71, .60, z, .035, .035, l, CORDE, 3); } if (!roulante) B.boite(0, .60, -2.96, 3.42, .035, .035, CORDE, 3);
  for (const [x, z, q] of [[1.44, -2.10, .74], [-1.42, -2.70, .78], [-.98, -2.76, .62], [-1.42, -2.24, .66]]) { B.repere(x, .12 + .37 * q, z, x * 5, z); pierre_(B.echelle(q)).fin().fin(); }
  return B;
};
PLANS.e_catapulte = () => machineC();
// le bras, dressé : l'essieu à l'origine, les crochets de la fronde en haut
PLANS.e_bras = () => {
  const B = new Bati(); B.boite(0, -.30, 0, .26, 1.30, .30, BOISC, 1, .90).boite(0, .98, 0, .225, 1.36, .25, BOISC, 1, .74); for (const y of [.18, .74, 1.22, 1.68, 2.06]) B.boite(0, y, 0, .30 - y * .045, .13, .33 - y * .045, CORDE, 3);
  B.boite(0, 2.28, 0, .21, .30, .23, BRONZE, 3).repere(-.25, LONG, 0, 0, 0, -Math.PI / 2).fut(0, 0, 0, .05, .05, .50, BRONZE, 3, 8).fin(); for (const s of [-1, 1]) B.repere(s * .21, LONG, 0).boite(0, -.07, 0, .05, .14, .15, BRONZE, 3).boite(0, .04, .05, .045, .12, .045, BRONZE, 3).fin(); return B;
};
// la fronde : deux paires de cordes et une poche de cuir qui prend la pierre par-dessous. L'origine est aux crochets, la poche au bout
PLANS.e_fronde = () => {
  const B = new Bati(); for (const s of [-1, 1]) for (const t of [-1, 1]) { const x = s * .13, y = LF + .02, z = t * .24; B.repere(s * .19, 0, 0, 0, 0, -Math.atan2(x, y)).repere(0, 0, 0, 0, Math.atan2(z, H_(x, y))).fut(0, 0, 0, .022, .022, H_(x, y, z), CORDE, 3, 5, false).fin().fin(); }
  for (const [y, a, b, h] of [[LF - .03, .375, .385, .05], [LF + .02, .385, .30, .20], [LF + .22, .30, .10, .13]]) B.fut(0, y, 0, a, b, h, CUIR, 3, 14, y > LF + .2); return B.fut(0, LF - .05, 0, .39, .39, .035, CORDE, 3, 14, false);
};
PLANS.e_roc = () => pierre_(new Bati());
// le treuil, sur son axe : un tambour, une bobine, et de chaque côté deux barres en croix, une par servant
PLANS.e_treuil = () => { const B = new Bati(); B.repere(-1.30, 0, 0, 0, 0, -Math.PI / 2).fut(0, 0, 0, .085, .085, 2.60, BOISC, 1, 10).fut(0, 1.08, 0, .15, .15, .44, CORDE, 3, 10).fin(); for (const s of [-1, 1]) { B.repere(s * 1.20, 0, 0, 0, 0, -s * Math.PI / 2).fut(0, -.07, 0, .15, .15, .14, BRONZE, 3, 12).fin(); for (const a of [0, Math.PI / 2]) B.repere(s * 1.20, 0, 0, 0, a).boite(0, -.52, 0, .075, 1.04, .075, BOIS, 1).fin(); } return B; };
PLANS.e_corde = () => { const B = new Bati(); B.fut(0, 0, 0, .030, .030, 1, CORDE, 3, 6, false); return B; };
// le plateau de bois qui porte la machine, et sa réserve de rochers dans les angles
export const socleC = (B, y, r, H) => { B.fut(0, y, 0, r, r * .89, H, BOIS, 1, 16, false); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; B.repere(S(a) * r * .963, y, C(a) * r * .963, a, -.05).boite(0, 0, 0, .20, H + .04, .16, BOISC, 1).fin(); } return B.fut(0, y + H - .02, 0, r * .975, r * .975, .24, BOISC, 1, 20).fut(0, y + H + .04, 0, r * .995, r * .995, .08, BRONZE, 3, 20, false); };
export const plateauC = (B, h, w) => {
  socleC(B, h, w * .40, PONT_C - .24);
  for (const s of [-1, 1]) for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const q = w * .385, x = s * (q - (i === 1 ? .52 : 0)), z = e * (q - (i === 2 ? .52 : 0)); B.repere(x, h + .24, z, i * 1.3 + s).fut(0, 0, 0, .19, .25, .18, CALC, 0, 7).fut(0, .18, 0, .25, .12, .16, CALC2, 0, 7).fin(); }
  return B;
};
// la tour isolée, plus grande que celle des remparts : un perron, une porte basse et des boucliers
const GRANDE = 1.35;
PLANS.tourCatapulte = () => {
  const B = new Bati(); B.joindre(PLANS.t_catapulte_p(0), 0, 0, 0, 0, GRANDE); const w = 4.6 * GRANDE; for (let i = 0; i < 3; i++) B.boite(0, -.5, w * .63 + .95 - i * .42, 3.0 - i * .3, .70 + i * .26, .9, i % 2 ? CALC : CALC2, 7);
  B.fenetre(0, .85, w * .60 + .16, 1.25, 2.3, 0, { g: 1, cadre: CALC2 }); for (let k = 1; k < 4; k++) B.repere(0, 0, 0, k * Math.PI / 2).boite(0, -.8, w * .60, 2.0, 2.1, .9, CALC2, 7, .8).fin(); for (let k = 0; k < 4; k++) { B.repere(0, 0, 0, k * Math.PI / 2); for (const s of [-1, 1]) aspis(B, s * w * .30, 5.6, w / 2 + .10, 0, .62, k % 2 ? BLEU : ROUGE, 0); B.fin(); } return B;
};

// celles du fort ont leur place pour nom ; celles qui roulent, le numéro de leur troupe
const cle = a => a.bat ? 'm' + (a.bat.nid ?? a.bat.id) : Math.round(a.x * 4) + '_' + Math.round(a.z * 4);
// la fronde pend au bout du bras ; au lâcher elle traîne derrière lui, passe par-dessus, s'ouvre, puis retombe devant. Angle mesuré depuis le haut, comme celui du bras
const fronde_ = t => t < 0 ? Math.PI : t < .15 ? -Math.PI + (Math.PI + .30) * Math.pow(t / .15, 1.5) : Math.PI - (Math.PI - .30) * Math.exp(-(t - .15) * 5) * (1 + (t - .15) * 5);
const tour_ = (de, a, m) => { let d = (a - de + Math.PI) % TAU; if (d < 0) d += TAU; return borne(d - Math.PI, -m, m); };
// l'envol : une vraie parabole, assez haute pour qu'on suive le rocher des yeux
const envol = (y0, y1, d) => { const T = 1.05 + d / 50; return [T, (y1 - y0 + .5 * G_ * T * T) / T]; };

// le bras plus ou moins couché, de 0 à 1, et la distance où il envoie le rocher
const jet_ = k => mel(PRES + 1.5, PORTEE, Math.pow(k, 1.3)), tension = d => Math.pow(borne((d - PRES - 1.5) / (PORTEE - PRES - 1.5), 0, 1), 1 / 1.3);

export const Catapultes = {
  /* ----- les trouver ----- */
  catas() { const L = []; for (const b of this.batis) { if (!b.camp || !b.pret || b.mort) continue; if (b.genre === 'fort') { for (const a of b.armes || []) if (a.arme === 'catapulte') { a.fo_ = b; L.push(a); } } else if (b.arme === 'catapulte' && b.engin) L.push(b); } for (const b of this.bats) if (b.T.cata && b.camp && !b.cache && !b.mort) { const a = b.membres[0]; if (a?.engin && a.etat === 'vif') L.push(a); } return L; },
  // h : hauteur du plateau au-dessus de a.y ; e : taille
  monterCata(a, h, e, x = a.x, z = a.z) {
    const m = (k, ...p) => { const q = maille(this.geos[k] ??= PLANS[k]().geo(), ...p); q.userData.mobile = true; return q; }, g = a.engin = m(a.T?.cata ? 'e_mobile' : 'e_catapulte', x, a.y + h, z, a.ry); g.scale.setScalar(e); a.hE = h; a.eE = e; a.bras = m('e_bras', 0, AXE, RECUL); a.fronde = m('e_fronde', 0, LONG, 0); a.fronde.rotation.x = Math.PI; a.roc = m('e_roc', 0, LF, 0); a.roc.scale.setScalar(PIERRE); a.fronde.add(a.roc); a.bras.add(a.fronde); a.pierre = m('e_roc', 0, 0, 0); a.pierre.scale.setScalar(PIERRE); a.servants_ = null; a.roue = undefined; a.treuil = m('e_treuil', 0, .74, -1.58); a.corde = m('e_corde', 0, .80, -1.58);
    for (const q of [a.treuil, a.corde, a.fronde]) q.castShadow = false; g.add(a.bras, a.treuil, a.corde, a.pierre); a.ch = .4 + R() * .6; a.lt = 9; a.tir = R() * 3; a.vise = a.ry; this.bougerCata_(a, 0); this.sc.add(g); return a;
  },
  armerTourC(b) { b.arme = 'catapulte'; this.monterCata(b, (5.6 + PONT_C) * GRANDE, 1.30 * GRANDE); },
  /* ----- la servir : retendre le bras, poser le rocher, pointer, tirer ----- */
  servirCata(a, dt) {
    if (!a.engin) return; const moi = a.main > this.t, vite = 1 / Math.max(.05, this.lent || 1); if (a.lt > .7 && !(a.sol_ > 0)) a.ch = Math.min(1, a.ch + dt * (moi ? Math.min(vite, 3.2) / CHARGE : 1 / (a.bat?.cible && a.bat.ordre === 'attaquer' ? CHARGE_DIT : CHARGE_AUTO))); this.bougerCata_(a, dt); const d = tour_(a.engin.rotation.y, a.vise, 9), v = (a.pointe ? dt * Math.min(vite, 3) * 2.4 : dt * 1.15) * (a.bat ? .6 : 1); if (a.lt > .7 && !(a.sol_ > 0)) a.engin.rotation.y += borne(d, -v, v);
    const o = a.but; if (o) { a.vise = Math.atan2(o.x - a.x, o.z - a.z); if (a.ch >= 1 && a.lt > .9 && !(a.sol_ > 0) && Math.abs(tour_(a.engin.rotation.y, a.vise, 9)) < .05) { a.but = null; a.anT = a.bras.rotation.x; a.mou = 0; a.lt = 0; a.ch = 0; a.jet = o; this.son.jouer('catapulte', a.x, a.z); } return; }
    if (moi && !a.bat || a.pointe || a.ch < 1 || a.sol_ > 0) return; if ((a.tir -= dt) > 0) return; a.tir = .7 + R() * .6; if (a.bat) { if (a.bat.paix) return; const c = this.proieOrdre_(a); if (moi && !c) return; if (c !== undefined) { if (c) a.but = { x: c.x + c.vx, z: c.z + c.vz, r: c.mur ? 3 : 4.4, seul: true }; return; } } /* celle qui roule tire d'abord sur ce qu'on lui a désigné */ if (this.t - (a.fo_?.viseT ?? -999) < 100 && !a.fo_.armes.some(q => q !== a && q.arme === 'catapulte' && q.ch >= 1 && !q.but)) return; const c = this.proieCata_(a); if (c) a.but = { x: c.x + c.vx, z: c.z + c.vz, r: 5.2, seul: true };
  },
  // d'eux-mêmes, les servants visent le gros d'une troupe, devinent mal où elle va, et ne tirent jamais près des nôtres
  proieCata_(a) {
    let r = null, m = 0; for (const u of this.bats) { if (u.camp || u.cache || u.haut || u.mort || !u.membres.length) continue; const [x, z] = u.centre(), d = Math.hypot(x - a.x, z - a.z); if (d < PRES + 3 || d > 62) continue; const s = (u.membres[0].T.geant ? 14 : u.membres.length) / (26 + d); if (s > m) { let nous = false; this.autour(x, z, 9, q => { if (q.camp) nous = true; }); if (!nous) { m = s; r = u; } } }
    return r && r.membres[R() * r.membres.length | 0];
  },
  bougerCata_(a, dt) {
    const e = a.eE, g = a.engin, c = a.ch; let an, k = 1, rec = 0;
    if (a.lt < .9) { const t = a.lt += dt; k = 0; an = t < .15 ? mel(a.anT ?? ARME, REPOS, (t / .15) ** 2) : REPOS - .20 * Math.exp(-(t - .15) * 6) * Math.abs(S((t - .15) * 17)); rec = t < .12 ? 0 : Math.exp(-(t - .12) * 7) * C((t - .12) * 26); if (a.jet && t >= .13) { const o = a.jet; a.jet = null; this.jeterRoc_(a, o); } }
    else { const n = CRANS, q = borne((c - TREUIL[0]) / (TREUIL[1] - TREUIL[0]), 0, 1) * n, f = q - Math.floor(q); k = Math.min(1, (Math.floor(q) + doux(f, ...TIRE)) / n); an = mel(REPOS, ARME, k); { const v = c < 1 ? 0 : a.pointe ? 1 - (a.tend || 0) : a.but ? 1 - (a.but.k ?? 1) : a.prise_ ? 1 : 0, m = a.mou || 0; a.mou = m + (v - m) * Math.min(1, dt / Math.max(.3, this.lent || 1) * (v > m ? 9 : 26)); an += MOU * a.mou; if (a.pointe && c >= 1) an += .010 * doux(a.tend || 0, .6, 1) * S(this.t * 90); k -= MOU / (REPOS - ARME) * a.mou; } if (c < TREUIL[1] && dt && Math.floor(q) !== a.cran) { a.cran = Math.floor(q); if (a.main > this.t && a.cran % 2) this.son.jouer('pose', a.x, a.z); } } // cran après cran
    a.roc.visible = a.lt >= .9 ? c >= POSE_ : !!a.jet; a.bras.rotation.x = an; a.fronde.rotation.x = fronde_(a.lt < 2.5 ? a.lt : -1) - an; a.fronde.scale.z = a.roc.visible ? 1 : .55; a.treuil.rotation.x = PENCHE - k * CRANS * Math.PI / 2; this.pierreC_(a); const L = 2.06, y = AXE + L * C(an), z = RECUL + L * S(an), dy = y - .80, dz = z + 1.58, l = Math.hypot(dy, dz); a.corde.visible = a.treuil.visible && a.lt > .9 && l > .1; a.corde.scale.set(1, l, 1); a.corde.rotation.x = Math.atan2(dz, dy);
    const s = S(g.rotation.y), o = C(g.rotation.y), w = -rec * .20 * e; g.position.set(a.x + s * w, a.y + a.hE + Math.max(0, rec) * .05 * e, a.z + o * w);
  },
  /* ----- ses trois servants : deux au treuil, un à la pierre ; tout se lit dans l'avancement du chargement ----- */
  // où en est celui qui porte : [côté, arrière, vers où il regarde, geste, instant du geste], dans le repère de la machine
  porteurC_(a, c) {
    const h = this.tailleS_(a) / a.eE, P = [1.40 - .62 * h, -2.44, Math.PI / 2], Q = [0, -1.93 - .70 * h, 0], A = [.66, -2.52, 0], va = (D, F, t, tenu) => { const l = Math.hypot(F[0] - D[0], F[1] - D[1]), k = doux(t, .08, .92), w = Math.atan2(F[0] - D[0], F[1] - D[1]) * (tenu ? .45 : .8), v = t < .3 ? mel(D[2], w, doux(t, 0, .3)) : mel(w, F[2], doux(t, .66, 1)); return [mel(D[0], F[0], k), mel(D[1], F[1], k), v, tenu ? 'sPorte' : 'vMarche', l * k / h / (tenu ? PAS_P * .6 : .9)]; };
    if (a.lt < .9 || c < .22) return [...A, 'vRepos', -1]; if (c < .32) return va(A, P, (c - .22) / .10); if (c < .52) return [...P, 'sLeve', (c - .32) / .20]; if (c < .72) return va(P, Q, (c - .52) / .20, true); if (c < .76) return [...Q, 'sPose', 0]; if (c < .90) return [...Q, 'sPose', (c - .76) / .14]; if (c < .985) return va(Q, A, (c - .90) / .085); return [...A, 'vRepos', -1];
  },
  tailleS_(a) { return 1.12 + .18 * a.eE; },
  // la pierre : sur le tas, puis dans ses mains, puis dans la poche de la fronde
  pierreC_(a) {
    const c = a.ch, m = a.pierre, h = this.tailleS_(a) / a.eE; m.visible = !(a.lt >= .9 && c >= POSE_); if (!m.visible) return; if (a.lt < .9 || c < .32) { m.position.set(1.40, PONT_S + .36 * h, -2.44); m.rotation.set(0, 0, 0); return; }
    const [x, z, w, g, u] = this.porteurC_(a, c), [y, d] = g === 'sLeve' ? pierreLeve(u) : g === 'sPorte' ? pierrePorte(u) : pierrePose(u); m.position.set(x + S(w) * d * h, PONT_S + y * h, z + C(w) * d * h); m.rotation.set(0, (g === 'sLeve' ? w - Math.PI / 2 : w - Math.PI / 2), 0);
    if (g === 'sPose') { const k = doux(u, .20, LACHE), L = LONG, y1 = AXE + L * C(ARME) - LF, z1 = RECUL + L * S(ARME); m.position.y = mel(m.position.y, y1, k); m.position.z = mel(m.position.z, z1, k); }
  },
  majServants(dt) {
    for (const b of this.bats) if (b.T.cata && b.cache) { const g = b.membres[0]?.engin; if (g?.visible) g.visible = false; } const L = this.servants ??= []; L.length = 0; const J = this.loupe || 1; for (const a of this.catas()) {
      const g = a.engin; if (!g) continue; const e = a.eE, c = a.ch, V = a.servants_ ??= [0, 1, 2].map(i => ({ bat: null, camp: a.camp ?? 1, T: { geo: 'ouvrier' }, etat: 'vif', range: 1, clA: 'vRepos', clB: 'vRepos', phA: 0, phB: R(), mx: 1, tang: 0, roul: 0, eclat: 0, id: 900 + i * 37 + (Math.round(a.x * 3 + a.z * 7) % 61), ty: 0, v: 0, w: 0 })), H = this.tailleS_(a), h = H / e, r = g.rotation.y, s = S(r), o = C(r), tir = a.lt < .9, joie = a.lt < 1.5 && a.main > this.t;
      for (let i = 0; i < 3; i++) { const f = V[i]; let x, z, w, cl, ph, pont = 1; if (i < 2) { const tr = !tir && c > TREUIL[0] && c < TREUIL[1]; x = (i ? 1 : -1) * (1.20 + COTE_T * h); z = -1.58 + AXE_T[1] * h; w = tr || !tir && c < TREUIL[0] ? Math.PI : (i ? -1 : 1) * .25; cl = tr ? i ? 'sTreuilG' : 'sTreuilD' : 'vRepos'; ph = tr ? (c - TREUIL[0]) / (TREUIL[1] - TREUIL[0]) * CRANS + (i ? .06 : 0) : -1; if (joie && i) { cl = 'vCri'; ph = -.5; } } else { [x, z, w, cl, ph] = this.porteurC_(a, c); if (joie) { cl = 'vCri'; ph = -.5; } } if (a.sol_ > 0) [x, z, w, cl, ph, pont] = this.descendreServant_(a, i, x, z, w, cl, ph);
        f.w += borne(tour_(f.w, w, 9), -dt * 6, dt * 6); f.x = a.x + (o * x + s * z) * e; f.z = a.z + (o * z - s * x) * e; f.y = a.bat ? this.hautServant_(a, x, z, pont, f.x, f.z) : a.y + a.hE + PONT_S * e; f.cap = r + f.w; f.ech = H / J; if (f.clB !== cl) { f.clA = f.clB; f.phA = f.phB; f.clB = cl; f.mx = 0; f.phB = 0; } f.mx = Math.min(1, f.mx + dt * 5); f.phB = ph < 0 ? f.phB + dt * (ph === -.5 ? .6 : .25) : ph; L.push(f); }
    }
  },
  // la tour s'écroule : ils tombent avec elle
  perdreServants(b) { for (const a of b.armes || [b]) for (const f of a.servants_ || []) if (f.x !== undefined && !this.tisFige && !b.rase) { const q = { ...f, T: { ...f.T }, seul: true, pv: 0, t: 0, ech: f.ech * (this.loupe || 1) }, u = R() * TAU; this.corps.push(q); this.chuter(q, S(u) * 3, 2 + R() * 2, C(u) * 3, (R() < .5 ? .8 : -.7), (R() - .5) * 2, [f.x, f.y, f.z, 0, 0]); } for (const a of b.armes || [b]) if (a.servants_) a.servants_ = null; },
  boucheC(a, cap = a.engin.rotation.y) { const e = a.eE; return [a.x + S(cap) * .3 * e, a.y + a.hE + (AXE + LONG + LF) * e, a.z + C(cap) * .3 * e]; },
  /* ----- le rocher ----- */
  jeterRoc_(a, o) {
    const q = R() * TAU, l = Math.sqrt(R()) * o.r, bx = o.x + S(q) * l, bz = o.z + C(q) * l, p0 = this.boucheC(a), y1 = hauteur(bx, bz), d = Math.hypot(bx - p0[0], bz - p0[2]), [T, vy] = envol(p0[1], y1, d), seul = !!o.seul, w = vent.pousse(VENT_ROC), co = seul ? (.7 + R() * .5) * .5 * T : 0, v = [(bx - p0[0]) / T - w[0] * co, vy, (bz - p0[2]) / T - w[1] * co]; /* seuls, ses servants corrigent le vent, à peu près ; quand le joueur vise, c'est à lui de le faire */ if (!seul) a.trace = { p: p0.slice(), v: v.slice(), w, T, x: bx + w[0] * T * T / 2, z: bz + w[1] * T * T / 2, t: this.t };
    this.son.jouer('lourd', a.x, a.z); for (let i = 0; i < 4; i++) this.fx.poussiere(p0[0], a.y + a.hE + .3, p0[2], (R() - .5) * 3, (R() - .5) * 3, .5); if (!seul) this.secousse = Math.max(this.secousse, .10);
    const p = { roc: true, t: R() * 9, pos: p0.slice(), v, w, memo: seul ? null : a.trace, gros: PIERRE * .84 * a.eE, gros1: 1.18 * a.eE, R: seul ? ECRASE_AUTO : ECRASE, D: seul ? FORCE_AUTO : FORCE, seul, T, age: 0, bonds: 0, vus: new Set(), but: [bx, bz], mene: dt => this.menerRoc_(p, dt) }; const L = this.projectiles ??= []; L.push(p); const vieux = L.filter(q => q.roc && q.dort); if (vieux.length > 9) vieux[0].dort = Math.max(vieux[0].dort, 7);
  },
  // il vole, frappe, rebondit, puis roule droit devant lui jusqu'à s'arrêter
  menerRoc_(p, dt) {
    p.age += dt; if (p.gros1 && p.gros < p.gros1) p.gros = Math.min(p.gros1, p.gros + p.gros1 * dt * .9); const v = p.v, q = p.pos, r = .44 * p.gros; if (p.dort) { p.dort += dt; if (p.dort > 9) q[1] -= dt * .5; else if (!this.tisFige) this.ecarterRoc_(p, r, dt); return p.dort < 12; }
    if (!p.roule) { if (p.w && !p.bonds) { v[0] += p.w[0] * dt; v[2] += p.w[1] * dt; } v[1] -= G_ * dt; q[0] += v[0] * dt; q[1] += v[1] * dt; q[2] += v[2] * dt; p.t += dt * (p.bonds ? 1.6 : .8); if (!p.bonds && (p.tr = (p.tr || 0) + dt) > .035) { p.tr = 0; this.fx.un(q[0] + (R() - .5) * .5, q[1] + (R() - .5) * .5, q[2] + (R() - .5) * .5, v[0] * .06, v[1] * .06, v[2] * .06, .55 + R() * .35, 0, .42, .10, .66, .58, .46, .40); } if (p.bonds) this.faucher_(p, r); const h = hauteur(q[0], q[2]); if (q[1] > h + r * .7) return p.age < 20; return this.toucherTerre_(p, h, r); }
    const vit = Math.hypot(v[0], v[2]), e = .8, gx = (hauteur(q[0] + e, q[2]) - hauteur(q[0] - e, q[2])) / (2 * e), gz = (hauteur(q[0], q[2] + e) - hauteur(q[0], q[2] - e)) / (2 * e), f = Math.max(0, 1 - dt * (.55 + 2.4 / Math.max(.6, vit))); v[0] = v[0] * f - borne(gx, -.6, .6) * 7 * dt; v[2] = v[2] * f - borne(gz, -.6, .6) * 7 * dt; const x = q[0] + v[0] * dt, z = q[2] + v[2] * dt;
    if (this.murRoc_(p, x, z)) return p.age < 40; q[0] = x; q[2] = z; const h = hauteur(x, z); q[1] = h + r * .86; p.t += dt * vit / (r * 5); if (this.noyerRoc_(p, h)) return false; this.faucher_(p, r); if (R() < dt * vit * 1.4) this.fx.poussiere(x, h, z, v[0], v[2], .55); if (vit < .8 || p.age > 16) p.dort = .01; return true;
  },
  // la terre saute : une gerbe haute de mottes et de cailloux, puis un souffle qui court au ras du sol
  jaillir_(x, y, z, f) { const X = this.fx; for (let i = 0; i < 46 * f; i++) { const a = R() * TAU, v = 1 + R() * 6.5, h = R(); X.grain(x + S(a) * .7, y + .2, z + C(a) * .7, S(a) * v, (5 + h * 9) * f, C(a) * v, .9 + R() * .9, -13, .10 + R() * .16, .05, h > .6 ? .40 : .17, h > .6 ? .36 : .115, h > .6 ? .29 : .06, 1.2); } for (let i = 0; i < 14 * f; i++) { const a = i / 14 / f * TAU + R() * .3; X.poussiere(x + S(a) * 1.6, y, z + C(a) * 1.6, S(a) * 24 * f, C(a) * 24 * f, 1.5); } },
  noyerRoc_(p, h) { const [x, , z] = p.pos; if (!(aLEau(x, z) || profond(x, z) || large(x, z) > 3 || h < -.3)) return false; this.fx.gerbe(x, z, 1.6); this.son.jouer('plouf', x, z); return true; },
  toucherTerre_(p, h, r) {
    const v = p.v, [x, , z] = p.pos, vit = Math.hypot(v[0], v[2]); p.pos[1] = h + r * .72; if (this.noyerRoc_(p, h)) return false; const n = p.bonds++;
    if (!n) { p.chu = true; if (p.memo) { p.memo.x = x; p.memo.z = z; } const b = bloque(x, z) && this.batiA_(x, z); this.fx.boum(x, h, z, p.seul ? 24 : 34); this.jaillir_(x, h, z, p.seul ? .7 : 1); this.son.jouer('chute', x, z); this.secousse = Math.max(this.secousse, p.seul ? .18 : .42); this.ecraser_(p, x, z); if (b) { this.heurterBati_(b, p, p.D * 1.5); if (b.genre !== 'palissade') { this.son.jouer('pierre', x, z); for (let i = 0; i < 6; i++) this.fx.poussiere(x + (R() - .5) * 3, h + R() * 2, z + (R() - .5) * 3, 0, 0, 1); return false; } } }
    else { this.fx.poussiere(x, h, z, v[0], v[2], 1); if (n < 3) this.son.jouer('pierre', x, z); }
    v[1] = Math.abs(v[1]) * (n ? .26 : .30); const k = n ? .72 : .46; v[0] *= k; v[2] *= k; if (v[1] < 1.3) { p.roule = true; v[1] = 0; } void vit; return true;
  },
  batiA_(x, z) { let r = null, m = 1e9; for (const b of this.batis) { if (b.mort || b.genre === 'route' || b.genre === 'place' || b.genre === 'champ') continue; const d = b.genre === 'fort' ? Math.max(0, this.ecartFort(b, x, z)) - .5 : b.trace ? Math.hypot(b.x - x, b.z - z) - 3.4 : Math.hypot(b.x - x, b.z - z) - b.r; if (d < 1.6 && d < m) { m = d; r = b; } } return r; },
  // nos propres murs souffrent aussi, mais on n'alerte pas le joueur de sa propre maladresse
  heurterBati_(b, p, d) { const [x, y, z] = p.pos, T = this.alT; if (b.camp) { this.alT = this.t; d *= .6; } this.frapperBati(b, d, { x, y, z, cap: Math.atan2(p.v[0], p.v[2]), T: {} }); if (b.camp) this.alT = T; },
  murRoc_(p, x, z) { if (!bloque(x, z)) return false; const v = p.v, vit = Math.hypot(v[0], v[2]), b = this.batiA_(x, z); if (b && vit > 3) this.heurterBati_(b, p, vit * 9); v[0] *= -.22; v[2] *= -.22; if (vit > 2) { this.son.jouer('pierre', x, z); this.fx.poussiere(x, p.pos[1], z, 0, 0, .8); } p.chocs = (p.chocs || 0) + 1; if (p.chocs > 3) p.dort = .01; return true; },
  // le choc : au milieu on n'en réchappe guère et l'on vole haut ; au bord on est soufflé ; plus loin encore, la terre tremble et l'on tombe, puis l'on se relève
  ecraser_(p, x, z) {
    const L = [], y = p.pos[1], F = p.R, E = F * 1.65; this.autour(x, z, E, (a, q) => { if (a.etat !== 'mort' && Math.abs(a.y - y) < 4) L.push([a, Math.sqrt(q)]); }); let eux = 0, nous = 0; const cap = Math.atan2(p.v[0], p.v[2]);
    for (const [a, l] of L) {
      const n = l + .15, u = (a.x - x) / n * .85 + S(cap) * .3, w = (a.z - z) / n * .85 + C(cap) * .3; if (l > F) { a.bat?.sonner?.(a); const q = 1 - (l - F) / (E - F); this.renverser_(a, u, w, 2.2 + 2.6 * q, 1.6 + 2.2 * q); continue; }
      const k = l < F * .42 ? 1 : 1 - .66 * (l - F * .42) / (F * .58); p.vus.add(a); a.rouleT = this.t; this.frapperRoc_(p, a, p.D * k, u, w, 4 + 5 * k * (.7 + .6 * R()), 2.6 + 6.4 * k * (.65 + .7 * R())); if (a.etat === 'mort' || a.pv <= 0) a.camp ? nous++ : eux++; else if (a.camp && !a.bat?.civ) nous += .3;
    }
    p.eux = eux; if (nous > .5) { if (!p.seul && this.t - (this.amiT_ ?? -99) > 9) { if (this.amiDit) this.dire('alerte', 'Ton rocher est tombé sur les tiens !'); else this.ami({ camp: 1 }); this.amiT_ = this.t; } } else if (!p.seul && eux > 7) this.beauTir_(x, z, eux);
  },
  frapperRoc_(p, a, d, u, w, f, vy) { const g = a.T.geant, h = a.T.hero; if (g) d *= this.gb || this.essai ? 7.5 : 4; else if (h) d *= 1.5; else if (a.T.char || a.bat?.cav) d *= 2.2; this.renverser_(a, u, w, f, vy); a.parQui = 'roc'; this.blesser(a, d, null, u * Math.max(3, f * .6), w * Math.max(3, f * .6)); },
  // personne ne reste debout : l'homme vole, le cheval roule avec son cavalier
  renverser_(a, u, w, f, vy) { if (a.T.geant || a.etat === 'mort' || a.etat === 'noie' || a.sur) return; if (a.bat?.cav || a.T.cheval) { if (!this.trebucher(a, u, w, true) && a.etat === 'vif') this.allure(a, 'hit', .1); return; } this.projeter(a, u, w, a.T.hero ? f * .75 : f, vy === undefined ? undefined : { vy: a.T.hero ? vy * .7 : vy, max: 13 }); },
  // ceux qu'il rencontre en roulant : tous tombent, tant qu'il bouge ; lancé, il les fait voler
  faucher_(p, r) { const v = p.v, vit = Math.hypot(v[0], v[2]); if (vit < .5 || p.pos[1] > hauteur(p.pos[0], p.pos[2]) + 2.8) return; this.autour(p.pos[0], p.pos[2], r + .95, a => { if (a.etat === 'mort' || p.vus.has(a) && (a.T.geant || a.etat !== 'vif' || this.t - (a.rouleT || 0) < 1.3)) return; const neuf = !p.vus.has(a); p.vus.add(a); a.rouleT = this.t; const c = (a.x - p.pos[0]) * v[2] - (a.z - p.pos[2]) * v[0] > 0 ? 1 : -1, u = v[0] / vit + v[2] / vit * c * .45, w = v[2] / vit - v[0] / vit * c * .45; this.frapperRoc_(p, a, neuf ? p.D * Math.min(.85, .22 + vit * .06) : 10, u, w, 2.4 + vit * .55, 1.6 + vit * .34); this.son.jouer('impact', a.x, a.z); const k = a.T.geant ? .1 : .96; v[0] *= k; v[2] *= k; }); },
  // arrêté, il est un obstacle : on le contourne
  ecarterRoc_(p, r, dt) { const [x, , z] = p.pos; this.autour(x, z, r + .5, (a, q) => { if (a.etat !== 'vif' || a.T.geant || a.sur || a.bat?.haut) return; const l = Math.sqrt(q) || .1, k = Math.min(r + .5 - l, dt * 3.2) / l, u = a.x + (a.x - x) * k, w = a.z + (a.z - z) * k; if (!bloque(u, w)) { a.x = u; a.z = w; } }); },
  // un très beau coup : les nôtres crient de joie, et la première fois un roi de Sparte parle
  beauTir_(x, z) { this.son.jouer('hourra', x, z); for (const b of this.bats) if (b.camp && !b.civ && !b.cache && b.ordre !== 'attaquer') { const [u, v] = b.centre(); if (Math.hypot(u - x, v - z) < 70) for (const a of b.membres) if (R() < .5) a.cri = 1 + R() * 1.4; } if (!this.archi_) { this.archi_ = 1; this.dire('info', '« C’en est fini de la valeur des hommes ! » dit Archidamos, roi de Sparte, le jour où il vit un trait de catapulte.'); } },
  /* ----- les ordres du joueur ----- */
  // ids : les catapultes, par leur place ; r : le cercle où le rocher peut tomber. Pas encore prête : elle tirera dès que ses servants auront fini
  tirerCata(ids, x, z, r) {
    const V = String(ids).split(' '); let n = 0; for (const a of this.catas()) { if (!V.includes(cle(a))) continue; const d = Math.hypot(a.x - x, a.z - z); if (d < PRES || d > PORTEE + 1) continue; a.but = { x, z, r: borne(r, .8, 14), k: tension(d) }; a.main = this.t + CHARGE + 12; if (a.fo_) a.fo_.viseT = this.t; n++; } return n;
  },
  // tant que le joueur tient une catapulte, les servants attendent son ordre
  garderCata(ids) { const V = String(ids).split(' '); for (const a of this.catas()) if (V.includes(cle(a))) a.main = Math.max(a.main || 0, this.t + 20); },
  cesserCata(ids) { const V = String(ids).split(' '); for (const a of this.catas()) if (V.includes(cle(a))) a.but = null; },
};

/* ---------- les traits : l'envol, la trace du tir d'avant, les deux brins de chanvre que l'on tire. Tous très fins, et de la même finesse à toutes les distances ---------- */
const NP = 44, NA = 24, GL = 5, LA = 64, LR = 7, ENVOL_ = 0, POINTS_ = 1, CHANVRE_ = 2, ANNEAU_ = 3, BRISE_ = 4;
export class Arc {
  constructor(sc) {
    const g = this.g = new THREE.BufferGeometry(), n = NA * (NP + 1) * 2, ix = []; this.p = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.u = new THREE.BufferAttribute(new Float32Array(n * 4), 4); this.p.setUsage(THREE.DynamicDrawUsage); this.u.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.p); g.setAttribute('aU', this.u); for (let l = 0; l < NA; l++) for (let i = 0; i < NP; i++) { const a = (l * (NP + 1) + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    const U = this.U = { uT: { value: 0 }, uR: { value: 0 }, uK: { value: 1 }, uN: uni.nuit }, mat = (f, k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, depthFunc: f, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U, uA: { value: k } }, vertexShader: 'attribute vec4 aU; varying vec4 vU; void main(){ vU = aU; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      // vU : le long de 0 à 1, travers, longueur parcourue en épaisseurs de trait, sorte de trait ; chacun est ourlé d'une ombre légère qui le détache du marbre et de l'herbe
      fragmentShader: `varying vec4 vU; uniform float uT, uR, uK, uA, uN; void main(){ float s = vU.x, y = vU.y*${GL.toFixed(1)}, e = abs(y), d = vU.z, n = floor(vU.w+.5), w = max(fwidth(y), 1e-3), a, o, l; vec3 c;
 if (n < .5) { l = 1.-.42*s; float ne = smoothstep(0.,.05,s)*(1.-smoothstep(.62,1.,s)), g = 1.-smoothstep(0.,.13,abs(s+.15-fract(uT*.5)*1.4)); a = (1.-smoothstep(l-w*.5,l+w*.8,e))*ne*(.66+.34*g)*uK; o = (1.-smoothstep(l,l+2.4,e))*ne*.26*uK; c = mix(vec3(.99,.96,.87), vec3(1.,.36,.24), uR); }
 else if (n < 1.5) { float r = length(vec2((fract(d/9.)-.5)*9., y)); a = (1.-smoothstep(1.-w*.4,1.+w,r))*.62; o = (1.-smoothstep(1.,2.8,r))*.20; c = vec3(.96,.93,.84); }
 else if (n < 2.5) { a = 1.-smoothstep(1.-w*.5,1.+w*.8,e); o = (1.-smoothstep(1.,3.4,e))*.34; float t = .5+.5*sin(d*1.7+y*1.5); c = mix(vec3(.50,.37,.22), vec3(.90,.80,.61), t*.75+.25*(1.-e)); }
 else if (n > 3.5) { float h = fract(uT*.6+(vU.w-4.)*2.5)*1.9, q = h-s; l = mix(1.,.45,s); a = (1.-smoothstep(l-w*.5,l+w*.8,e))*(1.-smoothstep(.65,1.,s))*(.60+.40*step(0.,q)*exp(-q*4.)); o = (1.-smoothstep(l,l+2.2,e))*a*.4; c = mix(vec3(.99,.97,.90), vec3(1.,.42,.28), uR); }
 else { a = 1.-smoothstep(1.-w*.5,1.+w*.8,e); o = (1.-smoothstep(1.,3.4,e))*.34; c = mix(vec3(.62,.43,.20), vec3(1.,.90,.68), .5+.5*sin(s*6.283+.8)); }
 a *= uA; o *= uA*(1.-a); gl_FragColor = vec4(c*(1.-.42*uN)*a+vec3(.05,.03,.015)*o, a+o); }` });
    this.m = [new THREE.Mesh(g, mat(THREE.LessEqualDepth, 1)), new THREE.Mesh(g, mat(THREE.GreaterDepth, .28))]; for (const m of this.m) { m.frustumCulled = false; m.renderOrder = 5; m.visible = false; m.userData.mobile = true; sc.add(m); } this.sc = sc; this.n = 0; this.lueur_(U);
  }
  // posé sur le terrain : un cercle fin, un peu flottant. À peu près là que le rocher tombera, sans dire où au juste
  lueur_(U) {
    const n = LA * LR + 1, g = this.gl = new THREE.BufferGeometry(), ix = []; this.pl = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.pl.setUsage(THREE.DynamicDrawUsage); const q = new Float32Array(n * 2); for (let k = 0; k < LR; k++) for (let i = 0; i < LA; i++) { const v = 1 + k * LA + i, a = i / LA * TAU, r = (k + 1) / LR; q[v * 2] = S(a) * r; q[v * 2 + 1] = C(a) * r; const j = (i + 1) % LA; if (!k) ix.push(0, v, 1 + j); else { const b = v - LA, c = 1 + (k - 1) * LA + j, d = 1 + k * LA + j; ix.push(b, v, c, c, v, d); } } g.setAttribute('position', this.pl); g.setAttribute('aQ', new THREE.BufferAttribute(q, 2)); g.setIndex(ix);
    this.lu = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -14, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U, uV: this.uV = { value: 0 } }, vertexShader: 'attribute vec2 aQ; varying vec2 vQ; void main(){ vQ = aQ; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 vQ; uniform float uT, uR, uN, uV, uK; void main(){ float r = length(vQ), a = atan(vQ.x, vQ.y), t = mod(uT, 62.8318); r += .011*sin(a*3.+t*.9)+.008*sin(a*5.-t*1.3); float w = max(fwidth(r), 1e-4), q = abs(r-.88), f = 1.-smoothstep(w*.45, w*1.6, q), o = (1.-smoothstep(w, w*4., q))*.22, v = smoothstep(.20,.88,r)*step(r,.88)*.13+step(r,.88)*.03; vec3 c = mix(vec3(.99,.96,.87), vec3(1.,.30,.18), uR); float k = max(f*.82, v*(1.+1.1*uR))*uV*uK; o *= uV*uK*(1.-k); gl_FragColor = vec4(c*(1.-.42*uN)*k+vec3(.05,.03,.015)*o, k+o); }' })); this.lu.frustumCulled = false; this.lu.renderOrder = 4; this.lu.visible = false; this.lu.userData.mobile = true; this.sc.add(this.lu);
  }
  poser(x, z, r) { const p = this.pl.array, q = this.gl.attributes.aQ.array; for (let i = 0; i < p.length / 3; i++) { const u = x + q[i * 2] * r, w = z + q[i * 2 + 1] * r; p[i * 3] = u; p[i * 3 + 1] = Math.max(.02, hauteur(u, w)) + .12; p[i * 3 + 2] = w; } this.pl.needsUpdate = true; this.vuL = true; }
  oter() { for (const m of [...this.m, this.lu]) this.sc.remove(m); }
  // f(t), t de 0 à 1 : un point du trait ; px : sa demi-épaisseur en pixels ; un : la taille d'un pixel à un mètre de l'œil ; sorte : ce qu'il montre
  ruban(f, px, oeil, un, sorte) {
    if (this.n >= NA) return; const o = this.n++ * (NP + 1) * 2, p = this.p.array, u = this.u.array, P = Array.from({ length: NP + 1 }, (_, i) => f(i / NP)); let l = 0; for (let i = 0; i <= NP; i++) { const q = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(NP, i + 1)], T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [oeil.x - q[0], oeil.y - q[1], oeil.z - q[2]], w = px * un * Math.hypot(v[0], v[1], v[2]); if (i) l += Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]) / w; let X = T[1] * v[2] - T[2] * v[1], Y = T[2] * v[0] - T[0] * v[2], Z = T[0] * v[1] - T[1] * v[0]; const k = w * GL / (Math.hypot(X, Y, Z) || 1); X *= k; Y *= k; Z *= k; for (const e of [0, 1]) { const m = o + i * 2 + e, s = e ? 1 : -1; p[m * 3] = q[0] + X * s; p[m * 3 + 1] = q[1] + Y * s; p[m * 3 + 2] = q[2] + Z * s; u[m * 4] = i / NP; u[m * 4 + 1] = s; u[m * 4 + 2] = l; u[m * 4 + 3] = sorte; } }
  }
  finir() { const n = this.n; for (const m of this.m) m.visible = n > 0; if (n) { this.g.setDrawRange(0, n * NP * 6); this.p.needsUpdate = this.u.needsUpdate = true; } this.n = 0; this.uV.value += ((this.vuL ? 1 : 0) - this.uV.value) * .25; this.lu.visible = this.uV.value > .02; this.vuL = false; }
}
const vol = (p, v, T, w = CALME) => k => { const t = k * T; return [p[0] + v[0] * t + .5 * w[0] * t * t, p[1] + v[1] * t - .5 * G_ * t * t, p[2] + v[2] * t + .5 * w[1] * t * t]; }, CALME = [0, 0];

/* ---------- la visée, au doigt ---------- */
const IVOIRE_ = [.97, .94, .85], MORT = 24, LENT_ = .32;
export const Visee = {
  /* ----- choisir une catapulte ----- */
  // la machine sous le doigt : plus elle est grande à l'écran, plus on la prend facilement
  cataSous(px, py, souris) {
    const k = document.documentElement.classList.contains('tel') ? 1.29 : 1; let r = null, m = 1; for (const a of this.jeu.catas()) { const y = a.engin.position.y, e = this.ecran(a.x, y + 1.0 * a.eE, a.z), h = e && this.ecran(a.x, y + 3.2 * a.eE, a.z); if (!e || !h) continue; const t = Math.max((souris ? 20 : 30) * k, Math.abs(e[1] - h[1]) * 1.15), d = Math.hypot(e[0] - px, e[1] - py) / t; if (d < m) { m = d; r = a; } } return r;
  },
  prendreCata(p) { if (this.pose || this.trace_ || this.vise || this.viseOeil || this.pave_ || this.brosse_ || this.pilon_ || p.b) return null; const c = this.cataSous(p.x, p.y, p.souris); return c && p.moi && p.moi !== c.bat && this.sel.has(p.moi) ? null : c; },
  toucherCatas(px, py, souris) {
    let c = this.cataSous(px, py, souris), m = this.mienSous(px, py, 26, 20); if (m?.T.cata) { c = m.membres[0]?.engin ? m.membres[0] : null; m = null; } else if (c?.bat && m) c = null; if (c?.bat && [...this.sel].some(b => b.T.soutien)) return false; /* des réparateurs sont choisis : le doigt la leur désigne */ if (c && !(m && this.sel.size)) { this.choisirCata(c, px, py); return true; } if (!this.cata_ || this.cata_[0].bat) return false; const [x, z] = this.sol(px, py), q = !m && this.batiSous(px, py); this.lacherCata(); if (m || q && !q.trace && !(q.genre === 'fort' && this.jeu.ecartFort(q, x, z) > 1)) return false;
    this.dirait('fronde', 'Pose le doigt sur la catapulte, tire son bras en arrière, puis lâche.'); return true; // un simple toucher ne tire pas, il repose la catapulte
  },
  // deux touches rapides : toutes les catapultes de l'écran, et toujours celles du même fort ; toucher encore une tour : sa fiche
  choisirCata(c, px, py) {
    const V = this.cata_, n = performance.now(), D = this.toucheC_, deux = this.deuxFois ? this.deuxFois('cata', px, py) : D && n - D[0] < 420 && Math.hypot(px - D[1], py - D[2]) < 34; this.toucheC_ = [n, px, py]; if (deux) { const j = this.jeu, L = j.catas().filter(a => { if (!a.bat !== !c.bat) return false; if (a === c || c.fo_ && a.fo_ === c.fo_) return true; const e = this.ecran(a.x, a.engin.position.y + a.eE, a.z); return e && e[0] > 0 && e[0] < this.W && e[1] > 0 && e[1] < this.H; }); if (L.length > 1) { this.prendreCatas([c, ...L.filter(a => a !== c)]); return this.dirait('salve', 'Toutes ensemble ! Leurs rochers tombent autour du même point, mais il faudra toutes les retendre.'); } }
    if (V?.includes(c) && !c.bat) { this.lacherCata(); if (c.genre) this.ouvrirBati(c); return; } this.prendreCatas([c]);
  },
  prendreCatas(L) { if (!L.length) return; if (L[0].bat) { this.choisir(L.map(a => a.bat), true); this.cata_ = L; } else { if (this.sel.size) this.choisir([]); this.cata_ = L; } this.son.jouer('baliste', L[0].x, L[0].z); navigator.vibrate?.(10); this.gardeT_ = -99; if (L[0].bat && !this.dits?.cataR) return this.dirait('cataR', 'Tire son bras en arrière, puis lâche : elle lance. Pose longtemps le doigt au sol : ses servants descendent et la poussent jusque-là.'); if (!this.dits?.cata) this.dirait('cata', 'Empoigne le bras et tire-le en arrière, à l’opposé de ta cible. Plus il se couche, plus le rocher va loin. Lâche ! Il n’épargne pas les tiens.'); else this.dirait('syracuse', 'Homère n’a jamais vu de catapulte : la première est née à Syracuse, en 399 avant J.-C.'); },
  lacherCata() { this.cata_ = null; },
  /* ----- viser : on tire le bras ----- */
  // la course du doigt pour la portée entière, toujours la même : un même geste donne un même tir
  course_() { return borne(this.H * .24, 96, 210); },
  // le geste, à l'écran, qui enverrait la pierre de `a` en (x, z) : [départ, arrivée] ; Athéna le montre
  gesteTir_(a, x, z) { const y = a.y + a.hE, e = this.ecran(a.x, y, a.z), f = this.ecran(x, y, z); if (!e || !f) return null; const d = H_(x - a.x, z - a.z); let u = 0, v = 1; for (let i = 0; i < 14; i++) { const k = (u + v) / 2; jet_(k) < d ? u = k : v = k; } const l = Math.hypot(f[0] - e[0], f[1] - e[1]) || 1, m = MORT + v * (this.course_() - MORT); return [[e[0], e[1]], [e[0] - (f[0] - e[0]) / l * m, e[1] - (f[1] - e[1]) / l * m]]; },
  // le point visé par l'écran, à la hauteur y
  surPlan_(px, py, y) { const C = this.camera, a = new THREE.Vector3(px / this.W * 2 - 1, 1 - py / this.H * 2, .5).unproject(C).sub(C.position).normalize(), k = a.y < -.02 ? (y - C.position.y) / a.y : 0; return k > 0 && k < 900 ? [C.position.x + a.x * k, C.position.z + a.z * k] : null; },
  debutTir(p) {
    if (p.cata && !this.cata_?.includes(p.cata)) this.prendreCatas([p.cata]); const j = this.jeu, V = j.catas(), L = (this.cata_ || []).filter(a => V.includes(a)); this.mode = null; if (!L.length) { this.cata_ = null; this.mode = 'glisse'; return; } if (!L[0].bat && this.sel.size) this.choisir([]); this.lacher(); for (const a of L) if (a.bat && (a.v > .05 || a.bat.route.length)) a.bat.aller(a.x, a.z); /* elle roulait : on l'arrête pour viser */
    // pas encore prête : on vise quand même, elle tirera dès que ses servants auront fini
    if (L.some(a => a.but)) j.cesserCata(L.map(cle).join(' ')); const a = L.includes(p.cata) ? p.cata : L.reduce((m, q) => q.ch > m.ch ? q : m); this.mode = 'tir'; this.tir_ = { L, a, prise: !!p.cata, n: performance.now(), tenu: 0, d0: [p.x0, p.y0], e: [p.x, p.y], k: 0, non: true, nous: false, rouge: 0, cran: 0, lent: LENT_, ph: R() * TAU }; navigator.vibrate?.(14); this.son.jouer('touche'); if (!j.gb && !this.amis && (j.lent ?? 1) === 1) { j.lent = LENT_; this.lentC_ = LENT_; } this.suiteTir(p.x, p.y);
  },
  suiteTir(px, py) { const t = this.tir_; if (!t) return; t.e = [px, py]; this.pointerTir_(t); },
  // du doigt au tir : à l'opposé de la main, d'autant plus loin que la corde est tendue
  pointerTir_(t) {
    const a = t.a, y = a.y + a.hE, dx = t.e[0] - t.d0[0], dy = t.e[1] - t.d0[1], m = Math.hypot(dx, dy), k = borne((m - MORT) / (this.course_() - MORT), 0, 1); t.non = m < MORT; t.k = t.non ? 0 : k; for (const q of t.L) { q.pointe = true; q.tend = t.k; } if (t.non) return;
    const c = Math.floor(k * 14); if (c !== t.cran) { if (c > t.cran) { this.son.jouer('pose', a.x, a.z); navigator.vibrate?.(4); } t.cran = c; } let e = this.ecran(a.x, y, a.z); const l = 36, ux = dx / m, uy = dy / m; let A = e && this.surPlan_(e[0], e[1], y), B = A && this.surPlan_(e[0] - ux * l, e[1] - uy * l, y); if (!B) { e = [this.W / 2, this.H * .6]; A = this.surPlan_(...e, y); B = this.surPlan_(e[0] - ux * l, e[1] - uy * l, y); } if (!A || !B) return;
    // la main tremble quand elle tient trop longtemps
    const f = borne((t.tenu - 3.4) / 3.5, 0, 1), n = t.tenu, cap = Math.atan2(B[0] - A[0], B[1] - A[1]) + f * .055 * (S(n * 5.1) + .6 * S(n * 8.3 + 1)), d = borne(jet_(k) * (1 + f * .05 * (S(n * 6.2 + 2) + .5 * S(n * 9.7))), PRES + 1, PORTEE); t.cap = cap; t.d = d; t.x = a.x + S(cap) * d; t.z = a.z + C(cap) * d; t.vent = vent.ecart(VENT_ROC, 1.05 + d / 50); for (const q of t.L) q.vise = Math.atan2(t.x - q.x, t.z - q.z);
  },
  finTir() {
    const t = this.tir_, j = this.jeu; this.oterTir(); if (!t || t.non || t.x === undefined) { if (t) this.son.jouer('non'); return; } const V = j.catas(), L = t.L.filter(a => V.includes(a)), n = L.length && j.tirerCata(L.map(cle).join(' '), Math.round(t.x * 10) / 10, Math.round(t.z * 10) / 10, L.length > 1 ? 5 : 2); if (!n) return this.son.jouer('non');
    this.son.jouer('ordre'); navigator.vibrate?.(20); const n1 = this.nTirs_ = (this.nTirs_ || 0) + 1, air = H_(...t.vent) > 1.2;
    // un conseil à la fois, le plus utile d'abord
    for (const [k, si, mot] of [['charge', L.every(a => a.ch < 1), 'Ses cordes sont des tendons tordus : tes servants finissent de les retendre, et le rocher part aussitôt.'], ['vent', air, 'Regarde les drapeaux : le vent emporte le rocher du côté où ils flottent. Vise un peu contre lui.'], ['trace', n1 > 1, 'Les points clairs gardent ton dernier tir : corrige le suivant.'], ['ida', air && n1 > 3, 'Dans l’Iliade, je lève du mont Ida un vent qui jette la poussière sur les nefs des Grecs. Apprends à lire le mien.']]) if (si && !this.dits?.[k]) return this.dirait(k, mot);
  },
  oterTir() { const t = this.tir_; if (t) for (const a of t.L) { a.pointe = false; a.tend = 0; } this.tir_ = null; if (this.lentC_) { if (this.jeu.lent === this.lentC_) this.jeu.lent = 1; this.lentC_ = 0; } },
  // le temps ralentit d'abord, puis il reprend sa course : on ne vise pas éternellement
  majTir() {
    const t = this.tir_, j = this.jeu; if (this.cata_) { const V = j.catas(); this.cata_ = this.cata_.filter(a => V.includes(a)); if (!this.cata_.length) this.cata_ = null; } for (const a of j.catas()) a.prise_ = !!this.cata_?.includes(a); { const loin = this.cam.d > 92; if (loin !== this.loinC_ || !((this.nC_ = (this.nC_ || 0) + 1) % 40)) { this.loinC_ = loin; for (const a of j.catas()) a.treuil.visible = !loin; } } if (this.cata_ && j.t - (this.gardeT_ ?? -99) > 12) { this.gardeT_ = j.t; j.garderCata(this.cata_.map(cle).join(' ')); } if (!t) return; if (this.mode !== 'tir') return this.oterTir(); { const V = j.catas(); t.L = t.L.filter(a => V.includes(a)); if (!t.L.includes(t.a)) return this.oterTir(); }
    const n = performance.now(), dt = Math.min(.1, (n - t.n) / 1000); t.n = n; t.tenu += dt; t.lent = mel(LENT_, 1, doux(t.tenu, 3, 5.5)); if (this.lentC_ && j.lent === this.lentC_) j.lent = this.lentC_ = t.lent; this.pointerTir_(t);
    // rouge : des hommes à nous sont dans les parages, là où le vent le pousse. À peu près : c'est à l'œil de juger
    if (n - (t.tn || 0) > 90) { t.tn = n; let c = false; if (!t.non && t.x !== undefined) { const u = S(t.cap), w = C(t.cap); for (const [s, R_] of [[0, ECRASE + 3.4], [8, 4.2]]) j.autour(t.x + t.vent[0] + u * s, t.z + t.vent[1] + w * s, R_, q => { if (q.camp && q.etat !== 'mort') c = true; }); } if (c && !t.nous) navigator.vibrate?.(26); t.nous = c; } t.rouge += ((t.nous ? 1 : 0) - t.rouge) * Math.min(1, dt * 12);
  },
  /* ----- ce qu'on voit au sol et dans le ciel ----- */
  zonesTir(Z) {
    const j = this.jeu, n = performance.now(), A = this.arcC_?.sc === j.sc ? this.arcC_ : this.arcC_ = new Arc(j.sc); this.majTir(); A.U.uT.value = n / 1000 % 1000; const t = this.tir_, o = this.camera.position, un = 2 * Math.tan(this.camera.fov * Math.PI / 360) / this.H, px = (x, y, z) => un * Math.hypot(o.x - x, o.y - y, o.z - z);
    if (this.cata_) {
      const c = t ? t.a : this.cata_[0]; Z.cercle(c.x, c.z, PORTEE, px(c.x, c.y, c.z) * 1.7, IVOIRE_, t ? .50 : .34, .05); for (const a of this.cata_) this.cercleC_(Z, a, px);
      // le tir d'avant, en points à peine posés, jusqu'à l'endroit où il est tombé
      const q = c.trace; if (q && j.t - q.t > q.T) { A.ruban(vol(q.p, q.v, q.T, q.w), .95, o, un, POINTS_); Z.cercle(q.x, q.z, ECRASE * .8, px(q.x, 0, q.z) * 1.6, IVOIRE_, .55, .05); }
      for (const a of this.cata_) if (a.but && !a.but.seul && !t) Z.cercle(a.but.x, a.but.z, ECRASE, px(a.but.x, 0, a.but.z) * 1.9, IVOIRE_, .85, .05, 1.5); // l'ordre donné, en attendant que le rocher parte
    }
    if (t) { A.U.uR.value = t.rouge; const v = t.a.ch >= 1 ? 1 : .60; A.U.uK.value += (v - A.U.uK.value) * .2; } if (t && !t.non && t.x !== undefined) {
      for (const a of t.L.slice(0, 8)) { const p = j.boucheC(a, Math.atan2(t.x - a.x, t.z - a.z)), d = Math.hypot(t.x - p[0], t.z - p[2]); if (t.L.length > 1 && (d < PRES || d > PORTEE + 1)) continue; const [T, vy] = envol(p[1], hauteur(t.x, t.z), d); A.ruban(vol(p, [(t.x - p[0]) / T, vy, (t.z - p[2]) / T], T * .86), 1.15, o, un, ENVOL_); }
      const n1 = t.L.length > 1, m = t.tenu, g = n1 ? 3 : 2.4, cx = t.x + g * S(m * 1.1 + t.ph), cz = t.z + g * C(m * .83 + t.ph * 1.7), r = ECRASE + (n1 ? 6.4 : 3.0); A.poser(cx, cz, r); this.brise_(A, cx, cz, r * .88, t.vent, o, un); // à peu près : le cercle dérive, le vrai point est quelque part dedans, avant que le vent ne s'en mêle
    }
    if (t) this.brins_(A, t, o, un); A.finir();
  },
  // le vent sur la cible : des filets très fins s'échappent du cercle, du côté où il pousse. Leurs pointes dessinent le cercle tel que le vent le déplace : c'est là que le rocher ira
  brise_(A, x, z, r, v, o, un) {
    const l = H_(v[0], v[1]); if (l < .4) return; const dx = v[0] / l, dz = v[1] / l, n = performance.now() / 1000; for (let i = 0; i < 7; i++) { const u = (i - 3) * .27 * r, a = Math.sqrt(r * r - u * u), d = (i * .618) % 1; A.ruban(k => { const s = a + l * k, q = u + .14 * k * S(k * 4 + i * 2.1 - n * 2.3), X = x + dx * s - dz * q, Z = z + dz * s + dx * q; return [X, Math.max(0, hauteur(X, Z)) + .2 + .5 * k, Z]; }, 1.6, o, un, BRISE_ + d * .4); }
  },
  // autour de la machine choisie : un cercle aussi fin que ceux des troupes, pâle tant que ses servants travaillent
  cercleC_(Z, a, px) {
    const y = a.bat ? a.y + .14 : a.engin.position.y + .12, on = a.lt > .9 && a.ch >= 1, k = a.vuC_ = borne((a.vuC_ ?? (on ? 1 : 0)) + (on ? .07 : -.2), 0, 1); Z.cercle(a.x, a.z, 3.1 * a.eE * (1 + .10 * (1 - doux(k))), px(a.x, y, a.z) * 1.9, IVOIRE_, .30 + .60 * k, .05, 0, y);
  },
  // de la cuiller au doigt : deux brins de chanvre noués à un anneau. Ils pendent, puis se tendent, et le bras suit la main
  brins_(A, t, o, un) {
    const a = t.a, e = a.eE, g = a.engin, r = g.rotation.y, s = S(r), c = C(r), an = a.bras.rotation.x, L = LONG - .12, Y = g.position.y + (AXE + L * C(an)) * e, z = (RECUL + L * S(an)) * e, y = Y - .3 * e, m = this.ecran(a.x, a.y + a.hE, a.z), D = t.prise || !m || m[0] < 0 || m[0] > this.W || m[1] < 0 || m[1] > this.H ? t.e : [m[0] + t.e[0] - t.d0[0], m[1] + t.e[1] - t.d0[1]], Q = this.surPlan_(...D, y); if (!Q) return;
    const F = [Q[0], y, Q[1]], pr = .3, vers = P => [mel(P[0], o.x, pr), mel(P[1], o.y, pr), mel(P[2], o.z, pr)], l = Math.hypot(F[0] - g.position.x, F[2] - g.position.z), mou = (t.non ? 1 : 1 - doux(t.k, 0, .35)) * Math.min(1.1, .16 * l), M = this.camera.matrixWorld.elements, f = vers(F), R0 = 7.5 * un * Math.hypot(o.x - f[0], o.y - f[1], o.z - f[2]); // devant tout le reste : on glisse les points vers l'œil, ils ne bougent pas à l'écran
    for (const i of [-1, 1]) { const x = i * .42 * e, P = [g.position.x + c * x + s * z, Y, g.position.z - s * x + c * z]; A.ruban(k => vers([mel(P[0], F[0], k), mel(P[1], F[1], k) - mou * 4 * k * (1 - k), mel(P[2], F[2], k)]), 1.25, o, un, CHANVRE_); }
    A.ruban(k => { const u = k * TAU, p = S(u) * R0, q = C(u) * R0; return [f[0] + M[0] * p + M[4] * q, f[1] + M[1] * p + M[5] * q, f[2] + M[2] * p + M[6] * q]; }, 1.3, o, un, ANNEAU_);
  },
  ligneCata(j, b, ligne) { const L = b.pret ? j.catas().filter(a => a === b || a.fo_ === b) : []; return L.length ? ligne('roc', L.length > 1 ? 'Prendre les catapultes' : 'Viser avec la catapulte', L.length > 1 ? 'Toutes ensemble : tire leur bras en arrière, puis lâche' : 'Tire son bras en arrière, puis lâche', null, 'catas', '') : ''; },
  agirCata(b) { const L = this.jeu.catas().filter(a => a === b || a.fo_ === b); this.fermerMenu(); this.prendreCatas(L); },
};
