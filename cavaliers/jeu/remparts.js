// Les remparts : les archers montent par les escaliers de pierre, suivent le chemin de ronde et tirent d'en haut.
import { hauteur } from './monde.js';
import { chemin, pointLibre, longueur, droit } from './bataille.js';

const R = Math.random, borne = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2, angle = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
// distance le long du chemin de ronde, par le plus court côté ; signe : le sens
const ecart = (ro, i, j) => { let d = ro.cum[j] - ro.cum[i]; if (d > ro.total / 2) d -= ro.total; if (d < -ro.total / 2) d += ro.total; return d; };
const suite = (ro, i, j) => { const n = ro.P.length, s = ecart(ro, i, j) < 0 ? -1 : 1, L = []; for (let k = i, g = 0; g <= n; g++, k = (k + s + n) % n) { const p = ro.P[k]; L.push([p[0], p[1], p[2], k]); if (k === j) break; } return L; };

export const Remparts = {
  preparerRemparts() { this.rondes = []; if (this.M.ronde) this.ajouterRonde(this.M.ronde, this.M.marches, null); },
  ajouterRonde(P, marches, bati) {
    const n = P.length, cum = [0]; for (let i = 0; i < n; i++) { const q = P[(i + 1) % n]; cum.push(cum[i] + Math.hypot(q[0] - P[i][0], q[1] - P[i][1])); }
    const ro = { P, cum, total: cum[n], occ: new Array(n).fill(null), bati }; ro.marches = marches.map(pts => { const q = pts[pts.length - 1]; let m = 1e9, k = 0; P.forEach((p, i) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < m) { m = d; k = i; } }); return { pts, k, pied: pointLibre(pts[0][0], pts[0][1]) }; }); this.rondes.push(ro); if (bati) bati.ronde = ro; return ro;
  },
  // la forteresse d'un joueur : même principe, l'escalier est dans la cour
  rondeForteresse(b) {
    const E = 1.25, r = 9.4, h = 6.4, c = Math.cos(b.ry), s = Math.sin(b.ry), W = (x, z, y) => [b.x + (x * c + z * s) * E, b.z + (z * c - x * s) * E, y === null ? null : b.y + y * E], P = [];
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), nx = sa * c + ca * s, nz = ca * c - sa * s; for (let u = -6.0; u <= 6.01; u += 1.2) { const q = W(u * ca + r * sa, r * ca - u * sa, h); P.push([...q, nx, nz, k === 0 && Math.abs(u) < 3.2 ? 0 : 1]); } P.push([...W(r * ca + r * sa, r * ca - r * sa, h), nx, nz, 0]); }
    this.ajouterRonde(P, [[W(0, r + 4.4, null), W(0, r + 1.5, .1), W(0, r - 2.6, .1), W(-1.4, r - 2.3, .2), W(-6.2, r - 2.3, h), W(-6.2, r, h)]], b);
  },
  perdreRonde(q) { const ro = q.ronde; this.rondes = this.rondes.filter(o => o !== ro); for (const b of this.bats) { if (b.ro !== ro) continue; for (const a of b.membres) if (a.sur) { const h = hauteur(a.x, a.z), y = a.y; a.sur = false; a.rail = null; a.y = h; this.projeter(a, a.x - q.x > 0 ? .6 : -.6, a.z - q.z > 0 ? .6 : -.6, 3); a.ty = Math.max(.05, y - h); } b.ro = null; b.haut = false; b.ordre = 'garder'; [b.x, b.z] = pointLibre(...b.centre()); b.poste = [b.x, b.z]; b.route = []; } },
  // le chemin de ronde le plus proche d'une armée
  rondeProche(x, z) { let m = 1e9, r = null; for (const ro of this.rondes || []) for (const p of ro.P) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < m) { m = d; r = ro; } } return r; },
  liberer(b) { for (const ro of this.rondes || []) for (let i = 0; i < ro.occ.length; i++) if (ro.occ[i] === b) ro.occ[i] = null; },

  monter(b, ro, x, z) {
    if (b.T.famille !== 'arc' || !ro) return false; const n = b.membres.length, L = []; let s = 0, m = 1e9; this.liberer(b); ro.P.forEach((p, i) => { if (!p[5] || ro.occ[i]) return; L.push(i); const d = Math.hypot(p[0] - x, p[1] - z); if (d < m) { m = d; s = i; } }); if (L.length < n) return false;
    L.sort((i, j) => Math.abs(ecart(ro, s, i)) - Math.abs(ecart(ro, s, j))); const choix = L.slice(0, n); for (const i of choix) ro.occ[i] = b;
    const dessus = b.membres.filter(a => a.sur), memes = dessus.length && b.ro === ro; if (dessus.length && !memes) { this.quitterMur(b); return false; }
    b.ordre = 'rempart'; b.cible = b.voulu = null; b.ro = ro; b.melee = false; b.capFin = undefined;
    // ceux qui sont déjà en haut glissent le long du mur, dans le même ordre
    if (memes) { const o = choix.sort((i, j) => ecart(ro, s, i) - ecart(ro, s, j)), D = dessus.sort((p, q) => ecart(ro, s, p.ri ?? b.esc.k) - ecart(ro, s, q.ri ?? b.esc.k)), bas = b.membres.filter(a => !a.sur); D.forEach((a, i) => { const p = o[i]; a.post = p; a.bas = false; if (a.rail && a.rk < a.ne) { a.rail = [...b.esc.pts.map(q => [...q, -1]), ...suite(ro, b.esc.k, p)]; } else { a.rail = suite(ro, a.ri ?? b.esc.k, p); a.rk = 0; a.ne = 0; } }); b.postes = o.slice(D.length); if (bas.length) { b.x = b.esc.pied[0]; b.z = b.esc.pied[1]; } return true; }
    let e = null; m = 1e9; b.recaler(); b.marche = false; for (const q of ro.marches) { const l = longueur(chemin(b.x, b.z, ...q.pied), b.x, b.z) + Math.abs(ecart(ro, q.k, s)) * 1.2; if (l < m) { m = l; e = q; } } b.esc = e; b.postes = choix.sort((i, j) => Math.abs(ecart(ro, e.k, j)) - Math.abs(ecart(ro, e.k, i))); b.poste = [...e.pied]; b.route = chemin(b.x, b.z, ...e.pied); b.haut = false; b.dernM = 0; return true;
  },
  // un archer arrivé au pied de l'escalier s'y engage, chacun son tour
  embarquer(a, b) {
    const e = b.esc; if (!e || !b.postes?.length || this.t - b.dernM < .44) return false; const d = Math.hypot(e.pied[0] - a.x, e.pied[1] - a.z); if (d > 3.4) return false; b.dernM = this.t; const p = b.postes.shift(); a.sur = true; b.haut = true; b.route = []; b.x = e.pied[0]; b.z = e.pied[1]; a.post = p; a.bas = false; a.ri = undefined; a.cible = null; a.det = null; a.rail = [...e.pts.map(q => [...q, -1]), ...suite(b.ro, e.k, p)]; a.ne = e.pts.length; a.rk = 0; return true;
  },
  // ordre de quitter le mur : on redescend par l'escalier le plus proche
  quitterMur(b) {
    if (!b.ro) return false; this.liberer(b); b.voulu = null; b.postes = []; const S = b.membres.filter(a => a.sur), ro = b.ro; if (!S.length) { b.haut = false; return false; } let e = b.esc, m = 1e9; if (!S.some(a => a.rail && a.rk < a.ne)) for (const q of ro.marches) { let l = 0; for (const a of S) l += Math.abs(ecart(ro, a.ri ?? q.k, q.k)); if (l < m) { m = l; e = q; } } b.esc = e;
    for (const a of S) { if (a.bas) continue; const dansEsc = a.rail && a.rk < a.ne; a.rail = dansEsc ? a.rail.slice(0, Math.max(1, a.rk)).reverse() : [...suite(ro, a.ri ?? e.k, e.k), ...[...e.pts].reverse().map(q => [...q, -1])]; a.rk = 0; a.ne = 0; a.bas = true; a.cible = null; a.fleche = null; } [b.x, b.z] = e.pied; b.trace = []; b.marche = false; b.haut = true; b.melee = false; return true;
  },
  rempart(a, b, dt) {
    const P = a.rail; let cv, v = 0;
    if (P) {
      const q = P[a.rk], y = q[2] ?? hauteur(q[0], q[1]), dx = q[0] - a.x, dz = q[1] - a.z, dy = y - a.y, h = Math.hypot(dx, dz), l = Math.hypot(h, dy); v = Math.abs(dy) > h * .35 ? 2.5 : 4.3; if (h > .05) { a.dc = Math.atan2(dx, dz); } cv = a.dc ?? a.cap; const s = Math.sin(cv), c = Math.cos(cv);
      for (const m of b.membres) if (m !== a && m.sur && m.rail) { const ex = m.x - a.x, ez = m.z - a.z, av = ex * s + ez * c; if (av > .05 && av < 1.0 && Math.abs(ex * c - ez * s) < .5 && Math.abs(m.y - a.y) < 1.6 && m.bas === a.bas) { v *= .35; break; } }
      const p = Math.min(l, v * dt); if (l > .001) { a.x += dx / l * p; a.z += dz / l * p; a.y += dy / l * p; } if (l - p < .06) { if (q[3] >= 0) a.ri = q[3]; if (++a.rk >= P.length) { a.rail = null; if (a.bas) { a.bas = false; a.sur = false; a.ri = undefined; a.y = hauteur(a.x, a.z); } } }
    } else if (a.sur) {
      const p = b.ro?.P[a.post]; if (p) { a.x += (p[0] - a.x) * Math.min(1, dt * 5); a.z += (p[1] - a.z) * Math.min(1, dt * 5); a.y += (p[2] - a.y) * Math.min(1, dt * 5); cv = Math.atan2(p[3], p[4]); } let e = a.cible; const po = this.portee(b);
      if (b.cible && !b.cible.mort) { a.chx = (a.chx || 0) - dt; if (!e || e.mort || e.pv <= 0 || e.etat && e.etat !== 'vif' || a.chx <= 0) { a.chx = .7 + R() * .5; e = null; if (!b.cible.membres) e = b.cible; else { let m = 1e9; for (const q of b.cible.membres) { if (q.etat !== 'vif') continue; const d = (q.x - a.x) ** 2 + (q.z - a.z) ** 2 + R() * 240; if (d < m) { m = d; e = q; } } } a.cible = e; } if (e) { const ex = e.x - a.x, ez = e.z - a.z; if (Math.hypot(ex, ez) - (e.r || 0) < po + 4) { cv = Math.atan2(ex, ez); if (a.rech <= 0) { const T = a.T; a.rech = T.cad * (.85 + R() * .3); a.coup = a.duree = 1.5; a.clB = ''; this.anim(a, 'tir', .12); a.fleche = { e, t: .96 }; } } } } else a.cible = null;
    }
    a.v = v; a.vx = Math.sin(cv ?? a.cap) * v; a.vz = Math.cos(cv ?? a.cap) * v; a.cap += borne(angle((cv ?? a.cap) - a.cap), -8 * dt, 8 * dt);
  },
};
