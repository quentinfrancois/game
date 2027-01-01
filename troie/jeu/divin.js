// Les pouvoirs des dieux suivent le trait que l'on dessine : un éclair qui court, une terre qui s'ouvre, un cercle qui protège.
import { hauteur } from './monde.js';

const R = Math.random, borne = (v, a, b) => v < a ? a : v > b ? b : v, lisse = (t, a, b) => { t = borne((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const SEUIL = 30, PORTEE = .55; // il faut un peu de faveur pour commencer, et chaque point de faveur donne un peu plus d'un demi-mètre de trait
export const TRAITS = {
  zeus: { nom: 'Foudre', dit: 'Dessine l’éclair de Zeus sur l’ennemi : des angles vifs !', parfait: 'Un éclair parfait ! Zeus lui-même applaudit.', bien: 'La foudre court le long de ton trait !', demo: [[-.5, -.42], [-.12, -.05], [-.30, .06], [.16, .16], [-.02, .28], [.46, .55]] },
  poseidon: { nom: 'Séisme', dit: 'Ouvre la terre d’un long trait bien droit sous l’ennemi.', parfait: 'La terre se déchire d’un seul coup !', bien: 'La terre s’ouvre !', demo: [[-.6, .22], [-.2, .08], [.2, -.06], [.6, -.2]] },
  athena: { nom: 'Égide', dit: 'Entoure tes troupes d’un cercle bien fermé.', parfait: 'Un cercle parfait : rien ne passera !', bien: 'L’égide se referme sur les tiens.', demo: Array.from({ length: 25 }, (_, i) => [Math.sin(i / 24 * 6.283) * .42, -Math.cos(i / 24 * 6.283) * .42]) },
  apollon: { nom: 'Flèches', dit: 'Balaie l’ennemi d’un grand geste : les flèches d’Apollon suivront.', parfait: 'Un geste ample : le ciel se couvre de flèches !', bien: 'Les flèches d’Apollon suivent ta main.', demo: Array.from({ length: 17 }, (_, i) => [-.6 + i / 16 * 1.2, Math.sin(i / 16 * 6.283) * .22]) },
  aphrodite: { nom: 'Charme', dit: 'Entoure l’ennemi d’un cercle bien fermé : il oubliera la guerre.', parfait: 'Un cercle parfait : ils ne savent même plus pourquoi ils se battent.', bien: 'Le charme opère.', demo: Array.from({ length: 25 }, (_, i) => [Math.sin(i / 24 * 6.283) * .42, -Math.cos(i / 24 * 6.283) * .42]) },
};
export const longueurT = P => { let s = 0; for (let i = 1; i < P.length; i++) s += dist(P[i - 1], P[i]); return s; };
// des points à intervalle régulier le long du trait
export function semer(P, pas) { const L = [P[0].slice()]; let r = pas; for (let i = 1; i < P.length; i++) { let a = P[i - 1], d = dist(a, P[i]); while (d >= r) { a = [a[0] + (P[i][0] - a[0]) / d * r, a[1] + (P[i][1] - a[1]) / d * r]; L.push(a); d = dist(a, P[i]); r = pas; } r -= d; } return L; }
// le trait réduit à ses vrais angles
export function epurer(P, e) { if (P.length < 3) return P; let m = 0, k = 0; const [a, b] = [P[0], P.at(-1)], l = dist(a, b) || 1e-6; for (let i = 1; i < P.length - 1; i++) { const d = Math.abs((b[0] - a[0]) * (a[1] - P[i][1]) - (a[0] - P[i][0]) * (b[1] - a[1])) / l, q = l < .5 ? dist(a, P[i]) : d; if (q > m) { m = q; k = i; } } return m > e ? [...epurer(P.slice(0, k + 1), e).slice(0, -1), ...epurer(P.slice(k), e)] : [a, b]; }
// la justesse du geste, de 0 à 1 : chaque dieu a son goût
export function justesse(d, P) {
  const L = longueurT(P); if (L < 4) return 0; const bout = dist(P[0], P.at(-1));
  if (d === 'zeus') { const E = epurer(P, Math.max(1, L * .035)); let n = 0; for (let i = 1; i < E.length - 1; i++) { const a = Math.atan2(E[i][0] - E[i - 1][0], E[i][1] - E[i - 1][1]), b = Math.atan2(E[i + 1][0] - E[i][0], E[i + 1][1] - E[i][1]); let t = Math.abs(a - b); if (t > Math.PI) t = 2 * Math.PI - t; if (t > .75) n++; } return borne(n / 3, 0, 1); }
  if (d === 'poseidon') return lisse(bout / L, .80, .975) * lisse(L, 10, 24); if (d === 'apollon') return lisse(L, 14, 40); return lisse(1 - bout / L * 3, .35, .92) * lisse(L, 14, 28);
}
const dedans = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [u, v] = P[j]; if (b > z !== v > z && x < (u - a) * (z - b) / (v - b) + a) c = !c; } return c; };

export const Divin = {
  tracerPouvoir(P, force = 1) {
    if (this.fin || !(this.gloire >= SEUIL) || !P || P.length < 2) return false; const d = this.dieu || 'zeus', L = longueurT(P); if (L < 5) return false; const q = justesse(d, P), T = TRAITS[d]; this.gloire = Math.max(0, this.gloire - Math.max(SEUIL * .85, L / PORTEE)); force = borne(force, .85, 1.3); this.son.jouer(d === 'athena' || d === 'aphrodite' ? 'egide' : 'tonnerre'); this.dire('info', q > .8 ? T.parfait : T.bien); const f = (.62 + .68 * q) * force, F = this.fx.rubans;
    if (d === 'zeus') { const S = semer(P, 3.1); this.foudres = [...(this.foudres || []), ...S.map(([x, z], i) => ({ t: .12 + i * .06, x, z, f: f * .74, feu: R() < .22 }))]; F?.poser(P, 'foudre', 1.0 + S.length * .06, 1.5 * force); }
    else if (d === 'poseidon') { (this.failles_ ??= []).push({ S: semer(P, 1.6), i: 0, t: 0, f, r: 4.8 * force, vus: new Set() }); F?.poser(P, 'faille', 9, 2.4 * force, longueurT(P) / 27); }
    else if (d === 'apollon') { const S = semer(P, .62); this.pluie = [...(this.pluie || []), ...S.map(([x, z], i) => ({ t: .2 + i * .035, x: x + (R() - .5) * 6.4 * force, z: z + (R() - .5) * 6.4 * force }))]; F?.poser(P, 'or', 1.8, 1.6); }
    else {
      const n = P.length, cx = P.reduce((s, p) => s + p[0], 0) / n, cz = P.reduce((s, p) => s + p[1], 0) / n, r = borne(P.reduce((s, p) => s + Math.hypot(p[0] - cx, p[1] - cz), 0) / n + 1.5, 5, 28), dans = (x, z) => dedans(P, x, z) || Math.hypot(x - cx, z - cz) < r * .62; F?.poser([...P, P[0]], d === 'athena' ? 'or' : 'rose', 2.6, 1.7);
      for (const b of this.bats) { if (!b.membres.length || b.cache || b.sauvage) continue; const [x, z] = b.centre(); if (!dans(x, z)) continue; if (d === 'athena' ? b.camp : b.camp) { if (d === 'athena') b.egide = 9 + 11 * q; for (const a of b.membres) { a.pv = Math.min(a.T.pv, a.pv + a.T.pv * (.25 + .45 * q)); this.fx.soin(a.x, a.y + 1.2, a.z); } } else if (d === 'aphrodite' && !b.haut && !b.T.boss) { b.egare = 6 + 9 * q; b.cible = null; b.route = []; } }
      if (d === 'athena') this.fx.dome(cx, cz, r, 9 + 11 * q); this.fx.onde(cx, cz, r + 3, d === 'athena' ? [1, .84, .4] : [1, .55, .72], 1.8);
    }
    return true;
  },
  // la terre s'ouvre de proche en proche ; ce qui se tient dessus vole en l'air
  ouvrirTerre(dt) {
    if (!this.failles_?.length) return; this.failles_ = this.failles_.filter(k => {
      k.t += dt; const fin = Math.min(k.S.length, Math.ceil(k.t * 27 / 1.6)); for (; k.i < fin; k.i++) {
        const [x, z] = k.S[k.i], y = hauteur(x, z); this.fx.boum(x, y, z, 7); this.fx.gerbe(x, z, .9); if (k.i % 4 === 0) this.son.jouer('chute', x, z); this.secousse = Math.max(this.secousse, .55);
        this.autour(x, z, k.r, (a, l) => { if (!a.camp === !!k.e || k.vus.has(a) || a.vole) return; k.vus.add(a); const e = Math.sqrt(l) + .3; if (!a.bat.cav && !a.T.geant) this.projeter(a, (a.x - x) / e, (a.z - z) / e, 5.5); else if (a.bat.cav && a.al !== 'hit') this.allure(a, 'hit', .1); a.parQui = 'dieu'; this.blesser(a, (a.T.hero ? 190 : a.T.geant ? 420 : 190) * k.f, null, 0, 0); }); this.ebranler(x, z, 3.4, 230 * k.f);
      } return k.i < k.S.length; });
  },
};
