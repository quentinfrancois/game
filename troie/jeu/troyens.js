// L'autre côté des murs : défendre Troie, repousser les Achéens, brûler les nefs.
import * as THREE from '../lib/three.module.min.js';
import { hauteur, obstacle, couvrir, sol, BASE, poserBase, TROIE, ENCEINTES, dansEnceinte, cote, etendard, HUTTES, MOULINS, bloque } from './monde.js';
import { TYPES, pointLibre, majPassages } from './bataille.js';
import { PLANS, BLEU, ROUGE, maille, matSuie, couleursTroyennes } from './bati.js';
import { BATIS } from './cite.js';
import { palais } from './ville.js';
import { HEROS } from './heros.js';

const R = Math.random, TAU = Math.PI * 2;
export const AVANT = [['Camp de Diomède', 'diomede', -30, 148], ['Tentes d’Ajax', 'ajax', 132, 138], ['Garde d’Idoménée', 'idomenee', -166, 116]];
export const PEUPLES = { diomede: ['cavalier', 'hoplite'], ajax: ['hoplite', 'myrmidon'], idomenee: ['archer', 'hoplite'] };
export const RENFORTS = { diomede: [['cavalier'], ['cavalier', 'archer'], ['cavalier', 'cavalier']], ajax: [['hoplite'], ['hoplite', 'myrmidon'], ['ajax', 'hoplite']], idomenee: [['archer'], ['archer', 'hoplite'], ['archer', 'hoplite', 'char']] };
// chaque troupe troyenne a son pendant achéen : on échange leurs forces quand on joue Troie
const PAIRES = [['garde', 'hoplite', 'Gardes de Troie', 'Lances longues, redoutables contre les chars'], ['dardanien', 'myrmidon', 'Dardaniens', 'Les guerriers d’Énée, vifs au corps à corps'], ['archerTroyen', 'archer', 'Archers troyens', 'Tirent de loin, montent sur les murs'], ['amazone', 'cavalier', 'Amazones', 'Rapides, elles renversent l’infanterie au galop'], ['charT', 'char', 'Chars troyens', 'Deux chevaux, un cocher, un lancier : rien ne les arrête']];
const TRAITS = ['pop', 'n', 'cout', 'cmd', 'pv', 'deg', 'vit', 'portee', 'cad', 'temps', 'bat', 'contre', 'pique'];
const FORMES0 = {}, NOMS0 = {};
export function choisirCamp(camp) { // camp 1 : Achéens ; 0 : Troyens
  for (const [t, g, nom, role] of PAIRES) { const A = TYPES[t], B = TYPES[g]; A.camp0 ??= Object.fromEntries([...TRAITS, 'nom', 'role'].map(k => [k, A[k]])); B.camp0 ??= Object.fromEntries([...TRAITS, 'nom', 'role'].map(k => [k, B[k]])); for (const k of TRAITS) { A[k] = (camp ? A : B).camp0[k]; B[k] = (camp ? B : A).camp0[k]; } A.nom = camp ? A.camp0.nom : nom; A.role = camp ? A.camp0.role : role; delete A.b0; delete B.b0; }
  if (!camp) { TYPES.garde.pique = 1; TYPES.hoplite.pique = 1; }
  for (const [k, F, nom, role] of [['caserne', ['garde', 'dardanien'], 'Quartier de la garde', 'Forme les gardes de Troie et les Dardaniens'], ['archerie', ['archerTroyen'], 'Champ de tir de Pâris', 'Forme les archers troyens'], ['haras', ['amazone', 'charT'], 'Haras de Troie', 'Homère dit Troie « aux beaux chevaux »']]) { const D = BATIS[k]; FORMES0[k] ??= D.forme; NOMS0[k] ??= [D.nom, D.role]; D.forme = camp ? FORMES0[k] : F; [D.nom, D.role] = camp ? NOMS0[k] : [nom, role]; }
  // un héros ennemi vaut un chef de guerre, le tien un héros
  const H = TYPES.hector; H.camp0 ??= { pv: H.pv, deg: H.deg }; Object.assign(H, camp ? H.camp0 : { pv: 2360, deg: 94 }); delete H.b0; const A = TYPES.achille; A.camp0 ??= { pv: A.pv, deg: A.deg }; Object.assign(A, camp ? A.camp0 : { pv: 3900, deg: 88 }); delete A.b0; const X = TYPES.ajax; X.camp0 ??= { pv: X.pv, deg: X.deg }; Object.assign(X, camp ? X.camp0 : { pv: 2100, deg: 58 }); delete X.b0;
  couleursTroyennes(!camp); BATIS.donjon.nom = camp ? 'Palais d’Agamemnon' : 'Mégaron d’Hector'; poserBase(camp ? null : { x: 0, z: -120, r: 72, donjon: [0, -138], face: 1 });
}

export const Troyens = {
  get grec() { return this.ch.camp !== 0; },
  // l'endroit devant le pavillon : c'est là que l'assaillant se jette
  devant(d = 16) { return [BASE.donjon[0], BASE.donjon[1] + BASE.face * d]; },
  pres(genre, x, z, max = 46) { for (let r = 0; r < max; r += 2.5) { const n = r ? Math.ceil(r * 1.3) : 1; for (let k = 0; k < n; k++) { const a = x + Math.cos(k / n * TAU) * r, b = z + Math.sin(k / n * TAU) * r; if (!this.peutBatir(genre, a, b)) return [Math.round(a), Math.round(b)]; } } return null; },
  // la demeure d'Hector, au pied des murs
  // dès le premier jour, un palais de pierre et de tuiles domine la plage
  batirPalais() { const M = this.M, m = M.donjonMesh; M.detacher?.(m); m.geometry = palais(BLEU, ROUGE).geo(); m.rotation.y = Math.PI; for (const e of m.children) { e.position.y -= 4.6; } M.fixer?.(m); return m; },
  megaron() { const [x, z] = BASE.donjon, M = this.M; let y = M.preparer(x, z, 13.5); for (const a of this.arbresSous(x, z, 14)) this.abattre(a, true); const m = maille(PLANS.megaron(), x, y, z); m.castShadow = m.receiveShadow = true; this.sc.add(m); etendard(m, -7.6, 1.0, 6.4, 8.4, 0, 2.8); etendard(m, 7.6, 1.0, 6.4, 8.4, 0, 2.8); M.fixer(m); for (const [u, v, r] of [[0, -1, 8.4], [-6, -1, 6], [6, -1, 6]]) obstacle(x + u, z + v, r, 1); couvrir(x, z - 1, 9, y + 8); majPassages(x, z, 18); return { mesh: m, y }; },
  postesAvances() {
    const M = this.M, niv = this.niv; for (const h of M.huttes) h.visible = true; const L = []; this.coupes ??= []; for (const [nom, p, x0, z0] of AVANT) { const q = this.pres('caserne', x0, z0) || pointLibre(x0, z0), [x, z] = q; for (const a of this.arbresSous(x, z, 9)) this.abattre(a, true); const y = M.preparer(x, z, 8.6), m = maille(PLANS.avantposte(), x, y, z, Math.atan2(-x * .3, -60 - z)); m.castShadow = m.receiveShadow = true; this.sc.add(m); etendard(m, 0, .2, -5.4, 7.4, 1, 2.6); M.fixer(m); obstacle(x, z, 5.2, 1); couvrir(x, z, 5, y + 6); majPassages(x, z, 10); const v = [2200, 3200, 3900][niv]; L.push({ genre: 'hutte', peuple: p, nom, camp: 0, x, z, r: 6.4, pv: v, max: v, h: 7, mesh: m }); } this.batis.push(...L); this.coupes.length = 0; return L;
  },
  fonderTroyens() {
    const p = (g, x, z, ry) => { const q = this.pres(g, x, z); if (q) return this.construire(g, ...q, ry ?? this.orienter(g, ...q), true); }; p('entrepot', -62, -104, .9); p('haras', 30, -116, -Math.PI / 2); p('ferme', -30, -100, .4); p('ecole', -34, -114, Math.PI / 2); p('maison', 24, -98); p('statue', 14, -92);
    p('maison', -14, -88); p('maison', 44, -88); p('maison', 52, -118); this.eclaircir(); this.ceindre();
  },
  // la cité est née dans une clairière : quelques arbres restent, pour l'ombre
  eclaircir() { let k = 0; const W = ENCEINTES[this.grec ? 1 : 0].murs, pres = a => W.some((p, i) => { const q = W[i + 1]; if (!q) return false; const u = q[0] - p[0], v = q[1] - p[1], t = Math.min(1, Math.max(0, ((a.x - p[0]) * u + (a.z - p[1]) * v) / (u * u + v * v))); return Math.hypot(p[0] + u * t - a.x, p[1] + v * t - a.z) < 5.5; }); for (const a of [...this.M.arbres]) if (pres(a)) this.effacer(a); for (const a of [...this.M.arbres]) if (dansEnceinte(a.x, a.z, this.grec, 0) && (this.M.foret.esp[a.esp].h > 5 || k % 2) && k++ % 7) this.effacer(a); this.defricher(); majPassages(); },
  // les arbres qu'on ne coupe pas s'effacent aussi des rues
  defricher() { const F = this.M.foret.liste; let k = 0; for (let i = F.length - 1; i >= 0; i--) { const a = F[i]; if (a.decor || a.bois && this.M.arbres.includes(a) || !dansEnceinte(a.x, a.z, this.grec, 0)) continue; if (this.M.foret.esp[a.esp].h > 3 && k++ % 9 === 4) continue; F.splice(i, 1); if (a.bois) obstacle(a.x, a.z, .9, -1); } },
  effacer(a) { const L = this.M.arbres, i = L.indexOf(a); if (i < 0) return; (this.coupes ??= []).push(Math.round(a.x * 10) + ',' + Math.round(a.z * 10)); L.splice(i, 1); const j = this.M.foret.liste.indexOf(a); if (j >= 0) this.M.foret.liste.splice(j, 1); a.mort = true; obstacle(a.x, a.z, .9, -1); },
  // l'enceinte du premier jour : grand appareil, une grande porte entre deux tours, deux poternes
  ceindre() {
    const E = ENCEINTES[this.grec ? 1 : 0], c = this.poserTrace('rempart', this.piliers('rempart', E.murs), true); if (!c) return; E.portes.forEach(([x, z], i) => { const s = c.pas.reduce((m, q) => Math.hypot(q.x - x, q.z - z) < Math.hypot(m.x - x, m.z - z) ? q : m); if (s.porte_) return; this.ouvrirPorte_(s, true); for (const d of i ? [1] : [-1, 1]) { const v = c.pas[s.k + d]; if (v) { const e = d > 0 ? v.b : v.a; this.dresserTour(v, 'guet', ...(i ? v.a : e), true); } } }); this.refaire(c);
  },
  peuplerTroyens() {
    const niv = this.niv; this.heros = this.creer(this.ch.hero, 1, 0, -102, 0); this.creer('amazone', 1, -9, -108, 0); this.creer('garde', 1, 9, -108, 0); for (const [t, x, z] of [['nour', -28, -104], ['nour', -26, -102], ['nour', -24, -106], ['nour', -30, -100], ['bois', -58, -116], ['bois', -56, -114], ['bois', -54, -118], ['bois', -60, -112], ['or', -58, -62], ['or', -60, -60], ['pierre', -58, -92], ['pierre', -56, -94], ['eau', -14, -108]]) { const v = this.creer('villageois', 1, x, z, .5); v.spec = t; this.teindre(v); this.recolter(v, t, this.source(t, x, z)); }
  },
  garnirAcheens() {
    const niv = this.niv, G = (p, t, dx, dz, n) => { const a = this.batis.find(b => b.peuple === p); if (a) this.creer(t, 0, a.x + dx, a.z + dz, Math.PI, n); }; G('diomede', 'cavalier', 4, -16); G('diomede', 'hoplite', -8, -14); G('ajax', 'hoplite', -8, -14); G('ajax', 'archer', 8, -13); G('idomenee', 'archer', 6, -14); if (niv) { G('ajax', 'myrmidon', 0, -20); G('diomede', 'archer', 12, -8); G('idomenee', 'hoplite', -8, -14); } if (niv > 1) { G('ajax', 'char', 14, -20); G('diomede', 'cavalier', -14, -18); G('idomenee', 'myrmidon', 0, -20); }
    this.creer('hoplite', 0, MOULINS[1][0] - 9, MOULINS[1][1] + 9, 0, 8); this.creer('archer', 0, MOULINS[0][0] + 9, MOULINS[0][1] + 9, 0, 7); this.creer('hoplite', 0, MOULINS[2][0] - 8, MOULINS[2][1] + 10, 0, 6);
  },
  /* ----- les vagues : les Achéens montent de la plage ----- */
  ennemiT(dt) {
    const P = this.batis.filter(b => b.genre === 'hutte'); if (this.acte > 1) return; this.renfort -= dt; if (this.renfort <= 0) { this.renfort = [100, 70, 55][this.niv]; if (P.length && this.bats.filter(b => b.garnison && !b.haut).length < [5, 8, 11][this.niv]) { const h = P[R() * P.length | 0], L = PEUPLES[h.peuple], b = this.creer(L[R() * L.length | 0], 0, h.x + (R() - .5) * 8, h.z - 15, Math.PI); b.garnison = true; } }
    if (this.acte > 0) return; if (this.proch > 42 && this.proch - dt <= 42) this.guet(); if ((this.proch -= dt) > 0) return; this.vague++; const k = this.vague, n = this.niv, comp = []; let bud = (1.1 + k * [.52, .74, .86][n]) * [.8, 1, 1.15][n] * [.60, .72, .86, 1][P.length] * this.ampleur(k); const aj = P.some(h => h.peuple === 'ajax'), di = P.some(h => h.peuple === 'diomede'); if (k % 4 === 0 && aj && !this.bats.some(b => !b.camp && b.type === 'ajax')) { comp.push('ajax'); bud -= 1.6; } const L = ['hoplite', 'archer', di ? 'cavalier' : 'hoplite', 'myrmidon', 'hoplite', 'myrmidon', di ? 'cavalier' : 'archer', 'char']; let i = 0; while (bud > .6 && comp.length < this.plusGrand(k)) { const t = L[(i++ + (k > 2 ? k : 0)) % L.length]; if (t === 'char' && k < 4) continue; comp.push(t); bud -= t === 'char' ? 1.6 : t === 'cavalier' ? 1.2 : 1; }
    const lib = this.moulins.filter(m => m.camp), deh = this.batis.filter(b => b.camp && !b.trace && b.genre !== 'donjon' && Math.hypot(b.x - BASE.x, b.z - BASE.z) > BASE.r + 4), con = this.batis.filter(b => b.genre === 'aqueduc' || BATIS[b.genre]?.debit && b.pret), de = R(), but = con.length && k > 2 && de < .26 ? con[R() * con.length | 0] : lib.length && de < .42 ? lib[R() * lib.length | 0] : deh.length && de < .68 && k > 1 ? deh[R() * deh.length | 0] : this.donjon, act = this.bats.filter(b => !b.camp).length;
    const ost = comp.slice(0, Math.max(1, this.place_(k) - act)).map((t, i) => { const h = i % 2 && P.length ? P[i % P.length] : null, [x, z] = h ? [h.x + (R() - .5) * 7, h.z - 15] : [((i % 3) - 1) * 7, 190 + (i / 3 | 0) * 6]; return this.lancer(t, x, z, i, but); }); if (this.grande(k)) this.rassembler(ost, but); this.proch = this.repit(k); this.dire('vague', { k, chef: comp.includes('ajax') ? 'Ajax marche avec eux ! ' : '', but: but.genre ? (but === this.donjon ? '' : but.nom) : 'sanctuaire' }); this.son.jouer('tambour');
  },
  lancer(t, x, z, i, but) { const b = this.creer(t, 0, x, z, Math.PI); b.but = but; b.ordre = 'assaut'; b.dec = [((i % 3) - 1) * 9, 0]; b.route = []; return b; },
  /* ----- le récit ----- */
  histoireT(dt) {
    this.t0 += dt; this.sortie_ = 0; this.fleches_d_Apollon(dt); this.traitsDivins(dt); this.foudroyer(dt);
    if (this.acte === 0) { const n = this.batis.filter(b => b.genre === 'hutte').length; const mq = this.manqueRang('chef'); if (n <= 1 && mq && this.hT === undefined && !this.guette_) { this.guette_ = true; this.dire('alerte', 'Les Achéens se regroupent sur la plage.'); this.obj(['Achille boude sous sa tente', 'Les Achéens reviendront quand ton faubourg sera devenu ' + mq + '. Bâtis !'], 0, 0); } if (this.hT === undefined && (n <= 1 && !mq || this.vague >= [10, 9, 8][this.niv])) { this.hT = 12; this.dire('alerte', 'Une clameur monte de la plage : « Achille ! Achille ! »'); this.son.jouer('tambour'); } if (this.hT !== undefined && (this.hT -= dt) <= 0) this.sortirPatrocle(); }
    if (this.acte === 2) { if (this.achT > 0 && (this.achT -= dt) <= 0) this.sortirAchille(); this.escT = (this.escT ?? [60, 48, 38][this.niv]) - dt; if (this.escT <= 0) { this.escT = [80, 62, 48][this.niv]; if (this.bats.filter(b => !b.camp).length < 6) { [['hoplite', 'archer'], ['hoplite', 'myrmidon', 'archer'], ['myrmidon', 'hoplite', 'archer', 'char']][this.niv].forEach((t, i) => this.lancer(t, (i - 1) * 8, 218, i, R() < .5 ? this.donjon : { x: 0, z: 210, camp: 1, genre: 'plage' })); this.dire('alerte', 'Les Achéens se jettent sur tes troupes pour sauver leurs nefs.'); this.son.jouer('tambour'); } } }
  },
  sortirPatrocle() {
    this.acte = 1; this.t0 = 0; this.proch = 9e9; const S = (t, i, d) => this.lancer(t, ((i % 3) - 1) * 8, 186 + d, i, this.donjon); this.hector = S('patrocle', 1, 0); [['hoplite', 'myrmidon', 'archer'], ['myrmidon', 'char', 'hoplite', 'archer'], ['myrmidon', 'char', 'char', 'hoplite', 'myrmidon', 'archer']][this.niv].forEach((t, i) => S(t, i, 8 + (i / 3 | 0) * 7));
    this.dire('recit', ['Patrocle', 'Achille boude sous sa tente. Alors j’ai mis son armure, et je monte son char : que les Troyens croient voir le héros !']); this.dire('camera', [0, 182, 44]); this.son.jouer('cor'); this.obj(['Les armes d’Achille', 'Patrocle mène l’assaut sous l’armure de son ami : arrête-le devant tes murs'], 0, 0);
  },
  apresMortT(b) {
    if (b === this.hector && this.acte === 1) { this.gloire = 100; this.acte = 2; this.t0 = 0; this.or += 300; this.son.jouer('hourra', b.x, b.z); this.dire('recit', ['Hector', 'Ce n’était pas Achille, mais Patrocle. Son armure est à nous. ' + (this.manqueRang('ruse') ? 'Fortifions la ville basse : ses forges nous donneront des torches.' : 'Aux nefs, maintenant : apportez le feu !')]); this.preparerFeu(); }
    if (b.type === 'achille' && !b.camp && this.acte === 2) { this.gloire = 100; this.dire('info', 'Achille est blessé au talon ! Les Achéens tremblent.'); this.son.jouer('hourra', b.x, b.z); }
  },
  // les nefs tirées sur le sable : cinq en flammes, et la guerre est gagnée
  preparerFeu(brulees) { const m = this.manqueRang('ruse'); if (m && !brulees?.length) { this.nefs = null; this.nBr = 0; this.obj(['Prépare le feu', 'Fais de la ville basse ' + m + ' : ses forges te donneront les torches'], 0, 0); } else this.poserNefs(brulees || []); },
  poserNefs(brulees) {
    this.nefs = this.M.nefs.map((m, i) => { const [x, z] = [m.position.x, m.position.z], v = [2200, 3100, 4000][this.niv], b = { genre: 'nef', nom: 'Nef noire', camp: 0, x, z: z - 4, r: 7, pv: v, max: v, h: 6, mesh: m, i }; if (brulees.includes(i)) { this.noircir(b); return b; } this.batis.push(b); return b; }); this.nBr = brulees.length; for (let i = 0; i < 2 + this.niv; i++) { const g = this.creer(i % 2 ? 'archer' : 'hoplite', 0, (i - 1) * 24, 230, Math.PI); g.garnison = true; } this.objNefs();
  },
  objNefs() { this.obj(['Brûle les nefs', 'Mène tes troupes à la plage. Les flèches enflammées consument le bois mieux que le bronze'], this.nBr, 5); },
  noircir(b) { b.mort = true; b.mesh.traverse(e => { if (e.isMesh && e.material?.vertexColors) e.material = matSuie; }); for (const d of [-6, 0, 6]) (this.incendies ??= []).push([b.x, hauteur(b.x, b.z + d) + 1.2, b.z + d]); },
  nefTombe(b) { this.batis = this.batis.filter(q => q !== b); this.noircir(b); this.nBr++; this.gloire = Math.min(100, this.gloire + 25); this.son.jouer('chute', b.x, b.z); this.son.jouer('feu', b.x, b.z); this.fx.boum(b.x, hauteur(b.x, b.z) + 2, b.z, 40, true); this.secousse = Math.max(this.secousse, .5); if (this.nBr >= 5) { this.objNefs(); this.dire('camera', [0, 262, 74]); return this.finir(true); } this.dire('info', this.nBr === 1 ? 'La nef de Protésilas brûle, la première à avoir touché Troie !' : `${this.nBr} nefs en flammes.`); if (this.nBr === 2 && !this.achVu) { this.achVu = 1; this.achT = 6; } this.objNefs(); },
  sortirAchille() { const a = this.lancer('achille', 0, 240, 1, { x: 0, z: 218, camp: 1, genre: 'plage' }); for (let i = 0; i < 1 + this.niv; i++) this.lancer('myrmidon', (i - 1) * 9, 248, i, a.but); this.dire('recit', ['Achille', 'Patrocle est mort. Que m’importent les cadeaux et les rois : je reprends la lance.']); this.dire('camera', [0, 236, 40]); this.son.jouer('criAchille', 0, 240); this.dire('alerte', 'Achille revient au combat !'); },
};
