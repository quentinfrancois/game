// Le stratège : avant le choc, il propose un plan tiré d'une vraie bataille, place les troupes, puis laisse au joueur le moment de la charge.
import { hauteur } from './monde.js';
import { pointLibre, chemin, longueur } from './bataille.js';
import { brume } from './brume.js';

const $ = id => document.getElementById(id), S = Math.sin, C = Math.cos, borne = (v, a, b) => v < a ? a : v > b ? b : v;
/* chaque plan : son nom, ce qu'il apprend, la bataille qui l'a rendu célèbre, à quelles troupes il convient, et la place de chacune
   place : [angle autour de l'ennemi (0 = en face de lui), distance, rôle] ; « front » tient, « aile » attend le signal, « tir » reste derrière */
export const PLANS_B = {
  marteau: { nom: 'L’enclume et le marteau', dit: 'Tes fantassins le retiennent de face. Tes cavaliers attendent sur le côté, puis le prennent de flanc.', vrai: 'Alexandre bat ainsi Darius à Issos, en 333 av. J.-C.', va: c => c.pied.length && c.cav.length,
    pose: (c, k) => [...rang(c.pied, 0, 27, 'front'), ...rang(c.tir, 0, 42, 'tir'), ...rang(c.cav, k * 98, 34, 'aile')] },
  ailes: { nom: 'Les deux ailes', dit: 'Le centre tient bon. Les deux ailes se referment sur les côtés et l’ennemi est pris en tenaille.', vrai: 'Miltiade sauve Athènes à Marathon, en 490 av. J.-C.', va: c => c.pied.length + c.cav.length >= 3,
    pose: (c, k) => { const L = [...c.cav, ...c.pied], n = Math.max(1, Math.floor(L.length / 3)), g = L.slice(0, n), d = L.slice(n, n * 2), m = L.slice(n * 2); return [...rang(m, 0, 27, 'front'), ...rang(c.tir, 0, 42, 'tir'), ...rang(g, 88, 32, 'aile'), ...rang(d, -88, 32, 'aile')]; } },
  mur: { nom: 'Le mur et l’orage', dit: 'Un rang de boucliers devant, les archers juste derrière. L’ennemi s’épuise sur le mur pendant que tes flèches tombent.', vrai: 'Dans l’Iliade, Teucros tire à l’abri du bouclier d’Ajax.', va: c => c.tir.length && c.pied.length + c.cav.length,
    pose: (c, k) => [...rang([...c.pied, ...c.cav], 0, 25, 'front'), ...rang(c.tir, 0, 37, 'tir')] },
  oblique: { nom: 'L’ordre oblique', dit: 'Tes meilleures troupes en masse sur une seule aile. Les autres restent en retrait et ne se battent qu’ensuite.', vrai: 'Épaminondas brise Sparte à Leuctres, en 371 av. J.-C.', va: c => c.pied.length + c.cav.length >= 3,
    pose: (c, k) => { const L = [...c.pied, ...c.cav].sort((a, b) => b.T.pv * b.membres.length - a.T.pv * a.membres.length), n = Math.ceil(L.length * .6); return [...rang(L.slice(0, n), k * 42, 27, 'front', 9.5), ...rang(L.slice(n), -k * 34, 38, 'aile'), ...rang(c.tir, 0, 44, 'tir')]; } },
  detour: { nom: 'Le détour', dit: 'Une troupe l’occupe de face. L’autre le contourne et le frappe dans le dos.', vrai: 'Aux Thermopyles, en 480 av. J.-C., les Perses contournent Léonidas par la montagne.', va: c => c.pied.length + c.cav.length >= 2,
    pose: (c, k) => { const L = [...c.pied, ...c.cav], a = c.cav[0] || L[L.length - 1]; return [...rang(L.filter(b => b !== a), 0, 27, 'front'), ...rang([a], k * 148, 36, 'aile'), ...rang(c.tir, 0, 42, 'tir')]; } },
};
const rang = (L, a, d, role, pas = 11) => L.map((b, i) => [b, a, d, role, (i - (L.length - 1) / 2) * pas]);

export const Stratege = {
  /* ----- qui affronte qui ----- */
  groupeEnnemi(x, z, r = 95) {
    const j = this.jeu, V = j.bats.filter(e => !e.camp && !e.civ && !e.cache && !e.decor && !e.haut && !e.T.titan && e.membres.length && brume.vu(...e.centre())); let m = r, c = null; for (const e of V) { const [u, v] = e.centre(), d = Math.hypot(u - x, v - z); if (d < m) { m = d; c = e; } } if (!c) return null;
    const [a, b] = c.centre(), L = V.filter(e => { const [u, v] = e.centre(); return Math.hypot(u - a, v - b) < 26; }); let X = 0, Z = 0; for (const e of L) { const [u, v] = e.centre(); X += u / L.length; Z += v / L.length; } let ry = 0; for (const e of L) { const [u, v] = e.centre(); ry = Math.max(ry, Math.hypot(u - X, v - Z)); } return { L, x: X, z: Z, r: ry, d: m, tete: c };
  },
  mesTroupes() {
    const j = this.jeu, ok = b => b.camp && !b.civ && !b.mort && !b.cache && !b.haut && b.membres.length && b.ordre !== 'rempart'; let L = [...this.sel].filter(ok); if (L.length < 2) { const a = L[0] || j.bats.filter(ok).sort((p, q) => q.N - p.N)[0]; if (!a) return []; const [x, z] = a.centre(); L = j.bats.filter(b => { if (!ok(b)) return false; const [u, v] = b.centre(); return Math.hypot(u - x, v - z) < 46; }); } return L.slice(0, 9);
  },
  trier(L) { return { tir: L.filter(b => b.T.famille === 'arc'), cav: L.filter(b => b.cav), pied: L.filter(b => !b.cav && b.T.famille !== 'arc') }; },

  /* ----- le conseil ----- */
  majStratege(dt) { return;
    const j = this.jeu, E = $('conseil'); if (!E) return; const P = this.plan_; this.stT = (this.stT || 0) - dt; if (j.demo || j.cine || j.fin || j.acte > 3 || this.epreuve) { if (P || !E.hidden) this.finPlan(); return; }
    if (P) { this.suivrePlan(P, dt); return; } if (this.stT > 0) return; this.stT = .6; if (this.stR > j.t) return; const L = this.mesTroupes(); if (L.length < 2 || L.some(b => b.melee)) return this.proposer(null); let x = 0, z = 0; for (const b of L) { const [u, v] = b.centre(); x += u / L.length; z += v / L.length; }
    const g = this.groupeEnnemi(x, z, j.niv === 0 ? 92 : 80); if (!g || g.d < 20 || L.some(b => b.cible) && g.d < 30) return this.proposer(null); const c = this.trier(L), K = Object.keys(PLANS_B).filter(k => PLANS_B[k].va(c)); if (!K.length) return this.proposer(null);
    // une main de soldats ne mérite pas un plan
    if (g.L.reduce((s, e) => s + e.membres.length, 0) < 6) return this.proposer(null); if (!this.offre_) this.proposer({ L, g, K }); else Object.assign(this.offre_, { L, g, K });
  },
  // un petit appel ; aux premiers niveaux, le plan s'ouvre de lui-même la première fois
  proposer(o) {
    const E = $('conseil'); if (!o) { if (this.offre_) { this.offre_ = null; if (!this.plan_) E.hidden = true; } return; } this.offre_ = o; if (this.jeu.niv === 0 && !(this.nPlans > 1) || !this.nPlans) return this.ouvrirPlan(); E.className = 'hud appel'; E.innerHTML = `<button data-s="voir">${this.ico('fTriangle')}<b>Plan de bataille</b></button>`; E.hidden = false; this.brancherConseil();
  },
  brancherConseil() { const E = $('conseil'); E.onclick = e => { const b = e.target.closest('button'); if (!b) return; this.son.jouer('choix'); const k = b.dataset.s; if (k === 'voir') this.ouvrirPlan(); else if (k === 'autre') this.ouvrirPlan(1); else if (k === 'placer') this.placerPlan(); else if (k === 'front') this.lancerPlan(); else if (k === 'aile') this.chargerAile(true); else if (k === 'non') { this.stR = this.jeu.t + 75; this.finPlan(); } }; },
  ouvrirPlan(pas = 0) {
    const o = this.offre_ || this.plan_; if (!o) return; const K = o.K, i = pas ? (K.indexOf(this.plan_?.k) + 1) % K.length : Math.min(K.length - 1, (this.nPlans || 0) % K.length), k = K[Math.max(0, i)]; if (!pas) this.nPlans = (this.nPlans || 0) + 1; const P = this.plan_ = { k, K, L: o.L.filter(b => !b.mort), g: o.g, etat: 'propose', t: 0, a: 0 }; this.offre_ = null; this.dresser(P); this.fichePlan(); let l = 0; for (const b of P.L) { const [u, v] = b.centre(); l = Math.max(l, Math.hypot(u - P.g.x, v - P.g.z)); } const m = Math.min(16, l * .24); this.cam.lent = 1.6; this.viser(P.g.x + S(P.dir) * m, P.g.z + C(P.dir) * m, borne(l * .8 + 34, 60, 98));
  },
  // les places, posées autour de l'ennemi ; l'aile passe du côté le plus dégagé
  dresser(P) {
    const g = P.g, L = P.L, c = this.trier(L); let x = 0, z = 0; for (const b of L) { const [u, v] = b.centre(); x += u / L.length; z += v / L.length; } const dir = P.dir = Math.atan2(x - g.x, z - g.z); P.face = dir;
    const essai = k => { let prix = 0; const F = PLANS_B[P.k].pose(c, k).map(([b, a, d, role, lat]) => { const w = dir + a * Math.PI / 180, r = d + g.r * .8, X = g.x + S(w) * r + C(w) * lat, Z = g.z + C(w) * r - S(w) * lat, [u, v] = pointLibre(X, Z), q = b.centre(), l = longueur(chemin(...q, u, v, b.voie ?? b.camp), ...q); prix += Math.hypot(u - X, v - Z) * 3 + (l > 160 ? 200 : l * .3) + (hauteur(u, v) < .4 ? 60 : 0); return { b, x: u, z: v, cap: Math.atan2(g.x - u, g.z - v), role }; }); return { F, prix }; };
    const A = essai(1), B = essai(-1); P.F = (A.prix <= B.prix ? A : B).F;
  },
  fichePlan() {
    const P = this.plan_, E = $('conseil'), D = PLANS_B[P.k], ail = P.F.some(f => f.role === 'aile'); E.className = 'hud plan ' + P.etat; let h = '';
    if (P.etat === 'propose') h = `<h4>${D.nom}</h4><p>${D.dit}</p><small>${D.vrai}</small><nav><button data-s="placer" class="or">Placer les troupes</button>${P.K.length > 1 ? '<button data-s="autre">Autre plan</button>' : ''}</nav>`;
    else if (P.etat === 'place') h = `<h4>${D.nom}</h4><p id="planDit">Chacun gagne sa place…</p><nav><button data-s="front" class="or" id="planGo">Attaquer de face</button></nav>`;
    else if (P.etat === 'choc') h = ail ? `<h4>À toi le moment</h4><p id="planDit">Attends que la mêlée soit engagée.</p><nav><button data-s="aile" class="or" id="planGo">Charge de l’aile !</button></nav>` : `<h4>${D.nom}</h4><p>Le mur tient, tes flèches tombent.</p>`;
    E.innerHTML = `<button data-s="non" class="x" aria-label="Fermer le plan">${this.ico('ferme')}</button>` + h; E.hidden = false; this.brancherConseil();
  },
  placerPlan() { const P = this.plan_; if (!P) return; P.etat = 'place'; P.t = 0; for (const f of P.F) { f.b.pasMax = 0; f.b.aller(f.x, f.z, f.cap); } this.donne = true; this.son.jouer(P.L.some(b => b.cav) ? 'ordreCheval' : 'ordre'); this.fichePlan(); },
  // la cible la mieux placée pour chacun : l'aile cherche d'abord les archers et les isolés
  cibleDe(f, P) { const G = P.g.L.filter(e => !e.mort && e.membres.length); let m = 1e9, r = null; const [x, z] = f.b.centre(); for (const e of G) { const [u, v] = e.centre(), d = Math.hypot(u - x, v - z) - (f.role === 'aile' && e.T.famille === 'arc' ? 14 : 0); if (d < m) { m = d; r = e; } } return r; },
  lancerPlan() { const P = this.plan_; if (!P) return; P.etat = 'choc'; P.t = 0; let n = 0; for (const f of P.F) if (!f.b.mort && (f.role !== 'aile')) { const c = this.cibleDe(f, P); if (c) { f.b.attaquer(c); n++; } } if (!n) return this.chargerAile(true); this.son.jouer('cor'); this.fichePlan(); },
  chargerAile(main) {
    const P = this.plan_; if (!P || P.aile) return; P.aile = 1; const bon = main && P.eng > 1.2; for (const f of P.F) if (!f.b.mort && f.role === 'aile') { const c = this.cibleDe(f, P); if (c) { f.b.attaquer(c); if (bon) f.b.elan2 = this.jeu.t + 9; } } this.son.jouer('charge', P.g.x, P.g.z); if (main) this.message(bon ? 'Au bon moment ! Ton aile frappe plus fort.' : 'Trop tôt : l’ennemi pouvait encore se retourner.', bon ? 'or' : ''); P.etat = 'fin'; $('conseil').hidden = true; P.t = 0;
  },
  suivrePlan(P, dt) {
    P.t += dt; P.a = Math.min(1, P.a + dt / .5); P.F = P.F.filter(f => !f.b.mort); P.g.L = P.g.L.filter(e => !e.mort && e.membres.length); if (!P.F.length || !P.g.L.length) { if (P.etat !== 'propose' && !P.g.L.length && P.F.length) { this.message(PLANS_B[P.k].nom + ' : l’ennemi est défait.', 'or'); this.stR = this.jeu.t + 12; } return this.finPlan(); }
    // l'ennemi bouge : on suit son centre ; s'il s'en va, le plan se défait
    let x = 0, z = 0; for (const e of P.g.L) { const [u, v] = e.centre(); x += u / P.g.L.length; z += v / P.g.L.length; } const dep = Math.hypot(x - P.g.x, z - P.g.z); if (P.etat === 'propose') { if (dep > 9) { P.g.x = x; P.g.z = z; this.dresser(P); } if (P.F.some(f => f.b.melee)) { this.stR = this.jeu.t + 25; return this.finPlan(); } } else { P.g.x = x; P.g.z = z; }
    if (P.etat === 'place') { let n = 0; for (const f of P.F) { const [u, v] = f.b.centre(); f.la = Math.hypot(u - f.x, v - f.z) < (f.b.cav ? 9 : 6.5) || !f.b.route.length && f.b.ordre !== 'aller'; if (f.la) n++; } const q = $('planDit'), g = $('planGo'); if (P.F.some(f => f.b.melee)) { if (q) q.textContent = 'L’ennemi vient à toi !'; } else if (q) q.textContent = n === P.F.length ? 'Tout le monde est en place. À toi de donner le signal.' : `Chacun gagne sa place : ${n} sur ${P.F.length}.`; g?.classList.toggle('bat', n === P.F.length); if (P.t > 4 && P.F.some(f => f.role === 'front' && f.b.melee)) this.lancerPlan(); }
    if (P.etat === 'choc') { const m = P.F.some(f => f.role === 'front' && f.b.melee); P.eng = m ? (P.eng || 0) + dt : P.eng || 0; const q = $('planDit'), g = $('planGo'); if (P.eng > 1.2 && !P.ok) { P.ok = 1; if (q) q.textContent = 'Maintenant ! L’ennemi te tourne le côté.'; g?.classList.add('bat'); this.son.jouer('harpe'); } if (!P.F.some(f => f.role === 'aile') ? P.t > 5 : P.eng > 9 || P.t > 26) P.F.some(f => f.role === 'aile') ? this.chargerAile(false) : (P.etat = 'fin', $('conseil').hidden = true); }
    if (P.etat === 'fin' && P.t > 30) this.finPlan();
  },
  finPlan() { this.plan_ = null; this.offre_ = null; const E = $('conseil'); if (E) E.hidden = true; },

  /* ----- ce qu'on voit sur le sol : la face, les flancs et le dos de l'ennemi, puis la route de chacun ----- */
  dessinerPlan(x) {
    const P = this.plan_; if (!P || P.etat === 'fin') return; const g = P.g, k = P.a * (P.etat === 'choc' ? .55 : 1), y = hauteur(g.x, g.z) + .3, pt = (a, r) => this.ecran(g.x + S(a) * r, y, g.z + C(a) * r), R0 = g.r + 9;
    const arc = (a0, a1, c, l, tirets) => { x.beginPath(); let n = 0; for (let i = 0; i <= 22; i++) { const e = pt(P.face + a0 + (a1 - a0) * i / 22, R0); if (!e) return; n++ ? x.lineTo(e[0], e[1]) : x.moveTo(e[0], e[1]); } x.setLineDash(tirets ? [7, 6] : []); x.lineWidth = l; x.strokeStyle = c; x.stroke(); x.setLineDash([]); };
    x.save(); x.globalAlpha = k; x.lineCap = 'round'; arc(-.96, .96, 'rgba(226,96,60,.95)', 4); arc(.99, 2.0, 'rgba(255,214,130,.95)', 3); arc(-.99, -2.0, 'rgba(255,214,130,.95)', 3); arc(2.03, 4.25, 'rgba(255,240,196,.95)', 3, 1);
    if (P.etat === 'propose' && this.cam.d < 120) { x.font = `${this.H < 520 ? 13 : 17}px Stele,Georgia,serif`; x.textAlign = 'center'; for (const [a, t, c] of [[0, 'Face', '#ffb59a'], [1.5, 'Flanc', '#ffe0a0'], [-1.5, 'Flanc', '#ffe0a0'], [Math.PI, 'Dos', '#fff3cf']]) { const e = pt(P.face + a, R0 + 4.5); if (!e) continue; x.lineWidth = 3.5; x.strokeStyle = 'rgba(20,12,6,.8)'; x.strokeText(t, e[0], e[1] + 5); x.fillStyle = c; x.fillText(t, e[0], e[1] + 5); } }
    for (const f of P.F) {
      if (P.etat === 'choc' && f.role !== 'aile') continue; const but = P.etat === 'propose' || P.etat === 'place', [u, v] = f.b.centre(), A = but ? [u, v] : [f.x, f.z], c = but ? null : this.cibleDe(f, P), B = but ? [f.x, f.z] : c ? c.centre() : [g.x, g.z]; if (but && f.la) continue; const or = f.role === 'aile' ? '255,206,110' : f.role === 'tir' ? '190,214,236' : '240,226,196';
      // une courbe qui contourne l'ennemi au lieu de le traverser
      const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, dx = mx - g.x, dz = mz - g.z, l = Math.hypot(dx, dz) || 1, ec = Math.max(0, R0 + 16 - l) * 1.3, Q = [mx + dx / l * ec, mz + dz / l * ec], E = []; for (let i = 0; i <= 20; i++) { const t = i / 20, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), q = t * t, X = A[0] * a + (but ? Q[0] : mx) * b + B[0] * q, Z = A[1] * a + (but ? Q[1] : mz) * b + B[1] * q, e = this.ecran(X, hauteur(X, Z) + .3, Z); if (e) E.push(e); } if (E.length < 4) continue;
      const n = Math.max(3, Math.ceil(E.length * P.a)); for (const [c, w] of [['rgba(20,12,6,.45)', 5.5], [`rgba(${or},.95)`, 2.6]]) { x.beginPath(); E.slice(0, n).forEach((e, i) => i ? x.lineTo(e[0], e[1]) : x.moveTo(e[0], e[1])); x.lineWidth = w; x.strokeStyle = c; x.stroke(); } const p = E[n - 1], o = E[n - 3], w = Math.atan2(p[1] - o[1], p[0] - o[0]); x.beginPath(); x.moveTo(p[0] + C(w) * 7, p[1] + S(w) * 7); x.lineTo(p[0] + C(w + 2.5) * 10, p[1] + S(w + 2.5) * 10); x.lineTo(p[0] + C(w - 2.5) * 10, p[1] + S(w - 2.5) * 10); x.closePath(); x.fillStyle = `rgba(${or},.98)`; x.fill();
    }
    x.restore();
  },
  // les cercles des places à prendre, dessinés avec ceux de la sélection
  cerclesPlan() { const P = this.plan_; return P && (P.etat === 'propose' || P.etat === 'place') ? P.F.filter(f => !f.la).map(f => [f.b, f.x, f.z]) : []; },
};
