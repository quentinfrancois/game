// L'art de la guerre : deux modes par unité, attaque et défense, formations, et armées nommées qui voyagent, campent et gagnent leurs médailles.
import * as THREE from '../lib/three.module.min.js';
import { hauteur, table, bois, bloque, HAUTEURS, PLANS, matiere } from './monde.js';
import { maille } from './bati.js';
import { HEROS } from './heros.js';

const R = Math.random, borne = (v, a, b) => v < a ? a : v > b ? b : v;
// hors défense, une troupe est toujours à l'attaque ; « explore » (ou rien, en grande bataille) est son pas ordinaire entre deux fureurs
export const POSTURES = {
  attaque: { nom: 'Attaque', ico: 'glaives', role: 'Dix secondes de fureur' },
  defense: { nom: 'Défense', ico: 'boucliers', role: 'Presque invincible, presque immobile' },
};
export const DUREE = 10, REPOS = 40;
// la fureur propre à chaque arme
export const FUREURS = {
  hoplite: ['Poussée de la phalange', 'Chaque coup de lance repousse l’ennemi'], myrmidon: ['Rage des fourmis', 'Ils frappent deux fois plus vite'], dardanien: ['Fureur dardanienne', 'Ils frappent deux fois plus vite'], archer: ['Flèches enflammées', 'Elles brûlent tout, même tes propres toits'], cavalier: ['Charge au galop', 'Même les piques ne les arrêtent plus'], char: ['Roues à faux', 'Tout ce qui les frôle est fauché'], hero: ['Aristie', 'Le jour de gloire du héros : rien ne lui résiste'],
};
export const fureurDe = b => FUREURS[b.type] || (b.T.hero ? FUREURS.hero : b.T.famille === 'arc' ? FUREURS.archer : b.T.char ? FUREURS.char : b.cav ? FUREURS.cavalier : b.T.pique ? FUREURS.hoplite : FUREURS.myrmidon);
export const FORMES = {
  ligne: { nom: 'Ligne', ico: 'fLigne', role: 'Les archers, derrière, tirent plus fort' },
  triangle: { nom: 'Triangle', ico: 'fTriangle', role: 'Pour attaquer : +20 % de dégâts' },
  carre: { nom: 'Carré', ico: 'fCarre', role: 'Pour tenir : 20 % de blessures en moins' },
  colonne: { nom: 'Colonne', ico: 'fColonne', role: 'Pour voyager : 15 % plus vite' },
};
// noms d'armées, avec leur histoire
export const NOMS_ARMEES = [
  ['Les Myrmidons', 'achille', 'Une peste avait vidé l’île d’Égine. Zeus changea les fourmis d’un chêne en hommes : ils en gardèrent le nom, myrmex, la fourmi, et l’obstination.'],
  ['Les Argonautes', 'ulysse', 'Cinquante héros partirent avec Jason sur la nef Argo, chercher la Toison d’or au bout du monde. Laërte, le père d’Ulysse, était à bord.'],
  ['Les Lions de Mycènes', 'agamemnon', 'Deux lionnes de pierre gardent la porte de Mycènes. Persée fonda la ville, et les Cyclopes, dit-on, en levèrent les murs.'],
  ['Les Dioscures', 'menelas', 'Castor et Pollux, frères d’Hélène. L’un était mortel, l’autre non : ils se partagent depuis le ciel et les Enfers, un jour chacun.'],
  ['Le Bouclier d’Éaque', 'ajax', 'Éaque, grand-père d’Ajax et d’Achille, fut si juste que Zeus en fit l’un des trois juges des Enfers.'],
  ['Les Épigones', 'diomede', 'Sept chefs échouèrent devant Thèbes aux sept portes. Dix ans plus tard, leurs fils, les Épigones, prirent la ville. Diomède en était.'],
  ['Les Dents du dragon', '', 'Cadmos tua un dragon et sema ses dents. Des guerriers tout armés sortirent de terre : avec eux, il fonda Thèbes.'],
  ['Le Lion de Némée', '', 'Aucune arme ne perçait sa peau. Héraclès l’étouffa de ses mains et porta sa dépouille : ce fut le premier de ses travaux.'],
  ['L’Égide', '', 'Le bouclier que brandissent Zeus et Athéna. La déesse y fixa la tête de Méduse, que Persée lui avait offerte.'],
  ['Les Cent-Bras', '', 'Briarée et ses deux frères avaient chacun cent bras. Leurs rochers donnèrent à Zeus la victoire sur les Titans.'],
  ['Les Fils de Pégase', '', 'Le cheval ailé jaillit du cou de Méduse. Bellérophon le dompta, et vainquit la Chimère depuis le ciel.'],
  ['La Meute de Calydon', '', 'Artémis lâcha un sanglier monstrueux sur Calydon. Atalante le toucha la première, Méléagre l’acheva.'],
  ['Les Fils de Dardanos', 'hector', 'Dardanos, fils de Zeus, est l’ancêtre des rois de Troie. Son nom est resté au détroit : les Dardanelles.'],
  ['Le Palladion', 'enee', 'Une statue d’Athéna tombée du ciel. Tant qu’elle restait dans Troie, la ville ne pouvait être prise.'],
  ['Les Archers du Loup', 'paris', 'Apollon Lycien, le dieu loup, protège les archers. C’est lui qui guidera la flèche de Pâris vers le talon d’Achille.'],
  ['Les Filles d’Arès', 'penthesilee', 'Les Amazones disaient descendre d’Arès et de la nymphe Harmonie. Elles montaient à cheval avant tous les autres peuples.'],
];
// de la victoire à la gloire
export const MEDAILLES = [[1, 'Bronze', '#b9743c'], [3, 'Argent', '#cfd2d6'], [6, 'Or', '#e8b93c'], [10, 'Laurier d’or', '#ffe08a']];
export const medailleDe = xp => MEDAILLES.reduce((m, q) => xp >= q[0] ? q : m, null);

export class Armee {
  constructor(jeu, o) { Object.assign(this, { jeu, xp: 0, forme: 'triangle', calme: 0, repos: 0, k: 0, tues0: jeu.tues, camp: null, retour: 0, perdus: 0 }, o); }
  get bats() { return this.jeu.bats.filter(b => b.armee === this && !b.mort); }
  get hero() { return this.jeu.bats.find(b => b.armee === this && b.T.hero); }
  centre() { let x = 0, z = 0, n = 0; for (const b of this.bats) { const [u, v] = b.centre(), k = b.membres.length; x += u * k; z += v * k; n += k; } return [x / (n || 1), z / (n || 1)]; }
  photo() { return { id: this.id, nom: this.nom, conte: this.conte, chef: this.chef, xp: this.xp, forme: this.forme, retour: this.retour }; }
  maj(dt) {
    if (this.jeu.acte === 4 || this.jeu.acte === 5) { this.plier(); return; } const j = this.jeu, B = this.bats; if (!B.length && !(this.retour > 0)) { this.plier(); j.armees = j.armees.filter(a => a !== this); j.dire('alerte', this.nom + ' : l’armée est perdue.'); return; }
    const [x, z] = B.length ? this.centre() : [j.donjon.x, j.donjon.z - 20]; if (this.retour > 0 && (this.retour -= dt) <= 0) { const h = j.creer(this.chef, 1, x, z + 3, Math.PI); h.armee = this; if (this.chef === j.ch.hero) { j.heros = h; j.herosT = 0; } j.dire('info', HEROS[this.chef].nom + ' reprend la tête de son armée.'); }
    this.tE = (this.tE || 0) - dt; if (this.tE <= 0) { this.tE = .5; let m = 1e9; for (const e of j.bats) if (!e.camp && !e.cache && !e.dort && !e.haut && e.membres.length) { const [u, v] = e.centre(); m = Math.min(m, (u - x) ** 2 + (v - z) ** 2); } this.pres = Math.sqrt(m); this.bouge = B.some(b => b.route.length || b.ordre === 'aller' || b.v > .8); }
    // une bataille gagnée : l'ennemi est tombé, le calme revient
    const lutte = B.some(b => b.melee) || this.pres < 34; if (lutte) { this.calme = 0; if (!this.enLutte) { this.enLutte = true; this.t0 = j.tues; } } else this.calme += dt; if (this.enLutte && this.calme > 4) { this.enLutte = false; if (j.tues - this.t0 >= 8) this.victoire(x, z); }
    // à l'arrêt, loin de la cité, on dresse le camp et l'on se soigne
    if (this.bouge || lutte) { this.pose_ = 0; if (this.tentes) this.plier(); } else { this.pose_ = (this.pose_ || 0) + dt; if (!this.tentes && this.pose_ > 3.5 && B.length && !j.citeDe(x, z)) this.camper(x, z); }
    if (this.tentes) { this.soinT = (this.soinT || 0) - dt; if (this.soinT <= 0) { this.soinT = 1; for (const b of B) for (const a of b.membres) if (a.pv < b.T.pv) { a.pv = Math.min(b.T.pv, a.pv + b.T.pv * .03); if (R() < .16) j.fx.soin(a.x, a.y + 1.2, a.z); } this.renfT = (this.renfT || 0) + 1; if (this.renfT >= 7 && j.nour > 30) { const b = B.filter(b => !b.T.hero && b.membres.length < b.N).sort((p, q) => p.membres.length / p.N - q.membres.length / q.N)[0]; if (b) { this.renfT = 0; j.nour -= 14; const a = b.agent(b.membres.length); [a.x, a.z] = [this.tentes.x, this.tentes.z]; a.y = hauteur(a.x, a.z); b.membres.push(a); } } } if (R() < dt * 16) j.fx.braise(this.tentes.x, this.tentes.y + .35, this.tentes.z, .45); }
  }
  victoire(x, z) {
    const j = this.jeu, av = medailleDe(this.xp); this.xp++; const m = medailleDe(this.xp); j.fx.onde(x, z, 14, [1, .80, .32], 1.6); j.son.jouer('hourra', x, z); for (const b of this.bats) for (const a of b.membres) { a.cri = 2 + R(); a.pv = Math.min(b.T.pv, a.pv + b.T.pv * .12); }
    j.dire('info', m !== av ? `${this.nom} : médaille ${m[1] === 'Or' ? 'd’or' : m[1] === 'Laurier d’or' ? 'du laurier d’or' : m[1] === 'Argent' ? 'd’argent' : 'de bronze'} !` : `${this.nom} : ${this.xp}${this.xp > 1 ? 'e' : 're'} victoire. L’armée s’endurcit.`); j.dire('armees');
  }
  camper(x, z) {
    const j = this.jeu; let p = null; for (let r = 8; r < 30 && !p; r += 3) for (let k = 0; k < 12 && !p; k++) { const w = Math.PI / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .52, a = x + Math.cos(w) * r, b = z + Math.sin(w) * r; let gens = false; j.autour(a, b + 1.5, 6.6, () => { gens = true; }); if (!gens && ![[0, 0], [4.5, 1.6], [-4.5, 1.6], [0, 5.5], [0, -3], [3, 5], [-3, 5]].some(([u, v]) => bloque(a + u, b + v)) && hauteur(a, b) > .6) p = [a, b]; } if (!p) { this.pose_ = -6; return; }
    const g = new THREE.Group(), y = hauteur(...p); for (const [u, v, r, s] of [[-3.4, 1.6, .9, 0], [3.4, 1.6, -.9, 1], [0, 4.2, 3.14, 0]]) { const m = maille(j.geos['camp' + s] ??= PLANS['bivouac' + s]().geo(), u, hauteur(p[0] + u, p[1] + v) - y, v, r); g.add(m); } g.add(maille(j.geos.foyer ??= PLANS.foyer().geo(), 0, 0, 0)); g.position.set(p[0], y, p[1]); g.traverse(e => { e.userData.mobile = true; if (e.isMesh) e.castShadow = e.receiveShadow = true; }); g.scale.setScalar(.02); j.sc.add(g); this.tentes = { g, x: p[0], z: p[1], y, t: 0 }; j.son.jouer('chantier', ...p); if (!j.campDit) { j.campDit = 1; j.dire('info', this.nom + ' : le camp est dressé. À l’arrêt, l’armée se soigne et comble ses rangs.'); }
  }
  plier() { if (!this.tentes) return; this.jeu.sc.remove(this.tentes.g); this.jeu.fx.poussiere(this.tentes.x, this.tentes.y, this.tentes.z, 0, 0, 1.2); this.tentes = null; }
}

export const Combat = {
  /* ----- postures ----- */
  prendrePosture(b, m, muet) {
    if (b.civ || b.mort) return false; const pas = this.gb ? '' : 'explore'; if (m === 'attaque' && (this.gb && !this.gbP || b.souffle > 0 && b.mode === 'defense')) { m = pas; b.parade = 0; } if (m === 'attaque') { if (b.fougue > 0 || b.souffle > 0) return false; b.parade = 0; b.fougue = DUREE; if (!muet) { const [x, z] = b.centre(); this.fx.onde(x, z, 7, [1, .46, .14], .9); this.son.jouer(b.cav ? 'charge' : 'criAchille', x, z); } }
    else { b.fougue = 0; if (m === 'defense' && b.mode !== 'defense' && !b.cav) { b.cible = null; b.melee = false; this.parer(b); } } b.mode = m; b.col = b.colMax; if (!muet && m !== 'attaque') { const [x, z] = b.centre(); this.son.jouer(m === 'defense' ? 'bouclier' : 'ordre', x, z); } if (!b.cav && b.membres.length > 1 && !b.route.length) { b.recaler(); b.marche = false; b.ranger(b.cap); } return true;
  },
  // l'ennemi approche : les lances s'abaissent, à pied comme à cheval
  pointer_(b, dt) { if ((b.ptT = (b.ptT ?? R() * .3) - dt) > 0) return; b.ptT = .3; if (!b.cav && !b.T.pique && b.type !== 'hoplite' && b.type !== 'menelas' || !b.esp || b.haut) { b.pointe = false; return; } let m = 1e9; for (const p of this.esp_ || []) if (!!p.b.camp !== !!b.camp && !p.b.deroute) m = Math.min(m, Math.hypot(p.x - b.esp.x, p.z - b.esp.z) - p.r); b.pointe = m < (b.cav ? 30 : 21) + (b.pointe ? 5 : 0); },
  majPostures(dt) {
    this.majEscortes(dt);
    for (const b of this.bats) {
      if (b.civ || b.cache) continue; this.pointer_(b, dt); if (b.melee && R() < dt * 2.6 && b.membres.length) { const a = b.membres[R() * b.membres.length | 0]; if (!a.sur && a.y > .1 && matiere(a.x, a.z) !== 1) this.fx.brouee(a.x, a.y, a.z); } if (b.fougue > 0) { b.fougue -= dt; if (R() < dt * 15 && b.membres.length) { const a = b.membres[R() * b.membres.length | 0]; this.fx.fureur(a.x, a.y + (b.cav ? 1.4 : .9), a.z); } if (b.fougue <= 0) { b.fougue = 0; b.souffle = REPOS; b.mode = this.gb ? '' : 'explore'; if (b.camp) this.dire('postures'); } } else if (b.souffle > 0) { b.souffle -= dt; if (b.souffle <= 0 && b.camp) this.dire('postures'); }
      // en hauteur ou caché sous les arbres, un archer vaut deux archers
      if (b.T.famille === 'arc') { b.pT = (b.pT || 0) - dt; if (b.pT <= 0) { b.pT = .6; const [x, z] = b.centre(); b.perche = b.haut || HAUTEURS && table(x, z)[0] > .6 ? 'mont' : bois(x, z) > .5 ? 'bois' : ''; } }
      if (!b.camp && b.melee && !(b.fougue > 0) && !(b.souffle > 0) && this.niv && !b.haut) { b.souffle = 14 + R() * 16; if (R() < [0, .28, .5][this.niv]) { b.souffle = 0; this.prendrePosture(b, 'attaque', true); } }
    }
    for (const a of [...this.armees || []]) a.maj(dt); if (this.armees) for (const a of this.armees) if (a.tentes && a.tentes.t < 1) { a.tentes.t = Math.min(1, a.tentes.t + dt * 1.4); const k = a.tentes.t; a.tentes.g.scale.set(k, k * k * (3 - 2 * k), k); }
  },
  // vitesse selon la posture, la formation et le pas des compagnons
  elan(b) { if (b.civ) return 1; if (b.camp && this.chantT > 0) return 1.15 * this.elan_(b); return this.elan_(b); },
  elan_(b) { if (b.cerne) return 1.1; const k = this.elan1_(b); return !b.melee && this.largeur_(b) ? Math.min(k, (b.ordre === 'attaquer' ? 4 : 3.3) / b.T.vit) : k; }, // entourée, elle marche au pas de ceux qui la couvrent
  elan1_(b) { let k = b.fougue > 0 ? (b.cav ? 1.22 : 1.3) : b.mode === 'defense' ? .24 : b.mode === 'explore' && !b.melee ? 1.32 : 1; if (b.forme === 'colonne') k *= 1.15; if (b.pasMax && b.ordre === 'aller') k = Math.min(k, b.pasMax / b.T.vit); return k; },
  // ce que vaut un coup, selon qui le porte et qui le reçoit
  poids(a, src) {
    let d = 1; const c = a.bat, s = src?.bat; if (c) { if (c.mode === 'defense' && !(c.fougue > 0)) d *= c.cav ? .55 : c.parade > this.t ? .22 : .36; if (c.forme === 'carre') d *= .8; if (c.armee) d *= 1 - Math.min(.30, .03 * c.armee.xp); }
    if (s) { if (s.fougue > 0) d *= s.T.hero ? 1.8 : 1.55; if (s.forme === 'triangle') d *= 1.2; if (s.forme === 'ligne' && s.T.famille === 'arc') d *= 1.15; if (s.armee) d *= 1 + Math.min(.40, .04 * s.armee.xp); if (s.T.famille === 'arc' && s.perche) d *= 2; if (s.camp && a.camp) d *= .55; d *= this.embuscade(s, c); } return d;
  },
  // le feu ne choisit pas son camp
  embraser(x, z) { for (const b of this.batis) { if (b.mort || Math.hypot(b.x - x, b.z - z) > b.r + 1.2) continue; if (b.camp) { if (this.brulable(b)) { this.allumer(b, .05); if (!this.propreFeu) { this.propreFeu = 1; this.dire('alerte', 'Attention : ces flèches brûlent aussi tes propres toits.'); } } } else if (b.genre === 'hutte' || b.genre === 'nef') { b.pv -= b.genre === 'nef' ? 34 : 14; b.touche = this.t; this.fx.incendie(x, hauteur(x, z) + 2, z, .7); if (b.pv <= 0) this.detruire(b); } } if (R() < .5) this.fx.incendie(x, hauteur(x, z) + .3, z, .4); },
  ami(a) { if (a.camp && !this.amiDit) { this.amiDit = 1; this.dire('alerte', 'Tes propres hommes sont touchés ! Écarte-les avant de tirer.'); } },

  /* ----- formations ----- */
  placer(L, forme, x, z, cap) {
    const s = Math.sin(cap), c = Math.cos(cap), O = { hero: 0, cav: 1, inf: 2, arc: 3 }, T = L.slice().sort((a, b) => O[a.T.famille] - O[b.T.famille] || a.id - b.id), n = T.length, P = []; const E = 10.5;
    if (forme === 'triangle') { let r = 0, k = 0; for (let i = 0; i < n; i++) { P.push([(k - r / 2) * E, -r * 9.5]); if (++k > r) { r++; k = 0; } } }
    else if (forme === 'colonne') { T.sort((a, b) => (a.T.hero ? 0 : 1) - (b.T.hero ? 0 : 1) || b.cav - a.cav); for (let i = 0; i < n; i++) P.push([0, -i * 9.5]); }
    else if (forme === 'carre') { const C = T.filter(b => b.T.famille === 'arc' || b.T.hero), D = T.filter(b => !C.includes(b)); T.length = 0; T.push(...D, ...C); const m = D.length; for (let i = 0; i < m; i++) { const a = m === 1 ? 0 : (i / m) * 6.283, r = m < 3 ? 7 : 9 + m * .6; P.push([Math.sin(a) * r, Math.cos(a) * r]); } C.forEach((_, i) => P.push([(i - (C.length - 1) / 2) * 7, m ? -1 : 0])); }
    else { const I = T.filter(b => b.T.famille === 'inf'), V = T.filter(b => b.T.famille === 'cav'), A = T.filter(b => b.T.famille === 'arc'), H = T.filter(b => b.T.hero || b.T.famille === 'hero'); const F = [...V.filter((_, i) => i % 2), ...I, ...V.filter((_, i) => !(i % 2))]; T.length = 0; T.push(...F, ...A, ...H); F.forEach((_, i) => P.push([(i - (F.length - 1) / 2) * E, 0])); A.forEach((_, i) => P.push([(i - (A.length - 1) / 2) * E, -10])); H.forEach((_, i) => P.push([(i - (H.length - 1) / 2) * 6, F.length ? 7 : 0])); }
    return T.map((b, i) => [b, x + P[i][0] * c + P[i][1] * s, z - P[i][0] * s + P[i][1] * c]);
  },
  former_(L, forme) { for (const b of L) b.forme_ = b.forme = forme; },

  /* ----- armées ----- */
  chefsLibres() { const T = Object.keys(HEROS).filter(k => HEROS[k].jouable && HEROS[k].camp === this.ch.camp), pris = new Set((this.armees || []).map(a => a.chef)); return T.filter(k => !pris.has(k) && !(k !== this.ch.hero && this.bats.some(b => b.camp && b.type === k && k !== 'ulysse'))).sort((a, b) => (b === this.ch.hero) - (a === this.ch.hero)); },
  prixChef(k) { return k === this.ch.hero || this.bats.some(b => b.camp && b.type === k) ? null : { nour: 150, or: 150 }; },
  proposerNom(chef, saut = 0) { const pris = new Set((this.armees || []).map(a => a.nom)), L = NOMS_ARMEES.filter(n => !pris.has(n[0]) && (!n[1] || n[1] === chef || HEROS[n[1]].camp === this.ch.camp)).sort((a, b) => (b[1] === chef) - (a[1] === chef) || (a[1] ? 1 : 0) - (b[1] ? 1 : 0)); return L[saut % L.length] || ['La Garde de fer', '', 'Une armée se fait un nom elle-même.']; },
  fonderArmee(L, chef, nom) {
    L = L.filter(b => b.camp && !b.civ && !b.T.hero && !b.mort); if (!L.length) return null; const prix = this.prixChef(chef); if (prix) { if (this.manque(prix)) return null; this.payer(prix); } let h = this.bats.find(b => b.camp && b.type === chef); const [x, z] = L[0].centre(); if (!h && chef !== this.ch.hero) { h = this.creer(chef, 1, x + 4, z + 4, L[0].cap); this.fx.onde(x + 4, z + 4, 5, [1, .8, .3], 1.2); }
    const a = new Armee(this, { id: (this.nArm = (this.nArm || 0) + 1), nom: nom[0], conte: nom[2], chef }); if (!h) a.retour = Math.max(4, this.herosT || 20); (this.armees ??= []).push(a); for (const b of [...L, h]) if (b) { b.armee = a; b.forme = a.forme; } this.dire('armees'); return a;
  },
  dissoudre(a) { a.plier(); for (const b of a.bats) { b.armee = null; b.forme = ''; } this.armees = this.armees.filter(q => q !== a); this.dire('armees'); },
  reformer(o) { const a = new Armee(this, o); this.nArm = Math.max(this.nArm || 0, o.id); (this.armees ??= []).push(a); for (const b of this.bats) if (b.arId === o.id && b.camp) { b.armee = a; b.forme = a.forme; } return a; },
};
