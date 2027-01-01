// Les archers se tiennent loin de la mêlée. Quand une troupe de corps à corps approche, ils décrochent avant d'être au contact,
// de préférence derrière des boucliers amis, se retournent et reprennent le tir. Ils laissent aussi passer devant ceux qui portent un bouclier.
import { chemin, droit, estLibre, gorge, separes } from './bataille.js';

const S = Math.sin, C = Math.cos, borne = (v, a, b) => v < a ? a : v > b ? b : v, RYTHME = .35;
const PRES = { inf: 14, cav: 20, geant: 21 }, LOIN = { inf: 23, cav: 25, geant: 29 }; // du bord de la troupe à l'homme le plus proche : en deçà du premier on décroche, jusqu'au second ; l'ennemi, moins prudent, attend davantage et ne se sauve pas devant les chevaux
const genre = e => e.T.geant || e.T.corps > 2 ? 'geant' : e.cav ? 'cav' : 'inf';
const BRAS = [0, .4, -.4, .8, -.8, 1.2, -1.2, 1.57, -1.57];

export const Archers = {
  garderDistance(dt) {
    if ((this.arcT = (this.arcT || 0) - dt) > 0) return; this.arcT = RYTHME; let N = null;
    for (const b of this.bats) {
      if (b.T.famille !== 'arc' || b.civ || b.mort || !b.membres.length) continue;
      if (b.recul && (b.ordre === 'aller' || !b.route.length || this.t > b.recul.t)) { if (b.ordre !== 'aller') b.route = []; b.recul = null; b.recN = this.t + 1.8; }
      b.pasA = 1; if (b.haut || b.cache || b.dort || b.fige || b.main || b.cerne || b.garde || b.deroute || b.decor || b.nef || b.gr || b.peur > 0 || b.egare > 0 || b.ordre !== 'garder' && b.ordre !== 'attaquer' && b.ordre !== 'assaut') continue;
      this.veillerArc_(b, N ??= [this.corpsACorps_(0), this.corpsACorps_(1)]);
    }
  },
  // les troupes de chaque camp qui se battent de près
  corpsACorps_(camp) { return this.bats.filter(e => !!e.camp === !!camp && e.T.famille !== 'arc' && !e.T.cata && !e.civ && !e.mort && !e.cache && !e.dort && !e.paix && !e.haut && !e.nef && !e.decor && e.membres.length); },
  // du point (x, z) à l'homme le plus proche de cette troupe, bord à bord
  bord_(e, x, z, r) { let m = 1e9; const n = e.membres.length > 8 ? 2 : 1; for (let i = 0; i < e.membres.length; i += n) { const a = e.membres[i], d = (a.x - x) ** 2 + (a.z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m) - r - (e.T.corps || 0); },
  veillerArc_(b, N) {
    const [x, z] = b.centre(), r = this.terrain(b), po = this.portee(b) * .95 - r, D = []; let pire = null, urgent = 0;
    for (const e of N[b.camp ? 0 : 1]) { if (e.deroute || Math.abs(e.x - x) > 80 || Math.abs(e.z - z) > 80) continue; const d = this.bord_(e, x, z, r); if (d > 52 || separes(x, z, ...e.centre(), e.camp)) continue; const g = genre(e), p = PRES[g] * (b.camp ? 1 : .6) + (e.cible === b && e.v > 1 ? g === 'cav' ? 24 : 4 : 0) - (b.mode === 'defense' ? 5 : 0), u = p - d; D.push([e, d, g, Math.min(LOIN[g], po - (e.T.corps ? 0 : this.terrain(e) * .9))]); if (u > urgent && (b.camp || g !== 'cav')) { urgent = u; pire = D[D.length - 1]; } }
    if (!D.length) return; const amis = N[b.camp ? 1 : 0].filter(q => q !== b && !q.deroute && !q.T.geant && q.membres.length > 3); if (D.some(q => q[1] < q[3] + 4)) b.tenA = this.t + 3;
    if (b.recul && b.recul.l > 3 && D.every(q => q[1] > q[3])) b.recul.t = 0; // assez loin : on se retourne
    if (!pire) { // personne ne presse : en montant à l'attaque, on reste derrière ceux qui portent un bouclier
      const c = b.cible?.membres ? b.cible : null; if (c && b.route.length && !b.melee) { const [u, w] = c.centre(), l = Math.hypot(u - x, w - z); if (l < 85 && amis.some(q => !q.melee && q.route.length && Math.hypot(q.x - x, q.z - z) < 34 && Math.hypot(q.x - u, q.z - w) > l - 9)) b.pasA = .55; } return;
    }
    if (pire[1] < 4 && !(b.aidT > this.t)) this.appelerAide_(b, x, z, pire[0], amis); if (b.recul || this.t < (b.recN || 0) && pire[1] > 2) return;
    // devant des chevaux lancés, courir ne sert à rien : on tire, ou l'on se colle aux boucliers s'ils sont tout près
    if (pire[2] === 'cav' && pire[0].cible === b && (pire[1] < 13 || amis.some(q => { const [u, w] = q.centre(); return Math.hypot(u - x, w - z) < this.terrain(q) + r + 6; }))) return;
    const P = this.placeArc_(b, x, z, r, D, pire, amis); if (!P) { b.recN = this.t + 1.2; return; }
    // en terrain nu, on ne se dérobe pas sans fin : l'infanterie qui court après eux finit par les rattraper
    b.sufA = Math.max(0, (b.sufA || 0) - (this.t - (b.sufT || 0)) / 11); b.sufT = this.t; if (!P.abri) { if (b.sufA > (b.camp ? 4 : 1.2)) { b.recN = this.t + 1; return; } b.sufA++; }
    if (b.mode === 'defense') { this.prendrePosture(b, this.gb ? '' : 'explore', true); b.repliT = this.t + 9; } b.repli = null; b.passe = null; b.recaler(P.x, P.z); b.marche = false; b.route = chemin(b.x, b.z, P.x, P.z, b.voie ?? b.camp); b.recul = { x: P.x, z: P.z, l: P.l, t: this.t + P.l / 4 + 2.5 }; b.melee = false; for (const a of b.membres) { a.cible = null; if (a.coup > 0 && !a.fleche) a.coup = 0; }
  },
  // rattrapés, ils appellent : la troupe libre la plus proche vient les dégager, puis retourne à sa place
  appelerAide_(b, x, z, e, amis) {
    b.aidT = this.t + 3; let m = 36, q = null; for (const f of amis) { if (f.cible === e) return; if (f.ordre !== 'garder' || f.melee || f.mode === 'defense' || f.main || f.garde || f.cerne || f.fige || f.recul) continue; const [u, w] = f.centre(), d = Math.hypot(u - x, w - z) - (f.cav ? 10 : 0); if (d < m && !separes(u, w, x, z, f.camp)) { m = d; q = f; } }
    if (!q) return; const p = q.secours?.p || [...q.centre(), q.cap]; q.attaquer(e); q.secours = { e, p };
  },
  // des chevaux arrêtés au milieu des archers : les fantassins n'attendent plus, ils marchent dessus
  enProie_(b, c) { const a = c.cible; return a?.membres && a !== b && a.T.famille === 'arc' && !a.camp === !b.camp && a.membres.length > 0 && c.v < 7 && this.bord_(c, ...a.centre(), this.terrain(a)) < 3; },
  // où se remettre à tirer : loin de tous, à portée, derrière des amis s'il y en a, sans marcher sur personne
  placeArc_(b, x, z, r, D, pire, amis) {
    const [e, d, g, lo] = pire, [ex, ez] = e.centre(); let ux = 0, uz = 0; for (const [q, l] of D) { if (l > 34) continue; const [u, w] = q.centre(), m = Math.hypot(x - u, z - w) || 1, k = 1 / Math.max(3, l + 4); ux += (x - u) / m * k; uz += (z - w) / m * k; } { const l = Math.hypot(ux, uz); if (l < .02) { ux = x - ex; uz = z - ez; } const m = Math.hypot(ux, uz) || 1; ux /= m; uz /= m; }
    const L = borne((lo - d + 2) * (e.cible === b && g === 'inf' ? 2.2 : 1), 9, 24), V = [], a0 = Math.atan2(ux, uz); for (const a of BRAS) for (const k of a ? [1, .7] : [1, .7, 1.35]) V.push([x + S(a0 + a) * L * k, z + C(a0 + a) * L * k]);
    for (const q of amis) { const [u, w] = q.centre(), l = Math.hypot(u - ex, w - ez) || 1, k = this.terrain(q) + r + (g === 'cav' ? 3 : 7); if (Math.hypot(u - x, w - z) < (g === 'cav' ? 52 : 42)) V.push([u + (u - ex) / l * k, w + (w - ez) / l * k]); }
    const portee = this.portee(b), c = b.cible && !b.cible.mort ? b.cible : e, [cx, cz] = c.membres ? c.centre() : [c.x, c.z], actuel = Math.min(...D.map(q => q[1] - q[3])); let m = -1e9, P = null;
    for (const [u, w] of V) {
      const l = Math.hypot(u - x, w - z); if (l < 5 || l > 52 || !estLibre(u, w) || gorge(u, w, 3) || !droit(b.x, b.z, u, w) && !droit(x, z, u, w)) continue;
      // le pire des écarts là-bas, et sur le chemin : on ne fuit pas en traversant l'ennemi
      let s = 0, pr = 1e9; for (const [q, , , h] of D) { const f = this.bord_(q, u, w, r), i = this.bord_(q, (x + u) / 2, (z + w) / 2, r); pr = Math.min(pr, f - h); if (i < Math.min(q === e ? d - 2 : 5, 5)) s -= 30; } if (pr < actuel + 3) continue; s += Math.min(pr, 2) * 1.6;
      let abri = false; for (const q of amis) { const [h, i] = q.centre(), t = this.terrain(q), v = Math.hypot(h - u, i - w); if (v < t + r + 1) s -= 14; const a = ex - u, o = ez - w, n = Math.hypot(a, o) || 1, av = ((h - u) * a + (i - w) * o) / n, la = Math.abs((h - u) * o - (i - w) * a) / n; if (av > t && av < n && la < t + 3) abri = true; } if (abri) s += g === 'cav' ? 16 : 7;
      for (const q of this.bats) { if (q === b || !q.camp !== !b.camp || q.T.famille !== 'arc' || q.haut) continue; const [h, i] = q.recul ? [q.recul.x, q.recul.z] : [q.x, q.z]; if (Math.hypot(h - u, i - w) < this.terrain(q) + r) s -= 10; }
      s -= Math.max(0, Math.hypot(u - cx, w - cz) - (c.r || c.T?.corps || 0) - portee * .95) * .8 + l * .12; if (s > m) { m = s; P = { x: u, z: w, l, abri }; }
    }
    return P && !(g === 'cav' && e.cible === b && !P.abri) ? P : null;
  },
};
