// La flèche décide de tout : lâchée sur un ennemi, la troupe charge ; ramenée sur elle-même, elle se replie derrière ses boucliers.
// Rien ne s'affiche au-dessus d'elle, l'avantage se lit sur les hommes. À l'attaque : le cri, les armes brandies, la course, la terre soulevée, et le premier rang d'en face renversé.
// En défense : les rangs se serrent, le bronze accroche le soleil d'un bout à l'autre de la ligne, les lames et les traits ricochent.
import { matiere, bloque } from './monde.js';
import { uni } from './nature.js';

const R = Math.random, S = Math.sin, C = Math.cos, borne = (v, a, b) => v < a ? a : v > b ? b : v, ecart = (a, b) => Math.atan2(S(a - b), C(a - b)), vivant = b => !b.mort && b.membres.length > 0;
const COURSE = 15, GALOP = 34, FUREUR = 10; // d'où part la course, à pied et à cheval ; combien dure l'avantage une fois au contact

export const Elans = {
  /* ----- vers l'ennemi ----- */
  // la troupe marche d'abord ; à portée de course, elle s'élance. Sans ennemi : un simple départ, boucliers baissés
  lancerElan(L, c) {
    for (const b of L || []) { if (!b || b.mort || b.civ) continue; b.repli = null; b.repliT = b.faceT = 0; b.elanV = null; if (b.mode === 'defense') this.prendrePosture(b, this.gb ? '' : 'explore', true); if (c && !c.mort && !b.T.creature && !b.T.titan) { b.elanV = c; b.elanT = this.t + 60; } }
  },
  majElans(dt) {
    for (const b of this.bats) {
      if (b.civ || b.cache || !b.membres.length) continue; if (b.elanV) this.promettre_(b); if (b.fougue > 0) this.terre_(b, dt); if (b.verrou) this.verrou_(b); if (b.heurte) this.heurter1_(b);
      // la cavalerie et les archers se retirent d'abord, puis se ferment
      if (b.repliT) { if (b.ordre === 'attaquer') b.repliT = 0; else if (this.t > b.repliT || b.ordre === 'garder' && !b.route.length && b.v < 1.4) { b.repliT = 0; this.prendrePosture(b, 'defense'); } }
      // de temps en temps, un bouclier accroche encore la lumière
      if (b.serre && b.T.famille !== 'arc' && !b.cav && R() < dt * .8) { const a = b.membres[R() * b.membres.length | 0]; if (a.etat === 'vif' && a.v < .4 && (b.cerne ? a.rang_ === 0 : a.i < b.col)) this.luire_(a, .8); }
    }
  },
  promettre_(b) {
    const c = b.elanV; if (this.gb && !this.gbP) { b.elanT = this.t + 60; return; } if (c.mort || b.deroute || b.garde || this.t > b.elanT || b.mode === 'defense' || !b.puis && !b.reprend && (b.ordre === 'aller' || b.ordre === 'garder' && !b.cible)) { b.elanV = null; return; }
    if (b.fougue > 0 || b.souffle > 0) return; const e = b.cible?.membres?.length ? b.cible : c; let la = b.contact_ > this.t || b.presse_ > this.t; if (!la) { if (b.T.famille === 'arc') la = b.melee; else { const [x, z] = b.centre(), [u, v] = e.membres ? e.centre() : [e.x, e.z]; la = Math.hypot(u - x, v - z) - this.terrain(b) - (e.membres ? this.terrain(e) : e.r || 2) < (b.cav || b.T.troie ? GALOP : COURSE); } } if (la) this.elancer_(b);
  },
  // le cri, les armes brandies, puis les pointes s'abaissent et l'on court
  elancer_(b) {
    b.elanV = null; if (!this.prendrePosture(b, 'attaque', true)) return false; const loin = !(b.contact_ > this.t), arc = b.T.famille === 'arc', [x, z] = b.centre(); b.fougue = FUREUR + (loin && !arc ? 3 : 0); b.choque = !loin;
    for (const a of b.membres) { if (b.cav) a.cri = .5 + R() * .7; else if (a.v > 1.6 && !arc) a.brandir = this.t + .85 + R() * .45; else if (!(a.coup > 0) && (arc || a.i >= b.col)) a.cri = .5 + R() * .6; }
    this.son.jouer(!b.camp ? 'attaque' : b.T.hero ? 'criAchille' : b.cav ? 'charge' : arc ? 'volee' : 'hourra', x, z); return true;
  },
  // la course arrache la terre : la ligne entière traîne sa poussière
  terre_(b, dt) {
    if (b.T.geant || b.cav && b.v > 4) return; for (let n = dt * Math.min(34, 6 + b.membres.length * 1.1); n > 0; n--) { if (R() > n) break; const a = b.membres[R() * b.membres.length | 0]; if (a.sur || a.y < .1) continue; const m = matiere(a.x, a.z), s = S(a.cap), c = C(a.cap); if (a.v > 2) { this.fx.sillage(a.x - s * .5, a.y, a.z - c * .5, a.vx * .6, a.vz * .6, .92, m); if (m === 0 && R() < .3) this.fx.motte(a.x - s * .3, a.y, a.z - c * .3, a.vx, a.vz); } else if (b.melee && m !== 1 && R() < .22) this.fx.brouee(a.x, a.y, a.z); }
  },
  // le premier choc : chaque homme du premier rang frappe de tout son élan. Des hommes pris de face volent ; un mur de boucliers, lui, tient
  heurt_(b, c) { b.choque = true; b.heurte = { c, t: this.t + 1.5, vu: new Set(), n: 0, mur: 0 }; },
  heurter1_(b) {
    const H = b.heurte, s = S(b.cap), k = C(b.cap); if (this.t > H.t) { b.heurte = null; return; } for (const a of b.membres) {
      if (a.i >= b.col || a.etat !== 'vif' || H.vu.has(a)) continue; let m = null, l = 5.3; this.autour(a.x, a.z, 2.3, (q, d) => { if (q.camp !== a.camp && q.etat === 'vif' && q.bat && !H.vu.has(q) && d < l && (q.x - a.x) * s + (q.z - a.z) * k > 0) { l = d; m = q; } }); if (!m) continue; H.vu.add(a); H.vu.add(m);
      if (m.bat.serre && this.faitFace_(m, s, k)) { H.mur++; this.ricocher_(m, -s, -k); } else if (!m.bat.cav && !m.T.geant && !m.T.hero && R() < .55) { this.projeter(m, s + (R() - .5) * .7, k + (R() - .5) * .7, 2.3 + R() * 1.5); this.blesser(m, 14, a, s, k); this.son.jouer('choc', m.x, m.z); } else m.touche = .33;
      this.fx.poussiere(m.x, m.y + .3, m.z, s * 4, k * 4, .8); if (H.n++) continue; this.son.jouer('lourd', m.x, m.z); this.son.jouer(H.mur ? 'bouclier' : 'cri', m.x, m.z); this.secousse = Math.max(this.secousse, .16);
    }
  },

  /* ----- vers soi ----- */
  // d'où vient la menace : [distance, direction pour s'en éloigner, cap pour lui faire face]
  menace_(b) { const [x, z] = b.centre(); let m = 70, r = null; for (const e of this.bats) { if (!!e.camp === !!b.camp || e.cache || e.dort || e.decor || e.deroute || e.paix || e.haut || !vivant(e)) continue; const [u, v] = e.centre(), l = Math.hypot(u - x, v - z) || 1, d = l - this.terrain(b) - this.terrain(e); if (d < m) { m = d; r = { d, x: (x - u) / l, z: (z - v) / l, cap: Math.atan2(u - x, v - z) }; } } return r; },
  seReplier(L) {
    let n = 0; for (const b of L || []) {
      if (!b || b.civ || b.haut || b.main || b.deroute || b.T.titan || b.T.creature || !vivant(b)) continue; n++; b.garde = b.elanV = b.puis = b.reprend = b.secours = b.gr = b.repli = null; b.repliT = 0; if (b.T.troie) { this.replierT(b); continue; } if (b.cerne) this.decerner_(b); const E = this.menace_(b), [x, z] = b.centre();
      if ((b.cav || b.T.famille === 'arc') && E && E.d < 26) { const l = [16, 11, 7].find(q => !bloque(x + E.x * q, z + E.z * q)); if (l) { if (b.mode === 'defense' || b.fougue > 0) this.prendrePosture(b, this.gb ? '' : 'explore', true); b.aller(x + E.x * l, z + E.z * l, E.cap); b.repliT = this.t + 9; continue; } }
      b.ordre = 'garder'; b.cible = b.riposte = null; b.passe = null; b.route = []; b.poste = [x, z]; this.prendrePosture(b, 'defense', n > 1); if (!E || E.d > 45) continue; b.capFin = E.cap; if (!b.cav) b.faceT = this.t + 2.5; if (!b.cav) b.repli = { r: E.d < 10 ? 6 : E.d < 26 ? 3 : 0, x: E.x, z: E.z, cap: E.cap, t: this.t + 8 };
    } return n;
  },
  // à reculons, face à l'ennemi, sans rompre les rangs
  reculer_(b, dt) {
    const q = b.repli, e = ecart(q.cap, b.cap); if (b.ordre !== 'garder' || b.mode !== 'defense' || this.t > q.t || q.r <= 0 && Math.abs(e) < .06) { b.repli = null; b.poste = b.centre(); return false; }
    if (Math.abs(e) > .9 && !q.p && !b.T.geant) { q.p = 1; this.pivoter_(b, q.cap); } else b.cap += borne(e, -1.1 * dt, 1.1 * dt); const l = Math.min(Math.max(0, q.r), 1.5 * dt); if (l && !this.glisser_(b, q.x * l, q.z * l)) q.r = 0; q.r -= l; b.faceT = this.t + 2; b.route = []; b.marche = false; b.melee = false; b.poste = [b.x, b.z]; // et chacun recule sans tourner le dos
    b.v = l ? 1.5 : 0; b.mx = b.mz = 0; this.rangs(b); return true;
  },

  /* ----- le mur de bronze ----- */
  // les boucliers se referment du milieu vers les ailes : un éclat court le long de la ligne, un claquement après l'autre
  fermer_(b) { if (b.T.famille === 'arc' || b.cav || b.T.geant || b.verN > this.t) return; b.verN = this.t + 8; b.verrou = { t: this.t + (b.cerne ? 1.7 : .7), L: null, k: 0 }; },
  verrou_(b) {
    const V = b.verrou; if (!b.serre) { b.verrou = null; return; } if (this.t < V.t) return; if (!V.L) { const s = S(b.cap), k = C(b.cap), [x, z] = b.centre(); V.L = b.membres.filter(a => b.cerne ? a.rang_ === 0 : a.i < b.col).map(a => [a, b.cerne ? a.rt || 0 : Math.abs((a.x - x) * k - (a.z - z) * s)]).sort((p, q) => p[1] - q[1]).map(p => p[0]); }
    while (V.L.length && V.t <= this.t) { const a = V.L.shift(); V.t += b.cerne ? .045 : .075; if (a.etat !== 'vif') continue; this.luire_(a, 1.25); if (!(V.k++ & 1)) this.son.jouer('bouclier', a.x, a.z); } if (!V.L.length) b.verrou = null;
  },
  bouclier_(a, haut = 1.24) { const h = a.ech * (this.loupe || 1), P = this.bP_ ??= [0, 0, 0]; P[0] = a.x + S(a.cap) * .42 * h; P[1] = a.y + (a.bat?.cav ? haut + .5 : haut) * h; P[2] = a.z + C(a.cap) * .42 * h; return P; },
  luire_(a, f) { if (uni.nuit.value > .55) return; const P = this.bouclier_(a, 1.5), l = (R() - .5) * .5; this.fx.reflet(P[0] + C(a.cap) * l, P[1], P[2] - S(a.cap) * l, f); }, // sur le bord d'en haut, là où tombe le soleil
  faitFace_(m, ux, uz) { return S(m.cap) * -ux + C(m.cap) * -uz > .2; },
  ricocher_(m, dx, dz) { const [x, y, z] = this.bouclier_(m); this.fx.ricochet(x, y, z, dx, dz); this.son.jouer('bouclier', x, z); },
  // un trait tiré sur un mur de boucliers : il rebondit
  devier_(m, ux, uz) { if (!m.bat?.serre || m.T.famille === 'arc' || m.bat.cav || m.T.geant || m.etat !== 'vif' || !this.faitFace_(m, ux, uz) || R() < .22) return false; const [x, y, z] = this.bouclier_(m); this.fx.ricochet(x, y, z, -ux, -uz, 2); this.fx.rebond(x, y + .15, z, -ux * (2 + R() * 2) + (R() - .5) * 3, 2.4 + R() * 2.2, -uz * (2 + R() * 2) + (R() - .5) * 3); this.son.jouer('bouclier', x, z); return true; },
};
