// Les deux modes, posés sur la troupe elle-même : l'épée à gauche, le bouclier à droite. Et l'alerte quand une charge lui arrive dessus.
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
const bouton = (k, nom, ico) => `<button class="m-${k}" data-m="${k === 'att' ? 'attaque' : 'defense'}" aria-label="${nom} à fond"><i>${ico}</i><span>${nom}</span></button>`;
export const VueModes = {
  creerModes() {
    const E = document.createElement('div'); E.id = 'modes'; E.className = 'hud'; E.hidden = true; E.setAttribute('role', 'group'); E.setAttribute('aria-label', 'Mode de la troupe');
    E.innerHTML = `<svg class="arc" viewBox="0 0 120 40" aria-hidden="true"><path d="M8 6Q60 50 112 6" fill="none" stroke="#140b06" stroke-width="6" stroke-linecap="round" opacity=".55"/><path d="M8 6Q60 50 112 6" fill="none" stroke="#e7bd6c" stroke-width="2.200" stroke-linecap="round"/></svg>${bouton('att', 'Attaque', this.ico('glaives'))}${bouton('def', 'Défense', this.ico('boucliers'))}`;
    E.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation(); this.son.ouvrir(); this.donne = true; this.posture(b.dataset.m); b.classList.remove('tape'); void b.offsetWidth; b.classList.add('tape'); });
    E.addEventListener('click', e => { if (e.detail === 0) { const b = e.target.closest('button'); if (b) this.posture(b.dataset.m); } }); document.body.append(E); this.alertes_ = new Map(); return this.modes_ = { E, att: E.querySelector('.m-att'), def: E.querySelector('.m-def') };
  },
  // au-dessus de la tête de la troupe, là où flotte son blason
  tete_(b) { const [x, z] = b.centre(), j = this.jeu, y = b.haut ? b.membres.reduce((m, a) => m + a.y, 0) / b.membres.length : hauteur(x, z); return this.ecran(x, y + (b.T.geant ? 6.4 : (b.T.char ? 5.4 : b.cav ? 4.9 : b.T.hero ? 4.6 : 3.7) * (j.loupe || 1)), z); },
  majModes(dt) {
    const j = this.jeu, M = this.modes_ || this.creerModes(), C = document.body.classList, off = j.demo || j.cine || j.fin || this.intro_ || this.inc_ || this.epreuve || C.contains('menu') || C.contains('incarne') || C.contains('nomme') || C.contains('pose'); this.majCharges(dt, off);
    const L = off || this.mode && this.mode !== 'attente' && this.mode !== 'glisse' && this.mode !== 'pince' ? [] : [...this.sel].filter(b => b.camp && !b.civ && !b.T.creature && vivant(b)); let a = this.ancre_; const vu = e => e && e[0] > 0 && e[0] < this.W && e[1] > 0 && e[1] < this.H;
    if (!L.length) { if (!M.E.hidden) M.E.hidden = true; return; }
    if (!L.includes(a) || !vu(this.tete_(a))) { let m = 1e9; for (const b of L) { const e = this.tete_(b); if (!vu(e)) continue; const d = Math.hypot(e[0] - this.W / 2, e[1] - this.H / 2); if (d < m) { m = d; a = b; } } this.ancre_ = a; }
    const e = a && this.tete_(a); if (!vu(e)) { M.E.hidden = true; return; } if (M.b !== a || M.E.hidden) { M.b = a; M.E.hidden = false; M.E.classList.remove('ouvre'); void M.E.offsetWidth; M.E.classList.add('ouvre'); }
    const l = (M.l ||= M.E.offsetWidth / 2 || 80) + 6; M.E.style.transform = `translate(${borne(e[0], l, this.W - l).toFixed(1)}px,${borne(e[1] - 13, 70, this.H - 60).toFixed(1)}px)`;
    const def = L.every(b => b.mode === 'defense' && !(b.fougue > 0)), att = !def && L.every(b => b.mode !== 'defense' || b.fougue > 0), f = Math.max(...L.map(b => b.fougue || 0)), s = Math.min(...L.map(b => b.souffle || 0)), p = f > 0 ? f / DUREE : 1 - s / REPOS;
    M.att.classList.toggle('on', att); M.def.classList.toggle('on', def); M.att.classList.toggle('feu', f > 0); M.att.classList.toggle('repos', !(f > 0) && s > 0); M.def.classList.toggle('vite', !def && L.some(b => this.alertes_.has(b))); M.att.setAttribute('aria-pressed', att); M.def.setAttribute('aria-pressed', def); if (Math.abs(p - (M.p ?? -1)) > .01) { M.p = p; M.att.style.setProperty('--p', p.toFixed(3)); }
  },
  // une charge arrive : un bouclier bat au-dessus de la troupe visée, même si elle n'est pas choisie
  majCharges(dt, off) {
    const j = this.jeu, A = this.alertes_; this.chT = (this.chT || 0) - dt; if (off) { for (const q of A.values()) q.e?.remove(); A.clear(); return; }
    if (this.chT <= 0) { this.chT = .12; for (const b of j.bats) { if (!b.camp || b.civ || b.decor || b.cache || b.main) continue; const c = b.mode === 'defense' && !(b.fougue > 0) ? null : j.chargeSur(b), q = A.get(b); if (c && brume.vu(c.x, c.z)) { if (q) { q.v = .5; q.t = c.t; } else { A.set(b, { v: .5, t: c.t }); if (!(j.t - (this.chDit ?? -9) < 3)) { this.chDit = j.t; const [x, z] = b.centre(); this.son.jouer('ordreCheval', x, z); } } } } }
    for (const [b, q] of A) {
      q.v -= dt; if (q.v <= 0 || b.mort || b.mode === 'defense' && !(b.fougue > 0)) { q.e?.remove(); A.delete(b); continue; } if (this.sel.has(b) && !this.modes_.E.hidden) { q.e?.remove(); q.e = null; continue; }
      if (!q.e) { const e = q.e = document.createElement('button'); e.className = 'parer hud'; e.setAttribute('aria-label', 'Une charge arrive : lever les boucliers'); e.innerHTML = `<i>${this.ico('boucliers')}</i><span>Charge !</span>`; e.onpointerdown = v => { v.preventDefault(); v.stopPropagation(); this.son.ouvrir(); this.leverBoucliers(b); }; e.onclick = v => { if (v.detail === 0) this.leverBoucliers(b); }; document.body.append(e); }
      const e = this.tete_(b), vu = e && e[0] > 20 && e[0] < this.W - 20 && e[1] > 50 && e[1] < this.H - 20; q.e.hidden = !vu; if (vu) q.e.style.transform = `translate(${e[0].toFixed(1)}px,${(e[1] - 16).toFixed(1)}px)`; q.e.style.setProperty('--p', borne(q.t / ALERTE, 0, 1).toFixed(2));
    }
  },
  leverBoucliers(b) { this.jeu.prendrePosture(b, 'defense'); if (this.sel.has(b)) this.dessinerSel(); },
};
