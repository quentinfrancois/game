// Une troupe ou un homme qui n'avance plus s'en rend compte, et cherche une autre solution, de la plus simple à la plus radicale :
// contourner la cohue, demander aux siens de libérer le passage, passer en file de profil, reculer pour prendre un autre chemin, et s'il n'y a vraiment plus de place, s'arrêter là.
import { bloque } from './monde.js';
import { plein } from './empreintes.js';
import { chemin, pointLibre, droit, longueur, foule, gorge } from './bataille.js';

const S = Math.sin, C = Math.cos, R = Math.random, TAU = 6.28319, PAS = .5, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export const Debrouille = {
  seDebrouiller(dt) {
    if (this.fin || this.tisFige) return; this.dbN = (this.dbN || 0) + 1; this.dbT = (this.dbT || 0) + dt; const pas = Math.max(1, Math.round(PAS / Math.max(.004, dt))), k = this.dbN % pas;
    for (const b of this.bats) {
      if (b.hab || b.cache || b.haut || b.dort || b.fige || b.main || b.decor || b.mort || b.cerne || b.sauvage || b.T.titan || b.T.creature || b.aileC !== undefined || b.ordre === 'rempart' || b.ordre === 'defile' || !b.membres.length) continue;
      if (b.id % pas === k) this.guetterTroupe_(b); if (b.membres.length > 1) for (const a of b.membres) if (!a.but_ && (b.id * 3 + a.i) % pas === k) this.guetterHomme_(a, b);
    }
    if (this.cedes_?.length) this.cedes_ = this.cedes_.filter(q => this.revenir_(q));
  },
  /* ----- la cohue : combien d'hommes par case, pour ne pas y ajouter les siens ----- */
  compterFoule_() { if (this.t - (this.foT ?? -9) < .4) return; this.foT = this.t; foule.vider(); for (const b of this.bats) { if (b.cache || b.haut || b.dort) continue; const p = b.cav ? 2 : 1; for (const a of b.membres) if (!a.sur) foule.noter(a.x, a.z, a.v < 1 ? p * 3 : p); } },
  // un chemin qui évite la cohue ; ses propres hommes ne le gênent pas
  cheminSans_(b, x0, z0, x1, z1, k) { this.compterFoule_(); const L = b ? b.membres.map(a => [a.x, a.z, (a.v < 1 ? 3 : 1) * (b.cav ? 2 : 1)]) : null; if (L) for (const [x, z, p] of L) foule.noter(x, z, -p); foule.poids = k; let q; try { q = chemin(x0, z0, x1, z1, b ? b.camp : 1); } finally { foule.poids = 0; if (L) for (const [x, z, p] of L) foule.noter(x, z, p); } return q; },

  /* ----- la troupe ----- */
  guetterTroupe_(b) {
    const V = b.dbr ??= { n: 0, t: this.t, x: b.x, z: b.z, r: 1e9, tr: this.t }, [x, z] = b.centre(), but = b.route.at(-1); if (!isFinite(x)) return;
    const occupe = !but || b.attP > this.t || b.repli || b.melee && b.cible || b.membres.some(a => a.coup > 0) || b.gr && b.gr.v < .4; if (occupe) { V.n = 0; V.t = V.tr = this.t; V.x = x; V.z = z; V.r = 1e9; return; }
    if (this.t - V.t < 2) return; const fait = Math.hypot(x - V.x, z - V.z); V.t = this.t; V.x = x; V.z = z; let bute = fait < 1.5;
    // elle bouge, mais tourne en rond : au bout de dix secondes, le but n'est pas plus proche
    if (!bute && this.t - V.tr > 10) { const r = longueur(b.route, x, z); if (V.bx !== undefined && Math.hypot(but[0] - V.bx, but[1] - V.bz) < 6 && r > V.r - 4 && r > 12) bute = true; V.r = r; V.tr = this.t; V.bx = but[0]; V.bz = but[1]; }
    if (!bute) { if (fait > 3) V.n = 0; return; } if (b.gr && ++V.gn < 2) return; V.gn = 0; V.n++; this.issueTroupe_(b, V.n, x, z, but);
  },
  issueTroupe_(b, n, x, z, but) {
    const d = Math.hypot(but[0] - x, but[1] - z), T = this.terrain(b); this.nIssue = (this.nIssue || 0) + 1; if (b.cible?.membres) { const [p, q] = b.cible.centre(); if (Math.hypot(p - x, q - z) < 45) { n = Math.min(n, 1); b.dbr.n = 1; } } // au combat, elle cherche un autre passage mais ne bouscule pas les siens
    if (b.gr) { but = b.gr.fin?.[b.gi] || but; b.gr = null; } // le cadre commun ne passe pas ici : elle finit la route seule
    // presque arrivée, et la place est prise : elle s'installe là
    if ((d < T + 4 && n > 1 || d < T * 1.6 + 8 && n > 4) && !gorge(x, z, T)) { // jamais dans une porte : ceux de derrière ne passeraient plus
      if (b.ordre === 'aller') { b.ordre = 'garder'; if (b.capFin !== undefined && !b.cav) b.cap = b.capFin; if (b.puis) { const c = b.puis; b.puis = null; if (!c.mort) return b.attaquer(c); } } b.route = []; b.marche = false; [b.x, b.z] = b.cav ? [x, z] : pointLibre(x, z); b.poste = [b.x, b.z]; b.plS = null; if (!b.cav) { b.col = b.colMax; b.ranger(b.cap); } b.dbr.n = 0; return; }
    // d'où repartir : l'homme le plus au centre, sur un sol libre
    const a0 = b.membres.reduce((m, a) => Math.hypot(a.x - x, a.z - z) < Math.hypot(m.x - x, m.z - z) ? a : m), [u, v] = pointLibre(a0.x, a0.z); let L = this.cheminSans_(b, u, v, but[0], but[1], [0, .6, 1.2, 2, 4][Math.min(4, n)]);
    if (n >= 2) this.faireCeder_(b, u, v, L, n); if (n >= 3) { b.filT = b.forceT = this.t + 9; for (const a of b.membres) a.minceT = this.t + 9; }
    // rien n'y fait : on recule vers l'endroit le plus dégagé, et l'on repart par un autre chemin
    if (n >= 4) { const q = this.placeDegagee_(u, v, 8, 18, b, L[0]); if (q) L = [q, ...this.cheminSans_(b, q[0], q[1], but[0], but[1], 6)]; b.dbr.n = 1; b.forceT = this.t + 6; }
    b.x = u; b.z = v; b.trace = []; b.route = L; b.marche = false; b.passe = null; b.cot = 0; b.att_ = 0; b.im = 0; b.coince = 0; if (b.cav) { b.cap = Math.atan2(L[0][0] - u, L[0][1] - v); b.v = Math.max(b.v, 2.5); } if (b.cible) { const q = b.cible.membres ? b.cible.centre() : but; b.sC = b.cible; b.sX = q[0]; b.sZ = q[1]; b.sT = this.t + 6; }
  },
  // le point le plus vide des environs, qu'on rejoint tout droit
  placeDegagee_(x, z, r0, r1, b, evite) {
    this.compterFoule_(); let m = 1e9, p = null; for (let r = r0; r <= r1; r += 5) for (let k = 0; k < 14; k++) { const w = k / 14 * TAU, u = x + S(w) * r, v = z + C(w) * r; if (bloque(u, v) || plein(u, v) || !droit(x, z, u, v)) continue; let g = r * .15; for (let i = 0; i < 6; i++) { const q = i / 6 * TAU, a = u + S(q) * 4, c = v + C(q) * 4; g += bloque(a, c) ? 2 : foule.lire(a, c) * .7; } g += foule.lire(u, v); if (evite) { const l = Math.hypot(evite[0] - x, evite[1] - z) || 1; g += Math.max(0, ((evite[0] - x) * S(w) + (evite[1] - z) * C(w)) / l) * 5; } if (g < m) { m = g; p = [u, v]; } } return p;
  },
  /* ----- laisser passer ----- */
  // les troupes amies au repos en travers du chemin se rangent sur le côté ; elles reviennent ensuite, sauf si elles bouchaient une porte
  faireCeder_(b, x, z, L, n) {
    const rb = this.terrain(b), P = [[x, z]]; let l = 0; for (const q of L) { const p = P.at(-1), e = Math.hypot(q[0] - p[0], q[1] - p[1]), c = Math.min(1, (26 - l) / (e || 1)); P.push([p[0] + (q[0] - p[0]) * c, p[1] + (q[1] - p[1]) * c]); l += e; if (l > 26) break; }
    const loin = (u, v) => { let m = 1e9; for (let i = 1; i < P.length; i++) { const [a, c] = P[i - 1], dx = P[i][0] - a, dz = P[i][1] - c, t = Math.max(0, Math.min(1, ((u - a) * dx + (v - c) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(u - a - dx * t, v - c - dz * t)); } return m; };
    for (const q of this.bats) {
      if (q === b || q.camp !== b.camp || q.civ || q.cache || q.haut || q.dort || q.decor || q.main || q.cerne || q.T.titan || q.T.creature || q.aileC !== undefined || q.melee || q.cible || q.route.length || q.ordre !== 'garder' || !q.membres.length || q.cedeT > this.t || !this.posee(q)) continue;
      const [u, v] = q.centre(), rq = this.terrain(q); if (loin(u, v) > rq + Math.min(rb, 4) * .6) continue; let m = 1e9, p = null;
      for (let r = 4; r <= 30; r += 4) for (let k = 0; k < 16; k++) { const w = k / 16 * TAU, X = u + S(w) * r, Z = v + C(w) * r, e = loin(X, Z); if (e < rq + Math.min(rb, 5) + 1 || r > m || bloque(X, Z) || gorge(X, Z, rq)) continue; let g = r; for (let i = 0; i < 8 && g < m; i++) if (!droit(X, Z, X + S(i * .785) * rq * .8, Z + C(i * .785) * rq * .8)) g += 5; if (g >= m || !droit(u, v, X, Z) && longueur(chemin(u, v, X, Z, q.camp), u, v) > r * 2.2) continue; for (const o of this.bats) if (o !== q && o.camp === q.camp && !o.civ && !o.haut && o.membres.length > 1) { const [a, c] = o.centre(), f = this.terrain(o) + rq; if (Math.hypot(a - X, c - Z) < f * .9) { g = 1e9; break; } } if (g < m) { m = g; p = [X, Z]; } }
      if (!p) continue; const cap = q.cap, etroit = !!gorge(u, v, rq) || !!this.bouchait_(u, v), d0 = [...(q.poste || [u, v])]; q.aller(p[0], p[1], cap); q.cedeT = this.t + 8; this.nCede = (this.nCede || 0) + 1; if (!etroit) (this.cedes_ ??= []).push({ q, b, x: d0[0], z: d0[1], cap, px: q.poste[0], pz: q.poste[1], t: this.t }); if (n < 3) return;
    }
  },
  // un passage étroit : des murs des deux côtés, à moins de huit mètres
  bouchait_(x, z) { for (let i = 0; i < 4; i++) { const s = S(i * .785), c = C(i * .785); let k = 0; for (const e of [1, -1]) for (let r = 1; r < 8; r++) if (bloque(x + s * e * r, z + c * e * r)) { k++; break; } if (k > 1) return true; } return false; },
  revenir_({ q, b, x, z, cap, px, pz, t }) { if (q.mort || !q.membres.length || this.t - t > 45) return false; if (this.t - t < 6) return true; if (q.ordre !== 'garder' && !(q.ordre === 'aller' && q.route.length) || q.cible || Math.hypot(q.poste[0] - px, q.poste[1] - pz) > 1.5) return false; /* un autre ordre est venu */ if (!b.mort && b.membres.length) { const [u, v] = b.centre(); if (Math.hypot(u - x, v - z) < this.terrain(b) + this.terrain(q) + 3) return true; } q.aller(x, z, cap); return false; },

  /* ----- l'homme ----- */
  guetterHomme_(a, b) {
    if (a.minceT !== undefined) { a.mince = a.minceT > this.t; if (!a.mince) a.minceT = undefined; } if (a.etat !== 'vif' || a.sur || a.rail || a.culb || a.coup > 0 || a.degage || a.sortie || a.T.geant || a.vole) { a.dbr = null; return; }
    let P; if (b.cav) { const [ox, oz] = b.place(a.i), s = S(b.cap), c = C(b.cap); P = [b.x + ox * c + oz * s, b.z - ox * s + oz * c]; } else P = this.poste(b, a); const d = Math.hypot(P[0] - a.x, P[1] - a.z), marche = b.route.length > 0, V = a.dbr ??= { n: 0, t: this.t, x: a.x, z: a.z };
    if (d < (marche ? 6 : b.cav ? 3.2 : 2.4) || a.cible && a.cible.x !== undefined && Math.hypot(a.cible.x - a.x, a.cible.z - a.z) < 8 || b.melee && b.cible?.membres && d < 9) { V.n = 0; V.t = this.t; V.x = a.x; V.z = a.z; return; }
    if (this.t - V.t < 1.4) return; const fait = Math.hypot(a.x - V.x, a.z - V.z); V.t = this.t; V.x = a.x; V.z = a.z; if (fait > .9) { V.n = Math.max(0, V.n - 1); return; } V.n++; this.issueHomme_(a, b, P, d, V, marche);
  },
  issueHomme_(a, b, P, d, V, marche) {
    this.nSeul = (this.nSeul || 0) + 1; const suivre = (k, L) => { if (this.budget < 1) { V.n--; return; } this.budget--; L = [...(L ? [L] : []), ...this.cheminSans_(null, ...(L || [a.x, a.z]), P[0], P[1], k)]; a.det = L.shift(); a.suite = L; a.libT = this.t + 3.5; }, n = V.n;
    if (n === 1) { if (!marche && !b.cav && !(b.rangT > this.t)) { b.rangT = this.t + 4; b.ranger(b.cap); return; } /* un camarade est mieux placé que lui : ils échangent leurs places */ return suivre(.8); }
    if (n === 2) { a.minceT = this.t + 5; a.mince = true; return suivre(1.5); } // de profil, l'épaule en avant
    if (n < 5) { a.minceT = this.t + 6; a.mince = true; const q = this.placeDegagee_(a.x, a.z, 2, 7, b, P); return q ? suivre(3, q) : undefined; } // il recule et tente ailleurs
    // plus rien ne passe : il joue des coudes, tombe, et se relève de l'autre côté
    V.n = 1; if (!this.trebucher(a, P[0] - a.x, P[1] - a.z) && !marche && d < 14) { b.plS = null; }
  },
};
