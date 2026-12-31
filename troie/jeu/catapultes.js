// Les catapultes : une par tour de fort, d'autres sur les remparts ou seules. Elles chargent lentement, tirent mal toutes seules, et bien mieux quand le doigt leur montre où frapper.
// La visée : on glisse depuis la catapulte comme pour une flèche de marche. Le temps ralentit, le cercle se resserre tant que le doigt tient ; on lâche, le rocher part. Il écrase tout ce qui s'y trouve, les nôtres aussi.
import * as THREE from '../lib/three.module.min.js';
import { Bati, maille, PLANS, aspis, BOIS, BOISC, BRONZE, OR, CALC, CALC2, BLEU, ROUGE } from './bati.js';
import { hauteur, bloque, aLEau, profond, large } from './monde.js';
import { uni } from './nature.js';

const S = Math.sin, C = Math.cos, R = Math.random, TAU = 6.28319, mel = (a, b, t) => a + (b - a) * t, borne = (v, a, b) => v < a ? a : v > b ? b : v, doux = (t, a = 0, b = 1) => { t = borne((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const CORDE = [.47, .35, .19], CUIR = [.30, .14, .065];
export const PORTEE = 80, PRES = 12; // du plus loin au plus près
export const PONT_C = 1.36; // hauteur du plateau de bois au-dessus de la tour : la machine tourne par-dessus les merlons
const ECRASE = 4.8, ECRASE_AUTO = 4.0, FORCE = 330, FORCE_AUTO = 190, CHARGE = 12, CHARGE_AUTO = 17, G_ = 15, AXE = .62, RECUL = .50, LONG = 2.5, ARME = -1.42, REPOS = -.10;

/* ---------- la machine ---------- */
// l'avant est vers +z ; tout tient dans un cercle de 2,2 pour tourner sans toucher les créneaux
PLANS.e_catapulte = () => {
  const B = new Bati(); B.fut(0, 0, 0, 1.36, 1.36, .10, BOIS, 1, 22).fut(0, .03, 0, 1.40, 1.40, .05, BRONZE, 3, 22, false).fut(0, .10, 0, 1.20, 1.14, .10, BOISC, 1, 22);
  for (const s of [-1, 1]) {
    B.boite(s * .74, .20, -.05, .26, .34, 3.78, BOIS, 1); for (const z of [-1.90, 1.80]) B.boite(s * .74, .18, z, .32, .39, .14, BRONZE, 3); for (const z of [-.95, 1.42]) B.boite(s * .74, .19, z, .30, .37, .10, BRONZE, 3); // longerons ferrés
    B.repere(s * .74, .52, 1.06, 0, -.10).boite(0, 0, 0, .26, 1.98, .34, BOIS, 1).boite(0, 1.62, 0, .31, .12, .39, BRONZE, 3).fin(); // montants
    B.repere(s * .74, .50, 1.80, 0, -.47).boite(0, 0, 0, .17, 1.86, .17, BOISC, 1).fin().repere(s * .74, .50, -.36, 0, .74).boite(0, 0, 0, .15, 1.72, .15, BOISC, 1).fin(); // jambes de force
    B.repere(s * .87, AXE, RECUL, 0, 0, -s * Math.PI / 2).fut(0, 0, 0, .36, .33, .13, BRONZE, 3, 16).fut(0, .13, 0, .20, .16, .06, BRONZE, 3, 12).fin().repere(s * 1.04, AXE, RECUL, 0, .5).boite(0, -.34, 0, .06, .68, .09, [.30, .27, .25], 3).fin(); // barillets de bronze et leur levier
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, y = S(a), z = C(a); const L = Math.hypot(.54, .10), u = Math.atan2(.10, .54); B.repere(s * .07, AXE + y * .11, RECUL + z * .11, 0, 0, -s * Math.PI / 2).repere(0, 0, 0, 0, z * u, 0).repere(0, 0, 0, 0, 0, s * y * u).fut(0, 0, 0, .062, .075, L, k % 2 ? CORDE : [.38, .28, .15], 3, 6, false).fin().fin().fin(); } // le faisceau de tendons tordus, serré au milieu
    B.boite(s * .74, .54, -1.58, .20, .42, .36, BOIS, 1);
  }
  for (const [z, h] of [[-1.80, .24], [-.62, .18], [1.62, .26]]) B.boite(0, .24, z, 1.40, h, .24, BOISC, 1);
  B.boite(0, 2.24, .87, 1.94, .30, .36, BOIS, 1); for (const s of [-1, 1]) B.boite(s * .93, 2.22, .87, .12, .34, .40, BRONZE, 3);
  B.repere(-.52, 2.36, .60, 0, 0, -Math.PI / 2).fut(0, 0, 0, .22, .22, 1.04, CUIR, 3, 12); for (const k of [.10, .36, .62, .88]) B.fut(0, k, 0, .238, .238, .06, CORDE, 3, 12, false); B.fin(); // le coussin que frappe le bras
  aspis(B, 0, 2.42, 1.10, 0, .44, BLEU, 0); return B;
};
// le bras, dressé : l'essieu à l'origine, la cuiller en haut
PLANS.e_bras = () => {
  const B = new Bati(); B.boite(0, -.30, 0, .26, 1.30, .30, BOISC, 1, .90).boite(0, .98, 0, .225, 1.36, .25, BOISC, 1, .74); for (const y of [.18, .74, 1.22, 1.68, 2.06]) B.boite(0, y, 0, .30 - y * .045, .13, .33 - y * .045, y > 2 ? BRONZE : CORDE, 3);
  B.repere(0, LONG, -.10, 0, Math.PI / 2).fut(0, 0, 0, .15, .40, .20, BRONZE, 3, 14).fut(0, .18, 0, .40, .44, .12, BRONZE, 3, 14, false).fut(0, .28, 0, .455, .455, .04, OR, 3, 14, false).fin(); return B;
};
PLANS.e_roc = () => { const B = new Bati(); for (const [y, a, b, h] of [[-.40, .20, .36, .20], [-.20, .36, .41, .20], [0, .41, .34, .22], [.22, .34, .14, .16]]) B.fut(0, y, 0, a, b, h, [.43, .39, .31], 3, 7, true, true); return B; };
// le treuil, sur son axe : un tambour, une bobine, et de chaque côté deux barres en croix
PLANS.e_treuil = () => { const B = new Bati(); B.repere(-1.02, 0, 0, 0, 0, -Math.PI / 2).fut(0, 0, 0, .10, .10, 2.04, BOISC, 1, 10).fut(0, .80, 0, .15, .15, .44, CORDE, 3, 10).fin(); for (const s of [-1, 1]) { B.repere(s * .98, 0, 0, 0, 0, -s * Math.PI / 2).fut(0, -.06, 0, .16, .16, .12, BRONZE, 3, 12).fin(); for (const a of [0, Math.PI / 2]) B.repere(s * .98, 0, 0, 0, a + s * .3).boite(0, -.52, 0, .07, 1.04, .07, BOIS, 1).fin(); } return B; };
PLANS.e_corde = () => { const B = new Bati(); B.fut(0, 0, 0, .030, .030, 1, CORDE, 3, 6, false); return B; };
// le plateau de bois qui porte la machine, et sa réserve de rochers dans les angles
export const plateauC = (B, h, w) => {
  B.fut(0, h, 0, w * .40, w * .355, PONT_C - .24, BOIS, 1, 16, false); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; B.repere(S(a) * w * .385, h, C(a) * w * .385, a, -.05).boite(0, 0, 0, .20, PONT_C - .20, .16, BOISC, 1).fin(); } B.fut(0, h + PONT_C - .26, 0, w * .39, w * .39, .24, BOISC, 1, 20).fut(0, h + PONT_C - .20, 0, w * .398, w * .398, .08, BRONZE, 3, 20, false);
  for (const s of [-1, 1]) for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const q = w * .385, x = s * (q - (i === 1 ? .52 : 0)), z = e * (q - (i === 2 ? .52 : 0)); B.repere(x, h + .24, z, i * 1.3 + s).fut(0, 0, 0, .19, .25, .18, CALC, 0, 7).fut(0, .18, 0, .25, .12, .16, CALC2, 0, 7).fin(); }
  return B;
};
// la tour isolée, plus grande que celle des remparts : un perron, une porte basse et des boucliers
const GRANDE = 1.35;
PLANS.tourCatapulte = () => {
  const B = new Bati(); B.joindre(PLANS.t_catapulte_p(0), 0, 0, 0, 0, GRANDE); const w = 4.6 * GRANDE; for (let i = 0; i < 3; i++) B.boite(0, -.5, w * .63 + .95 - i * .42, 3.0 - i * .3, .70 + i * .26, .9, i % 2 ? CALC : CALC2, 7);
  B.fenetre(0, .85, w * .60 + .16, 1.25, 2.3, 0, { g: 1, cadre: CALC2 }); for (let k = 1; k < 4; k++) B.repere(0, 0, 0, k * Math.PI / 2).boite(0, -.8, w * .60, 2.0, 2.1, .9, CALC2, 7, .8).fin(); for (let k = 0; k < 4; k++) { B.repere(0, 0, 0, k * Math.PI / 2); for (const s of [-1, 1]) aspis(B, s * w * .30, 5.6, w / 2 + .10, 0, .62, k % 2 ? BLEU : ROUGE, 0); B.fin(); } return B;
};

const cle = a => Math.round(a.x * 4) + '_' + Math.round(a.z * 4);
const tour_ = (de, a, m) => { let d = (a - de + Math.PI) % TAU; if (d < 0) d += TAU; return borne(d - Math.PI, -m, m); };
// l'envol : une vraie parabole, assez haute pour qu'on suive le rocher des yeux
const envol = (y0, y1, d) => { const T = 1.05 + d / 50; return [T, (y1 - y0 + .5 * G_ * T * T) / T]; };

export const Catapultes = {
  /* ----- les trouver ----- */
  catas() { const L = []; for (const b of this.batis) { if (!b.camp || !b.pret || b.mort) continue; if (b.genre === 'fort') { for (const a of b.armes || []) if (a.arme === 'catapulte') { a.fo_ = b; L.push(a); } } else if (b.arme === 'catapulte' && b.engin) L.push(b); } return L; },
  // h : hauteur du plateau au-dessus de a.y ; e : taille
  monterCata(a, h, e, x = a.x, z = a.z) {
    const m = (k, ...p) => { const q = maille(this.geos[k] ??= PLANS[k]().geo(), ...p); q.userData.mobile = true; return q; }, g = a.engin = m('e_catapulte', x, a.y + h, z, a.ry); g.scale.setScalar(e); a.hE = h; a.eE = e; a.bras = m('e_bras', 0, AXE, RECUL); a.roc = m('e_roc', 0, LONG, .30); a.bras.add(a.roc); a.roue = undefined; a.treuil = m('e_treuil', 0, .74, -1.58); a.corde = m('e_corde', 0, .80, -1.58);
    for (const q of [a.roc, a.treuil, a.corde]) q.castShadow = false; g.add(a.bras, a.treuil, a.corde); a.ch = .4 + R() * .6; a.lt = 9; a.tir = R() * 3; a.vise = a.ry; this.bougerCata_(a, 0); this.sc.add(g); return a;
  },
  armerTourC(b) { b.arme = 'catapulte'; this.monterCata(b, (5.6 + PONT_C) * GRANDE, 1.30 * GRANDE); },
  /* ----- la servir : retendre le bras, poser le rocher, pointer, tirer ----- */
  servirCata(a, dt) {
    if (!a.engin) return; const moi = a.main > this.t, vite = 1 / Math.max(.05, this.lent || 1); if (a.lt > .7) a.ch = Math.min(1, a.ch + dt / (moi ? CHARGE : CHARGE_AUTO)); this.bougerCata_(a, dt); const d = tour_(a.engin.rotation.y, a.vise, 9), v = a.pointe ? dt * Math.min(vite, 3) * 2.4 : dt * 1.15; if (a.lt > .7) a.engin.rotation.y += borne(d, -v, v);
    const o = a.but; if (o) { a.vise = Math.atan2(o.x - a.x, o.z - a.z); if (a.ch >= 1 && a.lt > .9 && Math.abs(tour_(a.engin.rotation.y, a.vise, 9)) < .05) { a.but = null; a.lt = 0; a.ch = 0; a.jet = o; this.son.jouer('catapulte', a.x, a.z); } return; }
    if (moi || a.pointe || a.ch < 1) return; if ((a.tir -= dt) > 0) return; a.tir = .7 + R() * .6; const c = this.proieCata_(a); if (c) a.but = { x: c.x + c.vx, z: c.z + c.vz, r: 5.2, seul: true };
  },
  // d'eux-mêmes, les servants visent le gros d'une troupe, devinent mal où elle va, et ne tirent jamais près des nôtres
  proieCata_(a) {
    let r = null, m = 0; for (const u of this.bats) { if (u.camp || u.cache || u.haut || u.mort || !u.membres.length) continue; const [x, z] = u.centre(), d = Math.hypot(x - a.x, z - a.z); if (d < PRES + 3 || d > 62) continue; const s = (u.membres[0].T.geant ? 14 : u.membres.length) / (26 + d); if (s > m) { let nous = false; this.autour(x, z, 9, q => { if (q.camp) nous = true; }); if (!nous) { m = s; r = u; } } }
    return r && r.membres[R() * r.membres.length | 0];
  },
  bougerCata_(a, dt) {
    const e = a.eE, g = a.engin, c = a.ch; let an, k = 1, rec = 0;
    if (a.lt < .9) { const t = a.lt += dt; k = 0; an = t < .15 ? mel(ARME, REPOS, (t / .15) ** 2) : REPOS - .20 * Math.exp(-(t - .15) * 6) * Math.abs(S((t - .15) * 17)); rec = t < .12 ? 0 : Math.exp(-(t - .12) * 7) * C((t - .12) * 26); if (a.jet && t >= .13) { const o = a.jet; a.jet = null; this.jeterRoc_(a, o); } }
    else { const n = 16, q = borne((c - .04) / .74, 0, 1) * n, f = q - Math.floor(q); k = Math.min(1, (Math.floor(q) + doux(f, .25, .85)) / n); an = mel(REPOS, ARME, k); if (k < 1 && dt && Math.floor(q) !== a.cran) { a.cran = Math.floor(q); if (a.main > this.t && a.cran % 2) this.son.jouer('pose', a.x, a.z); } } // cran après cran
    a.bras.rotation.x = an; a.treuil.rotation.x = -k * 17; const p = a.lt >= .9 ? doux(c, .84, .94) : a.jet ? 1 : 0; a.roc.visible = p > .02; a.roc.scale.setScalar(Math.max(.02, p * 1.16)); const L = 2.06, y = AXE + L * C(an), z = RECUL + L * S(an), dy = y - .80, dz = z + 1.58, l = Math.hypot(dy, dz); a.corde.visible = a.treuil.visible && a.lt > .9 && l > .1; a.corde.scale.set(1, l, 1); a.corde.rotation.x = Math.atan2(dz, dy);
    const s = S(g.rotation.y), o = C(g.rotation.y), w = -rec * .20 * e; g.position.set(a.x + s * w, a.y + a.hE + Math.max(0, rec) * .05 * e, a.z + o * w);
  },
  boucheC(a, cap = a.engin.rotation.y) { const e = a.eE; return [a.x + S(cap) * .3 * e, a.y + a.hE + (AXE + LONG) * e, a.z + C(cap) * .3 * e]; },
  /* ----- le rocher ----- */
  jeterRoc_(a, o) {
    const q = R() * TAU, l = Math.sqrt(R()) * o.r, bx = o.x + S(q) * l, bz = o.z + C(q) * l, p0 = this.boucheC(a), y1 = hauteur(bx, bz), d = Math.hypot(bx - p0[0], bz - p0[2]), [T, vy] = envol(p0[1], y1, d), seul = !!o.seul;
    this.son.jouer('lourd', a.x, a.z); for (let i = 0; i < 4; i++) this.fx.poussiere(p0[0], a.y + a.hE + .3, p0[2], (R() - .5) * 3, (R() - .5) * 3, .5); if (!seul) this.secousse = Math.max(this.secousse, .10);
    const p = { roc: true, t: R() * 9, pos: p0.slice(), v: [(bx - p0[0]) / T, vy, (bz - p0[2]) / T], gros: 1.30 * a.eE, R: seul ? ECRASE_AUTO : ECRASE, D: seul ? FORCE_AUTO : FORCE, seul, T, age: 0, bonds: 0, vus: new Set(), but: [bx, bz], mene: dt => this.menerRoc_(p, dt) }; const L = this.projectiles ??= []; L.push(p); const vieux = L.filter(q => q.roc && q.dort); if (vieux.length > 9) vieux[0].dort = Math.max(vieux[0].dort, 7);
  },
  // il vole, frappe, rebondit, puis roule droit devant lui jusqu'à s'arrêter
  menerRoc_(p, dt) {
    const v = p.v, q = p.pos, r = .44 * p.gros; p.age += dt; if (p.dort) { p.dort += dt; if (p.dort > 9) q[1] -= dt * .5; return p.dort < 12; }
    if (!p.roule) { v[1] -= G_ * dt; q[0] += v[0] * dt; q[1] += v[1] * dt; q[2] += v[2] * dt; p.t += dt * (p.bonds ? 1.6 : .8); if (!p.bonds && (p.tr = (p.tr || 0) + dt) > .035) { p.tr = 0; this.fx.un(q[0] + (R() - .5) * .5, q[1] + (R() - .5) * .5, q[2] + (R() - .5) * .5, v[0] * .06, v[1] * .06, v[2] * .06, .55 + R() * .35, 0, .42, .10, .66, .58, .46, .40); } if (p.bonds) this.faucher_(p, r); const h = hauteur(q[0], q[2]); if (q[1] > h + r * .7) return p.age < 20; return this.toucherTerre_(p, h, r); }
    const vit = Math.hypot(v[0], v[2]), e = .8, gx = (hauteur(q[0] + e, q[2]) - hauteur(q[0] - e, q[2])) / (2 * e), gz = (hauteur(q[0], q[2] + e) - hauteur(q[0], q[2] - e)) / (2 * e), f = Math.max(0, 1 - dt * (.55 + 2.4 / Math.max(.6, vit))); v[0] = v[0] * f - borne(gx, -.6, .6) * 7 * dt; v[2] = v[2] * f - borne(gz, -.6, .6) * 7 * dt; const x = q[0] + v[0] * dt, z = q[2] + v[2] * dt;
    if (this.murRoc_(p, x, z)) return p.age < 40; q[0] = x; q[2] = z; const h = hauteur(x, z); q[1] = h + r * .86; p.t += dt * vit / (r * 5); if (this.noyerRoc_(p, h)) return false; this.faucher_(p, r); if (R() < dt * vit * 1.4) this.fx.poussiere(x, h, z, v[0], v[2], .55); if (vit < .8 || p.age > 16) p.dort = .01; return true;
  },
  noyerRoc_(p, h) { const [x, , z] = p.pos; if (!(aLEau(x, z) || profond(x, z) || large(x, z) > 3 || h < -.3)) return false; this.fx.gerbe(x, z, 1.6); this.son.jouer('plouf', x, z); return true; },
  toucherTerre_(p, h, r) {
    const v = p.v, [x, , z] = p.pos, vit = Math.hypot(v[0], v[2]); p.pos[1] = h + r * .72; if (this.noyerRoc_(p, h)) return false; const n = p.bonds++;
    if (!n) { p.chu = true; const b = bloque(x, z) && this.batiA_(x, z); this.fx.boum(x, h, z, p.seul ? 22 : 34); this.son.jouer('chute', x, z); this.secousse = Math.max(this.secousse, p.seul ? .16 : .34); this.ecraser_(p, x, z); if (b) { this.heurterBati_(b, p, p.D * 1.5); if (b.genre !== 'palissade') { this.son.jouer('pierre', x, z); for (let i = 0; i < 6; i++) this.fx.poussiere(x + (R() - .5) * 3, h + R() * 2, z + (R() - .5) * 3, 0, 0, 1); return false; } } }
    else { this.fx.poussiere(x, h, z, v[0], v[2], 1); if (n < 3) this.son.jouer('pierre', x, z); }
    v[1] = Math.abs(v[1]) * (n ? .26 : .30); const k = n ? .72 : .46; v[0] *= k; v[2] *= k; if (v[1] < 1.3) { p.roule = true; v[1] = 0; } void vit; return true;
  },
  batiA_(x, z) { let r = null, m = 1e9; for (const b of this.batis) { if (b.mort || b.genre === 'route' || b.genre === 'place' || b.genre === 'champ') continue; const d = b.genre === 'fort' ? Math.max(0, this.ecartFort(b, x, z)) - .5 : b.trace ? Math.hypot(b.x - x, b.z - z) - 3.4 : Math.hypot(b.x - x, b.z - z) - b.r; if (d < 1.6 && d < m) { m = d; r = b; } } return r; },
  // nos propres murs souffrent aussi, mais on n'alerte pas le joueur de sa propre maladresse
  heurterBati_(b, p, d) { const [x, y, z] = p.pos, T = this.alT; if (b.camp) { this.alT = this.t; d *= .6; } this.frapperBati(b, d, { x, y, z, cap: Math.atan2(p.v[0], p.v[2]), T: {} }); if (b.camp) this.alT = T; },
  murRoc_(p, x, z) { if (!bloque(x, z)) return false; const v = p.v, vit = Math.hypot(v[0], v[2]), b = this.batiA_(x, z); if (b && vit > 3) this.heurterBati_(b, p, vit * 9); v[0] *= -.22; v[2] *= -.22; if (vit > 2) { this.son.jouer('pierre', x, z); this.fx.poussiere(x, p.pos[1], z, 0, 0, .8); } p.chocs = (p.chocs || 0) + 1; if (p.chocs > 3) p.dort = .01; return true; },
  // le choc : au milieu on n'en réchappe guère, au bord on est jeté à terre
  ecraser_(p, x, z) {
    const L = [], y = p.pos[1], F = p.R; this.autour(x, z, F, (a, q) => { if (a.etat !== 'mort' && Math.abs(a.y - y) < 4) L.push([a, Math.sqrt(q)]); }); let eux = 0, nous = 0; const cap = Math.atan2(p.v[0], p.v[2]);
    for (const [a, l] of L) { const k = l < F * .42 ? 1 : 1 - .66 * (l - F * .42) / (F * .58), n = l + .15, u = (a.x - x) / n * .8 + S(cap) * .35, w = (a.z - z) / n * .8 + C(cap) * .35; p.vus.add(a); this.frapperRoc_(p, a, p.D * k, u, w, 3.0 + 2.2 * k); if (a.etat === 'mort' || a.pv <= 0) a.camp ? nous++ : eux++; else if (a.camp && !a.bat?.civ) nous += .3; }
    p.eux = eux; if (nous > .5) { if (!p.seul && this.t - (this.amiT_ ?? -99) > 9) { if (this.amiDit) this.dire('alerte', 'Ton rocher est tombé sur les tiens !'); else this.ami({ camp: 1 }); this.amiT_ = this.t; } } else if (!p.seul && eux > 7) this.beauTir_(x, z, eux);
  },
  frapperRoc_(p, a, d, u, w, f) { const g = a.T.geant, h = a.T.hero; if (g) d *= this.gb || this.essai ? 7.5 : 4; else if (h) d *= 1.5; else if (a.T.char || a.bat?.cav) d *= 1.5; if (!g && !h && !a.bat?.cav) this.projeter(a, u, w, f); this.blesser(a, d, null, u * 3, w * 3); },
  // ceux qu'il rencontre en roulant
  faucher_(p, r) { const v = p.v, vit = Math.hypot(v[0], v[2]); if (vit < 2 || p.pos[1] > hauteur(p.pos[0], p.pos[2]) + 2.2) return; this.autour(p.pos[0], p.pos[2], r + .75, a => { if (p.vus.has(a) || a.etat === 'mort') return; p.vus.add(a); this.frapperRoc_(p, a, p.D * Math.min(.8, .16 + vit * .055), v[0] / vit, v[2] / vit, 2 + vit * .22); this.son.jouer('impact', a.x, a.z); const k = a.T.geant ? .1 : .93; v[0] *= k; v[2] *= k; }); },
  // un très beau coup : les nôtres crient de joie, et la première fois un roi de Sparte parle
  beauTir_(x, z) { this.son.jouer('hourra', x, z); for (const b of this.bats) if (b.camp && !b.civ && !b.cache && b.ordre !== 'attaquer') { const [u, v] = b.centre(); if (Math.hypot(u - x, v - z) < 70) for (const a of b.membres) if (R() < .5) a.cri = 1 + R() * 1.4; } if (!this.archi_) { this.archi_ = 1; this.dire('info', '« C’en est fini de la valeur des hommes ! » dit Archidamos, roi de Sparte, le jour où il vit un trait de catapulte.'); } },
  /* ----- les ordres du joueur ----- */
  // ids : les catapultes, par leur place ; r : le cercle où le rocher peut tomber
  tirerCata(ids, x, z, r) {
    const V = String(ids).split(' '); let n = 0; for (const a of this.catas()) { if (!V.includes(cle(a))) continue; const d = Math.hypot(a.x - x, a.z - z); if (d < PRES || d > PORTEE + 1) continue; a.but = { x, z, r: borne(r, 2, 14) }; a.main = this.t + 26; n++; } return n;
  },
  cesserCata(ids) { const V = String(ids).split(' '); for (const a of this.catas()) if (V.includes(cle(a))) a.but = null; },
};

/* ---------- l'arc d'or : le chemin du rocher dans le ciel ---------- */
const NP = 44, NA = 5, GL = 5;
class Arc {
  constructor(sc) {
    const g = this.g = new THREE.BufferGeometry(), n = NA * (NP + 1) * 2, ix = []; this.p = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.u = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.p.setUsage(THREE.DynamicDrawUsage); this.u.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.p); g.setAttribute('aU', this.u); for (let l = 0; l < NA; l++) for (let i = 0; i < NP; i++) { const a = (l * (NP + 1) + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    const U = this.U = { uT: { value: 0 }, uR: { value: 0 }, uL: { value: 1 }, uN: uni.nuit }, mat = (f, k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, depthFunc: f, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U, uA: { value: k } }, vertexShader: 'attribute vec3 aU; varying vec3 vU; void main(){ vU = aU; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      // vU : le long de 0 à 1, travers, longueur en épaisseurs de trait
      fragmentShader: `varying vec3 vU; uniform float uT, uR, uA, uN, uL; void main(){ float s = vU.x, e = abs(vU.y)*${GL.toFixed(1)}, d = s*vU.z; vec3 or1 = mix(vec3(1.,.965,.80), vec3(1.,.60,.46), uR), or2 = mix(vec3(1.,.80,.36), vec3(.98,.13,.07), uR), or3 = mix(vec3(.80,.48,.10), vec3(.52,.02,.02), uR);
 float l = .62+.55*s, fil = smoothstep(l, l*.45, e), tr = smoothstep(.30,.40, abs(fract(d*.072-uT*1.5)-.5)+.16), on = pow(.5+.5*sin(d*.05-uT*5.2), 8.), ne = smoothstep(0.,.10,s)*(1.-smoothstep(.965,1.,s)); float a = fil*(.30+.70*tr); vec3 c = mix(or2, or1, clamp(smoothstep(.7,.0,e/l)*.7+on*.5,0.,1.)); c = mix(or3, c, fil); float ha = pow(max(0.,1.-e/${GL.toFixed(1)}), 2.4); vec3 lu = or2*ha*(.16+.26*on); a *= ne; lu *= ne; c *= 1.-.45*uN; lu *= 1.-.75*uN; gl_FragColor = vec4(c*a+lu, a)*uA*uL; }` });
    this.m = [new THREE.Mesh(g, mat(THREE.LessEqualDepth, 1)), new THREE.Mesh(g, mat(THREE.GreaterDepth, .22))]; for (const m of this.m) { m.frustumCulled = false; m.renderOrder = 5; m.visible = false; m.userData.mobile = true; sc.add(m); } this.sc = sc; this.n = 0;
  }
  // de p0, à la vitesse v, pendant T ; w : demi-épaisseur du trait
  tracer(p0, v, T, w, oeil) {
    if (this.n >= NA) return; const o = this.n++ * (NP + 1) * 2, p = this.p.array, u = this.u.array, L = (Math.hypot(v[0], v[2]) * T + Math.abs(v[1]) * T * .6) / w; for (let i = 0; i <= NP; i++) { const t = i / NP * T, x = p0[0] + v[0] * t, y = p0[1] + v[1] * t - .5 * G_ * t * t, z = p0[2] + v[2] * t, dy = v[1] - G_ * t, a = [oeil.x - x, oeil.y - y, oeil.z - z]; let X = dy * a[2] - v[2] * a[1], Y = v[2] * a[0] - v[0] * a[2], Z = v[0] * a[1] - dy * a[0]; const k = w * GL / (Math.hypot(X, Y, Z) || 1); X *= k; Y *= k; Z *= k; for (const e of [0, 1]) { const j = (o + i * 2 + e) * 3, s = e ? 1 : -1; p[j] = x + X * s; p[j + 1] = y + Y * s; p[j + 2] = z + Z * s; u[j] = i / NP; u[j + 1] = s; u[j + 2] = L; } }
  }
  finir() { const n = this.n; for (const m of this.m) m.visible = n > 0; if (n) { this.g.setDrawRange(0, n * NP * 6); this.p.needsUpdate = this.u.needsUpdate = true; } this.n = 0; }
}

/* ---------- la visée, au doigt ---------- */
const OR_ = [1.0, .80, .34], ROUGE_ = [1.0, .12, .06], IVOIRE_ = [1.0, .90, .66], LARGE = 11, FIN = 3.0;
export const Visee = {
  /* ----- choisir une catapulte ----- */
  // la machine sous le doigt : plus elle est grande à l'écran, plus on la prend facilement
  cataSous(px, py, souris) {
    const k = document.documentElement.classList.contains('tel') ? 1.29 : 1; let r = null, m = 1; for (const a of this.jeu.catas()) { const y = a.engin.position.y, e = this.ecran(a.x, y + 1.0 * a.eE, a.z), h = e && this.ecran(a.x, y + 3.2 * a.eE, a.z); if (!e || !h) continue; const t = Math.max((souris ? 20 : 30) * k, Math.abs(e[1] - h[1]) * 1.15), d = Math.hypot(e[0] - px, e[1] - py) / t; if (d < m) { m = d; r = a; } } return r;
  },
  prendreCata(p) { if (this.pose || this.trace_ || this.vise || this.viseOeil || this.pave_ || this.brosse_ || this.pilon_ || p.b) return null; const c = this.cataSous(p.x, p.y, p.souris); return c && p.moi && this.sel.has(p.moi) ? null : c; },
  toucherCatas(px, py, souris) {
    const c = this.cataSous(px, py, souris), m = this.mienSous(px, py, 26, 20); if (c && !(m && this.sel.size)) { this.choisirCata(c); return true; } if (!this.cata_) return false; if (m) { this.lacherCata(); return false; }
    const [x, z] = this.sol(px, py), q = this.batiSous(px, py); if (q && !q.trace && !(q.genre === 'fort' && this.jeu.ecartFort(q, x, z) > 1) && !this.batSous(px, py, 0, 30)) { this.lacherCata(); return false; }
    this.debutTir({ x: px, y: py, x0: px, y0: py }); if (this.tir_) this.tir_.r = 7.5; this.mode = null; this.finTir(); return true; // un simple toucher : ils tirent, à peu près là
  },
  // toucher encore une catapulte du fort : les quatre ensemble ; celle d'une tour : sa fiche
  choisirCata(c) {
    const V = this.cata_; if (this.sel.size) this.choisir([]); if (V?.length === 1 && V[0] === c) { const L = c.fo_ ? this.jeu.catas().filter(a => a.fo_ === c.fo_) : []; if (L.length > 1) { this.cata_ = L; this.son.jouer('ordre'); return this.dirait('salve', 'Toutes ensemble ! Elles tireront l’une après l’autre, dans un cercle plus large.'); } this.lacherCata(); if (c.genre) this.ouvrirBati(c); return; }
    if (V?.includes(c) && V.length > 1) return this.lacherCata(); this.prendreCatas([c]);
  },
  prendreCatas(L) { if (!L.length) return; if (this.sel.size) this.choisir([]); this.cata_ = L; this.son.jouer('baliste', L[0].x, L[0].z); navigator.vibrate?.(10); if (!this.dits?.cata) this.dirait('cata', 'Glisse depuis la catapulte jusqu’à l’endroit à écraser. Tiens : le cercle se resserre. Lâche : le rocher part. Il n’épargne pas les tiens.'); else this.dirait('syracuse', 'Homère n’a jamais vu de catapulte : la première est née à Syracuse, en 399 avant J.-C.'); },
  lacherCata() { this.cata_ = null; },
  /* ----- viser ----- */
  debutTir(p) {
    if (p.cata && !this.cata_?.includes(p.cata)) this.prendreCatas([p.cata]); const j = this.jeu, V = j.catas(), L = (this.cata_ || []).filter(a => V.includes(a)); if (!L.length) { this.cata_ = null; this.mode = 'glisse'; return; } if (this.sel.size) this.choisir([]);
    this.lacher(); this.mode = 'tir'; this.tir_ = { L, r: LARGE, n: performance.now(), tenu: 0, d0: [p.x0, p.y0], x: L[0].x, z: L[0].z, nous: [], rouge: 0 }; navigator.vibrate?.(14); this.son.jouer('touche'); if (!j.gb && !this.amis && (j.lent ?? 1) === 1) { j.lent = .32; this.lentC_ = true; } this.suiteTir(p.x, p.y);
  },
  suiteTir(px, py) {
    const t = this.tir_; if (!t) return; let [x, z] = this.sol(px, py); t.e = [px, py]; const a = this.presC_(t.L, x, z), d = Math.hypot(x - a.x, z - a.z), e = this.ecran(a.x, a.engin.position.y + a.eE, a.z); t.a = a;
    t.non = d < PRES || !!e && Math.hypot(e[0] - px, e[1] - py) < 30; if (d > PORTEE) { x = a.x + (x - a.x) / d * PORTEE; z = a.z + (z - a.z) / d * PORTEE; } const m = Math.hypot(x - t.x, z - t.z); if (m > .25) { t.r = Math.min(LARGE, t.r + m * .5); if (m > .8) t.tenu = 0; t.x = x; t.z = z; } for (const q of t.L) { q.pointe = true; if (!t.non) q.vise = Math.atan2(t.x - q.x, t.z - q.z); }
  },
  presC_(L, x, z) { let r = L[0], m = 1e9; for (const a of L) { const d = Math.hypot(a.x - x, a.z - z); if (d < m) { m = d; r = a; } } return r; },
  finTir() {
    const t = this.tir_, j = this.jeu; this.oterTir(); if (!t || t.non) { if (t) this.son.jouer('non'); return; } const L = t.L.filter(a => j.catas().includes(a)), n = L.length && j.tirerCata(L.map(cle).join(' '), Math.round(t.x * 10) / 10, Math.round(t.z * 10) / 10, Math.round(t.r * 10) / 10); if (!n) return this.son.jouer('non');
    this.son.jouer('ordre'); navigator.vibrate?.(20); this.fx.onde(t.x, t.z, 3, t.rouge > .5 ? [1, .16, .05] : [1, .80, .36], .7); if (!L.some(a => a.ch >= 1)) this.dirait('charge', 'Les servants retendent les cordes : le rocher partira dès que le bras sera armé.');
  },
  oterTir() { const t = this.tir_; if (t) for (const a of t.L) a.pointe = false; this.tir_ = null; if (this.lentC_) { this.lentC_ = false; if (this.jeu.lent === .32) this.jeu.lent = 1; } },
  // le cercle se resserre tant que le doigt tient ; au bout d'un moment les bras fatiguent et il se rouvre un peu
  majTir() {
    const t = this.tir_, j = this.jeu; if (this.cata_) { const V = j.catas(); this.cata_ = this.cata_.filter(a => V.includes(a)); if (!this.cata_.length) this.cata_ = null; } { const loin = this.cam.d > 92; if (loin !== this.loinC_ || !((this.nC_ = (this.nC_ || 0) + 1) % 40)) { this.loinC_ = loin; for (const a of j.catas()) a.treuil.visible = !loin; } } if (!t) return; if (this.mode !== 'tir') return this.oterTir();
    const n = performance.now(), dt = Math.min(.1, (n - t.n) / 1000); t.n = n; t.tenu += dt; const f = (t.L.length > 1 ? 4.6 : FIN) + borne((t.tenu - 4.5) * .7, 0, 3.4); t.r += (f - t.r) * (1 - Math.exp(-dt * 1.35)); t.rv = t.r + .30 * S(n / 330) * (1 - borne((t.r - FIN) / 8, 0, 1));
    if (n - (t.tn || 0) > 90) { t.tn = n; const N = [], a = t.a, l = Math.hypot(t.x - a.x, t.z - a.z) || 1, u = (t.x - a.x) / l, w = (t.z - a.z) / l, F = t.r + ECRASE * .8; t.roule = [u, w, borne(5 + l * .10, 6, 12)]; if (!t.non) { j.autour(t.x, t.z, F, q => { if (q.camp && q.etat !== 'mort') N.push(q); }); const c = N.length; j.autour(t.x + u * 9, t.z + w * 9, 9, q => { if (!q.camp || q.etat === 'mort' || N.includes(q)) return; const X = q.x - t.x, Z = q.z - t.z, m = X * u + Z * w; if (m > 0 && m < F + t.roule[2] && Math.abs(X * w - Z * u) < 2.2) N.push(q); }); t.nb = c; } if (N.length && !t.nous.length) navigator.vibrate?.(26); t.nous = N; }
    t.rouge += ((t.nous.length ? 1 : 0) - t.rouge) * Math.min(1, dt * 12);
  },
  /* ----- ce qu'on voit au sol et dans le ciel ----- */
  zonesTir(Z, w) {
    const j = this.jeu, t = this.tir_, n = performance.now(), A = this.arcC_?.sc === j.sc ? this.arcC_ : this.arcC_ = new Arc(j.sc), l = w * 1.1; this.majTir(); A.U.uT.value = n / 1000 % 1000;
    if (this.cata_) { const c = t ? t.a : this.cata_[0]; Z.cercle(c.x, c.z, PORTEE, w * .7, IVOIRE_, t ? .55 : .8, .1, 3.2); for (const a of this.cata_) { const k = a.lt < .7 ? 0 : a.ch; this.jauge_(Z, a, k, l); } }
    if (t && !t.non && this.tir_) {
      const F = t.rv + ECRASE, col = [0, 1, 2].map(i => mel(OR_[i], ROUGE_[i], t.rouge)); Z.cercle(t.x, t.z, F, l, col, 1, F - l); Z.cercle(t.x, t.z, Math.max(1, t.rv), l * .55, col, .85, .1, 1.6); const [u, v, L] = t.roule || [0, 0, 0]; if (L) { const o = F + L / 2 - .4; Z.tracer(Array.from({ length: 64 }, (_, i) => { const a = i / 64 * TAU, p = S(a), q = C(a), s = q * L / 2 + o, e = p * 1.5 * (1 - .30 * q); return [t.x + u * s + v * e, t.z + v * s - u * e]; }), l * .4, col, .55, 1.0, 1.3); } // là où il roulera
      A.U.uR.value = t.rouge; const o = this.camera.position, ep = borne(this.cam.d * .0068, .11, .66); for (const a of t.L.slice(0, NA)) { const p = j.boucheC(a, Math.atan2(t.x - a.x, t.z - a.z)), d = Math.hypot(t.x - p[0], t.z - p[2]); if (t.L.length > 1 && (d < PRES || d > PORTEE + 1)) continue; const [T, vy] = envol(p[1], hauteur(t.x, t.z), d); A.tracer(p, [(t.x - p[0]) / T, vy, (t.z - p[2]) / T], T, ep, o); }
    }
    A.finir();
    // un tir commandé qui attend : le cercle reste, et un second se referme à mesure que le bras s'arme
    let k = 0; for (const a of j.catas()) { const b = a.but; if (!b || b.seul || k > 6) continue; k++; const F = b.r + ECRASE; Z.cercle(b.x, b.z, F, l * .8, OR_, .8, .1, 2.2); if (a.ch < 1) Z.cercle(b.x, b.z, Math.max(.6, F * (1 - a.ch)), l * .6, OR_, .7, .1); } for (const p of j.projectiles || []) if (p.roc && !p.seul && !p.chu) Z.cercle(...p.but, Math.max(.5, (1 - p.age / p.T) * 7), l * .8, OR_, .9, .1);
  },
  // autour de la tour choisie, un anneau d'or : en tirets quand elle charge, plein quand elle est prête
  jauge_(Z, a, k, l) { Z.cercle(a.x, a.z, 2.75 * a.eE, l * (k >= 1 ? .85 : .6), OR_, k >= 1 ? 1 : .5 + .3 * k, .1, k >= 1 ? 0 : 1.2, a.engin.position.y + .12); },
  // nos hommes en danger, un par un
  cerclesTir(n) { const t = this.tir_; if (t && !t.non) for (const a of t.nous.slice(0, 90)) this.fx.anneau(a.x, a.z, (a.bat?.cav ? 1.5 : .8) * (a.ech || 1), [1, .10, .05], n++); return n; },
  ligneCata(j, b, ligne) { const L = b.pret ? j.catas().filter(a => a === b || a.fo_ === b) : []; return L.length ? ligne('roc', L.length > 1 ? 'Prendre les catapultes' : 'Viser avec la catapulte', L.length > 1 ? 'Toutes ensemble : montre du doigt où faire pleuvoir les rochers' : 'Montre du doigt où faire tomber le rocher', null, 'catas', '') : ''; },
  agirCata(b) { const L = this.jeu.catas().filter(a => a === b || a.fo_ === b); this.fermerMenu(); this.prendreCatas(L); },
};
