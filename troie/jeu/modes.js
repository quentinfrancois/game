// Les deux modes, attaque et défense, et l'alerte quand une charge arrive sur une troupe.
import { brume } from './brume.js';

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
  // rien n'est posé sur les troupes : l'épée et le bouclier sont dans le panneau de droite, toujours à la même place.
  // Quand une charge arrive, un seul bouton s'allume en bas de l'écran ; il lève les boucliers des troupes menacées
  majModes(dt) {
    const j = this.jeu, C = document.body.classList, off = j.demo || j.cine || j.fin || this.intro_ || this.inc_ || this.epreuve || C.contains('menu') || C.contains('incarne') || C.contains('nomme') || C.contains('pose'), A = this.alertes_ ??= new Map(); let E = this.parer_;
    if (off) { A.clear(); if (E) E.hidden = true; return; } this.chT = (this.chT || 0) - dt;
    if (this.chT <= 0) { this.chT = .12; for (const b of j.bats) { if (!b.camp || b.civ || b.decor || b.cache || b.main) continue; const c = b.mode === 'defense' && !(b.fougue > 0) ? null : j.chargeSur(b), q = A.get(b); if (c && brume.vu(c.x, c.z)) { if (q) { q.v = .5; q.t = c.t; } else { A.set(b, { v: .5, t: c.t }); if (!(j.t - (this.chDit ?? -9) < 3)) { this.chDit = j.t; const [x, z] = b.centre(); this.son.jouer('ordreCheval', x, z); } } } } }
    let m = 9; for (const [b, q] of A) { q.v -= dt; if (q.v <= 0 || !vivant(b) || b.mode === 'defense' && !(b.fougue > 0)) A.delete(b); else m = Math.min(m, q.t); }
    if (!A.size) { if (E && !E.hidden) E.hidden = true; return; }
    if (!E) { E = this.parer_ = document.createElement('button'); E.id = 'parer'; E.className = 'hud'; E.innerHTML = `${this.ico('boucliers')}<span>Boucliers !</span>`; E.setAttribute('aria-label', 'Une charge arrive : lever les boucliers'); const agir = () => { for (const b of [...A.keys()]) this.leverBoucliers(b); this.donne = true; }; E.onpointerdown = v => { v.preventDefault(); v.stopPropagation(); this.son.ouvrir(); agir(); }; E.onclick = v => { if (v.detail === 0) agir(); }; document.body.append(E); }
    E.hidden = false; E.style.setProperty('--p', borne(m / ALERTE, 0, 1).toFixed(2));
  },
  leverBoucliers(b) { this.jeu.prendrePosture(b, 'defense'); if (this.sel.has(b)) this.dessinerSel(); },
};
