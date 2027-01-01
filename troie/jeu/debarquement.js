// Débarquer : deux nefs noires, l'une pleine d'habitants, l'autre de soldats avec leur héros. Tout est à bâtir.
import * as THREE from '../lib/three.module.min.js';
import { hauteur, sol, cote, obstacle, decouvrir, couvrir, FORT } from './monde.js';
import { nef, Bati, matBati } from './bati.js';
import { foulee } from './foulee.js';
import { AUBE, lent } from './plans.js';
import { Os } from './chutes.js';

const S = Math.sin, C = Math.cos, R = Math.random, mel = (a, b, t) => a + (b - a) * t, borne = (v, a, b) => v < a ? a : v > b ? b : v, doux = t => { t = borne(t, 0, 1); return t * t * (3 - 2 * t); };
// les deux nefs qui accostent : [numéro, x]
const NEFS = [[2, -14], [4, 14]], K = 1.12, PONT = 1.36, PROUE = 8.2, PESE = 12.5, ESCALE = 9.2, GEOS = {};
export const coque = v => GEOS[v] ??= (() => { const b = new Bati().echelle(K); nef(b, { voile: v }); return b.geo(); })();
export const PALAIS = { pierre: 260, bois: 200, fer: 60 };

export const Debarquement = {
  // le camp de toile : la tente royale tient lieu de palais, deux nefs au lieu de sept
  camper() {
    const M = this.M; for (const t of M.tentesRois || []) { t.m.visible = false; M.detacher(t.m); obstacle(t.x, t.z, t.r, -1); decouvrir(t.x, t.z); }
    this.navires = []; M.nefs.forEach((m, i) => { for (let q = -9; q <= 9; q += 1.5) obstacle(m.position.x, m.userData.z0 + q, 2.4, -1); M.detacher(m); const n = NEFS.find(q => q[0] === i); if (!n) { m.visible = false; return; } this.navires.push({ m, x: n[1] }); });
    for (const n of this.navires) this.echouer(n);
  },
  // la nef repose sur le sable, proue vers la terre
  nefPosee(x) { const z = cote(x) + 4.2, y = (sol(x, z - 7) + sol(x, z + 7)) / 2 - .15; return { x, z, y, a: Math.atan2(sol(x, z - 8) - sol(x, z + 8), 16) * .8 }; },
  echouer(n) { const p = n.p = this.nefPosee(n.x), m = n.m; m.geometry = coque(1); m.position.set(p.x, p.y, p.z); m.rotation.set(p.a, Math.PI + .04 * Math.sign(n.x), 0); m.visible = true; if (!n.la) { n.la = true; for (let q = -9; q <= 9; q += 1.5) obstacle(p.x, p.z + q, 2.4, 1); } this.M.fixer(m); },
  // ceux qui arrivent
  equipage() {
    const niv = this.niv; this.heros = this.creer(this.ch.hero, 1, 13, 236, Math.PI); this.creer('hoplite', 1, 21, 243, Math.PI); this.creer('archer', 1, 32, 240, Math.PI);
    [['nour', -20, 238], ['nour', -23, 236], ['nour', -26, 239], ['bois', -31, 236], ['bois', -33, 239], ['bois', -30, 241], ['mine', -24, 243], ['mine', -20, 244], ['', -16, 238], ['', -17, 241]].forEach(([t, x, z]) => { const v = this.creer('villageois', 1, x, z, Math.PI); if (t) v.spec = t; });
    for (const b of this.bats) if (b.camp) b.cache = true; this.enMer = true;
  },
  auTravail() { for (const b of this.bats) if (b.camp && b.civ && b.spec) this.recolter(b, b.spec, this.source(b.spec, b.x, b.z)); },

  /* ----- la traversée, filmée ----- */
  lancerArrivee() {
    if (this.recit?.m.ouvrir) return this.recit.m.ouvrir(this, this.recit);
    const c = this.cine = { t: 0, k: 0, mer: true, fig: [], cam: [[66, 15, 290], [-16, 5, 322], 36], ...AUBE }, D = this.donjon.mesh; this.M.detacher(D); D.visible = false;
    for (const n of this.navires) { this.M.detacher(n.m); n.m.geometry = coque(2); }
    const civ = [], sol_ = []; for (const b of this.bats) if (b.camp) for (const a of b.membres) (b.civ ? civ : sol_).push([b, a]);
    [civ, sol_].forEach((L, q) => L.forEach(([b, a], i) => {
      const rang = i >> 1, place = a.T.hero ? [-.7, 6.2] : [(i % 2 ? 1 : -1) * (.55 + .25 * (rang % 2)), Math.min(q ? 4.9 : 7.4, -5.6 + rang * (q ? 1.12 : 2.0))], civil = b.civ;
      c.fig.push({ T: a.T, geo: a.geo || a.T.geo, camp: 1, x: 0, z: 0, y: 0, cap: Math.PI, etat: 'vif', pv: 1, ty: 0, tang: 0, roul: 0, ech: a.T.hero ? 1.92 : a.ech, eclat: 0, v: 0, id: a.id, clA: 'repos', clB: civil ? 'vRepos' : b.T.famille === 'arc' || a.T.hero ? 'repos' : 'lanceRepos', phA: 0, phB: R(), mx: 1, seul: true, teinte: a.teinte, sou: [R() * 6, 0, 0, 0], al: 'idle', alA: 'idle', chA: 0, chB: 0, chM: 1, n: this.navires[q], a, place, but: [a.x, a.z], saut: a.T.hero ? ESCALE + 3.6 : ESCALE + .7 + (L.length - 1 - i) * (civil ? .46 : .2) + R() * .15, civil, ph: 0 });
    })); this.figurants = c.fig; this.dire('cine', true); this.son.jouer('cor'); this.voguer(0);
  },
  voguer(dt) {
    const c = this.cine, t = c.t += dt, dire = (k, a) => { if (c.k < k) { c.k = k; this.dire('legende', [a]); } }, fx = this.fx;
    if (t > .5) dire(1, 'Deux nefs, et toute une cité à bâtir.'); if (t > 4.4) dire(2, 'Là-bas, sur sa colline, Troie regarde la mer.'); if (t > ESCALE + .9) dire(3, 'Les habitants portent les outils, les soldats leurs boucliers.');
    // les nefs filent, ralentissent, talonnent le sable
    this.navires.forEach((n, i) => {
      const p = n.p, T = ESCALE - i * .7, u = borne(t / T, 0, 1), k = 1 - (1 - u) ** 2.1, z = p.z + 82 * (1 - k), sa = doux((u - .86) / .14), ho = S(t * 1.5 + i * 2) * (1 - sa), m = n.m; m.position.set(p.x + S(t * .4 + i) * .5 * (1 - k), mel(-.72 + .13 * ho, p.y, sa), z); m.rotation.set(mel(.022 * S(t * 1.2 + i * 1.7), p.a, sa), Math.PI + .04 * Math.sign(n.x) + .03 * S(t * .5 + i) * (1 - k), mel(.03 * S(t * .9 + i * 2.2), 0, sa));
      if (u < 1) { const v = 1 - u; if (R() < dt * 46 * (v + .15)) for (const s of [-1, 1]) fx.goutte(m.position.x + s * (.5 + R() * 1.5), .15, z - 10.5 + R() * 8, s * 2.4, -2); n.sil = (n.sil || 0) - dt; if (n.sil < 0) { n.sil = .5; fx.gerbe(m.position.x, z - 11, .34); } }
      else if (!n.touche) { n.touche = true; m.geometry = coque(1); fx.gerbe(p.x, p.z - 9, 1.2); fx.gerbe(p.x - 2, p.z - 6, .8); fx.gerbe(p.x + 2, p.z - 6, .8); this.secousse = .5; this.son.jouer('chute', p.x, p.z); }
    });
    // à bord, puis d'un bond sur le sable, puis chacun gagne sa place
    this.sauterATerre_(c, dt, t);
    // la tente royale se dresse
    const D = this.donjon.mesh, u = doux((t - ESCALE - 9.2) / 2.8); D.visible = u > 0; D.scale.y = Math.max(.02, u); if (u > 0 && u < 1 && R() < dt * 30) fx.poussiere(D.position.x + (R() - .5) * 20, FORT.h + .3, D.position.z + (R() - .5) * 14, 0, 0, 1.3);
    // cinq plans, chacun d'un seul mouvement très lent : les deux nefs devant le soleil qui se lève, la plage qui les attend, le saut du héros, tous à terre, puis la tente et Troie au loin
    const [N0, N1] = this.navires, z0 = N0.p.z, he = c.fig.find(f => f.T.hero), A = ESCALE - 3.4, B = ESCALE + 2.6, D_ = B + 3.4, E_ = ESCALE + 9.6;
    if (t < A) { c.cam = lent(t, A, [[66, 15, z0 + 14], [-16, 5, z0 + 46], 36], [[61, 13.5, z0 + 12], [-16, 5, z0 + 30], 36]); c.net = N1.m.position; }
    else if (t < B) { c.cam = lent(t - A, B - A, [[50, 6, z0 - 27], [-10, 5.4, z0 - 1], 33], [[46.5, 5.6, z0 - 27], [-10, 5.4, z0 - 3], 32]); c.net = N1.m.position; }
    else if (t < D_) { c.cam = lent(t - B, D_ - B, [[40, 3.2, N1.p.z - 12], [12, 5, N1.p.z - 10.4], 33], [[39, 3.2, N1.p.z - 13.5], [12, 4.4, N1.p.z - 15], 33]); c.net = he || N1.m.position; }
    else if (t < E_) { c.cam = lent(t - D_, E_ - D_, [[58, 10, z0 - 44], [-12, 6, z0 - 6], 36], [[54, 12.5, z0 - 48], [-12, 6, z0 - 8], 36]); c.net = [4, 2, z0 - 20]; }
    else { c.cam = lent(t - E_, 8, [[-46, 17, z0 + 2], [6, 3.5, z0 - 46], 38], [[-42, 20, z0 + 5], [6, 3.5, z0 - 46], 38]); c.net = [0, 3, z0 - 36]; } c.flou = .8;
    if (!c.fin_ && (c.fig.every(f => f.ph === 3) && t > ESCALE + 14.4 || t > ESCALE + 17)) { c.fin_ = t; this.dire('noir', 1); } if (c.fin_ && t > c.fin_ + 1.6) this.finArrivee();
  },
  // du pont au sable, pour chaque figurant de la scène : à bord, le long du pont, d'un bond, puis à sa place.
  // Chacun avance là où il regarde, et le mouvement des jambes suit le chemin vraiment fait : les pieds ne glissent pas
  sauterATerre_(c, dt, t) {
    const V = c.v ??= new THREE.Vector3(), fx = this.fx; let reste = 0;
    for (const f of c.fig) {
      f.mx = Math.min(1, f.mx + dt * 5); this.souffler?.(f, dt); const m = f.n.m; if (!f.ph) { m.updateMatrix(); V.set(f.place[0], PONT, f.place[1] * K).applyMatrix4(m.matrix); f.x = V.x; f.y = V.y; f.z = V.z; f.cap = m.rotation.y; f.phB += dt / 5; reste++; if (t > f.saut) { f.ph = 1; f.d = f.v = 0; } continue; }
      if (f.ph === 1) { // le long du pont, vers la proue : deux pas pour s'élancer
        reste++; f.v = Math.min(f.civil ? 3.4 : 4.7, f.v + dt * 7); f.d += f.v * dt; const z = Math.min(PROUE, f.place[1] + f.d / K), x = f.place[0] * (1 - doux((z - 5) / 3.4) * .55); V.set(x, PONT + .5 * doux((z - 6) / 2.2), z * K).applyMatrix4(m.matrix); f.x = V.x; f.y = V.y; f.z = V.z; this.pasFig(f, dt);
        if (z >= PROUE) { // l'appel : la jambe qui pousse est derrière, l'autre monte
          const s = Math.sign(f.place[0]) * (.15 + R() * .28), a = m.rotation.y + s, sol_ = d => hauteur(f.x + S(a) * d, f.z + C(a) * d), vy = 2.5 + R() * .5, v = Math.max(3.6, f.v); let T = .8; for (let i = 0; i < 3; i++) T = (vy + Math.sqrt(vy * vy + 2 * PESE * Math.max(.1, f.y - sol_(v * T)))) / PESE;
          f.ph = 2; f.t = 0; f.T_ = T; f.vy = vy; f.v = v; f.o = [f.x, f.y, f.z]; f.cap = a; f.clA = f.clB; f.phA = f.phB; f.phB = Math.floor(f.phB) + (((f.phB % 1) + 1) % 1 < .5 ? .43 : .93); f.mx = 0;
        }
      } else if (f.ph === 2) { // en l'air, une seule longue foulée
        reste++; f.t = Math.min(f.T_, f.t + dt); const u = f.t / f.T_; f.x = f.o[0] + S(f.cap) * f.v * f.t; f.z = f.o[2] + C(f.cap) * f.v * f.t; f.y = f.o[1] + f.vy * f.t - PESE / 2 * f.t * f.t; f.phB += dt / f.T_ * .11; f.mx = Math.min(1, f.mx + dt * 4);
        if (u >= 1) { f.ph = 3; f.choc = 0; f.R = [...(f.par || [[f.n.x * 1.35 + (R() - .5) * 3, 257]]), f.but]; if (f.z > cote(f.x) - 1) { fx.gerbe(f.x, f.z, .45); for (let i = 0; i < 6; i++) fx.goutte(f.x, .2, f.z, (R() - .5) * 4, (R() - .5) * 4); } else for (let i = 0; i < 4; i++) fx.poussiere(f.x + (R() - .5), f.y, f.z + (R() - .5), (R() - .5) * 2, -1, .5); if (R() < .4) this.son.jouer('pied', f.x, f.z); }
      } else if (f.R.length) {
        reste++; const [x, z] = f.R[0], der = f.R.length === 1, dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz); let e = Math.atan2(dx, dz) - f.cap; e = Math.atan2(S(e), C(e));
        if (d < (der ? .4 : 2.2) || der && d < 1.6 && Math.abs(e) > 1.2) { f.R.shift(); if (!f.R.length) { f.v = 0; f.clA = f.clB; f.phA = f.phB; f.clB = f.civil ? 'vRepos' : f.T.famille === 'arc' || f.T.hero ? 'repos' : 'lanceRepos'; f.phB = R(); f.mx = 0; } continue; }
        f.choc = Math.min(1, f.choc + dt * 3.2); f.cap += e * Math.min(1, dt * 4.5); const vite = f.civil ? 4.2 : f.allure || 5.3, v = (der && d < 5 ? Math.min(vite, .7 + d * .9) : vite) * (Math.abs(e) > 1 ? .6 : 1); f.v += (v - f.v) * Math.min(1, dt * 3.5); f.x += S(f.cap) * f.v * dt; f.z += C(f.cap) * f.v * dt; f.y = hauteur(f.x, f.z) - .14 * S(f.choc * Math.PI); this.pasFig(f, dt);
      } else f.phB += dt / 5;
    }
    return reste;
  },
  pasFig(f, dt) {
    const cours = f.v > (/ourse|brandir/.test(f.clB) ? 2.4 : 2.9), cl = f.civil ? cours ? 'vCourse' : 'vMarche' : f.T.famille === 'arc' || f.T.hero || f.epee ? cours ? f.assaut ? 'brandirEpee' : 'course' : 'marche' : cours ? f.assaut ? 'brandirLance' : 'lanceCourse' : 'lanceMarche';
    if (f.clB !== cl) { const loco = /arche|ourse|brandir/.test(f.clB); f.clA = f.clB; f.phA = f.phB; f.clB = cl; f.phB = loco ? f.phB % 1 : 0; f.mx = 0; } const a = f.v * dt / (foulee(cl, Os.rig?.(f.geo) || 'h', /arche/.test(cl) ? 1.31 : 2.8) * f.ech); f.phB += a; if (f.mx < 1 && /arche|ourse|brandir/.test(f.clA)) f.phA += a;
  },
  // tout le monde est à terre : la partie commence
  finArrivee() {
    const c = this.cine?.mer ? this.cine : null; if (!this.enMer) return; this.enMer = false; if (c) { this.cine = null; this.figurants = []; const D = this.donjon.mesh; D.visible = true; D.scale.y = 1; this.M.fixer(D); for (const n of this.navires) { n.m.geometry = coque(1); this.M.detacher(n.m); this.echouer(n); } }
    if (c) for (const f of c.fig) if (f.ph === 3) { f.a.x = f.x; f.a.z = f.z; f.a.cap = f.cap; } for (const b of this.bats) if (b.camp) { b.cache = false; for (const a of b.membres) a.y = hauteur(a.x, a.z); if (b.civ && b.membres[0]) { b.x = b.membres[0].x; b.z = b.membres[0].z; } } this.auTravail(); if (c) { this.dire('noir', 0); this.dire('cine', false); this.dire('camera', [0, 244, 52]); }
    this.dire('recit', ['Agamemnon', 'Nous y voilà. Bâtis des maisons, amène l’eau, puis élève un palais à la place de cette tente. Les remparts viendront ensuite : personne ne nous protège encore.']);
  },

  /* ----- de la tente au palais ----- */
  eleverPalais() { if (!this.campe || this.manque(PALAIS)) return false; this.payer(PALAIS); this.dresserPalais(); this.dire('palais'); return true; },
  dresserPalais(muet) {
    const D = this.donjon, v = D.pv / D.max; this.campe = 0; D.mesh = this.batirPalais(); D.nom = 'Palais d’Agamemnon'; D.pan = null; D.max = 6500; D.pv = D.max * Math.max(v, .5); this.recT = 0; this.embellir(this.palier || 0, true); if (muet) return;
    this.M.detacher(D.mesh); D.mesh.scale.y = .02; this.monte_ = 0; this.fx.boum(D.x, FORT.h, D.z, 30); this.son.jouer('pret', D.x, D.z); this.dire('recit', ['Agamemnon', 'Un palais ! Maintenant, cette plage a un roi.']);
  },
  majCampement(dt) { if (this.monte_ === undefined) return; const D = this.donjon, t = this.monte_ += dt / 5, k = doux(t); D.mesh.scale.y = Math.max(.02, k); if (R() < dt * 26) this.fx.poussiere(D.x + (R() - .5) * 24, FORT.h + .3, D.z + (R() - .5) * 18, 0, 0, 1.5); if (t >= 1) { D.mesh.scale.y = 1; this.monte_ = undefined; this.M.fixer(D.mesh); this.etoiler({ x: D.x, y: FORT.h, z: D.z, r: 15, h: 14 }, 17, 17); this.son.jouer('eclat', D.x, D.z); this.son.jouer('hourra', D.x, D.z); } },
};
