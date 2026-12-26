// Débarquer : deux nefs noires, l'une pleine d'habitants, l'autre de soldats avec leur héros. Tout est à bâtir.
import * as THREE from '../lib/three.module.min.js';
import { hauteur, sol, cote, obstacle, decouvrir, couvrir, FORT } from './monde.js';
import { nef, Bati, matBati } from './bati.js';

const S = Math.sin, C = Math.cos, R = Math.random, mel = (a, b, t) => a + (b - a) * t, borne = (v, a, b) => v < a ? a : v > b ? b : v, doux = t => { t = borne(t, 0, 1); return t * t * (3 - 2 * t); };
// les deux nefs qui accostent : [numéro, x]
const NEFS = [[2, -14], [4, 14]], K = 1.12, PONT = 1.36, ESCALE = 9.2, GEOS = {};
const coque = v => GEOS[v] ??= (() => { const b = new Bati().echelle(K); nef(b, { voile: v }); return b.geo(); })();
export const PALAIS = { pierre: 220, bois: 180, or: 80 };

export const Debarquement = {
  // le camp de toile : la tente royale tient lieu de palais, deux nefs au lieu de sept
  camper() {
    const M = this.M; for (const t of M.tentesRois || []) { t.m.visible = false; M.detacher(t.m); obstacle(t.x, t.z, t.r, -1); decouvrir(t.x, t.z); }
    this.navires = []; M.nefs.forEach((m, i) => { for (let q = -9; q <= 9; q += 1.5) obstacle(m.position.x, m.userData.z0 + q, 2.4, -1); M.detacher(m); const n = NEFS.find(q => q[0] === i); if (!n) { m.visible = false; return; } this.navires.push({ m, x: n[1] }); });
    for (const n of this.navires) this.echouer(n);
  },
  // la nef repose sur le sable, proue vers la terre
  posee(x) { const z = cote(x) + 4.2, y = (sol(x, z - 7) + sol(x, z + 7)) / 2 - .15; return { x, z, y, a: Math.atan2(sol(x, z - 8) - sol(x, z + 8), 16) * .8 }; },
  echouer(n) { const p = n.p = this.posee(n.x), m = n.m; m.geometry = coque(1); m.position.set(p.x, p.y, p.z); m.rotation.set(p.a, Math.PI + .04 * Math.sign(n.x), 0); m.visible = true; if (!n.la) { n.la = true; for (let q = -9; q <= 9; q += 1.5) obstacle(p.x, p.z + q, 2.4, 1); } this.M.fixer(m); },
  // ceux qui arrivent
  equipage() {
    const niv = this.niv; this.heros = this.creer(this.ch.hero, 1, 13, 236, Math.PI); this.creer('hoplite', 1, 21, 243, Math.PI); this.creer('archer', 1, 32, 240, Math.PI);
    [['nour', -20, 238], ['nour', -23, 236], ['nour', -26, 239], ['bois', -31, 236], ['bois', -33, 239], ['bois', -30, 241], ['pierre', -24, 243], ['or', -20, 244], ['', -16, 238], ['', -17, 241]].forEach(([t, x, z]) => { const v = this.creer('villageois', 1, x, z, Math.PI); if (t) { v.spec = t; this.teindre(v); } });
    for (const b of this.bats) if (b.camp) b.cache = true; this.enMer = true;
  },
  auTravail() { for (const b of this.bats) if (b.camp && b.civ && b.spec) this.recolter(b, b.spec, this.source(b.spec, b.x, b.z)); },

  /* ----- la traversée, filmée ----- */
  lancerArrivee() {
    const c = this.cine = { t: 0, k: 0, mer: true, fig: [], cam: [[34, 13, 352], [0, 3, 300]] }, D = this.donjon.mesh; this.M.detacher(D); D.visible = false;
    for (const n of this.navires) { this.M.detacher(n.m); n.m.geometry = coque(2); }
    const civ = [], sol_ = []; for (const b of this.bats) if (b.camp) for (const a of b.membres) (b.civ ? civ : sol_).push([b, a]);
    [civ, sol_].forEach((L, q) => L.forEach(([b, a], i) => {
      const rang = i >> 1, place = [(i % 2 ? 1 : -1) * (.55 + .25 * (rang % 2)), Math.min(7.4, -5.6 + rang * (q ? 1.12 : 2.0))], civil = b.civ;
      c.fig.push({ T: a.T, geo: a.geo || a.T.geo, camp: 1, x: 0, z: 0, y: 0, cap: Math.PI, etat: 'vif', pv: 1, ty: 0, tang: 0, roul: 0, ech: a.ech, eclat: 0, v: 0, id: a.id, clA: 'repos', clB: civil ? 'vRepos' : b.T.famille === 'arc' ? 'repos' : 'lanceRepos', phA: 0, phB: R(), mx: 1, seul: true, teinte: a.teinte, sou: [R() * 6, 0, 0, 0], al: 'idle', alA: 'idle', chA: 0, chB: 0, chM: 1, n: this.navires[q], a, place, but: [a.x, a.z], saut: ESCALE + .7 + (L.length - 1 - i) * (civil ? .46 : .2) + R() * .15, civil, ph: 0 });
    })); this.figurants = c.fig; this.dire('cine', true); this.son.jouer('cor'); this.voguer(0);
  },
  voguer(dt) {
    const c = this.cine, t = c.t += dt, dire = (k, a) => { if (c.k < k) { c.k = k; this.dire('legende', [a]); } }, fx = this.fx;
    if (t > .5) dire(1, 'Deux nefs, et toute une cité à bâtir.'); if (t > 2.9) dire(2, 'Là-bas, sur sa colline, Troie regarde la mer.'); if (t > ESCALE + .9) dire(3, 'Les habitants portent les outils, les soldats leurs boucliers.');
    // les nefs filent, ralentissent, talonnent le sable
    this.navires.forEach((n, i) => {
      const p = n.p, T = ESCALE - i * .7, u = borne(t / T, 0, 1), k = 1 - (1 - u) ** 2.1, z = p.z + 82 * (1 - k), sa = doux((u - .86) / .14), ho = S(t * 1.5 + i * 2) * (1 - sa), m = n.m; m.position.set(p.x + S(t * .4 + i) * .5 * (1 - k), mel(-.72 + .13 * ho, p.y, sa), z); m.rotation.set(mel(.022 * S(t * 1.2 + i * 1.7), p.a, sa), Math.PI + .04 * Math.sign(n.x) + .03 * S(t * .5 + i) * (1 - k), mel(.03 * S(t * .9 + i * 2.2), 0, sa));
      if (u < 1) { const v = 1 - u; if (R() < dt * 46 * (v + .15)) for (const s of [-1, 1]) fx.goutte(m.position.x + s * (.5 + R() * 1.5), .15, z - 10.5 + R() * 8, s * 2.4, -2); n.sil = (n.sil || 0) - dt; if (n.sil < 0) { n.sil = .5; fx.gerbe(m.position.x, z - 11, .34); } }
      else if (!n.touche) { n.touche = true; m.geometry = coque(1); fx.gerbe(p.x, p.z - 9, 1.2); fx.gerbe(p.x - 2, p.z - 6, .8); fx.gerbe(p.x + 2, p.z - 6, .8); this.secousse = .5; this.son.jouer('chute', p.x, p.z); }
    });
    // à bord, puis d'un bond sur le sable, puis chacun gagne sa place
    let reste = 0; const V = c.v ??= new THREE.Vector3();
    for (const f of c.fig) {
      f.mx = Math.min(1, f.mx + dt * 4); this.souffler?.(f, dt); const m = f.n.m; if (!f.ph) { m.updateMatrix(); V.set(f.place[0], PONT / K * K, f.place[1] * K).applyMatrix4(m.matrix); f.x = V.x; f.y = V.y; f.z = V.z; f.cap = m.rotation.y; f.phB += dt / 5; reste++; if (t > f.saut) { f.ph = 1; f.d = 0; } continue; }
      if (f.ph === 1) { // le long du pont, vers la proue
        reste++; f.d += dt * 4.2; const z = Math.min(8.2, f.place[1] + f.d), x = f.place[0] * (1 - doux((z - 5) / 3.4) * .55); V.set(x, PONT + .5 * doux((z - 6) / 2.2), z * K).applyMatrix4(m.matrix); f.x = V.x; f.y = V.y; f.z = V.z; f.v = 3.6; this.pasFig(f, dt); if (z >= 8.2) { f.ph = 2; f.t = 0; f.o = [f.x, f.y, f.z]; const s = Math.sign(f.place[0]); f.s = [f.x + s * (1.0 + R() * 1.4), f.z - 3.4 - R() * 1.2]; f.cap = Math.atan2(f.s[0] - f.x, f.s[1] - f.z); }
      } else if (f.ph === 2) { reste++; f.t += dt / .62; const u = Math.min(1, f.t); f.x = mel(f.o[0], f.s[0], u); f.z = mel(f.o[2], f.s[1], u); f.y = mel(f.o[1], hauteur(f.s[0], f.s[1]), u * u) + .8 * u * (1 - u); if (u >= 1) { f.ph = 3; f.R = [[f.n.x * 1.35 + (R() - .5) * 3, 257], f.but]; if (f.s[1] > cote(f.x) - 1) fx.gerbe(f.x, f.z, .3); else fx.poussiere(f.x, f.y, f.z, 0, -1, .6); if (R() < .4) this.son.jouer('pied', f.x, f.z); } }
      else if (f.R.length) { reste++; const [x, z] = f.R[0], dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz), v = Math.min(f.civil ? 3.3 : 3.7, .8 + d * 1.6); if (d < .3) { f.R.shift(); if (!f.R.length) { f.v = 0; f.clA = f.clB; f.phA = f.phB; f.clB = f.civil ? 'vRepos' : f.T.famille === 'arc' ? 'repos' : 'lanceRepos'; f.phB = R(); f.mx = 0; } continue; } let e = Math.atan2(dx, dz) - f.cap; e = Math.atan2(S(e), C(e)); f.cap += e * Math.min(1, dt * 7); f.x += dx / d * v * dt; f.z += dz / d * v * dt; f.y = hauteur(f.x, f.z); f.v = v; this.pasFig(f, dt); }
      else f.phB += dt / 5;
    }
    // la tente royale se dresse
    const D = this.donjon.mesh, u = doux((t - ESCALE - 7.4) / 2.8); D.visible = u > 0; D.scale.y = Math.max(.02, u); if (u > 0 && u < 1 && R() < dt * 30) fx.poussiere(D.position.x + (R() - .5) * 20, FORT.h + .3, D.position.z + (R() - .5) * 14, 0, 0, 1.3);
    // des plans de film : en mer derrière les nefs, la plage face aux proues, les habitants, les soldats, puis un grand tour jusqu'à la tente
    const zn = this.navires[0].m.position.z, z0 = this.navires[0].p.z, A = ESCALE + 1.1, B = A + 3.3, D_ = B + 3.2; let P;
    if (t < 5.3) { const e = doux(t / 5.3); P = [[mel(31, 25, e), mel(12, 8.5, e), zn + mel(41, 33, e)], [-5, 5.5, zn - 30]]; }
    else if (t < A) { const e = (t - 5.3) / (A - 5.3); P = [[mel(-3, 1, e), 3.0, z0 - mel(41, 34, e)], [mel(-1, 1, e), 5.4, z0]]; }
    else if (t < B) { const e = (t - A) / 3.3; P = [[mel(-3.6, -6, e), mel(2.2, 3.0, e), z0 - mel(20, 23, e)], [-15, mel(3.0, 1.8, e), z0 - mel(9, 12, e)]]; }
    else if (t < D_) { const e = (t - B) / 3.2; P = [[mel(5.5, 8, e), mel(2.0, 2.8, e), z0 - mel(21, 25, e)], [16, mel(2.8, 1.8, e), z0 - mel(10, 13, e)]]; }
    else { const e = doux((t - D_) / 5.6), w = mel(.75, 2.75, e), d = mel(30, 40, e); P = [[S(w) * d * .95, mel(6, 17, e * e), z0 - 36 + C(w) * d * .9], [0, mel(2.6, 3.2, e), z0 - mel(20, 27, e)]]; }
    P[0][1] = Math.max(P[0][1], hauteur(P[0][0], P[0][2]) + 1.6); c.cam = P;
    if (c.fig.every(f => f.ph === 3) && t > ESCALE + 13.4 || t > ESCALE + 16) this.finArrivee();
  },
  pasFig(f, dt) { const cl = f.civil ? f.v > 2.5 ? 'vCourse' : 'vMarche' : f.T.famille === 'arc' || f.T.hero ? f.v > 2.5 ? 'course' : 'marche' : f.v > 2.5 ? 'lanceCourse' : 'lanceMarche'; if (f.clB !== cl) { const loco = /arche|ourse/.test(f.clB); f.clA = f.clB; f.phA = f.phB; f.clB = cl; f.phB = loco ? f.phB % 1 : 0; f.mx = 0; } f.phB += f.v * dt / ((/arche/.test(cl) ? 1.31 : 2.7) * f.ech); },
  // tout le monde est à terre : la partie commence
  finArrivee() {
    const c = this.cine?.mer ? this.cine : null; if (!this.enMer) return; this.enMer = false; if (c) { this.cine = null; this.figurants = []; const D = this.donjon.mesh; D.visible = true; D.scale.y = 1; this.M.fixer(D); for (const n of this.navires) { n.m.geometry = coque(1); this.M.detacher(n.m); this.echouer(n); } }
    if (c) for (const f of c.fig) if (f.ph === 3) { f.a.x = f.x; f.a.z = f.z; f.a.cap = f.cap; } for (const b of this.bats) if (b.camp) { b.cache = false; for (const a of b.membres) a.y = hauteur(a.x, a.z); if (b.civ && b.membres[0]) { b.x = b.membres[0].x; b.z = b.membres[0].z; } } this.auTravail(); if (c) { this.dire('cine', false); this.dire('camera', [0, 244, 52]); }
    this.dire('recit', ['Agamemnon', 'Nous y voilà. Bâtis des maisons, amène l’eau, puis élève un palais à la place de cette tente. Les remparts viendront ensuite : personne ne nous protège encore.']);
  },

  /* ----- de la tente au palais ----- */
  eleverPalais() { if (!this.campe || this.manque(PALAIS)) return false; this.payer(PALAIS); this.dresserPalais(); this.dire('palais'); return true; },
  dresserPalais(muet) {
    const D = this.donjon, v = D.pv / D.max; this.campe = 0; D.mesh = this.batirPalais(); D.nom = 'Palais d’Agamemnon'; D.pan = null; D.max = 6500; D.pv = D.max * Math.max(v, .5); this.recT = 0; this.embellir(this.palier || 0, true); if (muet) return;
    this.M.detacher(D.mesh); D.mesh.scale.y = .02; this.monte_ = 0; this.fx.boum(D.x, FORT.h, D.z, 30); this.son.jouer('pret', D.x, D.z); this.dire('recit', ['Agamemnon', 'Un palais ! Maintenant, cette plage a un roi.']);
  },
  majCampement(dt) { if (this.monte_ === undefined) return; const D = this.donjon, t = this.monte_ += dt / 5, k = doux(t); D.mesh.scale.y = Math.max(.02, k); if (R() < dt * 26) this.fx.poussiere(D.x + (R() - .5) * 24, FORT.h + .3, D.z + (R() - .5) * 18, 0, 0, 1.5); if (t >= 1) { D.mesh.scale.y = 1; this.monte_ = undefined; this.M.fixer(D.mesh); this.son.jouer('hourra', D.x, D.z); } },
};
