// Ce que l'on trouve en perçant la brume : des géants qui gardent un coffre, des nymphes qui dansent, des sages qui questionnent.
import { foulee } from './foulee.js';
import * as THREE from '../lib/three.module.min.js';
import { MYSTERES, SOURCES, hauteur } from './monde.js';
import { monde_, PLACES } from './lieuxsaints.js';
import { TYPES, HOMMES, FEMMES, chemin, pointLibre } from './bataille.js';
import { brume } from './brume.js';
import { temps } from './troupes.js';
import { tirer, THEMES, DONS_SAGE } from './questions.js';

const R = Math.random, S = Math.sin, C = Math.cos, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v, doux = t => { t = borne(t, 0, 1); return t * t * (3 - 2 * t); };
const angle = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
export const GEANTS = {
  talos: { nom: 'Talos', titre: 'Le géant de bronze', dit: 'Héphaïstos le forgea pour garder la Crète. Une seule veine le parcourt, pleine d’ichor, le sang des dieux. Un clou la ferme, à la cheville.', aide: 'Quand le clou de sa cheville s’illumine, touche-le.', point: [.15, .11, -.08], relique: ['Le clou de Talos', 'Tes troupes encaissent mieux les coups.'], or: 260 },
  encelade: { nom: 'Encelade', titre: 'Le géant de l’Etna', dit: 'Quand les Géants attaquèrent l’Olympe, Athéna jeta la Sicile sur lui. L’Etna qui fume, dit-on, c’est encore son souffle.', aide: 'Quand la braise bat dans sa poitrine, touche-la.', point: [0, 1.24, .30], relique: ['La braise de l’Etna', 'Tes troupes frappent plus fort.'], or: 310 },
  antee: { nom: 'Antée', titre: 'Le fils de la Terre', dit: 'Tant que ses pieds touchent le sol, Gaïa sa mère lui rend ses forces. Héraclès le vainquit en le soulevant.', aide: 'Quand ses pieds s’illuminent, touche-les : il quittera la terre.', point: [0, .10, .06], relique: ['La terre de Gaïa', 'Loin des combats, tes troupes guérissent seules.'], or: 210 },
};
export const CHOEURS = {
  oreade: { nom: 'Les Oréades', titre: 'Nymphes des montagnes', dit: 'Elles couraient les sommets avec Artémis. L’une d’elles, Écho, aima Narcisse et ne garda que sa voix.', C: [[.92, .46, .58], [.97, .66, .42], [.93, .84, .70], [.72, .46, .80], [.98, .56, .40]], retour: 'Écho les suit et répète déjà les rires des enfants.' },
  naiade: { nom: 'Les Naïades', titre: 'Nymphes des eaux vives', dit: 'Filles des eaux, elles veillent sur les sources. Tant qu’une Naïade l’habite, une source ne tarit pas.', C: [[.26, .70, .86], [.36, .54, .92], [.80, .92, .95], [.24, .80, .66], [.54, .48, .90]], retour: 'Elles ont élevé plus d’un dieu : les enfants les adorent.' },
  dryade: { nom: 'Les Dryades', titre: 'Nymphes des chênes', dit: 'Chacune naît avec un arbre. Les Hamadryades, dit-on, meurent le jour où il tombe.', C: [[.44, .70, .22], [.93, .76, .24], [.92, .90, .66], [.26, .60, .36], [.90, .48, .24]], retour: 'Elles suspendent des rubans aux branches, un pour chaque naissance.' },
};
const BELLES = ['naiade', 'dryade', 'oreade', 'charite'], BAIGNEUSES = ['baigneuse', 'ondine']; // les quatre visages des nymphes, mêlés partout
const GENS = {}; for (const k of [...Object.keys(GEANTS), ...BELLES, ...BAIGNEUSES, ...Object.keys(THEMES)]) GENS[k] = { nom: k, geo: k, geant: k in GEANTS ? 1 : 0 };
const BAIN = 1.29; // celles qui se baignent ont de l'eau jusqu'aux épaules
const CYCLE = { nRepos: 4.7, nDanse: 10.2, nDanse2: 10.4, nRonde: 4.6, nAssise: 6, nCoiffe: 5.6, nEau: 4.2, nJoue: 1.5, nRire: 7.6, nClaque: 4, nNote: 1.35, nSalut: 4.4, sageAssis: 4.4, sageParle: 5.6, titanDort: 9, titanLeve: 5.2, titanBalaie: 3.7, titanPoings: 4.3, titanVacille: 4.6, geantRepos: 6.4 };
const TENUE = { homere: [.74, .66, .50], hesiode: [.40, .52, .28], tiresias: [.42, .27, .55] };
const loin = (a, b, x, z) => Math.hypot(a - x, b - z);

/* ---------- ce que la partie en sait ---------- */
export const Mysteres = {
  preparerMysteres() {
    this.mysteres = MYSTERES.map(m => ({ ...m, etat: 0, pv: 1, att: 0, sc: 0, pres: false })); this.legendes = []; this.reliques = new Set(); this.dons_ = {}; this.fecond = 0; this.berceaux = 0; this.bercT = 0; this.chantT = 0; this.ageT = 0; this.menaces = [];
    for (const [k, v] of [['talos', 25000], ['encelade', 29000], ['antee', 23000]]) TYPES[k].pv = v * [.62, 1, 1.4][this.niv]; (this.M.saints || []).forEach(s => { if (s.coffre) { const u = s.coffre.userData; u.ouvre = u.but = 0; u.couvercle.rotation.x = 0; u.or.visible = false; } });
    for (const m of this.mysteres) this.peupler_(m);
  },
  legende_(q, x, z, y, cap, cl, ech, teinte) { const a = { T: GENS[q], geo: q, camp: this.grec ? 1 : 0, x, z, y, cap, etat: 'vif', pv: 1, ty: 0, tang: 0, roul: 0, ech, eclat: 0, v: 0, id: 9000 + this.legendes.length * 13, clA: cl, clB: cl, phA: 0, phB: R(), mx: 1, teinte, sou: [R() * 6, 0, 0, 0], al: 'idle', alA: 'idle', chA: 0, chB: 0, chM: 1, route: [], att: 0 }; this.legendes.push(a); return a; },
  peupler_(m) {
    if (m.k === 'sage') { const [x, z] = monde_(m, 0, -1.12); m.G = [this.legende_(m.q, x, z, m.y + .10, m.ry, 'sageAssis', 1.62, TENUE[m.q])]; }
    else if (m.k === 'nymphe') m.G = PLACES.map(([u, v, c], i) => { const [x, z] = monde_(m, u, v), a = this.legende_(BELLES[(i + m.n) % 4], x, z, m.y + .145, m.ry + c, 'nDanse', 1.46 + .05 * S(i * 3), CHOEURS[m.q].C[i]); a.phB = i * .022; a.place = i; return a; }), this.suite_(m);
    else { const [x, z] = monde_(m, 0, -.4); m.G = [this.legende_(m.q, x, z, m.y + .06, m.ry, 'titanDort', TYPES[m.q].echelle, [.4, .3, .2])]; }
  },
  belle_(k, x, z, y, cap, cl, C, bain) { const a = this.legende_(bain ? BAIGNEUSES[k % 2] : BELLES[k % 4], x, z, y, cap, cl, 1.40 + .08 * S(k * 5), C[(k * 3 + 1) % 5]); a.phB = R(); return a; },
  // autour du bassin : deux rondes main dans la main, des baigneuses, des rêveuses assises sur la margelle, deux gardiennes à l'entrée
  suite_(m) {
    const C_ = CHOEURS[m.q].C, L = m.H = []; let k = m.n; for (const s of [-1, 1]) { const [cx, cz] = monde_(m, s * 7.7, 7.6); for (let i = 0; i < 6; i++) { const a = this.belle_(k++, cx, cz, m.y, 0, 'nRonde', C_); a.ronde = [cx, cz, 1.95, i / 6 * TAU, s]; L.push(a); } }
    for (const w of [1.25, 1.88, -1.18, -1.80]) { const [x, z] = monde_(m, S(w) * 4.62, C(w) * 4.62), a = this.belle_(k++, x, z, m.y - .36, m.ry + w + Math.PI, 'nAssise', C_); a.fixe = 1; a.reve = 1; L.push(a); }
    for (const [u, v, g] of [[-1.5, -.6, 'nCoiffe'], [1.7, -1.1, 'nEau'], [.2, 1.5, 'nEau'], [-2.3, 1.4, 'nRepos']]) { const [x, z] = monde_(m, u, v), a = this.belle_(k++, x, z, m.y, m.ry + S(u * 3) * 1.2, g, C_, 1); a.y = m.y - .24 - BAIN * a.ech; { const [hx, hz] = monde_(m, 0, .2); a.chez = [hx, hz, 1.2, 2.7]; a.nage = 1; } a.jT = 1 + R() * 3; a.fixe = 1; L.push(a); }
    for (const s of [-1, 1]) { const [x, z] = monde_(m, s * 3.4, 10.4), a = this.belle_(k++, x, z, m.y, m.ry - s * .35, 'nRepos', C_); { const [hx, hz] = monde_(m, 0, 12.2); a.chez = [hx, hz, 2.2, 4.4]; } a.jT = 1 + R() * 3; L.push(a); }
  },
  // à chaque source du pays, quelques-unes se baignent
  baigner_(x, z, i) { const C_ = CHOEURS[['naiade', 'dryade', 'oreade'][i % 3]].C, eau = 2.72 + .12; let k = i * 7 + 2; for (let j = 0; j < 3; j++) { const w = j / 3 * TAU + i, u = x + S(w) * 1.25, v = z + C(w) * 1.25, a = this.belle_(k++, u, v, eau, w + Math.PI + .6, ['nEau', 'nCoiffe', 'nEau'][j], C_, 1); a.y = eau - BAIN * a.ech; a.chez = [x, z, .7, 1.6]; a.nage = 1; a.jT = 1 + R() * 3; a.fixe = 1; } for (let j = 0; j < 2; j++) { const w = i * 1.7 + j * .55 + .5, u = x + S(w) * 4.9, v = z + C(w) * 4.9, a = this.belle_(k++, u, v, hauteur(u, v), w + Math.PI + (j ? -.7 : .7), j ? 'nRepos' : 'nDanse', C_); a.chez = [x, z, 4.6, 6.4]; a.jT = 1 + R() * 3; } },
  // la fontaine des nymphes attire vraiment des nymphes
  fontaines_(dt) {
    if ((this.fnT = (this.fnT || 0) - dt) > 0) return; this.fnT = 1.5; this.fnL ??= []; const V = this.batis.filter(b => b.genre === 'fontaine' && b.pret && !b.trace && !(b.feu > 0)).slice(0, 8); for (const f of [...this.fnL]) if (!V.includes(f.b)) { for (const a of f.L) { const i = this.legendes.indexOf(a); if (i >= 0) this.legendes.splice(i, 1); } this.fnL.splice(this.fnL.indexOf(f), 1); }
    for (const b of V) if (!this.fnL.some(f => f.b === b)) { const i = this.fnL.length, C_ = CHOEURS[['naiade', 'oreade', 'dryade'][i % 3]].C, L = []; for (let j = 0; j < 5; j++) { const w = (b.ry || 0) + j / 5 * TAU + .4, r = (b.r || 4) + .5, x = b.x + S(w) * r, z = b.z + C(w) * r, a = this.belle_(i * 5 + j, x, z, hauteur(x, z), w + (j % 2 ? .3 : Math.PI - .4), ['nDanse', 'nRepos', 'nDanse', 'nCoiffe', 'nRepos'][j], C_); a.chez = [b.x, b.z, r, r + 1.5]; a.jT = .5 + j * .6; L.push(a); } this.fnL.push({ b, L }); }
  },
  quitterMythe_(m) { for (const a of [...(m.G || []), ...(m.H || [])]) { const i = this.legendes.indexOf(a); if (i >= 0) this.legendes.splice(i, 1); } m.G = m.H = null; },
  geste_L(a, c, ph) { if (a.clB === c && ph === undefined) return; a.clA = a.clB; a.phA = a.phB; a.clB = c; a.phB = ph ?? R(); a.mx = 0; },

  /* ----- qui approche ? ----- */
  chercherMysteres(dt) {
    for (const m of this.mysteres) {
      m.att = Math.max(0, m.att - dt); if (!m.etat && brume.connu(m.x, m.z)) { m.etat = 1; m.neuf = this.t; this.dire('decouverte', m.n); if (!this.tisFige) this.gloire = Math.min(100, this.gloire + 6); }
      if (m.etat < 1 || m.etat > 1) { if (m.etat !== 3 || m.k !== 'sage') { m.pres = false; continue; } } const r = m.k === 'titan' ? 19 : m.k === 'nymphe' ? 21 : 17; m.pres = this.bats.some(b => b.camp && !b.cache && b.membres.length && !b.enfance && loin(...b.centre(), m.x, m.z) < r);
      if (m.k === 'titan' && m.pres && m.etat === 1 && !this.tisFige && !(m.att > 0)) this.eveiller(m.n);
    }
    if (this.fecond && !this.tisFige) { this.bercT -= dt; if (this.bercT <= 0) { const v = this.bercer(); if (v && this.berceaux > 0) this.berceaux--; this.bercT = this.berceaux > 0 ? 3.2 : v ? 56 / this.fecond : 12; } }
    this.chantT = Math.max(0, this.chantT - dt); this.ageT = Math.max(0, this.ageT - dt); for (const k in this.dons_) this.dons_[k].cd = Math.max(0, this.dons_[k].cd - dt);
    if (this.reliques.has('antee') && !this.tisFige) for (const b of this.bats) if (b.camp && !b.melee) for (const a of b.membres) if (a.pv < a.T.pv) a.pv = Math.min(a.T.pv, a.pv + a.T.pv * .011 * dt);
  },
  // la force des reliques, du chant et des cuirasses de légende
  mythe_(a, d, src) { if (a.T.titan) d *= a.bat.ph?.k === 'vacille' ? 1.12 : .40; if (a.camp && this.reliques.has('talos')) d *= .84; if (src?.camp) { if (this.reliques.has('encelade')) d *= 1.16; if (this.chantT > 0) d *= 1.3; } return d; },

  /* ----- le géant ----- */
  eveiller(n) {
    const m = this.mysteres[n]; if (!m || m.k !== 'titan' || m.etat !== 1) return; m.etat = 2; const g = m.G?.[0], x = g?.x ?? m.x, z = g?.z ?? m.z; this.quitterMythe_(m); const b = this.creer(m.q, 0, x, z, m.ry); b.x = x; b.z = z; this.armerGeant(b, m); const a = b.membres[0]; a.x = x; a.z = z; a.pv = b.T.pv * m.pv; this.gesteGeant(b, 'leve'); this.dire('geant', n); return b;
  },
  armerGeant(b, m) { const a = b.membres[0]; b.mystere = m.n; b.fige = true; b.garnison = false; b.poste = [m.x, m.z]; b.fT = 7; b.spT = 9; if (a) { a.ech = b.T.echelle; a.teinte = [.4, .3, .2]; a.clA = a.clB = 'titanDort'; } },
  gesteGeant(b, k, o = {}) { b.ph = { k, t: 0, ...o }; const a = b.membres[0]; if (!a) return; const c = { leve: 'titanLeve', balaie: 'titanBalaie', jet: 'titanBalaie', poings: 'titanPoings', eruption: 'titanPoings', secousse: 'titanPoings', vacille: 'titanVacille', guet: 'geantRepos' }[k]; if (c && (a.clB !== c || CYCLE[c] && k !== 'guet' && k !== 'vacille')) { a.clA = a.clB; a.phA = a.phB; a.clB = c; a.phB = k === 'guet' || k === 'vacille' ? a.phB % 1 : 0; a.mx = 0; a.mvt = k === 'leve' ? 9 : 1.6; } if (!this.tisFige) this.dire('geste', [b.mystere, k, o.x === undefined ? 0 : [o.x, o.z], o.L || 0]); },
  proieGeant(a, m) { let d0 = 1e9, r = null; for (const b of this.bats) { if (!b.camp || b.cache || b.haut) continue; for (const q of b.membres) { const d = loin(q.x, q.z, a.x, a.z); if (d < d0 && loin(q.x, q.z, m.x, m.z) < 50) { d0 = d; r = q; } } } return r && [r, d0]; },
  ecraser(x, z, r, deg, f, tous) { this.autour(x, z, r + (r > 14 ? 0 : .8), (q, l) => { if (!q.camp || q.bat?.vuOnde === tous && tous) return; const d = Math.sqrt(l), k = 1 - .45 * Math.min(1, d / r), ux = (q.x - x) / (d + .4), uz = (q.z - z) / (d + .4), g = q.bat.serre ? .55 : 1; if (!q.bat.cav) { if (R() < g) this.projeter(q, ux, uz, f * k * (.6 + R() * .6), f > 4 ? { vy: 2 + f * k * .6 * R(), max: 16 } : {}); } else if (q.al !== 'hit') this.allure(q, 'hit', .1); this.blesser(q, deg * k * g, null, ux * 3, uz * 3); }); },
  menerTitan(b, dt) {
    const a = b.membres[0], m = this.mysteres[b.mystere]; if (!a || !m || a.etat !== 'vif') return; const T = b.T, E = a.ech, p = b.ph ??= { k: 'guet', t: 0 }, hote = !this.tisFige, sx = S(a.cap), sz = C(a.cap), pr = p.t; p.t += dt; const passe = q => pr < q && p.t >= q; b.x = a.x; b.z = a.z; b.v = 0; a.vx = a.vz = 0; a.v = 0; b.melee = p.k !== 'rentre'; m.pv = a.pv / T.pv; let cv = null, vv = 0;
    b.spT -= dt; if (p.k === 'leve') { b.egide = .3; if (passe(2.8)) { this.son.criG?.(a.x, a.z, E); this.son.jouer('criAchille', a.x, a.z); this.son.jouer('lourd', a.x, a.z); this.son.jouer('chute', a.x, a.z); this.secousse = 1.3; this.fx.onde(a.x, a.z, 26, m.q === 'antee' ? [.6, .9, .35] : [1, .6, .2], 1.5); if (hote) this.ecraser(a.x, a.z, 17, 12, 6); } if (passe(.35)) this.fx.boum(a.x, a.y, a.z, 34); if (p.t > CYCLE.titanLeve && hote) this.gesteGeant(b, 'guet'); }
    else if (p.k === 'balaie' || p.k === 'poings') {
      const po = p.k === 'poings', T1 = CYCLE[po ? 'titanPoings' : 'titanBalaie'], im = T1 * (po ? .55 : .52), D = E * (po ? 1.08 : .98), r = E * (po ? .86 : .78); if (passe(im)) { const x = a.x + sx * D, z = a.z + sz * D, y = hauteur(x, z); this.fx.boum(x, y, z, po ? 46 : 18, m.q === 'encelade'); this.son.jouer('choc', x, z); this.son.jouer('lourd', x, z); if (po) this.son.jouer('chute', x, z); this.secousse = Math.max(this.secousse, po ? 1.1 : .5); this.fx.onde(x, z, po ? 15 : 9, [1, .62, .28], .8); if (po) this.fx.anneauSol?.(x, z); if (hote) this.ecraser(x, z, r, T.deg * (po ? 1 : .68), po ? 9 : 12); } if (p.t > T1 && hote) this.gesteGeant(b, 'guet', { d: [2.6, 1.9, 1.2][this.niv] + R() * .7 });
    }
    else if (p.k === 'jet') { if (passe(1.9) && p.x !== undefined) { const h = [a.x + sx * E * .5 - sz * E * .24, a.y + E * 1.5, a.z + sz * E * .5 + sx * E * .24], y = hauteur(p.x, p.z), x = p.x, z = p.z; this.son.jouer('feu', a.x, a.z); this.fx.fleche(h, [x, y, z], 1.05, true, () => { this.fx.boum(x, y, z, 44, true); this.son.jouer('chute', x, z); this.secousse = Math.max(this.secousse, .7); this.fx.onde(x, z, 11, [1, .55, .2], .8); if (hote) { this.ecraser(x, z, 6.2, T.deg * .8, 5); this.allumerSol?.(x, z, 3.2, 3.4); } }); } if (p.t > CYCLE.titanBalaie && hote) this.gesteGeant(b, 'guet', { d: .5 }); }
    else if (p.k === 'eruption') { for (const [i, q] of (p.L || []).entries()) if (passe(2.4 + i * .16)) { const [x, z] = q, y = hauteur(x, z); this.fx.boum(x, y, z, 30, true); for (let k = 0; k < 4; k++) this.fx.incendie(x, y + k * .8, z, 1); this.son.jouer('feu', x, z); this.son.jouer('choc', x, z); this.secousse = Math.max(this.secousse, .5); if (hote) { this.ecraser(x, z, 4.4, T.deg * .62, 5.5); this.allumerSol?.(x, z, 3.4, 4.2); } } if (p.t > 4.3 && hote) this.gesteGeant(b, 'guet', { d: .7 }); }
    else if (p.k === 'secousse') { const im = CYCLE.titanPoings * .55; if (passe(im)) { this.secousse = 1.3; this.fx.boum(a.x + sx * E, a.y, a.z + sz * E, 50); this.son.jouer('lourd', a.x, a.z); this.son.jouer('chute', a.x, a.z); } if (p.t > im) { const r0 = 6 + (pr - im) * 17, r1 = 6 + (p.t - im) * 17; if (r1 < 34) { for (let i = 0; i < 9; i++) { const w = R() * TAU, u = a.x + S(w) * r1, v = a.z + C(w) * r1; this.fx.motte(u, hauteur(u, v), v, S(w) * -6, C(w) * -6); this.fx.poussiere(u, hauteur(u, v), v, S(w) * 9, C(w) * 9, 1.5); } if (hote) this.autour(a.x, a.z, r1, (q, l) => { if (!q.camp || Math.sqrt(l) < r0) return; const d = Math.sqrt(l), g = q.bat.serre ? .4 : 1; if (!q.bat.cav && R() < .8 * g) this.projeter(q, (q.x - a.x) / d, (q.z - a.z) / d, 6, { vy: 3 + R() * 3 }); this.blesser(q, T.deg * .30 * g, null, 0, 0); }); } } if (p.t > CYCLE.titanPoings + .5 && hote) this.gesteGeant(b, 'guet', { d: .6 }); }
    else if (p.k === 'vacille') { if (R() < dt * 5) this.fx.eclat(a.x + (R() - .5) * 3, a.y + E * (.6 + R()), a.z + (R() - .5) * 3); if (p.t > 4.6 && hote) { b.fT = 8 + R() * 3; this.gesteGeant(b, 'guet', { d: .3 }); } }
    else if (p.k === 'rentre') { const d = loin(m.x, m.z, a.x, a.z); a.pv = Math.min(T.pv, a.pv + T.pv * .02 * dt); if (d > 1.6) { cv = Math.atan2(m.x - a.x, m.z - a.z); vv = T.vit; } else cv = m.ry; if (hote && this.proieGeant(a, m)?.[1] < 30) this.gesteGeant(b, 'guet'); else if (hote && d <= 1.6 && Math.abs(angle(m.ry - a.cap)) < .1 && p.t > 9) return this.rendormir(b, m); }
    else { // il guette, choisit sa proie, marche vers elle
      b.pT = (b.pT || 0) - dt; if (!b.proie || b.pT <= 0 || b.proie.etat !== 'vif') { b.pT = .45; const q = this.proieGeant(a, m); b.proie = q?.[0]; } const q = b.proie; if (!q) { if (hote && p.t > 2.4) this.gesteGeant(b, 'rentre'); }
      else { const d = loin(q.x, q.z, a.x, a.z), e = angle(Math.atan2(q.x - a.x, q.z - a.z) - a.cap); cv = a.cap + e; if (d > E * 1.15) vv = T.vit * (Math.abs(e) < .9 ? 1 : .25); if (hote && p.t > (p.d || .4)) { if (b.spT <= 0 && d < 44) { b.spT = [17, 13, 10][this.niv] + R() * 4; this.colere(b, a, m); } else if (d < E * 1.5 && Math.abs(e) < .55) this.gesteGeant(b, R() < .52 ? 'balaie' : 'poings'); else if (p.t > 6 && b.spT > 1.5) b.spT = 1.5; } }
      if (hote && !b.seme && a.pv < T.pv * .55) { b.seme = true; for (const s of this.niv ? [-1, 1] : [1]) { const [x, z] = pointLibre(m.x + sz * 9 * s, m.z - sx * 9 * s), t = this.creer('sparte', 0, x, z, a.cap); t.garnison = true; for (const w of t.membres) { w.teinte = [.20, .15, .09]; this.fx.boum(w.x, w.y, w.z, 5); } } this.dire('alerte', 'Des dents de dragon semées ici sortent des guerriers : les Spartes !'); this.son.jouer('tambour'); }
    }
    if (hote && !['leve', 'vacille', 'rentre'].includes(p.k)) { if (b.faille) { if ((b.faille.t += dt) > b.faille.T) { b.faille = null; b.fT = 7; } } else if ((b.fT -= dt) <= 0) { b.faille = { t: 0, T: [4.6, 3.8, 3.1][this.niv] }; this.dire('geste', [m.n, 'faille', 0, b.faille.T]); } if (m.q === 'antee') a.pv = Math.min(T.pv, a.pv + T.pv * .0026 * dt); } else if (b.faille && !hote) { if ((b.faille.t += dt) > b.faille.T) b.faille = null; } else if (hote) b.faille = null;
    if (cv !== null) a.cap += borne(angle(cv - a.cap), -.55 * dt, .55 * dt); const marche = vv > .1; b.vT = (b.vT || 0) + (vv - (b.vT || 0)) * Math.min(1, dt * .9); if (b.vT > .05) { const x0 = a.x, z0 = a.z; this.bouger(a, S(a.cap) * b.vT * dt, C(a.cap) * b.vT * dt); a.v = Math.hypot(a.x - x0, a.z - z0) / Math.max(dt, .001); }
    if (['guet', 'rentre'].includes(b.ph?.k)) { const c = marche ? 'titanMarche' : 'geantRepos'; if (a.clB !== c) { a.clA = a.clB; a.phA = a.phB; a.clB = c; a.phB = 0; a.mx = 0; a.mvt = 1.4; } }
    a.y += (hauteur(a.x, a.z) + .04 - a.y) * Math.min(1, dt * 10); if (a.clB === 'titanMarche') { const q = Math.floor(a.phB * 2 + .2); a.phB += b.vT * dt / (1.31 * E * .86); if (Math.floor(a.phB * 2 + .2) !== q) this.pied(a, Math.floor(a.phB * 2 + .2) & 1); } else { const T1 = CYCLE[a.clB] || 3, un = ['titanLeve', 'titanBalaie', 'titanPoings'].includes(a.clB); a.phB = un ? Math.min(.999, a.phB + dt / T1) : a.phB + dt / T1; }
  },
  // chacun a sa colère : Talos lance un bloc rougi, Encelade ouvre le sol, Antée secoue la terre
  colere(b, a, m) {
    const L = this.bats.filter(q => q.camp && !q.cache && !q.haut && q.membres.length && loin(...q.centre(), m.x, m.z) < 52), au = q => { const [x, z] = q.centre(); return [x + S(q.cap) * (q.v || 0) * .8, z + C(q.cap) * (q.v || 0) * .8]; }; if (!L.length) return;
    if (m.q === 'talos') { const q = L.sort((p, r) => loin(...r.centre(), a.x, a.z) - loin(...p.centre(), a.x, a.z))[0], [x, z] = au(q); a.cap += borne(angle(Math.atan2(x - a.x, z - a.z) - a.cap), -.9, .9); this.gesteGeant(b, 'jet', { x, z }); }
    else if (m.q === 'encelade') { const P = []; for (let i = 0; i < 4 + this.niv; i++) { const [x, z] = au(L[i % L.length]), e = i < L.length ? 1.5 : 7; P.push([Math.round((x + (R() - .5) * e * 2) * 10) / 10, Math.round((z + (R() - .5) * e * 2) * 10) / 10]); } this.gesteGeant(b, 'eruption', { L: P }); }
    else this.gesteGeant(b, 'secousse');
  },
  rendormir(b, m) { m.pv = Math.min(1, b.membres[0].pv / b.T.pv + .15); m.etat = 1; m.att = 4; this.retirer(b); this.peupler_(m); },
  // le doigt a trouvé la faille
  percer(n, juste) {
    const m = this.mysteres[n], b = this.bats.find(q => q.mystere === n); if (!b?.faille || !b.membres[0]) return; const a = b.membres[0]; b.faille = null; const d = b.T.pv * (juste ? .13 : .085); a.pv -= d; m.pv = a.pv / b.T.pv; this.gloire = Math.min(100, this.gloire + 3); this.gesteGeant(b, 'vacille', { juste }); if (a.pv <= 0) this.tuer(a, 0, 0);
  },
  geantVaincu(b) { const m = this.mysteres[b.mystere]; if (!m || m.etat === 3) return; m.etat = 3; m.pv = 0; this.menaces.length = 0; this.dire('vaincu', m.n); this.secousse = 1.2; this.son.jouer('hourra', m.x, m.z); m.ouvreT = 2.6; },
  ouvrirCoffre(n, muet) {
    const m = this.mysteres[n], c = this.M.saints?.[n]?.coffre; if (!c) return; const u = c.userData; u.or.visible = true; u.but = 1; if (muet) { u.ouvre = 1; u.couvercle.rotation.x = -1.95; return; } const G = GEANTS[m.q]; this.reliques.add(m.q); this.son.jouer('pieces', c.position.x, c.position.z); this.son.jouer('pret'); this.fx.onde(c.position.x, c.position.z, 12, [1, .82, .35], 1.6);
    if (!this.tisFige) { this.or += G.or; this.pierre += 220; this.bois += 220; this.nour += 220; } this.dire('tresor', [n, G.or]);
  },

  /* ----- les nymphes ----- */
  gagnerNymphes(n) {
    const m = this.mysteres[n]; if (!m || m.k !== 'nymphe' || m.etat !== 1) return; m.etat = 3; this.fecond++; this.berceaux += 4; this.bercT = 9; this.gloire = Math.min(100, this.gloire + 20); this.cortege_(m); this.dire('noces', n);
  },
  cortege_(m, net) { const D = this.donjon; for (const [i, a] of [...(m.G || []), ...(m.H || [])].entries()) { a.ronde = a.jeux = a.chez = a.vers = a.fixe = a.reve = null; a.vers = undefined; a.lieu = net ? 'cite' : 'cortege'; if (net) { const [x, z] = this.coinDoux_(i + m.n); a.x = x; a.z = z; a.y = hauteur(x, z); a.route = []; a.att = R() * 6; } else { a.y = Math.max(a.y, hauteur(a.x, a.z)); this.geste_L(a, i % 3 ? 'nDanse' : 'nSalut', i % 3 ? undefined : 0); a.route = []; a.but_ = 14 + (i % 9) * 2.2; a.att = 2.6 + i * .5; } } void D; },
  coinDoux_(k) { const B = this.batis.filter(b => b.camp && b.pret && !b.trace && ['fontaine', 'jardin', 'statue', 'solaire', 'temple', 'agora', 'theatre', 'tholos', 'donjon'].includes(b.genre)), b = B[(k * 7 + (R() * B.length | 0)) % B.length] || this.donjon, w = R() * TAU, r = b.r + 1.8 + R() * 4; return pointLibre(b.x + S(w) * r, b.z + C(w) * r); },
  // une naissance : l'enfant joue quelques instants près de sa maison, puis il est grand et se met au travail
  bercer() {
    if (this.habitants + 1 > this.logements || this.acte > 3) return false; const H = (this.tissu || []).filter(q => q.k === 'i' && (q.age ?? 1) >= 1).concat(this.batis.filter(b => b.camp && b.pret && b.genre === 'maison')), q = H[R() * H.length | 0] || this.donjon, w = R() * TAU, r = (q.r || Math.max(q.w || 4, q.d || 4) / 2) + 2, [x, z] = pointLibre(q.x + S(w) * r, q.z + C(w) * r), b = this.creer('villageois', 1, x, z, R() * TAU), a = b.membres[0]; if (!a) return false;
    b.enfance = 40; a.geo = a.geo === 'villageoise' || FEMMES.includes(a.geo) ? 'fille' : 'garcon'; b.nidE = [x, z]; a.ech0 = a.ech; a.ech *= .55; this.petales(x, hauteur(x, z) + 1.4, z, 16); this.fx.onde(x, z, 3.2, [1, .72, .78], 1); this.naissances = (this.naissances || 0) + 1; if (this.naissances === 1 || this.naissances % 4 === 0) this.dire('info', this.naissances === 1 ? 'Un enfant vient de naître. Il aidera bientôt la cité.' : 'La cité grandit : ' + this.naissances + ' naissances depuis l’arrivée des nymphes.'); return true;
  },
  grandirEnfant(b, a, dt) { b.enfance -= dt; a.ech = (a.ech0 || 1.3) * (.55 + .45 * doux(1 - b.enfance / 40)); b.oisif = false; a.geste = null; if (b.enfance <= 0) { a.geo = (a.geo === 'fille' ? FEMMES : HOMMES)[(a.id | 0) % 5]; a.ech = a.ech0 || a.ech; b.enfance = 0; this.auto(b); return; } if (!b.route.length && (b.jT = (b.jT || 0) - dt) <= 0) { b.jT = 1 + R() * 3; const w = R() * TAU, r = 2 + R() * 6; b.route = chemin(b.x, b.z, ...pointLibre(b.nidE[0] + S(w) * r, b.nidE[1] + C(w) * r)); } },
  petales(x, y, z, n = 8, c) { for (let i = 0; i < n; i++) { const w = R() * TAU, v = .4 + R() * 1.5, [r, g, b] = c || (i % 3 ? [.98, .62, .72] : [1, .95, .90]); this.fx.un(x + (R() - .5) * .8, y + R() * .8, z + (R() - .5) * .8, S(w) * v, .7 + R() * 1.4, C(w) * v, 1.8 + R() * 1.4, -.55, .10, .07, r, g, b, 1.1); } },

  /* ----- les sages ----- */
  gagnerSage(n, sc) {
    const m = this.mysteres[n]; if (!m || m.k !== 'sage' || !m.etat) return; const k = THEMES[m.q].don; if (m.etat === 1) { m.etat = 3; m.sc = sc; this.dons_[k] = { cd: 0, v: sc >= 5 ? .5 : 1 }; this.gloire = Math.min(100, this.gloire + 30); this.dire('sagesse', [n, sc]); }
    else { if (sc >= 5 && this.dons_[k]) this.dons_[k].v = .5; if (this.dons_[k]) this.dons_[k].cd = 0; this.or += 60 + sc * 12; this.gloire = Math.min(100, this.gloire + 10); } m.att = 90;
  },
  raterSage(n) { const m = this.mysteres[n]; if (m) m.att = 25; },
  donSage(k, x, z) {
    const d = this.dons_[k], D = DONS_SAGE[k]; if (!d || d.cd > 0) return false; d.cd = D.cd * d.v; if (k === 'chant') { this.chantT = D.T; for (const b of this.bats) if (b.camp && !b.civ && b.membres.length) { const [u, v] = b.centre(); this.fx.onde(u, v, 4.5, [1, .80, .35], 1.2); } this.dire('info', 'L’aède chante tes héros : tes troupes frappent plus fort pendant 30 secondes.'); }
    else if (k === 'agedor') { this.ageT = D.T; this.dire('info', 'L’âge d’or : tes habitants rapportent le double pendant une minute.'); for (const b of this.bats) if (b.hab && b.membres[0]) this.fx.onde(b.x, b.z, 1.8, [1, .82, .35], 1); } else this.dire('oeil', [x, z]);
    this.dire('chanson', k); return true;
  },

  /* ----- le mouvement des êtres de légende ----- */
  animerLegendes(dt) {
    this.suivreOuvrages(dt);
    for (const m of this.mysteres || []) if (m.ouvreT > 0 && (m.ouvreT -= dt) <= 0) this.ouvrirCoffre(m.n);
    for (const a of this.legendes || []) {
      a.mx = Math.min(1, a.mx + dt * 4); this.souffler(a, dt); const c = a.clB, un = c === 'nNote' || c === 'nSalut', T = CYCLE[c]; if (c === 'nMarche') a.phB += a.v * dt / (foulee('nMarche', 'f', 1.36) * a.ech); else if (c === 'nCourse') a.phB += a.v * dt / (foulee('nCourse', 'f', 1.95) * a.ech); else if (un) { a.phB = Math.min(.999, a.phB + dt / T); if (a.phB > .995) this.geste_L(a, a.lieu || a.jeux ? 'nRepos' : 'nDanse', a.place !== undefined ? (temps.value / CYCLE.nDanse + a.place * .022) % 1 : undefined); } else a.phB += dt / (T || 4);
      if (a.ronde) { const o = a.ronde; { const t = temps.value + o[0]; o[3] += dt * (.30 + .34 * Math.max(0, S(t * .31))) * o[4] * (S(t * .11) > -.35 ? 1 : -1); o[2] = 1.95 + .32 * S(t * 1.45); } a.x = o[0] + S(o[3]) * o[2]; a.z = o[1] + C(o[3]) * o[2]; a.y = hauteur(a.x, a.z); a.cap = o[3] + Math.PI; a.phB = temps.value / CYCLE.nRonde; }
      else if (a.chez && !a.lieu) this.folatrer(a, dt); else if (a.reve) { a.roul = .035 * S(temps.value * .9 + a.id); a.cap += Math.cos(temps.value * .37 + a.id) * dt * .05; if (R() < dt * .5 && brume.vu(a.x, a.z)) this.petales(a.x, a.y + 1.3, a.z, 1); } else if (a.place !== undefined && !a.tenir) this.virevolter(a, dt);
      else if (a.jeux && (a.jT -= dt) <= 0) { const g = a.jeux[R() * a.jeux.length | 0]; a.jT = 6 + R() * 9; this.geste_L(a, g, g === 'nSalut' ? 0 : undefined); }
      if (a.lieu) this.promenerNymphe(a, dt); if (a.eclat > 0 && !a.tenir) a.eclat = Math.max(0, a.eclat - dt * 1.4);
    }
    { const L = this.legendes || []; for (let i = 0; i < L.length; i++) { const a = L[i]; if (!a.chez && !a.lieu) continue; for (let k = i + 1; k < L.length; k++) { const c = L[k]; if (!c.chez && !c.lieu || !!a.nage !== !!c.nage) continue; const dx = a.x - c.x, dz = a.z - c.z; if (dx > 1.05 || dx < -1.05 || dz > 1.05 || dz < -1.05) continue; const d = Math.hypot(dx, dz) || .01, e = (1.05 - d) * Math.min(.5, dt * 3); if (e <= 0) continue; a.x += dx / d * e; a.z += dz / d * e; c.x -= dx / d * e; c.z -= dz / d * e; } } }
    for (const s of this.M.saints || []) { const u = s.coffre?.userData; if (!u?.but) continue; if (u.ouvre < 1) { u.ouvre = Math.min(1, u.ouvre + dt / 1.5); const t = u.ouvre, k = 1 - (1 - t) ** 3; u.couvercle.rotation.x = -1.95 * (k + .06 * S(t * 12) * (1 - t)); } const p = s.coffre.position; if (R() < dt * (u.ouvre < 1 ? 60 : 1.6) && brume.vu(p.x, p.z)) this.fx.un(p.x + (R() - .5) * 2, p.y + .9, p.z + (R() - .5) * 1.2, (R() - .5) * 1.4, 1 + R() * 2.2, (R() - .5) * 1.4, 1.1 + R(), -1.2, .10, .02, 3, 2, .6, 1.2); }
  },
  // un tour sur soi-même, robe au vent
  virevolter(a, dt) { if (a.tour > 0) { a.tour = Math.max(0, a.tour - dt); const k = 1 - a.tour / 1.15; a.cap = a.capB + TAU * a.sens * k * k * (3 - 2 * k); a.v = 1.6 * S(k * Math.PI); return true; } if (a.v && a.place !== undefined) a.v = 0; a.tT = (a.tT ?? 2 + R() * 6) - dt; if (a.tT < 0 && (a.clB === 'nDanse' || a.clB === 'nDanse2')) { a.tT = 3 + R() * 7; a.tour = 1.15; a.capB = a.cap; a.sens = R() < .5 ? 1 : -1; } return false; },
  // les nymphes jouent : elles courent autour de l'eau, se poursuivent, dansent, s'éclaboussent et saluent qui passe
  folatrer(a, dt) {
    const [hx, hz, r0, r1] = a.chez, vue = brume.vu(a.x, a.z), sol = () => { if (!a.nage) a.y += (hauteur(a.x, a.z) - a.y) * Math.min(1, dt * 12); }; a.salT = (a.salT || 0) - dt;
    if (a.vers !== undefined) { // en route, le long du bord
      const w = Math.atan2(a.x - hx, a.z - hz), r = Math.hypot(a.x - hx, a.z - hz), d = angle(a.vers - w), but = a.proie && a.proie.vers !== undefined ? angle(Math.atan2(a.proie.x - hx, a.proie.z - hz) - w) : d; if (Math.abs(d) < .10 || (a.jT -= dt) < -7) { a.vers = undefined; a.proie = null; this.poser_(a); sol(); return; }
      const s = Math.sign(a.proie ? but || d : d), V = a.nage ? .62 : a.vite; a.v += (V - a.v) * Math.min(1, dt * 4); const pas = a.v * dt / Math.max(.6, r), w2 = w + s * pas, r2 = r + (a.ray - r) * Math.min(1, dt * 1.6), x = hx + S(w2) * r2, z = hz + C(w2) * r2; a.cap += borne(angle(Math.atan2(x - a.x, z - a.z) - a.cap), -7 * dt, 7 * dt); a.x = x; a.z = z; if (!a.nage) { this.geste_L(a, this.pas_(a)); if (vue && R() < dt * 5) this.petales(a.x, a.y + 1.1, a.z, 1); } else if (vue && R() < dt * 7) this.eclabousser(a, .5); sol(); return;
    }
    a.v += (0 - a.v) * Math.min(1, dt * 6); sol(); if (this.virevolter(a, dt)) return; if (a.nage) { a.cap += S(temps.value * .5 + a.id) * dt * .5; if (vue && a.clB === 'nEau' && R() < dt * 5) this.eclabousser(a, 1.6); if (vue && a.clB === 'nJoue') { const p = a.phB % 1; if (p > .12 && p < .34 && R() < dt * 34) this.eclabousser(a, 3.1); } }
    if (a.salT <= 0) { a.salT = .8 + R(); if (vue && !a.nage) for (const b of this.bats) { const q = b.camp && !b.cache && b.membres[0]; if (!q || Math.hypot(q.x - a.x, q.z - a.z) > 13) continue; a.salT = 9 + R() * 9; a.capV = Math.atan2(q.x - a.x, q.z - a.z); this.geste_L(a, 'nSalut', 0); a.jT = Math.max(a.jT, 2.4); break; } }
    if (a.capV !== undefined) { const d = angle(a.capV - a.cap); a.cap += borne(d, -4 * dt, 4 * dt); if (Math.abs(d) < .05) a.capV = undefined; }
    if ((a.jT -= dt) > 0) return; const w = Math.atan2(a.x - hx, a.z - hz), e = (.7 + R() * 1.9) * (R() < .5 ? -1 : 1); a.vers = w + e; a.ray = r0 + R() * (r1 - r0); a.vite = R() < .7 ? 3.1 + R() * 1.7 : 1.5; a.jT = 0; a.tour = 0;
    // une fois sur trois, une autre la poursuit
    if (!a.nage && R() < .4) { const o = this.legendes.find(q => q !== a && q.chez && !q.nage && !q.lieu && q.vers === undefined && Math.hypot(q.chez[0] - hx, q.chez[1] - hz) < .1 && Math.hypot(q.x - a.x, q.z - a.z) < 9); if (o) { o.vers = a.vers - .35 * Math.sign(e); o.ray = r0 + R() * (r1 - r0); o.vite = a.vite * 1.06; o.proie = a; o.jT = 0; o.tour = 0; } }
  },
  // au pas ou à la course, selon l'élan
  pas_(a) { return a.v > (a.clB === 'nCourse' ? 1.9 : 2.3) ? 'nCourse' : 'nMarche'; },
  // arrivée : elle danse, seule ou avec sa voisine, rit, applaudit la ronde, salue ; dans l'eau, elle éclabousse
  poser_(a) {
    const g = R(); a.tT = 1 + R() * 3; if (a.nage) { const k = g < .55 ? 'nJoue' : g < .72 ? 'nEau' : g < .88 ? 'nCoiffe' : 'nRire'; this.geste_L(a, k); a.jT = 3 + R() * 4; if (k === 'nJoue') { const o = this.legendes.find(q => q !== a && q.nage && q.vers === undefined && Math.hypot(q.x - a.x, q.z - a.z) < 5); if (o) { a.capV = Math.atan2(o.x - a.x, o.z - a.z); o.capV = Math.atan2(a.x - o.x, a.z - o.z); this.geste_L(o, 'nJoue', a.phB + .5); o.jT = a.jT; } } return; }
    const k = g < .32 ? 'nDanse' : g < .62 ? 'nDanse2' : g < .74 ? 'nRire' : g < .84 ? 'nClaque' : g < .92 ? 'nCoiffe' : 'nSalut'; this.geste_L(a, k, k === 'nSalut' ? 0 : undefined); a.jT = k.startsWith('nDanse') ? 6 + R() * 6 : 3.4 + R() * 3; if (k === 'nCoiffe' || k === 'nSalut') return;
    const o = this.legendes.find(q => q !== a && q.chez && !q.nage && !q.lieu && q.vers === undefined && Math.hypot(q.x - a.x, q.z - a.z) < 5.5); if (o) { a.capV = Math.atan2(o.x - a.x, o.z - a.z); o.capV = a.capV + Math.PI; this.geste_L(o, k === 'nClaque' ? 'nDanse' : k, a.phB); o.jT = a.jT + .5; o.tT = a.tT; }
  },
  eclabousser(a, f) { const sx = S(a.cap), sz = C(a.cap); for (let i = 0; i < 4; i++) this.fx.un(a.x + sx * .45 + (R() - .5) * .4, a.y + 1.05, a.z + sz * .45 + (R() - .5) * .4, sx * f + (R() - .5) * 1.1, 1.2 + R() * 1.6 * f, sz * f + (R() - .5) * 1.1, .55 + R() * .3, -9, .07, .12, .92, .97, 1, .75); },
  promenerNymphe(a, dt) {
    if (a.but_) { if ((a.att -= dt) > 0) return; a.route = chemin(a.x, a.z, ...pointLibre(...this.devant(a.but_))); a.but_ = 0; if (!a.route.length) { a.lieu = 'cite'; a.att = 2; } }
    if (a.route.length && (a.att -= a.lieu === 'cortege' ? dt : 0) <= 0) { const [x, z] = a.route[0], dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), v = a.lieu === 'cortege' ? 4.2 : 2.3; if (d < .5) a.route.shift(); else { a.cap += borne(angle(Math.atan2(dx, dz) - a.cap), -4 * dt, 4 * dt); a.v += (v - a.v) * Math.min(1, dt * 3); a.x += dx / d * a.v * dt; a.z += dz / d * a.v * dt; } this.geste_L(a, this.pas_(a)); if (R() < dt * 3 && brume.vu(a.x, a.z)) this.petales(a.x, a.y + 1.2, a.z, 1); if (!a.route.length) { a.lieu = 'cite'; a.att = 2.5 + R() * 5; this.geste_L(a, ['nCoiffe', 'nDanse', 'nDanse2', 'nRire'][R() * 4 | 0]); a.place = undefined; } }
    else if (!a.route.length) { a.v += (0 - a.v) * Math.min(1, dt * 5); if ((a.att -= dt) <= 0) { if (R() < .3 && a.clB !== 'nSalut') { this.geste_L(a, 'nSalut', 0); a.att = 3 + R() * 4; } else { a.route = chemin(a.x, a.z, ...this.coinDoux_(a.id | 0)); a.att = 0; } } }
    a.y += (hauteur(a.x, a.z) - a.y) * Math.min(1, dt * 12);
  },

  /* ----- mémoire et jeu à plusieurs ----- */
  photoMysteres() { return { m: this.mysteres.map(m => [m.etat === 2 ? 1 : m.etat, Math.round(m.pv * 1000) / 1000, m.sc]), r: [...this.reliques], d: Object.entries(this.dons_).map(([k, d]) => [k, Math.round(d.cd), d.v]), f: this.fecond, n: this.naissances || 0, b: this.berceaux || 0 }; },
  relireMysteres(o) { if (!o) return; o.m.forEach(([e, pv, sc], i) => { const m = this.mysteres[i]; if (!m) return; m.pv = pv || 1; m.sc = sc; if (e === m.etat) return; m.etat = e; if (e === 3) { if (m.k === 'titan') { this.quitterMythe_(m); this.ouvrirCoffre(i, true); } else if (m.k === 'nymphe') this.cortege_(m, true); } }); this.reliques = new Set(o.r); this.dons_ = Object.fromEntries((o.d || []).map(([k, cd, v]) => [k, { cd, v }])); this.fecond = o.f || 0; this.naissances = o.n || 0; this.berceaux = o.b || 0; this.bercT = 12; },
  etatMysteres() { return [this.mysteres.map(m => m.etat), [...this.reliques], Object.entries(this.dons_).map(([k, d]) => [k, Math.round(d.cd), d.v]), this.fecond, Math.round(this.chantT), Math.round(this.ageT)]; },
  suivreMysteres([E, r, d, f, ch, ag]) {
    E.forEach((e, i) => { const m = this.mysteres[i]; if (e === m.etat || e < m.etat && e !== 1) return; const av = m.etat; if (e === 1 && av === 0) return; m.etat = e; if (e === 2) this.quitterMythe_(m); else if (e === 1 && av === 2) this.peupler_(m); else if (e === 3) { if (m.k === 'nymphe') { this.cortege_(m); this.dire('noces', i); } else if (m.k === 'titan') { this.quitterMythe_(m); this.dire('vaincu', i); m.ouvreT = 2.6; } else this.dire('sagesse', [i, 3]); } });
    this.reliques = new Set(r); this.dons_ = Object.fromEntries(d.map(([k, cd, v]) => [k, { cd, v }])); this.fecond = f; if (Math.abs(ch - this.chantT) > 2) this.chantT = ch; if (Math.abs(ag - this.ageT) > 2) this.ageT = ag;
  },
};
