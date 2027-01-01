// Le gibier : des hardes de cerfs et de biches qui broutent, se déplacent, s'enfuient et nourrissent le camp.
import { BX, BZ, sol, hauteur, bloque, bois, BASE, TROIE, HUTTES, cote, MOULINS, MINES, CARRIERES, PONT, LX, LZ } from './monde.js';
import { chemin, pointLibre } from './bataille.js';

const R = Math.random, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v, angle = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
const ESP = { cerf: { nom: 'Cerf', pv: 80, viande: 150, v: 9.0 }, biche: { nom: 'Biche', pv: 40, viande: 95, v: 9.4 } };
export const FOULEE_B = { pas: 1.7, course: 5.2 };

export const Faune = {
  creerFaune() {
    this.betes = []; this.moutons = []; this.hardes = []; const pres = (L, x, z, d) => L.some(q => Math.hypot(q[0] - x, q[1] - z) < d);
    for (let k = 0; k < 2400 && this.hardes.length < 14; k++) { const n = this.hardes.length, a = R() * TAU, d = n < 3 ? 58 + R() * 34 : 0, x = n < 3 ? BASE.x + Math.cos(a) * d : (R() - .5) * 2 * (BX - 16), z = n < 3 ? BASE.z + Math.sin(a) * d : -230 + R() * 490; if (Math.abs(x) > BX - 14 || z > 262 || Math.hypot(x - BASE.x, z - BASE.z) < 56 || Math.hypot(x - TROIE.x, z - TROIE.z) < 118 || HUTTES.some(h => Math.hypot(x - h[0], z - h[1]) < 26) || z > cote(x) - 26 || Math.hypot(x - PONT.x, z - PONT.z) < 26 || sol(x, z) < 1.4 || bloque(x, z) || bois(x, z) > .55 || pres(MOULINS, x, z, 18) || pres(MINES, x, z, 15) || pres(CARRIERES, x, z, 15) || this.hardes.some(h => Math.hypot(h.x - x, h.z - z) < (n < 3 ? 44 : 40))) continue; let g = 0; for (let i = 0; i < 12; i++) if (bloque(x + Math.cos(i) * 7, z + Math.sin(i) * 7)) g++; if (g > 4) continue;
      const h = { x, z, max: 5 + (R() * 2 | 0), t: 40 + R() * 40, peur: 0 }; this.hardes.push(h); for (let i = 0; i < h.max; i++) this.naitre(h, i ? 'biche' : 'cerf', 1); }
  },
  naitre(h, genre, ech) { const [x, z] = pointLibre(h.x + (R() - .5) * 13, h.z + (R() - .5) * 13), E = ESP[genre], b = { bete: genre, nom: E.nom, E, h, x, z, y: hauteur(x, z), cap: R() * TAU, v: 0, pv: E.pv, viande: E.viande, etat: 'broute', t: R() * 10, clA: 'broute', clB: 'broute', phA: 0, phB: R(), mx: 1, ech: ech * (.94 + R() * .1), id: this.betes.length * 37 + (R() * 90 | 0), vx: 0, vz: 0 }; b.but = null; this.betes.push(b); return b; },
  gesteB(b, c, v = .3) { if (b.clB === c) return; b.clA = b.clB; b.phA = b.phB; b.clB = c; b.phB = c === 'mort' ? 0 : R(); b.mx = 0; b.mv = 1 / v; },
  effrayer(h, x, z, d = 1e9) { for (const b of this.betes) if (b.h === h && b.etat !== 'mort' && Math.hypot(b.x - x, b.z - z) < d) { const a = Math.atan2(b.x - x, b.z - z) + (R() - .5) * .8; b.etat = 'fuite'; b.t = 2.6 + R() * 1.6; b.dir = a; } const l = Math.hypot(h.x - x, h.z - z) || 1, u = borne(h.x + (h.x - x) / l * 20, -BX + 16, BX - 16), w = borne(h.z + (h.z - z) / l * 20, -240, 262); if (sol(u, w) > 1.3 && !bloque(u, w) && Math.hypot(u - BASE.x, w - BASE.z) > 50) { h.x = u; h.z = w; } },
  // un trait dans la bête : elle tombe, ou s'enfuit blessée
  toucherBete(b, d, src) { if (b.etat === 'mort') return; b.pv -= d; if (b.pv <= 0) { b.etat = 'mort'; b.v = 0; b.t = 0; this.gesteB(b, 'mort', .12); this.son.jouer('corps', b.x, b.z); } else b.blesse = true; this.effrayer(b.h, src.x, src.z, 24); if (b.blesse) b.t = 1.6; },
  faune(dt) {
    for (const h of this.hardes) { h.t -= dt; if (h.t <= 0) { h.t = 48 + R() * 25; const n = this.betes.reduce((s, b) => s + (b.h === h && b.etat !== 'mort'), 0); if (n > 1 && n < h.max) { const b = this.naitre(h, n > 2 && !this.betes.some(q => q.h === h && q.bete === 'cerf' && q.etat !== 'mort') ? 'cerf' : 'biche', .62); b.gr = 1; } } h.g = (h.g ?? R()) - dt; if (h.g <= 0) { h.g = .4; let p = null; for (const u of this.bats) { const [x, z] = u.centre(), d = u.civ ? 7.5 : 17; for (const b of this.betes) if (b.h === h && b.etat !== 'mort' && b.etat !== 'fuite' && Math.hypot(b.x - x, b.z - z) < d) { p = [x, z]; break; } if (p) break; } if (p) this.effrayer(h, ...p); } }
    const h0 = this.heros?.main && this.heros.membres[0], cav = h0 && h0.v > 4 && h0.etat === 'vif' ? h0 : null;
    this.betes = this.betes.filter(b => {
      if (b.mx < 1) b.mx = Math.min(1, b.mx + dt * (b.mv || 3)); if (b.gr && b.ech < 1) b.ech += dt * .006; const c = b.clB;
      if (b.etat === 'mort') { b.phB = Math.min(.999, b.phB + dt / .95); b.v = 0; if (b.viande <= 0) { b.t += dt; b.y -= dt * .3; return b.t < 3; } return true; }
      b.t -= dt; let vv = 0, cv = b.cap;
      // un cavalier au galop droit dessus : la bête l'entend venir de loin et se jette de côté, elle ne passe jamais à travers le cheval
      if (cav) { const s = Math.sin(cav.cap), c_ = Math.cos(cav.cap), u = b.x - cav.x, w = b.z - cav.z, f = u * s + w * c_, l = u * c_ - w * s, co = l < 0 ? -1 : 1; if (f > -3 && f < 8 + cav.v * 1.6 && Math.abs(l) < 7) { b.etat = 'fuite'; b.t = Math.max(b.t, 1.2); b.dir = cav.cap + co * 1.25; if (Math.abs(l) < 2.6 && f < 6) { const e = (2.6 - Math.abs(l)) * Math.min(1, dt * 10) * co, x = b.x + c_ * e, z = b.z - s * e; if (!bloque(x, z)) { b.x = x; b.z = z; } } } }
      if (b.etat === 'fuite') { vv = b.blesse ? 3.4 : b.E.v; cv = b.dir; if (b.t <= 0) { b.etat = 'pas'; b.but = null; b.t = 9; } }
      else if (b.etat === 'pas') { if (!b.but) b.but = pointLibre(b.h.x + (R() - .5) * 17, b.h.z + (R() - .5) * 17); const dx = b.but[0] - b.x, dz = b.but[1] - b.z, d = Math.hypot(dx, dz); cv = Math.atan2(dx, dz); vv = d > 16 ? 5 : 1.25; if (d < 1 || b.t <= 0) { b.etat = R() < .72 ? 'broute' : 'repos'; b.t = 6 + R() * 12; b.but = null; } }
      else if (b.t <= 0) { b.etat = R() < .65 ? 'pas' : b.etat === 'broute' ? 'repos' : 'broute'; b.t = b.etat === 'pas' ? 14 : 4 + R() * 9; }
      if (vv > .2) { const l = 1.5 + b.v * .45, w = k => bloque(b.x + Math.sin(b.cap + k) * l, b.z + Math.cos(b.cap + k) * l) || hauteur(b.x + Math.sin(b.cap + k) * l, b.z + Math.cos(b.cap + k) * l) < .4 || Math.abs(b.x + Math.sin(b.cap + k) * l) > 132 || Math.abs(b.z + Math.cos(b.cap + k) * l) > 208; if (w(0)) { const g = w(.7), h = w(-.7); b.ev = g && !h ? -1 : h && !g ? 1 : b.ev || 1; cv = b.cap + b.ev * 1.3; if (b.etat === 'fuite') b.dir = cv; } else b.ev = 0; }
      b.v += borne(vv - b.v, -9 * dt, 9 * dt); if (b.v < .02) b.v = 0; const w = b.v > 4 ? 3.4 : 2.0; if (vv) b.cap += borne(angle(cv - b.cap), -w * dt, w * dt); b.vx = Math.sin(b.cap) * b.v; b.vz = Math.cos(b.cap) * b.v; const x = b.x + b.vx * dt, z = b.z + b.vz * dt; if (!bloque(x, z)) { b.x = x; b.z = z; } else { b.v *= .8; if (!bloque(x, b.z)) b.x = x; else if (!bloque(b.x, z)) b.z = z; }
      b.y += (hauteur(b.x, b.z) - b.y) * Math.min(1, dt * 12); this.gesteB(b, b.v > 3 ? 'course' : b.v > .25 ? 'pas' : b.etat === 'broute' ? 'broute' : 'repos'); b.phB += b.clB === 'course' || b.clB === 'pas' ? b.v * dt / FOULEE_B[b.clB] : dt / (b.clB === 'broute' ? 4.6 : 3.4); return true;
    });
    for (const m of this.moutons) { m.phB += dt / 3.2; m.t -= dt; if (m.t <= 0) { m.t = 5 + R() * 11; m.w = (R() - .5) * 1.6; } if (m.t < 2.2 && m.w) { m.cap += m.w * dt * .5; const x = m.x + Math.sin(m.cap) * dt * .22, z = m.z + Math.cos(m.cap) * dt * .22; if (Math.hypot(x - m.x0, z - m.z0) < 1.1) { m.x = x; m.z = z; } } }
  },
  // les moutons d'une bergerie restent dans leur enclos
  mettreMoutons(b) { const c = Math.cos(b.ry), s = Math.sin(b.ry); for (const [u, v] of [[-3.6, 1.2], [-1.2, 3.2], [1.3, 1.6], [3.4, 3.6], [.2, 5.0], [-3.7, 3.6]]) { const x = b.x + (u * c + v * s) * 1.1, z = b.z + (v * c - u * s) * 1.1; this.moutons.push({ bete: 'mouton', de: b, x, z, x0: x, z0: z, y: hauteur(x, z), cap: R() * TAU, clA: 'repos', clB: 'repos', phA: 0, phB: R(), mx: 1, ech: .92 + R() * .2, id: this.moutons.length * 13, t: R() * 9, w: 0 }); } },
  oterMoutons(b) { this.moutons = this.moutons.filter(m => m.de !== b); },

  /* ----- le villageois chasseur ----- */
  chasser(b, a, dt, t) { // vrai tant que la bête n'est pas à dépecer sur place
    const s = t.src, d = Math.hypot(s.x - a.x, s.z - a.z); if (s.etat === 'mort') return false; b.phase = 'va';
    if (a.arme > 0) { a.arme -= dt; a.versX = s.x; a.versZ = s.z; a.geste = 'vTir'; a.phGeste = borne(1 - a.arme / 1.5, 0, .999); b.route = []; b.x = a.x; b.z = a.z; if (!a.tire && a.arme < .54) { a.tire = true; this.son.jouer('arc', a.x, a.z); const T = .25 + d / 36, tx = s.x + s.vx * T * .6, tz = s.z + s.vz * T * .6, y = a.y + 1.8; this.fx.fleche([a.x + Math.sin(a.cap) * .7, y, a.z + Math.cos(a.cap) * .7], [tx, hauteur(tx, tz) + 1, tz], T, false, () => { if (s.etat !== 'mort' && Math.hypot(s.x - tx, s.z - tz) < 2.6) { this.toucherBete(s, 45, a); this.son.jouer('impact', tx, tz); } else this.effrayer(s.h, a.x, a.z, 20); }); } return true; }
    if (d < 17.5 && s.v < 5) { a.arme = 1.5; a.tire = false; b.route = []; return true; }
    b.suivi = (b.suivi || 0) - dt; if (b.suivi <= 0 || !b.route.length) { b.suivi = 1.1; const k = Math.max(0, d - 14) / d; b.route = chemin(b.x, b.z, a.x + (s.x - a.x) * k, a.z + (s.z - a.z) * k); } return true;
  },
};
