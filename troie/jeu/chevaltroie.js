// Le cheval de Troie en marche : le géant des nôtres. Ici sa conduite ; ses gestes sont dans gestestroie.js, son image dans troievue.js.
// Comme pour les autres géants, rien n'est joué d'avance : c'est le sabot, là où il se trouve à cet instant, qui renverse les hommes.
import { hauteur, bloque, matiere, dansEnceinte } from './monde.js';
import { pied } from './fort.js';
import { pointLibre } from './bataille.js';
import { GESTES_T, OS_T, DUREES_T, posesTroie } from './gestestroie.js';

const R = Math.random, S = Math.sin, C = Math.cos, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v, angle = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; }, vivante = b => !!b && !b.mort && b.membres.length > 0;
const VENTRE = 12, REPLEIN = 70, TROT = 1.75; // combien d'hommes il porte, combien de temps avant que d'autres soient prêts, et ce qu'il gagne au trot
let POSES = null; export const poses = () => POSES ??= posesTroie();

/* ---------- où est chaque pièce ? ---------- */
const L12 = OS_T.length * 12, M = new Float64Array(12), OS = Object.fromEntries(OS_T.map((n, i) => [n, i])), SABOTS = [['sabotG', .178, .735, .555], ['sabotD', -.178, .735, .555], ['sabotPG', .186, -.565, -.745], ['sabotPD', -.186, -.565, -.745]];
function lire(a, os, ph) { const P = poses(), c = P.clips[a.clB]; if (!c) return false; const f = c.loop ? (ph - Math.floor(ph)) * c.n : borne(ph, 0, 1) * (c.n - 1), i = Math.floor(f), t = f - i, j = c.loop ? (i + 1) % c.n : Math.min(i + 1, c.n - 1), o = (c.start + i) * L12 + os * 12, q = (c.start + j) * L12 + os * 12, D = P.D; for (let k = 0; k < 12; k++) M[k] = D[o + k] + (D[q + k] - D[o + k]) * t; return true; }
const placer = (a, x, y, z) => { const E = a.ech, X = M[0] * x + M[1] * y + M[2] * z + M[3], Y = M[4] * x + M[5] * y + M[6] * z + M[7], Z = M[8] * x + M[9] * y + M[10] * z + M[11], s = S(a.cap), c = C(a.cap); return [a.x + (X * c + Z * s) * E, a.y + (a.ty || 0) + Y * E, a.z + (Z * c - X * s) * E]; };
// un sabot (0 à 3), du talon à la pince, ou la tête, de la nuque au museau
export const segmentT = (a, quoi, ph) => quoi === 'tete' ? lire(a, OS.tete, ph) && [placer(a, 0, 2.12, 1.0), placer(a, 0, 1.80, 1.42)] : lire(a, OS[SABOTS[quoi][0]], ph) && [placer(a, SABOTS[quoi][1], 0, SABOTS[quoi][3]), placer(a, SABOTS[quoi][1], 0, SABOTS[quoi][2])];

export const Troien = {
  /* ----- vivre et marcher ----- */
  menerT(a, b, dt) {
    const T = a.T, E = a.ech; a.rech -= dt; a.coup = a.touche = 0; a.tang = a.pr = a.roul = 0; this.veillerT(a, b, dt); this.espacerT(a, dt); if (a.batir_) return this.batirT(a, b, dt); if (a.acte) return void this.jouerActeT(a, b, dt); a.oeilT = (a.oeilT || 0) - dt;
    const c = b.egare > 0 || b.paix ? null : b.cible, libre = b.ordre !== 'aller' && !b.fige && !(b.egare > 0) && !b.paix;
    if (b.ouvre_ && a.rech < 1.2) { b.ouvre_ = false; if (this.peutOuvrir(a)) return this.agirG(a, 'tOuvre'); }
    if (libre && a.rech <= 0 && a.oeilT <= 0) { a.oeilT = .2; const V = this.viserG(a); if (V && (V.n > 1 || !c || c.membres)) return this.choisirT(a, b, V); const p = c?.genre && !c.mort && pied(c, a.x, a.z); if (p && Math.hypot(p.x - a.x, p.z - a.z) - (p.r || 2) < T.portee * .62) return this.agirG(a, R() < .6 ? 'tCabre' : 'tSabot', Math.atan2(p.x - a.x, p.z - a.z), c); }
    let tx = b.x, tz = b.z, arret = .8, face = null; if (c && !c.mort && b.melee) { let m = c, l = 1e9; if (c.membres) for (const q of c.membres) { const d = (q.x - a.x) ** 2 + (q.z - a.z) ** 2; if (d < l) { l = d; m = q; } } if (!c.membres) m = pied(c, a.x, a.z); face = m; tx = m.x; tz = m.z; arret = c.membres ? m.T?.corps ? m.T.corps + 9.4 : T.portee * .56 : (m.r || 2) + T.portee * .56; }
    // loin du but il prend le trot ; au contact, il ralentit
    const reste = Math.hypot(tx - a.x, tz - a.z), loin = b.route.length > 1 || reste > 9, vite = !b.melee && loin && (b.fougue > 0 || b.ordre === 'aller' && (a.trot || b.route.reduce((s, q, i, L) => s + Math.hypot(q[0] - (i ? L[i - 1][0] : b.x), q[1] - (i ? L[i - 1][1] : b.z)), 0) > 24)); a.trot = !!vite; b.pasG = vite ? T.vit * TROT : 0;
    this.marcherG(a, b, tx, tz, arret, T.vit * (vite ? TROT + .15 : 1) * (b.bonus > 0 ? 1.15 : 1) * this.elan(b), face, dt);
  },
  // le bon geste au bon rythme : le sabot posé ne glisse pas
  animerT(a, fait, dt) {
    const E = a.ech, K = Math.sqrt(E), v = fait / Math.max(dt, 1e-3), tourne = Math.abs(a.wG || 0) > .10, trot = v > (a.clB === 'tTrot' ? 4.6 : 5.4), g = trot ? 'tTrot' : v > (a.clB === 'tMarche' ? .2 : .3) ? 'tMarche' : tourne ? 'tPivot' : 'tRepos', G = GESTES_T[a.clB]; if (a.clB !== g) this.anim(a, g, .22 * K, g === 'tRepos' ? 0 : G?.loop && a.clB !== 'tRepos' ? a.phB % 1 : .1);
    const pose = (p0, p1, D) => { for (let k = 0; k < 4; k++) if (Math.floor(p1 - D[k]) !== Math.floor(p0 - D[k])) this.pasG(a, k); }, p0 = a.phB; // le sabot k touche terre
    if (g === 'tMarche' || g === 'tTrot') { a.phB += fait / (GESTES_T[g].L * E); pose(p0, a.phB, g === 'tTrot' ? [0, .5, .5, 0] : [.25, .75, 0, .5]); } else if (g === 'tPivot') { a.phB += dt * Math.min(1, .35 + Math.abs(a.wG)) / (.74 * K); pose(p0, a.phB, [.25, .75, 0, .5]); } else { a.phB += dt / (DUREES_T.tRepos * K); }
    if (R() < v * dt * .10) this.craquer(a, .25);
  },
  // ce qui se passe entre les coups : la fumée des blessures, les charpentiers au repos, le ventre qui se remplit
  veillerT(a, b, dt) {
    const k = a.pv / a.T.pv; a.mal = Math.max(0, Math.min(1, (.62 - k) / .5)); if (a.mal > .15) { const h = -.30 * a.ech, l = .22 * a.ech; this.fx.colonne(a, a.x + S(a.cap) * h - C(a.cap) * l, a.y + a.ech * 1.45, a.z + C(a.cap) * h + S(a.cap) * l, 1.3, 8 + 7 * a.mal, .25 + .5 * a.mal, [.11, .10, .095], .25 * a.mal); } // une plaie de la croupe se consume
    a.calme = b.melee || b.contact_ > this.t || a.pv < (a.pv0 ?? a.pv) - 1 ? 0 : (a.calme || 0) + dt; a.pv0 = a.pv; if (a.calme > 7 && a.pv < a.T.pv) { a.pv = Math.min(a.T.pv, a.pv + a.T.pv * .008 * dt); if (R() < dt * 2.2) this.fx.copeaux(a.x + (R() - .5) * 4, a.y + a.ech * (.7 + R() * .8), a.z + (R() - .5) * 4); if (R() < dt * .8) this.son.jouer('chantier', a.x, a.z); }
    a.ventre ??= VENTRE; if (a.ventre < VENTRE && !vivante(b.sortis) || a.ventre < VENTRE && b.sortis.membres.length < 5) { a.pleinT = (a.pleinT ?? REPLEIN) - dt; if (a.pleinT <= 0) { a.ventre = VENTRE; a.pleinT = REPLEIN; } }
  },
  // un autre géant ne tient pas dans son encolure : l'axe du corps, du poitrail au museau, l'écarte
  espacerT(a, dt) {
    const E = a.ech, s = S(a.cap), c = C(a.cap); this.autour(a.x, a.z, 1.8 * E, q => { if (!q.T.corps || q === a || q.etat !== 'vif') return; const dx = q.x - a.x, dz = q.z - a.z, t = borne(dx * s + dz * c, -.75 * E, 1.12 * E), ux = dx - s * t, uz = dz - c * t, l = Math.hypot(ux, uz) + .01, m = q.T.corps * .8 + .24 * E - l; if (m <= 0) return; const v = Math.min(m, 2.2 * dt), k = a.acte ? 0 : .4; this.bouger(q, ux / l * v * (1 - k), uz / l * v * (1 - k)); if (k) this.bouger(a, -ux / l * v * k, -uz / l * v * k); });
  },
  // les réparateurs qui le suivent clouent des planches neuves dès qu'il s'arrête, du côté le plus proche d'eux
  jugerCheval_(b, u) {
    const a = u.membres[0]; if (!a || a.batir_ || a.pv >= a.T.pv || a.v > .4 || this.dangerPres_(b, a.x, a.z, 11)) { b.places_ = null; for (const q of b.membres) q.job = q.but_ = null; return false; }
    const E = a.ech, s = S(a.cap), c = C(a.cap), l = (b.x - a.x) * c - (b.z - a.z) * s > 0 ? 1 : -1, d = l * (.24 * E + 1); if (b.ouvrage) this.lacherOuvrage_(b);
    b.places_ = b.membres.map((q, i, L) => { const k = (i - (L.length - 1) / 2) * 2.1; return [a.x + c * d + s * k, a.z - s * d + c * k, -c * l, s * l]; }); b.places_.unshift(b.places_.splice(b.membres.length >> 1, 1)[0]); this.surPlace_(b); return true;
  },
  taperCheval_(b, dt) {
    const a = b.suit.membres[0]; if (!a) return; let n = 0; for (const q of b.membres) { const J = q.job; if (!J || q.etat !== 'vif' || q.v > .9 || Math.hypot(J[0] - q.x, J[1] - q.z) > 1.6) continue; n++; q.versX = q.x + J[2] * 3; q.versZ = q.z + J[3] * 3; q.geste = 'vBatir'; q.tape = (q.tape ?? R()) - dt; if (q.tape > 0) continue; q.tape = 1 + R() * .25; if (R() < .7) this.son.jouer('marteau', q.x, q.z); this.fx.copeaux(q.x + J[2] * .8, q.y + 1.2, q.z + J[3] * .8); }
    if (n && a.pv < a.T.pv) { a.pv = Math.min(a.T.pv, a.pv + 14 * Math.pow(n, .8) * dt); if (a.pv >= a.T.pv) this.dire('info', 'Le cheval : comme neuf.'); }
  },
  craquer(a, f = .5) { this.son.boisG?.(a.x, a.z, f); },

  /* ----- choisir son coup ----- */
  peutOuvrir(a) { return a.ventre >= VENTRE && !this.corde_?.some(q => q.a === a) && !bloque(a.x, a.z); },
  choisirT(a, b, V) {
    const e = Math.abs(angle(V.cap - a.cap)); if (!b.vuCri) { b.vuCri = 1; if (V.n > 5 && V.pres < 2) return this.agirG(a, 'tCri', V.cap); }
    if (V.n > 9 && this.peutOuvrir(a) && R() < .5) return this.agirG(a, 'tOuvre'); // au plus fort de la mêlée, le ventre s'ouvre
    if (e > 1.9 && (V.pres || V.n > 2)) return this.agirG(a, 'tRuade', V.cap + Math.PI);
    const r = R(), k = V.pres > 1 && V.pres > V.n * .34 ? r < .6 && a.dernier !== 'tSabot' ? 'tSabot' : 'tCabre' : a.dernier === 'tCabre' ? r < .7 ? 'tFauche' : 'tCabre' : V.dense > .42 || r < .5 ? 'tCabre' : 'tFauche'; this.agirG(a, k, V.cap);
  },

  /* ----- le coup lui-même ----- */
  jouerActeT(a, b, dt) {
    const A = a.acte, p0 = A.t / A.d; A.t += dt; const p = Math.min(.999, A.t / A.d), E = a.ech, passe = s => p0 < s && p >= s, lent = .95 / Math.sqrt(E / 9.7); a.phB = p; a.v = a.vx = a.vz = 0; a.y += (hauteur(a.x, a.z) - a.y) * Math.min(1, dt * 4);
    if (p < (A.k === 'tCabre' ? .46 : .36) && A.cap !== undefined) a.cap += borne(angle(A.cap - a.cap), -lent * dt, lent * dt); b.cap = a.cap; if (passe(.12)) this.craquer(a, .7);
    if (A.k === 'tCabre') { if (passe(.24)) this.son.henG?.(a.x, a.z, .8); if (passe(.50)) this.son.ventG?.(a.x, a.z, E); if (passe(.56)) this.fracasT(a, A, [0, 1], .56, 1); }
    else if (A.k === 'tFauche') { if (passe(.41)) this.son.ventG?.(a.x, a.z, E); if (p > .40 && p0 < .60) this.faucher(a, A, p0, p, 'tete', .17 * E + .4, .46, 1.1); if (passe(.50) && A.m?.genre) this.fendre(a, A); }
    else if (A.k === 'tSabot') { if (p > .44 && p0 < .60) this.faucher(a, A, p0, p, 0, .10 * E + .5, .55, 1.1); if (passe(.60)) this.fracasT(a, A, [0], .60, .62); }
    else if (A.k === 'tRuade') { if (passe(.42)) this.son.ventG?.(a.x, a.z, E); if (p > .41 && p0 < .53) { this.faucher(a, A, p0, p, 2, .11 * E + .5, .62, 1.3); this.faucher(a, A, p0, p, 3, .11 * E + .5, .62, 1.3); } if (passe(.76)) { this.pasG(a, 2); this.pasG(a, 3); this.trembler(a.x, a.z, .2); } }
    else if (A.k === 'tCri') { if (passe(.30)) this.son.henG?.(a.x, a.z, 1.3); if (passe(.74)) this.pasG(a, 0); }
    else if (A.k === 'tOuvre') { if (passe(.15)) this.son.jouer('chantier', a.x, a.z); if (passe(.21)) { this.son.jouer('lourd', a.x, a.z); this.craquer(a, 1); for (let i = 0; i < 6; i++) this.fx.poussiere(a.x + (R() - .5) * 3, a.y + E * .7, a.z + (R() - .5) * 3, 0, 0, .7); } if (passe(.37)) this.descendreT(a, b, A.d * .024); }
    if (A.t < A.d && !(b.ordre === 'aller' && A.k !== 'tOuvre' && (p < .14 || p > .76))) return true; a.acte = null; // un ordre l'interrompt dès que ses sabots sont au sol a.rech = a.T.cad * (.45 + R() * .4); this.anim(a, 'tRepos', .22 * Math.sqrt(E), 0); return false;
  },
  // les sabots de bronze s'abattent : dessous on n'a pas de chance, tout autour on est soulevé
  fracasT(a, A, L, ph, fort) {
    const E = a.ech, P = L.map(k => segmentT(a, k, ph)[1]), x = P.reduce((s, q) => s + q[0], 0) / P.length, z = P.reduce((s, q) => s + q[2], 0) / P.length, y = hauteur(x, z), r1 = .21 * E * (.6 + .4 * fort) + .3, r2 = .70 * E * (.5 + .5 * fort), f = fort * .9;
    this.trembler(x, z, .46 * f); this.son.jouer('chute', x, z); this.son.jouer('choc', x, z); this.son.pasG?.(x, z, 1.7 * f); this.craquer(a, .8); this.fx.boum(x, y, z, 22 + 16 * f); const m = matiere(x, z); for (const [u, , v] of P) this.fx.trace(u, v, a.cap, 1, E * 1.1, m);
    for (let i = 0; i < 18 * f; i++) { const w = (i + R()) / (18 * f) * TAU, s = S(w), c = C(w); this.fx.poussiere(x + s * r1, y, z + c * r1, s * 26, c * 26, 1.5); if (i % 3) this.fx.motte(x + s * r1 * .8, y, z + c * r1 * .8, -s * 26, -c * 26); }
    this.autour(x, z, r2 + 2, q => { if (q === a || q.camp === a.camp || q.vole || A.vus.has(q)) return; const co = q.T.corps || 0, dx = q.x - x, dz = q.z - z, d = Math.max(.05, Math.hypot(dx, dz) - co), l = Math.hypot(dx, dz) + .05; if (d > r2) return; const k = 1 - borne((d - r1) / (r2 - r1), 0, 1); if (k < .25 && R() < .5) return; this.emporter(a, q, dx / l, dz / l, 4 + 8 * k * (.7 + R() * .5), 3.5 + 7.5 * k * (.6 + R() * .5), a.T.deg * fort * (d < r1 ? 1.1 : .12 + .30 * k), A); });
    this.coucherArbres(x, z, r1, a.cap); if (A.m?.genre) this.fendre(a, A);
  },

  /* ----- ceux du ventre ----- */
  // deux cordes à nœuds : ils se laissent glisser l'un après l'autre, et se battent dès qu'ils touchent terre
  descendreT(a, b, pas) {
    const n = a.ventre; a.ventre = 0; a.pleinT = REPLEIN; const L = this.corde_ ??= []; for (let i = 0; i < n; i++) L.push({ a, b, i, t: -i * pas, bout: i & 1 ? 1 : -1, id: 900 + i * 37 }); this.son.jouer('hourra', a.x, a.z);
    if (a.camp && !this.ventreDit) { this.ventreDit = 1; this.dire('info', 'Le ventre s’ouvre : douze guerriers descendent par les cordes.'); }
  },
  // un homme touche terre : il rejoint la troupe sortie du ventre, ou la commence
  poserT(q, x, z) {
    const b = q.b; let s = b.sortis; if (!vivante(s) || s.vague_ !== q.a.pleinN) { s = b.sortis = this.creer('myrmidon', q.a.camp, x, z, q.a.cap, VENTRE); s.vague_ = q.a.pleinN = (q.a.pleinN || 0) + 1; s.nom = 'Guerriers du cheval'; s.reste_ = s.membres.splice(1); s.ordre = 'garder'; s.poste = [x, z]; s.egide = .6; const m = s.membres[0]; m.x = x; m.z = z; m.y = hauteur(x, z); return; }
    const m = s.reste_?.pop(); if (!m) return; const [u, v] = pointLibre(x, z); m.x = u; m.z = v; m.y = hauteur(u, v); m.cap = q.a.cap; s.membres.push(m); s.membres.sort((p, r) => p.i - r.i);
  },
  majCorde(dt) {
    for (const a of this.corps) if (a.T.troie && a.ty > -2 && (!a.acte || a.acte.t > a.acte.d * .74)) this.gisantT(a, dt);
    const L = this.corde_; if (!L?.length) return; const V = this.enCorde ??= []; V.length = 0;
    this.corde_ = L.filter(q => { const a = q.a, E = a.ech, y0 = .62 * E, x = a.x + (S(a.cap) * .12 * E + C(a.cap) * -.05 * E * -1) * q.bout, z = a.z + (C(a.cap) * .12 * E - S(a.cap) * .05 * E) * q.bout, sol = hauteur(x, z); if (a.etat !== 'vif') { if (q.t > -9) this.poserT(q, x + (R() - .5) * 5, z + (R() - .5) * 5); return false; } q.t += dt; if (q.t < 0) return true; const h = y0 - 7.2 * q.t * Math.min(1, .35 + q.t); if (h <= .1) { this.poserT(q, x + (R() - .5) * 2.6, z + (R() - .5) * 2.6); this.fx.poussiere(x, sol, z, (R() - .5) * 4, (R() - .5) * 4, .5); return false; }
      const f = q.f ??= { bat: null, camp: a.camp, T: { geo: 'myrmidon' }, etat: 'vif', clA: 'gCorde', clB: 'gCorde', phA: 0, phB: R(), mx: 1, tang: 0, roul: 0, eclat: 0, id: q.id, ech: 1.46, ty: 0, v: 0 }; f.x = x; f.z = z; f.y = sol; f.ty = h; f.cap = a.cap + (q.bout > 0 ? Math.PI : 0); f.phB += dt * 1.4; V.push(f); return true; }); if (!this.corde_.length) V.length = 0;
  },
  // la boucle de la flèche : il s'arrête et ouvre son ventre
  replierT(b) { const a = b.membres[0]; b.ordre = 'garder'; b.cible = b.riposte = null; b.passe = null; b.route = []; b.poste = b.centre(); if (this.peutOuvrir(a)) b.ouvre_ = true; else if (b.camp && !a.batir_ && a.acte?.k !== 'tOuvre') this.dire('info', 'Le ventre est vide : ses guerriers se battent encore.'); },
  // seize mètres de haut : aucune porte n'est à sa taille
  versPorteT_(b, x, z) { if (!b.camp || this.porteDite || !dansEnceinte(x, z)) return; this.porteDite = 1; this.dire('info', 'Trop haut pour la porte. Dans l’Énéide, les Troyens ouvrent leur propre mur pour le faire entrer.'); },

  /* ----- bâtir et finir ----- */
  // Épéios monte le cheval planche après planche, des sabots aux oreilles
  dresserT(x, z, cap, vite) { const b = this.creer('chevalT', 1, x, z, cap), a = b.membres[0]; a.y = hauteur(a.x, a.z); a.clA = a.clB = 'tRepos'; a.phB = 0; b.voie = 0; b.ordre = 'garder'; b.poste = [b.x, b.z]; if (!vite) { a.batir_ = .01; b.paix = true; b.egide = 99; } return b; },
  batirT(a, b, dt) { a.batir_ += dt / 11; a.v = 0; a.phB = 0; b.route = []; b.cible = null; const h = a.batir_ * 2.4 * a.ech; if (R() < dt * 16) { const w = R() * TAU, r = 1.5 + R() * 2.5; this.fx.copeaux(a.x + S(w) * r, a.y + h, a.z + C(w) * r); } if (R() < dt * 2.4) this.son.jouer('chantier', a.x, a.z); if (R() < dt * 5) this.fx.poussiere(a.x + (R() - .5) * 8, a.y, a.z + (R() - .5) * 8, 0, 0, .8); if (a.batir_ >= 1) { a.batir_ = 0; b.paix = false; b.egide = 0; this.agirG(a, 'tCri'); this.dire('info', 'Épéios a taillé un nouveau cheval : il est à toi.'); } },
  abattreT(a) { a.mal = Math.max(a.mal || 0, .75); this.agirG(a, 'tTombe'); this.son.henG?.(a.x, a.z, 1.2); this.craquer(a, 1); if (a.ventre > 0) { const b = a.bat, n = Math.ceil(a.ventre * .6); a.ventre = 0; a.reste = n; a.b_ = b; } },
  tomberT(a, dt) {
    const A = a.acte, p0 = A.t / A.d; A.t += dt; const p = Math.min(.999, A.t / A.d), E = a.ech, passe = s => p0 < s && p >= s, s = S(a.cap), c = C(a.cap); a.phB = p; a.v = 0; if (R() < dt * 6 && p < .75) { this.craquer(a, .5); this.fx.copeaux(a.x + (R() - .5) * 5, a.y + E * (.3 + R()), a.z + (R() - .5) * 5); }
    if (passe(.38)) { const x = a.x + s * E * .5, z = a.z + c * E * .5; this.trembler(x, z, .42); this.son.jouer('chute', x, z); this.fx.boum(x, a.y, z, 24); }
    if (passe(.72)) { // il se couche sur le flanc droit
      const X = a.x - c * E * .85, Z = a.z + s * E * .85; this.trembler(X, Z, .9); this.son.jouer('chute', a.x, a.z); this.son.jouer('arbre', X, Z); this.son.pasG?.(X, Z, 3); this.craquer(a, 1.4); const vus = new Set();
      for (let i = 0; i < 34; i++) { const t = (R() - .45) * 2.1 * E, l = R() * 1.7 * E, x = a.x + s * t - c * l, z = a.z + c * t + s * l, y = hauteur(x, z); this.fx.poussiere(x, y, z, -c * 20 * (R() - .2), s * 20 * (R() - .2), 1.9); this.fx.copeaux(x, y + 1 + R() * 3, z); if (i % 6 === 0) this.fx.boum(x, y, z, 14); }
      for (let t = -.8; t < 1.3; t += .25) { const x = a.x + s * t * E - c * .8 * E, z = a.z + c * t * E + s * .8 * E; this.coucherArbres(x, z, .35 * E, a.cap - Math.PI / 2); this.autour(x, z, .5 * E, q => { if (vus.has(q) || q === a || q.T.geant || q.vole) return; vus.add(q); this.emporter(a, q, -c + (R() - .5) * .8, s + (R() - .5) * .8, 6 + R() * 5, 3 + R() * 4, q.camp === a.camp ? 0 : a.T.deg * .22, A); }); }
    }
    if (passe(.80) && a.reste) { const n = a.reste; a.reste = 0; const b = this.creer('myrmidon', a.camp, a.x + c * E * .5, a.z - s * E * .5, a.cap, n); b.nom = 'Guerriers du cheval'; b.ordre = 'garder'; b.poste = [b.x, b.z]; }
    if (p >= .999) a.acte = null;
  },
  // couché, il barre le terrain : on le contourne
  gisantT(a, dt) { const E = a.ech, s = S(a.cap), c = C(a.cap); this.autour(a.x, a.z, 1.8 * E, q => { if (q.T.corps || q.etat !== 'vif' || q.sur || q.vole) return; const dx = q.x - a.x, dz = q.z - a.z, u = (dx * c - dz * s) / E + .80, w = (dx * s + dz * c) / E, v = w - borne(w, -.62, 1.10), l = Math.hypot(u, v) + .001, m = (.44 - l) * E; if (m <= 0) return; const p = Math.min(m, 4 * dt) / l; this.bouger(q, (u * c + v * s) * p, (v * c - u * s) * p); }); },
  // ses quatre sabots, pour que personne ne se tienne dedans
  sabotsT(a, f) { const n = this.nB || 0; if (a.sabN !== n) { a.sabN = n; a.sab = [0, 1, 2, 3].map(k => { const s = segmentT(a, k, a.phB); return s && s[0][1] < a.y + 1.6 ? [(s[0][0] + s[1][0]) / 2, (s[0][2] + s[1][2]) / 2] : null; }); } for (const q of a.sab) if (q) f(q[0], q[1], .115 * a.ech, 60); },
};
