// La vie de tous les jours : promeneurs, enfants, fumées des foyers, oiseaux ; les terres à tenir et les étapes d'une cité qui grandit.
import { ILE } from './chapitre.js'; import { plan, ENCEINTES } from './monde.js'; import * as THREE from '../lib/three.module.min.js';
import { TYPES, TEINTES, HOMMES, FEMMES, chemin, pointLibre } from './bataille.js';
import { BATIS } from './cite.js';
import { hauteur, sol, cote, TROIE, LIEUX, etendard, matBati } from './monde.js';
import { Bati } from './bati.js';
import { motifRue } from './modeles.js'; import { uni } from './nature.js';
import { surRoute } from './reseau.js';
import { temps } from './troupes.js';

const R = Math.random, S = Math.sin, C = Math.cos, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v;

/* les étapes d'une cité : construire se récompense autant que combattre */
const neuves = j => { if (j.mai1 === undefined || j.t < 4) j.mai1 = j.nbMaisons; return Math.max(0, j.nbMaisons - j.mai1, nb(j, 'maison') - (j.mai0 ?? (j.debarque ? 0 : 4))); };
const nb = (j, g) => j.batis.filter(b => b.camp && b.pret && !b.mort && (Array.isArray(g) ? g.includes(b.genre) : b.genre === g)).length, note = j => Math.max(0, ...j.cites.map(c => Math.round(c.note * 100)));
export const PALIERS = [
  { nom: 'Bourg', titre: 'Fais-en un bourg', buts: [['Nouvelles maisons', neuves, 2], ['Servis par l’eau', j => j.nRel || 0, 4], ['Culte ou fête', j => Math.round((j.culte || 0) + (j.fete || 0)), 1]], gain: 'Récompense : 150 de bois, de pierre et de vivres', don: j => { j.bois += 150; j.pierre += 150; j.nour += 150; }, dit: 'Les tentes laissent place aux toits de tuiles. On vient de loin pour s’installer ici.' },
  { nom: 'Cité', titre: 'Fais-en une cité', buts: [['Nouvelles maisons', neuves, 5], ['Servis par l’eau', j => j.nRel || 0, 9], ['Note de la cité', note, 55]], gain: 'Récompense : tes bâtisseurs vont une fois et demie plus vite', don: j => { j.dons = { ...j.dons, batir: (j.dons.batir || 1) * 1.5 }; }, dit: 'Des rues, des fontaines, un peuple : ce n’est plus un camp, c’est une cité.' },
  { nom: 'Polis', titre: 'Fais-en une polis', buts: [['Habitants', j => j.habitants, 70], ['Note de la cité', note, 68], ['Temple et théâtre', j => Math.min(1, nb(j, 'temple')) + Math.min(1, nb(j, 'theatre')), 2]], gain: 'Récompense : 200 d’or et la faveur des dieux', don: j => { j.or += 200; j.gloire = 100; }, dit: 'On y débat, on y chante, on y honore les dieux. Les poètes en parlent déjà.' },
  { nom: 'Merveille', titre: 'Fais-en une merveille', buts: [['Note de la cité', note, 78], ['Bâtiments parés d’or', j => j.batis.filter(b => b.camp && b.orne).length, 6]], gain: 'Récompense : 300 d’or et des dieux bien plus proches', don: j => { j.or += 300; j.merveille = true; j.gloire = 100; }, dit: 'Nul voyageur ne l’oublie. Même les dieux tournent les yeux vers elle.' },
];

// ce que la cité doit être devenue pour que l'histoire avance : la sortie du champion, puis la ruse ou le feu
export const SEUILS = { chef: [0, 0, 0], ruse: [0, 0, 0] }, RANGS = ['un camp', 'un bourg', 'une cité', 'une polis', 'une merveille'];


export const Vie = {
  manqueRang(q) { const n = SEUILS[q][this.niv ?? 1]; return (this.palier || 0) >= n ? '' : RANGS[n]; },
  vivre(dt) { this.fetes(this.acte < 4 ? dt : -1); if (this.acte < 4 && !this.cine) { this.promener(dt); this.tenirTerres(dt); this.grandir(dt); this.tisser(dt); } this.foyers(dt); },

  /* ----- les terres : un camp planté là rapporte ----- */
  tenirTerres(dt) {
    this.terres ??= LIEUX.map(l => ({ ...l, tenu: false })); this.terT = (this.terT || 0) - dt; if (this.terT <= 0) { this.terT = 1; for (const l of this.terres) { const v = this.batis.some(b => b.camp && b.pret && !b.mort && (b.genre === 'avantposte' || b.genre === 'agora') && Math.hypot(b.x - l.x, b.z - l.z) < 30); if (v !== l.tenu) { l.tenu = v; if (v) { if (!this.muet_) { this.dire('recit', [l.nom, l.dit]); this.dire('info', l.nom + ' : ' + l.gain + '.'); this.son.jouer('pret'); } l.fan ??= etendard(this.sc, l.x + 2.4, hauteur(l.x + 2.4, l.z + 1), l.z + 1, 6.5, this.grec ? 1 : 0, 2.2); l.fan.visible = true; } else { if (l.fan) l.fan.visible = false; this.dire('alerte', l.nom + ' : la terre est perdue.'); } } } }
    for (const l of this.terres) if (l.tenu) { if (l.don === 'gloire') this.gloire = Math.min(100, this.gloire + l.n * dt); else if (!this.veille) this[l.don] += l.n * dt * (l.don === 'nour' ? this.saison.verger : 1); }
  },

  /* ----- les étapes ----- */
  grandir(dt) {
    this.palT = (this.palT || 0) - dt; if (this.palT > 0) return; this.palT = 1.1; const p = PALIERS[this.palier || 0]; if (!p || this.t < 6) return; if (p.buts.every(([, f, n]) => f(this) >= n)) { this.palier = (this.palier || 0) + 1; p.don(this); this.rangPasse?.(); const c = this.cites[0]; this.dire('info', `${c.nom} devient ${['un bourg', 'une cité', 'une polis', 'une merveille'][this.palier - 1]}. ${p.gain}.`); this.son.jouer('hourra'); this.son.jouer('eclat'); this.etoiler({ x: this.donjon.x, y: this.donjon.y ?? hauteur(this.donjon.x, this.donjon.z), z: this.donjon.z, r: 15, h: 14 }, 17, 17); this.embellir(this.palier); if (p.nom === 'Merveille') for (const b of this.batis) if (b.camp && b.orne) this.etoiler(b, b.r, b.h + 2, .4); }
  },
  prochainPalier() { const p = PALIERS[this.palier || 0]; if (!p) return null; const V = p.buts.map(([n, f, m]) => [n, Math.min(m, f(this)), m]); return { titre: p.titre, texte: V.map(([n, v, m]) => `${n} ${v}/${m}`).join(' · '), p: V.reduce((s, [, v, m]) => s + v / m, 0) / V.length, gain: p.gain }; },

  // la grand-rue se pave au bourg, se plante à la cité, se couvre de colonnes et de dieux ensuite
  embellir(p, muet) {
    if (this.campe) return;
    // le camp est devenu une cité : on éteint les feux de bivouac
    const D = this.donjon, [, z1] = this.devant(20), f = Math.sign(z1 - D.z), a = 12.5, b = this.plan ? this.grec ? Math.round(D.z - ENCEINTES[1].portes[0][1] - 1.5) : 84 : 72, M = this.M; if (M.bivouac && this.grec && (p || this.plan)) { M.detacher(M.bivouac); this.sc.remove(M.bivouac); M.bivouac = null; M.feux.splice(0, 2); } M.placette(D.x, D.z, 18.5); M.paver([D.x, D.z + f * a], [D.x, D.z + f * b], this.plan ? 5.2 : 4.7); if (this.plan) this.tracerPlan(p || 0); if (!this.grec) M.paver([D.x, D.z - 14], [D.x, D.z - 24], 3.0);
    this.eauSale = true; if (!p) return; if (this.rue_) { this.sc.remove(this.rue_); this.rue_.geometry.dispose(); this.rue_ = null; } const B = new Bati(), S_ = [['laurier', 'banc', 'laurier', 'cratere'], ['cypres', 'fleurs', 'cratere', 'cypres', 'banc'], ['colonne', 'cypres', 'dieu', 'fleurs'], ['colonne', 'dieu', 'cypres', 'colonne', 'fleurs']][p - 1], libre = (x, z) => !this.batis.some(q => !q.trace && !q.tourDe && q !== D && Math.hypot(q.x - x, q.z - z) < q.r + 1.1) && !this.batis.some(q => q.trace && Math.hypot(q.x - x, q.z - z) < 3.4) && !surRoute(x, z);
    let n = 0; for (let d = 17; d < b - 3; d += 6.6, n++) for (const s of [-1, 1]) { const x = D.x + s * (this.plan ? 5.3 : 4.75), z = D.z + f * d; if (libre(x, z) && !(this.plan && [plan(this).vz, ...plan(this).rues || []].some(v => Math.abs(z - v) < 11))) { motifRue(B, S_[n % S_.length], x, hauteur(x, z), z, s > 0 ? Math.PI : 0, n + (s > 0 ? 2 : 0)); } }
    for (let i = 0; i < 10; i++) { const t = (i + .5) / 10 * TAU, x = D.x + S(t) * 18.6, z = D.z + C(t) * 18.6; if (libre(x, z) && z < cote(x) - 14) motifRue(B, p > 2 ? (i % 2 ? 'colonne' : 'cypres') : p > 1 ? (i % 2 ? 'cypres' : 'fleurs') : i % 2 ? 'laurier' : 'cratere', x, hauteur(x, z), z, t + Math.PI / 2, i); }
    this.eauSale = true; if (B.p.length) { const g = B.geo(); g.userData.bords = []; const m = this.rue_ = new THREE.Mesh(g, matBati); m.castShadow = m.receiveShadow = true; this.sc.add(m); M.fixer(m); }
  },

  /* ----- les habitants ----- */
  figurer(geo, x, z, k, enfant) { geo = enfant ? k % 2 ? 'fille' : 'garcon' : (geo === 'villageoise' ? FEMMES : HOMMES)[(k >> 1) % 5]; return { T: TYPES[geo] || TYPES.villageois, geo, camp: this.grec ? 1 : 0, x, z, y: hauteur(x, z), cap: R() * TAU, etat: 'vif', pv: 1, ty: 0, tang: 0, roul: 0, ech: 1.42 * (enfant ? .60 + R() * .08 : .94 + R() * .1), eclat: 0, v: 0, id: 5000 + k * 7, clA: 'vRepos', clB: 'vRepos', phA: 0, phB: R(), mx: 1, seul: false, teinte: TEINTES[(k * 5 + 2) % TEINTES.length], sou: [R() * 6, 0, 0, 0], al: 'idle', alA: 'idle', chA: 0, chB: 0, chM: 1, route: [], att: R() * 5, enfant, pas: (enfant ? 2.5 : 1.25) * (.88 + R() * .24) }; },
  geste_(p, c) { if (p.clB === c) return; p.clA = p.clB; p.phA = p.phB; p.clB = c; p.phB = R(); p.mx = 0; },
  // ceux qui vivent chez eux : sur les terrasses, dans les cours, derrière les comptoirs
  recevoir(dt, o) {
    const H = this.hotes ??= []; this.hotT = (this.hotT || 0) - dt;
    if (this.hotT <= 0) { this.hotT = .8; if (this.peurV || o[2] > 105) H.length = 0; else { const V = [], voir = q => { if (!q.vies?.length || q.pret === false || q.mort || (q.age ?? 1) < 1) return; const d = Math.hypot(q.x - o[0], q.z - o[1]); if (d < 58) for (const v of q.vies) V.push([d, v]); }; for (const q of this.tissu || []) voir(q); for (const b of this.batis) voir(b); V.sort((a, b) => a[0] - b[0]); V.length = Math.min(V.length, 30); const S_ = new Set(V.map(v => v[1])); for (let i = H.length - 1; i >= 0; i--) if (!S_.has(H[i].lieu)) H.splice(i, 1); const la = new Set(H.map(h => h.lieu)); for (const [, v] of V) if (!la.has(v)) { const k = this.kP = (this.kP || 0) + 1, h = this.figurer(k % 2 ? 'villageoise' : 'villageois', v[0], v[2], k, false); h.y = v[1]; h.cap = v[3]; h.lieu = v; h.sur = true; h.att = R() * 5; H.push(h); } } }
    for (const h of H) { h.mx = Math.min(1, h.mx + dt * 3); this.souffler(h, dt); const [x, y, z, a, g] = h.lieu; if (h.but_) { const dx = h.but_[0] - h.x, dz = h.but_[1] - h.z, d = Math.hypot(dx, dz); if (d < .06) { h.but_ = null; h.v = 0; h.att = 3 + R() * 6; const u = R(); this.geste_(h, g === 'p' ? (u < .4 ? 'vCri' : 'vRepos') : g === 'c' ? (u < .34 ? 'vFaucher' : u < .6 ? 'vJette' : 'vRepos') : u < .22 ? 'vSeau' : u < .42 ? 'vCri' : 'vRepos'); if (g === 'p') h.cap = a; } else { let e = (Math.atan2(dx, dz) - h.cap + Math.PI) % TAU; if (e < 0) e += TAU; h.cap += (e - Math.PI) * Math.min(1, dt * 7); h.x += dx / d * .7 * dt; h.z += dz / d * .7 * dt; h.y = y; h.v = .7; this.geste_(h, 'vMarche'); h.phB += dt * .45; } continue; } h.phB += dt * (h.clB === 'vRepos' ? .15 : .55); if ((h.att -= dt) <= 0) { const u = R() * TAU, q = .25 + R() * .5; h.but_ = [x + S(u) * q, z + C(u) * q]; } }
  },
  promener(dt) {
    const o = this.son.oreille || [0, 0, 40], P = this.passants ??= []; this.figurants = this.hotes?.length ? P.concat(this.hotes) : P; if (this.recit?.acteurs?.length) this.figurants = this.figurants.concat(this.recit.acteurs); this.recevoir(dt, o); this.pasT = (this.pasT || 0) - dt;
    if (this.pasT <= 0) { // peupler les rues que l'on regarde
      this.pasT = .7; const T = !ILE && Math.hypot(o[0] - TROIE.x, o[1] - TROIE.z) < 135, M = this.batis.filter(b => b.camp && b.pret && !b.mort && !b.trace && !b.tourDe && b.genre !== 'captage' && b.genre !== 'avantposte'), peur = this.auFeu || this.bats.some(b => !b.camp && !b.haut && !b.cache && this.cites.some(c => Math.hypot(b.x - c.x, b.z - c.z) < c.r + 8)), vise = T ? 24 : peur ? 0 : Math.min(40, 6 + M.filter(b => b.genre === 'maison').length * 2 + (M.length >> 1) + ((this.tissu?.length || 0) >> 1)) * (this.veille && !T ? this.heure < 630 ? .6 : .12 : 1) | 0; this.peurV = !T && peur;
      const lieu = P.lieu !== (T ? 't' : 'c'); if (lieu) { P.length = 0; P.lieu = T ? 't' : 'c'; } this.rues = T ? this.M.maisons.filter(m => m[2] > TROIE.z - 14).map(([x, , z]) => [x, z, 5.4]).concat([[0, TROIE.place[1], 12], [8, TROIE.place[1] + 9, 5], [-8, TROIE.place[1] - 9, 5]]) : M.map(b => [b.x, b.z, b.genre === 'donjon' ? 15 : (b.w ? Math.max(b.w, b.d) / 2 : b.r) + 2.2]).concat((this.tissu || []).map(q => [q.x, q.z, Math.max(q.w, q.d) / 2 + 1.6]));
      if (this.rues.length) for (let i = lieu ? vise : 2; i > 0 && P.length < vise; i--) { const [x, z, r] = this.rues[R() * this.rues.length | 0], a = R() * TAU, [u, v] = pointLibre(x + S(a) * r, z + C(a) * r), k = this.kP = (this.kP || 0) + 1; P.push(this.figurer(k % 2 ? 'villageoise' : 'villageois', u, v, k, k % 5 === 4)); }
      if (P.length > vise && !peur) P.length = Math.max(vise, P.length - 2);
    }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.mx = Math.min(1, p.mx + dt * 4); this.souffler(p, dt);
      if (this.peurV && !p.fuit) { p.fuit = true; let m = 1e9, q = null; for (const l of this.rues || []) { const d = Math.hypot(l[0] - p.x, l[1] - p.z); if (d < m) { m = d; q = l; } } if (q) { p.route = chemin(p.x, p.z, q[0] + (p.x - q[0]) / (m || 1) * q[2], q[1] + (p.z - q[1]) / (m || 1) * q[2], 1); p.att = 0; } } if (p.fuit && !p.route.length) { P.splice(i, 1); continue; }
      if (p.route.length) { const [x, z] = p.route[0], dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), v = p.pas * (p.fuit ? 2.6 : 1); if (d < .35) { p.route.shift(); if (!p.route.length) { p.att = 2.5 + R() * 7; this.geste_(p, R() < .28 ? 'vCri' : 'vRepos'); p.v = 0; } continue; } let e = (Math.atan2(dx, dz) - p.cap + Math.PI) % TAU; if (e < 0) e += TAU; p.cap += (e - Math.PI) * Math.min(1, dt * 6); p.x += dx / d * v * dt; p.z += dz / d * v * dt; p.y = hauteur(p.x, p.z); p.v = v; this.geste_(p, 'vMarche'); p.phB += dt * v / (1.31 * p.ech); continue; }
      p.phB += dt * (p.clB === 'vCri' ? .5 : .15); if ((p.att -= dt) > 0 || !this.rues?.length) continue; this.cheT = this.t; const q = this.rues[R() * this.rues.length | 0], a = R() * TAU, but = [q[0] + S(a) * q[2], q[1] + C(a) * q[2]]; if (Math.hypot(but[0] - p.x, but[1] - p.z) > 62) { p.att = .4; continue; } p.route = chemin(p.x, p.z, ...pointLibre(...but), 1); if (!p.route.length) p.att = 3; }
  },

  /* ----- ce qui fume, crépite et ruisselle ----- */
  foyers(dt) {
    this.foyT = (this.foyT || 0) - dt; if (this.foyT > 0) return; this.foyT = .07; const o = this.son.oreille || [0, 0, 40]; if (o[2] > 100) return; const L = this.vifs_ ??= []; this.vifT = (this.vifT || 0) - 1; if (this.vifT <= 0) { this.vifT = 14; L.length = 0; for (const b of this.batis) if (b.camp && b.pret && !b.mort && !b.trace && !(b.feu > 0) && Math.hypot(b.x - o[0], b.z - o[1]) < 70 && !b.fumees) L.push(b); for (const Q of [this.tissu || [], this.batis]) for (const q of Q) if (q.fumees?.length && q.pret !== false && Math.hypot(q.x - o[0], q.z - o[1]) < 70) for (const f of q.fumees) L.push({ genre: 'atre', x: f[0], y: f[1], z: f[2], cle: f }); if (Math.hypot(o[0] - TROIE.x, o[1] - TROIE.z) < 130) for (const m of this.M.maisons) if (Math.hypot(m[0] - o[0], m[2] - o[1]) < 60) L.push({ genre: 'maison', x: m[0], y: m[1], z: m[2], h: 5, r: 4, id_: m[0] * 7 + m[2], cle: m }); L.sort((a, b) => Math.hypot(a.x - o[0], a.z - o[1]) - Math.hypot(b.x - o[0], b.z - o[1])); }
    // chaque foyer allumé a son filet de fumée, qui s'efface quand on prend de la hauteur
    const loinO = Math.min(1, (100 - o[2]) / 30), fumee = (b, x, h, z, l, k, n) => this.fx.colonne?.(b.cle ?? b, x, (b.mesh?.position.y ?? b.y ?? sol(b.x, b.z)) + h, z, l, l * 3.4, k * loinO, [n, n * .98, n * .95], .0), ici = b => b.id_ ?? (b.id_ = b.x * 7 + b.z);
    for (let i = 0; i < Math.min(34, L.length); i++) { const b = L[i], g = b.genre; if (g === 'atre') fumee(b, b.x, -.1, b.z, 1.7, .34, .72); else if (g === 'maison' || g === 'ecole' || g === 'taverne' || g === 'donjon' || g === 'hospice') { const k = ici(b); if (Math.abs(S(k)) > .25 || g !== 'maison') fumee(b, b.x + S(k) * 1.1, (b.h || 5) * .86, b.z + C(k * 1.3) * 1.1, 2.1, .30, .66); } else if (g === 'forge') { const c = C(b.ry || 0), s = S(b.ry || 0); fumee(b, b.x + 3.1 * c - 3.1 * s, 7.0, b.z - 3.1 * s - 3.1 * c, 3.0, .62, .34); } else if (g === 'autel') uni.nuit.value > .5 && fumee(b, b.x + S(b.ry || 0) * .66, 2.9, b.z + C(b.ry || 0) * .66, 1.6, .26, .80); }
    if (!L.length) return; const b = L[R() * L.length | 0], y = (b.mesh?.position.y ?? b.y ?? sol(b.x, b.z)), g = b.genre, un = (...a) => this.fx.un?.(...a);
    if (g === 'forge') { const c = C(b.ry || 0), s = S(b.ry || 0); if (R() < .35) for (let i = 0; i < 4; i++) un(b.x - 1.9 * c + 1.2 * s, y + 1.5, b.z + 1.9 * s + 1.2 * c, (R() - .5) * 3, 1 + R() * 2.4, (R() - .5) * 3, .45, -7, .07, .03, 1, .72, .28, .95); }
    else if (g === 'autel') { if (uni.nuit.value > .5 && R() < .3) this.fx.braise(b.x + S(b.ry || 0) * .66, y + 2.5, b.z + C(b.ry || 0) * .66, .3); }
    else if (g === 'fontaine' || g === 'citerne' && this.eau > 0) { const a = R() * TAU, q = g === 'fontaine' ? 1.1 : 2.4; for (let i = 0; i < 3; i++) un(b.x + S(a) * q, y + 1.4, b.z + C(a) * q, S(a) * .6, .6 + R() * .6, C(a) * .6, .5, -6, .07, .20, .80, .90, .95, .7); }
    else if (g === 'jardin' || g === 'ferme') { if (R() < .5) un(b.x + (R() - .5) * b.r * 1.5, y + .8 + R(), b.z + (R() - .5) * b.r * 1.5, (R() - .5) * .8, .2, (R() - .5) * .8, 2.6, 0, .05, .06, .98, .90, .55, .8); }
    else if (g === 'caserne' || g === 'haras' || g === 'archerie') { if (R() < .4) this.fx.poussiere(b.x + (R() - .5) * b.r, y, b.z + (R() - .5) * b.r, .3, .1, .6); }
  },
};

/* ----- colombes au-dessus des toits, mouettes sur le rivage ----- */
export class Oiseaux {
  constructor(sc) {
    const N = this.N = 64, g = new THREE.InstancedBufferGeometry(), p = [], w = [], id = [], tri = (a, b, c, ...q) => { const i = p.length / 3; p.push(...a, ...b, ...c); w.push(...q); id.push(i, i + 1, i + 2); }; tri([0, .03, .34], [-.09, 0, -.22], [.09, 0, -.22], 0, 0, 0); tri([-.03, .02, .16], [-.03, .02, -.14], [-.42, .03, -.02], 0, 0, 1); tri([.03, .02, .16], [.42, .03, -.02], [.03, .02, -.14], 0, 1, 0); tri([-.42, .03, .05], [-.38, .03, -.12], [-.86, .02, -.16], 1, 1, 2); tri([.42, .03, .05], [.86, .02, -.16], [.38, .03, -.12], 1, 2, 1); tri([0, .01, -.18], [-.10, .01, -.42], [.10, .01, -.42], 0, 0, 0);
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(w, 1)); g.setIndex(id); this.iP = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.iD = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); for (const a of [this.iP, this.iD]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', this.iP); g.setAttribute('iD', this.iD); g.instanceCount = N;
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: temps }, vertexShader: 'attribute float aW; attribute vec4 iP, iD; uniform float uT; varying float vL;\n#include <fog_pars_vertex>\nvoid main(){ float b = sin(uT*iD.z+iP.w)*iD.w; vec3 p = position*iD.y*.78*smoothstep(16.,34.,distance(cameraPosition, iP.xyz)); p.y += aW*(.20*b+.03)*iD.y*(aW > 1.5 ? 1.25 : 1.); float c = cos(iD.x), s = sin(iD.x); vec3 w = vec3(p.x*c+p.z*s, p.y, p.z*c-p.x*s)+iP.xyz; vL = .80+.20*b*aW; vec4 mvPosition = viewMatrix*vec4(w,1.); gl_Position = projectionMatrix*mvPosition;\n#include <fog_vertex>\n}', fragmentShader: 'varying float vL;\n#include <fog_pars_fragment>\nvoid main(){ gl_FragColor = vec4(vec3(.92,.91,.87)*vL, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}' });
    this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; sc.add(this.m); this.B = Array.from({ length: N }, (_, i) => ({ v: i % 3, a: R() * TAU, r: 9 + R() * 17, h: 12 + R() * 9, w: (.22 + R() * .16) * (i % 7 ? 1 : -1), d: R() * TAU, x: 0, z: 0 })); this.C = [[0, 230], [0, TROIE.z], [30, 290]];
  }
  maj(dt, jeu) {
    this.m.geometry.instanceCount = jeu.cine?.nuit ? 0 : Math.round(this.N * (jeu.demo || !jeu.saison ? .55 : [1, .6, .5, .2][jeu.iSaison]) * (jeu.veille ? .12 : 1));
    if (jeu.cites) { const c = jeu.cites[jeu.cites.length - 1]; this.C[0][0] += (c.x - this.C[0][0]) * dt * .05; this.C[0][1] += (c.z - this.C[0][1]) * dt * .05; } const t = temps.value; this.B.forEach((b, i) => { b.a += b.w * dt; const [cx, cz] = this.C[b.v], r = b.r * (b.v === 1 ? 2.1 : 1) * (1 + .22 * S(t * .13 + b.d)), x = cx + S(b.a) * r * (b.v === 2 ? 2.4 : 1) + 9 * S(t * .07 + b.v * 2), z = cz + C(b.a) * r + 7 * C(t * .09 + b.v), y = Math.max(0, sol(x, z)) + b.h + (b.v === 1 ? 12 : 0) + 2.2 * S(t * .31 + b.d), cap = Math.atan2(x - b.x, z - b.z); b.x = x; b.z = z; this.iP.setXYZW(i, x, y, z, b.d); this.iD.setXYZW(i, cap, b.v === 2 ? 1.5 : 1.05, 8 + 3 * S(b.d), .35 + .65 * borne(S(t * .6 + b.d) + .5, 0, 1)); }); this.iP.needsUpdate = this.iD.needsUpdate = true;
  }
}
