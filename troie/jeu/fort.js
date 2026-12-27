// Le fort : hors de la cité, une enceinte où l'on installe les bâtiments de l'armée et d'où l'on mène ses troupes.
import * as THREE from '../lib/three.module.min.js';
import { BATIS } from './cite.js'; import { TYPES, majPassages } from './bataille.js'; import { PLANS } from './bati.js';
import { fort as plan3D, planFort, PAS_F } from './forts.js';
import { hauteur, sol, bloque, obstacle, cote, fleuve, dansEnceinte, pres_, BX, BZ, TROIE, BASE, MOULINS, PONT, GUES, SOURCES } from './monde.js';

const S = Math.sin, C = Math.cos, D6 = planFort(6).D, D9 = planFort(9).D, W6 = planFort(6).W, RECUL = (D9 - D6) / 2; export const FOND9 = -D6 / 2 - RECUL * 2;
export const EF = .80, ARMEE = ['caserne', 'archerie', 'haras', 'forge', 'hospice'], AGRANDIR = { pierre: 220, bois: 140, or: 120 };
BATIS.fort = { nom: 'Fort', cout: { bois: 180, pierre: 140 }, pv: 5600, temps: 30, r: 30, h: 8, forme: [], cat: 'armee', tir: 7.4, role: 'Hors de la cité : six emplacements pour tes bâtiments d’armée, et toutes tes troupes au même endroit' };
PLANS.fort = () => plan3D(6, 0); PLANS.fortG = () => { const B = plan3D(9, 1), g = B.geo(); g.translate(0, 0, -RECUL); return { geo: () => g }; };

const monde = (f, u, v) => [f.x + u * C(f.ry) + v * S(f.ry), f.z - u * S(f.ry) + v * C(f.ry)], versLocal = (f, x, z) => { const a = x - f.x, b = z - f.z; return [a * C(f.ry) - b * S(f.ry), a * S(f.ry) + b * C(f.ry)]; };
const fond = f => f.n9 ? -D6 / 2 - RECUL * 2 : -D6 / 2;
// à quelle distance du rectangle (négatif : dedans) ; z0 : le mur du fond
const ecart = (u, v, z0) => { const a = Math.abs(u) - W6 / 2, b = v > 0 ? v - D6 / 2 : z0 - v; return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); };
export const places = f => { const L = []; for (let r = 0; r < (f.n9 ? 3 : 2); r++) for (let c = -1; c <= 1; c++) L.push(monde(f, c * PAS_F, D6 / 2 - 13 - PAS_F * (r + .5))); return L; };
export const mursFort = n9 => { const L = [], w = W6 / 2, d = D6 / 2, z0 = n9 ? -d - RECUL * 2 : -d; for (let u = -w; u <= w; u += 1.7) { L.push([u, z0, 1.3]); if (Math.abs(u) > 4.6) L.push([u, d, 1.3]); } for (let v = z0; v <= d; v += 1.7) for (const s of [-1, 1]) L.push([s * w, v, 1.3]); for (const [u, v] of [[-w, z0], [w, z0], [-w, d], [w, d]]) L.push([u, v, 2.6]); return L; };

export const Fort = {
  get forts() { return this.batis.filter(b => b.genre === 'fort' && !b.mort); },
  dansFort(f, x, z, m = 0) { const [u, v] = versLocal(f, x, z); return ecart(u, v, fond(f)) < m; },
  // peut-on élever un fort ici ? on réserve d'emblée la place du troisième rang
  peutFort(x, z, ry) {
    if (this.forts.length > 2) return 'Trois forts suffisent'; const f = { x, z, ry }, z9 = -D6 / 2 - RECUL * 2, e = (a, b) => { const [u, v] = versLocal(f, a, b); return ecart(u, v, z9); }, coins = [[-W6 / 2, z9], [W6 / 2, z9], [-W6 / 2, D6 / 2], [W6 / 2, D6 / 2]].map(([u, v]) => monde(f, u, v)), K = this.grec ? 1 : 0;
    if (Math.hypot(x - BASE.donjon[0], z - BASE.donjon[1]) < 66 || coins.some(([a, b]) => dansEnceinte(a, b, K)) || dansEnceinte(x, z, K)) return 'Un fort se bâtit hors de la cité'; for (const [a, b] of coins) { if (Math.abs(a) > BX - 6 || b < -BZ + 8) return 'Hors du territoire'; if (b > cote(a) - 9) return 'Trop près de la mer'; if (Math.hypot(a - TROIE.x, b - TROIE.z) < TROIE.r + (this.grec ? 26 : 8)) return this.grec ? 'Trop près de Troie' : 'Trop près des murs'; }
    for (const b of this.batis) if (e(b.x, b.z) < (b.genre === 'fort' ? 40 : b.genre === 'hutte' ? 15 : b.trace ? 2.5 : b.r + 1.5)) return b.camp ? 'Trop près d’un bâtiment' : 'Trop près de l’ennemi'; for (const [a, b] of MOULINS) if (e(a, b) < 11) return 'Trop près du sanctuaire'; for (const m of this.M.mines) if (e(m.x, m.z) < 6.5) return 'Trop près de la mine'; for (const m of this.M.carrieres) if (e(m.x, m.z) < 6) return 'Trop près de la carrière';
    if (e(PONT.x, PONT.z) < 25) return 'Il faut laisser le pont libre'; if (GUES.some(g => e(g.x, g.z) < 18)) return 'Il faut laisser le gué libre'; if (SOURCES.some(q => e(q[0], q[1]) < 5)) return 'La source gêne'; if (coins.some(([a, b]) => pres_(a, b, 6)) || pres_(x, z, 34)) return 'Un lieu sacré gêne';
    let m = 99, M = -99; for (let u = -W6 / 2; u <= W6 / 2 + .1; u += W6 / 8) for (let v = z9; v <= D6 / 2 + 2; v += 5) { const [a, b] = monde(f, u, v), h = sol(a, b); if (fleuve(a, b) < 13) return 'Trop près de l’eau'; m = Math.min(m, h); M = Math.max(M, h); } if (m < .8) return 'Trop près de l’eau'; if (M - m > 9) return 'Le terrain est trop en pente';
    const A = this.arbresFort(f, z9); if (A.length > (this.fonde_ ? 400 : 170)) return 'Trop d’arbres : coupe-les d’abord'; for (let u = -W6 / 2; u <= W6 / 2; u += 2) for (let v = z9; v <= D6 / 2; v += 2) { const [a, b] = monde(f, u, v); if (bloque(a, b) && !A.some(q => Math.hypot(q.x - a, q.z - b) < 2.4) && !this.auTissu(a, b)) return 'Un obstacle gêne'; } return '';
  },
  arbresFort(f, z0, m = 2.5) { return this.M.arbres.filter(a => { const [u, v] = versLocal(f, a.x, a.z); return Math.abs(u) < 48 && Math.abs(v) < 60 && ecart(u, v, z0) < m; }); },
  debroussailler(f, z0) { const F = this.M.foret?.liste; if (!F) return; for (let i = F.length - 1; i >= 0; i--) if (/^buisson/.test(F[i].esp)) { const [u, v] = versLocal(f, F[i].x, F[i].z); if (Math.abs(u) < 48 && Math.abs(v) < 60 && ecart(u, v, z0) < 1.5) F.splice(i, 1); } },
  faceFort() { return BASE.face > 0 ? 0 : Math.PI; },
  // l'aire devant la porte, où les recrues se rangent
  parade(f, k = 0) { const [x, z] = monde(f, ((k % 5) - 2) * 6.5, D6 / 2 + 13 + (k / 5 | 0) * 7); return [x, z]; },
  garnisonDe(f) { return this.batis.filter(b => b.fo === f && !b.mort).sort((a, b) => a.fi - b.fi); },
  // installer un bâtiment d'armée sur un emplacement
  installer(f, i, genre, gratuit) {
    if (!f?.pret && !gratuit || i >= (f.n9 ? 9 : 6) || this.garnisonDe(f).some(b => b.fi === i) || !ARMEE.includes(genre)) return null; if (!gratuit) { if (this.manque(BATIS[genre].cout)) return null; this.payer(BATIS[genre].cout); } const [x, z] = places(f)[i], b = this.construire(genre, x, z, f.ry, gratuit === true ? true : 'chantier', f); if (b) { b.fo = f; b.fi = i; b.jarre = 1; } return b;
  },
  bloqueAgrandir(f) {
    if (f.n9) return 'Le fort est déjà au plus grand'; const m = this.manque(AGRANDIR); if (m) return m; const z6 = -D6 / 2, z9 = z6 - RECUL * 2; for (const b of this.batis) { if (b === f || b.fo === f) continue; const [u, v] = versLocal(f, b.x, b.z); if (v < z6 + 1 && ecart(u, v, z9) < (b.trace ? 2 : b.r)) return 'Quelque chose gêne derrière le fort'; } return '';
  },
  agrandir(f, gratuit) {
    if (f.n9 || !gratuit && this.bloqueAgrandir(f)) return false; if (!gratuit) this.payer(AGRANDIR); f.n9 = 1; for (const a of this.arbresFort(f, fond(f))) this.abattre(a, true); { const [x, z] = monde(f, 0, -D6 / 2 - RECUL); this.M.preparer(x, z, 27, null, f.y); }
    for (const [x, z, r] of f.occ) obstacle(x, z, r, -1); this.murer(f); this.M.detacher(f.mesh); f.mesh.geometry = this.geos.fortG ??= PLANS.fortG().geo(); this.M.fixer(f.mesh); const k = f.pv / f.max; f.max = 9000; f.pv = f.max * k; majPassages(f.x, f.z, 60); this.nommerFort(f);
    if (!gratuit) { this.fx.onde(f.x, f.z, 34, [1, .82, .4], 1.6); this.son.jouer('eclat', f.x, f.z); this.son.jouer('hourra', f.x, f.z); this.dire('info', 'Le fort a grandi : neuf emplacements, des murs de marbre et deux tours de plus.'); } return true;
  },
  murer(f) { f.occ = mursFort(f.n9).map(([u, v, r]) => [...monde(f, u, v), r]); for (const [x, z, r] of f.occ) obstacle(x, z, r, 1); },
  nommerFort(f) { f.nom = f.n9 ? 'Grand fort' : 'Fort'; },
  // les flèches partent de la tour la plus proche
  tourFort(f, c) { let m = 1e9, r = null; const z0 = fond(f); for (const [u, v] of [[-W6 / 2, z0], [W6 / 2, z0], [-W6 / 2, D6 / 2], [W6 / 2, D6 / 2]]) { const [x, z] = monde(f, u, v), d = Math.hypot(c.x - x, c.z - z); if (d < m) { m = d; r = [x, z]; } } return r; },
  // le premier jour, un fort attend déjà devant la cité
  fonderFort(x0, z0, L) {
    const ry = this.faceFort(); let b = null, m = 1e9; this.fonde_ = 1; for (let z = z0 - 90; z <= z0 + 90; z += 5) for (let x = -170; x <= 170; x += 5) { const d = Math.hypot(x - x0, z - z0) + .25 * Math.abs(x); if (d < m && !this.peutFort(x, z, ry)) { m = d; b = [x, z]; } } this.fonde_ = 0; if (!b) return null; const f = this.construire('fort', ...b, ry, true); L.forEach((g, i) => this.installer(f, i, g, true)); return f;
  },
  // les troupes qui campent au fort ou devant sa porte
  troupesDe(f) { return this.bats.filter(b => { if (!b.camp || b.civ || b.mort || !b.membres.length || b.cache) return false; const [x, z] = b.centre(); return this.dansFort(f, x, z, 26); }); },
  rappelerAuFort(f) { const L = this.bats.filter(b => b.camp && !b.civ && !b.mort && b.membres.length && !b.cache && b.ordre !== 'rempart'); L.forEach((b, i) => b.aller(...this.parade(f, i), f.ry)); return L.length; },
};

/* ----- la fiche du fort ----- */
export const FortVue = {
  ficheFort(j, f, ligne) {
    const G = j.garnisonDe(f), N = f.n9 ? 9 : 6, T = j.troupesDe(f), P = {}; for (const b of T) (P[b.T.nom] ??= [0, b.type, 0])[0]++, P[b.T.nom][2] += b.membres.length; const sel = this.caseF !== undefined && this.caseF < N && !G.some(b => b.fi === this.caseF) ? this.caseF : -1, m = j.bloqueAgrandir(f), ico = this.ico, F = new Map(); for (const b of G) if (b.pret) for (const k of BATIS[b.genre].forme) { const q = F.get(k); if (!q || q.file.length > b.file.length) F.set(k, b); }
    const cle = 'fort' + N + sel + f.pret + (f.pv / f.max * 20 | 0) + G.map(b => b.fi + b.genre + b.pret + (b.pret ? '' : b.avance * 12 | 0) + b.file.map(q => q.type || q.am).join('.')).join() + Object.entries(P).map(([k, v]) => k + v[0] + '.' + v[2]).join() + ['bois', 'pierre', 'or', 'nour'].map(k => j[k] / 10 | 0).join() + [...F].map(([k, b]) => j.bloqueFormer(b, k)).join() + m + !!f.ral; let h = '';
    if (!f.pret) return [f.nom, cle, '<p>Les ouvriers dressent l’enceinte. Ensuite, tu y installeras tes bâtiments d’armée.</p>'];
    h += `<div class="fortin" role="group" aria-label="Emplacements du fort">${Array.from({ length: N }, (_, i) => { const b = G.find(b => b.fi === i); return b ? `<button data-a="fort:voir" data-k="${i}" class="pris"><span>${ico(ICONE[b.genre] || b.genre)}</span><b>${COURT[b.genre]}</b>${!b.pret ? `<i><u style="width:${Math.round(b.avance * 100)}%"></u></i>` : b.file.length ? `<em>${b.file.length}</em>` : ''}</button>` : `<button data-a="fort:case" data-k="${i}" class="libre" aria-pressed="${i === sel}" aria-label="Emplacement libre"><span>+</span></button>`; }).join('')}</div>`;
    if (sel >= 0) h += '<h3>Installer ici</h3>' + ARMEE.map(k => ligne(k, BATIS[k].nom, BATIS[k].role, BATIS[k].cout, 'fort:batir', j.manque(BATIS[k].cout))).join(''); else if (!G.length) h += '<p>Touche un emplacement pour y installer une caserne, des archers, des écuries, une forge ou un autel.</p>';
    if (F.size) h += '<h3>Recruter</h3>' + [...F].map(([k, b]) => ligne(k, TYPES[k].nom, TYPES[k].role, TYPES[k].cout, 'former@fort', j.bloqueFormer(b, k))).join('');
    h += '<h3>Troupes au fort</h3>'; h += T.length ? `<div class="presents">${Object.entries(P).map(([n, [c, k, v]]) => `<span>${ico(ICONE[k] || k)}<b>${v}</b> ${n}</span>`).join('')}</div>` + ligne('tous', 'Prendre le commandement', `${T.length} troupe${T.length > 1 ? 's' : ''} répond${T.length > 1 ? 'ent' : ''} à l’appel`, null, 'fort:prendre', '') : '<p>Aucune troupe ne campe ici.</p>';
    h += ligne('fanion', 'Rassembler l’armée ici', 'Toutes tes troupes reviennent devant la porte', null, 'fort:rappel', '') + ligne('fanion', 'Point de ralliement', f.ral ? 'Fixé. Les recrues du fort s’y rendent' : 'Les recrues se rangent devant la porte', null, 'ralliement', '');
    if (!f.n9) h += ligne('perle', 'Améliorer le fort', 'Neuf emplacements au lieu de six, des murs de marbre et deux tours de plus', AGRANDIR, 'fort:agrandir', m).replace('<button ', '<button class="embellir" '); else h += '<p class="dore">Grand fort</p>'; h += ligne('croix', 'Démolir', 'Le fort et ce qu’il abrite. La moitié du prix est rendue', null, 'raser', ''); return [f.nom, cle, h];
  },
  agirFort(a, k, f) {
    const j = this.jeu, refaire = () => { this.cleMenu = ''; this.peindreMenu(); }; if (a === 'fort:retour') { this.caseF = undefined; return this.ouvrirBati(f.fo); } if (a === 'fort:voir') { const b = j.garnisonDe(f).find(b => b.fi === +k); return b && this.ouvrirBati(b); } if (a === 'fort:case') { this.caseF = this.caseF === +k ? undefined : +k; this.son.jouer('choix'); return refaire(); }
    if (a === 'fort:batir') { const b = j.installer(f, this.caseF, k); this.son.jouer(b ? 'chantier' : 'non'); if (b) { const V = this.batisseurs(b.x, b.z, 3); for (const v of V) { v.ordre = 'garder'; v.route = []; j.batir(v, b); } if (!V.length) this.message('Il te faut un habitant pour bâtir : forme-le à l’académie.'); this.fx.onde(b.x, b.z, b.r, [1, .82, .35], .8); this.caseF = undefined; } return refaire(); }
    if (a === 'former@fort') { const b = j.garnisonDe(f).filter(b => b.pret && BATIS[b.genre].forme.includes(k)).sort((p, q) => p.file.length - q.file.length)[0], n = b && j.bloqueFormer(b, k), ok = b && j.former(b, k); this.son.jouer(ok ? 'valider' : 'non'); if (!ok && n) this.message(n + '.'); return refaire(); }
    if (a === 'fort:prendre') { const L = j.troupesDe(f); this.fermerMenu(); this.choisir(L); if (L[0]) this.voix(L[0]); return; } if (a === 'fort:rappel') { const n = j.rappelerAuFort(f); this.son.jouer(n ? 'ordre' : 'non'); this.message(n ? 'Toute l’armée rentre au fort.' : 'Aucune troupe à rappeler.'); return this.fermerMenu(); }
    if (a === 'fort:agrandir') { this.son.jouer(j.agrandir(f) ? 'pret' : 'non'); return refaire(); }
  },
};
const ICONE = { hoplite: 'casque', myrmidon: 'epee', archer: 'arc', cavalier: 'cheval', char: 'char', garde: 'casque', dardanien: 'epee', archerTroyen: 'arc', amazone: 'cheval', charT: 'char', caserne: 'casque', archerie: 'arc', haras: 'cheval' }, COURT = { caserne: 'Hoplites', archerie: 'Archers', haras: 'Écuries', forge: 'Forge', hospice: 'Asclépios' };
void THREE; void hauteur;
