// Le fort : hors de la cité, une enceinte où l'on installe les bâtiments de l'armée et d'où l'on mène ses troupes.
import * as THREE from '../lib/three.module.min.js';
import { BATIS } from './cite.js'; import { TYPES, majPassages, poserPortes } from './bataille.js'; import { PLANS, maille } from './bati.js'; import { HTOUR } from './reseau.js';
import { fort as plan3D, planFort, emplacement, battantFort, PAS_F, RUE, CH, HT, HK, EC, ECS, KP, KL } from './forts.js';
import { hauteur, sol, bloque, obstacle, cote, fleuve, dansEnceinte, pres_, BX, BZ, TROIE, BASE, MOULINS, PONT, GUES, SOURCES } from './monde.js';

const S = Math.sin, C = Math.cos, D6 = planFort(6).D, D9 = planFort(9).D, W6 = planFort(6).W, ZP = planFort(6).zp, RECUL = (D9 - D6) / 2; export const FOND9 = -D6 / 2 - RECUL * 2;
export const EF = .80, ARMEE = ['caserne', 'archerie', 'haras', 'forge', 'hospice'], AGRANDIR = { pierre: 620, bois: 260, or: 420 }, FO_ARR = 8.5; // le donjon déborde derrière le mur du fond
BATIS.fort = { nom: 'Fort', cout: { bois: 340, pierre: 480, or: 160 }, pv: 14000, temps: 75, r: 33, h: 21, forme: [], cat: 'armee', role: 'Une forteresse hors de la cité : quatre portes, un donjon, des machines de guerre, et six emplacements pour ton armée' };
PLANS.fort = () => plan3D(6, 0); PLANS.fortG = () => { const B = plan3D(9, 1), g = B.geo(); g.translate(0, 0, -RECUL); return { geo: () => g }; };

const monde = (f, u, v) => [f.x + u * C(f.ry) + v * S(f.ry), f.z - u * S(f.ry) + v * C(f.ry)], versLocal = (f, x, z) => { const a = x - f.x, b = z - f.z; return [a * C(f.ry) - b * S(f.ry), a * S(f.ry) + b * C(f.ry)]; };
const fond = f => f.n9 ? -D6 / 2 - RECUL * 2 : -D6 / 2;
// à quelle distance du rectangle (négatif : dedans) ; z0 : le mur du fond
const ecart = (u, v, z0) => { const a = Math.abs(u) - W6 / 2, b = v > 0 ? v - D6 / 2 : z0 - v; return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); };
export const places = f => planFort(f.n9 ? 9 : 6).E.map(([u, v]) => monde(f, u, v - (f.n9 ? RECUL : 0)));
// ce qui barre le passage : [u, v, rayon], avec un vide à chacune des quatre portes
export const mursFort = n9 => {
  const L = [], w = W6 / 2, d = D6 / 2, z0 = n9 ? -d - RECUL * 2 : -d, m = (u, v, r = 1.5) => L.push([u, v, r]); for (let u = 10.4; u <= w; u += 1.7) for (const s of [-1, 1]) { m(s * u, d); m(s * u, z0); } for (let v = z0; v <= d; v += 1.7) if (Math.abs(v - ZP) > 6) for (const s of [-1, 1]) m(s * w, v);
  for (const s of [-1, 1]) { m(s * w, d, 4.7); m(s * w, z0, 4.7); m(s * 7.2, d + .5, 4.0); m(s * 9.6, d, 1.6); for (const e of [-1, 1]) { m(s * w, ZP + e * 4.6, 2.2); m(s * (w - 1.0), ZP + e * 4.7, 1.8); m(s * (w + 1.5), ZP + e * 4.7, 1.8); } for (const v of [3.2, .2, -2.8, -5.6]) m(s * 5.1, z0 - 1.6 + v, 2.5); if (n9) m(s * w, ZP - PAS_F - RUE / 2 - 1.6, 4.2); } return L;
};
// les machines : [u, hauteur, v, sorte]
const machines = n9 => { const w = W6 / 2, d = D6 / 2, z0 = n9 ? -d - RECUL * 2 : -d, h = HT[n9 ? 1 : 0] + 1.25, L = [[-w, h, d, 'scorpion'], [w, h, d, 'scorpion'], [-w, h, z0, n9 ? 'scorpion' : 'guet'], [w, h, z0, n9 ? 'scorpion' : 'guet'], [0, HK, z0 - 1.6, 'catapulte']]; if (n9) for (const s of [-1, 1]) L.push([s * w, HT[1] - .3, ZP - PAS_F - RUE / 2 - 1.6, 'catapulte']); return L; };
// les quatre portes : [u, v, cap, demi-largeur, naissance de l'arc]
const portesDe = n9 => { const w = W6 / 2, d = D6 / 2, z0 = n9 ? -d - RECUL * 2 : -d; return [[0, d, 0, EC, 4.2], [w, ZP, Math.PI / 2, ECS, 3.4], [-w, ZP, -Math.PI / 2, ECS, 3.4], [0, z0 - 1.6 - KP + .9, Math.PI, ECS, 3.5]]; };

export const Fort = {
  get forts() { return this.batis.filter(b => b.genre === 'fort' && !b.mort); },
  dansFort(f, x, z, m = 0) { const [u, v] = versLocal(f, x, z); return ecart(u, v, fond(f)) < m; },
  // peut-on élever un fort ici ? on réserve d'emblée la place du troisième rang
  peutFort(x, z, ry) {
    if (this.forts.length > 2) return 'Trois forts suffisent'; const f = { x, z, ry }, z9 = -D6 / 2 - RECUL * 2 - FO_ARR + 2, e = (a, b) => { const [u, v] = versLocal(f, a, b); return ecart(u, v, z9); }, coins = [[-W6 / 2, z9], [W6 / 2, z9], [-W6 / 2, D6 / 2], [W6 / 2, D6 / 2]].map(([u, v]) => monde(f, u, v)), K = this.grec ? 1 : 0;
    if (Math.hypot(x - BASE.donjon[0], z - BASE.donjon[1]) < 66 || coins.some(([a, b]) => dansEnceinte(a, b, K)) || dansEnceinte(x, z, K)) return 'Un fort se bâtit hors de la cité'; for (const [a, b] of coins) { if (Math.abs(a) > BX - 6 || b < -BZ + 8) return 'Hors du territoire'; if (b > cote(a) - 9) return 'Trop près de la mer'; if (Math.hypot(a - TROIE.x, b - TROIE.z) < TROIE.r + (this.grec ? 26 : 8)) return this.grec ? 'Trop près de Troie' : 'Trop près des murs'; }
    for (const b of this.batis) if (e(b.x, b.z) < (b.genre === 'fort' ? 40 : b.genre === 'hutte' ? 15 : b.trace ? 2.5 : b.r + 1.5)) return b.camp ? 'Trop près d’un bâtiment' : 'Trop près de l’ennemi'; for (const [a, b] of MOULINS) if (e(a, b) < 8) return 'Trop près du sanctuaire'; for (const m of this.M.mines) if (e(m.x, m.z) < 5) return 'Trop près de la mine'; for (const m of this.M.carrieres) if (e(m.x, m.z) < 6) return 'Trop près de la carrière';
    if (e(PONT.x, PONT.z) < 17) return 'Il faut laisser le pont libre'; if (GUES.some(g => e(g.x, g.z) < 13)) return 'Il faut laisser le gué libre'; if (SOURCES.some(q => e(q[0], q[1]) < 5)) return 'La source gêne'; if (coins.some(([a, b]) => pres_(a, b, 4)) || pres_(x, z, 32)) return 'Un lieu sacré gêne';
    let m = 99, M = -99; for (let u = -W6 / 2; u <= W6 / 2 + .1; u += W6 / 8) for (let v = z9; v <= D6 / 2 + 2; v += 5) { const [a, b] = monde(f, u, v), h = sol(a, b); if (fleuve(a, b) < 13) return 'Trop près de l’eau'; m = Math.min(m, h); M = Math.max(M, h); } if (m < .8) return 'Trop près de l’eau'; if (M - m > 12) return 'Le terrain est trop en pente';
    const A = this.arbresFort(f, z9); if (A.length > 400) return 'Trop d’arbres : coupe-les d’abord'; for (let u = -W6 / 2; u <= W6 / 2; u += 2) for (let v = z9; v <= D6 / 2; v += 2) { const [a, b] = monde(f, u, v); if (bloque(a, b) && !A.some(q => Math.hypot(q.x - a, q.z - b) < 2.4) && !this.auTissu(a, b)) return 'Un obstacle gêne'; } return '';
  },
  arbresFort(f, z0, m = 2.5) { return this.M.arbres.filter(a => { const [u, v] = versLocal(f, a.x, a.z); return Math.abs(u) < 48 && Math.abs(v) < 60 && ecart(u, v, z0) < m; }); },
  debroussailler(f, z0) { const F = this.M.foret?.liste; if (!F) return; for (let i = F.length - 1; i >= 0; i--) if (/^buisson/.test(F[i].esp)) { const [u, v] = versLocal(f, F[i].x, F[i].z); if (Math.abs(u) < 48 && Math.abs(v) < 60 && ecart(u, v, z0) < 1.5) F.splice(i, 1); } },
  faceFort() { return BASE.face > 0 ? 0 : Math.PI; },
  // l'aire devant la porte, où les recrues se rangent
  parade(f, k = 0) { const [x, z] = monde(f, ((k % 5) - 2) * 6.5, D6 / 2 + 17 + (k / 5 | 0) * 7); return [x, z]; },
  garnisonDe(f) { return this.batis.filter(b => b.fo === f && !b.mort).sort((a, b) => a.fi - b.fi); },
  // installer un bâtiment d'armée sur un emplacement
  installer(f, i, genre, gratuit) {
    if (!f?.pret && !gratuit || i >= (f.n9 ? 9 : 6) || this.garnisonDe(f).some(b => b.fi === i) || !ARMEE.includes(genre)) return null; if (!gratuit) { if (this.manque(BATIS[genre].cout)) return null; this.payer(BATIS[genre].cout); } const [x, z] = places(f)[i], b = this.construire(genre, x, z, f.ry, gratuit === true ? true : 'chantier', f); if (b) { b.fo = f; b.fi = i; b.jarre = 1; this.marquer(f); } return b;
  },
  bloqueAgrandir(f) {
    if (f.n9) return 'Le fort est déjà au plus grand'; const m = this.manque(AGRANDIR); if (m) return m; const z6 = -D6 / 2 - FO_ARR + 2, z9 = z6 - RECUL * 2; for (const b of this.batis) { if (b === f || b.fo === f) continue; const [u, v] = versLocal(f, b.x, b.z); if (v < z6 + 1 && ecart(u, v, z9) < (b.trace ? 2 : b.r)) return 'Quelque chose gêne derrière le fort'; } return '';
  },
  agrandir(f, gratuit) {
    if (f.n9 || !gratuit && this.bloqueAgrandir(f)) return false; if (!gratuit) this.payer(AGRANDIR); f.n9 = 1; for (const a of this.arbresFort(f, fond(f))) this.abattre(a, true); { const [x, z] = monde(f, 0, -D6 / 2 - RECUL); this.M.preparer(x, z, 34, null, f.y); }
    for (const [x, z, r] of f.occ) obstacle(x, z, r, -1); this.murer(f); this.M.detacher(f.mesh); f.mesh.geometry = this.geos.fortG ??= PLANS.fortG().geo(); this.M.fixer(f.mesh); const k = f.pv / f.max; f.max = 26000; f.pv = f.max * k; majPassages(f.x, f.z, 64); this.nommerFort(f); if (f.pret) this.armerFort(f);
    if (!gratuit) { this.etoiler(f, 34, 24); this.son.jouer('eclat', f.x, f.z); this.son.jouer('hourra', f.x, f.z); this.dire('info', 'Une citadelle de marbre : neuf emplacements, quatre scorpions et trois catapultes.'); } return true;
  },
  murer(f) { f.occ = mursFort(f.n9).map(([u, v, r]) => [...monde(f, u, v), r]); for (const [x, z, r] of f.occ) obstacle(x, z, r, 1); },
  nommerFort(f) { f.nom = f.n9 ? 'Citadelle' : 'Fort'; },
  /* ----- ce qui vit sur les murs : machines, portes qui s'ouvrent et se ferment, chemin de ronde ----- */
  armerFort(f) {
    const veilleurs = f.ronde ? this.bats.filter(b => b.ro === f.ronde && b.haut) : []; this.desarmerFort(f); const w = W6 / 2, d = D6 / 2, z0 = fond(f), Y = f.y;
    f.armes = machines(f.n9).map(([u, h, v, K], i) => { const [x, z] = monde(f, u, v), a = { arme: K, x, z, y: Y + h - HTOUR[K], tir: Math.random() * 2, camp: 1, ry: f.ry + Math.atan2(u, v) }, e = { scorpion: 'e_scorpion', catapulte: 'e_catapulte' }[K]; if (e) { const g = a.engin = maille(this.geos[e] ??= PLANS[e]().geo(), x, Y + h + .05, z, a.ry); g.scale.setScalar(K === 'catapulte' ? 1.75 : 1.7); if (K === 'catapulte') { const q = a.bras = maille(this.geos.e_bras ??= PLANS.e_bras().geo(), 0, .55, .1); q.rotation.x = -1.25; g.add(q); } g.traverse(q => q.userData.mobile = true); this.sc.add(g); } void i; return a; });
    f.portes = portesDe(f.n9).map(([u, v, c, e, h]) => { const [x, z] = monde(f, u, v), g = new THREE.Group(), ry = f.ry + c, s = { x, z, fortP: f, ouv: 1, ferme: false, seuil: [], battants: [], groupe: g }; g.position.set(x, Y, z); g.rotation.y = ry; for (const q of [-1, 1]) { const k = 'battant' + e, m = maille(this.geos[k] ??= battantFort(e, h).geo(), q * e, 0, 0, q > 0 ? Math.PI : 0); m.userData.mobile = true; g.add(m); s.battants.push([m, q]); } this.sc.add(g); for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) s.seuil.push([x + C(ry) * i + S(ry) * j, z - S(ry) * i + C(ry) * j, .8]); return s; });
    (this.portes ??= []).push(...f.portes); poserPortes(this.portes); for (const s of f.portes) majPassages(s.x, s.z, 8);
    // le tour des murs, à hauteur de merlons ; deux escaliers y montent depuis la place d'armes
    const P = [], pas = (a, b, nu, nv, ok) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.75)); for (let i = 0; i < n; i++) { const t = i / n, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t, [x, z] = monde(f, u + nu * .4, v + nv * .4), nx = nu * C(f.ry) + nv * S(f.ry), nz = -nu * S(f.ry) + nv * C(f.ry); P.push([x, z, Y + CH + .02, nx, nz, ok(u, v) ? 1 : 0, P.length]); } }, li = u => Math.abs(u) > 11.4 && Math.abs(u) < w - 5.2, lz = v => Math.abs(v - ZP) > 7.4 && v < d - 5.2 && v > z0 + 5.2 && !(f.n9 && Math.abs(v - (ZP - PAS_F - RUE / 2 - 1.6)) < 4.6);
    pas([-w, d], [w, d], 0, 1, li); pas([w, d], [w, z0], 1, 0, (u, v) => lz(v)); pas([w, z0], [-w, z0], 0, -1, li); pas([-w, z0], [-w, d], -1, 0, (u, v) => lz(v));
    this.ajouterRonde(P, [-1, 1].map(s => { const a = monde(f, s * 10.8, d - 2.35), b = monde(f, s * 21.2, d - 2.35), c = monde(f, s * 21.2, d + .3); return [[a[0], a[1], null], [b[0], b[1], Y + CH], [c[0], c[1], Y + CH + .02]]; }), f); for (const b of veilleurs) this.surLeMur(f, b); this.marquer(f);
  },
  desarmerFort(f) {
    for (const a of f.armes || []) if (a.engin) this.sc.remove(a.engin); f.armes = null; if (f.portes) { for (const s of f.portes) { this.sc.remove(s.groupe); if (s.ferme) for (const o of s.seuil) obstacle(...o, -1); } this.portes = this.portes.filter(s => s.fortP !== f); poserPortes(this.portes); for (const s of f.portes) majPassages(s.x, s.z, 8); f.portes = null; } if (f.ronde) { this.perdreRonde({ ronde: f.ronde, x: f.x, z: f.z }); f.ronde = null; } for (const m of f.marques || []) this.sc.remove(m); f.marques = null;
  },
  // les emplacements libres montrent leurs bornes d'or
  marquer(f) { if (!f.pret) return; const L = places(f); f.marques ??= L.map(([x, z]) => { const m = maille(this.geos.emplacement ??= emplacement().geo(), x, f.y + .30, z, f.ry); m.castShadow = false; this.sc.add(m); return m; }); const G = this.garnisonDe(f); f.marques.forEach((m, i) => { m.visible = !G.some(b => b.fi === i); }); },
  tenirFort(f, dt) { if (!f.armes) return; for (const a of f.armes) this.servirTour(a, dt); f.tM = (f.tM || 0) - dt; if (f.tM <= 0) { f.tM = 1; this.marquer(f); } },
  // des archers prennent place sur les murs, face à la plaine
  posterFort(f, L) { let n = 0; if (!f.ronde) return 0; for (const b of L) if (this.monter(b, f.ronde, ...monde(f, (n % 2 ? 1 : -1) * 16, D6 / 2))) n++; return n; },
  garnirFort(f, k) { return f.ronde ? this.surLeMur(f, this.creer(k, 1, ...this.parade(f), f.ry)) : null; },
  // une troupe prise à sa place, sans passer par l'escalier
  surLeMur(f, b) {
    const ro = f.ronde, [x0, z0] = monde(f, 0, D6 / 2), I = ro.P.map((p, i) => [Math.hypot(p[0] - x0, p[1] - z0), i]).filter(q => ro.P[q[1]][5] && !ro.occ[q[1]]).sort((a, b) => a[0] - b[0]).map(q => q[1]); this.liberer(b); b.ordre = 'rempart'; b.ro = ro; b.haut = true; b.route = []; b.postes = []; b.esc = ro.marches[0]; b.membres.forEach((a, i) => { const j = I[i], p = ro.P[j]; if (!p) return; ro.occ[j] = b; a.sur = true; a.etat = 'vif'; a.ty = 0; a.post = a.ri = j; a.rail = null; a.bas = false; [a.x, a.z, a.y] = p; a.cap = Math.atan2(p[3], p[4]); }); [b.x, b.z] = b.esc.pied; b.poste = [b.x, b.z]; return b;
  },
  // le premier jour, un fort attend déjà devant la cité
  fonderFort(x0, z0, L) {
    const ry = this.faceFort(); let b = null, m = 1e9; this.fonde_ = 1; for (let z = z0 - 90; z <= z0 + 90; z += 5) for (let x = -170; x <= 170; x += 5) { const d = Math.hypot(x - x0, z - z0) + .25 * Math.abs(x); if (d < m && !this.peutFort(x, z, ry)) { m = d; b = [x, z]; } } this.fonde_ = 0; if (!b) return null; const f = this.construire('fort', ...b, ry, true); L.forEach((g, i) => this.installer(f, i, g, true)); if (f) this.garnirFort(f, this.grec ? 'archer' : 'archerTroyen'); return f;
  },
  // les troupes qui campent au fort ou devant sa porte
  troupesDe(f) { return this.bats.filter(b => { if (!b.camp || b.civ || b.mort || !b.membres.length || b.cache) return false; const [x, z] = b.centre(); return this.dansFort(f, x, z, 28); }); },
  rappelerAuFort(f) { const L = this.bats.filter(b => b.camp && !b.civ && !b.mort && b.membres.length && !b.cache && b.ordre !== 'rempart'); L.forEach((b, i) => b.aller(...this.parade(f, i), f.ry)); return L.length; },
};

/* ----- la fiche du fort ----- */
export const FortVue = {
  ficheFort(j, f, ligne) {
    const G = j.garnisonDe(f), N = f.n9 ? 9 : 6, T = j.troupesDe(f), P = {}; for (const b of T) (P[b.T.nom] ??= [0, b.type, 0])[0]++, P[b.T.nom][2] += b.membres.length; const sel = this.caseF !== undefined && this.caseF < N && !G.some(b => b.fi === this.caseF) ? this.caseF : -1, m = j.bloqueAgrandir(f), ico = this.ico, F = new Map(); for (const b of G) if (b.pret) for (const k of BATIS[b.genre].forme) { const q = F.get(k); if (!q || q.file.length > b.file.length) F.set(k, b); }
    const cle = 'fort' + N + sel + f.pret + (f.pv / f.max * 20 | 0) + G.map(b => b.fi + b.genre + b.pret + (b.pret ? '' : b.avance * 12 | 0) + b.file.map(q => q.type || q.am).join('.')).join() + Object.entries(P).map(([k, v]) => k + v[0] + '.' + v[2]).join() + ['bois', 'pierre', 'or', 'nour'].map(k => j[k] / 10 | 0).join() + [...F].map(([k, b]) => j.bloqueFormer(b, k)).join() + m + !!f.ral; let h = '';
    if (!f.pret) return [f.nom, cle, '<p>Les ouvriers dressent la forteresse. C’est un long chantier : envoie du monde. Ensuite, tu y installeras tes bâtiments d’armée.</p>'];
    h += `<div class="fortin" role="group" aria-label="Emplacements du fort">${Array.from({ length: N }, (_, i) => { const b = G.find(b => b.fi === i); return b ? `<button data-a="fort:voir" data-k="${i}" class="pris"><span>${ico(ICONE[b.genre] || b.genre)}</span><b>${COURT[b.genre]}</b>${!b.pret ? `<i><u style="width:${Math.round(b.avance * 100)}%"></u></i>` : b.file.length ? `<em>${b.file.length}</em>` : ''}</button>` : `<button data-a="fort:case" data-k="${i}" class="libre" aria-pressed="${i === sel}" aria-label="Emplacement libre"><span>+</span></button>`; }).join('')}</div>`;
    h += `<p class="dore">${f.n9 ? 'Quatre scorpions, trois catapultes' : 'Deux scorpions, une catapulte, des archers aux tours'}. Les quatre portes se ferment à l’ennemi.</p>`; if (sel >= 0) h += '<h3>Installer ici</h3>' + ARMEE.map(k => ligne(k, BATIS[k].nom, BATIS[k].role, BATIS[k].cout, 'fort:batir', j.manque(BATIS[k].cout))).join(''); else if (!G.length) h += '<p>Touche un emplacement pour y installer une caserne, des archers, des écuries, une forge ou un autel.</p>';
    if (F.size) h += '<h3>Recruter</h3>' + [...F].map(([k, b]) => ligne(k, TYPES[k].nom, TYPES[k].role, TYPES[k].cout, 'former@fort', j.bloqueFormer(b, k))).join('');
    h += '<h3>Troupes au fort</h3>'; h += T.length ? `<div class="presents">${Object.entries(P).map(([n, [c, k, v]]) => `<span>${ico(ICONE[k] || k)}<b>${v}</b> ${n}</span>`).join('')}</div>` + ligne('tous', 'Prendre le commandement', `${T.length} troupe${T.length > 1 ? 's' : ''} répond${T.length > 1 ? 'ent' : ''} à l’appel`, null, 'fort:prendre', '') : '<p>Aucune troupe ne campe ici.</p>';
    h += ligne('fanion', 'Rassembler l’armée ici', 'Toutes tes troupes reviennent devant la grande porte', null, 'fort:rappel', '') + ligne('archer', 'Garnir les murs', 'Archers et hoplites du fort montent au chemin de ronde', null, 'fort:murs', T.some(b => /arc|inf/.test(b.T.famille) && !b.haut) ? '' : 'Aucun archer ni hoplite ne campe ici') + ligne('fanion', 'Point de ralliement', f.ral ? 'Fixé. Les recrues du fort s’y rendent' : 'Les recrues se rangent devant la porte', null, 'ralliement', '');
    if (!f.n9) h += ligne('perle', 'Améliorer le fort', 'Une citadelle : neuf emplacements, marbre et or, deux tours, deux scorpions et deux catapultes de plus', AGRANDIR, 'fort:agrandir', m).replace('<button ', '<button class="embellir" '); h += ligne('croix', 'Démolir', 'Le fort et ce qu’il abrite. La moitié du prix est rendue', null, 'raser', ''); return [f.nom, cle, h];
  },
  agirFort(a, k, f) {
    const j = this.jeu, refaire = () => { this.cleMenu = ''; this.peindreMenu(); }; if (a === 'fort:retour') { this.caseF = undefined; return this.ouvrirBati(f.fo); } if (a === 'fort:voir') { const b = j.garnisonDe(f).find(b => b.fi === +k); return b && this.ouvrirBati(b); } if (a === 'fort:case') { this.caseF = this.caseF === +k ? undefined : +k; this.son.jouer('choix'); return refaire(); }
    if (a === 'fort:batir') { const b = j.installer(f, this.caseF, k); this.son.jouer(b ? 'chantier' : 'non'); if (b) { const V = this.batisseurs(b.x, b.z, 3); for (const v of V) { v.ordre = 'garder'; v.route = []; j.batir(v, b); } if (!V.length) this.message('Il te faut un habitant pour bâtir : forme-le à l’académie.'); this.fx.onde(b.x, b.z, b.r, [1, .82, .35], .8); this.caseF = undefined; } return refaire(); }
    if (a === 'former@fort') { const b = j.garnisonDe(f).filter(b => b.pret && BATIS[b.genre].forme.includes(k)).sort((p, q) => p.file.length - q.file.length)[0], n = b && j.bloqueFormer(b, k), ok = b && j.former(b, k); this.son.jouer(ok ? 'valider' : 'non'); if (!ok && n) this.message(n + '.'); return refaire(); }
    if (a === 'fort:prendre') { const L = j.troupesDe(f); this.fermerMenu(); this.choisir(L); if (L[0]) this.voix(L[0]); return; } if (a === 'fort:murs') { const n = j.posterFort(f, j.troupesDe(f).filter(b => /arc|inf/.test(b.T.famille) && !b.haut && !b.T.hero).sort((p, q) => (p.T.famille === 'arc' ? 0 : 1) - (q.T.famille === 'arc' ? 0 : 1)).slice(0, 4)); this.son.jouer(n ? 'ordre' : 'non'); this.message(n ? 'Tes hommes montent sur les murs.' : 'Personne ne peut monter.'); return this.fermerMenu(); } if (a === 'fort:rappel') { const n = j.rappelerAuFort(f); this.son.jouer(n ? 'ordre' : 'non'); this.message(n ? 'Toute l’armée rentre au fort.' : 'Aucune troupe à rappeler.'); return this.fermerMenu(); }
    if (a === 'fort:agrandir') { if (!j.agrandir(f)) this.son.jouer('non'); return refaire(); }
  },
};
const ICONE = { hoplite: 'casque', myrmidon: 'epee', archer: 'arc', cavalier: 'cheval', char: 'char', garde: 'casque', dardanien: 'epee', archerTroyen: 'arc', amazone: 'cheval', charT: 'char', caserne: 'casque', archerie: 'arc', haras: 'cheval' }, COURT = { caserne: 'Hoplites', archerie: 'Archers', haras: 'Écuries', forge: 'Forge', hospice: 'Asclépios' };
void THREE; void hauteur;
