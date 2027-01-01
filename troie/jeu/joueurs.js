// Qui joue qui : chaque héros d'une partie est tenu par l'ordinateur ou par un ami, dans notre camp comme dans l'autre.
// L'hôte fait vivre la bataille. Un ami d'en face voit le même champ retourné : ses troupes sont les siennes, les nôtres sont l'ennemi.
import { Jeu } from './bataille.js';
import { Ensemble } from './ensemble.js';
import { HEROS } from './heros.js';
import { PLAINE } from './grandebataille.js';
import { nomDe } from './mission.js';

const vit = b => !b.mort && b.membres.length > 0, TEXTES = new Set(['info', 'alerte', 'recit', 'bataille', 'objectif', 'vague', 'chanson', 'palais']), PAIRES = [['gloire', 'gloireE'], ['heros', 'chef_'], ['dieu', 'dieuE'], ['corT', 'corE'], ['resN', 'resNe'], ['planN', 'planE']];

/* ---------- dans le jeu ---------- */
const SiegesJeu = {
  // jouer un ordre comme si l'on était en face : les camps s'échangent le temps de l'ordre
  envers_(fn, vers) {
    const dire = this.dire, av = ['foudres', 'pluie', 'failles_'].map(k => [k, new Set(this[k] || [])]), se = this.seisme, ch = this.ch, tourne = () => { for (const b of this.bats) { b.camp = b.camp ? 0 : 1; for (const a of b.membres) a.camp = b.camp; } for (const [a, b] of PAIRES) [this[a], this[b]] = [this[b], this[a]]; this.ch = this.ch === ch ? { ...ch, camp: this.grec ? 0 : 1 } : ch; };
    this.gloireE ??= 70; this.corE ??= 0; this.dieuE ??= this.grec ? 'apollon' : 'athena'; tourne(); this.dire = (k, o) => TEXTES.has(k) ? vers?.(k, o) : dire.call(this, k, o); try { return fn(); } finally { tourne(); this.dire = dire; for (const [k, S] of av) for (const f of this[k] || []) if (!S.has(f)) f.e = 1; if (this.seisme && this.seisme !== se) this.seisme.e = 1; if (this.gb) for (const b of this.bats) if (!b.camp && !b.gb && !b.decor) { b.gb = 1; this.gbE.push(b); this.gbN[1] += b.membres.length; if (this.bat_) this.bat_.e0 = this.gbN[1]; } }
  },
  // les troupes d'en face, quand un ami les tient : elles attendent ses ordres
  lacherHumain_(L) { for (const b of L) { const [x, z] = b.centre(); b.fige = false; b.ordre = 'garder'; b.poste = [x, z]; b.attR = null; b.route = []; } },
  // il est parti : l'ordinateur reprend ses troupes, et l'assaut
  reprendreIA_() { const L = this.gbE?.filter(vit) || []; if (!this.gbP || !L.length || this.fin) return; for (const b of L) { b.cible = null; b.garde = null; } this.menerPlan(L); this.osts = [{ L, but: this.donjon, etat: 'marche', t: 0, x: PLAINE.x, z: PLAINE.z, n0: L.reduce((s, b) => s + b.membres.length, 0) }]; },
  tenirCamp_(v) { if (!this.gb || !!this.humain0_ === !!v) return; this.humain0_ = v; if (!this.gbP) return; if (v) { this.osts = []; this.lacherHumain_(this.gbE.filter(vit)); } else this.reprendreIA_(); },
  // placées d'un geste par un ami, avant le signal
  poserTroupes_(L) { if (this.gbP || !Array.isArray(L)) return; for (const q of L) { if (!Array.isArray(q)) continue; const [b, x, z] = q; if (!b?.membres || !b.camp || b.civ || b.haut || !isFinite(x) || !isFinite(z) || Math.hypot(x - PLAINE.x, z - PLAINE.z) > 110) continue; this.placerTroupe(b, x, z, b.cap); b.dec = [x - PLAINE.x, 0]; if (!b.cav) b.ranger(b.cap); } },
  // ce qu'il faut à un ami pour dresser la même bataille chez lui ; le reste suit au fil de l'eau
  photoVive_(pl) {
    const { charge, ...ch } = this.ch, mi = ch.mi; if (!pl || !!pl.camp === this.grec) return { vif: 1, e: 0, ch, P: this.gbP || 0, cy: this.cycle, pl: this.planE };
    const camp = this.grec ? 0 : 1, chefs = [this.ch.hero, ...(mi?.amis || [])]; this.dieuE ??= camp ? 'athena' : 'apollon'; return { vif: 1, e: 1, P: this.gbP || 0, cy: this.cycle, pl: this.planN, ch: { ...ch, camp, hero: pl.k, dieu: this.dieuE, mi: mi && { ...mi, camp, hero: pl.k, amis: (mi.chefs || []).filter(k => k !== pl.k), chefs, ...mi.eux ? { nous: mi.eux, eux: mi.nous } : {} } } };
  },

  /* ----- un compagnon tenu par l'ordinateur mène son aile ; un ordre de notre part, et la troupe est à nous ----- */
  lierAllies_() {
    this.allies_ = []; const K = (this.mi?.amis || []).filter(k => !this.tenus_?.has(k)); if (!K.length) return; const s = this.grec ? 1 : -1, X = this.gb ? PLAINE.x : -20, T = this.bats.filter(b => b.camp && !b.civ && !b.haut && !b.decor && !b.T.geant && !b.T.hero && !b.T.tour && vit(b) && (this.gb ? b.gbg : Math.abs(b.z - 130) < 30)), n = Math.floor(T.length / (this.mi.amis.length + 1));
    for (const k of K) { const h = this.bats.find(b => b.camp && b.type === k && vit(b)); if (!h) continue; const c = h.centre()[0] < X ? -1 : 1, L = T.filter(b => !b.allie_).sort((a, b) => c * (b.x - a.x)).slice(0, n); for (const b of [h, ...L]) { b.allie_ = k; for (const q of ['aller', 'attaquer']) { const f = b[q], J = this; b[q] = function (...a) { if (!J.dansPas_) b.mien_ = true; return f.apply(b, a); }; } } this.allies_.push({ k, h, L: [h, ...L], c, t: 0 }); if (L.length) this.dire('info', `${HEROS[k].nom} mène ${this.allies_.length > 1 || c * s > 0 ? 'l’aile droite' : 'l’aile gauche'}. Touche ses troupes pour les commander toi-même.`); }
  },
  menerAllies_(dt) {
    if (this.fin || this.demo || this.tisFige || !(this.gb ? this.gbP : this.essai) || !this.mi?.amis?.length) return; if (!this.allies_) this.lierAllies_(); if (!this.allies_.length || (this.allT_ = (this.allT_ || 0) - dt) > 0) return; this.allT_ = .7;
    const E = this.bats.filter(b => !b.camp && !b.decor && !b.cache && !b.deroute && vit(b)).map(b => [b, ...b.centre()]), vise = new Map(); for (const b of this.bats) if (b.camp && b.cible?.membres) vise.set(b.cible, (vise.get(b.cible) || 0) + 1); const t = this.gb ? this.t0 : 99, chaud = this.bats.some(b => b.camp && b.melee && !b.civ);
    for (const A of this.allies_) for (const b of A.L) {
      if (!vit(b) || b.mien_ || b.deroute || b.haut || b.melee || b.garde) continue; const [x, z] = b.centre(), h = b.T.hero, arc = b.T.famille === 'arc'; if (h && b.membres[0].pv < b.T.pv * .3) { if (!b.soin_) { b.soin_ = 1; b.aller(x, z + (this.grec ? 1 : -1) * 26); } continue; }
      if (b.ordre === 'attaquer' && b.cible && !b.cible.mort && vit(b.cible)) continue; let m = 1e9, c = null; for (const [e, u, v] of E) { const d = Math.hypot(u - x, v - z) - 16 * this.duel(b, e) + 11 * (vise.get(e) || 0) + (e.T.geant ? arc ? -8 : 14 : 0) + (b.cav && e.T.famille !== 'arc' ? 10 : 0); if (d < m) { m = d; c = e; } }
      if (!c) continue; const r = b.cav ? t > 7 ? 90 : 0 : arc ? 46 : chaud && t > 5 ? 70 : t > 20 ? 90 : 34; if (m < r) { vise.set(c, (vise.get(c) || 0) + 1); b.attaquer(c); }
    }
  },
};
Object.assign(Jeu.prototype, SiegesJeu);
{ const pas = Jeu.prototype.pas; Jeu.prototype.pas = function (dt) { this.dansPas_ = true; try { pas.call(this, dt); this.menerAllies_(dt); if (this.humain0_ && this.gbP && !this.fin) { const p = this.pertes - (this.pertesG ?? this.pertes); this.pertesG = this.pertes; this.gloireE = Math.min(100, (this.gloireE ?? 70) + this.piete * dt + p * .55); this.corE = Math.max(0, (this.corE || 0) - dt); } } finally { this.dansPas_ = false; } }; }

/* ---------- entre les écrans ---------- */
const SiegesEnsemble = {
  // la table : qui s'assied où. Sans mission, tout le monde tient la même cité
  dresserTable(m) { this.mi = m || null; this.hote = m ? { k: m.hero, camp: m.camp } : null; this.places = m ? (m.qui || []).map(k => ({ k, camp: m.amis.includes(k) ? m.camp : 1 - m.camp, c: null })) : []; },
  asseoir_(c) { if (!this.places?.length || c.place) return; const p = this.places.find(p => !p.c); if (p) { p.c = c; c.place = p; } this.tourner_(c); },
  tourner_(c) { const e = !!c.place && !!this.hote && c.place.camp !== this.hote.camp; if (c.envers !== e) c.pretS = 0; c.envers = e; },
  lever_(c) { if (c.place) { c.place.c = null; c.place = null; } c.envers = false; },
  changerPlace_(c, i) { const p = this.places?.[i]; if (!p || p.c || this.jeu && !this.jeu.demo) return; this.lever_(c); p.c = c; c.place = p; this.tourner_(c); this.annoncerTable_(); this.o.change?.(); },
  annoncerTable_() { if (this.mode !== 1) return; for (const c of this.liens) this.envoyer(c, { salle: { titre: this.mi ? nomDe(this.mi) : 'La guerre de Troie', hote: this.hote?.k || '', chap: this.mi?.lieu === 'ile' ? 2 : 1, places: (this.places || []).map(p => [p.k, p.camp === this.hote?.camp ? 1 : 0, p.c?.rang || 0]), toi: c.rang } }); this.majTenus_(); },
  majTenus_() { const j = this.jeu; if (!j || j.demo || this.mode !== 1) return; j.tenus_ = new Set((this.places || []).filter(p => p.c).map(p => p.k)); j.tenirCamp_?.(this.liens.some(c => c.envers)); if (j.allies_) for (const A of j.allies_) for (const b of A.L) if (j.tenus_.has(A.k)) b.mien_ = true; },
  // ce que voit un ami d'en face : pas nos messages, et les comptes à l'envers
  retourner_(m) { const { d, b, w, dj, k, f, ...q } = m; if (d) { const D = d.filter(([k]) => !TEXTES.has(k)); if (D.length) q.d = D; } return q; },
  dit_(c, k, o) { this.envoyer(c, { d: [[k, o]], dit: 1 }); },
  nomDe_(c) { return c?.place ? HEROS[c.place.k].nom : 'Ton ami'; },
  // le signal : la bataille ne commence que lorsque les deux camps sont prêts
  brancherSignal_(j) {
    { const S = this.invite && this.salle, p = S && S.places.find(p => p[2] === S.toi); if (p && HEROS[p[0]]) { j.monHeros_ = p[0]; j.dire('info', `Tu joues ${HEROS[p[0]].nom}${p[1] && HEROS[S.hote] ? `, aux côtés de ton ami, ${HEROS[S.hote].nom}` : ''}.`); } }
    if (!j.gb) return; const E = this, s0 = j.signal; j.envers = E.invite && !!E.envers; if (E.invite) { j.signal = () => { if (j.gbP || j.pretN) return; j.pretN = 1; E.diffuser({ pretS: 1 }); j.dire('info', j.envers ? 'Tes troupes sont prêtes. On attend l’autre camp.' : 'Le signal est donné.'); }; return; }
    j.signal = () => { if (j.gbP) return; const L = E.liens.filter(c => c.envers); if (E.dedans || !L.length || L.some(c => c.pretS)) return s0.call(j); if (!j.pretN) { j.pretN = 1; j.dire('info', `Tes troupes sont prêtes. On attend ${E.nomDe_(L[0])}.`); } for (const c of L) E.dit_(c, 'alerte', `${HEROS[j.ch.hero].nom} est prêt. À toi de donner le signal !`); };
  },
  // la foudre d'un joueur se voit sur tous les écrans
  montrer_(A, dieu, sauf) { for (const c of this.liens) if (c !== sauf && c.pret) this.envoyer(c, { eclat: [A, dieu] }); },
  rejouerPouvoir_(j, [A, dieu]) { const g = j.gloire, d = j.dieu, de = this.dedans; this.dedans = true; this.prof++; j.gloire = 100; j.dieu = dieu; const dire = j.dire; j.dire = () => { }; try { Object.getPrototypeOf(j).tracerPouvoir.apply(j, this.decoder(A)); } catch { } finally { j.gloire = g; j.dieu = d; j.dire = dire; this.dedans = de; this.prof--; } },
  recuPret_(c) { const j = this.jeu; if (!j?.gb || j.gbP || j.demo) return; c.pretS = 1; if (!c.envers) return j.signal(); if (j.pretN) return j.signal(); j.dire('alerte', `${this.nomDe_(c)} est prêt. À toi de donner le signal !`); },
  etatVif_(j) { return j.gb ? [j.gbP || 0, j.resN ? 1 : 0, j.resNe ? 1 : 0, Math.round(j.gloireE ?? 70), Math.round(j.corE || 0), j.gbN?.[0] || 0, j.gbN?.[1] || 0, j.pertes, j.tues] : 0; },
  recevoirVif_(j, v) {
    if (!v || !j.gb) return; const [p, rN, rE, gE, cE, n0, e0, pe, tu] = v, e = this.envers; if (e) { j.gloire = gE; j.corT = cE; j.pertes = tu; j.tues = pe; } j.resN = (e ? rE : rN) || j.resN; if (p && !j.gbP) { j.gbP = 1; j.t0 = 0; j.gbN = e ? [e0, n0] : [n0, e0]; for (const b of j.bats) b.fige = false; j.ouvrirForce(...j.gbN); j.son.jouer('cor'); j.son.jouer('tambour'); if (e) { j.obj(['La bataille', `Écrase l’armée ${/^[AEÉIOUH]/.test(HEROS[j.ch.mi?.chefs?.[0]]?.nom || '') ? 'd’' : 'de '}${HEROS[j.ch.mi?.chefs?.[0]]?.nom || 'l’ennemi'}`], 0, 0); j.dire('objectif'); } }
  },
  // l'invité d'une bataille : il range ses troupes, demande sa réserve et dessine ses pouvoirs ; l'hôte tranche
  apprivoiserVif_(j) {
    if (!j.gb) return; const E = this, P = Object.getPrototypeOf(j); j.histoire = dt => { j.t0 += dt; if (!j.gbP) j.majPlacement(dt); j.foudroyer(dt); j.fumer(dt); }; j.deroute = j.briser = () => { };
    j.disposer = plan => { if (j.gbP) return false; j.tisFige = false; try { P.disposer.call(j, plan); } finally { j.tisFige = true; } const L = j.bats.filter(b => b.glisse).map(b => [b, b.glisse.x, b.glisse.z]); for (const [b] of L) b.poseT_ = performance.now() + 1600; E.diffuser({ c: ['poserTroupes_', [E.coder(L)]] }); return true; };
    j.appelerReserve = () => { if (j.resN || !j.gbP || j.fin) return null; j.resN = 1; E.diffuser({ c: ['appelerReserve', []] }); j.son.jouer('cor'); return []; };
  },
};
Object.assign(Ensemble.prototype, SiegesEnsemble);
