// La campagne : une mission est une suite d'étapes, lues une à une. L'histoire se dit dans une bulle, avec le visage de celui qui parle (recitvue.js).
import { hauteur, obstacle, decouvrir } from './monde.js';
import { PREMIER } from './premier.js';

// les missions que l'on sait jouer, par leur clé
export const RECITS = { plage: PREMIER };
const R = Math.random, CHIFFRES = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];
export const romain = n => CHIFFRES[n] || String(n);

export const Recits = {
  /* ----- ouvrir la mission ----- */
  // la plaine se vide des peuples de l'histoire libre : la mission pose les siens
  // o : la mission gardée en mémoire, que l'on reprend où elle en était
  ouvrirRecit_(o) {
    const m = RECITS[this.ch.histoire]; if (!m) return false; this.recit = { m, k: -1, t: 0, T: 0, ping: 0, dit: '', vu: {} }; this.proch = this.renfort = 9e9; this.moulins ??= [];
    for (const b of [...this.bats]) if (!b.camp && !b.haut) this.retirer(b); this.creatures = [];
    for (const b of this.batis) if (b.genre === 'hutte') { b.mort = true; decouvrir(b.x, b.z); obstacle(b.x, b.z, 5.2, -1); this.M.detacher(b.mesh); b.mesh.visible = false; } this.batis = this.batis.filter(b => !b.mort);
    m.preparer?.(this, this.recit, o); return true;
  },
  // à garder : l'étape, ce qui a été dit, et le rôle de chaque troupe (b.role_, rangé avec elle)
  photoRecit_() { const r = this.recit; return { k: r.k, t: Math.round(r.t), T: Math.round(r.T), vu: r.vu, guide: r.guide, justes: this.justes || 0, ...r.m.photo?.(this, r) }; },
  reprendreRecit_(o) { const r = this.recit; if (!r || !o) return; r.k = o.k; r.t = o.t; r.T = o.T; r.vu = o.vu || {}; r.guide = o.guide; r.ping = 2; r.dit = ''; this.justes = o.justes || 0; for (const b of this.bats) if (b.role_ && !b.camp && b.garnison) { b.ordre = 'garder'; b.poste = b.centre(); } r.m.reprendre?.(this, r, o); },

  /* ----- le fil des étapes ----- */
  menerRecit_(dt) {
    const r = this.recit; r.t += dt; r.T += dt; this.t0 += dt; this.traitsDivins(dt); this.foudroyer(dt); r.m.pas?.(this, r, dt); if (this.fin || r.k < 0) return; const E = r.m.etapes[r.k]; if (!E) return;
    E.pas?.(this, r, dt); if (this.fin) return; const s = E.texte.call ? E.texte(this, r) : E.texte; if (s !== r.dit) { r.dit = s; this.obj([E.titre, s], 0, 0); } this.objectif.p = E.p ? E.p(this, r) : undefined;
    if ((r.ping -= dt) < 0) { r.ping = 14; const q = E.vers?.(this, r); if (q) this.dire('ping', q); } if (E.fait(this, r)) this.etape_(r.k + 1);
  },
  etape_(k) { const r = this.recit, E = r.m.etapes[k]; r.m.etapes[r.k]?.fin?.(this, r); if (r.k >= 0) this.son.jouer('pret'); r.k = k; r.t = 0; r.dit = ''; r.ping = 2; if (!E) return; E.debut?.(this, r); },
  // une seule fois dans la mission
  uneFois_(c) { const V = this.recit.vu; return V[c] ? false : V[c] = true; },

  /* ----- ce que la mission fait au monde ----- */
  // L : les répliques, [qui, ce qu'il dit, { choix, t }] ; fin reçoit le choix touché
  parler(L, fin, o) { this.dire('bulle', { L, fin, ...o }); },
  carton(o) { this.dire('carton', o); },
  noircir(v) { this.dire('noir', v); },
  // une troupe ennemie marche sur la cité, ou garde sa place
  sortie_R(L, x, z, but = this.donjon) { const B = L.map((t, i) => { const b = this.creer(t, 0, x + ((i % 3) - 1) * 9, z - (i / 3 | 0) * 8, 0); b.but = but; b.ordre = 'assaut'; b.dec = [((i % 3) - 1) * 9, 0]; b.route = []; return b; }); this.rassembler(B, but); return B; },
  poster_(t, x, z, cap = 0, n) { const b = this.creer(t, 0, x, z, cap, n); b.ordre = 'garder'; b.poste = [x, z]; b.garnison = true; return b; },
  // un figurant de cinéma : il ne combat pas, il joue sa scène
  figurant_(T, geo, x, z, cap, cl, o) { return { T, geo, camp: 1, x, z, y: hauteur(x, z), cap, etat: 'vif', pv: 1, ty: 0, tang: 0, roul: 0, ech: 1.42, eclat: 0, v: 0, id: 7000 + (R() * 900 | 0), clA: cl, clB: cl, phA: 0, phB: R(), mx: 1, seul: true, teinte: null, sou: [R() * 6, 0, 0, 0], al: 'idle', alA: 'idle', chA: 0, chB: 0, chM: 1, ...o }; },
  // d'où filmer un lieu sans qu'un arbre ou une troupe passe devant : on tourne autour, à bonne distance, et l'on garde la vue la plus dégagée
  degager_(x, y, z, d, h, vers = 0, ecart = 1.4) {
    let m = -1e9, r = null; const A = [...this.M.arbres.filter(a => !a.mort).map(a => [a.x, a.z, 3.2 * (a.ech || 1), 10 * (a.ech || 1)]), ...this.bats.filter(b => !b.mort && !b.cache && b.membres.length).map(b => [...b.centre(), 2 + Math.sqrt(b.membres.length), 3.5])].filter(a => Math.hypot(a[0] - x, a[1] - z) < d + 9);
    for (let a = vers - ecart; a <= vers + ecart; a += .1) { const X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d, Y = Math.max(y + h, hauteur(X, Z) + 3), dx = X - x, dz = Z - z; let libre = 7; for (const [u, v, l, ht] of A) { const k = Math.min(1, Math.max(0, ((u - x) * dx + (v - z) * dz) / (d * d))), o = Math.hypot(u - x - dx * k, v - z - dz * k) - l; if (o < libre && y + (Y - y) * k < hauteur(u, v) + ht) libre = o; } const s = libre - Math.abs(a - vers) * .8; if (s > m) { m = s; r = [X, Y, Z]; } }
    return r;
  },
  geste_F(f, cl, ph = 0) { if (f.clB === cl) return; f.clA = f.clB; f.phA = f.phB; f.clB = cl; f.phB = ph; f.mx = 0; },
};
