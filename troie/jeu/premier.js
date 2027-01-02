// Mission I, « Le premier à terre ». Le choix d'Achille, la mort de Protésilas, puis la plage, le camp, l'eau, l'or et la palissade.
// Iliade II, 695 à 710 (Protésilas) et IX, 410 à 416 (les deux destins) ; Apollodore, Épitomé III, 29 à 31 (la prophétie, Cycnos tué d'une pierre) ; Ovide, Métamorphoses XII (Cycnos que le fer n'entame pas) ; Apollodore III, 12, 1 (Idaia, mère de Teucros) ; Strabon XIII (l'or d'Astyra).
import * as THREE from '../lib/three.module.min.js';
import { hauteur, sol, cote, obstacle, couvrir, SOURCES, eauSource, mur, LX, LZ } from './monde.js';
import { Bati, maille, matBati, tente, aspis, ROUGE, BOIS, BOISC, BRONZE } from './bati.js';
import { pans, courbe } from './reseau.js';
import { coque } from './debarquement.js';
import { Armada } from './armada.js';
import { TYPES, MVT, majPassages } from './bataille.js';
import { uni } from './nature.js';
import { eveiller } from './lecons.js';
import { NYMPHES } from './chapitre.js';
import { brume } from './brume.js';
import { AUBE, lent, face, vers } from './plans.js';
import { Demarche, eauProfonde } from './demarche.js';
import { Film } from './film.js';
import { brise } from './brise.js';
import { heure } from './paroles.js';
import { Galene } from './galene.js';
import { TOMBE } from './figures.js';

const S = Math.sin, C = Math.cos, R = Math.random, TAU = Math.PI * 2, mel = (a, b, t) => a + (b - a) * t, borne = (v, a, b) => v < a ? a : v > b ? b : v, doux = t => { t = borne(t, 0, 1); return t * t * (3 - 2 * t); };
// le camp des Troyens, derrière sa palissade, entre la plage et la ville
const CAMP = { x: -18, z: 96, r: 25, n: 18 };
const PLAGE = [-6, 212];

/* ---------- la flotte ---------- */
// neuf nefs touchent le sable côte à côte, entre l'embouchure et la falaise, les deux du milieu sont celles du joueur ; les autres attendent au large
const GREVE = [-14, 14, -42, 42, -70, 70, -98, 98, 126];
function mouiller(j, r) {
  r.armada = new Armada(j, GREVE.map(x => [x, j.nefPosee(x).z])); r.greve = GREVE.slice(2).map(x => { const m = new THREE.Mesh(coque(1), matBati); m.rotation.order = 'YXZ'; m.castShadow = m.receiveShadow = true; m.visible = false; j.sc.add(m); return { m, x, p: j.nefPosee(x) }; });
}
// tirées sur le sable, elles y restent
function tirer(j, r) { for (const n of r.greve) if (!n.la) j.echouer(n); for (const n of r.armada.L) if (n.tete) n.posee = 1; }

/* ---------- la palissade ---------- */
// dur : à l'épée, on y passerait la journée
function palissade(j, r) {
  const { x, z, n } = CAMP, P = Array.from({ length: n + 1 }, (_, i) => { const a = (i + .5) / n * TAU, l = CAMP.r * (1 + .05 * S(a * 3 + 1)); return [x + S(a) * l, z + C(a) * l]; }); P[n] = P[0]; r.pieux = [];
  for (let i = 0; i < n; i++) {
    const F = courbe(P, i, true), [u, v] = F.P(.5), N = F.N(.5), e = (u - x) * N[0] + (v - z) * N[1] > 0 ? 1 : -1, B = new Bati(), a = P[i], b = P[i + 1]; pans.palissade(B, F, e, i * 3 + 1, sol(...a), sol(...b)); const y = sol(...a); B.fut(a[0], y - .8, a[1], .36, .32, 5.0, BOIS, 1, 8, false).fut(a[0], y + 4.2, a[1], .34, .03, .6, BOISC, 1, 8, false); if (i % 2) aspis(B, u + N[0] * e * .45, sol(u, v) + 2.0, v + N[1] * e * .45, Math.atan2(N[0] * e, N[1] * e), .52, ROUGE, 0);
    const m = maille(B), occ = []; j.sc.add(m); j.M.fixer(m); for (let k = 0; k <= 6; k++) { const [p, q] = F.P(k / 6); obstacle(p, q, 1.1, 1); occ.push([p, q, 1.1]); }
    const s = { genre: 'pieux', nom: 'Palissade troyenne', camp: 0, x: u, z: v, r: 3.0, pv: 720, max: 720, h: 3.4, mesh: m, y: sol(u, v), avance: 1, pret: true, file: [], ry: Math.atan2(N[0] * e, N[1] * e), tir: 0, occ, e: 1, sursaut: true, k: i, dur: .05 }; j.batis.push(s); r.pieux.push(s);
  }
  // trois tentes rouges et un feu, à l'abri
  r.tentes = []; for (const [u, v, a, w] of [[-8, -9, .5, 4.6], [8, -10, -.4, 4.2], [12, 3, -1.3, 3.8]]) { const B = new Bati(); tente(B, { w, l: w * 1.5, h: w * .78, c2: ROUGE, n: 6 }); const X = x + u, Z = z + v, m = maille(B, X, hauteur(X, Z) - .05, Z, a); j.sc.add(m); j.M.fixer(m); obstacle(X, Z, w * .72, 1); couvrir(X, Z); r.tentes.push(m); }
}

/* ---------- la tente d'Agamemnon ---------- */
// tant qu'elle n'est pas dressée, on marche à sa place
function plier(j, r) { const { x, z } = j.donjon, R0 = 15; j.donjon.replie = true; r.sousTente = []; for (let v = Math.round(z - R0); v <= z + R0; v++) for (let u = Math.round(x - R0); u <= x + R0; u++) { const k = (v + LZ) * (2 * LX + 1) + u + LX; if (Math.hypot(u - x, v - z) <= R0 && mur[k]) { r.sousTente.push([k, mur[k]]); mur[k] = 0; } } majPassages(x, z, R0); }
function dresser(j, r) { for (const [k, n] of r.sousTente || []) mur[k] += n; r.sousTente = null; const { x, z } = j.donjon; majPassages(x, z, 15); for (const b of j.bats) if (!b.mort && Math.hypot(b.x - x, b.z - z) < 15) { const a = Math.atan2(b.x - x, b.z - z); b.aller(x + S(a) * 21, z + C(a) * 21); } }

/* ---------- ceux de la mission ---------- */
const VIT_C = 3.3, CYCNOS = { nom: 'Cycnos', geo: 'hector', n: 1, cout: 0, cmd: 0, hero: 1, famille: 'hero', pv: 2600, deg: 62, vit: VIT_C, portee: 2.9, cad: 1.15, pique: 1, contre: 1.4, echelle: 2.1 };
// ceux qui tiennent encore la plage : mort ou en fuite vers le camp, on ne compte plus
const tient = b => !b.mort && b.membres.length && !b.deroute && b.centre()[1] > 168;
const LA = (j, L) => L.filter(b => !b.mort && b.membres.length).length, compter = L => L.reduce((s, b) => s + (b.mort ? 0 : b.membres.length), 0);
const pretes = (j, g) => j.batis.filter(b => b.camp && b.genre === g && b.pret).length, pose = (j, g) => j.batis.some(b => b.camp && b.genre === g);
// les nefs déchargent de quoi bâtir la suite, sans jamais dépasser ce qu'il faut
const decharger = (j, o) => { for (const k in o) j[k] = Math.max(j[k], o[k]); };
const offrir = (j, x, z, or) => { j.or += or; j.dire('gain', { x, y: hauteur(x, z) + 4, z, txt: '+' + or, q: 'or', gros: 1 }); };

/* ---------- le prologue ---------- */
const calme = t => .85 + .10 * S(t * .8); // le repos des nymphes, gardé à l'instant où elles regardent devant elles
const MER_ = -1.94; // les Néréides, dans la mer jusqu'aux épaules
// le couchant : le soleil touche la mer, droit derrière elle
const SOIR = { aube: 1, dore: .8, brume: .0011, rayons: .55, air: [[.30, .24, .31], [.84, .41, .17], .0015, 60], clarte: [.60, .42, .5], pose: .84 };
// « Elle sortit de la mer blanche, comme une brume » (Iliade I, 359). La mer se tait, ses sœurs paraissent une à une, puis elle, debout, qui marche vers son fils
export function prologue(j, r) {
  // elle vient du large droit vers lui et s'arrête à cinq pas : elle n'a jamais à pivoter sur place. q : ce qu'il lui reste à marcher
  const z0 = cote(0), sur = [-2.5, z0 - 8.5], dx = -3.5, dz = -19.5, D = Math.hypot(dx, dz), cap = Math.atan2(dx, dz), but = [sur[0] - dx / D * 5.4, sur[1] - dz / D * 5.4], lieu = d => { const q = (z0 + d - but[1]) * D / -dz; return [but[0] - dx / D * q, but[1] - dz / D * q]; }, AU = 27.5, E = lieu(AU), FOND = .95, MONTE = 5.4, reste = d => (z0 + d - but[1]) * D / -dz, qL = reste(AU); // d : combien de mètres au large du rivage
  const A = j.figurant_(TYPES.achille, 'achille', ...sur, cap + Math.PI, 'repos', { ech: 1.92 }), T = j.figurant_({ nom: 'thetis', geo: 'thetis' }, 'thetis', ...E, cap, 'nOnde', { ech: 1.78, teinte: [.30, .62, .86], camp: 1 });
  // les Néréides, filles de Nérée comme elle : on n'en voit que les épaules, la mer fait le reste. Les deux dernières places servent quand elle marche
  const PLACES = { mer: [[-2.3, 36.2], [2.6, 35.6], [-4.6, 39.8], [5.0, 38.2], [.4, 42.1]], marche: [[-4.4, 21.5], [4.9, 19.5], [-8.6, 26], [8.8, 25], [2.6, 30]], soeurs: [[-2.55, 15.5], [-1.3, 17.4], [.15, 16.3], [1.25, 18.1], [2.5, 15.1]] };
  const SOEURS = ['galatee', 'glauce', 'cymodoce', 'doris', 'thalie'].map(g => j.figurant_({ nom: g, geo: g }, g, ...E, Math.PI, 'nAttend', { ech: 1.5, y: -4, mouille: 1 })), ranger = k => SOEURS.forEach((f, i) => { const [x, d] = PLACES[k][i]; f.x = lieu(d)[0] + x; f.z = f.z_ = z0 + d; f.cap = Math.PI + (k === 'soeurs' ? -x * .12 : x * .10); });
  T.regarde = A; A.regarde = T; for (const f of SOEURS) f.regarde = T; ranger('mer');
  const long = innerWidth > innerHeight * 1.9, bulle = long ? .26 : .12; // sur un téléphone couché, la bulle couvre le bas de l'image : on les montre plus haut
  const astre = [-.055, .072, .99], c = j.cine = { t: 0, tp: 0, plan: 'large', fig: [A, T, ...SOEURS], cam: null, dit: 0, flou: .6, sortie: 1, astres: [[-.62, .34, .62], astre], musique: 'thetis', ...SOIR }; c.soleil_ = new THREE.Vector3(...astre).normalize(); j.figurants = c.fig; for (const n of j.navires) { n.m.visible = false; j.M.detacher(n.m); } /* ni nef, ni sa trace dans le sable */ r.armada.cacher(); const autres = j.bats.filter(b => !b.cache); for (const b of autres) b.cache = true; /* on est en Thessalie : Troie et ses gardes n'existent pas encore */ uni.nuit.value = j.nuitVers = .18; uni.dore.value = .8; j.noircir(1);
  TOMBE.uTombe.value = 1; const eau = c.eau = new Galene(j, lieu(20)), N0 = { mer: 0, t: 0 }; j.M.vives.m.visible = false; /* la mer retient son souffle : pas de vague qui se brise devant l'objectif */ let v = 0, goutte = 0;
  // l'image et la musique partent ensemble : on attend que le morceau soit lu et que l'appareil laisse sortir le son. L'orchestre entre à huit secondes : on le prend juste avant
  const son = j.son, AIR = 7.35; let lu = !son?.charger, seuil = 0; c.att = 0; c.musique = 'rien'; if (!lu) { son.charger('thetis').catch(() => { }).finally(() => lu = true); son.ouvrir(); }
  const partir = dt => { c.att += dt; if (!lu && c.att < 9) return false; if (son?.muet || !son?.charger || son.libre || seuil > 1 && c.att - seuil > 1.6) { j.dire('seuil', null); c.musique = 'thetis'; son?.taire?.(.3); son?.musique?.('thetis', .3, AIR); return true; } if (!seuil && c.att > .5) { seuil = 1; j.dire('seuil', () => { seuil = Math.max(1.001, c.att); son.ouvrir(); }); } return false; };
  // sa marche est celle d'une vraie femme. Sous l'eau, là où l'on ne voit pas le fond, la pente est plus raide : elle la monte, et la mer descend le long d'elle
  const pas = new Demarche(T, q => [but[0] - dx / D * q, but[1] - dz / D * q], q => hauteur(but[0] - dx / D * q, but[1] - dz / D * q) - (c.plan === 'large' || c.plan === 'calme' || c.plan === 'surgir' ? FOND * (1 - doux((qL - q) / MONTE)) : 0)), poser = d => pas.poser(reste(d)), profond = () => eauProfonde(-T.y / T.ech);
  // les plans filmés d'avance, avec le vrai visage de Thétis. Un film absent, ou pas encore arrivé : le plan se joue en 3D, comme les autres
  const sortie = new Film('thetis'), parle = new Film('thetis-parle', { puis: 'thetis-attend' }), adieu_ = new Film('thetis-adieu', { puis: 'thetis-adieu-attend' }), FILMS = { surgir: sortie, elle: parle, retour: parle, adieu: adieu_ }, tous = [sortie, parle, adieu_], DIT = .5; // DIT : dans les films, la voix part après une demi-seconde
  (async () => { for (const f of tous) if (await f.charger()) await f.essayer(); })(); // l'un après l'autre : le premier qui sert arrive le premier
  const filmer = k => { if (c.film === sortie && (k === 'gloire' || k === 'marche')) return; c.film?.arreter(); c.film = FILMS[k]?.lancer(0) ? FILMS[k] : null; if (!c.film) for (const h of c.fig) h.cheveux && (h.cheveux.frais = true); }; // « sortie » mène ses propres coupes
  const voir = k => {
    if (c.plan === k || c.fini) return; c.plan = k; c.tp = 0; c.coupe = 1; filmer(k); c.flou = { soeurs: .25, calme: .45, surgir: .5, gloire: .3 }[k] ?? .6; c.clarte = k === 'lui' ? [1.5, .62, .5] : SOIR.clarte; /* lui, il a le soleil en face */ c.rayons = { surgir: .34, gloire: .45, calme: .4 }[k] ?? .3; j.figurants = k === 'lui' || k === 'large' ? c.fig : c.fig.filter(f => f !== A); // sa lance passerait devant l'objectif
    if (k === 'gloire') { ranger('marche'); poser(19.5); } else if (k === 'marche') poser(7.5); else if (!['calme', 'surgir'].includes(k)) { if (k === 'soeurs') { ranger('soeurs'); for (const f of SOEURS) f.regarde = A; } pas.arrivee(); } // dès qu'on la quitte des yeux, elle est arrivée
  };
  const fin = () => { if (c.fini) return; c.fini = 1; j.dire('bulle', null); j.dire('carton', null); j.dire('seuil', null); for (const b of autres) b.cache = false; c.film = null; for (const f of tous) f.fermer(); c.eau = null; eau.fermer(); TOMBE.uTombe.value = 0; j.M.vives.m.visible = true; arrivee(j, r); };
  const rester = ['thetis', 'Reste, et tu vivras vieux, aimé, oublié. Pars, et tu mourras jeune, et l’on dira ton nom tant qu’il y aura des hommes.', { choix: [['rester', 'Rester'], ['partir', 'Partir']], grand: 1 }];
  const choisir = k => {
    if (c.fini) return; if (k === 'partir') return j.parler([['achille', 'Je pars.'], ['thetis', 'Alors écoute encore ta mère. Le premier qui touchera le sable de Troie y mourra. Que ce ne soit pas toi.']], () => { j.noircir(1); c.suite = [[1.1, () => j.carton({ titre: 'Kléos', bas: 'La gloire : ce que l’on dit encore de toi quand tu n’es plus là.', t: 6 })], [7.3, () => j.carton({ mot: 1, titre: 'Des années plus tard, à la table d’un roi, un aède aveugle chante cette histoire. Un inconnu l’écoute, et cache ses yeux sous son manteau.', t: 10.6 })], [17.8, fin]]; c.ts = 0; }, { ligne: i => voir(i ? 'adieu' : 'lui') });
    j.noircir(1); c.ts = 0; c.suite = [[1.0, () => j.carton({ mot: 1, titre: 'Achille vécut vieux.', t: 3 })], [4.0, () => j.carton({ mot: 1, titre: 'Il eut des champs et des enfants.', t: 3.2 })], [7.2, () => j.carton({ mot: 1, titre: 'Personne n’en a rien su.', t: 3.6 })], [10.6, () => { j.noircir(0); voir('retour'); }], [11.6, () => j.parler([rester], choisir)]];
  };
  // le soleil est derrière elle et dessine ses cheveux ; le ciel d'en face, encore clair, prend doucement son visage
  const sur_ = (f, d, k = 1) => ({ c: [.37 * k, .275 * k, .225 * k], cd: [1.15, .56, .20], de: vers(f, d), dos: astre });
  const PLANS = {
    // il attend, seul devant la mer qui brûle
    large: t => { c.net = A; c.lampe = { c: [.12, .09, .08], cd: [.50, .28, .14], de: [.6, .5, -1], dos: astre }; return lent(t, 9, [[4.6, 2.6, z0 - 28.5], [-.4, long ? 4.1 : 4.9, z0 + 12], 36], [[3.6, 2.4, z0 - 25], [-.3, long ? 3.9 : 4.6, z0 + 12], 34.5]); },
    // au ras de l'eau devenue miroir : une tête, puis deux, puis cinq
    calme: t => { c.net = [E[0], .4, z0 + 34.5]; c.lampe = { c: [.32, .23, .19], cd: [1.0, .52, .20], de: [-.5, .5, -1], dos: astre }; return lent(t, 7, [[E[0] - 2.6, .62, z0 + 25.2], [E[0] + .2, .86, z0 + 35], 35], [[E[0] - 1.1, .74, z0 + 25.4], [E[0] + .1, .90, z0 + 35], 33]); },
    // dans l'axe du soleil : son front passe devant l'astre
    surgir: t => { c.net = T; c.lampe = sur_(T, [-.6, .45, 1], .85); return lent(t, 8, [[T.x + .75, .74, T.z - 8.2], [T.x + .12, .86, T.z], 32], [[T.x + .2, 1.10, T.z - 6.6], [T.x + .05, 1.42, T.z], 30]); }, // la caméra recule devant elle, un peu moins vite qu'elle n'avance
    // du rivage : la mer entière, et elle qui vient
    gloire: t => { c.net = T; c.lampe = sur_(T, [-.7, .4, .8], .9); return lent(t, 7, [[T.x * .4 - 1.9, 1.55, z0 + 1.2], [T.x * .6 - .2, 3.1, z0 + 21], 37], [[T.x * .4 - 1.5, 1.75, z0 + .2], [T.x * .6 - .2, 3.0, z0 + 21], 34]); },
    marche: t => { c.net = T; c.lampe = sur_(T, [.8, .45, .7]); const y = T.y + mel(1.75, 1.62, doux(t / 7)) - bulle * .8; return lent(t, 11, [[3.0, 1.9, z0 - 10.8], [T.x, y, T.z], 26], [[2.7, 2.3, z0 - 12.4], [T.x, y, T.z], long ? 28.5 : 27]); }, // il la regarde venir, et s'arrêter devant lui
    // ses sœurs, en croissant, dans l'or qu'elle a laissé sur la mer
    soeurs: t => { const [x] = lieu(16); c.net = [x, .5, z0 + 16.6]; c.lampe = { c: [.46, .34, .28], cd: [1.0, .52, .20], de: [.5, .5, -1], dos: astre }; return lent(t, 14, [[x - 1.9, 1.3, z0 + 7.1], [x - .1, .90 - bulle * 4, z0 + 16.6], 32], [[x - .4, 1.1, z0 + 7.9], [x + .05, .94 - bulle * 4, z0 + 16.6], 31]); },
    // de la couronne au menton, jamais plus d'un sixième de la hauteur de l'image
    elle: t => { c.net = T; c.lampe = sur_(T, [-.75, .45, .7]); return lent(t, 60, face(T, [-3.5, 2.75, 6.7], [0, 2.38 - bulle * .6, 0], long ? 32 : 30), face(T, [-2.8, 2.8, 6.6], [0, 2.46 - bulle * .6, 0], long ? 30.5 : 28.5)); },
    lui: t => { c.net = A; c.lampe = { c: [.60, .36, .20], cd: [.24, .20, .26], de: [-.5, .25, .8], dos: [-astre[0], .4, -1] }; return lent(t, 30, face(A, [-5.35, 2.6, 7.2], [.2, 2.57 - bulle, 0], long ? 33 : 31), face(A, [-4.65, 2.75, 6.5], [.15, 2.67 - bulle, 0], long ? 32 : 30)); },
    adieu: t => { c.net = T; c.lampe = sur_(T, [1, .45, .55]); return lent(t, 40, face(T, [3.45, 3.0, 6.6], [0, 2.46 - bulle, 0], long ? 30 : 28), face(T, [4.0, 3.0, 7.4], [0, 2.34 - bulle, 0], long ? 32 : 30)); },
  }; PLANS.retour = PLANS.elle;
  const CALME = 7.6, LEVE = 13.4, GLOIRE = 21, MARCHE = 27.4, PAROLE = 31.5; poser(AU);
  c.passer = fin; c.pas = dt => {
    if (!c.joue_) { if (partir(dt)) c.joue_ = 1; else dt = 0; } else if (c.t < PAROLE && !son?.muet) { const m = son?.temps?.('thetis'); if (m != null) { const e = m - AIR - c.t; if (Math.abs(e) > .05) dt = Math.max(0, dt + borne(e, -dt * .6, dt * 1.5)); } } // l'image suit la musique, jamais l'inverse
    const t = c.t += dt, s = t - LEVE; c.tp += dt; if (c.film) { const P = j.parole; c.film === sortie ? sortie.caler(t - LEVE) : P?.qui === 'thetis' && c.film.caler(heure(j) - P.t + DIT); } /* le film de la sortie suit la musique ; ceux où elle parle suivent sa voix */ r.tM += dt; if (t > .1 && !c.ouvert) { c.ouvert = 1; j.noircir(0); } c.sortie = c.suite ? 0 : 1 - doux((t - .2) / 3.4); const br = brise(t); for (const f of c.fig) f.brise = br; T.mouille = mel(.30, 1, br.eau); c.mouille = ['large', 'lui'].includes(c.plan) ? 0 : T.mouille; if (c.suite) { c.ts += dt; while (c.suite?.length && c.ts > c.suite[0][0]) { const f = c.suite.shift()[1]; f(); } if (c.fini) return; }
    // la mer se tait quand elles approchent, et se remet à respirer quand sa fille l'a quittée
    eau.agite = t < CALME + 8 ? 1 - .92 * doux((t - 4.5) / 4.5) : .08 + .55 * doux((t - GLOIRE) / 9);
    // la mer la retient, puis la laisse aller : plus l'eau descend, plus son pas s'allonge
    { const y0 = T.y; if (s > -.8 || pas.t >= 0) pas.avancer(dt, pas.t >= 0 ? .86 : mel(.40, .84, doux((s + .8) / 17)), profond()); v = pas.v; T.vy = dt && s > 0 ? borne((T.y - y0) / dt, -1, 1) : 0; }
    // l'eau répond à tout ce qui la touche
    const haut = T.y + 1.72 * T.ech, hors = haut - .12, dedans = T.z > z0 + 1 && hors > -.5, L = []; if (dedans && dt) { const l = hors < .5 ? .28 : hors < 1.3 ? .55 : .42; eau.toucher(T.x, T.z, l, T.vy * .045 * (hors > 0 ? 1 : 1.6) + .004 * S(t * 7.1), Math.max(0, T.vy) * .03); if (v > .1) { const k = v * .0032; eau.toucher(T.x + dx / D * .42, T.z + dz / D * .42, .34, k * (1 + .5 * S(T.phB * TAU * 4)), .010 * v); eau.toucher(T.x - dx / D * .45, T.z - dz / D * .45, .36, -k); } L.push([T.x, T.z, .50, 1]); }
    goutte = s < 0 ? 0 : doux(s / .8) * Math.exp(-Math.max(0, s - 2.5) / 6) * (T.v ? 1 : .5); eau.perles.avancer(dt, T, s < 0 ? -1 : goutte, [dx / D, dz / D], T.y < .02 ? 0 : 1.5 + 9 * Math.exp(-Math.max(0, t - MARCHE) / 5));
    A.phB += dt / 5.4; SOEURS.forEach((f, i) => { const y0 = f.y, u = t - CALME - .5 - [0, .9, 1.6, 2.2, 2.8][i]; f.mouille = 1 - .45 * doux((u - 9 - i) / 16); const n = eau.niveau(f.x, f.z); const va = u < 0 ? 0 : t > GLOIRE ? t < PAROLE ? .25 : 0 : .5 * (1 - doux((u - 1) / 4)); f.pas_ = (f.pas_ ?? i * .37) + dt * Math.max(va, .12) / 2.533; f.va = (f.va ?? 1) + borne((va > .2 ? 1 : 0) - (f.va ?? 1), -dt * .5, dt * .5); f.clA = 'nAttend'; f.clB = 'nOnde'; f.phA = r.tM * .09 * (1 + .07 * i) + i * .23; f.phB = f.pas_; f.mx = f.va; f.z_ -= va * dt * 1.4; f.z = f.z_; f.y = mel(-4.0, MER_, doux(u / 3.2)) + n + .03 * S(r.tM * 1.15 + i * 2.1); if (u > 0 && dt) { const vy = (f.y - y0) / dt; eau.toucher(f.x, f.z, .40, borne(vy, -.4, 1.2) * .045 + .0022 * S(r.tM * 5.6 + i), Math.max(0, vy) * .02); } if (f.y > -2.6) L.push([f.x, f.z, .32, .001]); }); eau.suivre(L); for (const f of c.fig) j.souffler?.(f, dt);
    c.nappe = { d: .0045 * doux((t - 3) / 6), h: .6, x: T.x + .3, z: T.z + 1.6, r: 5.5, k: .68 * doux((t - LEVE + 5) / 6) * (1 - .8 * doux((t - MARCHE) / 6)) }; // elle vient avec elle, et la suit
    if (c.plan === 'large' && t > CALME) voir('calme'); else if (c.plan === 'calme' && t > LEVE) voir('surgir'); else if (c.plan === 'surgir' && t > GLOIRE) voir('gloire'); else if (c.plan === 'gloire' && t > MARCHE) voir('marche'); c.cam = PLANS[c.plan](c.tp); if (c.plan !== 'large') { const l = c.lampe; const e = { lui: 1.2, calme: 1.05, soeurs: 1.05, surgir: 2.6, gloire: 2.3 }[c.plan] || 1.9; l.blanc = e < 1.1 ? .4 : .6; l.c = l.c.map(v => v * e); } /* à contre-jour, un réflecteur devant elle : sa peau garde sa vraie couleur au couchant */ { const f = c.plan === 'lui' || c.plan === 'large' ? A : T; c.ombre = [f.x, f.z, c.plan === 'large' ? 10 : 6.5]; } // l'ombre, toute à celui que l'on regarde
    if (!c.dit && t > PAROLE) { c.dit = 1; j.parler([['thetis', 'Achille, mon fils. Les rois partent pour Troie, et c’est toi qu’ils attendent.'], ['thetis', 'Mes sœurs, les filles de Nérée, m’ont suivie hors de la mer. Je suis déesse, et je connais tes deux destins.', { t: 9 }], rester], choisir, { ligne: i => { if (i) voir(i > 1 ? 'elle' : 'soeurs'); } }); }
  }; c.pas(0); j.dire('cine', true);
}

/* ---------- la flotte arrive ---------- */
const LARGE = 118, ALLURE = 3.7; // ce qu'il leur reste à courir quand la scène s'ouvre, et leur vitesse
function arrivee(j, r) {
  const z0 = j.navires[0].p.z, [N0, N1] = j.navires, A = r.armada, nefs = [N0, N1, ...r.greve], soldats = [], K = j.bats.filter(b => b.camp && !b.civ), c = j.cine = { t: 0, ph: 0, tp: 0, mer: true, fig: [], cam: null, flou: 1, musique: 'thetis', ...AUBE }; uni.nuit.value = j.nuitVers = .92; uni.dore.value = .7; r.tM ||= 0;
  j.figurants = c.fig; for (const n of [N0, N1]) { j.M.detacher(n.m); n.m.visible = false; } A.L[0].seule = A.L[1].seule = 1;
  // Protésilas et les hoplites sur la première nef, Achille et les siens sur la seconde
  const monter = (n, L) => L.forEach(([b, a], i) => { const rang = i >> 1, h = a.T.hero; c.fig.push(j.figurant_(a.T, a.geo || a.T.geo, 0, 0, Math.PI, b.T.famille === 'arc' || h || b.type === 'myrmidon' ? 'repos' : 'lanceRepos', { n, a, place: h ? i ? [.85, 5.7] : [-.7, 6.2] : [(i % 2 ? 1 : -1) * (.55 + .25 * (rang % 2)), 4.9 - rang * .8], but: [a.x, a.z], saut: 1e9, rang: i, ph: 0, ech: h ? 1.92 : a.ech, id: a.id, teinte: a.teinte })); });
  for (const b of K) for (const a of b.membres) soldats.push([b, a]); monter(N0, soldats.filter(([b]) => b.type === 'hoplite')); monter(N1, soldats.filter(([b]) => b.type !== 'hoplite').sort(([a], [b]) => (b.T.hero || 0) - (a.T.hero || 0)));
  const P = j.figurant_(TYPES.patrocle, 'patrocle', 0, 0, Math.PI, 'repos', { n: N0, place: [.6, 6.6], but: [-15.5, 236], par: [], allure: 4.9, epee: 1, saut: 1e9, ph: 0, ech: 1.88 }); c.fig.push(P); c.P = P;
  // l'armée des autres nefs : elle n'est là que pour la scène
  const foule = () => r.greve.forEach((n, q) => { for (let i = 0; i < 22; i++) { const k = (i * 7 + q * 3) % 10, e = k > 6, T = TYPES[e ? 'myrmidon' : 'hoplite'], rang = i >> 1; c.fig.push(j.figurant_(T, T.geo, 0, 0, Math.PI, e ? 'repos' : 'lanceRepos', { n, place: [(i % 2 ? 1 : -1) * (.55 + .25 * (rang % 2)), 6.4 - rang * .82], but: [n.x * 1.04 + (R() - .5) * 24, 200 + R() * 26], par: [], allure: 4.9 + R() * .9, assaut: R() < .6, epee: e, saut: 1e9, rang: i, ph: 0, ech: 1.38 + R() * .09 })); } });
  const passer = n => { c.ph = n; c.tp = 0; }, aborder = () => { for (const n of nefs) { const p = n.p; n.m.geometry = coque(1); n.m.position.set(p.x, p.y, p.z); n.m.rotation.set(p.a, Math.PI + .04 * Math.sign(n.x), 0); n.m.visible = true; } for (const n of A.L) if (n.tete) n.posee = 1; foule(); archers(); };
  c.passer = () => finir(j, r, c);
  const bulle = innerWidth > innerHeight * 1.9 ? .25 : 0, ligne = (L, f, o) => j.parler(L, () => { if (j.cine === c) f(); }, o);
  // les archers troyens attendent, l'arc bandé ; quand un pied touche le sable, tous lâchent. Une flèche monte à douze mètres et met trois secondes à retomber
  const ARCHERS = 54, archers = () => { for (let i = 0; i < ARCHERS; i++) { const k = i % 18, x = -46 + k * 3.5 + R() * .9, z = 203 - (i / 18 | 0) * 2.6 - Math.abs(k - 9) * .25 + R() * .5; c.fig.push(j.figurant_(TYPES.archerTroyen, TYPES.archerTroyen.geo, x, z, Math.atan2(N0.p.x - x, z0 - 27 - z), 'tir', { n: N0, camp: 0, arc_: 1, ph: 3, R: [], phB: .4, ech: 1.38 + R() * .08, lache: R() * .45 })); } };
  const volee = () => { const L = c.fig.filter(f => f.arc_), x0 = N0.p.x, z1 = z0 - 27; for (let i = 0; i < 190; i++) { const a = L[i % L.length], i0 = i < L.length ? a.lache : a.lache + .5 + (i / L.length | 0) * .22, d = i < 7 ? .5 : 2 + 17 * Math.sqrt(R()), w = R() * TAU, x = x0 + S(w) * d * 1.3, z = z1 + C(w) * d * (i < 7 ? 1 : .75), T = 3.0 + R() * .3; if (z > cote(x) + 2) continue; j.fx.fleche([a.x + S(a.cap) * .9, a.y + 2.1, a.z + C(a.cap) * .9], [x, hauteur(x, z) + (i < 7 ? 1.2 + R() * 1.1 : .12), z], T, false, () => { if (R() < .22) j.son.jouer(i < 7 ? 'impact' : 'arc', x, z); if (i >= 7 && R() < .5) j.fx.poussiere(x, hauteur(x, z), z, 0, .4, .35); }, 60); const F = j.fx.fleches.at(-1); F.t = -(i < 7 ? .1 * R() : i0); F.h = 1.3 * T * T; } j.son.jouer('tir', ...PLAGE); };
  const bander = () => { for (const f of c.fig) if (f.arc_) { const u = c.g ? c.t - c.g - f.lache : -1; f.phB = u < 0 ? .46 + .01 * S(c.t * 3 + f.id) : Math.min(.98, .62 + u * .55); } };
  c.pas = dt => {
    const t = c.t += dt, tp = c.tp += dt; r.tM += dt; const T1 = 27, v = t < T1 ? ALLURE : ALLURE * Math.exp(-(t - T1) / 4.9), D = c.ph ? 0 : t < T1 ? LARGE - ALLURE * t : (LARGE - ALLURE * T1) * Math.exp(-(t - T1) / 4.9);
    // de l'heure bleue au plein soleil : le jour se lève avec l'histoire
    uni.nuit.value = j.nuitVers = Math.max(0, uni.nuit.value + ((c.ph ? [0, c.saute === undefined ? .66 : .3, .16, -.03][c.ph] : t < 11 ? .92 : .84) - uni.nuit.value) * Math.min(1, dt * (c.saute === undefined ? .5 : .9)));
    if (!c.ph) [N0, N1].forEach((n, i) => { A.poser(i, r.tM, D, v, n.m); if (R() < dt * 34) for (const s of [-1, 1]) j.fx.goutte(n.m.position.x + s * (.4 + R() * 1.3), .2, n.m.position.z - 11 + R() * 4, s * 2.2, -2.4); });
    if (P.ph !== 4) j.sauterATerre_(c, dt, t); else { const V = c.fig; c.fig = V.filter(f => f !== P); j.sauterATerre_(c, dt, t); c.fig = V; P.mx = Math.min(1, P.mx + dt * 8); P.phB = Math.min(.985, P.phB + dt / 1.3); P.y = hauteur(P.x, P.z); }
    bander(); for (const b of j.bats) if (!b.camp && !b.haut) for (const a of b.membres) { a.phB += dt / 5; j.souffler?.(a, dt); }
    if (c.ph === 0) { // le large, d'une falaise ; puis ce que voient les Troyens ; puis entre les deux nefs de tête, au ras de l'eau
      c.cam = t < 11 ? lent(t, 11, [[206, 36, 226], [-60, 2, 330], 38], [[190, 33, 238], [-64, 4, 332], 37]) : t < 20 ? lent(t - 11, 9, [[-30, 21, 150], [14, 5, 330], 30], [[-22, 23, 150], [14, 6, 330], 29]) : lent(t - 20, 9, [[4, 3.0, 284], [-26, 8.0, 334], 40], [[1.5, 4.4, 281], [-26, 8.6, 331], 40]);
      c.net = t < 11 ? [-20, 2, 330] : t < 20 ? [0, 2, 300] : [-14, 4, z0 + D]; c.flou = t < 20 ? .7 : 1;
      if (!c.a && t > .3) { c.a = 1; j.noircir(0); } if (!c.b && t > 1.8) { c.b = 1; j.carton({ haut: 'Mission I', titre: 'Le premier à terre', bas: 'Plage de Troie, au lever du jour', t: 6.4 }); j.son.jouer('cor'); }
      if (!c.d && t > 9.4) { c.d = 1; ligne([['demodocos', 'Écoutez. C’est le jour où toute la Grèce est entrée dans la mer : plus de mille nefs, et Troie qui les regardait venir.'], ['demodocos', 'Un oracle courait d’un pont à l’autre. Le premier qui toucherait ce sable y mourrait.']], () => { passer(1); aborder(); j.secousse = .3; j.son.jouer('chute', N0.p.x, z0); for (const n of nefs) j.fx.gerbe(n.p.x, n.p.z - 9, 1.1); }); }
    } else if (c.ph === 1) { // les nefs ont touché, et personne ne saute
      const s = c.saute !== undefined ? t - c.saute : -1, g = c.g ? t - c.g : -9; c.cam = g > 1.75 ? lent(g - 1.75, 5, [[15, 5.2, z0 - 42], [-15, 6.6, z0 - 25], 30], [[13.6, 5.2, z0 - 41], [-15, 6.2, z0 - 26.5], 30]) : g > -.25 ? lent(g + .25, 3, [[30, 6.6, z0 - 94], [-14, 9.5, z0 - 50], 34], [[28.6, 7.0, z0 - 94], [-14, 11, z0 - 50], 34]) : s < 0 ? lent(tp, 11, [[78, 15, z0 - 62], [-22, 3, z0 - 2], 32], [[68, 13.4, z0 - 62], [-26, 3, z0 - 3], 31]) : lent(s, 7, [[13, 2.8, z0 - 10.5], [-15, 4.9, z0 - 8.6], 33], [[12.4, 2.8, z0 - 11.8], [-15, 4.3, z0 - 13.2], 33]); c.net = s < 0 ? [0, 3, z0 - 8] : g > -.25 && g <= 1.75 ? [-10, 14, z0 - 46] : [P.x, P.y + 1.6, P.z]; c.flou = s < 0 || g > -.25 ? .8 : 1; if (g > -.25 && c.plan !== (g > 1.75 ? 2 : 1)) { c.plan = g > 1.75 ? 2 : 1; c.fondu = .25; }
      if (!c.e) { c.e = 1; ligne([['demodocos', 'Les nefs touchèrent terre, et personne ne sauta.'], ['protesilas', 'Puisqu’il en faut un, ce sera moi.']], () => { c.saute = c.t; P.saut = c.t + 1.0; }); }
      if (P.ph === 2 && !c.g) c.g = t + 1.5; if (c.g && t > c.g && !c.vol) { c.vol = 1; volee(); } if (P.ph === 3 && c.vol) { if (t - c.g > 3.15) { P.ph = 4; P.v = 0; j.geste_F(P, 'mortA'); j.son.jouer('corps', P.x, P.z); j.fx.poussiere(P.x, P.y, P.z, 0, 0, 1.2); c.tombe = c.t; } } if (P.ph === 4 && t - c.tombe > 2.4) { c.fondu = undefined; passer(2); }
    } else if (c.ph === 2) { const A_ = c.proue !== undefined && c.fig.find(f => f.n === N1 && f.T.hero); c.cam = A_ ? lent(t - c.proue, 14, face(A_, [5.2, 3.0, 8.0], [.5, 2.1 - bulle, -.6], 30 + bulle * 12), face(A_, [6.0, 2.4, 7.3], [.5, 2.05 - bulle, -.6], 30 + bulle * 12)) : lent(tp, 14, [[9, 26, z0 - 74], [-15, .5, z0 - 26], 30], [[4, 31, z0 - 75], [-15, .5, z0 - 26], 30]); c.net = A_ || P; c.flou = .8; c.lampe = A_ && { c: [.34, .24, .16], cd: [.34, .24, .16], de: vers(A_, [2.8, 2, 8]), dos: vers(A_, [-.6, .5, -1]) }; // quand Ulysse et Achille parlent, on les voit, côte à côte à la proue
      if (!c.h && tp > 1.8) { c.h = 1; ligne([['demodocos', 'Il laissait une maison à moitié bâtie. Il a eu le temps d’un seul pas, et c’est de ce pas que l’on parle encore.'], ['ulysse', 'Il connaissait l’oracle, et il a sauté.'], ['achille', 'Myrmidons ! Il nous a ouvert la plage. À terre !']], () => { passer(3); c.fig = j.figurants = c.fig.filter(f => !f.arc_); j.son.jouer('criAchille', N1.p.x, z0); j.son.jouer('cor'); for (const f of c.fig) if (f !== P) { f.saut = c.t + (f.T.hero ? .1 : .1 + f.rang * .13 + R() * .2);
        // quand l'image revient, les premiers courent déjà sur le sable
        if (f.a || f.rang > 13) continue; const u = .03 + R() * .55, x0 = f.n.p.x + (R() - .5) * 3, z1 = f.n.p.z - 11; f.saut = 0; f.ph = 3; f.choc = 1; f.R = [f.but]; f.x = mel(x0, f.but[0], u); f.z = mel(z1, f.but[1], u); f.y = hauteur(f.x, f.z); f.cap = Math.atan2(f.but[0] - f.x, f.but[1] - f.z); f.v = f.allure; f.phB = R(); } }, { ligne: i => { if (i === 1) { c.proue = c.t; c.coupe = 1; } } }); } }
    else { // toute l'armée à terre
      c.lampe = null; c.cam = lent(tp, 13, [[82, 16, z0 - 77], [-26, 2, z0 - 9], 36], [[69, 21.5, z0 - 88], [-23, 1, z0 - 11], 38]); c.net = [8, 2, z0 - 28]; c.flou = .7; if (!c.voix && tp > 1.6) { c.voix = 1; j.son.jouer('hourra', 0, z0); } if (!c.noir && tp > 10.8) { c.noir = 1; j.noircir(1); } if (tp > 12.5) finir(j, r, c);
    }
    A.maj(r.tM, D, c.ph ? 0 : v, c.cam, dt);
  }; c.pas(0); j.dire('cine', true);
}
// la scène finie, ceux qui ont sauté sont ceux que l'on mène
function finir(j, r, c) {
  if (c.fini) return; c.fini = 1; j.dire('bulle', null); j.dire('carton', null); j.noircir(0); j.nuitVers = 0; j.cine = null; const P = c.P; if (P.ph !== 4) Object.assign(P, { ph: 4, x: -13.2, z: 263, cap: Math.PI, clA: 'mortA', clB: 'mortA', phB: .985, mx: 1 }); P.y = hauteur(P.x, P.z); P.v = 0; j.figurants = r.acteurs = [P];
  for (const n of j.navires) { n.m.geometry = coque(1); n.m.visible = true; j.M.detacher(n.m); j.echouer(n); } tirer(j, r); for (const f of c.fig) if (f.a) { if (f.ph === 3) { f.a.x = f.x; f.a.z = f.z; } else { f.a.x = f.n.x * 1.35 + (R() - .5) * 4; f.a.z = cote(f.a.x) - 5 - R() * 5; } f.a.cap = f.cap; } for (const f of j.fx.fleches) f.reste = Math.min(f.reste, f.t - f.T + R() * 6);
  for (const b of j.bats) if (b.camp && !b.civ) { b.cache = false; for (const a of b.membres) a.y = hauteur(a.x, a.z); } j.enMer = false; j.dire('cine', false); j.dire('camera', [0, 232, 62]); j.etape_(0);
}
// les habitants descendent à leur tour, et la tente se dresse
function peupler(j, r) {
  let i = 0; for (const b of j.bats) if (b.camp && b.civ && b.cache) { const a = b.membres[0], [x, z] = [b.x, b.z]; b.cache = false; a.x = b.x = -14 + (i % 3 - 1) * 1.6; a.z = b.z = cote(-14) - 8 - (i / 3 | 0) * 1.5; a.y = hauteur(a.x, a.z); i++; if (!b.spec) b.aller(x, z); } j.auTravail(); dresser(j, r); r.tente = 0; j.son.jouer('hourra', 0, 240);
}

/* ---------- la nymphe du Scamandre ---------- */
// jusqu'où l'eau monte sur une baigneuse, en mètres depuis ses pieds, selon ce qu'elle fait
const BAIN = { nEau: 1.27, nCoiffe: 1.34 };
const QUIZ = [
  ['Qui a touché le sable de Troie le premier ?', [['a', 'Protésilas'], ['b', 'Achille'], ['c', 'Ulysse']], 'Protésilas, roi de Phylacé. Sa maison n’avait pas encore de toit.'],
  ['Quelle déesse est la mère d’Achille ?', [['b', 'Héra'], ['a', 'Thétis'], ['c', 'Aphrodite']], 'Thétis, fille du vieux Nérée. Elle vit au fond de la mer, avec ses sœurs les Néréides.'],
  ['Que promettait-elle à son fils, s’il restait ?', [['b', 'Un trône à Troie'], ['c', 'L’amitié de Zeus'], ['a', 'Une longue vie, sans gloire']], 'Une longue vie, et l’oubli. Il a choisi l’autre destin : le kléos.'],
];
function nymphe(j, r, s) {
  const [x, z] = s, eau = eauSource(s), V = j.degager_(x, eau, z, 29, 9.5, -.5, .8), cap = Math.atan2(V[0] - x, V[2] - z), lieu = (w, d) => [x + S(cap + w) * d, z + C(cap + w) * d], belle = (geo, [u, v], cl, t, ech, y) => j.figurant_({ nom: geo, geo }, geo, u, v, cap, cl, { ech, teinte: t, y });
  // on ne se baigne pas habillée : deux d'entre elles sont dans l'eau jusqu'aux épaules, leur robe jetée sur un rocher ; les autres sont au sec, sur la rive
  const sec = (geo, p, cl, t, ech) => belle(geo, p, cl, t, ech, hauteur(...p)), I = sec('idaia', lieu(-.36, 5.5), 'nRepos', [.36, .58, .30], 1.66), B = belle('ondine', lieu(1.15, 2.7), 'nEau', [.30, .62, .74], 1.5, eau - BAIN.nEau * 1.5), N = belle('baigneuse', lieu(.25, 1.5), 'nCoiffe', [.24, .34, .66], 1.5, eau - BAIN.nCoiffe * 1.5), D = sec('oreade', lieu(.85, 6.6), 'nDanse', [.60, .25, .38], 1.54), E = sec('robe', lieu(.70, 5.0), 'nRepos', [.34, .44, .47], 1.5), DUREE = { nRepos: 4.7, nEau: 4.2, nCoiffe: 5.6, nDanse: 10.2 }; E.fixe = 1; E.phB = 0;
  const c = j.cine = { t: 0, tp: 0, plan: 'large', flou: .8, fig: NYMPHES ? [I, B, N, D, E] : [], cam: null, net: I }, W = [V[0] + C(cap) * 3.5, V[1] - 2.4, V[2] - S(cap) * 3.5].map((n, i) => mel(n, [x, eau, z][i], i === 1 ? 0 : .08)); j.figurants = c.fig; r.acteurs = []; j.dire('bulle', null); brume.devoiler(x, z, 58); j.son.jouer('pret', x, z); let n = 0, i = 0; // la brume s'ouvre sur la source
  // les biches qui broutent devant l'objectif vont brouter au bord de l'image, et s'y tiennent
  { const dx = V[0] - x, dz = V[2] - z, D = Math.hypot(dx, dz); for (const b of j.betes) { const u = b.x - x, v = b.z - z, k = (u * dx + v * dz) / D / D, o = (u * dz - v * dx) / D; if (b.etat === 'mort' || k < -.3 || k > 1.3 || Math.abs(o) > 13) continue; if (k > .05 && Math.abs(o) < 9) { const e = (o < 0 ? -1 : 1) * (9 + R() * 3) - o; b.x += dz / D * e; b.z -= dx / D * e; b.y = hauteur(b.x, b.z); } b.etat = 'broute'; b.but = null; b.t = 90; b.v = 0; } }
  const finir = () => { if (c.fini) return; c.fini = 1; for (const b of garde) b.cache = false; j.dire('bulle', null); j.justes = n; j.cine = null; j.figurants = []; j.dire('cine', false); j.dire('camera', [x, z + 5, 46]); if (n) { const or = 60 + n * 60; offrir(j, x, z, or); j.dire('info', `${n} bonne${n > 1 ? 's' : ''} réponse${n > 1 ? 's' : ''} : ${or} d’or, et ton Kléos grandit.`); } j.son.jouer(n ? 'hourra' : 'pret', x, z); };
  const adieu = () => j.parler([['idaia', n === 3 ? 'Tu sais écouter. Peu d’hommes le savent. L’eau est à toi, et cet or aussi.' : n ? 'Tu retiendras le reste. L’eau est à toi, et un peu d’or pour ta peine.' : 'Écoute mieux ce que l’on te raconte. L’eau est à toi quand même : elle n’appartient à personne.']], () => { c.part = c.t; for (const f of [N, B]) j.fx.gerbe(f.x, f.z, .5); });
  // les plans : la clairière, les baigneuses, celle qui danse, puis Idaia de face et de profil. Une lumière de sous-bois prend les visages, le soleil borde les cheveux
  const long = innerWidth > innerHeight * 1.9, bulle = long ? .24 : .10, oeil = (f, d, h, a, e) => j.degager_(f.x, f.y, f.z, d, h, cap + a, e), M = { x: (B.x + N.x) / 2, y: eau, z: (B.z + N.z) / 2 }, glisse = (P, q, l) => { const a = P[0] - q.x, b = P[2] - q.z, d = Math.hypot(a, b); return [P[0] + b / d * l, P[1], P[2] - a / d * l]; };
  const OEIL = { eau: oeil(M, 8, 1.6, .25, .7), danse: oeil(D, 7.4, 2.2, .35, .6), elle: oeil(I, 4.6, 2.5, .5, .35), profil: oeil(I, 4.2, 2.5, -.55, .35) }, jour = (f, w) => { const a = cap + w; return { c: [.26, .20, .15], cd: [.46, .38, .24], de: [S(a), .6, C(a)], dos: [-S(a), .7, -C(a)] }; };
  const approche = (P, q, h, T, f0, f1, k = .86) => t => lent(t, T, [P, [q.x, q.y + h - bulle, q.z], f0], [glisse([mel(q.x, P[0], k), P[1], mel(q.z, P[2], k)], q, 1.1), [q.x, q.y + h - bulle, q.z], f1]);
  const VUES = { large: t => lent(t, 16, [V, [x, eau + 1.2, z], 31], [W, [x, eau + 1.2, z], 28]), eau: approche(OEIL.eau, M, .55, 14, 32, 30), danse: approche(OEIL.danse, D, 1.45, 14, 32, 31), elle: approche(OEIL.elle, I, 2.32, 40, long ? 35 : 31, long ? 33 : 29), profil: approche(OEIL.profil, I, 2.34, 40, long ? 36 : 32, long ? 34 : 30) };
  const garde = j.bats.filter(b => b.camp && !b.cache && !b.mort && b.membres.length && Math.hypot(b.centre()[0] - x, b.centre()[1] - z) < 30), voir = k => { if (c.fini || c.plan === k) return; c.plan = k; c.tp = 0; c.coupe = 1; for (const b of garde) b.cache = k !== 'large'; /* un bouclier au bord de l'image gâcherait le plan */ const P = OEIL[k]; if (k === 'elle' || k === 'profil') I.cap = Math.atan2(P[0] - I.x, P[2] - I.z) + (k === 'elle' ? -.28 : .28); }; // elle parle de trois quarts, tournée vers ceux qui l'écoutent
  const poser = () => { const q = QUIZ[i]; if (c.fini) return; if (!q) { voir('large'); return adieu(); } let ok = false; voir(i % 2 ? 'profil' : 'elle'); j.parler([['idaia', q[0], { choix: q[1], bonne: 'a', rep: v => { ok = v; if (v) n++; } }]], () => { voir(['eau', 'danse', 'profil'][i]); j.parler([['idaia', (ok ? 'Oui. ' : 'Non. ') + q[2]]], () => { i++; poser(); }); }); };
  const dire = () => { voir('elle'); j.parler([['idaia', 'Des hommes, jusque dans mes bois. Je suis Idaia, nymphe de l’Ida, et cette eau court vers le Scamandre, le père de mon fils.'], ['idaia', 'Réponds à trois questions. Qui sait répondre a su écouter, et je donne à ceux qui écoutent.']], poser); };
  c.passer = finir; c.pas = dt => {
    const t = c.t += dt; c.tp += dt; r.tM += dt; for (const f of c.fig) if (!f.fixe) { if (f === I) f.phB = calme(t); else f.phB += dt / DUREE[f.clB]; if (f !== B && f !== N) j.souffler?.(f, dt); } if (R() < dt * 5) j.fx.un(x + (R() - .5) * 8, eau + R() * 2, z + (R() - .5) * 8, (R() - .5) * .3, .3 + R() * .3, (R() - .5) * .3, 1.8 + R(), 0, .045, .01, .70, .95, .62, .7);
    if (!c.dit) { if (t > 12.6) { c.dit = 1; dire(); } else if (t > 8.8) voir('danse'); else if (t > 3.8) voir('eau'); }
    c.cam = VUES[c.plan](c.tp); c.net = c.plan === 'eau' ? [M.x, eau + .7, M.z] : c.plan === 'danse' ? D : c.plan === 'large' ? [mel(I.x, x, .35), eau + 1.2, mel(I.z, z, .35)] : I; c.lampe = jour(I, c.plan === 'profil' ? -.9 : .9);
    // l'adieu : les baigneuses plongent
    if (c.part !== undefined) { for (const f of [N, B]) f.y -= dt * 1.5; if (t - c.part > 1.5) finir(); }
  }; c.pas(0); j.dire('cine', true);
}

/* ---------- Cycnos ---------- */
// le fer glisse sur lui ; une pierre l'assomme, et alors Achille peut l'étrangler
function charmer(j, r, b) {
  b.membres[0].teinte = [.93, .95, 1]; r.max = b.membres[0].T.pv; b.sonner = (a, t = 16, mot = 'La pierre l’a sonné. Achille, maintenant !') => { if (r.guide === 1) t = (+t || 16) * 2; /* le temps de choisir Achille, pour qui apprend */ b.sonne = Math.max(b.sonne || 0, +t || 16); r.corps = 0; if (!(j.t - r.sonneD < 20)) { r.sonneD = j.t; j.dire('info', mot); } };
  b.charme = (a, d, src) => { if (a.parQui === 'roc' || !src) { b.sonner(); return Math.min(d * 1.2, r.max * .42); } if (src.T?.geo === 'achille') { // Ovide : poussé à reculons, il bute sur une pierre, et Achille lui serre la gorge
      if (!(b.sonne > 0) && (r.corps = (r.corps || 0) + 1) > 15) b.sonner(a, 7, 'Il recule, et son talon heurte une pierre. Achille, à la gorge !'); return d * (b.sonne > 0 ? .9 : .16); } if (R() < .3) j.son.jouer('pierre', a.x, a.z); return d * (b.sonne > 0 ? .12 : .02); };
}

/* ---------- Ulysse ---------- */
// celui qui parle est là : il débarque avec Achille, se bat, et marche devant quand il conseille. Blessé, il revient sous peu
const camper = (j, r, b) => { r.ulysse = b; b.role_ = 'ulysse'; return b; };
const revenir = (j, r) => { const { x, z } = j.donjon, b = camper(j, r, j.creer('ulysse', 1, x + 14, z - 17, Math.PI)); r.ulT = 0; return b; };
// il prend les devants, si le joueur ne l'emploie pas ailleurs
const envoyer = (r, x, z) => { const b = r.ulysse; if (b && !b.mort && b.membres.length && b.ordre !== 'attaquer' && !b.cible) b.aller(x, z); };
// il parle : on le montre, sauf si l'on se bat sous les yeux du joueur
const conseil = (j, r, txt, d = 42) => { const b = r.ulysse && !r.ulysse.mort && r.ulysse.membres.length ? r.ulysse : revenir(j, r), [x, z] = b.centre(); if (d && !j.bats.some(q => !q.camp && !q.mort && !q.cache && q.membres.length && Math.hypot(q.centre()[0] - x, q.centre()[1] - z) < 30)) j.dire('camera', [x, z - 2, d]); j.dire('ping', [x, z]); r.ping = 9; j.parler([['ulysse', txt]]); };

// celui qui apprend ne perd pas sa partie à la première attaque : sa tente tient mieux, et une nef arrive quand elle est en danger
const soldats = j => j.bats.reduce((n, b) => n + (b.camp && !b.civ && !b.mort && !b.cache ? b.membres.length : 0), 0);
const renfort = (j, L, txt) => { L.forEach((t, i) => { const x = (i - (L.length - 1) / 2) * 17, b = j.creer(t, 1, x, cote(x) - 7, Math.PI); b.aller(x * 1.1, 222); }); j.son.jouer('cor'); j.dire('info', txt); };
const secourir = (j, r) => { const D = j.donjon; if (r.guide !== 1 || r.k < 1 || !D || D.mort) return; D.dur = .5; if (D.pv < D.max * .6 && j.t > (r.secours || 0)) { r.secours = j.t + 75; D.pv = Math.max(D.pv, D.max * .5); renfort(j, ['hoplite', 'archer', 'hoplite'], 'Ta tente est attaquée : une nef accourt à ton aide.'); } };

/* ---------- la mission ---------- */
export const PREMIER = {
  titre: 'Le premier à terre', vue: [CAMP.x, CAMP.z + 16, 62], voix: ['thetis', 'achille', 'demodocos', 'protesilas', 'ulysse', 'idaia', 'cycnos', 'athena'],
  victoire: ['La plage est à toi', 'Cycnos est tombé sous la pierre, et les siens ont fui vers Troie. Ce soir, autour des feux, on dit ton nom pour la première fois.'], defaite: ['Les nefs brûlent', 'Ta tente est prise. Protésilas est mort pour cette plage : reviens la prendre.'],
  preparer(j, r, garde) {
    TYPES.cycnos ??= CYCNOS; MVT.cycnos ??= MVT.menelas; r.tM = 0; mouiller(j, r); if (garde) tirer(j, r); palissade(j, r); r.sortie = []; j.dons = { ...j.dons, batir: (j.dons.batir || 1) * 1.6 }; j.dire('voix', this.voix); if (garde) return; const D = j.donjon.mesh; j.creer('myrmidon', 1, 2, 240, Math.PI).cache = true; camper(j, r, j.creer('ulysse', 1, 8, 240, Math.PI)).cache = true; j.M.detacher(D); D.visible = false; plier(j, r); decharger(j, { bois: 520, pierre: 420, nour: 420 });
    // la source, l'or et la plage sont à portée de marche ; le filon le plus proche montre un quartz blanc
    const g = [...j.gites].sort((a, b) => Math.hypot(a.x - 128, a.z - 211) - Math.hypot(b.x - 128, b.z - 211))[0]; Object.assign(g, { k: 'quartz', or: 900, max: 900, prof: 9, nom: 0, vu: 0, pris: 0 }); r.or = g; j.montrerRoche();
    const d = j.niv; r.plage = [j.poster_('dardanien', -14, 196), j.poster_('dardanien', 10, 192), j.poster_('archerTroyen', -2, 183)]; if (d > 1) r.plage.push(j.poster_('garde', 26, 190)); r.plN = compter(r.plage); for (const b of r.plage) b.fige = b.paix = true; // ils attendent qu'Athéna ait parlé
    r.garde = [j.poster_('garde', CAMP.x - 6, CAMP.z + 9), j.poster_('archerTroyen', CAMP.x + 5, CAMP.z + 8), j.poster_('dardanien', CAMP.x, CAMP.z)]; if (d) r.garde.push(j.poster_('garde', CAMP.x + 8, CAMP.z - 1)); if (d > 1) r.garde.push(j.poster_('archerTroyen', CAMP.x - 9, CAMP.z)); for (const b of r.garde) b.role_ = 'garde';
  },
  // la mémoire : l'état de chaque pan de la palissade ; les troupes portent leur rôle
  photo: (j, r) => ({ pieux: r.pieux.map(b => b.mort ? 0 : Math.round(b.pv)) }),
  reprendre(j, r, o) {
    const g = j.gites.filter(g => g.k === 'quartz').sort((a, b) => Math.hypot(a.x - 128, a.z - 211) - Math.hypot(b.x - 128, b.z - 211))[0]; r.or = g || { x: 128, z: 211 }; r.plage = []; r.garde = j.bats.filter(b => b.role_ === 'garde'); r.acteurs = [];
    r.pieux.forEach((b, i) => { const pv = o.pieux?.[i]; if (pv) { b.pv = pv; return; } b.mort = true; b.pv = 0; for (const q of b.occ) obstacle(...q, -1); j.M.detacher(b.mesh); b.mesh.visible = false; }); j.batis = j.batis.filter(b => !b.mort); majPassages(); const u = j.bats.find(b => b.camp && b.type === 'ulysse' && !b.mort); if (u) camper(j, r, u); else r.ulT = 4; const c = j.bats.find(b => b.role_ === 'cycnos'); if (c) { r.cycnos = c; charmer(j, r, c); }
  },
  ouvrir(j, r) { prologue(j, r); },
  pas(j, r, dt) { // la houle, la tente qui monte
    secourir(j, r);
    r.tM += dt; if (r.ulT > 0 && (r.ulT -= dt) <= 0 && !j.cine) { revenir(j, r); j.dire('info', 'Ulysse est de retour au camp.'); } if (r.k >= 0 && (j.son.oreille?.[1] ?? 0) > 150) r.armada.maj(r.tM, 0, 0, null, dt); const D = j.donjon.mesh; if (r.tente !== undefined && r.tente < 1) { r.tente = Math.min(1, r.tente + dt / 3); D.visible = true; D.scale.y = Math.max(.02, doux(r.tente)); if (R() < dt * 30) j.fx.poussiere(D.position.x + (R() - .5) * 20, hauteur(D.position.x, D.position.z) + .3, D.position.z + (R() - .5) * 14, 0, 0, 1.3); if (r.tente >= 1) { j.M.fixer(D); j.donjon.replie = false; } }
  },
  mort(j, r, b) { if (b === r.ulysse) { r.ulysse = null; r.ulT = 35; j.dire('alerte', 'Ulysse est blessé. On le soigne sous la tente, il reviendra.'); } if (b === r.cycnos) { j.parler([['demodocos', 'Cycnos tomba, et les autres coururent jusqu’aux murs de Troie. Ce soir-là, sur la plage, on disait déjà un nom.']], () => j.finir(true)); } },
  etapes: [
    { titre: 'Prends la plage', texte: 'Glisse le doigt d’une troupe jusque sur les Troyens : elle charge. Touche le sol pour la relâcher.', p: (j, r) => 1 - compter(r.plage.filter(tient)) / r.plN, vers: (j, r) => r.guide === 1 ? null : r.plage.find(tient)?.centre(), fait: (j, r) => !r.plage.some(tient),
      // on peut se laisser guider, ou jouer tout de suite. Achille est le seul à voir Athéna (Iliade I, 198)
      debut: (j, r) => { j.parler([['athena', 'Je suis Athéna. Achille est le seul à me voir, et maintenant, toi aussi. Veux-tu que je te guide, pas à pas ?', { choix: [['oui', 'Oui, guide-moi'], ['non', 'Je sais déjà jouer']] }]], v => { r.guide = v === 'non' ? 0 : 1; if (r.guide) j.parler([['athena', 'Alors, prenons notre temps. Les Troyens sont là-bas, et ils ne bougeront pas avant que nous ayons fini.']]); }); },
      pas: (j, r) => { if (r.guide === 0) eveiller(r.plage); else for (const b of r.plage) if (b.paix && j.bats.some(q => q.camp && !q.civ && (q.cible === b || q.puis === b && Math.hypot(q.x - b.x, q.z - b.z) < 26))) eveiller([b]); }, // attaqués, ils se défendent
      fin(j, r) { // on ne les poursuit pas jusque sous leurs pieux : ceux qui fuient rentrent au camp, les nôtres reviennent sur la plage
      for (const b of r.plage) if (!b.mort && b.membres.length) { b.ordre = 'garder'; b.cible = null; b.poste = [CAMP.x + (R() - .5) * 14, CAMP.z + (R() - .5) * 10]; b.garnison = true; b.aller(...b.poste); r.garde.push(b); b.role_ = 'garde'; } let i = 0; for (const b of j.bats) if (b.camp && !b.civ && !b.mort && b.centre()[1] < 196) { const k = i++; b.aller(-24 + (k % 4) * 16, 208 - (k / 4 | 0) * 9); } peupler(j, r); } },
    { titre: 'Bâtis le camp', texte: j => 'Touche « Bâtir », puis « Cité » : deux pâtés de maisons. Ensuite « Récolte » : une mine contre la falaise, pour la pierre.', debut: (j, r) => conseil(j, r, 'La plage est à nous. Maintenant, il faut y vivre : des toits, et de la pierre.'), p: j => (Math.min(2, pretes(j, 'maison')) + Math.min(1, pretes(j, 'mine'))) / 3, vers: j => j.devant(22), fait: j => pretes(j, 'maison') > 1 && pretes(j, 'mine') > 0, fin(j, r) { if (r.guide) return; /* Athéna apprend d'abord à mener Achille */ r.sortie = j.sortie_R(['dardanien', 'archerTroyen'], -30, 44); j.dire('alerte', 'Des Dardaniens descendent vers le camp.'); j.son.jouer('tambour'); } },
    { titre: 'Trouve la source', texte: j => { const v = j.versSource(), t = j.recit.t; return t < 50 || !v ? 'Le Scamandre a une source dans les bois, à l’est. Envoie une troupe en éclaireur : on entend l’eau avant de la voir.' : `L’eau chante ${v.vent} du camp. Suis le ruisseau si tu en croises un.`; }, debut: (j, r) => conseil(j, r, 'Nos outres sont vides. Il y a de l’eau dans ces bois, à l’est. Et là où il y a de l’eau, il y a des nymphes.'), vers: j => j.recit.t > 110 && !j.recit.guide ? SOURCES[0] : null, fait: (j, r) => !!j.sourceProche() && (!r.guide || !!r.pret), /* Athéna finit d'abord sa leçon */ fin: (j, r) => nymphe(j, r, j.sourceProche()) },
    { titre: 'Amène l’eau', texte: j => !(j.debitEau > 0 || pose(j, 'captage')) ? '« Bâtir », puis « Eau » : pose une prise d’eau contre le bassin de la nymphe.' : !pose(j, 'citerne') ? '« Eau », puis « Citerne » : bâtis-la au cœur du camp.' : '« Bâtir », puis « Outils » : prends l’aqueduc, touche « Proposer », puis « Bâtir ». Il ira seul de la source à la citerne.', debut(j, r) { envoyer(r, r.or.x - 9, r.or.z - 5); /* il part reconnaître la falaise */ decharger(j, { pierre: 330, bois: 260 }); const x = -14; for (let i = 0; i < 5; i++) j.auto(j.creer('villageois', 1, x + (i % 3 - 1) * 1.6, cote(x) - 8 - (i / 3 | 0) * 1.5, Math.PI)); j.dire('info', 'Une nef a débarqué cinq bâtisseurs de plus.'); }, p: j => ((pose(j, 'captage') ? 1 : 0) + (pose(j, 'citerne') ? 1 : 0)) / 3, vers: j => !pose(j, 'captage') ? j.sourceProche() : j.devant(24), fait: j => j.debitEau > 0, fin(j, r) { if (r.guide && soldats(j) < 48) renfort(j, ['hoplite', 'archer'], 'Une nef débarque des hoplites et des archers.'); /* qui apprend affronte une troupe de moins */ r.sortie = j.sortie_R(j.niv && !r.guide ? ['dardanien', 'garde', 'archerTroyen'] : ['dardanien', 'garde'], -30, 44); if (j.niv < 1) j.dire('alerte', 'Une troupe sort du camp troyen.'); j.son.jouer('tambour'); } },
    { titre: 'Cherche l’or', texte: 'Le quartz blanc annonce l’or. Ouvre une mine contre lui et mets-y des hommes : plus ils sont nombreux, plus vite ils atteignent le filon.', debut: (j, r) => { conseil(j, r, 'Regarde la falaise, près de la mer : du quartz blanc. L’or de Priam vient d’Astyra, et Astyra, c’est ici.', 0); j.dire('camera', [r.or.x - 8, r.or.z, 46]); decharger(j, { bois: 220 }); }, vers: (j, r) => [r.or.x, r.or.z], fait: j => j.nFil > 0, fin: (j, r) => { offrir(j, r.or.x - 6, r.or.z, 80); envoyer(r, j.donjon.x + 14, j.donjon.z - 17); } },
    { titre: 'Invente', texte: j => !pose(j, 'siege') ? '« Bâtir », puis « Guerre » : bâtis un atelier de siège.' : 'Touche l’atelier, puis construis une catapulte.', debut: (j, r) => { conseil(j, r, 'Derrière leurs pieux, ils se croient à l’abri. Donne-moi du chêne, des cordes et une fronde : je vais leur lancer la montagne.'); decharger(j, { bois: 420, pierre: 180, fer: 130, nour: 200 }); }, p: j => pose(j, 'siege') ? pretes(j, 'siege') ? .6 : .3 : 0, vers: j => j.devant(30), fait: j => j.bats.some(b => b.camp && b.T.cata), fin(j, r) { // Salamine : Ajax, et Teucros le meilleur des archers (Iliade II, 557 ; XIII, 313)
      for (const [t, x] of [['hoplite', -15], ['archer', 15]]) { const b = j.creer(t, 1, x, 254, Math.PI); b.aller(x * 1.5, 222); } j.son.jouer('cor'); conseil(j, r, 'Les nefs de Salamine ont touché terre. Ajax t’envoie ses lances, et Teucros ses archers. Va leur ouvrir cette palissade.', 0); } },
    { titre: 'Ouvre la palissade', texte: 'Appuie longtemps sur le sol : la catapulte y roule. Devant la palissade, tire-la en arrière comme une fronde, et lâche. Le vent pousse la pierre : corrige au tir suivant.', debut(j) { brume.devoiler(CAMP.x, CAMP.z + 8, 52); j.dire('camera', [CAMP.x, CAMP.z + 40, 74]); }, vers: () => [CAMP.x, CAMP.z + CAMP.r], fait: (j, r) => r.pieux.some(b => b.mort), fin(j, r) {
      const p = r.pieux.find(b => b.mort), b = r.cycnos = j.creer('cycnos', 0, CAMP.x, CAMP.z - 3, Math.atan2(p.x - CAMP.x, p.z - CAMP.z)); b.role_ = 'cycnos'; b.ordre = 'assaut'; b.but = j.donjon; b.dec = [0, 0]; b.route = []; charmer(j, r, b);
      // les siens chargent avec lui, mais pas tous : une troupe, deux, puis la garnison entière selon la difficulté
      const L = r.garde.filter(q => !q.mort && q.membres.length).sort((a, b) => (a.T.famille === 'arc') - (b.T.famille === 'arc')); for (const q of L.slice(0, [1, 2, 9][j.niv])) { q.ordre = 'assaut'; q.but = j.donjon; q.dec = [0, 0]; q.route = []; } j.dire('camera', [p.x, p.z + 8, 52]); } },
    { titre: 'Abats Cycnos', texte: j => j.bats.some(b => b.camp && b.T.cata) ? 'Ni lance ni épée ne l’entament, et il ne cherche qu’Achille. Attire-le, frappe-le d’une pierre, puis lâche Achille sur lui.' : pose(j, 'siege') ? 'Plus de catapulte : touche l’atelier, il en construit une autre.' : 'Plus de catapulte : qu’Achille le presse, et le fasse reculer jusqu’à ce qu’il trébuche.', debut: j => { j.gel = true; j.parler([['cycnos', 'Je suis Cycnos, fils de Poséidon. Le bronze ne m’a jamais blessé. Viens, fils de Thétis, essaie.'], ...(j.heros && !j.heros.mort && !j.heros.cache ? [['achille', 'Alors ce sera la pierre.']] : [])], () => { j.gel = false; }); }, pas(j, r, dt) { // sonné, il vacille sur place et ne rend plus les coups
      const b = r.cycnos, a = b?.membres[0]; if (!a || b.mort) return; const s = b.sonne > 0, h = j.heros;
      if ((r.duel = (r.duel || 0) - dt) < 0) { r.duel = 1; if (h && !h.mort && !h.cache && h.membres.length) { if (b.ordre !== 'attaquer' || b.cible !== h) b.attaquer(h); } else if (b.ordre !== 'assaut') { b.ordre = 'assaut'; b.cible = null; b.but = j.donjon; b.dec = [0, 0]; b.route = []; } }
      if (!r.don && !j.bats.some(b => b.camp && b.T.cata)) { r.don = 1; decharger(j, { nour: 120, bois: 260, pierre: 120, fer: 90 }); }
      if (s) { b.sonne -= dt; a.rech = Math.max(a.rech, .5); a.frappe = null; if (R() < dt * 7) j.fx.poussiere(a.x + (R() - .5) * 1.4, a.y + 1.6 + R() * 1.6, a.z + (R() - .5) * 1.4, 0, 0, .5); } b.T.vit = s ? .05 : VIT_C; }, p: (j, r) => 1 - (r.cycnos?.membres[0]?.pv || 0) / r.max, vers: (j, r) => r.cycnos?.mort ? null : r.cycnos.centre(), fait: () => false },
  ],
};
