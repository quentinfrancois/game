// Les gestes du héros à cheval, et sa seule arme, la lance. Trois médailles les commandent : il frappe, et tout ce que la lance touche tombe ; on tient celle du jet, il vise, on lâche, elle part ; on tient celle du bouclier, il se couvre.
// À l'arrêt, le doigt sur la crinière : il flatte son cheval.
// Le pouce gauche mène le cheval, le doigt droit tourne la caméra (manette.js).
import * as THREE from '../lib/three.module.min.js';
import { hauteur, bloque } from './monde.js'; import { RENE } from './cavalier.js'; import { plein } from './empreintes.js'; import { Echine } from './echine.js'; import { Arc } from './catapultes.js'; import { ombrer } from './ombres.js';

const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, R = Math.random, H = Math.hypot, borne = (v, a, b) => v < a ? a : v > b ? b : v, mel = (a, b, t) => a + (b - a) * t, doux = (t, a = 0, b = 1) => { t = borne((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, angle = a => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; };
const V3 = (x = 0, y = 0, z = 0) => Float64Array.of(x, y, z), unit = v => { const l = H(v[0], v[1], v[2]) || 1e-9; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
const trajet = (p, v, T) => k => { const t = k * T; return [p[0] + v[0] * t, p[1] + v[1] * t - .5 * CHUTE * t * t, p[2] + v[2] * t]; };
export const ARMES = { v: null };
const PRES = 7, LOIN = 54, RELANCE = 1.0, CHUTE = 9.8, LONGUE = 2.05;
// nat : l'arme que porte son modèle ; la lance la remplace si c'en est une autre
const neuf = nat => ({ nat, arme: 'lance', vide: 0, touche: 0, on: 0, mode: '', k: 0, e: 0, eh: 0, ey: .9, eyv: .9, eT: -9, eN: V3(.8, .1, .6), m: V3(0, 0, .4), w: V3(0, .7, .7), c: V3(-.7, -.5, -.4), up: V3(0, 1, 0), prise: 1, pen: 0, ro: 0, vr: 0, yeux: 0, u: 0, v: .8, us: 0, vs: .8, vu: 0, vv: 0, cam: 0, t: 0, ts: 0, cap: 0, d: 0, j: -1, change: null, tL: -99, tA: -99, p0: V3(), q0: V3(), vu0: 0, souffle: 0 });
// l'arme, la main, le coude et l'écu vont où il faut, avec ou sans à-coup
const vers = (o, x, y, z, k) => { o[0] += (x - o[0]) * k; o[1] += (y - o[1]) * k; o[2] += (z - o[2]) * k; };

export const Poigne = {
  poigne_(a) { const V = a?.vie; if (!V) return null; return V.dr ??= neuf(Echine.arme(a)); },
  /* ----- les gestes ----- */
  // l'arme part d'où elle est, rien ne saute
  mainPose_(a, cam) {
    const D = this.poigne_(a), W = a.vie.cav?.axe; if (!D) return; D.cam = cam; D.on = 1; D.mode = ''; if (D.change) { D.change = null; D.vide = 0; } if (W) { const q = angle(cam + PI - a.cap), u = -W[0] * C(q) + W[2] * S(q); if (D.k < .2) { D.u = D.us = borne(u, -1, 1); D.v = D.vs = borne(W[1], -1, 1); D.vu = D.vv = 0; } } a.vie.calme = 0; D.tA = this.t;
  },
  // le doigt prend la lance là où elle est, même au milieu d'un coup, puis la mène : à droite, à gauche, en haut, en bas de l'écran comme lui
  mainSuit_(a, cam) { const D = this.poigne_(a), W = a.vie.cav?.axe; if (!D) return; D.au = null; D.cam = cam; D.on = 1; D.mode = 'arme'; if (W) { const q = angle(cam + PI - a.cap); D.u = D.us = borne(-W[0] * C(q) + W[2] * S(q), -1, 1); D.v = D.vs = borne(W[1], -1, 1); D.vu *= .5; D.vv *= .5; } a.vie.calme = 0; D.tA = this.t; },
  mainMene_(a, du, dv) { const D = a.vie?.dr; if (!D) return; D.u += du; D.v += dv; const l = H(D.u, D.v), m = 1.12; if (l > m) { D.u *= m / l; D.v *= m / l; } D.tA = this.t; },
  // le bouclier se lève vers le danger le plus proche, et le suit
  mainCouvre_(a) { const D = a.vie?.dr; if (!D || D.mode === 'ecu') return; D.mode = 'ecu'; D.eT = this.t; D.eh = 0; const m = this.viserHeros(a, 30, PI); D.ey = m ? borne(angle(Math.atan2(m.x - a.x, m.z - a.z) - a.cap), -.75, 2.1) : .75; this.son.jouer('bouclier', a.x, a.z); D.tA = this.t; },
  couvreVers_(a) { const D = a.vie.dr; if (this.t - (D.tV ?? -9) < .15) return; D.tV = this.t; const m = this.viserHeros(a, 30, PI); D.ey = m ? borne(angle(Math.atan2(m.x - a.x, m.z - a.z) - a.cap), -.75, 2.1) : .75; D.tA = this.t; },
  // il frappe : la lance va chercher le plus proche et fauche d'un bord à l'autre ; qu'on retouche ou qu'on tienne, elle revient. Lancé au galop sans personne à portée, il la couche vers l'avant
  frapperL_(a, on) { const D = this.poigne_(a); if (!D) return; if (!on) { if (D.au) D.au.tenu = 0; return; } if (D.au) { D.au.tenu = D.au.enc = 1; return; } D.au = { t: 0, to: 0, tenu: 1, enc: 0, ph: '', s: 1, y: 0, cy: 0 }; a.vie.calme = 0; },
  balayer_(a, D, dr) {
    const A = D.au; if (D.mode === 'lance' || D.mode === 'jet' || D.change || D.vide) return; /* la main est prise : le coup part dès qu'elle est libre */ let m0 = 1e9, dm = 99; const s = S(a.cap), c = C(a.cap), L = 6 + a.v * .7, voir = (m, d) => { const x = m.x - a.x, z = m.z - a.z, y = Math.atan2(x * c - z * s, x * s + z * c), q = d + Math.abs(y) * 1.1; if (Math.abs(y) < (d > 5 ? .5 : 2.3) && q < m0) { m0 = q; dm = d; A.cy = y; } };
    this.autour(a.x, a.z, L, m => { if (m.camp !== a.camp && m.etat !== 'mort' && !m.bat?.paix) voir(m, H(m.x - a.x, m.z - a.z) - (m.T.corps || 0)); }); for (const q of this.betes || []) { const d = H(q.x - a.x, q.z - a.z); if (q.etat !== 'mort' && d < L) voir(q, d); }
    const pres = dm < 4.7, y = borne(dm < 99 ? A.cy : angle((D.vue ?? a.cap + PI) + PI - a.cap), -1.1, 1.1); A.y = A.ph ? A.y + (y - A.y) * (1 - Math.exp(-dr * 12)) : y; D.cam = a.cap + A.y - PI; D.tA = this.t;
    if (!A.ph) { this.mainPose_(a, D.cam); D.mode = 'arme'; A.s = dm < 99 ? A.cy < 0 ? -1 : 1 : D.bord = -(D.bord || -1); A.ph = 'arme'; A.t = 0; }
    if ((A.ph === 'arme' || A.ph === 'couche') && !pres && a.v > 5 && (A.tenu || dm < 99 && A.to < .9)) { A.ph = 'couche'; A.to += dr; D.u = .14; D.v = -.04; return; }
    if (A.ph === 'couche') { A.ph = 'arme'; A.t = 0; A.to = 0; A.s = A.cy < 0 ? -1 : 1; }
    if (A.ph === 'arme') { D.u = -A.s * .88; D.v = .30; if ((A.t += dr / .13) >= 1) { A.ph = 'coupe'; A.t = 0; } }
    else if (A.ph === 'coupe') { A.t += dr / .30; const k = doux(A.t); D.u = A.s * mel(-.88, .95, k); D.v = mel(.30, -.06, k); if (A.t >= 1) { A.t = 0; if (A.enc || A.tenu) { A.enc = 0; A.s = -A.s; A.t = -.30; A.to = 0; if (!pres && a.v > 5) A.ph = 'arme'; } else A.ph = 'fin'; } }
    else if ((A.t += dr / .16) >= 1) { D.au = null; D.on = 0; D.mode = ''; }
  },
  // la lance se lève et va chercher l'homme ou la bête au milieu du regard ; sans personne, elle vise devant
  viserLance_(a, cam) {
    const D = this.poigne_(a), cap = cam + PI; if (!D) return false; let m0 = 1e9, B = null; const voir = q => { const x = q.x - a.x, z = q.z - a.z, d = H(x, z), e = Math.abs(angle(Math.atan2(x, z) - cap)); if (d < 4 || d > LOIN || e > .26 + 1.6 / d) return; const k = e * 26 + d * .35 - (q === D.vise ? 3 : 0); if (k < m0) { m0 = k; B = q; } };
    this.autour(a.x + S(cap) * 27, a.z + C(cap) * 27, 31, q => { if (q.camp !== a.camp && q.etat !== 'mort' && !q.bat?.paix) voir(q); }); for (const q of this.betes || []) if (q.etat !== 'mort') voir(q); D.vise = B; let bx = 0, bz = 0; if (B) { bx = B.x - a.x; bz = B.z - a.z; if (B.bete) { const T = this.tempsL_(H(bx, bz)) + .2; bx += (B.vx || 0) * T; bz += (B.vz || 0) * T; } } /* une bête ne reste pas en place : il vise là où elle sera */ const d = borne(B ? H(bx, bz) : 24, PRES, LOIN);
    return this.viserLa_(a, d, B ? Math.atan2(bx, bz) : cap);
  },
  viserLa_(a, d, cap) { return this.mainTend_(a, Math.max(.03, Math.pow((borne(d, PRES, LOIN) - PRES) / (LOIN - PRES), 1 / 1.15)), cap); },
  // la lance recule d'autant qu'elle ira loin, et l'on voit où
  mainTend_(a, t, cap) {
    const D = a.vie?.dr; if (!D) return false; if (D.mode !== 'lance') { if (this.t - D.tL < RELANCE) return false; D.mode = 'lance'; D.tv = 0; D.j = -1; D.vide = 0; D.change = null; } D.t = t; D.cap = cap; D.tA = this.t;
    D.d = mel(PRES, LOIN, Math.pow(t, 1.15)); let bx = a.x + S(cap) * D.d, bz = a.z + C(cap) * D.d; D.but = null; if (t > 0) { /* un homme près de là où elle tombe : l'œil du guerrier corrige un peu, et devance sa course */ let m = 1e9; this.autour(bx, bz, 5.5, q => { if (q.camp === a.camp || q.etat === 'mort' || q.bat?.paix) return; const l = H(q.x - bx, q.z - bz) - (q.T.corps || 0); if (l < m) { m = l; D.but = q; } }); if (D.but) { const q = D.but, k = 1 - doux(m, 2.2, 5.5) * .7, T = this.tempsL_(D.d); bx = mel(bx, q.x + (q.vx || 0) * T, k); bz = mel(bz, q.z + (q.vz || 0) * T, k); } } D.bx = bx; D.bz = bz; return true;
  },
  tempsL_(d) { return .24 + d / 33; },
  // d'où elle part, et avec quel élan
  envolL_(a, D) { const e = a.monte ? 1.4 : a.ech, x = D.bx - a.x, z = D.bz - a.z, d = H(x, z) || 1, T = this.tempsL_(d), p = [a.x + x / d * .4, a.y + (a.ty || 0) + 1.98 * e, a.z + z / d * .4], q = D.but, y = Math.max(0, hauteur(D.bx, D.bz)) + (q ? (q.ty || 0) + (q.T.geant ? 4 : q.T.cheval ? 1.7 : 1.15 * (q.ech || 1)) : 0); return { p, T, v: [(D.bx - p[0]) / T, (y - p[1]) / T + .5 * CHUTE * T, (D.bz - p[2]) / T] }; },
  mainLeve_(a) {
    const D = a?.vie?.dr; if (!D) return; D.on = 0; if (D.mode === 'lance') { if (D.t > .02) { D.j = 0; D.mode = 'jet'; this.son.jouer('souffle', a.x, a.z); } else { D.mode = ''; D.t = 0; } } else D.mode = ''; D.tA = this.t;
  },

  /* ----- le geste, image par image ----- */
  guider_(a, V, M, dt) {
    this.lancesVolent_(a, dt); const D = this.poigne_(a); if (!D) return; const dr = Math.min(.05, dt / Math.max(.25, this.lent || 1)), ac = D.mode === 'arme' || D.mode === 'lance' || D.mode === 'jet' || D.change || D.mode === 'caresse' ? 1 : 0;
    D.k = borne(D.k + borne(ac - D.k, -dr * 3.2, dr * 9), 0, 1); D.e = borne(D.e + borne((D.mode === 'ecu' ? 1 : 0) - D.e, -dr * 3.4, dr * 7), 0, 1);
    { D.eyv += angle(D.ey - D.eyv) * (1 - Math.exp(-dr * 16)); D.ehv = (D.ehv || 0) + (D.eh - (D.ehv || 0)) * (1 - Math.exp(-dr * 14)); D.eN[0] = S(D.eyv); D.eN[1] = .10 - .30 * D.ehv; D.eN[2] = C(D.eyv); unit(D.eN); }
    { const w = 40, n = 2, h = dr / n; for (let i = 0; i < n; i++) { D.vu += (w * w * (D.u - D.us) - 1.7 * w * D.vu) * h; D.vv += (w * w * (D.v - D.vs) - 1.7 * w * D.vv) * h; D.us += D.vu * h; D.vs += D.vv * h; } } // l'arme a son poids, mais le doigt la tient
    if (D.au) this.balayer_(a, D, dr); const q = angle(D.cam + PI - a.cap), fx = S(q), fz = C(q), rx = -fz, rz = fx; let vr = 0, ro = 0, pen = 0, ye = 0;
    if (D.mode === 'jet') D.j += dr / .44;
    if (D.mode === 'lance' || D.mode === 'jet') {
      const E = this.envolL_(a, D), l = H(...E.v), s = S(a.cap), c = C(a.cap), vx = E.v[0] / l, vy = E.v[1] / l, vz = E.v[2] / l, X = vx * c - vz * s, Z = vx * s + vz * c, y = Math.atan2(X, Z); D.ts += (D.t - D.ts) * (1 - Math.exp(-dr * 18)); D.prise = -1; D.up[0] = 0; D.up[1] = 1; D.up[2] = 0;
      if (D.mode === 'lance') { const t = D.ts, r = .10 + .30 * t, k = 1 - Math.exp(-dr * 24); vers(D.m, -.13 - X * r, .24 + .05 * t, -.02 - Z * r, k); vers(D.w, X, vy, Z, k); vers(D.c, -.95, .30, -.45, k); vr = -.30 - .38 * t + borne(y, -1, 1) * .45; pen = -.10 * t; ro = .10 * t; }
      else { const u = D.j, f = doux(u, .0, .34), g = doux(u, .5, 1), k = 1 - Math.exp(-dr * 60); vers(D.m, mel(-.18, X * .50 - .06, f), mel(.27, .24 - .55 * g, f), mel(-.28, Z * .52 + .04, f), k); if (!D.parti) vers(D.w, X, vy, Z, 1); else vers(D.w, X * .5, -.5 * g, Z, k); vers(D.c, -.8, .35 - .8 * g, -.1, k); vr = mel(-.5, .45, f) * (1 - g * .6) + borne(y, -1, 1) * .4; pen = .34 * f * (1 - g); ro = -.10 * f * (1 - g); if (u > .30 && !D.parti) { D.parti = 1; this.jeterLance_(a, D, E); } if (u >= 1) { D.mode = D.on ? 'arme' : ''; D.parti = 0; D.t = D.ts = 0; D.u = D.us = .3; D.v = D.vs = .5; D.change = { t: 0 }; } }
      ye = borne(y, -1.2, 1.2);
    } else if (D.change) { // une autre lance l'attend dans le dos : les héros d'Homère partent au combat avec deux lances
      const h = D.change; h.t += dr / .50; const k = 1 - Math.exp(-dr * 24), p = h.t < .5; D.prise = 1; p ? vers(D.m, -.10, .26, -.20, k) : vers(D.m, -.16, .22, .34, k); p ? vers(D.w, .05, .95, -.25, k) : vers(D.w, -.2, .8, .5, k); vers(D.c, -.8, .3, -.2, k); vr = -.1; if (!p && D.vide) { D.vide = 0; this.son.jouer('pose', a.x, a.z); } if (h.t >= 1) D.change = null;
    } else if (D.mode === 'caresse') { // la paume descend le long de l'encolure, remonte, et le cheval s'y appuie
      this.flatter_(a, V, D, dr); vr = .16; pen = .46 + .16 * (D.fv ?? .5); ro = .04; ye = -.16;
    } else if (D.mode === 'arme' || D.k > 0 && D.mode !== 'ecu') {
      // le bout de l'arme sur une sphère autour de l'épaule : à droite et en haut de l'écran comme le doigt, et devant pour le reste
      const l2 = D.us * D.us + D.vs * D.vs, w = Math.sqrt(Math.max(.05, 1 - l2)); let X = rx * D.us + fx * w, Y = D.vs, Z = rz * D.us + fz * w; { const A = this.abaisser_(a, D, X, Z, dr); if (A > .01) { const p = H(X, Z), t = mel(Y / Math.max(.25, p), D.ait, A); Y = t * p; } } const l = H(X, Y, Z); X /= l; Y /= l; Z /= l; const g = Math.max(0, X), dr_ = Math.max(0, -X), k = 1 - Math.exp(-dr * 55);
      const mx = X * .40 - .02 + g * .10, my = Y * .34 - .10 * (1 - Math.abs(Y)) - .03, mz = Math.max(Z * .44 + .10, Z < 0 ? -.16 : .16 + g * .22); vers(D.m, mx, my, mz, k); D.w[0] = X * LONGUE - D.m[0]; D.w[1] = Y * LONGUE - D.m[1]; D.w[2] = Z * LONGUE - D.m[2]; unit(D.w); vers(D.c, -.75 - .2 * g, -.55 + .75 * g + .5 * Math.max(0, Y), -.5 + .5 * g, k); D.prise = 1;
      { const vx = rx * D.vu, vz = rz * D.vu, v = H(D.vu, D.vv); if (v > 1.2) vers(D.up, vx / v, D.vv / v, vz / v, 1 - Math.exp(-dr * 20)); } const y = Math.atan2(X, Math.max(.05, Z)); vr = y * .40 + borne(-D.vu * .02, -.25, .25); ro = -g * .26 + dr_ * .05 - g * Math.max(0, -Y) * .2; pen = .05 + Math.max(0, -Y) * .34 + g * .10; ye = y * .7;
    }
    if (D.mode === 'ecu') { pen += .20; vr += (D.eyv - .9) * .22; ye = D.eyv * .75; } { const k = 1 - Math.exp(-dr * 13), p = Math.max(D.k, D.e); D.vr += (vr * p - D.vr) * k; D.ro += (ro * p - D.ro) * k; D.pen += (pen * p - D.pen) * k; D.yeux += (ye * p - D.yeux) * k; }
    if (D.vide && !D.change && D.mode !== 'jet') D.change = { t: 0 };
    D.mode === 'arme' && D.k > .4 ? this.trancher_(a, V, M, D, dt) : D.vu0 = 0;
  },
  // le doigt donne le côté, l'œil du guerrier la hauteur : s'il y a un ennemi ou une bête de ce côté, à portée, la lance descend à hauteur de poitrine
  abaisser_(a, D, X, Z, dr) {
    const s = S(a.cap), c = C(a.cap), y0 = Math.atan2(X, Z), hs = a.y + (a.ty || 0) + 2.10 * (a.monte ? 1.4 : a.ech); /* son épaule */ let b = 0, t = 0; const voir = (m, h) => { const x = m.x - a.x, z = m.z - a.z, d = H(x, z); if (d > 5) return; const k = (1 - doux(Math.abs(angle(Math.atan2(x * c - z * s, x * s + z * c) - y0)), .30, .95)) * (1 - doux(d, 3.9, 5)); if (k > b) { b = k; t = borne((m.y + (m.ty || 0) + h - hs) / Math.max(1.3, d), -1.35, .6); } };
    this.autour(a.x, a.z, 5, m => { if (m === a || m.camp === a.camp || m.etat === 'mort' || m.bat?.paix) return; voir(m, m.T.geant ? 2.6 : m.T.cheval ? 1.7 : 1.15 * (m.ech || 1)); }); if (b < .9 && this.betes) for (const q of this.betes) if (q.etat !== 'mort') voir(q, .8);
    if (b < .3) this.autour(a.x, a.z, 5, m => { /* personne à combattre : ses propres hommes aussi sentent la lance */ if (m !== a && m.camp === a.camp && m.etat !== 'mort' && !m.bat?.paix && !m.T.hero) voir(m, m.T.cheval ? 1.7 : 1.15 * (m.ech || 1)); });
    if (b < .5) for (const e of [2.6, 3.3]) { /* un mur à portée : la pointe va dedans */ const w = a.cap + y0; if (bloque(a.x + S(w) * e, a.z + C(w) * e)) { b = .8; t = -.28; break; } }
    const k = 1 - Math.exp(-dr * (b > (D.ai || 0) ? 16 : 7)); if (b > .01) D.ait = (D.ai || 0) < .05 ? t : D.ait + (t - D.ait) * k; D.ai = (D.ai || 0) + (b * .92 - (D.ai || 0)) * k; return D.ai;
  },
  // ce que la lance rencontre sur son chemin : sa vitesse vient du bras et du cheval
  trancher_(a, V, M, D, dt) {
    const c = V.cav, P = c?.wP, Q = c?.wM; if (!P) return; const ok = D.vu0 && H(P[0] - D.p0[0], P[2] - D.p0[2]) < 4, p0 = D.p0, q0 = D.q0, h = Math.max(dt, .004); if (ok && dt > .001) {
      const vb = H(P[0] - p0[0] - a.vx * dt, P[1] - p0[1], P[2] - p0[2] - a.vz * dt) / h; if (vb > 11 && (D.souffle -= dt) < 0) { D.souffle = .34; this.son.jouer('souffle', a.x, a.z); } else D.souffle -= dt; let n = 0, fort = 0;
      // un point de la hampe, entre l'image d'avant et celle-ci : b, du poing (0) à la pointe (1)
      const X = (i, b, t) => mel(mel(q0[i], Q[i], t), mel(p0[i], P[i], t), b), vit = (i, b) => ((P[i] - p0[i]) * b + (Q[i] - q0[i]) * (1 - b)) / h;
      const touche = (m, r, y0, y1) => { for (let s = 1; s <= 4; s++) for (const b of [1, .88, .7, .45]) { const t = s / 4, x = X(0, b, t), y = X(1, b, t), z = X(2, b, t); if (y > y0 && y < y1 && H(x - m.x, z - m.z) < r) return [x, y, z, b]; } return null; };
      this.autour(a.x, a.z, 5.4, m => { if (m === a || m.etat === 'mort' || m.bat?.paix || m.vole || this.t - (m.coupD ?? -9) < .30) return; const y0 = m.y + (m.ty || 0) - .2, k = touche(m, .52 + (m.T.corps || 0) + (m.bat?.cav ? .40 : 0), y0, y0 + (m.T.geant ? 6.5 : m.T.cheval ? 3.1 : 2.2 * (m.ech || 1)) + .3); if (!k) return;
        m.coupD = this.t; n++; const b = k[3], ux = vit(0, b) - (m.vx || 0), uz = vit(2, b) - (m.vz || 0); if (this.percuter_(m, a, ux, uz, H(ux, vit(1, b), uz), b > .6) > 1) fort = 1; this.fx.eclat(k[0], k[1], k[2]); });
      if (this.betes) for (const q of this.betes) if (q.etat !== 'mort' && H(q.x - a.x, q.z - a.z) < 5.4 && touche(q, .85, q.y - .2, q.y + 2.2)) { this.abattreBete_(q, a); n++; }
      if (this.t - (D.tB ?? -9) > .34) for (const b of [1.28, 1.12, 1, .8]) { const x = X(0, b, 1), y = X(1, b, 1), z = X(2, b, 1); if (this.ebrecher_(a, x, y, z, .085 * borne(H(vit(0, b), vit(2, b)) / 9, .5, 1.6))) { D.tB = this.t; n++; break; } }
      if (n) { D.vu *= .82; D.vv *= .82; this.son.jouer(R() < .5 ? 'fer' : 'impact', a.x, a.z); this.secousse = Math.max(this.secousse, .12 + a.v * .006); this.enserie_(M, n, fort && a.v > 6); V.calme = 0; } }
    D.p0.set(P); D.q0.set(Q); D.vu0 = 1;
  },
  enserie_(M, n, fort) { if (!M) return; M.serie = (this.t - (M.sT || -9) < 2.6 ? M.serie : 0) + n; M.sT = this.t; M.toque = (M.toque || 0) + 1; M.fort = fort ? 1 : 0; },
  // tout ce que la lance touche tombe, ami ou ennemi : de la pointe, il meurt ; du bois, il est renversé et se relève si le coup était doux.
  // Un héros des nôtres n'est que jeté à terre ; un géant, un roi, une machine encaissent selon l'élan. Rend 0 s'il tient, 1 s'il tombe, 2 s'il meurt
  percuter_(m, a, ux, uz, v, pointe) {
    const l = H(ux, uz) || 1, x = l > .5 ? ux / l : S(a.cap), z = l > .5 ? uz / l : C(a.cap), e = Math.min(v, 26), D = a.vie?.dr, ami = m.camp === a.camp, b = m.bat; if (D) D.touche++; if (!b) return 0;
    const gros = m.T.geant || m.T.creature, chef = m.T.hero || b.main, pied = !b.cav && !gros && !b.T.cata, jet = e > 20 ? 1 : 0, tombe = () => this.projeter(m, x, z, 2.7 + e * .30 + jet * .5, { vy: 1.6 + e * .11 }); // la lance jetée l'arrache au rang
    if (chef && ami) { if (pied) tombe(); return 1; }
    if (gros || chef || b.T.cata || m.T.char) { if (!ami) { if (pied && e > 9) tombe(); this.blesser(m, a.T.deg * borne(.5 + .13 * v, .8, 3.6) * (pointe ? 1.4 : .8), a, x * 4, z * 4); } return m.etat === 'mort' ? 2 : 1; }
    if (b.egide > 0 || b.cache) return 0; if (pied) tombe(); else if (!m.pied) m.cabre = Math.max(m.cabre || 0, 1.2);
    if (!pointe && e < 8 && R() < .6) { if (!ami) this.blesser(m, a.T.deg * .6, a, x * 2, z * 2); return 1; }
    m.parQui = a; this.tuer(m, x * (3.6 + e * .28 + jet), z * (3.6 + e * .28 + jet)); this.son.jouer('mort', m.x, m.z); return 2;
  },
  // la pointe dans un mur ennemi : la pierre saute, et le bâtiment finit par tomber. part : ce qu'un coup emporte
  ebrecher_(a, x, y, z, part) {
    if (!bloque(x, z) && !plein(x, z)) return false; let m = 4, k = null; for (const q of this.batis) { if (q.camp === a.camp || q.mort || q.replie) continue; const d = H(q.x - x, q.z - z) - (q.r || 2) * (q.genre === 'fort' ? 1.5 : 1); if (d < m) { m = d; k = q; } } if (!k || y > hauteur(x, z) + (k.h || 6) + 1) return false;
    this.frapperBati(k, Math.min(k.max || 2000, 9000) * part, a); this.fx.eclat(x, y, z); for (let i = 0; i < 5; i++) this.fx.poussiere(x + (R() - .5) * .8, y - .3 + R() * .8, z + (R() - .5) * .8, -S(a.cap) * 2, -C(a.cap) * 2, .9); this.son.jouer('impact', x, z); return true;
  },
  // la chasse à courre : la bête tombe, et il la ramasse en passant
  abattreBete_(q, a) { this.toucherBete(q, 1e3, a); this.fx.eclat(q.x, q.y + 1, q.z); q.prise = 1; },
  ramasser_(a) { for (const q of this.betes || []) if (q.prise && q.viande > 0 && q.phB > .7 && H(q.x - a.x, q.z - a.z) < 5.5) { const n = Math.round(q.viande); this.nour += n; q.viande = 0; q.t = 0; q.prise = 0; this.dire('gain', { x: q.x, y: q.y + 2.2, z: q.z, txt: '+' + n, q: 'nour', gros: 1 }); this.son.jouer('or', q.x, q.z); } },
  // la main sur la crinière : elle va où va le doigt, et le cheval baisse la tête, content
  flatte_(a, on, du = 0, dv = 0) { const D = this.poigne_(a); if (!D) return; if (on && D.mode !== 'caresse') { D.mode = 'caresse'; D.fl = .5; D.flT = 0; this.son.ebrouer?.(a.x, a.z); } else if (!on && D.mode === 'caresse') D.mode = ''; D.fl = borne((D.fl ?? .5) - dv + Math.abs(du) * .2, 0, 1); D.tA = this.t; },
  flatter_(a, V, D, dr) {
    D.flT += dr; if (this.t - D.tA > .5) D.fl += (.5 + .5 * S(D.flT * 2.6) - D.fl) * (1 - Math.exp(-dr * 5)); /* le doigt s'arrête : il continue seul, lentement */ D.fv = (D.fv ?? D.fl) + (D.fl - (D.fv ?? D.fl)) * (1 - Math.exp(-dr * 12)); D.prise = 1; if ((D.ebT = (D.ebT ?? 3.5) - dr) < 0) { D.ebT = 4 + R() * 4; this.son.ebrouer?.(a.x, a.z); }
  },
  // il se couvre : ce qui vient du côté du bouclier s'y arrête. Levé à l'instant du coup, il renvoie l'homme
  couvrir_(a, d, src) {
    const D = a.vie?.dr; if (!D || !(D.e > .4) || !src) return d; const y = angle(Math.atan2(src.x - a.x, src.z - a.z) - a.cap), ecu = !Echine.sansEcu(a); if (Math.abs(angle(y - D.eyv)) > (ecu ? 1.3 : .9)) return d; const c = a.vie.cav, g = c?.mg, M = a.bat.main; if (g) for (const [i, k] of ['mg0', 'mg1', 'mg2'].entries()) { const o = c[k]; if (o) o[1] -= D.eN[i] * 1.4; } /* le choc repousse le bras */ const x = a.x + S(a.cap + D.eyv) * 1.0, z = a.z + C(a.cap + D.eyv) * 1.0; if (this.t - (D.tP || -9) > .12) { D.tP = this.t; this.fx.eclat(x, a.y + 2.0, z); this.son.jouer('bouclier', a.x, a.z); this.secousse = Math.max(this.secousse, .07); }
    if (this.t - D.eT < .36 && H(src.x - a.x, src.z - a.z) < 5 && !src.T.geant && src.bat && !src.bat.cav && src.etat === 'vif') { this.projeter(src, S(a.cap + y), C(a.cap + y), 4.2, { vy: 1.5 }); M.nRip = (M.nRip || 0) + 1; this.son.jouer('fer', a.x, a.z); } return d * (src.T.geant ? .30 : ecu ? .04 : .30);
  },

  /* ----- la lance, une fois partie ----- */
  jeterLance_(a, D, E) { const L = this.lances_ ??= [], p = a.vie.cav?.wM; D.vide = 1; D.tL = this.t; L.push({ t: 0, p: E.p, v: E.v, x: E.p[0], y: E.p[1], z: E.p[2], ax: unit(V3(...E.v)), vu: new Set(), a, n: 0, but: D.but }); while (L.length > 6) L.shift(); this.son.jouer('arc', a.x, a.z); if (p) { const q = L[L.length - 1]; q.p = [p[0], p[1], p[2]]; const T = E.T, x1 = E.p[0] + E.v[0] * T, y1 = E.p[1] + E.v[1] * T - .5 * CHUTE * T * T, z1 = E.p[2] + E.v[2] * T; q.v = [(x1 - p[0]) / T, (y1 - p[1]) / T + .5 * CHUTE * T, (z1 - p[2]) / T]; } },
  lancesVolent_(a, dt) {
    const L = this.lances_; if (!L) return; for (const q of L) { if (q.dans) { this.fichee_(q); continue; } if (q.fixe) { q.vib = Math.max(0, (q.vib || 0) - dt); continue; } const n = Math.max(1, Math.ceil(dt * H(...q.v) / .5)), h = dt / n; for (let i = 0; i < n && !q.fixe; i++) { q.t += h; const vy = q.v[1] - CHUTE * q.t; q.x = q.p[0] + q.v[0] * q.t; q.y = q.p[1] + q.v[1] * q.t - .5 * CHUTE * q.t * q.t; q.z = q.p[2] + q.v[2] * q.t; q.ax[0] = q.v[0]; q.ax[1] = vy; q.ax[2] = q.v[2]; unit(q.ax); const tx = q.x + q.ax[0] * 1.5, ty = q.y + q.ax[1] * 1.5, tz = q.z + q.ax[2] * 1.5, g = Math.max(0, hauteur(tx, tz)), ux = q.ax[0], uz = q.ax[2];
        // à quelques pas de celui qu'elle va frapper, le temps se retient : on la voit arriver
        if (q.but && !q.vue && q.but.etat !== 'mort' && H(q.but.x - tx, q.but.z - tz) < 6.5) { q.vue = 1; this.agonie_ = { m: q.but, t: 0, d: 1.7 }; }
        this.autour(tx, tz, 3, m => { if (q.fixe || q.vu.has(m) || m === a || m.etat === 'mort' || m.bat?.paix) return; const r = .66 + (m.T.corps || 0) + (m.bat?.cav ? .4 : 0), y0 = m.y + (m.ty || 0) - .1, y1 = y0 + (m.T.geant ? 7 : m.T.cheval ? 2.8 : 2.1 * (m.ech || 1)); if (ty < y0 || ty > y1 || H(tx - m.x, tz - m.z) > r) return; q.vu.add(m); q.n++; const cav = m.bat?.cav, k = this.percuter_(m, a, ux * 26, uz * 26, 26, 1); this.fx.eclat(m.x, ty, m.z); this.son.jouer('impact', m.x, m.z); this.enserie_(this.heros?.main, 1, 0);
          if (k > 1) { /* il meurt au ralenti, la lance dans le corps, et l'on entend son cri */ this.agonie_ = { m, t: 0, d: 2.5, chute: 1 }; this.son.agonie?.(m.x, m.z, cav); if (!cav && m.rag) { q.fixe = 1; this.ficher_(q, m); return; } } if (m.T.geant || m.T.hero || q.n > 1) { q.v[0] *= .22; q.v[2] *= .22; q.p = [q.x, q.y, q.z]; q.v[1] = Math.min(0, vy) * .3; q.t = 0; } });
        if (q.fixe) break; for (const b of this.betes || []) if (b.etat !== 'mort' && !q.vu.has(b) && H(b.x - tx, b.z - tz) < (b === a.vie?.dr?.vise ? 1.9 : 1.25) && ty < b.y + 2.3) { q.vu.add(b); this.abattreBete_(b, a); this.son.jouer('impact', b.x, b.z); this.agonie_ = { m: b, t: 0, d: .9 }; }
        if (ty <= g + .02 || bloque(tx, tz) && ty < g + 3.2) { q.fixe = 1; q.vib = .9; this.ebrecher_(a, tx, ty, tz, .11); if (ty <= g + .02) { q.y += g - ty - .12; this.fx.poussiere(tx, g, tz, ux, uz, .8); if (q.ax[1] > -.42) { q.ax[1] = -.42; unit(q.ax); q.x = tx - q.ax[0] * 1.5; q.z = tz - q.ax[2] * 1.5; q.y = g - .14 - q.ax[1] * 1.5; } } this.son.jouer('impact', tx, tz); } if (q.t > 6) q.fixe = 1; } }
  },
  // elle reste dans le corps qu'elle a traversé, et tombe avec lui : on garde sa place dans le repère de la poitrine
  ficher_(q, m) { const c = m.rag, F = c.haut, v = q.ax; c.cadres(); q.dans = c; q.de = m; q.lx = [0, 1, 2].map(i => F[i * 3] * v[0] + F[i * 3 + 1] * v[1] + F[i * 3 + 2] * v[2]); q.av = .55; this.fichee_(q); },
  fichee_(q) {
    const c = q.dans, F = c.haut, p = c.p; if (q.de.rag !== c) { /* le corps a disparu, la lance aussi */ q.y = -50; q.dans = null; return; } const w = v => [0, 1, 2].map(i => F[i] * v[0] + F[3 + i] * v[1] + F[6 + i] * v[2]), A = w(q.lx), x = (p[9] + p[18]) / 2, y = (p[10] + p[19]) / 2 - .05, z = (p[11] + p[20]) / 2; unit(A); for (const e of [-1.35 - q.av, 1.5 - q.av]) { const g = Math.max(0, hauteur(x + A[0] * e, z + A[2] * e)) + .03, d = g - (y + A[1] * e); if (d > 0) { A[1] += d / e; unit(A); } } q.ax[0] = A[0]; q.ax[1] = A[1]; q.ax[2] = A[2]; q.x = x - A[0] * q.av; q.y = y - A[1] * q.av; q.z = z - A[2] * q.av;
  },
};

/* ---------- ce que l'on voit ---------- */
const BOIS = [.34, .20, .095], CUIR = [.15, .065, .032], BRONZE = [.80, .50, .185], OR = [1, .70, .27], LAME = [.93, .74, .46];
class Forme { // des tubes et des lames, d'un seul tenant
  constructor() { this.P = []; this.K = []; this.M = []; this.I = []; }
  p(x, y, z, k, m) { this.P.push(x, y, z); this.K.push(...k); this.M.push(m); return this.P.length / 3 - 1; }
  // un tube autour de l'axe z : profil [z, rayon, couleur, métal]
  tour(L, n = 12) { let a = -1; for (const [z, r, k, m] of L) { const b = this.P.length / 3; for (let i = 0; i <= n; i++) this.p(S(i / n * TAU) * r, C(i / n * TAU) * r, z, k, m); if (a >= 0) for (let i = 0; i < n; i++) this.I.push(a + i, a + i + 1, b + i, a + i + 1, b + i + 1, b + i); a = b; } return this; }
  // une lame : [z, demi-largeur (y), demi-épaisseur (x)] ; l'arête au milieu, le fil aux deux bords
  lame(L, k, f) { let a = -1; for (const [z, l, e] of L) { const b = this.P.length / 3, Q = [[0, -l, f], [e * .55, -l * .72, k], [e, 0, f], [e * .55, l * .72, k], [0, l, f], [-e * .55, l * .72, k], [-e, 0, f], [-e * .55, -l * .72, k], [0, -l, f]]; for (const [x, y, c] of Q) this.p(x, y, z, c, 1); if (a >= 0) for (let i = 0; i < 8; i++) this.I.push(a + i, a + i + 1, b + i, a + i + 1, b + i + 1, b + i); a = b; } return this; }
  // un cordon le long de points
  cordon(Q, r, k, m, n = 6) { let a = -1; for (let j = 0; j < Q.length; j++) { const p = Q[j], A = Q[Math.max(0, j - 1)], B = Q[Math.min(Q.length - 1, j + 1)], T = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(), U = new THREE.Vector3(0, 0, 1).cross(T); if (U.lengthSq() < 1e-4) U.set(1, 0, 0); U.normalize(); const W = new THREE.Vector3().crossVectors(T, U), b = this.P.length / 3, rr = typeof r === 'function' ? r(j / (Q.length - 1)) : r; for (let i = 0; i <= n; i++) { const g = i / n * TAU, c = C(g) * rr[0], s = S(g) * rr[1]; this.p(p[0] + U.x * c + W.x * s, p[1] + U.y * c + W.y * s, p[2] + U.z * c + W.z * s, k, m); } if (a >= 0) for (let i = 0; i < n; i++) this.I.push(a + i, a + i + 1, b + i, a + i + 1, b + i + 1, b + i); a = b; } return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.K, 3)); g.setAttribute('aMe', new THREE.Float32BufferAttribute(this.M, 1)); g.setIndex(this.I); g.computeVertexNormals(); return g; }
}
const lance = () => new Forme().tour([[-.80, .002, BRONZE, 1], [-.70, .010, BRONZE, 1], [-.62, .0155, OR, 1], [-.60, .0155, OR, 1], [-.598, .0125, BOIS, 0], [-.13, .0140, BOIS, 0], [-.128, .0170, CUIR, 0], [.12, .0170, CUIR, 0], [.122, .0140, BOIS, 0], [1.20, .0112, BOIS, 0], [1.202, .0150, OR, 1], [1.22, .0150, OR, 1], [1.24, .0132, BRONZE, 1], [1.36, .0100, BRONZE, 1]], 10).lame([[1.33, .008, .009], [1.37, .027, .009], [1.42, .036, .008], [1.50, .029, .006], [1.58, .015, .0045], [1.64, .0008, .001]], BRONZE, LAME).geo();
// l'intérieur du bouclier : la bride de bronze où passe l'avant-bras, la poignée, la cordelette et ses clous
function sangles() {
  const F = new Forme(), fond = r => .034 - .115 * Math.pow(Math.min(1, r / .487), 3.2), N = 20; { let a = -1; for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1, y = .20 * t, q = doux(1 - Math.abs(t), .30, .78), z = mel(fond(Math.abs(y)) - .004, -.070, q), l = .050 - .012 * q + .022 * doux(Math.abs(t), .8, 1), b = F.P.length / 3; for (const [x, e] of [[-l, 0], [-l * .8, -.004], [l * .8, -.004], [l, 0], [l * .8, .003], [-l * .8, .003], [-l, 0]]) F.p(x - .015, y, z + e, e < 0 ? OR : BRONZE, 1); if (a >= 0) for (let k = 0; k < 6; k++) F.I.push(a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1); a = b; } }
  F.cordon(Array.from({ length: 15 }, (_, i) => { const t = i / 14 * 2 - 1, q = doux(1 - Math.abs(t), .05, .6); return [.232 + .01 * q, .135 * t, mel(fond(H(.232, .135 * t)), -.018, q)]; }), u => { const q = .0085 + .004 * doux(1 - Math.abs(u * 2 - 1), .3, .7); return [q, q]; }, CUIR, 0, 7); const clou = (x, y, r = .014) => { const z = fond(H(x, y)), c = F.p(x, y, z - .010, OR, 1), d = F.P.length / 3; for (let i = 0; i <= 8; i++) F.p(x + S(i / 8 * TAU) * r, y + C(i / 8 * TAU) * r, z + .002, OR, 1); for (let i = 0; i < 8; i++) F.I.push(c, d + i + 1, d + i); }; clou(.232, .14); clou(.232, -.14); const n = F.I.length;
  for (let k = 0; k < 8; k++) { const g = (k + .5) / 8 * TAU, h = (k + 1.5) / 8 * TAU; clou(S(g) * .405, C(g) * .405, .012); F.cordon(Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = mel(g, h, t), r = .405 - .055 * S(PI * t); return [S(a) * r, C(a) * r, fond(r) - .010 - .010 * S(PI * t)]; }), [.0055, .0055], [.42, .10, .06], 0, 5); } const q = F.geo(); q.userData.court = n; return q;
}
function matiere() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: 1, envMapIntensity: 2, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMe; varying float vMe; varying vec3 vLo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMe = aMe; vLo = position;'); ombrer(s, null, true); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMe; varying vec3 vLo;').replace('#include <color_fragment>', '#include <color_fragment>\n{ float f_ = fract(sin(dot(floor(vLo*vec3(900.,900.,60.)), vec3(12.99,78.23,37.7)))*43758.5); diffuseColor.rgb *= mix(.82+.30*f_, .94+.10*f_, vMe); }').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.72, .26, vMe);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vMe;'); }; m.customProgramCacheKey = () => 'armes-heros'; return m;
}
const TR = 16;
export class Armes {
  constructor(P, sc) {
    ARMES.v = this; const m = matiere(), G = [lance(), sangles()]; this.lance = P.ajouter(G[0], m, null); this.sangles = P.ajouter(G[1], m, null); for (const q of [this.lance, this.sangles]) { q.matrixAutoUpdate = false; q.visible = false; } this.sangles.castShadow = false;
    this.vols = Array.from({ length: 6 }, () => { const q = new THREE.Mesh(G[0], m); q.castShadow = q.receiveShadow = true; q.visible = false; q.userData.mobile = true; q.scale.setScalar(1.4); sc.add(q); return q; }); this.arc = new Arc(sc);
    { const g = this.gt = new THREE.BufferGeometry(), ix = []; this.pt = new THREE.BufferAttribute(new Float32Array(TR * 6), 3); this.at = new THREE.BufferAttribute(new Float32Array(TR * 4), 2); for (const q of [this.pt, this.at]) q.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.pt); g.setAttribute('aA', this.at); for (let i = 0; i < TR - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); this.voile = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec2 aA; varying vec2 vA; void main(){ vA = aA; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vA; void main(){ float u = vA.y; gl_FragColor = vec4(1.15,.94,.62, vA.x*(.05+.30*u*u+.55*smoothstep(.86,1.,u))*.55); }' })); this.voile.frustumCulled = false; this.voile.renderOrder = 6; this.voile.visible = false; this.voile.userData.mobile = true; sc.add(this.voile); this.T = []; }
    this.q = new THREE.Quaternion(); this.z = new THREE.Vector3(0, 0, 1); this.v = new THREE.Vector3();
  }
  // TH : le cavalier dans le repère du groupe ; M : douze nombres, l'objet dans celui du cavalier
  poser(q, TH, M) { const e = q.matrix.elements; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { let v = j === 3 ? TH[i * 4 + 3] : 0; for (let k = 0; k < 3; k++) v += TH[i * 4 + k] * M[k * 4 + j]; e[j * 4 + i] = v; } q.matrixWorldNeedsUpdate = true; }
  suivre(TH, V, ecu, t) {
    const D = V?.dr, a = D ? RENE.quoi : ''; if (this.lance.visible = !!a) this.poser(this.lance, TH, RENE.arme); if (this.sangles.visible = ecu) { this.poser(this.sangles, TH, RENE.ecu); this.sangles.geometry.setDrawRange(0, RENE.rx < .44 || RENE.ry > .52 ? this.sangles.geometry.userData.court : Infinity); }
    /* le voile de lumière derrière la lame */ const L = this.T, c = V?.cav; if (D && c?.wP && D.mode === 'arme') { const p = L[0], v = p ? H(c.wP[0] - p.b[0] - (p.ax - 0) * 0, c.wP[1] - p.b[1], c.wP[2] - p.b[2]) : 0; if (v > 4) L.length = 0; L.unshift({ a: [0, 1, 2].map(i => mel(c.wM[i], c.wP[i], .55)), b: [...c.wP], t, f: borne((H(D.vu, D.vv) - 2.5) / 7, 0, 1) }); } while (L.length > TR || L.length && t - L[L.length - 1].t > .17) L.pop();
    this.voile.visible = L.length > 2; if (L.length > 2) { const p = this.pt.array, u = this.at.array; for (let i = 0; i < TR; i++) { const q = L[Math.min(i, L.length - 1)]; for (let k = 0; k < 3; k++) { p[i * 6 + k] = q.a[k]; p[i * 6 + 3 + k] = q.b[k]; } const f = i < L.length ? (1 - (t - q.t) / .17) * q.f : 0; u[i * 4] = u[i * 4 + 2] = Math.max(0, f); u[i * 4 + 1] = 0; u[i * 4 + 3] = 1; } this.pt.needsUpdate = this.at.needsUpdate = true; }
  }
  voler(L, t) { for (let i = 0; i < 6; i++) { const q = this.vols[i], l = L?.[i]; if (!(q.visible = !!l)) continue; const v = this.v.set(l.ax[0], l.ax[1], l.ax[2]); if (l.vib > 0) { v.x += .05 * l.vib * S(t * 62); v.z += .05 * l.vib * C(t * 55); v.normalize(); } q.position.set(l.x, l.y, l.z); q.quaternion.setFromUnitVectors(this.z, v); } }
}

/* ---------- les médailles ---------- */
export const MainDroite = {
  // on presse, on tient, on relâche ; ce qui est tenu attend que la main soit libre
  agir_(k, on) {
    const I = this.inc_, j = this.jeu, a = j.heros?.membres?.[0], D = a && j.enSelle_(a) ? j.poigne_(a) : null; if (!I) return; if (!on) { if (k === 'jet') { I.jet = null; if (D?.mode === 'lance') j.mainLeve_(a); } else if (k === 'ecu') { I.ecu = 0; if (D?.mode === 'ecu') j.mainLeve_(a); } else if (I.mene) { I.mene = 0; if (D?.mode === 'arme') j.mainLeve_(a); } else if (D) j.frapperL_(a, 0); return; }
    if (!D) return; if (k === 'coup') { I.ecu = 0; if (D.mode === 'ecu') D.mode = ''; return j.frapperL_(a, 1); } if (k === 'jet') { I.jet = { libre: 0, g: 0, d: 24 }; if (D.au) { D.au = null; D.mode = ''; } if (D.mode !== 'jet' && !D.change) D.on = j.viserLance_(a, I.a) ? 1 : 0; } else I.ecu = 1;
  },
  // le doigt posé sur « frapper » glisse : la lance est à lui jusqu'à ce qu'il se lève
  menerL_(dx, dy) {
    const I = this.inc_, j = this.jeu, a = j.heros?.membres?.[0], D = a && j.enSelle_(a) ? j.poigne_(a) : null; if (!D) return; const pris = D.mode === 'lance' || D.mode === 'jet' || D.change; if (!I.mene) { /* la médaille est en bas à droite : la lance y commence aussi, et le pouce qui part à gauche fauche */ I.mene = 1; D.au = null; if (!pris) { j.mainSuit_(a, I.a); D.u = .92; D.v = -.05; } }
    const r = Math.min(this.W, this.H) * (document.body.classList.contains('tel') ? .19 : .115); if (!pris) j.mainMene_(a, dx / r, -dy / r * .7); /* un grand geste du pouce la mène d'un bord à l'autre */
  },
  // le doigt posé sur « jeter » glisse : il choisit le côté et la distance ; au bord du regard, l'œil tourne avec lui
  viserD_(dx, dy) {
    const I = this.inc_, J = I.jet, D = this.jeu.heros?.membres?.[0]?.vie?.dr; if (!J || !D) return; if (!J.libre) { J.libre = 1; if (D.mode === 'lance') { J.g = borne(angle(D.cap - I.a - PI), -.42, .42); J.d = D.d; } D.vise = null; }
    J.g -= dx * .0046; const o = J.g - borne(J.g, -.42, .42); J.g -= o; I.rx = (I.rx || 0) + o; J.d = borne(J.d - dy * .13, PRES, LOIN);
  },
  // le doigt tourne la caméra ; elle le suit avec un peu de poids
  tournerOeil_(dx, dy) { const I = this.inc_; I.oeil = (I.oeil || 0) + Math.abs(dx); I.rx = (I.rx || 0) - dx * .0062; I.ry = (I.ry || 0) + dy * .0032; I.libre = 3; },
  // à chaque image : ce qui est tenu ; la lance levée montre son vol, et le temps retient son souffle
  majDroite_(dt, sel) {
    const I = this.inc_, j = this.jeu, a = j.heros?.membres?.[0], D = a?.vie?.dr; if (!sel) { I.jet = null; I.ecu = I.mene = 0; } if (!D) return; D.vue = I.a; if (!D.au) D.cam = I.a; if (I.mene && !D.au && !D.mode && !D.change && !D.vide) j.mainSuit_(a, I.a); if (I.droite || I.actes_ && !I.mene) I.libre = Math.max(I.libre || 0, .8);
    if (I.jet) { if (D.mode !== 'jet' && !D.change && (I.jet.libre ? j.viserLa_(a, I.jet.d, I.a + PI + I.jet.g) : j.viserLance_(a, I.a))) D.on = 1; } else if (I.ecu && D.mode !== 'jet' && !D.change && !D.au) { if (D.mode === 'ecu') j.couvreVers_(a); else { j.mainPose_(a, I.a); j.mainCouvre_(a); } }
    const A = ARMES.v?.arc; if (!A) return; const on = D.mode === 'lance' && D.t > 0; I.tendu = on ? (I.tendu || 0) + dt / Math.max(.25, j.lent || 1) : 0; if (on || A.uV.value > .02) { A.U.uT.value = performance.now() / 1000 % 1000; if (on) { const E = j.envolL_(a, D), un = 2 * Math.tan(this.camera.fov * PI / 360) / this.H; A.U.uR.value += ((D.but ? 1 : 0) - A.U.uR.value) * .25; A.U.uK.value = 1; A.ruban(trajet(E.p, E.v, E.T * .97), 2.1, this.camera.position, un, 0); A.poser(D.bx, D.bz, D.but ? 1.5 : 1.15); } A.finir(); }
  },
};
