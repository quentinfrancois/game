// Les géants : lents, immenses, et chaque coup vide un rang. Ici leur conduite ; leurs gestes sont dans gestesgeants.js.
// Rien n'est joué d'avance : c'est la vraie massue, là où l'os la porte à cet instant, qui touche les hommes et leur donne sa vitesse.
import * as THREE from '../lib/three.module.min.js';
import { hauteur, matiere } from './monde.js';
import { pied } from './fort.js';
import { Os } from './chutes.js';
import { FOULEE_G } from './gestesgeants.js';
import { DUREES_T } from './gestestroie.js'; import { segmentT } from './chevaltroie.js';

const R = Math.random, S = Math.sin, C = Math.cos, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v, angle = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
const dh = THREE.DataUtils.fromHalfFloat, L12 = 35 * 12, ARME = 22, PIEDS = [17, 21], MAIN = 9, M = new Float64Array(12);
// combien de temps dure chaque geste pour un corps haut de deux mètres ; un géant met la racine de sa taille en plus
const TEMPS = { gRepos: 2.2, gBalaie: 1.12, gMasse: 1.16, gRepousse: 1.02, gPied: .94, gCri: 1.02, gTombe: 1.42, gLance: 1.12, ...DUREES_T };
export const dureeG = (k, E) => TEMPS[k] * Math.sqrt(E);
const VOLENT = 20; // au plus, par coup : au-delà, on tombe sur place

// où est cet os, à cet instant du geste ?
function lireOs(a, os, ph) { const O = Os[Os.rig(a.geo || a.T.geo)], c = O?.clips[a.clB]; if (!c) return false; const f = c.start + (c.loop ? (ph - Math.floor(ph)) * c.n : borne(ph, 0, 1) * (c.n - 1)), i = Math.floor(f), t = f - i, o = i * L12 + os * 12, D = O.D; for (let k = 0; k < 12; k++) { const u = dh(D[o + k]); M[k] = u + (dh(D[o + L12 + k]) - u) * t; } return true; }
const placer = (a, x, y, z) => { const E = a.ech, X = M[0] * x + M[1] * y + M[2] * z + M[3], Y = M[4] * x + M[5] * y + M[6] * z + M[7], Z = M[8] * x + M[9] * y + M[10] * z + M[11], s = S(a.cap), c = C(a.cap); return [a.x + (X * c + Z * s) * E, a.y + (a.ty || 0) + Y * E, a.z + (Z * c - X * s) * E]; };
export const segmentG = (a, quoi, ph) => a.T.troie ? segmentT(a, quoi, ph) : quoi === 'arme' ? lireOs(a, ARME, ph) && [placer(a, 0, 0, .10), placer(a, 0, 0, 1.06)] : lireOs(a, PIEDS[quoi], ph) && (x => [placer(a, x, .02, -.17), placer(a, x, .02, .12)])(quoi ? -.091 : .091);
export const mainG = (a, ph) => lireOs(a, MAIN, ph) && placer(a, .78, 1.44, -.06);

export const Geants = {
  /* ----- ce qu'un géant fait au monde ----- */
  trembler(x, z, f) { const o = this.son.oreille || [x, z]; this.secousse = Math.max(this.secousse, f * borne(1.2 - Math.hypot(o[0] - x, o[1] - z) / 120, 0, 1)); },
  // un homme emporté : il part dans le sens du coup, et retombe où il peut
  emporter(a, q, ux, uz, f, vy, deg, acte) {
    deg *= R() < .2 ? 2.9 : .3 + R() * .75; // les uns y restent, les autres se relèvent
    const dx = ux * f * .5, dz = uz * f * .5; if (q.bat.cav || q.T.geant || q.T.hero && q.bat.main) { if (q.bat.cav && q.al !== 'hit') { this.allure(q, 'hit', .1); q.v *= .2; } this.blesser(q, deg * (q.T.geant ? 2.4 : q.bat.cav ? 3.1 : 1.25), a, dx, dz); return; }
    if (acte && (acte.vol = (acte.vol || 0) + 1) > VOLENT) { this.projeter(q, ux, uz, 3); this.blesser(q, deg, a, dx, dz); return; }
    this.projeter(q, ux + (R() - .5) * .22, uz + (R() - .5) * .22, f, { vy, max: 19, bas: R() < .6 }); this.blesser(q, deg, a, dx, dz); if (q.pv <= 0 && a.T.creature) this.nourrir?.(a.bat); if (R() < .3) this.son.jouer('cri', q.x, q.z);
  },
  coucherArbres(x, z, r, cap) { if (this.gb) return; const A = this.M.arbres; for (let i = A.length - 1; i >= 0; i--) { const t = A[i]; if (Math.abs(t.x - x) > r || Math.abs(t.z - z) > r || Math.hypot(t.x - x, t.z - z) > r) continue; this.abattre(t); t.dir = cap + (R() - .5) * .8; t.vp = .5; this.son.jouer('arbre', t.x, t.z); } },
  // le pied se pose : la terre tremble, la poussière s'écarte, et ce qui était dessous vole
  pasG(a, g) {
    const s = segmentG(a, g, a.phB); if (!s) return; const E = a.ech, x = (s[0][0] + s[1][0]) / 2, z = (s[0][2] + s[1][2]) / 2, y = hauteur(x, z), f = E / 9.7, m = matiere(x, z); this.trembler(x, z, .10 * Math.min(1.7, f)); this.son.jouer('lourd', x, z); this.son.pasG?.(x, z, f);
    if (y < .1) { this.fx.gerbe(x, z, 1.6 * f); return; } this.fx.trace(x, z, a.cap, 1, E * .92, m);
    for (let i = 0; i < 9; i++) { const w = (i + R()) / 9 * TAU, r = .13 * E; this.fx.sillage(x + C(w) * r, y, z + S(w) * r, C(w) * 9, S(w) * 9, .75 + .3 * f, m); } for (let i = 0; i < 5; i++) this.fx.motte(x + (R() - .5) * E * .2, y, z + (R() - .5) * E * .2, 0, 0);
    this.coucherArbres(x, z, .16 * E + 1, a.cap); if (a.bat?.paix) return; const r = .10 * E + .7;
    this.autour(x, z, r, (q, l) => { if (q === a || q.camp === a.camp || q.T.geant || q.vole) return; const d = Math.sqrt(l) + .05; this.emporter(a, q, (q.x - x) / d + S(a.cap) * .5, (q.z - z) / d + C(a.cap) * .5, 4.5 + R() * 2.5, 3.4 + R() * 2.6, a.T.deg * .30 * this.forceG(a)); });
    for (const b of [...this.batis]) if (b.camp !== a.camp && !b.mort && b.genre !== 'donjon' && (p => Math.hypot(p.x - x, p.z - z) < (p.r || 2) + .06 * E)(pied(b, x, z))) this.frapperBati(b, a.T.deg * 1.1, a);
  },
  forceG(a) { return a.T.creature ? this.forceC(a.bat) : 1; },

  /* ----- choisir où frapper ----- */
  // la direction où l'ennemi est le plus serré, et combien sont déjà dans ses jambes
  viserG(a) {
    const P = a.T.portee, sect = this.sect_ ??= new Float64Array(16), pres2 = (.66 * a.ech) ** 2; sect.fill(0); let n = 0, pres = 0, px = 0, pz = 0; this.autour(a.x, a.z, P, (q, l) => { if (q.camp === a.camp || q.etat !== 'vif' || q.vole || q.bat.cache || q.bat.paix) return; const w = q.T.hero ? 3 : q.T.geant ? 6 : q.bat.cav ? 1.6 : 1, k = Math.floor((angle(Math.atan2(q.x - a.x, q.z - a.z)) / TAU + 1) * 16 + .5) % 16; sect[k] += w; n++; if (l < pres2) { pres++; px += q.x - a.x; pz += q.z - a.z; } });
    if (!n) return null; let m = -1, c = 0; for (let i = 0; i < 16; i++) { const v = sect[i] + .8 * (sect[(i + 1) % 16] + sect[(i + 15) % 16]) + .5 * (sect[(i + 2) % 16] + sect[(i + 14) % 16]) - Math.abs(angle(i / 16 * TAU - a.cap)) * .8; if (v > m) { m = v; c = i; } }
    return { n, pres, cap: pres > 1 && pres > n * .3 ? Math.atan2(px, pz) : c / 16 * TAU, dense: sect[c] / n };
  },
  agirG(a, k, cap, m) { const E = a.ech, f = 1 / Math.sqrt(E); if (k !== 'gTombe' && k !== 'tTombe') a.dernier = k; a.acte = { k, t: 0, d: dureeG(k, E) * (.95 + R() * .1), cap, m, vus: new Set() }; a.clA = a.clB; a.phA = a.phB; a.clB = k; a.phB = 0; a.mx = 0; a.mvt = 5.2 * f; a.v = a.vx = a.vz = 0; this.son.jouer('lourd', a.x, a.z); },
  choisirG(a, V) { const b = a.bat; if (!b.vuCri) { b.vuCri = 1; if (V.n > 5 && V.pres < 2) return this.agirG(a, 'gCri', V.cap); } const r = R(), k = V.pres > 1 && V.pres > V.n * .3 ? (r < .30 && a.dernier !== 'gPied' ? 'gPied' : 'gRepousse') : V.dense > .42 && r > .55 || a.dernier === 'gBalaie' && r > .45 ? 'gMasse' : 'gBalaie'; this.agirG(a, k, V.cap + (k === 'gBalaie' ? -.12 : k === 'gPied' ? .10 : .06)); },

  /* ----- le coup lui-même ----- */
  jouerActe(a, b, dt) {
    const A = a.acte, p0 = A.t / A.d; A.t += dt; const p = Math.min(.999, A.t / A.d), E = a.ech, passe = s => p0 < s && p >= s; a.phB = p; a.v = a.vx = a.vz = 0; a.y += (hauteur(a.x, a.z) - a.y) * Math.min(1, dt * 4); const lent = .85 / Math.sqrt(E / 9.7);
    if (p < .40 && A.cap !== undefined) a.cap += borne(angle(A.cap - a.cap), -lent * dt, lent * dt); b.cap = a.cap;
    if (A.k === 'gBalaie') { if (passe(.43)) this.son.ventG?.(a.x, a.z, E); if (p > .44 && p0 < .72) this.faucher(a, A, p0, p, 'arme', .15 * E + .35, .42, 1); if (passe(.56) && A.m?.genre) this.fendre(a, A); }
    else if (A.k === 'gRepousse') { if (passe(.41)) this.son.ventG?.(a.x, a.z, E); if (p > .41 && p0 < .66) this.faucher(a, A, p0, p, 'arme', .13 * E + .5, .36, 1.1); }
    else if (A.k === 'gPied') { if (p > .42 && p0 < .66) this.faucher(a, A, p0, p, 1, .085 * E + .6, .55, 1.15); if (passe(.80)) this.trembler(a.x, a.z, .08); }
    else if (A.k === 'gMasse') { if (passe(.47)) this.son.ventG?.(a.x, a.z, E); if (passe(.553)) this.ecraserG(a, A); }
    else if (A.k === 'gCri') { if (passe(.30)) this.son.criG?.(a.x, a.z, E); if (passe(.38)) { this.trembler(a.x, a.z, .22); for (let i = 0; i < 8; i++) { const w = i / 8 * TAU; this.fx.poussiere(a.x + S(w) * E * .3, a.y, a.z + C(w) * E * .3, S(w) * 14, C(w) * 14, 1.5); } } }
    else if (A.k === 'gLance' && passe(.63)) A.jet?.(mainG(a, .63) || [a.x, a.y + E * 1.6, a.z]);
    if (A.t < A.d) return true; a.acte = null; a.rech = a.T.cad * (.45 + R() * .4); this.anim(a, 'gRepos', .30 * Math.sqrt(E), 0); return false;
  },
  // la massue, ou le pied, balaie le sol : elle emporte tout ce qu'elle croise à hauteur d'homme
  faucher(a, A, p0, p1, quoi, larg, deg, fort) {
    const n = Math.max(1, Math.min(4, Math.ceil((p1 - p0) * 90))), h = (p1 - p0) * A.d / n; let Q = segmentG(a, quoi, p0); if (!Q) return;
    for (let i = 1; i <= n; i++) {
      const P = segmentG(a, quoi, p0 + (p1 - p0) * i / n), [u, v] = P, sol = hauteur(v[0], v[2]), haut = sol + 2.7 + larg * .55; if (Math.min(u[1], v[1]) > haut) { Q = P; continue; } // au-dessus des têtes
      const s0 = u[1] > haut ? (u[1] - haut) / Math.max(.01, u[1] - v[1]) : 0, s1 = v[1] > haut ? (haut - u[1]) / Math.max(.01, v[1] - u[1]) : 1, x0 = u[0] + (v[0] - u[0]) * s0, z0 = u[2] + (v[2] - u[2]) * s0, x1 = u[0] + (v[0] - u[0]) * s1, z1 = u[2] + (v[2] - u[2]) * s1, ex = x1 - x0, ez = z1 - z0, L2 = ex * ex + ez * ez, l = Math.sqrt(L2);
      this.autour((x0 + x1) / 2, (z0 + z1) / 2, l / 2 + larg + .5, q => {
        if (q === a || q.camp === a.camp || A.vus.has(q) || q.vole) return; const t = L2 > .01 ? borne(((q.x - x0) * ex + (q.z - z0) * ez) / L2, 0, 1) : 0, dx = q.x - x0 - ex * t, dz = q.z - z0 - ez * t; if (dx * dx + dz * dz > (larg + (q.T.corps || (q.bat.cav ? 1.2 : .3))) ** 2) return; A.vus.add(q);
        const s = s0 + (s1 - s0) * t, vx = ((u[0] - Q[0][0]) * (1 - s) + (v[0] - Q[1][0]) * s) / h, vz = ((u[2] - Q[0][2]) * (1 - s) + (v[2] - Q[1][2]) * s) / h, sp = Math.hypot(vx, vz) || 1, f = borne(sp * .48 * fort, 7, 17) * (.75 + R() * .4); this.emporter(a, q, vx / sp, vz / sp, f, (3.6 + f * .42) * (.7 + R() * .7), a.T.deg * deg * this.forceG(a), A); this.son.jouer('choc', q.x, q.z);
      });
      const vx = (v[0] - Q[1][0]) / h, vz = (v[2] - Q[1][2]) / h; if (v[1] < sol + 2.2 && (A.po = (A.po || 0) + h) > .025) { A.po = 0; const m = matiere(v[0], v[2]); if (v[1] < sol + 1.8 || quoi !== 'arme') { this.fx.sillage(v[0], sol, v[2], vx * .35, vz * .35, 1.25, m); for (let k = 0; k < 2; k++) this.fx.motte(v[0], sol, v[2], -vx * 1.6, -vz * 1.6); if (m === 0) this.fx.brins(v[0], sol, v[2], -vx, -vz); } this.fx.poussiere(v[0], sol + .3, v[2], vx * .5, vz * .5, 1.5); } Q = P;
    }
    if (!A.choc && A.vus.size) { A.choc = 1; this.trembler(a.x, a.z, .22); }
  },
  // la massue s'abat : ceux qui sont dessous n'ont pas de chance, les autres sont soulevés tout autour
  ecraserG(a, A) {
    const s = segmentG(a, 'arme', .56); if (!s) return; const E = a.ech, [u, v] = s, ex = v[0] - u[0], ez = v[2] - u[2], L2 = ex * ex + ez * ez, x = u[0] + ex * .6, z = u[2] + ez * .6, y = hauteur(x, z), r1 = .16 * E + .5, r2 = .46 * E, f = E / 9.7;
    this.trembler(x, z, .42 * Math.min(1.5, f)); this.son.jouer('chute', x, z); this.son.jouer('choc', x, z); this.son.pasG?.(x, z, f * 1.8); this.fx.boum(x, y, z, 30 + 10 * f); for (let i = 0; i < 16; i++) { const t = R(), k = i & 1 ? 1 : -1, l = Math.sqrt(L2) || 1, X = u[0] + ex * t + ez / l * k * r1 * .6, Z = u[2] + ez * t - ex / l * k * r1 * .6; this.fx.poussiere(X, y, Z, ez / l * k * 26, -ex / l * k * 26, 1.3 + .4 * f); if (i % 3) this.fx.motte(X, y, Z, ez / l * k * -30, ex / l * k * 30); }
    this.autour(x, z, r2 + Math.sqrt(L2) * .6, q => { if (q === a || q.camp === a.camp || q.vole) return; const t = borne(((q.x - u[0]) * ex + (q.z - u[2]) * ez) / (L2 || 1), 0, 1), ox = q.x - u[0] - ex * t, oz = q.z - u[2] - ez * t, d = Math.hypot(ox, oz) + .05, c = 1 - borne((d - r1) / (r2 - r1), 0, 1), ux = ox / d, uz = oz / d; if (d > r2) return; if (c < .25 && R() < .5) return; this.emporter(a, q, ux, uz, 4 + 8 * c * (.7 + R() * .5), 3.5 + 7.5 * c * (.6 + R() * .5), a.T.deg * this.forceG(a) * (d < r1 ? 1.1 : .12 + .30 * c), A); });
    this.coucherArbres(x, z, r1, a.cap); if (A.m?.genre) this.fendre(a, A);
  },
  // contre un mur ou une maison
  fendre(a, A) { const m = A.m, E = a.ech; if (m.mort) return; const p = pied(m, a.x, a.z), l = Math.hypot(p.x - a.x, p.z - a.z) || 1, d = Math.max(.35 * E, l - (p.r || 2) * .5), x = a.x + (p.x - a.x) / l * d, z = a.z + (p.z - a.z) / l * d; this.fx.boum(x, hauteur(x, z) + 1.5, z, 26 + E); this.son.jouer('chute', x, z); this.trembler(x, z, .34); this.frapperBati(m, a.T.deg * this.forceG(a) * (a.T.boss ? m.genre === 'fort' ? 3.4 : 6.4 : a.T.creature ? 10 : 3.2), { ...a, x, z }); },

  /* ----- vivre et marcher ----- */
  colosse_(a, b, dt) {
    if (a.T.troie) return this.menerT(a, b, dt);
    const T = a.T, E = a.ech; a.rech -= dt; a.coup = 0; a.touche = 0; a.tang = a.pr = a.roul = 0; if (a.acte) { this.jouerActe(a, b, dt); return; } a.oeilT = (a.oeilT || 0) - dt; const c = b.egare > 0 || b.paix ? null : b.cible, libre = b.ordre !== 'aller' && !b.fige && !(b.egare > 0) && !b.paix;
    if (libre && a.rech <= 0 && a.oeilT <= 0) { a.oeilT = .2; const V = this.viserG(a); if (V && (V.n > 1 || !c || c.membres)) return this.choisirG(a, V); const p = c?.genre && !c.mort && pied(c, a.x, a.z); if (p && Math.hypot(p.x - a.x, p.z - a.z) - (p.r || 2) < T.portee * .62) return this.agirG(a, R() < .6 ? 'gMasse' : 'gBalaie', Math.atan2(p.x - a.x, p.z - a.z), c); }
    let tx = b.x, tz = b.z, arret = .8, face = null; if (c && !c.mort && b.melee) { let m = c, l = 1e9; if (c.membres) for (const q of c.membres) { const d = (q.x - a.x) ** 2 + (q.z - a.z) ** 2; if (d < l) { l = d; m = q; } } if (!c.membres) m = pied(c, a.x, a.z); face = m; tx = m.x; tz = m.z; arret = (c.membres ? m.T?.troie ? 5.4 : 0 : m.r || 2) + T.portee * .52; }
    this.marcherG(a, b, tx, tz, arret, T.vit * (b.bonus > 0 ? 1.15 : 1) * this.elan(b), face, dt);
  },
  // il avance là où il regarde ; pour changer de cap, il tourne en piétinant
  marcherG(a, b, tx, tz, arret, vit, face, dt, charge) {
    const E = a.ech, f = Math.sqrt(9.7 / E); let dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz), v1 = 0, cap = a.cap; if (d > arret) { const q = a.bat.trace ? this.detour(a, tx, tz, d, dt) : null; if (q) { dx = q[0] - a.x; dz = q[1] - a.z; } cap = Math.atan2(dx, dz); const e = Math.abs(angle(cap - a.cap)); v1 = vit * borne(1.35 - e * 1.1, 0, 1) * borne((d - arret) / 3 + .35, .35, 1); } else if (face) cap = Math.atan2(face.x - a.x, face.z - a.z); else if (b.capFin !== undefined && !b.route.length) cap = b.capFin;
    const e = angle(cap - a.cap), w1 = Math.abs(e) < .05 && !v1 ? 0 : borne(e * 1.4, -.62 * f, .62 * f); a.wG = (a.wG || 0) + (w1 - (a.wG || 0)) * Math.min(1, dt * 2.2); a.cap += a.wG * dt; b.cap = a.cap; a.v = Math.max(0, (a.v || 0) + borne(v1 - (a.v || 0), -dt * 2.6, dt * 1.5)); if (a.v < .04 && !v1) a.v = 0; // à 60 images par seconde l'élan d'une image vaut .025 : sans ce v1, un géant à l'arrêt ne repartait jamais
    const x0 = a.x, z0 = a.z; if (a.v) this.bouger(a, S(a.cap) * a.v * dt, C(a.cap) * a.v * dt); const fait = Math.hypot(a.x - x0, a.z - z0); a.v = Math.min(a.v, fait / Math.max(dt, 1e-3) + .2); a.vx = S(a.cap) * a.v; a.vz = C(a.cap) * a.v; a.y += (hauteur(a.x, a.z) - a.y) * Math.min(1, dt * 5);
    this.animerG(a, fait, dt, charge);
  },
  animerG(a, fait, dt, charge) {
    if (a.T.troie) return this.animerT(a, fait, dt);
    const E = a.ech, K = Math.sqrt(E), v = fait / Math.max(dt, 1e-3), tourne = Math.abs(a.wG || 0) > .10, g = charge ? 'gCharge' : v > (a.clB === 'gMarche' ? .35 : .7) ? 'gMarche' : tourne ? 'gPivot' : 'gRepos'; if (a.clB !== g) this.anim(a, g, (charge ? .10 : .20) * K, g === 'gRepos' ? 0 : FOULEE_G[a.clB] ? a.phB % 1 : .30);
    if (FOULEE_G[g]) { const k0 = Math.floor((a.phB - .05) * 2); a.phB += fait / (FOULEE_G[g] * E); const k1 = Math.floor((a.phB - .05) * 2); if (k1 !== k0) this.pasG(a, k1 & 1); }
    else if (g === 'gPivot') { const k0 = Math.floor(a.phB * 2); a.phB += dt * Math.min(1, .35 + Math.abs(a.wG)) / (.62 * K); if (Math.floor(a.phB * 2) !== k0) this.pasG(a, k0 & 1); }
    else a.phB += dt / dureeG('gRepos', E);
  },

  /* ----- sa fin ----- */
  abattreG(a) { if (a.T.troie) return this.abattreT(a); this.agirG(a, 'gTombe'); this.son.criG?.(a.x, a.z, a.ech); },
  tomberG(a, dt) {
    const A = a.acte; if (!A) return; if (a.T.troie) return this.tomberT(a, dt); const p0 = A.t / A.d; A.t += dt; const p = Math.min(.999, A.t / A.d), E = a.ech, passe = s => p0 < s && p >= s; a.phB = p; a.v = 0;
    if (passe(.41)) { this.trembler(a.x, a.z, .40); this.son.jouer('chute', a.x, a.z); for (let i = 0; i < 12; i++) { const w = i / 12 * TAU; this.fx.poussiere(a.x + S(w) * E * .22, a.y, a.z + C(w) * E * .22, S(w) * 18, C(w) * 18, 1.6); } }
    if (passe(.775)) {
      const s = S(a.cap), c = C(a.cap); this.trembler(a.x + s * E * .9, a.z + c * E * .9, .85); this.son.jouer('chute', a.x, a.z); this.son.jouer('lourd', a.x, a.z); this.son.pasG?.(a.x, a.z, 3);
      for (let i = 0; i < 26; i++) { const t = .1 + R() * 1.45, k = i & 1 ? 1 : -1, x = a.x + s * t * E + c * k * .22 * E, z = a.z + c * t * E - s * k * .22 * E, y = hauteur(x, z); this.fx.poussiere(x, y, z, c * k * 26, -s * k * 26, 1.9); if (i % 4 === 0) this.fx.boum(x, y, z, 12); }
      const vus = new Set(); for (let t = .2; t < 1.5; t += .22) { const x = a.x + s * t * E, z = a.z + c * t * E; this.coucherArbres(x, z, .26 * E, a.cap); this.autour(x, z, .27 * E, q => { if (vus.has(q) || q === a || q.T.geant || q.vole) return; vus.add(q); const k = (q.x - a.x) * c - (q.z - a.z) * s > 0 ? 1 : -1; this.emporter(a, q, c * k, -s * k, 6 + R() * 5, 3 + R() * 4, q.camp === a.camp ? 0 : a.T.deg * .22, A); }); }
    }
    if (p >= .999) a.acte = null;
  },
};
