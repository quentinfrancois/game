// La bataille : deux armées face à face dans la plaine, le rapport de force à l'écran, la déroute, et l'œil au cœur de la mêlée.
import * as THREE from '../lib/three.module.min.js';
import { hauteur, ALLIES, TROIE } from './monde.js';
import { ILE } from './chapitre.js';
import { TYPES } from './bataille.js';
import { brume } from './brume.js'; import { trembler } from './cadence.js'; import { PLANS } from './tactique.js'; import { HEROS } from './heros.js'; import { Ile } from './cyclope.js'; import { DECORS, GENRES, MONSTRES, TYPE, HEURES, nbTroupes, reserve, de, maj } from './mission.js'; import { TOUR } from './saisons.js';

const R = Math.random, S = Math.sin, C = Math.cos, borne = (v, a, b) => v < a ? a : v > b ? b : v, $ = id => document.getElementById(id);
// le champ de bataille : la plaine, ou le lieu que le joueur a choisi
export const PLAINE = { x: -14, z: 70, r: 62 }, poserChamp = k => { const { x, z, r } = DECORS[k] || DECORS.plaine; Object.assign(PLAINE, { x, z, r }); };
const LIGNES = { 1: ['hoplite', 'myrmidon', 'archer', 'cavalier', 'char'], 0: ['garde', 'dardanien', 'archerTroyen', 'amazone', 'charT'] };
const hommes = L => L.reduce((s, b) => s + b.membres.length, 0), vit = b => !b.mort && b.membres.length > 0;

export const GrandeBataille = {
  /* ----- deux armées en ligne ----- */
  dresserLignes() {
    const mi = this.mi; poserChamp(mi?.lieu); const { x: X, z: Z, r } = PLAINE, s = this.grec ? 1 : -1, n = this.niv, capN = s > 0 ? Math.PI : 0, capE = s > 0 ? 0 : Math.PI; for (const a of [...this.M.arbres]) if (Math.hypot((a.x - X) / 1.1, a.z - Z) < r + 8) this.effacer(a); { const F = this.M.foret.liste; for (let i = F.length - 1; i >= 0; i--) if (!F[i].ras && Math.hypot((F[i].x - X) / 1.1, F[i].z - Z) < r) F.splice(i, 1); this.M.ancrage?.degarnir(F); if (this.M.ombres) this.M.ombres.sale = 'tout'; } this.essarter?.(X, Z, r); this.M.prairie?.(X, Z, r + 40);
    this.planE = ['phalange', 'tenaille', 'coin'][R() * 3 | 0]; this.planN = 'phalange'; this.dresserArmee(1, 'phalange', 36); this.heros = this.creer(this.ch.hero, 1, X, Z + s * 25, capN); (mi?.amis || []).forEach((k, i) => this.creer(k, 1, X + (i ? 1 : -1) * s * 16, Z + s * 26, capN));
    const D = 34; this.dresserArmee(0, this.planE, D); this.chefs_ = mi?.eux ? mi.chefs : [this.grec ? 'hector' : 'achille']; const C_ = this.chefs_.map((k, i) => this.creer(k, 0, X + [0, 17, -17][i], Z - s * (D - 12), capE)), chef = C_[0];
    if (mi?.eux) { this.aligner_(mi.eux, 0, nbTroupes(mi.eux) ? D + this.arriere_(0, this.planE) + 13 : D, capE); this.aligner_(mi.nous, 1, 36 + this.arriere_(1, 'phalange') + 15, capN); } else if (this.grec && n) this.creer('cyclope', 0, X, Z - D - 38, 0);
    for (const b of this.bats) { b.poste = [b.x, b.z]; b.dec ??= [b.x - X, 0]; b.ordre = 'garder'; if (!b.camp && !b.haut) { b.fige = true; b.gb = 1; } if (b.camp && !b.civ) b.mode = ''; } this.gbE = this.bats.filter(b => b.gb); if (this.M.ombres) this.M.ombres.sale = 'tout'; this.chef_ = chef; brume.zone?.((x, z) => Math.hypot(x - X, z - Z) < r + 50);
    this.nour = this.bois = this.pierre = this.fer = this.or = 0; this.gloire = 70; this.gbP = 0; this.gbN = [hommes(this.bats.filter(b => b.camp && !b.civ && !b.decor && !b.haut)), hommes(this.gbE)]; this.monstres_ = this.gbE.filter(b => b.T.geant); if (mi?.eux) this.obj(...this.annonce_()); else this.obj([`${this.grec ? 'Hector' : 'Achille'} ${PLANS[this.planE].contre}`.split('. ')[0], PLANS[this.planE].contre.split('. ')[1]], 0, 0);
  },
  /* ----- une mission composée : monstres, machines, réserves à la mesure de chaque armée ----- */
  arriere_(camp, plan) { return Math.max(0, ...this.rangsDe_(camp, plan).map(q => q[3])); },
  monstre_(k, camp, x, z, cap) { if (k === 'helepole') return this.dresserH(x, z, cap, true); const b = this.creer(k, camp, x, z, cap); if (b.T.creature) { const c = { k, n: (this.creatures ??= []).length, x, z, etat: 2, xp: 0, att: 0, monte: false, b }; this.creatures.push(c); b.crea = c.n; this.vetir(b); } return b; },
  aligner_(c, camp, d, cap) { const s = (camp ? 1 : -1) * (this.grec ? 1 : -1), L = Object.keys(MONSTRES).flatMap(k => Array(c[k] || 0).fill(k)); return L.map((k, i) => this.monstre_(k, camp, PLAINE.x + s * (i - (L.length - 1) / 2) * 24, PLAINE.z + s * Math.min(d, 84), cap)); },
  reserveDe_(camp) { const c = this.mi && (camp ? this.mi.nous : this.mi.eux); return c ? reserve(c, camp ? .33 : .22 + .11 * this.niv) : [['cheval', 14, -20], ['epee', 26, 0], ['cheval', 14, 20]]; },
  nomEnnemi_() { const c = this.chefs_?.[0], m = this.monstres_?.[0]; return c ? HEROS[c].nom : m && !nbTroupes(this.mi.eux) ? maj(MONSTRES[m.type].un) : 'L’ennemi'; },
  annonce_() { const mi = this.mi, m = this.monstres_[0], p = PLANS[this.planE].contre.split('. ')[0]; return [mi.but === 'chasse' ? [maj(MONSTRES[m?.type]?.un || 'le monstre'), nbTroupes(mi.eux) ? 'Abats-le : les siens fuiront.' : 'Entoure-le, et garde tes archers loin de ses coups.'] : nbTroupes(mi.eux) > 2 ? [`${this.nomEnnemi_()} ${p}`, m ? `Et derrière ses lignes, ${MONSTRES[m.type].un}.` : 'Place tes troupes, puis donne le signal.'] : [`${this.nomEnnemi_()} t’attend`, 'Place tes troupes, puis donne le signal.'], 0, 0]; },
  // le ciel choisi : la saison, l'heure, et un soleil qui tourne bien plus lentement le temps d'un combat
  poserCiel_() { const mi = this.mi; if (mi?.heure === undefined) return; this.cycle = TOUR * (4 + (mi.saison || 0)) + (HEURES[mi.heure] || HEURES.matin)[1]; if (mi.heure === 'nuit') { this.veille = 1; this.nuitVers = .9; this.nuitNoire = true; } },
  // les cors : l'ennemi avance d'un même pas, toute la ligne à la fois
  signal() {
    if (!this.gb || this.gbP) return; this.gbP = 1; this.t0 = 0; const L = this.gbE.filter(vit); this.menerPlan(L); this.osts = [{ L, but: this.donjon, etat: 'marche', t: 0, x: PLAINE.x, z: PLAINE.z, n0: hommes(L) }]; this.son.jouer('cor'); this.son.jouer('tambour'); this.secousse = .15; if (this.mi?.eux) { const n = hommes(L.filter(b => !b.T.geant)), q = this.nomEnnemi_(); this.dire('alerte', n > 9 ? `${q} avance ! ${n} hommes marchent sur toi.` : `${q} vient droit sur toi !`); this.dire('objectif'); if (this.mi.but !== 'chasse') this.obj(['La bataille', this.chefs_.length ? `Écrase l’armée ${de(q)}` : 'Écrase leur armée'], 0, 0); } else { this.dire('alerte', `${this.grec ? 'Hector' : 'Achille'} avance ! ${hommes(L)} hommes marchent sur toi.`); this.dire('objectif'); this.obj(['La grande bataille', `Écrase l’armée ${this.grec ? 'd’Hector' : 'd’Achille'}`], 0, 0); } this.ouvrirForce(this.gbN[0], this.gbN[1]);
    for (const b of this.bats) if (b.camp && !b.civ) for (const a of b.membres) if (R() < .5) a.cri = .4 + R();
  },
  // la mêlée soulève la terre : un voile doré monte des rangs qui se battent
  fumer(dt) { const t = Math.random; for (const b of this.bats) if (b.melee && !b.mort && b.membres.length && t() < dt * 4) { const a = b.membres[t() * b.membres.length | 0]; if (a.y > .1) this.fx.voile(a.x, a.y, a.z, 0, 0, 1.05, .34); } },
  menerBataille(dt) {
    this.t0 += dt; this.sortie_ = 0; if (this.gbP) this.suivrePlan_(dt); else this.majPlacement(dt); this.traitsDivins(dt); this.foudroyer(dt); this.nour = this.eau = 500; this.faim = 0; this.fumer(dt); const E = this.gbE.filter(vit), N = this.bats.filter(b => b.camp && !b.civ && !b.decor && !b.haut && !b.deroute && vit(b)); if (this.fin) return;
    if (!this.gbP) { if (this.t > 2 && (this.tues > 0 || E.some(b => { const [x, z] = b.centre(); return N.some(q => { const [u, v] = q.centre(); return Math.hypot(u - x, v - z) < 30; }); }))) this.signal(); return; }
    const n0 = this.gbN, e = hommes(E.filter(b => !b.deroute)), n = hommes(N), s = this.grec ? 1 : -1; if (this.objectif) this.objectif.p = this.mi?.but === 'chasse' ? 1 - this.monstres_.reduce((s, b) => s + (vit(b) ? b.membres[0].pv / b.T.pv : 0), 0) / Math.max(1, this.monstres_.length) : 1 - e / Math.max(1, n0[1]); for (const b of E) if (b.type === 'polypheme') Ile.lancerRoc.call(this, b, dt); const debout = this.mi?.eux && this.monstres_.some(vit), chasse = this.mi?.but === 'chasse';
    // les réserves : d'abord les leurs, puis les nôtres si la ligne plie
    if (!this.resE && chasse) this.resE = 1; if (!this.resE && e < n0[1] * .58) { this.resE = 1; const L = LIGNES[this.grec ? 0 : 1], T = TYPE[this.grec ? 0 : 1], Q = this.mi?.eux ? this.reserveDe_(0).map(([g, , u]) => [T[g], u]) : [[L[3], -34], [L[3], 34], [L[1], 0], [L[4], 18]].slice(0, 2 + this.niv); for (const [t, u] of Q) { const b = this.creer(t, 0, PLAINE.x + u, PLAINE.z - s * 96, s > 0 ? 0 : Math.PI); b.gb = 1; b.but = this.donjon; b.dec = [u, 0]; b.ordre = 'assaut'; this.gbE.push(b); } n0[1] += hommes(this.gbE.filter(vit)) - e; if (this.bat_) this.bat_.e0 = n0[1]; if (Q.length) this.dire('alerte', `${ILE ? 'La réserve ennemie' : this.grec ? 'La réserve troyenne' : 'La réserve achéenne'} entre dans la bataille !`); this.dire('ping', [PLAINE.x, PLAINE.z - s * 90]); this.son.jouer('cor'); }
    if (!this.resN && n < n0[0] * .40 && !this.resD) { this.resD = 1; this.dire('info', 'Ta ligne plie ! Lance ta réserve.'); } if (!this.resN && n < n0[0] * .15) this.appelerReserve();
    if (this.resE && !this.gbF && !debout && (chasse || e < Math.max(12, n0[1] * .13))) { this.gbF = 3.4; this.deroute(E); } if (this.gbF > 0 && (this.gbF -= dt) <= 0) { this.finirForce(true); return this.finir(true); } if (!n && !this.gbF) { this.finirForce(false); this.finir(false); }
  },

  /* ----- la déroute : une armée brisée jette ses armes et s'enfuit ----- */
  deroute(L) {
    if (this.tisFige) return; L = L.filter(b => vit(b) && !b.T.geant && !b.T.hero && !b.deroute); if (!L.length) return; const [fx, fz] = ILE ? [ALLIES[2].x, ALLIES[2].z + 16] : this.grec ? [TROIE.porte[0], TROIE.porte[1] + 10] : [0, 232]; for (const b of L) { b.deroute = this.t + 34 + R() * 6; b.pasG = 0; b.fige = false; b.aller(fx + (R() - .5) * 20, fz + (R() - .5) * 8); b.cible = null; } this.dire('info', 'L’ennemi est en déroute !'); this.son.jouer('hourra', L[0].x, L[0].z); for (const b of this.bats) if (b.camp && !b.civ && b.membres[0] && Math.hypot(b.x - L[0].x, b.z - L[0].z) < 70) for (const a of b.membres) if (R() < .35) a.cri = .5 + R();
  },

  /* ----- le rapport de force, partout où deux armées se heurtent ----- */
  ouvrirForce(n, e) { this.bat_ = { n, e, n0: n, e0: e, tues0: this.tues, pertes0: this.pertes, t: 0, calme: 0, x: PLAINE.x, z: PLAINE.z, tout: this.gb }; this.dire('bataille', [1]); },
  finirForce(v) { const B = this.bat_; if (!B) return; this.bat_ = null; const t = this.tues - B.tues0, p = this.pertes - B.pertes0; this.dire('bataille', [2, v ? 1 : 0, t, p]); },
  suivreBataille(dt) {
    if ((this.baT = (this.baT || 0) - dt) > 0 || this.demo || this.acte > 3) return; this.baT = .5; for (const b of [...this.bats]) if (b.deroute && (this.t > b.deroute || !b.route.length && b.v < .3 && this.t > b.deroute - 25)) this.retirer(b);
    for (const G of this.armeesE ||= []) if (!G.fini && G.L.some(b => b.cible || b.melee) | 0 && hommes(G.L = G.L.filter(vit)) < G.n0 * .2) { G.fini = 1; this.deroute(G.L); } this.armeesE = this.armeesE.filter(G => !G.fini && G.L.some(vit));
    const E = this.bats.filter(b => !b.camp && !b.haut && !b.decor && !b.deroute && !b.T.creature && vit(b)), N = this.bats.filter(b => b.camp && !b.civ && !b.decor && vit(b)); let B = this.bat_, X = 0, Z = 0, k = 0; for (const b of E) if (b.cible?.membres || b.melee) { const [x, z] = b.centre(), w = b.membres.length * (b.melee ? 2 : 1); X += x * w; Z += z * w; k += w; } if (k) { X /= k; Z /= k; }
    if (B?.tout) { B.n = hommes(N); B.e = hommes(E); if (k) { B.x += (X - B.x) * .3; B.z += (Z - B.z) * .3; } return; } if (this.gb) return;
    if (!B) { if (!k) return; const pr = b => { const [x, z] = b.centre(); return Math.hypot(x - X, z - Z) < 60; }, n = hommes(N.filter(pr)), e = hommes(E.filter(pr)); if (n < 14 || e < 22 || n + e < 64) return; this.ouvrirForce(n, e); B = this.bat_; B.x = X; B.z = Z; return; }
    B.t += .5; if (k) { B.x += (X - B.x) * .35; B.z += (Z - B.z) * .35; B.calme = 0; } else B.calme += .5; const pr = b => { const [x, z] = b.centre(); return Math.hypot(x - B.x, z - B.z) < 78; }; B.n = hommes(N.filter(pr)); B.e = hommes(E.filter(pr)); if (B.e < 4 || B.calme > 7) this.finirForce(this.tues - B.tues0 >= this.pertes - B.pertes0 || B.e < 4 && B.n > 8); else if (B.n < 3) this.finirForce(false);
  },
};

/* ---------- à l'écran ---------- */
const V = new THREE.Vector3(), Q = new THREE.Quaternion();
export const VueBataille = {
  evtBataille(k, o) {
    if (k !== 'bataille') return false; if (o[0] === 1) { this.son.jouer('tambour'); return true; } const [, v, t, p] = o; if (this.oeil_) this.quitterOeil(); if (t + p < 24) return true; let E = $('issue'); if (!E) { E = document.createElement('div'); E.id = 'issue'; E.className = 'hud'; document.body.append(E); } E.innerHTML = `<b>${v ? 'Victoire' : 'Revers'}</b><span>${t} ennemi${t > 1 ? 's' : ''} tombé${t > 1 ? 's' : ''}, ${p} des tiens</span>`; E.className = 'hud' + (v ? '' : ' perdu'); E.hidden = false; void E.offsetWidth; this.son.jouer(v ? 'hourra' : 'tambour'); if (v) for (let i = 0; i < 5; i++) this.son.lyre?.(i, .7, i * .1); clearTimeout(this.issT); this.issT = setTimeout(() => { E.hidden = true; }, 5200); return true;
  },
  majForce(dt) {
    const j = this.jeu, B = j.bat_, pl = j.gb && !j.gbP && !j.fin && !j.demo && !this.intro_; document.body.classList.toggle('gbat', !!j.gb); if (j.gb && !j.demo && !j.introV) { j.introV = 1; this.intro_ = { t: 0 }; document.body.classList.add('oeil', 'intro'); } if (this.oeil_ && !B) this.quitterOeil(); let E = $('force'); if (!E && pl) { E = document.createElement('div'); E.id = 'force'; E.className = 'hud'; E.innerHTML = '<button class="signal">Donner le signal</button>'; document.body.append(E); E.lastChild.onclick = () => { this.son.ouvrir(); this.jeu.signal(); }; }
    if (E && E.hidden !== !pl) E.hidden = !pl; if (document.body.classList.contains('choc') !== !!B) this.foT = 0; document.body.classList.toggle('choc', !!B); if ((this.foT = (this.foT || 0) - dt) > 0) return; this.foT = .25; this.compter(B); // le compte se lit dans le panneau de l'armée
  },
  // l'ouverture : l'œil file entre les deux armées, puis s'élève derrière la nôtre
  camIntro(dt) {
    const O = this.intro_, j = this.jeu, K = this.camera, s = j.grec ? 1 : -1, { x: X, z: Z } = PLAINE, [d, v, u0] = O.cadre ??= this.cadrer(), I = this.pente(d), zf = v + C(I) * d; O.t += dt; const T = 9.5, k = borne(O.t / T, 0, 1), e = k * k * (3 - 2 * k), L = [[[-32, 4.6, 10], [-10, 2, 36]], [[-14, 3.8, 12], [8, 2, 36]], [[14, 5, 4], [14, 2.5, -40]], [[34, 15, 44], [4, 0, -30]], [[s * u0, 1.3 + S(I) * d + Math.max(0, hauteur(X + s * u0, Z + s * v)) - Math.max(0, hauteur(X + s * u0, Z + s * zf)), zf], [s * u0, 1.3, v]]], f = e * (L.length - 1), i = Math.min(L.length - 2, f | 0), u = f - i, cr = (q, c) => { const a = L[Math.max(0, i - 1)][q][c], b = L[i][q][c], d = L[i + 1][q][c], g = L[Math.min(L.length - 1, i + 2)][q][c]; return .5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - g) * u * u + (3 * b - a - 3 * d + g) * u * u * u); }; const px = X + cr(0, 0), pz = Z + s * cr(0, 2), qx = X + cr(1, 0), qz = Z + s * cr(1, 2); K.position.set(px, Math.max(0, hauteur(px, pz)) + cr(0, 1), pz); K.lookAt(qx, Math.max(0, hauteur(qx, qz)) + cr(1, 1), qz); if (k >= 1) this.finIntro();
  },
  finIntro() { if (!this.intro_) return; this.intro_ = null; document.body.classList.remove('oeil', 'intro'); const c = this.cam, s = this.jeu.grec ? 1 : -1, [d, v, u] = this.cadrer(); this.lacher(); c.x = c.tx = PLAINE.x + s * u; c.z = c.tz = PLAINE.z + s * v; c.d = c.td = d; c.a = c.ta = s > 0 ? 0 : Math.PI; c.lent = 1.5; },
  // préparer la bataille, c'est voir les deux armées : la plus petite distance où leurs derniers rangs tiennent entre les panneaux, et le recul du centre
  cadrer() {
    const j = this.jeu, s = j.grec ? 1 : -1, por = this.W < this.H, [ha, ba] = por ? [.30, .74] : [.15, .81], f = Math.tan((por ? 54 : 40) * Math.PI / 360), u = 0; let E = 0, N = 0; let H = 2.4; for (const b of j.bats) if (!b.civ && !b.decor && !b.haut && !(b.T.geant && !(j.mi?.eux && !b.camp))) for (const a of b.membres) { const v = (a.z - PLAINE.z) * s; if (b.T.geant) { if (nbTroupes(j.mi.eux) < 3) { E = Math.min(E, v); H = Math.max(H, a.ech * 1.25); } } else b.camp ? N = Math.max(N, v) : E = Math.min(E, v); }
    const Y = (d, i, c, v, h) => { const y = h - 1.3 - S(i) * d, z = v - c - C(i) * d; return .5 - (y * C(i) - z * S(i)) / (-y * S(i) - z * C(i)) / f / 2; }; for (let d = 84; d < 135; d++) { const i = this.pente(d); let c = 0; while (c < 45 && Y(d, i, c, N, 0) > ba) c++; if (Y(d, i, c, E, H) >= (H > 3 ? .04 : ha)) return [d, c, u]; } return [135, 22, u];
  },
  ouvrirOeil() { const B = this.jeu.bat_, c = this.camera; if (!B || this.inc_) return; this.lacher(); this.fermerMenu(); this.oeil_ = { t: 0, a: this.cam.a + .5, x: B.x, z: B.z, y: 0, P: c.position.clone(), Q: c.quaternion.clone() }; document.body.classList.add('oeil'); },
  quitterOeil() { const O = this.oeil_; if (!O) return; this.oeil_ = null; document.body.classList.remove('oeil'); const c = this.cam; c.x = c.tx = O.x; c.z = c.tz = O.z; c.d = 26; c.td = 48; c.a = Math.atan2(S(O.a), C(O.a)); c.ta = 0; c.lent = 2; this.camera.fov = this.W < this.H ? 54 : 40; this.camera.updateProjectionMatrix(); },
  // à hauteur d'homme ou presque, l'œil tourne lentement autour de la mêlée
  camOeil(dt, secousse) {
    const O = this.oeil_, j = this.jeu, B = j.bat_, K = this.camera; if (B) { let m = 0, X = B.x, Z = B.z; if ((O.vT = (O.vT || 0) - dt) < 0) { O.vT = 1.2; for (const b of j.bats) if (b.camp && b.melee && !b.civ && vit(b)) { const [x, z] = b.centre(); let v = 0; for (const e of j.bats) if (!e.camp && vit(e)) { const [u, w] = e.centre(); if (Math.hypot(u - x, w - z) < 14) v += Math.min(b.membres.length, e.membres.length); } v += b.T.hero ? 6 : 0; v -= Math.hypot(x - O.x, z - O.z) * .12; if (v > m) { m = v; X = x; Z = z; } } O.bx = X; O.bz = Z; } } const k = 1 - Math.exp(-dt * 1.3); O.x += ((O.bx ?? O.x) - O.x) * k; O.z += ((O.bz ?? O.z) - O.z) * k; O.t += dt; O.a += dt * .085; const por = this.W < this.H, D = (por ? 21 : 16) + 3 * S(O.t * .21), H = 4.6 + 2.2 * S(O.t * .17 + 1), X = O.x + S(O.a) * D, Z = O.z + C(O.a) * D, y0 = Math.max(0, hauteur(O.x, O.z)), [tx, ty] = trembler(dt, this.calme ? 0 : secousse || 0);
    K.position.set(X + tx * .35, Math.max(y0 + H, Math.max(0, hauteur(X, Z)) + 2.4) + ty * .35, Z); K.lookAt(O.x, y0 + 1.5, O.z); const e = borne(O.t / 1.6, 0, 1), q = e * e * (3 - 2 * e); if (q < 1) { V.copy(K.position); Q.copy(K.quaternion); K.position.lerpVectors(O.P, V, q); K.quaternion.slerpQuaternions(O.Q, Q, q); } const F = por ? 58 : 46; if (Math.abs(K.fov - F) > .05) { K.fov += (F - K.fov) * Math.min(1, dt * 3); K.updateProjectionMatrix(); } const c = this.cam; c.x = c.tx = O.x; c.z = c.tz = O.z; c.d = c.td = 20; c.a = O.a;
  },
};
