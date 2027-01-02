// Les regards : les yeux partent les premiers, la tête les suit, puis ils reviennent se poser au milieu. Chacun regarde ce qui se passe autour de lui.
// Rien n'est calculé pour les hommes lointains : seulement pour ceux que l'on voit de près.
import { exprimer, heure } from './paroles.js'; import { Os } from './chutes.js'; import { DataUtils } from '../lib/three.module.min.js';
const R = Math.random, S = Math.sin, C = Math.cos, borne = (v, a, b) => v < a ? a : v > b ? b : v, lisse = (x, a, b) => { x = borne((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, ecart = (a, b) => Math.atan2(S(a - b), C(a - b));
const YEUX = .27, sortie = new Float32Array(8);

/* ----- vers quoi se tourner ----- */
const devant = (a, cap, x, z, l = 1.35) => Math.abs(ecart(Math.atan2(x - a.x, z - a.z), cap)) < l;
const viser = (r, m, duree, t) => { r.m = m; r.fin = t + duree; };
const vague = (r, t, l, bas = 0) => { r.m = null; r.ry = (R() - .5) * 2 * l; r.rp = (R() - .62) * .22 - bas; r.fin = t + 1.1 + R() * 2.6; };
// un homme pris au hasard dans une troupe ennemie, plutôt l'une des plus proches
function ennemi(a, cap, jeu) {
  let l = 1e9, b = null; for (const e of jeu.bats) { if (!!e.camp === !!a.camp || e.mort || e.cache || e.dort || e.decor || e.haut) continue; const m = e.membres[0]; if (!m) continue; let d = (m.x - a.x) ** 2 + (m.z - a.z) ** 2; if (d > 4900 || !devant(a, cap, m.x, m.z)) continue; d *= .3 + R(); if (d < l) { l = d; b = e; } }
  return b && b.membres[R() * b.membres.length | 0];
}
// un compagnon tout proche, ou quelqu'un qui passe
function voisin(a, cap, jeu) {
  const L = a.bat?.membres; if (L?.length > 2) for (let i = 0; i < 5; i++) { const m = L[R() * L.length | 0], d = (m.x - a.x) ** 2 + (m.z - a.z) ** 2; if (m !== a && d > .5 && d < 16 && devant(a, cap, m.x, m.z, 1.25)) return m; }
  let l = 144, r = null; if (!L || L.length < 3) for (const e of jeu.bats) { const m = e.membres[0]; if (!m || m === a || !!e.camp !== !!a.camp || e.cache) continue; const d = (m.x - a.x) ** 2 + (m.z - a.z) ** 2; if (d > .6 && d < l && devant(a, cap, m.x, m.z)) { l = d; r = m; } } return r;
}
// dans une scène, ceux qui se font face se regardent
function scene(a, cap, jeu) {
  let l = 64, r = null; for (const f of jeu.figurants || []) { if (f === a || f.T?.cheval || f.cache) continue; const d = (f.x - a.x) ** 2 + (f.z - a.z) ** 2; if (d > .2 && d < l && devant(a, cap, f.x, f.z, 1.1)) { l = d; r = f; } } return r;
}
function choisir(a, cap, jeu, r) {
  const t = heure(jeu), b = a.bat, h = a.T?.hero, q = R(); let m = null; if (!b && !jeu.demo) { m = a.regarde || scene(a, cap, jeu); return m && q < .74 ? viser(r, m, 1.6 + R() * 2.8, t) : vague(r, t, .34); } if (!b || jeu.demo) return vague(r, t, .5);
  if (b.melee && a.cible && a.cible.x !== undefined && !b.civ) { if (q < .82) return viser(r, a.cible, .7 + R() * 1.6, t); m = ennemi(a, cap, jeu); return m ? viser(r, m, .4 + R() * .6, t) : vague(r, t, .4); }
  if (a.v > 2.3) { vague(r, t, q < .7 ? .12 : .45, .02); return; }
  if (b.civ) { if (a.geste) return vague(r, t, .16, .12); if (q < .30 && (m = jeu.heros?.membres[0]) && m !== a && (m.x - a.x) ** 2 + (m.z - a.z) ** 2 < 200 && devant(a, cap, m.x, m.z)) return viser(r, m, 1.4 + R() * 2, t); if (q < .62 && (m = voisin(a, cap, jeu))) return viser(r, m, 1.2 + R() * 2.4, t); return vague(r, t, a.v > .4 ? .35 : .70); }
  if (b.serre || b.cerne) { if (q < .72 && (m = ennemi(a, cap, jeu))) return viser(r, m, 1.8 + R() * 2.6, t); return vague(r, t, .30); } // derrière les boucliers, on guette
  if (q < (h ? .45 : .34) && (m = ennemi(a, cap, jeu))) return viser(r, m, 1.2 + R() * 2.3, t);
  if (!h && q < .52 && (m = jeu.heros?.membres[0]) && m.bat?.camp === a.camp && (m.x - a.x) ** 2 + (m.z - a.z) ** 2 < 260 && devant(a, cap, m.x, m.z)) return viser(r, m, 1.2 + R() * 1.8, t);
  if (q < .74 && (m = voisin(a, cap, jeu))) return viser(r, m, .9 + R() * 1.8, t);
  vague(r, t, a.v > .4 ? .35 : .75, h ? -.07 : 0); // un roi porte la tête haute
}

// de combien le geste lui-même tourne déjà la tête (os 5) : celui qui regarde quelqu'un en tient compte, sinon ses yeux partiraient du mauvais côté
const dh = DataUtils.fromHalfFloat, angleTete = (O, k, ph) => { const c = O.clips[k]; if (!c) return 0; const i = Math.round(c.start + (c.loop ? (ph - Math.floor(ph)) * c.n : borne(ph, 0, 1) * (c.n - 1))) * 420 + 60, D = O.D; return Math.atan2(dh(D[i + 2]), dh(D[i + 10])); };
const gesteTete = a => { const O = Os[Os.rig?.(a.geo || a.T?.geo)]; if (!O?.D || !O.clips || !a.clB) return 0; const b = angleTete(O, a.clB, a.phB || 0), mx = a.mx ?? 1; return mx < 1 && a.clA ? angleTete(O, a.clA, a.phA || 0) * (1 - mx) + b * mx : b; };
// rend [tête de côté, tête en hauteur, yeux de côté, yeux en hauteur et clignement] ; part : 1 tout près, 0 à la limite
export function regarder(a, cap, jeu, part) {
  const t = heure(jeu), r = a.rgd ??= { t: -9, y: 0, p: 0, vy: 0, vp: 0, ey: 0, ep: 0, k: 1, fin: 0, m: null, ry: 0, rp: 0, cy: 0, cl: -9, du: 0, g: 0 }; let dt = t - r.t; r.t = t;
  if (dt > .7 || dt < 0) { r.y = r.p = r.vy = r.vp = r.ey = r.ep = 0; r.fin = 0; dt = .016; }
  if (r.m && (r.m.pv <= 0 || r.m.etat === 'mort')) r.fin = Math.min(r.fin, t); const neuf = t >= r.fin; if (neuf) choisir(a, cap, jeu, r);
  let y = r.ry, p = r.rp; const m = r.m; if (m) { const dx = m.x - a.x, dz = m.z - a.z, e = (a.monte || a.T?.cheval && !a.pied ? 2.5 : 1.62) * (a.ech || 1); y = ecart(Math.atan2(dx, dz), cap); p = borne(Math.atan2((m.y || 0) + (m.membres || m.r ? 2 : m.T?.corps ? m.ech * 1.3 : (m.monte || m.T?.cheval && !m.pied ? 2.4 : 1.58) * (m.ech || 1)) - (a.y || 0) - e, Math.hypot(dx, dz) + .4), -.45, .5); if (Math.abs(y) > 1.75) { vague(r, t, .3); y = r.ry; p = r.rp; } }
  { const v = m && !(a.v > 2.3) && !a.monte ? 1 : 0; r.g += (v - r.g) * Math.min(1, dt * 4); if (r.g > .02) y -= borne(gesteTete(a), -1.2, 1.2) * r.g; }
  if (neuf) { r.du = t + .05 + R() * .08; if (Math.abs(y - r.cy) > .38 && R() < .75) r.cl = t; } r.cy = y; // un grand changement de regard s'accompagne souvent d'un battement de paupières
  // en frappant, en tombant ou en criant, le corps commande : la tête ne tourne presque plus
  const k = a.etat !== 'vif' && a.etat !== undefined ? 0 : a.coup > 0 || a.touche > 0 || a.cri ? .25 : a.v > 2.3 ? .6 : 1; r.k += (k - r.k) * Math.min(1, dt * 7);
  const ay = Math.abs(y), T = borne(y * (.30 + .52 * lisse(ay, .12, .65)), -.88, .88), P = borne(p * .62, -.26, .24), w = a.T?.hero ? 5.2 : 6.4; let q = Math.min(dt, .2);
  while (q > 0) { const d = Math.min(q, .025); q -= d; const by = t < r.du ? r.y : T, bp = t < r.du ? r.p : P; r.vy += (w * w * (by - r.y) - 2 * w * r.vy) * d; r.y += r.vy * d; r.vp += (w * w * (bp - r.p) - 2 * w * r.vp) * d; r.p += r.vp * d; const f = Math.min(1, d * 26); r.ey += (borne(y - r.y, -YEUX, YEUX) - r.ey) * f; r.ep += (borne(p - r.p, -.12, .12) - r.ep) * f; }
  const c = t - r.cl, bl = c < .3 && c >= 0 ? lisse(c, 0, .07) * (1 - lisse(c, .10, .27)) : 0, f = part * r.k; sortie[0] = r.y * f; sortie[1] = r.p * f; sortie[2] = r.ey * part; sortie[3] = Math.round(bl * 63) + borne(r.ep * part, -.4, .4); if (part > .02) exprimer(a, jeu, t, dt, part, sortie); else sortie[4] = sortie[5] = sortie[6] = sortie[7] = 0; return sortie;
}

/* ----- côté carte graphique ----- */
// la tête, le casque et les cheveux tournent ensemble sur la nuque ; le cou accompagne à moitié
export const TOURNER = `
mat3 mTe = mat3(1.); { float kT = 0.; for(int k=0;k<4;k++){ int j = int(aOs[k]+.5); kT += aPoids[k]*(j == 5 ? 1. : j == 4 ? .45 : 0.); }
 if(kT > .003 && abs(iReg.x)+abs(iReg.y) > .0005){ float a = iReg.x*kT, b = iReg.y*kT, d = -iReg.x*kT*.13, ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b), cd = cos(d), sd = sin(d);
  mTe = mat3(ca,0.,-sa, 0.,1.,0., sa,0.,ca)*mat3(1.,0.,0., 0.,cb,-sb, 0.,sb,cb)*mat3(cd,sd,0., -sd,cd,0., 0.,0.,1.); nR = mTe*nR; } }
`;
export const PLACER_TETE = ' pR.xyz = mTe*(pR.xyz-uNuque)+uNuque;';
export const NUQUE = { h: [0, 1.560, -.030], f: [0, 1.518, -.026] };
