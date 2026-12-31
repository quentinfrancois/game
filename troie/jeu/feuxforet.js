// L'été, la forêt brûle : le feu court d'arbre en arbre avec le vent. Les arbres calcinés reverdissent au printemps.
import { ILE } from './chapitre.js'; import { hauteur, dansEnceinte } from './monde.js';
import { brume } from './brume.js'; import { vent } from './vent.js';
const R = Math.random, S = Math.sin, C = Math.cos, borne = (v, a, b) => v < a ? a : v > b ? b : v;
const cle = a => Math.round(a.x * 10) + ',' + Math.round(a.z * 10);
const COTES = [['au couchant', -1, 0], ['au levant', 1, 0], [ILE ? 'du côté de la montagne' : 'du côté de Troie', 0, -1], ['près du rivage', 0, 1]];

export const FeuxForet = {
  get enFeu() { return this.enFeu_ ??= []; },
  voisins(a, r) { return this.M.arbres.filter(q => q !== a && !q.mort && Math.abs(q.x - a.x) < r && Math.abs(q.z - a.z) < r && Math.hypot(q.x - a.x, q.z - a.z) < r); },
  // une étincelle dans un bois connu du joueur, ni trop près de la cité, ni trop loin
  allumerForet(ou) {
    const D = this.donjon, A = this.M.arbres.filter(a => !a.mort && !a.suie && !(a.feu > 0) && (ou || brume.connu(a.x, a.z)) && !dansEnceinte(a.x, a.z, this.grec ? 1 : 0)); let r = null, m = 0;
    for (let i = 0; i < 60 && A.length; i++) { const a = A[R() * A.length | 0], d = Math.hypot(a.x - (ou?.[0] ?? D.x), a.z - (ou?.[1] ?? D.z)); if (ou ? d > 30 : d < 62 || d > 210) continue; const n = Math.min(12, this.voisins(a, 11).length) * (1.4 - d / 260); if (n > m) { m = n; r = a; } }
    if (!r || m < 3) return false; this.foyer_ = { x: r.x, z: r.z, n: 0, max: [15, 21, 28][this.niv], nom: 'La forêt' };
    this.enflammer(r); for (const q of this.voisins(r, 7).slice(0, 2)) this.enflammer(q);
    const [nom] = COTES.map(([t, x, z]) => [t, (r.x - D.x) * x + (r.z - D.z) * z]).sort((p, q) => q[1] - p[1])[0]; this.auFeu = true; this.dire('alerte', `Feu de forêt ${nom} ! ${this.equipes_().length ? 'Envoie tes pompiers' : 'Appelle les seaux'} avant que le vent ne le pousse plus loin.`); this.dire('ping', [r.x, r.z]); this.son.jouer('tambour'); return true;
  },
  enflammer(a) { if (!a || a.feu > 0 || a.suie || a.mort) return; a.feu = .02; a.tF = 0; a.dF = 17 + R() * 9; a.eteint = 0; a.gF = 3 + R() * 2; this.enFeu.push(a); if (this.foyer_) this.foyer_.n++; if (!this.tisFige) this.dire('brule', cle(a)); },
  // ce que l'hôte annonce à ses invités
  brulerIci(k, fin) { const a = this.M.arbres.find(q => cle(q) === k); if (!a) return; if (fin) a.eteint = 1; else this.enflammer(a); },
  calciner(a, s = 1) { a.feu = 0; a.suie = Math.max(a.suie || 0, s); a.bois = Math.min(a.bois, 100 - 62 * a.suie); },
  feuxDeForet(dt) {
    if (this.demo) return; const L = this.enFeu;
    // l'été, sous le soleil, une étincelle de temps en temps
    if (!this.tisFige && this.acte < 4) { if (this.iSaison === 1 && !this.veille && !this.cine) { this.feuForT = (this.feuForT ?? 40 + R() * 50) - dt; if (this.feuForT <= 0 && !L.length) this.feuForT = this.allumerForet() ? [260, 200, 150][this.niv] * (.8 + R() * .5) : 15; } else if (this.iSaison !== 1) this.feuForT = undefined; }
    // au printemps, tout reverdit
    if (this.iSaison === 0 && this.jourN > 0 && (this.verT = (this.verT || 0) - dt) <= 0) { this.verT = 1; for (const a of this.M.arbres) if (a.suie) { a.suie -= 1 / 110; if (a.suie <= .02) { a.suie = 0; a.bois = 100; } } }
    if (!L.length) return; const F = this.foyer_, hote = !this.tisFige; let x = 0, z = 0;
    for (const a of L) {
      a.tF += dt; const u = a.tF / a.dF; a.feu = Math.max(.02, borne(a.tF / 5, 0, 1) * borne((1 - u) * 3.2, 0, 1) * (1 - .85 * a.eteint)); a.suie = Math.max(a.suie || 0, Math.min(.98, u * 1.25)); x += a.x; z += a.z; const h = 5.4 * a.ech;
      if (R() < dt * 13 * a.feu) this.fx.incendie(a.x + (R() - .5) * 2.4, a.y + h * (.2 + .6 * R()), a.z + (R() - .5) * 2.4, .9 + .8 * a.feu); if (R() < dt * .16) this.son.jouer('feu', a.x, a.z);
      if (!hote) continue; a.gF -= dt; if (a.gF <= 0) {
        a.gF = 1.3; if (F && a.feu > .5 && a.eteint < .5) { for (const q of this.voisins(a, 8.5)) { if (q.feu > 0 || q.suie || F.n >= F.max) continue; const d = Math.hypot(q.x - a.x, q.z - a.z), w = ((q.x - a.x) * vent.dx + (q.z - a.z) * vent.dz) / d * Math.min(1.5, .35 + .65 * vent.f); /* le même vent que les drapeaux */ if (R() < (.10 + .13 * w) * (1.35 - F.n / F.max)) this.enflammer(q); } for (const b of this.batis) if (b.camp && !(b.feu > 0) && this.brulable(b) && Math.hypot(b.x - a.x, b.z - a.z) < b.r + 6.5 && R() < .16) this.allumer(b, .1); }
        this.autour(a.x, a.z, 3.4, m => this.blesser(m, 7, null, 0, 0)); for (const b of this.bats) if (b.civ && b.tache?.src && b.tache.k === 'recolte' && b.tache.type === 'bois' && Math.hypot(b.tache.src.x - a.x, b.tache.src.z - a.z) < 9) { b.tache.src = null; b.phase = 'va'; b.route = []; b.but_ = null; }
      }
    }
    if (F) { F.x = x / L.length; F.z = z / L.length; }
    for (let i = L.length - 1; i >= 0; i--) { const a = L[i]; if (a.mort || a.tF >= a.dF || a.eteint >= 1) { if (!a.mort) { if (a.eteint >= 1) { if (hote) this.dire('eteint', cle(a)); this.fx.poussiere(a.x, a.y + 2, a.z, 0, 0, 2); } this.calciner(a, a.eteint >= 1 ? a.suie : 1); } L.splice(i, 1); } }
    if (!L.length && F) { this.foyer_ = null; if (hote && !this.seaux) this.dire('info', `Le feu de forêt s’est éteint. ${F.n} arbre${F.n > 1 ? 's' : ''} touché${F.n > 1 ? 's' : ''} : ils reverdiront au printemps.`); }
  },
  // les seaux contre la forêt : chacun prend un arbre et le noie
  combattreForet(dt) {
    const L = this.enFeu, V = this.bats.filter(b => b.civ && b.tache?.k === 'seau' && !(b.fuite > 0)); if (!L.length || !V.length) return; this.chT -= dt;
    if (this.chT <= 0) { this.chT = 1.5; const n = new Map(); for (const b of V) { const t = b.tache; if (t.arbre && !(L.includes(t.arbre))) t.arbre = null; if (t.arbre) n.set(t.arbre, (n.get(t.arbre) || 0) + 1); } for (const b of V) { const t = b.tache, m = b.membres[0]; if (t.arbre || !m) continue; let r = null, w = 1e9; for (const a of L) { const d = Math.hypot(a.x - m.x, a.z - m.z) + (n.get(a) || 0) * 16; if (d < w) { w = d; r = a; } } if (!r) continue; n.set(r, (n.get(r) || 0) + 1); t.arbre = r; const q = Math.atan2(m.x - r.x, m.z - r.z) + (n.get(r) - 1) * .7; t.p = [r.x + S(q) * 4.2, r.z + C(q) * 4.2]; t.vers = [r.x, r.z]; t.i = 1; t.n = 2; b.route = []; b.but_ = null; } }
    for (const b of V) { const t = b.tache, m = b.membres[0], a = t.arbre; if (!a || !m || !t.p || Math.hypot(m.x - t.p[0], m.z - t.p[1]) > 1.8) continue; const eau = this.eau > 0; if (eau) this.eau = Math.max(0, this.eau - .22 * dt); a.eteint = Math.min(1, a.eteint + dt * (eau ? .22 : .07)); if (R() < dt * 1.3 && eau) { for (let i = 0; i < 8; i++) this.fx.un?.(m.x, m.y + 1.5, m.z, (a.x - m.x) * 1.0 + (R() - .5) * 1.6, 3.6 + R() * 2, (a.z - m.z) * 1.0 + (R() - .5) * 1.6, .8, -9, .16, .30, .62, .80, .88, .85); this.son.jouer('depose', m.x, m.z); } }
  },
  photoForet() { return this.M.arbres.filter(a => a.suie > .05 || a.feu > 0).map(a => [cle(a), Math.round(Math.max(a.suie || 0, a.feu > 0 ? .9 : 0) * 10) / 10]); },
  restaurerForet(P) { if (!P?.length) return; const M = new Map(this.M.arbres.map(a => [cle(a), a])); for (const [k, s] of P) { const a = M.get(k); if (a) this.calciner(a, s); } },
};
