// Les deux modes, sur la troupe elle-même : une petite pastille, épée ou bouclier. Et l'alerte quand une charge lui arrive dessus.
import { hauteur } from './monde.js';
import { brume } from './brume.js';
import { DUREE, REPOS } from './combat.js';

const COURT = 3.6, ALERTE = 4.6, borne = (v, a, b) => v < a ? a : v > b ? b : v, vivant = b => !b.mort && b.membres.length > 0;

/* ----- côté bataille ----- */
export const Parades = {
  // la charge qui arrive sur cette troupe : l'assaillant et le temps qu'il reste, ou rien
  chargeSur(b) {
    if (b.cav || b.haut || b.T.geant || !vivant(b)) return null; const [x, z] = b.centre(); let r = null;
    for (const e of this.bats) {
      if (!!e.camp === !!b.camp || !e.cav || e.cache || e.dort || e.paix || e.deroute || e.haut || !vivant(e)) continue; let u = 0, v = 0, w = 0, m = 0; for (const a of e.membres) { u += a.x; v += a.z; if (a.v > 3.4) { w += a.v; m++; } } if (m < e.membres.length * .5) continue; const n = e.membres.length; u /= n; v /= n; w /= m;
      const dx = x - u, dz = z - v, d = Math.hypot(dx, dz) || 1, s = Math.sin(e.cap), c = Math.cos(e.cap), av = dx * s + dz * c, la = Math.abs(dx * c - dz * s); if (d > 56 || av < d * .6 || la > 9 && e.cible !== b) continue;
      const t = Math.max(0, d - 6.5) / w; if (t < ALERTE && (!r || t < r.t)) r = { e, t, x: u, z: v };
    } return r;
  },
  // bouclier levé au dernier moment : les hommes se tournent vers la charge et l'arrêtent net
  parer(b) { const c = this.chargeSur(b); if (!c || c.t > COURT) return; const [x, z] = b.centre(); b.parade = this.t + c.t + 3.2; b.pareDit = 0; b.cap = Math.atan2(c.x - x, c.z - z); b.capFin = b.cap; },
  parade_(b, a) { if (!(b.parade > this.t)) return false; if (!b.pareDit) { b.pareDit = 1; const [x, z] = b.centre(); this.fx.onde(x, z, 9, [1, .84, .42], 1); this.son.jouer('bouclier', x, z); this.secousse = Math.max(this.secousse, .3); if (b.camp) this.dire('parade', [x, z]); } for (let i = 0; i < 3; i++) this.fx.eclat(a.x, a.y + 1.1, a.z); return true; },
};

/* ----- côté écran ----- */
export const VueModes = {
  // une seule petite pastille, à côté du blason : l'épée ou le bouclier. On la touche, elle change
  creerModes() {
    const E = document.createElement('button'); E.id = 'modes'; E.className = 'hud'; E.hidden = true; E.innerHTML = `<i>${this.ico('glaives')}${this.ico('boucliers')}</i>`;
    const agir = () => { const L = this.lesModes_(); if (!L.length) return; this.donne = true; this.posture(L.every(b => b.mode === 'defense' && !(b.fougue > 0)) ? 'attaque' : 'defense'); E.classList.remove('tape'); void E.offsetWidth; E.classList.add('tape'); };
    E.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.son.ouvrir(); agir(); }); E.addEventListener('click', e => { if (e.detail === 0) agir(); }); document.body.append(E); this.alertes_ = new Map(); return this.modes_ = { E };
  },
  lesModes_() { return [...this.sel].filter(b => b.camp && !b.civ && !b.T.creature && vivant(b)); },
  // au-dessus de la tête de la troupe, là où flotte son blason
  tete_(b) { const [x, z] = b.centre(), j = this.jeu, y = b.haut ? b.membres.reduce((m, a) => m + a.y, 0) / b.membres.length : hauteur(x, z); return this.ecran(x, y + (b.T.geant ? 6.4 : (b.T.char ? 5.4 : b.cav ? 4.9 : b.T.hero ? 4.6 : 3.7) * (j.loupe || 1)), z); },
  majModes(dt) {
    const j = this.jeu, M = this.modes_ || this.creerModes(), C = document.body.classList, off = j.demo || j.cine || j.fin || this.intro_ || this.inc_ || this.epreuve || C.contains('menu') || C.contains('incarne') || C.contains('nomme') || C.contains('pose'); this.majCharges(dt, off);
    const L = off || this.mode && this.mode !== 'attente' && this.mode !== 'glisse' && this.mode !== 'pince' ? [] : this.lesModes_(); let a = this.ancre_; const vu = e => e && e[0] > 0 && e[0] < this.W && e[1] > 0 && e[1] < this.H;
    if (!L.length) { if (!M.E.hidden) M.E.hidden = true; return; }
    if (!L.includes(a) || !vu(this.tete_(a))) { let m = 1e9; for (const b of L) { const e = this.tete_(b); if (!vu(e)) continue; const d = Math.hypot(e[0] - this.W / 2, e[1] - this.H / 2); if (d < m) { m = d; a = b; } } this.ancre_ = a; }
    const e = a && this.tete_(a); if (!vu(e)) { M.E.hidden = true; return; } if (M.b !== a || M.E.hidden) { M.b = a; M.E.hidden = false; }
    const d = borne(9.5 + (this.cam.d - 24) * .10, 9.5, 15) * (a.T.hero ? 1.28 : 1), x = e[0] + d + (M.l ||= M.E.offsetWidth / 2 || 17) + 5; M.E.style.transform = `translate(${borne(x, 24, this.W - 24).toFixed(1)}px,${borne(e[1] - 13, 70, this.H - 60).toFixed(1)}px)`;
    const def = L.every(b => b.mode === 'defense' && !(b.fougue > 0)), f = Math.max(...L.map(b => b.fougue || 0)), s = Math.min(...L.map(b => b.souffle || 0)), p = f > 0 ? f / DUREE : 1 - s / REPOS, vite = !def && L.some(b => this.alertes_.has(b));
    if (M.def !== def) { M.def = def; M.E.classList.toggle('def', def); M.E.title = def ? 'En défense. Toucher pour attaquer à fond' : 'À l’attaque. Toucher pour défendre à fond'; M.E.setAttribute('aria-label', M.E.title); } M.E.classList.toggle('feu', f > 0); M.E.classList.toggle('plein', !(f > 0) && p > .995); M.E.classList.toggle('vite', vite); if (Math.abs(p - (M.p ?? -1)) > .01) { M.p = p; M.E.style.setProperty('--p', p.toFixed(3)); }
  },
  // une charge arrive : un bouclier bat au-dessus de la troupe visée, même si elle n'est pas choisie
  majCharges(dt, off) {
    const j = this.jeu, A = this.alertes_; this.chT = (this.chT || 0) - dt; if (off) { for (const q of A.values()) q.e?.remove(); A.clear(); return; }
    if (this.chT <= 0) { this.chT = .12; for (const b of j.bats) { if (!b.camp || b.civ || b.decor || b.cache || b.main) continue; const c = b.mode === 'defense' && !(b.fougue > 0) ? null : j.chargeSur(b), q = A.get(b); if (c && brume.vu(c.x, c.z)) { if (q) { q.v = .5; q.t = c.t; } else { A.set(b, { v: .5, t: c.t }); if (!(j.t - (this.chDit ?? -9) < 3)) { this.chDit = j.t; const [x, z] = b.centre(); this.son.jouer('ordreCheval', x, z); } } } } }
    for (const [b, q] of A) {
      q.v -= dt; if (q.v <= 0 || b.mort || b.mode === 'defense' && !(b.fougue > 0)) { q.e?.remove(); A.delete(b); continue; } if (this.sel.has(b) && !this.modes_.E.hidden) { q.e?.remove(); q.e = null; continue; }
      if (!q.e) { const e = q.e = document.createElement('button'); e.className = 'parer hud'; e.setAttribute('aria-label', 'Une charge arrive : lever les boucliers'); e.innerHTML = `<i>${this.ico('boucliers')}</i>`; e.onpointerdown = v => { v.preventDefault(); v.stopPropagation(); this.son.ouvrir(); this.leverBoucliers(b); }; e.onclick = v => { if (v.detail === 0) this.leverBoucliers(b); }; document.body.append(e); }
      const e = this.tete_(b), vu = e && e[0] > 20 && e[0] < this.W - 20 && e[1] > 50 && e[1] < this.H - 20; q.e.hidden = !vu; if (vu) q.e.style.transform = `translate(${e[0].toFixed(1)}px,${(e[1] - 16).toFixed(1)}px)`; q.e.style.setProperty('--p', borne(q.t / ALERTE, 0, 1).toFixed(2));
    }
  },
  leverBoucliers(b) { this.jeu.prendrePosture(b, 'defense'); if (this.sel.has(b)) this.dessinerSel(); },
};
