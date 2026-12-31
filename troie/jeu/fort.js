// Le fort : hors de la cité, une enceinte où l'on installe les bâtiments de l'armée et d'où l'on mène ses troupes.
import { graver, effacer, percer } from './empreintes.js'; import { ILE } from './chapitre.js'; import * as THREE from '../lib/three.module.min.js';
import { BATIS } from './cite.js'; import { TYPES, majPassages, pointLibre, poserPortes } from './bataille.js'; import { PLANS, maille } from './bati.js'; import { HTOUR } from './reseau.js';
import { fort as plan3D, planFort, emplacement, battantFort, CH, HT, HK, EC, ECS, EP, HE, HS, HP, KP, KL, KZ, TP, FL, ESC, PETIT } from './forts.js';
import { ENCEINTES, hauteur, sol, bloque, obstacle, cote, fleuve, dansEnceinte, pres_, BX, BZ, TROIE, BASE, MOULINS, PONT, GUES, SOURCES } from './monde.js';

const S = Math.sin, C = Math.cos, D6 = planFort(6).D, D9 = planFort(8).D, W6 = planFort(6).W, ZT = planFort(6).tour, RECUL = (D9 - D6) / 2; export const FOND9 = -D6 / 2 - RECUL * 2;
export const EF = .80, ARMEE = ['caserne', 'archerie', 'haras', 'forge', 'hospice'], FO_ARR = KZ + KP + 1.3; // le donjon déborde derrière le mur du fond
// les trois niveaux : l'enceinte, le chemin de ronde, la solidité, et le prix pour monter d'un cran
export const NIVEAUX = [null,
  { nom: 'Fort', w: PETIT.w, d: PETIT.d, z0: PETIT.z0, ch: PETIT.h, pv: 8000, h: 10, r: 24, dit: 'Des archers aux quatre tours. La porte se ferme à l’ennemi.' },
  { nom: 'Grand fort', w: W6 / 2, d: D6 / 2, z0: -D6 / 2, ch: CH, pv: 19000, h: 16, r: 26, cout: { pierre: 420, bois: 240, or: 180 }, promet: 'Un grand fort : de hauts murs, deux grandes portes face à face, des tours rondes et deux scorpions', dit: 'Deux grandes portes face à face, de hauts murs et deux scorpions.', annonce: 'Le fort a grandi : de hauts murs, une seconde porte et deux scorpions.' },
  { nom: 'Forteresse', w: W6 / 2, d: D6 / 2, z0: -D6 / 2 - RECUL * 2, ch: CH, pv: 34000, h: 21, r: 28, cout: { pierre: 720, bois: 320, or: 480 }, promet: 'La forteresse : un donjon, huit emplacements, marbre et or, quatre scorpions et trois catapultes', dit: 'Un donjon, deux portes, quatre scorpions et trois catapultes.', annonce: 'La forteresse est debout : huit emplacements, un donjon, quatre scorpions et trois catapultes.' }];
const G = f => NIVEAUX[f.nf || 1], SOL = { w: W6 / 2, d: D6 / 2, z0: FOND9 }, SOL_ = { ...SOL, z0: FOND9 - FO_ARR + 2 }, SOL2 = { ...SOL, z0: -D6 / 2 - 2 }; // SOL : tout le terrain que le fort occupera un jour
export const casesFort = f => f.nf > 2 ? 8 : 6;
BATIS.fort = { nom: 'Fort', cout: { bois: 180, pierre: 140 }, pv: NIVEAUX[1].pv, temps: 30, r: 30, h: NIVEAUX[1].h, forme: [], cat: 'armee', role: 'Hors de la cité : six emplacements pour ton armée. Il s’améliore deux fois, jusqu’à la forteresse' };
PLANS.fort = () => plan3D(1); PLANS.fort2 = () => plan3D(2); PLANS.fort3 = () => { const g = plan3D(3).geo(); g.translate(0, 0, -RECUL); g.userData.feux = g.userData.feux?.map(([x, y, z, t]) => [x, y, z - RECUL, t]); return { geo: () => g }; };

export const monde = (f, u, v) => [f.x + u * C(f.ry) + v * S(f.ry), f.z - u * S(f.ry) + v * C(f.ry)], versLocal = (f, x, z) => { const a = x - f.x, b = z - f.z; return [a * C(f.ry) - b * S(f.ry), a * S(f.ry) + b * C(f.ry)]; };
// à quelle distance du rectangle (négatif : dedans)
// un fort se frappe à son mur le plus proche, pas à son centre ; une grande porte, au point le plus proche de ses battants
const PIED = { x: 0, z: 0, r: 1.5 }; export const pied = (e, x, z) => { if (e.genre === 'porte' && e.larg) { const s = S(e.ry), c = C(e.ry), k = Math.max(-e.larg - 1, Math.min(e.larg + 1, (x - e.x) * s + (z - e.z) * c)); PIED.x = e.x + s * k; PIED.z = e.z + c * k; return PIED; } if (e.genre !== 'fort') return e; const g = G(e), [u, v] = versLocal(e, x, z); let U = Math.max(-g.w, Math.min(g.w, u)), V = Math.max(g.z0, Math.min(g.d, v)); if (U === u && V === v) { const q = [g.w - u, u + g.w, g.d - v, v - g.z0], m = Math.min(...q); if (m === q[0]) U = g.w; else if (m === q[1]) U = -g.w; else if (m === q[2]) V = g.d; else V = g.z0; } [PIED.x, PIED.z] = monde(e, U, V); return PIED; };
export const ecart = (u, v, g) => { const a = Math.abs(u) - g.w, b = v > 0 ? v - g.d : g.z0 - v; return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); };
export const places = f => planFort(casesFort(f)).E.map(([u, v, a]) => [...monde(f, u, v - (f.nf > 2 ? RECUL : 0)), f.ry + a]); // chacun tourne sa façade vers la cour
// ce qui barre le passage : [u, v, rayon], avec un vide à chaque porte
export const mursFort = nf => {
  const L = [], { w, d, z0 } = NIVEAUX[nf], m = (u, v, r = 1.5) => L.push([u, v, r]);
  if (nf < 2) { for (let u = -w; u <= w; u += 1.7) { m(u, z0, 1.3); if (Math.abs(u) > 6.4) m(u, d, 1.3); } for (let v = z0; v <= d; v += 1.7) for (const s of [-1, 1]) m(s * w, v, 1.3); for (const s of [-1, 1]) { m(s * w, z0, 2.6); m(s * w, d, 2.6); m(s * (EP + 1.3), d, 1.2); m(s * (EP + 2.6), d, 1.2); } return L; }
  for (let u = 10; u <= w; u += 1.7) for (const s of [-1, 1]) { if (u > 12) m(s * u, d); m(s * u, z0); } for (let v = z0; v <= d; v += 1.7) for (const s of [-1, 1]) m(s * w, v);
  for (const s of [-1, 1]) { m(s * w, d, 4.5); m(s * w, z0, 4.5); m(s * TP(nf > 2), d + .5, nf > 2 ? 4.1 : 3.8); m(s * 11.6, d, 1.6); if (nf > 2) { for (const v of [3.4, .6, -2.2, -3.6]) m(s * (ECS + 2.4), z0 - KZ + v, 2.3); m(s * 8.9, z0); m(s * (w + FL), ZT, 3.9); } else { m(s * (ECS + 2.3), z0, 2.2); for (const e of [-1, 1]) m(s * (ECS + 2.1), z0 + e * 1.3, 1.9); } } return L;
};
// les machines : [u, hauteur, v, sorte]
const machines = nf => { const { w, d, z0 } = NIVEAUX[nf], h = nf < 2 ? 8.0 : HT[nf] + 1.25, dv = nf < 2 ? 'guet' : 'scorpion', ar = nf > 2 ? 'scorpion' : 'guet', L = [[-w, h, d, dv], [w, h, d, dv], [-w, h, z0, ar], [w, h, z0, ar]]; if (nf > 2) { L.push([0, HK, z0 - KZ, 'catapulte']); for (const s of [-1, 1]) L.push([s * (w + FL), HT[3] - .3, ZT, 'catapulte']); } return L; };
// les portes : [u, v, cap, demi-largeur, naissance de l'arc] ; le petit fort n'en a qu'une, les autres en ont deux, face à face
export const portesDe = nf => { const { w, d, z0 } = NIVEAUX[nf]; return nf < 2 ? [[0, d, 0, EP, HP]] : [[0, d, 0, EC, HE], [0, nf > 2 ? z0 - KZ - KP + .9 : z0, Math.PI, ECS, HS]]; };

export const Fort = {
  get forts() { return this.batis.filter(b => b.genre === 'fort' && !b.mort); },
  dansFort(f, x, z, m = 0) { const [u, v] = versLocal(f, x, z); return ecart(u, v, G(f)) < m; },
  // peut-on élever un fort ici ? on réserve d'emblée la place de la forteresse
  peutFort(x, z, ry, souple) {
    if (this.forts.length > 2) return 'Trois forts suffisent'; const f = { x, z, ry }, z9 = SOL2.z0, e = (a, b) => { const [u, v] = versLocal(f, a, b); return ecart(u, v, SOL2); }, coins = [[-W6 / 2, z9], [W6 / 2, z9], [-W6 / 2, D6 / 2], [W6 / 2, D6 / 2]].map(([u, v]) => monde(f, u, v)), K = this.grec ? 1 : 0;
    if (e(...BASE.donjon) < (souple ? 12.5 : 14)) return this.campe ? 'Trop près de ta tente' : 'Trop près du palais'; { const n = coins.filter(([a, b]) => dansEnceinte(a, b, K)).length; if (!souple && (n && n < 4 || !n && dansEnceinte(x, z, K))) return 'À cheval sur la ligne des remparts'; if (n && this.dehors_) return 'Dans la cité'; } if (!souple && this.devantPorteCite_(K, e)) return 'Il faut laisser la porte de la cité libre'; for (const [a, b] of coins) { if (Math.abs(a) > BX - 6 || b < -BZ + 8) return 'Hors du territoire'; if (b > cote(a) - 9) return 'Trop près de la mer'; if (Math.hypot(a - TROIE.x, b - TROIE.z) < TROIE.r + (this.grec ? 26 : 8)) return this.grec ? (ILE ? 'Trop près de la montagne' : 'Trop près de Troie') : 'Trop près des murs'; }
    for (const b of this.batis) if (e(b.x, b.z) < (b.genre === 'fort' ? 34 : b.genre === 'hutte' ? 15 : b.trace ? 2.5 : b.r + 1.5)) return b.camp ? 'Trop près d’un bâtiment' : 'Trop près de l’ennemi'; for (const [a, b] of MOULINS) if (e(a, b) < 8) return 'Trop près du sanctuaire'; for (const m of this.M.mines) if (e(m.x, m.z) < 5) return 'Trop près de la mine'; for (const m of this.M.carrieres) if (e(m.x, m.z) < 6) return 'Trop près de la carrière';
    if (e(PONT.x, PONT.z) < 17) return 'Il faut laisser le pont libre'; if (GUES.some(g => e(g.x, g.z) < 13)) return 'Il faut laisser le gué libre'; if (SOURCES.some(q => e(q[0], q[1]) < 5)) return 'La source gêne'; if (coins.some(([a, b]) => pres_(a, b, 4)) || pres_(x, z, 26)) return 'Un lieu sacré gêne';
    let m = 99, M = -99; for (let u = -W6 / 2; u <= W6 / 2 + .1; u += W6 / 8) for (let v = z9; v <= D6 / 2 + 2; v += 5) { const [a, b] = monde(f, u, v), h = sol(a, b); if (fleuve(a, b) < 13) return 'Trop près de l’eau'; m = Math.min(m, h); M = Math.max(M, h); } if (m < .8) return 'Trop près de l’eau'; if (M - m > 12) return 'Le terrain est trop en pente';
    const A = this.arbresFort(f, SOL2); if (A.length > 400) return 'Trop d’arbres : coupe-les d’abord'; for (let u = -W6 / 2; u <= W6 / 2; u += 2) for (let v = z9; v <= D6 / 2; v += 2) { const [a, b] = monde(f, u, v); if (bloque(a, b) && !A.some(q => Math.hypot(q.x - a, q.z - b) < 2.4) && !this.auRoc_(a, b) && !this.auTissu(a, b)) return 'Un obstacle gêne'; } return '';
  },
  // une armée doit pouvoir sortir de la cité : rien devant ses portes. Un fort que le jeu place lui-même laisse aussi le champ libre au-delà
  devantPorteCite_(K, e) { const L = this.fonde_ ? ENCEINTES[K].portes : (this.portes || []).filter(p => p.genre === 'porte' && !p.mort).map(p => [p.x, p.z]), [T, m] = this.fonde_ ? [60, 17] : [26, 9]; return L.some(([x, z]) => { const a = x - BASE.donjon[0], b = z - BASE.donjon[1], l = Math.hypot(a, b) || 1; for (let t = 0; t <= T; t += 4) if (e(x + a / l * t, z + b / l * t) < m) return true; return false; }); },
  arbresFort(f, g = SOL, m = 2.5) { return this.M.arbres.filter(a => { const [u, v] = versLocal(f, a.x, a.z); return Math.abs(u) < 60 && Math.abs(v) < 90 && ecart(u, v, g) < m; }); },
  // une pierre isolée n'empêche pas de bâtir : on l'enlève avec les buissons
  auRoc_(x, z) { return this.M.rocs.some(q => !q.ote && Math.hypot(q.x - x, q.z - z) < q.r + .8); },
  debroussailler(f, g = SOL, m = 1.5, ici) { this.M.deblayer?.((x, z) => { const [u, v] = versLocal(f, x, z); return ecart(u, v, g) < m && (!ici || ici(u, v)); }); const F = this.M.foret?.liste; if (!F) return; for (let i = F.length - 1; i >= 0; i--) if (/^buisson/.test(F[i].esp)) { const [u, v] = versLocal(f, F[i].x, F[i].z); if (Math.abs(u) < 60 && Math.abs(v) < 90 && ecart(u, v, g) < m && (!ici || ici(u, v))) F.splice(i, 1); } },
  faceFort() { return BASE.face > 0 ? 0 : Math.PI; },
  // l'aire devant la porte, où les recrues se rangent
  parade(f, k = 0) { const [x, z] = monde(f, ((k % 5) - 2) * 6.5, G(f).d + (f.nf > 1 ? 17 : 14) + (k / 5 | 0) * 7); return [x, z]; },
  garnisonDe(f) { return this.batis.filter(b => b.fo === f && !b.mort).sort((a, b) => a.fi - b.fi); },
  // installer un bâtiment d'armée sur un emplacement
  installer(f, i, genre, gratuit) {
    if (!f?.pret && !gratuit || i >= casesFort(f) || this.garnisonDe(f).some(b => b.fi === i) || !ARMEE.includes(genre)) return null; if (!gratuit) { if (this.manque(BATIS[genre].cout)) return null; this.payer(BATIS[genre].cout); } const [x, z, ry] = places(f)[i], b = this.construire(genre, x, z, ry, gratuit === true ? true : 'chantier', f); if (b) { b.fo = f; b.fi = i; b.jarre = 1; this.marquer(f); } return b;
  },
  bloqueAgrandir(f) {
    const N = NIVEAUX[(f.nf || 1) + 1]; if (!N) return 'Le fort est déjà au plus grand'; const m = this.manque(N.cout); if (m) return m; if (f.nf < 2) return ''; const z6 = -D6 / 2 - FO_ARR + 2; for (const u of [-W6 / 2, 0, W6 / 2]) { const [a, b] = monde(f, u, SOL_.z0); if (b > cote(a) - 7 || fleuve(a, b) < 9) return 'Trop près de l’eau, derrière'; } for (const b of this.batis) { if (b === f || b.fo === f || b.trace?.type === 'rempart') continue; const [u, v] = versLocal(f, b.x, b.z); if (v < z6 + 1 && ecart(u, v, SOL_) < (b.trace ? 2 : b.r)) return 'Quelque chose gêne derrière le fort'; } return '';
  },
  // monter d'un niveau, ou tout droit jusqu'à celui qu'on demande (reprise d'une partie, partie à deux)
  agrandir(f, gratuit, vers = (f.nf || 1) + 1) {
    if (vers <= (f.nf || 1) || vers > 3 || !gratuit && this.bloqueAgrandir(f)) return false; const N = NIVEAUX[vers]; if (!gratuit) this.payer(N.cout); if (f.douves) this.comblerDouves(f); f.nf = vers; f.pans = null; f.robe_ = 'fort' + vers; for (const a of this.arbresFort(f, N)) this.abattre(a, true); if (vers > 2) { for (const b of [...this.batis]) if (b.trace?.type === 'rempart') { const [u, v] = versLocal(f, b.x, b.z); if (ecart(u, v, SOL_) < 2) { b.rase = true; this.detruire(b); } } /* la forteresse prend la place du mur qu'elle touche */ const [x, z] = monde(f, 0, -D6 / 2 - RECUL - 4.5); this.M.preparer(x, z, 30, null, f.y); }
    for (const [x, z, r] of f.occ) obstacle(x, z, r, -1); this.murer(f); this.M.detacher(f.mesh); f.mesh.geometry = this.geos['fort' + vers] ??= PLANS['fort' + vers]().geo(); this.M.fixer(f.mesh); const k = f.pv / f.max; f.max = N.pv; f.pv = f.max * k; f.h = N.h; f.r = N.r; { const [x, z] = monde(f, 0, N.d - .6); f.porte = [x, z, 1.2]; } majPassages(f.x, f.z, 82); this.nommerFort(f); if (f.pret) this.armerFort(f); if (f.eauD) this.creuserDouves(f, gratuit);
    for (const u of this.bats) for (const a of u.membres) if (!a.sur && bloque(a.x, a.z)) { const [p, q] = pointLibre(a.x, a.z); a.x = p; a.z = q; if (u.membres.length === 1) { u.x = p; u.z = q; } } // personne ne reste pris dans les nouveaux murs
    if (!gratuit) { this.etoiler(f, vers > 2 ? 34 : 29, N.h + 3); this.son.jouer('eclat', f.x, f.z); this.son.jouer('hourra', f.x, f.z); this.dire('info', N.annonce); } return true;
  },
  murer(f) { f.occ = mursFort(f.nf || 1).map(([u, v, r]) => [...monde(f, u, v), r]); for (const [x, z, r] of f.occ) obstacle(x, z, r, 1); },
  /* ----- le fort cède pan par pan : on perce une brèche là où l'on frappe, le reste tient ----- */
  pansFort(f) { if (f.pans?.nf === (f.nf || 1)) return f.pans; const { w, d, z0 } = G(f), L = []; for (const v of [d, z0]) for (const u of [-w, -w / 2, 0, w / 2, w]) L.push([u, v]); for (const s of [-1, 1]) for (const e of [-1, 1]) L.push([s * w, (d + z0) / 2 + e * (d - z0) / 5]); const m = f.max / (L.length * .62), P = f.pans = L.map(([u, v]) => { const [x, z] = monde(f, u, v); return { u, v, x, z, max: m, pv: m * Math.min(1, .25 + f.pv / f.max), mort: false, perdu: 0 }; }); P.nf = f.nf || 1; P.vu = f.pv; return P; },
  panDe(f, x, z, vivant) { let b = null, m = 1e9; for (const p of this.pansFort(f)) { if (vivant && p.mort) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < m) { m = d; b = p; } } return b; },
  // un coup sur le fort : le pan le plus proche s'use, s'effrite, puis tombe
  userPan(f, d, src) {
    const P = this.pansFort(f), g = this.gravats; g?.preparer(f); if (f.pv > P.vu + 1) { const L = P.filter(p => !p.mort), k = (f.pv - P.vu) / Math.max(1, L.length); for (const p of L) p.pv = Math.min(p.max, p.pv + k); } const p = this.panDe(f, src?.x ?? f.x + (Math.random() - .5) * 40, src?.z ?? f.z + (Math.random() - .5) * 40, true); P.vu = f.pv - d; if (!p) return; p.pv -= d;
    if (p.pv <= 0) return this.tomberPan(f, p); const u = 1 - p.pv / p.max, n = Math.floor(Math.max(0, u - .2) * 14) - p.perdu; if (n > 1 && g?.effriter(f, P.indexOf(p), n, src)) p.perdu += n;
  },
  tomberPan(f, p) {
    const P = this.pansFort(f), i = P.indexOf(p), ici = (x, z) => this.panDe(f, x, z) === p; if (p.mort) return; p.mort = true; if (!this.gravats?.effriter(f, i, 0, null)) this.fx.boum(p.x, f.y + 2, p.z, 40); this.son.jouer('chute', p.x, p.z); this.secousse = Math.max(this.secousse, .55); if (f.camp) { this.dire('alerte', f.nom + ' : une brèche !'); this.dire('ping', [p.x, p.z]); }
    f.occ = f.occ.filter(([x, z, r]) => { if (!ici(x, z)) return true; obstacle(x, z, r, -1); return false; }); if (f.mesh) percer(f.mesh, ici); const ro = f.ronde; if (ro) { ro.P.forEach((q, j) => { if (ici(q[0], q[1])) { q[5] = 0; ro.occ[j] = null; } }); for (const b of this.bats) if (b.ro === ro) for (const a of [...b.membres]) if (a.sur && ici(a.x, a.z)) this.blesser(a, 1e5, null, a.x - f.x, a.z - f.z); }
    f.armes = f.armes?.filter(a => { if (!ici(a.x, a.z)) return true; if (a.engin) this.sc.remove(a.engin); return false; }); for (const s of [...f.portes || []]) if (ici(s.x, s.z)) { if (s.pont) this.tomberPont_(s); this.sc.remove(s.groupe); if (s.ferme) for (const o of s.seuil) obstacle(...o, -1); f.portes = f.portes.filter(q => q !== s); this.portes = this.portes.filter(q => q !== s); poserPortes(this.portes); } majPassages(p.x, p.z, 20);
  },
  // les maçons ont tout relevé
  releverPans(f) { f.pans = null; for (const [x, z, r] of f.occ) obstacle(x, z, r, -1); this.murer(f); if (f.mesh) { effacer(f.mesh); graver(f.mesh); } if (f.pret) this.armerFort(f); majPassages(f.x, f.z, 82); for (const u of this.bats) for (const a of u.membres) if (!a.sur && bloque(a.x, a.z)) { const [p, q] = pointLibre(a.x, a.z); a.x = p; a.z = q; } },
  nommerFort(f) { f.nom = G(f).nom; },
  /* ----- ce qui vit sur les murs : machines, portes qui s'ouvrent et se ferment, chemin de ronde ----- */
  // devant ses portes, rien ne doit gêner une troupe qui sort : ni arbre, ni buisson, ni pierre
  degagerPortes_(f) {
    const P = portesDe(f.nf || 1).map(([u, v, , e]) => [u, v, e + 2.6, v > 0 ? 1 : -1]), ici = (u, v) => P.some(([a, b, l, k]) => Math.abs(u - a) < l && (v - b) * k > -2 && (v - b) * k < 20); for (const a of [...this.M.arbres]) { const [u, v] = versLocal(f, a.x, a.z); if (Math.abs(u) < 10 && Math.abs(v) < 80 && ici(u, v)) this.effacer(a); } this.debroussailler(f, { w: 10, d: 80, z0: -80 }, 0, ici); const g = G(f); this.debroussailler(f, { ...g, z0: g.z0 - (f.nf > 2 ? KZ + KP + 2 : 0) }, 3);
  },
  armerFort(f) { this.degagerPortes_(f);
    const veilleurs = f.ronde ? this.bats.filter(b => b.ro === f.ronde && b.haut) : []; this.desarmerFort(f); const { w, d, z0, ch } = G(f), nf = f.nf || 1, Y = f.y;
    f.armes = machines(nf).map(([u, h, v, K], i) => { const [x, z] = monde(f, u, v), a = { arme: K, x, z, y: Y + h - HTOUR[K], tir: Math.random() * 2, camp: 1, ry: f.ry + Math.atan2(u, v) }, e = { scorpion: 'e_scorpion', catapulte: 'e_catapulte' }[K]; if (e) { const g = a.engin = maille(this.geos[e] ??= PLANS[e]().geo(), x, Y + h + .05, z, a.ry); g.scale.setScalar(K === 'catapulte' ? 1.75 : 1.7); if (K === 'catapulte') { const q = a.bras = maille(this.geos.e_bras ??= PLANS.e_bras().geo(), 0, .55, .1); q.rotation.x = -1.25; g.add(q); } g.traverse(q => q.userData.mobile = true); this.sc.add(g); } void i; return a; });
    f.portes = portesDe(nf).map(([u, v, c, e, h]) => { const [x, z] = monde(f, u, v), g = new THREE.Group(), ry = f.ry + c, s = { x, z, ry, larg: e, fortP: f, ouv: 1, ferme: false, seuil: [], battants: [], groupe: g }; g.position.set(x, Y, z); g.rotation.y = ry; for (const q of [-1, 1]) { const m = maille(this.geos['battant' + e] ??= battantFort(e, h).geo(), q * e, 0, 0, q > 0 ? Math.PI : 0); m.userData.mobile = true; g.add(m); s.battants.push([m, q]); } this.sc.add(g); for (let i = -Math.floor(e); i <= e; i++) for (let j = -1; j <= 1; j++) s.seuil.push([x + C(ry) * i + S(ry) * j, z - S(ry) * i + C(ry) * j, .8]); return s; });
    (this.portes ??= []).push(...f.portes); poserPortes(this.portes); for (const s of f.portes) majPassages(s.x, s.z, 8);
    // le tour des murs, à hauteur de merlons ; deux escaliers y montent depuis la cour
    const P = [], ang = nf < 2 ? 3.4 : 5.0, po = nf < 2 ? 6.0 : 12.6, pf = nf < 2 ? 0 : nf < 3 ? 9.2 : 9.8, pas = (a, b, nu, nv, ok) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.75)); for (let i = 0; i < n; i++) { const t = i / n, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t, [x, z] = monde(f, u + nu * .4, v + nv * .4), nx = nu * C(f.ry) + nv * S(f.ry), nz = -nu * S(f.ry) + nv * C(f.ry); P.push([x, z, Y + ch + .02, nx, nz, ok(u, v) ? 1 : 0, P.length]); } }, li = (u, v) => Math.abs(u) > (v > 0 ? po : pf) && Math.abs(u) < w - ang, lz = v => v < d - ang && v > z0 + ang && !(nf > 2 && Math.abs(v - ZT) < 2.6);
    pas([-w, d], [w, d], 0, 1, li); pas([w, d], [w, z0], 1, 0, (u, v) => lz(v)); pas([w, z0], [-w, z0], 0, -1, li); pas([-w, z0], [-w, d], -1, 0, (u, v) => lz(v));
    this.ajouterRonde(P, [-1, 1].map(s => { const [p, q, e, v, k] = nf < 2 ? [7.0, 14.4, 1.95, d, 1] : [ESC[0] - .7, ESC[1] - .4, 2.35, z0, -1], a = monde(f, s * p, v - k * e), b = monde(f, s * q, v - k * e), c = monde(f, s * q, v + k * .3); return [[a[0], a[1], null], [b[0], b[1], Y + ch], [c[0], c[1], Y + ch + .02]]; }), f); for (const b of veilleurs) this.surLeMur(f, b); this.marquer(f); if (f.douves) this.poserPonts(f); this.dallerFort_(f);
  },
  desarmerFort(f) {
    for (const a of f.armes || []) if (a.engin) this.sc.remove(a.engin); f.armes = null; if (f.douves) { for (const p of f.douves.ponts) this.oterPont_(p); f.douves.ponts = []; } if (f.portes) { for (const s of f.portes) { this.sc.remove(s.groupe); if (s.ferme) for (const o of s.seuil) obstacle(...o, -1); } this.portes = this.portes.filter(s => s.fortP !== f); poserPortes(this.portes); for (const s of f.portes) majPassages(s.x, s.z, 8); f.portes = null; } if (f.ronde) { this.perdreRonde({ ronde: f.ronde, x: f.x, z: f.z }); f.ronde = null; } for (const m of f.marques || []) this.sc.remove(m); f.marques = null;
  },
  // les emplacements libres montrent leurs bornes d'or
  marquer(f) { if (!f.pret) return; const L = places(f); f.marques ??= L.map(([x, z]) => { const m = maille(this.geos.emplacement ??= emplacement().geo(), x, f.y + .30, z, f.ry); m.castShadow = false; this.sc.add(m); return m; }); const G = this.garnisonDe(f); f.marques.forEach((m, i) => { m.visible = !G.some(b => b.fi === i); }); },
  tenirFort(f, dt) { this.menerDouves(f, dt); if (!f.armes) return; for (const a of f.armes) this.servirTour(a, dt); f.tM = (f.tM || 0) - dt; if (f.tM <= 0) { f.tM = 1; this.marquer(f); } },
  // des archers prennent place sur les murs, face à la plaine
  posterFort(f, L) { let n = 0; if (!f.ronde) return 0; for (const b of L) if (this.monter(b, f.ronde, ...monde(f, (n % 2 ? 1 : -1) * 15, G(f).d))) n++; return n; },
  garnirFort(f, k) { return f.ronde ? this.surLeMur(f, this.creer(k, 1, ...this.parade(f), f.ry)) : null; },
  // une troupe prise à sa place, sans passer par l'escalier
  surLeMur(f, b) {
    const ro = f.ronde, [x0, z0] = monde(f, 0, G(f).d), I = ro.P.map((p, i) => [Math.hypot(p[0] - x0, p[1] - z0), i]).filter(q => ro.P[q[1]][5] && !ro.occ[q[1]]).sort((a, b) => a[0] - b[0]).map(q => q[1]); this.liberer(b); b.ordre = 'rempart'; b.ro = ro; b.haut = true; b.route = []; b.postes = []; b.esc = ro.marches[0]; b.membres.forEach((a, i) => { const j = I[i], p = ro.P[j]; if (!p) return; ro.occ[j] = b; a.sur = true; a.etat = 'vif'; a.ty = 0; a.post = a.ri = j; a.rail = null; a.bas = false; [a.x, a.z, a.y] = p; a.cap = Math.atan2(p[3], p[4]); }); [b.x, b.z] = b.esc.pied; b.poste = [b.x, b.z]; return b;
  },
  // la meilleure place pour un fort autour d'un point : jamais au joueur de la chercher
  // au doigt, le fort se cale de lui-même sur la place libre la plus proche
  calerFort_(x, z, ry, r = 14) { if (!this.peutFort(x, z, ry)) return [x, z]; let b = null, m = r; for (let j = -r; j <= r; j += 2) for (let i = -r; i <= r; i += 2) { const d = Math.hypot(i, j); if (d < m && !this.peutFort(x + i, z + j, ry)) { m = d; b = [x + i, z + j]; } } return b; },
  lieuFort(x0, z0, dehors) { return this.lieuFort_(x0, z0, dehors, 90) || this.lieuFort_(x0, z0, dehors, 210); },
  lieuFort_(x0, z0, dehors, R) {
    // au plus près, mais de préférence là où l'eau pourra faire le tour des murs
    const ry = this.faceFort(), L = []; let b = null, m = 1e9; this.fonde_ = 1; this.dehors_ = dehors; const k = R > 100 ? 2 : 1; for (let z = z0 - R; z <= z0 + R; z += 4 * k) for (let x = x0 - 170; x <= x0 + 170; x += 5 * k) if (Math.abs(x) <= 172) L.push([Math.hypot(x - x0, z - z0), x, z]); L.sort((p, q) => p[0] - q[0]);
    for (const [d, x, z] of L) { if (d >= m) break; if (this.peutFort(x, z, ry)) continue; const c = d + (1 - this.terrainDouves({ x, z, ry, nf: 2 }, true)[1]) * 90; if (c < m) { m = c; b = [x, z]; } } this.fonde_ = 0; this.dehors_ = false; return b;
  },
  // le flanc droit de la grande porte est la place du fort : la mine et la carrière qui l'occupaient s'ouvrent un peu plus loin à l'est
  degagerFlanc_() {
    this.flanc = 1; for (const [L, x0, z0, x, z, r] of ILE ? [[this.M.mines, 84, 114, 106, 110, 4.6], [this.M.carrieres, 64, 82, 106, 88, 3.8]] : [[this.M.mines, 78, 104, 104, 108, 4.6], [this.M.carrieres, 44, 86, 102, 84, 3.8]]) { const m = L.find(q => q.x === x0 && q.z === z0); if (!m) continue; for (const a of [...this.M.arbres]) if (Math.hypot(a.x - x, a.z - z) < 9) this.effacer(a); this.M.deblayer?.((u, v) => Math.hypot(u - x, v - z) < 6); this.M.detacher(m.g); obstacle(x0, z0, r, -1); Object.assign(m, { x, z, y: sol(x, z) }); m.g.position.set(x, m.y, z); m.g.updateMatrixWorld(true); obstacle(x, z, r, 1); this.M.fixer(m.g); } return [45, 108];
  },
  // un fort déjà bâti, au pied des remparts, à côté de la porte
  fonderFort(L, desert) {
    const b = this.lieuFort(...this.grec ? this.degagerFlanc_() : [0, -22], true); if (!b) return null; const f = this.construire('fort', ...b, this.faceFort(), true); if (f) L.forEach((g, i) => this.installer(f, i, g, true)); if (f && !desert) this.garnirFort(f, this.grec ? 'archer' : 'archerTroyen'); return f;
  },
  // les troupes qui campent au fort ou devant sa porte
  troupesDe(f) { return this.bats.filter(b => { if (!b.camp || b.civ || b.mort || !b.membres.length || b.cache) return false; const [x, z] = b.centre(); return this.dansFort(f, x, z, 28); }); },
  rappelerAuFort(f) { const L = this.bats.filter(b => b.camp && !b.civ && !b.mort && b.membres.length && !b.cache && b.ordre !== 'rempart'); L.forEach((b, i) => b.aller(...this.parade(f, i), f.ry)); return L.length; },
};

/* ----- la fiche du fort ----- */
export const FortVue = {
  ficheFort(j, f, ligne) {
    const nf = f.nf || 1, NV = NIVEAUX[nf], SV = NIVEAUX[nf + 1], G = j.garnisonDe(f), N = casesFort(f), T = j.troupesDe(f), P = {}; for (const b of T) (P[b.T.nom] ??= [0, b.type, 0])[0]++, P[b.T.nom][2] += b.membres.length; const sel = this.caseF !== undefined && this.caseF < N && !G.some(b => b.fi === this.caseF) ? this.caseF : -1, m = j.bloqueAgrandir(f), ico = this.ico, F = new Map(); for (const b of G) if (b.pret) for (const k of BATIS[b.genre].forme) { const q = F.get(k); if (!q || q.file.length > b.file.length) F.set(k, b); }
    const cle = 'fort' + nf + sel + j.ditDouves(f) + f.pret + (f.pv / f.max * 20 | 0) + G.map(b => b.fi + b.genre + b.pret + (b.pret ? '' : b.avance * 12 | 0) + b.file.map(q => q.type || q.am).join('.')).join() + Object.entries(P).map(([k, v]) => k + v[0] + '.' + v[2]).join() + ['bois', 'pierre', 'or', 'nour'].map(k => j[k] / 10 | 0).join() + [...F].map(([k, b]) => j.bloqueFormer(b, k)).join() + m + !!f.ral; let h = '';
    if (!f.pret) return [f.nom, cle, '<p>Les ouvriers dressent l’enceinte. Ensuite, tu y installeras tes bâtiments d’armée.</p>'];
    h += `<div class="fortin" role="group" aria-label="Emplacements du fort">${Array.from({ length: N }, (_, i) => { const b = G.find(b => b.fi === i); return b ? `<button data-a="fort:voir" data-k="${i}" class="pris"><span>${ico(ICONE[b.genre] || b.genre)}</span><b>${COURT[b.genre]}</b>${!b.pret ? `<i><u style="width:${Math.round(b.avance * 100)}%"></u></i>` : b.file.length ? `<em>${b.file.length}</em>` : ''}</button>` : `<button data-a="fort:case" data-k="${i}" class="libre" aria-pressed="${i === sel}" aria-label="Emplacement libre"><span>+</span></button>`; }).join('')}</div>`;
    h += `<p class="dore">Niveau ${nf} sur 3. ${NV.dit}</p>`; if (SV) h += ligne('perle', 'Améliorer le fort', SV.promet, SV.cout, 'fort:agrandir', m).replace('<button ', '<button class="embellir" '); if (sel >= 0) h += '<h3>Installer ici</h3>' + ARMEE.map(k => ligne(k, BATIS[k].nom, BATIS[k].role, BATIS[k].cout, 'fort:batir', j.manque(BATIS[k].cout))).join(''); else if (!G.length) h += '<p>Touche un emplacement pour y installer une caserne, des archers, des écuries, une forge ou un autel.</p>';
    h += `<p>${j.ditDouves(f)}</p>`; if (!f.eauD) h += ligne('goutte', 'Amener l’eau au fort', 'Un aqueduc, d’une prise d’eau jusqu’aux murs', null, 'fort:eau', j.batis.some(b => b.camp && b.pret && !b.mort && BATIS[b.genre]?.debit) ? '' : 'Pose d’abord une prise d’eau sur une source');
    if (F.size) h += '<h3>Recruter</h3>' + [...F].map(([k, b]) => ligne(k, TYPES[k].nom, TYPES[k].role, TYPES[k].cout, 'former@fort', j.bloqueFormer(b, k))).join('');
    h += '<h3>Troupes au fort</h3>'; h += T.length ? `<div class="presents">${Object.entries(P).map(([n, [c, k, v]]) => `<span>${ico(ICONE[k] || k)}<b>${v}</b> ${n}</span>`).join('')}</div>` + ligne('tous', 'Prendre le commandement', `${T.length} troupe${T.length > 1 ? 's' : ''} répond${T.length > 1 ? 'ent' : ''} à l’appel`, null, 'fort:prendre', '') : '<p>Aucune troupe ne campe ici.</p>';
    h += ligne('fanion', 'Rassembler l’armée ici', 'Toutes tes troupes reviennent devant la porte', null, 'fort:rappel', '') + ligne('archer', 'Garnir les murs', 'Archers et hoplites du fort montent au chemin de ronde', null, 'fort:murs', T.some(b => /arc|inf/.test(b.T.famille) && !b.haut) ? '' : 'Aucun archer ni hoplite ne campe ici') + ligne('fanion', 'Point de ralliement', f.ral ? 'Fixé. Les recrues du fort s’y rendent' : 'Les recrues se rangent devant la porte', null, 'ralliement', '');
    h += ligne('croix', 'Démolir', 'Le fort et ce qu’il abrite. La moitié du prix est rendue', null, 'raser', ''); return [f.nom, cle, h];
  },
  agirFort(a, k, f) {
    const j = this.jeu, refaire = () => { this.cleMenu = ''; this.peindreMenu(); }; if (a === 'fort:retour') { this.caseF = undefined; return this.ouvrirBati(f.fo); } if (a === 'fort:voir') { const b = j.garnisonDe(f).find(b => b.fi === +k); return b && this.ouvrirBati(b); } if (a === 'fort:case') { this.caseF = this.caseF === +k ? undefined : +k; this.son.jouer('choix'); return refaire(); }
    if (a === 'fort:batir') { const b = j.installer(f, this.caseF, k); this.son.jouer(b ? 'chantier' : 'non'); if (b) { const V = this.batisseurs(b.x, b.z, 3); for (const v of V) { v.ordre = 'garder'; v.route = []; j.batir(v, b); } if (!V.length) this.message('Il te faut un habitant pour bâtir : forme-le à l’académie.'); this.fx.onde(b.x, b.z, b.r, [1, .82, .35], .8); this.caseF = undefined; } return refaire(); }
    if (a === 'former@fort') { const b = j.garnisonDe(f).filter(b => b.pret && BATIS[b.genre].forme.includes(k)).sort((p, q) => p.file.length - q.file.length)[0], n = b && j.bloqueFormer(b, k), ok = b && j.former(b, k); this.son.jouer(ok ? 'valider' : 'non'); if (!ok && n) this.message(n + '.'); return refaire(); }
    if (a === 'fort:prendre') { const L = j.troupesDe(f); this.fermerMenu(); this.choisir(L); if (L[0]) this.voix(L[0]); return; } if (a === 'fort:murs') { const n = j.posterFort(f, j.troupesDe(f).filter(b => /arc|inf/.test(b.T.famille) && !b.haut && !b.T.hero).sort((p, q) => (p.T.famille === 'arc' ? 0 : 1) - (q.T.famille === 'arc' ? 0 : 1)).slice(0, 4)); this.son.jouer(n ? 'ordre' : 'non'); this.message(n ? 'Tes hommes montent sur les murs.' : 'Personne ne peut monter.'); return this.fermerMenu(); } if (a === 'fort:rappel') { const n = j.rappelerAuFort(f); this.son.jouer(n ? 'ordre' : 'non'); this.message(n ? 'Toute l’armée rentre au fort.' : 'Aucune troupe à rappeler.'); return this.fermerMenu(); }
    if (a === 'fort:eau') { this.commencerTrace('aqueduc', f); return; }
    if (a === 'fort:agrandir') { if (!j.agrandir(f)) this.son.jouer('non'); return refaire(); }
  },
};
const ICONE = { hoplite: 'casque', myrmidon: 'epee', archer: 'arc', cavalier: 'cheval', char: 'char', garde: 'casque', dardanien: 'epee', archerTroyen: 'arc', amazone: 'cheval', charT: 'char', caserne: 'casque', archerie: 'arc', haras: 'cheval' }, COURT = { caserne: 'Hoplites', archerie: 'Archers', haras: 'Écuries', forge: 'Forge', hospice: 'Asclépios' };
void THREE; void hauteur;
