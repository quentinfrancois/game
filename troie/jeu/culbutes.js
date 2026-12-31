// Personne ne glisse. Un cheval n'avance que dans son axe : ce qui le pousse de côté l'infléchit, ce qui le pousse en arrière le retient.
// Et quand il n'y a vraiment plus la place de passer, on ne dérape pas à travers les autres : on trébuche, on roule vers l'endroit libre, et l'on se relève.
import { hauteur, bloque } from './monde.js';
import { plein } from './empreintes.js';
import { droit } from './bataille.js';

const S = Math.sin, C = Math.cos, R = Math.random, borne = (v, a, b) => v < a ? a : v > b ? b : v, lisse = t => { t = borne(t, 0, 1); return t * t * (3 - 2 * t); }, tour = v => Math.atan2(S(v), C(v));
const SOL = 1.25, LEVE = 1.75, FIN = 1.55, SELLE = .62, PASH = { marche: 1.31, course: 2.89 }; // à terre à, se relève à, en tant de secondes ; hauteur d'un homme en selle
export const Culbutes = {
  // déplacer un cheval sans qu'il dérape : (x, z) est ce que les autres et les murs lui demandent pendant cet instant
  deporter_(a, x, z, dt) {
    const s = S(a.cap), c = C(a.cap), v = Math.max(0, a.v), ch = a.T.char ? .6 : 1; let av = x * s + z * c, la = x * c - z * s;
    if (av < 0) { const r = Math.min(-av, v * dt); a.v = Math.max(0, v - r / dt * .7); av = -r - Math.min(-av - r, .75 * dt * ch); a.recul_ = v < .4; } else { av = Math.min(av, .7 * dt); a.recul_ = false; }
    const lim = (.45 + .19 * Math.min(v, 7)) * dt * ch; if (v > .8) a.cap += borne(la / dt * .35, -.75, .75) * dt; la = borne(la, -lim, lim);
    const u = la * c + av * s, w = -la * s + av * c; a.dep_ = Math.min((a.dep_ || 0) + Math.abs(la) + (a.recul_ ? -av : 0), 1.1 * dt); const px = a.x, pz = a.z; this.bouger(a, u, w); if (a.ax !== undefined && !a.aile) { a.ax += a.x - px; a.az += a.z - pz; }
  },
  // l'allure que montrent ses jambes : son avance, plus les pas de côté ou de recul qu'on vient de lui faire faire
  jambesCheval_(a, dt) { const r = (a.dep_ || 0) / dt; a.dep_ = 0; a.pl_ = (a.pl_ || 0) + (r - (a.pl_ || 0)) * Math.min(1, dt * 10); return a.v + (a.pl_ > .12 ? a.pl_ : 0); },
  // de : renversé par plus fort que lui, un rocher par exemple ; ni répit, ni place à trouver
  tombable_(a, de) { const b = a.bat, T = a.T; return a.etat === 'vif' && a.pv > 0 && !a.culb && b && !b.civ && !b.main && (de || !b.cerne && !b.fige) && !b.haut && !T.hero && !T.geant && !T.char && !T.creature && !T.boss && !T.corps && !a.sur && !a.vole && !a.aile && !this.tisFige && (de || !(a.tombeT > this.t) && !(b.tombeT > this.t) && !(this.tombeT > this.t)); },
  auCombat_(b) { return !!b.melee || b.fougue > 0 || b.contact_ > this.t || b.presse_ > this.t; },
  // la meilleure place où finir de rouler, à peu près du côté où l'on est poussé
  ouRouler_(a, ux, uz, D) {
    const w0 = Math.atan2(ux, uz), cv = a.T.cheval || a.monte; let m = -1e9, r = null; for (const d of D) for (const e of [0, .5, -.5, 1, -1, 1.6, -1.6]) {
      const w = w0 + e, x = a.x + S(w) * d, z = a.z + C(w) * d; if (bloque(x, z) || plein(x, z) || !droit(a.x, a.z, x, z)) continue; if (cv && (bloque(x + S(a.cap), z + C(a.cap)) || bloque(x - S(a.cap), z - C(a.cap)))) continue;
      let l = cv ? 3 : 1.8; this.autour(x, z, l, (q, k) => { if (q !== a) l = Math.min(l, Math.sqrt(k)); }); const n = l * 1.6 - Math.abs(e) * .5 - d * .25; if (n > m) { m = n; r = [x, z, l]; }
    } return r && r[2] > (cv ? 1.3 : .8) ? r : null;
  },
  // plus la place de passer : il tombe du côté libre
  trebucher(a, ux, uz, de) {
    if (!this.tombable_(a, de)) return false; if (!de && !this.auCombat_(a.bat)) { a.pr_ = 0; a.minceT = this.t + 2.5; return false; } /* loin de l'ennemi, on ne tombe pas : on se met de profil et l'on se faufile */ const cv = a.T.cheval || a.monte; let P = this.ouRouler_(a, ux, uz, cv ? [1.6, 2.6, 3.6] : [1.1, 1.8, 2.6]); if (!P && de) { const l = Math.hypot(ux, uz) || 1, x = a.x + ux / l * 1.5, z = a.z + uz / l * 1.5; P = bloque(x, z) || !droit(a.x, a.z, x, z) ? [a.x, a.z] : [x, z]; } if (!P) { a.tombeT = this.t + 1.2; return false; }
    const b = a.bat, dx = P[0] - a.x, dz = P[1] - a.z, d = Math.hypot(dx, dz) || 1; a.pr_ = 0; a.degage = null; if (!de) { a.tombeT = this.t + 16 + R() * 6; b.tombeT = this.t + (cv ? 2.4 : 1.1); this.tombeT = this.t + .22; } this.nTombe = (this.nTombe || 0) + 1;
    if (!cv) { const v = 1.5 + d * 1.25; this.chuter(a, dx / d * v, 1.0 + R() * .5, dz / d * v, .45 + R() * .3, (R() - .5) * 2.4); return true; }
    a.etat = 'terre'; a.t = 0; a.coup = 0; a.frappe = null; a.cible = null; a.cabre = 0; a.veutCabrer = undefined; a.culb = { t: 0, x0: a.x, z0: a.z, x1: P[0], z1: P[1], v: a.v, h: null }; if (!/^selle/.test(a.clB)) { a.clA = a.clB = 'selleRepos'; a.mx = 1; } this.allure(a, 'death', .14); this.son.jouer('hennir', a.x, a.z); return true;
  },
  // le cheval à terre : ses genoux cèdent, il roule, souffle, ramène les antérieurs sous lui, se redresse ; son cavalier le rejoint et remonte
  culbuter_(a, dt) {
    const K = a.culb, t0 = K.t, t = K.t += dt; a.v = a.vx = a.vz = 0; const g = 1 - Math.pow(1 - Math.min(1, t / 1.05), 2.3), ox = a.x, oz = a.z; a.x = K.x0 + (K.x1 - K.x0) * g; a.z = K.z0 + (K.z1 - K.z0) * g; if (a.ax !== undefined) { a.ax += a.x - ox; a.az += a.z - oz; }
    const h1 = hauteur(a.x + S(a.cap) * 1.1, a.z + C(a.cap) * 1.1), h0 = hauteur(a.x - S(a.cap) * .9, a.z - C(a.cap) * .9); a.y += ((h1 + h0) / 2 - a.y) * Math.min(1, dt * 16); let te = -Math.atan2(h1 - h0, 2) * .85, ty = 0; a.roul += -a.roul * Math.min(1, dt * 5);
    if (t < 1.05 && R() < dt * 22) this.fx.poussiere(a.x + (R() - .5) * 1.6, a.y, a.z + (R() - .5) * 1.6, (K.x1 - K.x0) * .5, (K.z1 - K.z0) * .5, 1); if (t0 < .5 && t >= .5) { this.son.jouer('lourd', a.x, a.z); for (let i = 0; i < 6; i++) this.fx.poussiere(a.x + (R() - .5) * 2.2, a.y, a.z + (R() - .5) * 2.2, 0, 0, 1.2); }
    if (t < LEVE) { a.al = 'death'; a.chB = Math.min(.82, t / SOL * .82); }
    else { const u = (t - LEVE) / FIN; if (u < .36) { a.al = a.alA = 'death'; a.chA = a.chB = .82 - .46 * lisse(u / .36); a.chM = 1; } else if (u < .70) { const k = (u - .36) / .34; a.alA = 'death'; a.chA = .36 - .10 * k; a.al = 'jump'; a.chB = .22; a.chM = lisse(k) * .9; a.cvt = 0; te -= .30 * lisse(k); ty = -.10 * S(k * Math.PI); } else if (u < 1) { const k = (u - .70) / .30; a.alA = 'jump'; a.chA = .22; a.al = 'idle'; a.chB = 0; a.chM = lisse(k); a.cvt = 0; te -= .30 * (1 - lisse(k)); } else { a.al = 'idle'; a.chM = 1; a.chB += dt / 3.33; } }
    a.tang += (te - a.tang) * Math.min(1, dt * 11); a.ty = ty; const debout = t > LEVE + FIN * .8;
    // le cavalier passe par-dessus l'encolure
    if (!K.h && t > .20) { const h = K.h = { ...a, bat: null, seul: true, culb: null, culb_: true, etat: 'vif', t: 0, ty: 0, v: 0, rag: null, jb: 0, pa: 0, pr: 0, sou: a.sou ? [...a.sou] : undefined }; a.sansCavalier = true; const s = S(a.cap), k = C(a.cap); let d = (K.x1 - K.x0) * k - (K.z1 - K.z0) * s > 0 ? -1 : 1; if (bloque(a.x + k * d * 1.8, a.z - s * d * 1.8)) d = -d; const q = .8 + K.v * .15; this.chuter(h, s * q + k * d * 1.75, 1.1 + R() * .4, k * q - s * d * 1.75, .34 + R() * .2, (R() - .5) * 2, [a.x, a.y + SELLE * a.ech * (this.loupe || 1), a.z, a.tang * .5, a.roul]); }
    const h = K.h; if (!h) return; h.pv = a.pv; if (h.etat !== 'vif') { this.envol(h, dt); this.commun(h, dt); if (t < 9) return; this.finirChute(h); h.etat = 'vif'; }
    const L = this.loupe || 1, s = S(a.cap), c = C(a.cap); if (!K.m) { // il revient à son cheval
      const cote = (h.x - a.x) * c - (h.z - a.z) * s < 0 ? -1 : 1, x = a.x + c * cote * .92 * L, z = a.z - s * cote * .92 * L, dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz), but = d > .18 && t < 11 && (debout || d > 1.1); h.v = but ? Math.min(d > 1.6 ? 3.6 : 1.9, .6 + d * 3) : 0; const cv = but ? Math.atan2(dx, dz) : Math.atan2(a.x - h.x, a.z - h.z); h.cap += borne(tour(cv - h.cap), -7 * dt, 7 * dt); if (but) { h.x += dx / d * h.v * dt; h.z += dz / d * h.v * dt; } h.y = hauteur(h.x, h.z);
      const cl = h.v > 2.7 ? 'course' : h.v > .3 ? 'marche' : this.garde_(h); this.anim(h, cl, .22); h.phB += PASH[cl] ? h.v / (PASH[cl] * h.ech) * dt : dt / 2.5; this.commun(h, dt); if (!but && debout) { K.m = 1e-3; K.p = [h.x, h.y, h.z, h.cap]; this.anim(h, 'selleRepos', .34); } return;
    }
    // d'un bond, il se remet en selle
    K.m = Math.min(1, K.m + dt / .58); const k = lisse(K.m), y1 = a.y + SELLE * a.ech * L; h.x = K.p[0] + (a.x - K.p[0]) * k; h.z = K.p[2] + (a.z - K.p[2]) * k; h.y = K.p[1] + (y1 - K.p[1]) * Math.min(1, k * 1.25) + S(Math.PI * k) * .42; h.cap = K.p[3] + tour(a.cap - K.p[3]) * k; h.phB += dt / 3; this.commun(h, dt);
    if (K.m >= 1) this.leverCulbute_(a);
  },
  leverCulbute_(a) { const h = a.culb?.h; if (h?.rag) this.finirChute(h); a.culb = null; a.sansCavalier = false; a.etat = 'vif'; a.ty = 0; a.clA = a.clB = 'selleRepos'; a.phA = a.phB = 0; a.mx = 1; a.al = a.alA = 'idle'; a.chM = 1; a.t = 0; a.rech = Math.max(a.rech, .5); a.imT = 0; },
  // frappé à terre : le cheval y reste, l'homme aussi
  mourirCulbute_(a) { const h = a.culb.h; a.culb = null; a.ty = 0; if (a.al !== 'death') this.allure(a, 'death', .16); h.culb_ = false; h.pv = 0; h.t = 0; if (h.rag) h.rag.vie = false; else { h.etat = 'vif'; this.chuter(h, (R() - .5) * 2, .8, (R() - .5) * 2, .4, (R() - .5) * 2); } this.corps.push(h); this.son.jouer('cri', a.x, a.z); },
};
