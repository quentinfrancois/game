// La tactique : qui bat qui, placer ses lignes avant le combat, tenir le front, garder une réserve, prendre le temps de penser.
import { hauteur, bloque } from './monde.js';
import { ILE } from './chapitre.js';
import { TYPES, pointLibre, droit } from './bataille.js';
import { PLAINE } from './grandebataille.js';

const R = Math.random, S = Math.sin, C = Math.cos, borne = (v, a, b) => v < a ? a : v > b ? b : v, $ = id => document.getElementById(id);
export const GENRE = { hoplite: 'lance', garde: 'lance', myrmidon: 'epee', dardanien: 'epee', sparte: 'epee', archer: 'arc', archerTroyen: 'arc', cavalier: 'cheval', char: 'cheval', amazone: 'cheval', charT: 'cheval' };
const BAT = { lance: 'cheval', cheval: 'arc', arc: 'epee', epee: 'lance' };
// les trois dispositions : [type, combien d'hommes, à côté, en retrait, prudence]
const RANGS = {
  phalange: [['lance', 28, -19, 0], ['lance', 28, 0, 0], ['lance', 28, 19, 0], ['epee', 24, -10, 13], ['epee', 24, 10, 13], ['arc', 20, -11, 25], ['arc', 20, 11, 25], ['cheval', 14, -37, 9], ['cheval', 14, 37, 9]],
  tenaille: [['lance', 28, -10, 4], ['lance', 28, 10, 4], ['lance', 28, 0, 16], ['epee', 24, -30, 0], ['epee', 24, 30, 0], ['arc', 20, -20, 18], ['arc', 20, 20, 18], ['cheval', 14, -50, -4], ['cheval', 14, 50, -4]],
  coin: [['epee', 24, 0, -5], ['lance', 28, -17, 6], ['lance', 28, 17, 6], ['epee', 24, 0, 9], ['lance', 28, 0, 22], ['arc', 20, -21, 21], ['arc', 20, 21, 21], ['cheval', 14, -38, 17], ['cheval', 14, 38, 17]],
};
export const PLANS = {
  phalange: { nom: 'Phalange', dit: 'Un mur de lances, les archers à l’abri', contre: 'avance en phalange, un long mur de lances. Tes épées l’ouvriront, tes cavaliers iront chercher ses archers.' },
  tenaille: { nom: 'Tenaille', dit: 'Un centre qui tient, deux ailes qui se referment', contre: 'veut te prendre en tenaille, ses cavaliers aux deux bouts. Garde des lances sur tes ailes.' },
  coin: { nom: 'Coin', dit: 'Les épées percent le milieu', contre: 'attaque en coin pour percer ton milieu. Garde tes archers derrière un centre épais.' },
};
const TROUPES = { 1: { lance: 'hoplite', epee: 'myrmidon', arc: 'archer', cheval: 'cavalier' }, 0: { lance: 'garde', epee: 'dardanien', arc: 'archerTroyen', cheval: 'amazone' } };
const vit = b => !b.mort && b.membres.length > 0;

export const Tactique = {
  /* ----- qui bat qui : la lance arrête le cheval, le cheval prend l'archer, la flèche abat l'épée, l'épée ouvre la lance ----- */
  duel(b, e) { const p = GENRE[b?.type], q = GENRE[e?.type]; return !p || !q ? 0 : BAT[p] === q ? 1 : BAT[q] === p ? -1 : 0; },
  avantage(src, a) { const d = this.duel(src?.bat, a.bat); return d > 0 ? src.bat.type === 'hoplite' || src.T.pique ? 1.1 : 1.5 : d < 0 ? .75 : 1; },

  /* ----- deux lignes face à face : le premier rang se bat, les autres poussent derrière et prennent la place des tombés ----- */
  tenirLigne(b, c, dt) {
    const T = b.T, s = S(b.cap), k = C(b.cap), dem = b.col * b.ecart * .5 + 1.5; let n = 0, m = 0, g = 1e9; for (const a of b.membres) if (a.i < b.col) { n++; const e = a.cible; if (e && Math.hypot(e.x - a.x, e.z - a.z) - (e.r || 0) < T.portee + .7) m++; } if (m >= Math.min(4, n * .34)) return;
    for (const e of this.bats) { if (e.camp === b.camp || e.cache || e.haut || !e.membres.length) continue; const [x, z] = e === c ? c.centre() : [e.x, e.z]; if (Math.hypot(x - b.x, z - b.z) > 26) continue; for (const a of e.membres) { const u = a.x - b.x, w = a.z - b.z, f = u * s + w * k; if (f > -2 && f < g && Math.abs(u * k - w * s) < dem) g = f; } }
    const [cx, cz] = c.centre(), lat = (cx - b.x) * k - (cz - b.z) * s; let av = g < 1e8 ? g - T.portee * .75 : Math.max(0, (cx - b.x) * s + (cz - b.z) * k); av = borne(av, 0, T.vit * .55 * dt); const l = g > 1e8 ? borne(lat, -T.vit * .5 * dt, T.vit * .5 * dt) : Math.abs(lat) > 3 ? Math.sign(lat) * T.vit * .16 * dt : 0, x = b.x + s * av + k * l, z = b.z + k * av - s * l; if (!bloque(x, z)) { b.x = x; b.z = z; }
  },
  // le rang se resserre par la file : celui de derrière avance d'un pas
  comblerRang(b, i) { let h = i; for (;;) { const m = b.membres.find(q => q.i === h + b.col); if (!m) break; m.i = h; h += b.col; } let d = null; for (const m of b.membres) if (!d || m.i > d.i) d = m; if (d && d.i > h) d.i = h; },
  // une troupe brisée quitte le champ
  briser(b) { const s = (b.camp ? 1 : -1) * (this.grec ? 1 : -1), [x, z] = b.centre(); b.deroute = this.t + 26; b.mode = b.camp ? 'explore' : ''; b.fougue = 0; b.gr = null; b.fige = false; b.aller(borne(x + (R() - .5) * 26, PLAINE.x - 60, PLAINE.x + 60), PLAINE.z + s * 104); b.cible = null; if (b.camp) { this.dire('info', `${b.nom || b.T.nom} : la troupe est brisée, elle se replie.`); this.dire('ping', [x, z]); } },

  /* ----- la grande bataille : dresser, déplacer, disposer ----- */
  dresserArmee(camp, plan, d) {
    const { x: X, z: Z } = PLAINE, s = (camp ? 1 : -1) * (this.grec ? 1 : -1), cap = s > 0 ? Math.PI : 0, T = TROUPES[camp === 1 === this.grec ? 1 : 0], L = []; for (const [g, n, u, v] of RANGS[plan]) { const b = this.creer(T[g], camp, X + u * s, Z + s * (d + v), cap, camp ? n : Math.round(n * [.9, 1.1, 1.15][this.niv])); b.dec = [u * s, 0]; b.gbg = g; L.push(b); } return L;
  },
  // les nôtres changent de disposition d'un seul geste : chaque troupe glisse vers sa nouvelle place
  disposer(plan) {
    if (!this.gb || this.gbP || this.tisFige) return false; const { x: X, z: Z } = PLAINE, s = this.grec ? 1 : -1, cap = s > 0 ? Math.PI : 0, L = this.bats.filter(b => b.camp && !b.civ && !b.decor && !b.haut && b.gbg && vit(b)); this.planN = plan; for (const [g, , u, v] of RANGS[plan]) { let m = 1e9, r = null; for (const b of L) if (b.gbg === g) { const e = Math.hypot(b.x - X - u * s, b.z - Z - s * (36 + v)); if (e < m) { m = e; r = b; } } if (!r) continue; L.splice(L.indexOf(r), 1); r.glisse = { x: X + u * s, z: Z + s * (36 + v), cap }; r.dec = [u * s, 0]; }
    if (vit(this.heros)) this.heros.glisse = { x: X, z: Z + s * 25, cap }; return true;
  },
  zoneDe(x, z) { const s = this.grec ? 1 : -1; return [borne(x, PLAINE.x - 62, PLAINE.x + 62), PLAINE.z + s * borne((z - PLAINE.z) * s, 14, 78)]; },
  // porter une troupe d'un point à un autre, rangs compris
  porter(b, x, z) { const u = x - b.x, w = z - b.z; b.x = x; b.z = z; b.route = []; b.marche = false; b.gr = null; b.trace = []; b.poste = [x, z]; b.ordre = 'garder'; b.cible = null; for (const a of b.membres) { a.x += u; a.z += w; if (a.ax !== undefined) { a.ax += u; a.az += w; } a.y = hauteur(a.x, a.z); a.det = null; a.vx = a.vz = 0; } },
  majPlacement(dt) { for (const b of this.bats) { const g = b.glisse; if (!g) continue; const u = g.x - b.x, w = g.z - b.z, d = Math.hypot(u, w), k = 1 - Math.exp(-dt * 7); if (d < .06) { this.porter(b, g.x, g.z); b.glisse = null; if (g.cap !== undefined && b.cap !== g.cap) { b.cap = g.cap; if (!b.cav) b.ranger(b.cap); } continue; } this.porter(b, b.x + u * k, b.z + w * k); } },
  // l'ordre de marche de l'ennemi, selon sa disposition
  menerPlan(L) {
    const { x: X, z: Z } = PLAINE, s = this.grec ? 1 : -1; for (const b of L) { const [u, v] = b.centre(), g = GENRE[b.type]; b.fige = false; b.ordre = 'assaut'; b.but = this.donjon; if (g !== 'cheval') { b.x = u; b.z = v; b.recaler(); } b.marche = false; b.cap = s > 0 ? 0 : Math.PI; const co = Math.sign(u - X) || 1; b.route = g === 'cheval' && this.planE === 'tenaille' ? [[X + co * 60, Z + s * 4], [X + co * 44, Z + s * 40], [X + co * 14, Z + s * 58]] : g === 'cheval' ? [[u, Z - s * 14], [X + co * 34, Z + s * 40]] : [[u, Z + s * 6], [X + (u - X) * .85, Z + s * 44]]; b.depart = g === 'cheval' ? (this.planE === 'tenaille' ? 2 : 7) : g === 'arc' ? 1.5 : 0; if (b.depart) { b.attR = b.route; b.route = []; b.ordre = 'garder'; b.poste = [b.x, b.z]; } }
  },
  suivrePlan_(dt) { for (const b of this.gbE) if (b.attR && vit(b)) { b.depart -= dt; if (b.depart <= 0 || b.cible) { b.ordre = 'assaut'; b.route = b.attR; b.attR = null; } } if ((this.brT = (this.brT || 0) - dt) > 0) return; this.brT = .5; for (const b of [...this.bats]) if (vit(b) && !b.civ && !b.decor && !b.haut && !b.deroute && !b.T.hero && !b.T.geant && !b.main && b.N > 6 && b.membres.length < b.N * .24) this.briser(b); },
  // la réserve : une seule fois, quand on le décide
  appelerReserve() {
    if (!this.gb || !this.gbP || this.resN || this.fin || this.tisFige) return null; this.resN = 1; const s = this.grec ? 1 : -1, T = TROUPES[this.grec ? 1 : 0], L = []; for (const [g, n, u] of [['cheval', 14, -20], ['epee', 26, 0], ['cheval', 14, 20]]) { const b = this.creer(T[g], 1, PLAINE.x + u, PLAINE.z + s * 92, s > 0 ? Math.PI : 0, n); b.gbg = g; b.bonus = 14; b.aller(PLAINE.x + u * .9, PLAINE.z + s * 60); L.push(b); } for (const b of this.bats) if (b.camp && !b.civ) { b.bonus = Math.max(b.bonus || 0, 6); for (const a of b.membres) if (R() < .4) a.cri = .4 + R(); } this.enMarche(L); this.son.jouer('cor'); this.son.jouer('hourra', PLAINE.x, PLAINE.z + s * 80); this.dire('ping', [PLAINE.x, PLAINE.z + s * 86]); return L;
  },
};

/* ---------- à l'écran ---------- */
const FIG = { lance: 'casque', epee: 'epee', arc: 'arc', cheval: 'cheval' };
const SCH = { phalange: [[3, 9], [9, 9], [15, 9], [21, 9], [7.500, 15.500], [16.500, 15.500]], tenaille: [[3, 6], [21, 6], [6, 11], [18, 11], [10, 15], [14, 15]], coin: [[12, 4.500], [8.500, 10], [15.500, 10], [5, 15.500], [12, 15.500], [19, 15.500]] };
const schema = k => `<svg viewBox="0 0 24 20" aria-hidden="true">${SCH[k].map(([x, y]) => `<rect x="${x - 2.300}" y="${y - 1.700}" width="4.600" height="3.400" rx=".8" fill="currentColor"/>`).join('')}</svg>`;
const SABLIER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12M6 21h12M7.500 3v3.500c0 2.500 2 4 4.500 5.500-2.500 1.500-4.500 3-4.500 5.500V21M16.500 3v3.500c0 2.500-2 4-4.500 5.500 2.500 1.500 4.500 3 4.500 5.500V21"/><path d="M9.500 19.500 12 16.800l2.500 2.700Z" fill="currentColor"/></svg>', RENFORT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V3M5 4h12l-3 4 3 4H5"/><path d="M11 20l4-4 4 4M11 16.500l4-4"/></svg>';
export const VueTactique = {
  majTactique() {
    this.majEcole(); const j = this.jeu, pl = j.gb && !j.gbP && !j.fin && !j.demo && !this.intro_, E = $('force'); if (!j.gb) return; if (E && !E.dataset.tac) { E.dataset.tac = 1; this.monterTactique(E); } const T = $('tactique'); if (T && T.hidden !== !pl) { T.hidden = !pl; if (pl) { this.peindreTactique(); this.message('Glisse une troupe pour la placer. Rien ne bouge avant ton signal.', 'or'); } } document.body.classList.toggle('place', !!pl);
    if (E && j.gbP) { const r = E.querySelector('.res_'); if (r && r.disabled !== !!j.resN) r.disabled = !!j.resN; const a = $('elan'), v = !j.fin && !(this.ecole && this.ecole.i < 6); if (a && a.hidden === v) a.hidden = !v; }
    // un ordre se donne au ralenti ; le sablier suspend presque tout
    const libre = !this.scu_ && !this.inc_ && !this.epreuve && !this.dessin_ && !this.nom_ && !this.bride_, v = !j.gbP || j.fin || !libre ? null : this.pense_ ? .07 : ['sol', 'chemin', 'lasso'].includes(this.mode) ? .32 : 1; if (v !== null && v !== this.lenV) { this.lenV = v; j.lent = v; } if (v === null) this.lenV = undefined; document.body.classList.toggle('pense', !!this.pense_ && v !== null); if (this.pense_ && j.fin) this.pense_ = false;
  },
  monterTactique(E) {
    const B = E.querySelector('.ba'), b = (c, s, t, f) => { const n = document.createElement('button'); n.className = c; n.innerHTML = s; n.title = t; n.setAttribute('aria-label', t); n.onclick = f; return n; }; B.prepend(b('sab_', SABLIER, 'Suspendre le temps', () => { this.son.jouer('touche'); this.pense_ = !this.pense_; E.querySelector('.sab_').classList.toggle('on', this.pense_); })); B.append(b('res_', RENFORT, 'Lancer la réserve', () => { const L = this.jeu.appelerReserve(); if (!L) return this.son.jouer('non'); this.message('Ta réserve entre en ligne. Envoie-la où tu veux.', 'or'); this.choisir(L); })); { const a = b('hud', 'En avant !', 'En avant : la troupe choisie, ou toute l’armée, marche sur l’ennemi', () => this.enAvant()); a.id = 'elan'; a.hidden = true; document.body.append(a); }
    const T = document.createElement('div'); T.id = 'tactique'; T.className = 'hud'; T.hidden = true; T.innerHTML = `<button class="revoir">Revoir le tutoriel</button><div class="dis">${Object.entries(PLANS).map(([k, p]) => `<button data-p="${k}" title="${p.dit}">${schema(k)}<span>${p.nom}</span></button>`).join('')}</div><div class="qui"></div>`; document.body.append(T); T.querySelector('.revoir').onclick = () => { this.son.jouer('touche'); this.ouvrirEcole(); }; T.querySelector('.dis').onclick = e => { const n = e.target.closest('button'); if (!n || !this.jeu.disposer(n.dataset.p)) return; this.son.jouer('ordre'); this.choisir([]); this.message(PLANS[n.dataset.p].dit + '.', 'or'); this.peindreTactique(); };
    const i = k => `<i>${this.ico(FIG[k])}</i>`; T.querySelector('.qui').innerHTML = ['lance', 'cheval', 'arc', 'epee', 'lance'].map(i).join('<em>bat</em>');
  },
  peindreTactique() { for (const n of document.querySelectorAll('#tactique .dis button')) n.setAttribute('aria-pressed', n.dataset.p === this.jeu.planN); },
  // avant le signal, on prend une troupe et on la pose où l'on veut
  prendreTroupe(p) { const j = this.jeu; if (!j.gb || j.gbP || j.fin || this.intro_ || p.b) return null; const b = p.moi || this.mienSous?.(p.x0, p.y0, 40, 30) || this.batSous(p.x0, p.y0, 1, 46); return b && !b.civ && !b.haut ? b : null; },
  debutPlace(p, b) { this.mode = 'place'; const L = this.sel.has(b) && this.sel.size > 1 ? [...this.sel].filter(q => q.camp && !q.civ && !q.haut) : [b]; if (!this.sel.has(b)) this.choisir([b]); const [x, z] = this.sol(p.x0, p.y0); this.place_ = { L, O: L.map(q => { q.glisse = null; return [q.x - x, q.z - z]; }) }; this.son.jouer('choix'); this.lacher(); },
  suitePlace(p) { const P = this.place_, j = this.jeu; if (!P) return; const [x, z] = this.sol(p.x, p.y); P.L.forEach((b, i) => { const [u, v] = j.zoneDe(x + P.O[i][0], z + P.O[i][1]); if (!bloque(u, v)) j.porter(b, u, v); }); },
  finPlace() { const P = this.place_, j = this.jeu; this.place_ = null; if (!P) return; if (this.ecole) this.ecole.geste = 'place'; j.planN = ''; this.peindreTactique(); j.grp = new Set(P.L); j.grpN = (j.grpN || 0) + 1; for (const b of P.L) { const [x, z] = j.placeLibre(b, b.x, b.z); b.poste = [x, z]; b.dec = [x - PLAINE.x, 0]; if (Math.hypot(x - b.x, z - b.z) > .3) b.glisse = { x, z }; } j.grp = null; this.son.jouer('ordre'); },
  // une petite flèche dit si l'adversaire convient aux troupes choisies
  duelle(x, b, px, py, r) { if (b.camp || !this.sel.size || !GENRE[b.type]) return; let s = 0, n = 0; for (const q of this.sel) if (!q.civ && GENRE[q.type]) { s += this.jeu.duel(q, b); n++; } if (!n || !s || Math.abs(s) < n * .5) return; const u = px + r * .95, v = py + r * .75, k = Math.max(5.5, r * .5), h = s > 0 ? -1 : 1; x.beginPath(); x.arc(u, v, k + 1.6, 0, 7); x.fillStyle = '#160c07'; x.fill(); x.beginPath(); x.arc(u, v, k, 0, 7); x.fillStyle = s > 0 ? '#5f9a3a' : '#b03a22'; x.fill(); x.beginPath(); x.moveTo(u, v + h * k * .62); x.lineTo(u + k * .58, v - h * k * .30); x.lineTo(u - k * .58, v - h * k * .30); x.closePath(); x.fillStyle = '#fff6df'; x.fill(); },
};
