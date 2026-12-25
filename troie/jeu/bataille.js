// La bataille : bataillons, chevaux, chars, combats et vagues troyennes.
import * as THREE from '../lib/three.module.min.js';
import { formeT, hauteur, bloque, obstacle, surface, matiere, couvrir, decouvrir, cache, sol, FORT, TROIE, ALLIES, HUTTES, MOULINS, MINES, ENTREPOT, LX, LZ, lisse, mel } from './monde.js';
import { Cite, BATIS } from './cite.js';
import { Remparts } from './remparts.js';
import { Faune } from './faune.js';
import { HEROS } from './heros.js';
import { Histoire } from './histoire.js';
import { creerChars } from './chars.js';
export { BATIS };

export const TYPES = {
  hoplite:   { nom: 'Hoplites', famille: 'inf', geo: 'hoplite', n: 12, cout: { nour: 100, bois: 60 }, cmd: 1, pv: 104, deg: 15, vit: 4.4, portee: 2.6, cad: 1.25, temps: 12, bat: 'caserne', role: 'Lances longues, redoutables contre les chars et le Cyclope', contre: 2.4 },
  myrmidon:  { nom: 'Myrmidons', famille: 'inf', geo: 'myrmidon', n: 10, cout: { nour: 120, or: 80 }, cmd: 1, pv: 112, deg: 24, vit: 5.0, portee: 1.7, cad: 1.25, temps: 13, bat: 'caserne', role: 'Les guerriers d’Achille, terribles au corps à corps' },
  archer:    { nom: 'Archers crétois', famille: 'arc', geo: 'archer', n: 10, cout: { nour: 60, bois: 90, or: 30 }, cmd: 1, pv: 60, deg: 17, vit: 4.9, portee: 40, cad: 2.3, temps: 14, bat: 'archerie', role: 'Tirent de loin, montent sur la palissade' },
  cavalier:  { nom: 'Cavaliers thessaliens', famille: 'cav', geo: 'cavalier', n: 8, cout: { nour: 170, or: 130 }, cmd: 2, pv: 190, deg: 26, vit: 12.6, portee: 2.8, cad: 1.05, temps: 18, bat: 'haras', role: 'Rapides, ils renversent l’infanterie au galop', cheval: 1 },
  char:      { nom: 'Chars de guerre', famille: 'cav', geo: 'hoplite', n: 4, cout: { nour: 200, or: 160, bois: 90 }, cmd: 2, pv: 430, deg: 40, vit: 11.6, portee: 3.6, cad: 1.0, temps: 24, bat: 'haras', role: 'Deux chevaux, un cocher, un lancier : rien ne les arrête', cheval: 1, char: 1 },
  villageois:{ nom: 'Ouvriers', famille: 'civ', geo: 'villageois', n: 1, cout: { nour: 50 }, cmd: 0, pv: 90, deg: 6, vit: 4.5, portee: 1.6, cad: 1.4, temps: 6, role: 'Récolte, chasse, cultive et construit' },
  garde:     { nom: 'Gardes troyens', famille: 'inf', geo: 'garde', n: 11, pv: 74, deg: 13, vit: 4.1, portee: 2.7, cad: 1.4, pique: 1 },
  dardanien: { nom: 'Dardaniens', famille: 'inf', geo: 'dardanien', n: 12, pv: 64, deg: 14, vit: 4.7, portee: 1.7, cad: 1.4 },
  archerTroyen: { nom: 'Archers troyens', famille: 'arc', geo: 'archerTroyen', n: 9, pv: 48, deg: 11, vit: 4.6, portee: 35, cad: 2.6 },
  amazone:   { nom: 'Amazones', famille: 'cav', geo: 'amazone', n: 6, pv: 112, deg: 19, vit: 12.4, portee: 2.7, cad: 1.15, cheval: 1 },
  charT:     { nom: 'Chars troyens', famille: 'cav', geo: 'garde', n: 3, pv: 300, deg: 32, vit: 11.0, portee: 3.6, cad: 1.15, cheval: 1, char: 1 },
  cyclope:   { nom: 'Cyclope', famille: 'inf', geo: 'cyclope', n: 1, pv: 2500, deg: 125, vit: 3.8, portee: 4.8, cad: 2.4, echelle: 2.95, geant: 1 },
};
// les héros, sur leur char, à cheval ou à pied ; leurs noms et leurs dons viennent de heros.js
const H_CHAR = { pv: 2000, deg: 84, vit: 12.6, portee: 3.9, cad: .82, cheval: 1, char: 1 }, H_PIED = { pv: 1750, deg: 74, vit: 6.0, portee: 2.7, cad: .95, contre: 1.6, pique: 1 };
for (const [k, o] of Object.entries({ achille: { ...H_CHAR, deg: 94 }, agamemnon: H_CHAR, diomede: { ...H_CHAR, vit: 13.4 }, hector: { ...H_CHAR, pv: 3400, deg: 80, vit: 11.6, cad: .95 }, enee: H_CHAR, ulysse: { ...H_PIED, portee: 1.9, deg: 70, pique: 0 }, menelas: H_PIED, ajax: { ...H_PIED, pv: 2900, deg: 80, vit: 5.4, echelle: 1.42 }, paris: { pv: 1150, deg: 62, vit: 6.0, portee: 42, cad: 1.5, arc: 1 }, penthesilee: { pv: 1700, deg: 78, vit: 13.2, portee: 3.0, cad: .85, cheval: 1 } })) { const v = HEROS[k].v || {}; TYPES[k] = { nom: HEROS[k].nom, geo: k, n: 1, cout: 0, cmd: 0, hero: 1, famille: o.arc ? 'arc' : 'hero', ...o, pv: Math.round(o.pv * (v.pv || 1)), deg: Math.round(o.deg * (v.force || 1)) }; }
// mouvements de chaque unité ; attaque : [mouvement, durée, instant du coup]
const EPEE = [['tailleA', 1.05, .26], ['tailleB', 1.12, .30], ['tailleC', 1.25, .50]], LANCE = { repos: 'lanceRepos', garde: 'piques', marche: 'lanceMarche', course: 'lanceCourse', att: [['estoc', .95, .40]] }, ARC = { repos: 'repos', garde: 'repos', marche: 'marche', course: 'course', att: [['tir', 1.5, .96]] };
const MVT = {
  hoplite: LANCE, garde: LANCE, archer: ARC, archerTroyen: ARC, myrmidon: { repos: 'repos', garde: 'garde', marche: 'marche', course: 'course', att: EPEE }, ulysse: { repos: 'garde', garde: 'garde', marche: 'marche', course: 'course', att: EPEE }, menelas: LANCE, ajax: LANCE, paris: ARC, dardanien: { repos: 'gardeEpee', garde: 'garde', marche: 'marche', course: 'sprint', att: EPEE },
  villageois: { repos: 'vRepos', garde: 'vRepos', marche: 'vMarche', course: 'vCourse', att: [['tailleC', 1.25, .5]] },
  cyclope: { repos: 'geantRepos', garde: 'geantRepos', marche: 'geantMarche', course: 'geantMarche', att: [['geantFrappe', 2.1, 1.0]] },
};
const PAS = { marche: 1.5, course: 3.7, sprint: 4.1, lanceMarche: 1.5, lanceCourse: 3.7, geantMarche: 3.4, vMarche: 1.5, vCourse: 3.5, vPorteBois: 1.75, vPorteOr: 1.7 };
// instants où les sabots frappent, dans une foulée
const FOULEE = { walk: [[.02, .34], [.27, .30], [.52, .34], [.77, .30]], trot: [[.05, .62], [.55, .58]], canter: [[.04, .62], [.33, .85], [.55, .66]], gallop: [[.02, .80], [.13, .72], [.40, 1], [.52, .85]] };
const COUL = { joueur: [.030, .125, .46], ennemi: [.46, .055, .018], amazone: [.62, .34, .08], archerTroyen: [.50, .19, .04] };
export const dansTroie = (x, z, m = 0) => Math.hypot(x - TROIE.x, z - TROIE.z) < TROIE.r * formeT(Math.atan2(x - TROIE.x, z - TROIE.z)) - 1 + m && !(Math.abs(x) < 4 && z > TROIE.porte[1] - 1);
const R = Math.random, TAU = Math.PI * 2, angle = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; }, borne = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- chemins ---------- */
const PX = LX + 1, PZ = LZ + 1, libre = new Uint8Array(PX * PZ);
export function majPassages(cx, cz, r) { sale = true; const i0 = r ? Math.max(0, Math.floor((cx - r + LX) / 2) - 1) : 0, i1 = r ? Math.min(PX, Math.ceil((cx + r + LX) / 2) + 2) : PX, j0 = r ? Math.max(0, Math.floor((cz - r + LZ) / 2) - 1) : 0, j1 = r ? Math.min(PZ, Math.ceil((cz + r + LZ) / 2) + 2) : PZ; for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const x = i * 2 - LX, z = j * 2 - LZ; let ok = 1; for (const [a, b] of [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (bloque(x + a, z + b)) { ok = 0; break; } libre[j * PX + i] = ok; } majMarge(i0, i1, j0, j1); }
// dégagement : distance au premier mur, en cases de deux mètres (4 = large)
const marge = new Uint8Array(PX * PZ).fill(4);
const majMarge = (i0, i1, j0, j1) => { i0 = Math.max(0, i0 - 4); j0 = Math.max(0, j0 - 4); i1 = Math.min(PX, i1 + 4); j1 = Math.min(PZ, j1 + 4); for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) marge[j * PX + i] = libre[j * PX + i] ? 4 : 0; const m = (n, i, j) => { if (i < 0 || j < 0 || i >= PX || j >= PZ) return; const v = marge[j * PX + i] + 1; if (v < marge[n]) marge[n] = v; }; for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const n = j * PX + i; m(n, i - 1, j); m(n, i, j - 1); m(n, i - 1, j - 1); m(n, i + 1, j - 1); } for (let j = j1 - 1; j >= j0; j--) for (let i = i1 - 1; i >= i0; i--) { const n = j * PX + i; m(n, i + 1, j); m(n, i, j + 1); m(n, i + 1, j + 1); m(n, i - 1, j + 1); } };
const cel = (x, z) => [borne(Math.round((x + LX) / 2), 0, PX - 1), borne(Math.round((z + LZ) / 2), 0, PZ - 1)];
const estLibre = (x, z) => { const [i, j] = cel(x, z); return libre[j * PX + i] > 0; };
const vue = (x0, z0, x1, z1, large = 1) => { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .9); for (let i = 1; i <= n; i++) { const x = mel(x0, x1, i / n), z = mel(z0, z1, i / n), [a, b] = cel(x, z); if (marge[b * PX + a] < large || bloque(x, z)) return false; } return true; };
// rien entre les deux points, sans exiger de largeur
export const droit = (x0, z0, x1, z1) => { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .55); for (let i = 1; i <= n; i++) if (bloque(mel(x0, x1, i / n), mel(z0, z1, i / n))) return false; return true; };
// poches : cases libres mais coupées du reste du monde (entre deux nefs, derrière un rocher)
const zone = new Uint8Array(PX * PZ), pile = new Int32Array(PX * PZ); let sale = true;
const zones = () => { sale = false; zone.fill(0); for (const [x, z] of [[0, 104], [0, 60], [TROIE.place[0] + 6, TROIE.place[1] + 10]]) { const [i, j] = cel(x, z); let n = 0; for (let r = 0; r < 7 && !n; r++) for (let v = -r; v <= r && !n; v++) for (let u = -r; u <= r && !n; u++) { const k = (j + v) * PX + i + u; if (libre[k] && !zone[k]) { zone[k] = 1; pile[n++] = k; } else if (zone[k]) { r = 9; break; } } while (n) { const k = pile[--n]; for (const q of [k - 1, k + 1, k - PX, k + PX]) if (q >= 0 && q < zone.length && libre[q] && !zone[q]) { zone[q] = 1; pile[n++] = q; } } } };
const relie = (x, z) => { if (sale) zones(); const [i, j] = cel(x, z); return zone[j * PX + i] > 0; };
const isole = (x, z) => { if (sale) zones(); const [i, j] = cel(x, z); for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (zone[(j + v) * PX + i + u]) return false; return true; };
export function pointLibre(x, z) { if (relie(x, z)) return [x, z]; for (let r = 2; r < 40; r += 2) for (let k = 0; k < 16; k++) { const a = x + Math.cos(k / 16 * TAU) * r, b = z + Math.sin(k / 16 * TAU) * r; if (relie(a, b)) return [a, b]; } return [x, z]; }
export const longueur = (L, x, z) => { let s = 0; for (const [a, b] of L) { s += Math.hypot(a - x, b - z); x = a; z = b; } return s; };
const gS = new Float32Array(PX * PZ), de = new Int32Array(PX * PZ), vu = new Uint32Array(PX * PZ), GENE = [9, 1.7, .7, .22, 0]; let tour = 0;
export const ville = { fermee: true };
const TAS = 60000, tP = new Float32Array(TAS + 1), tN = new Int32Array(TAS + 1), clos = new Uint32Array(PX * PZ), VX = [1, -1, 0, 0, 1, 1, -1, -1], VZ = [0, 0, 1, -1, 1, -1, 1, -1];
export function chemin(x0, z0, x1, z1) {
  if (ville.fermee) { const a = dansTroie(x0, z0), b = dansTroie(x1, z1); if (a !== b) { const k = a ? 1 : -1, t = Math.atan2(x1 - TROIE.x, z1 - TROIE.z); if (b) { x1 = TROIE.x + Math.sin(t) * (TROIE.r + 9); z1 = TROIE.z + Math.cos(t) * (TROIE.r + 9); if (z1 < -196) z1 = -196; } else { x1 = 0; z1 = TROIE.porte[1] - 9; } } }
  [x1, z1] = pointLibre(x1, z1); if (vue(x0, z0, x1, z1, 2)) return [[x1, z1]]; const [a, b] = pointLibre(x0, z0); const [si, sj] = cel(a, b), [ti, tj] = cel(x1, z1), but = tj * PX + ti; tour++;
  let nt = 0; const push = (n, p) => { if (nt >= TAS) return; let i = nt++; while (i) { const q = (i - 1) >> 1; if (tP[q] <= p) break; tP[i] = tP[q]; tN[i] = tN[q]; i = q; } tP[i] = p; tN[i] = n; }; const pop = () => { const r = tN[0], p = tP[--nt], l = tN[nt]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= nt) break; if (c + 1 < nt && tP[c + 1] < tP[c]) c++; if (p <= tP[c]) break; tP[i] = tP[c]; tN[i] = tN[c]; i = c; } tP[i] = p; tN[i] = l; return r; };
  const s = sj * PX + si; gS[s] = 0; vu[s] = tour; clos[s] = 0; de[s] = -1; push(s, 0); let ok = false;
  while (nt) { const n = pop(); if (n === but) { ok = true; break; } if (clos[n] === tour) continue; clos[n] = tour; const i = n % PX, j = n / PX | 0, g0 = gS[n]; for (let k = 0; k < 8; k++) { const di = VX[k], dj = VZ[k], u = i + di, v = j + dj; if (u < 0 || v < 0 || u >= PX || v >= PZ) continue; const m = v * PX + u; if (!libre[m] || (di && dj && (!libre[j * PX + u] || !libre[v * PX + i]))) continue; const g = g0 + (di && dj ? 1.414 : 1) * (1 + GENE[marge[m]]); if (vu[m] !== tour || g < gS[m] - 1e-4) { vu[m] = tour; gS[m] = g; de[m] = n; const a_ = Math.abs(u - ti), b_ = Math.abs(v - tj); push(m, g + (a_ > b_ ? a_ + .414 * b_ : b_ + .414 * a_) * 1.18); } } }
  if (!ok) return [[x1, z1]]; const pts = [], mg = []; for (let n = but; n >= 0; n = de[n]) { pts.push([(n % PX) * 2 - LX, (n / PX | 0) * 2 - LZ]); mg.push(marge[n]); } pts.reverse(); mg.reverse(); pts.push([x1, z1]); mg.push(marge[but]);
  // on tend le fil, mais il garde ses distances avec les murs quand le passage le permet
  const L = []; let k = 0; let cx = x0, cz = z0; while (k < pts.length - 1) { let m = Math.min(pts.length - 1, k + 70); const mi = []; let q = 2; for (let i = k + 1; i <= m; i++) mi[i] = q = Math.min(q, mg[i]); while (m > k + 1 && !vue(cx, cz, ...pts[m], Math.max(1, mi[m]))) m--; L.push(pts[m]);[cx, cz] = pts[m]; k = m; } return L.length ? L : [[x1, z1]];
}
// largeur dégagée de part et d'autre d'un point, jusqu'à six mètres de chaque côté
const couloir = (x, z, cap) => { const c = Math.cos(cap), s = -Math.sin(cap); let t = 0; for (const k of [1, -1]) { let l = 0; while (l < 6 && !bloque(x + c * k * (l + .8), z + s * k * (l + .8))) l += .8; t += l; } return t; };
// places d'arrivée de plusieurs armées : toujours du même côté des murs que le point touché
export function repartir(x, z, L) { [x, z] = pointLibre(x, z); const P = []; const ok = (a, b) => estLibre(a, b) && vue(x, z, a, b) && P.every(p => Math.hypot(p[0] - a, p[1] - b) > 7); for (const [a, b] of L) { if (ok(a, b)) { P.push([a, b]); continue; } let m = 1e9, r = null; for (let d = 0; d < 34; d += 4) for (let k = 0; k < (d ? 14 : 1); k++) { const u = x + Math.cos(k / 14 * TAU) * d, v = z + Math.sin(k / 14 * TAU) * d, e = Math.hypot(u - a, v - b) + d * .3; if (e < m && ok(u, v)) { m = e; r = [u, v]; } } P.push(r || [x, z]); } return P; }

let compteur = 1;
class Bataillon {
  constructor(jeu, type, camp, x, z, cap = Math.PI, n) {
    this.id = compteur++; this.jeu = jeu; this.type = type; this.T = TYPES[type]; this.camp = camp; this.x = x; this.z = z; this.cap = cap; this.v = 0; this.ordre = 'garder'; this.poste = [x, z]; this.route = []; this.cible = null; this.pense = R() * .3; this.membres = []; this.cav = !!this.T.cheval; this.civ = this.T.famille === 'civ'; this.bonus = 0; this.age = 0; this.col = this.T.famille === 'arc' ? 5 : 6; this.trace = []; this.rg = []; this.rcol = 0; this.etroit = 0;
    const N = n || this.T.n; this.N = N; for (let i = 0; i < N; i++) this.membres.push(this.agent(i));
    const robes = this.T.hero ? [{ achille: 5, agamemnon: 4, diomede: 6, hector: 3, enee: 0, penthesilee: 5 }[type] ?? 1] : type === 'amazone' ? [6, 0, 5, 2, 6] : type === 'charT' ? [4, 3, 1] : [1, 2, 3, 4, 0, 1, 4, 6, 2]; const d = compteur * 3; this.membres.forEach((a, i) => { a.robe = robes[(i + d) % robes.length]; if (this.T.char) { a.ax = a.x - Math.sin(cap) * 2.9; a.az = a.z - Math.cos(cap) * 2.9; a.acap = cap; a.roue = 0; } }); this.forme = true;
  }
  agent(i) { const femme = this.civ && compteur % 2, TI = [[.62, .56, .44], [.50, .28, .10], [.34, .38, .20], [.66, .60, .48], [.46, .17, .10], [.40, .30, .18]][compteur % 6]; const [ox, oz] = this.place(i, false), c = Math.cos(this.cap), s = Math.sin(this.cap); const x = this.x + ox * c + oz * s, z = this.z - ox * s + oz * c; return { bat: this, camp: this.camp, T: this.T, i, x, z, y: hauteur(x, z), cap: this.cap, v: 0, vx: 0, vz: 0, pv: this.T.pv, etat: 'vif', cible: null, rech: R(), clA: this.cav ? 'selleRepos' : MVT[this.type].repos, clB: this.cav ? 'selleRepos' : MVT[this.type].repos, phA: 0, phB: R(), mx: 1, al: 'idle', alA: 'idle', chA: 0, chB: R(), chM: 1, tang: 0, roul: 0, cabre: 0, eclat: 0, id: compteur * 31 + i * 7, robe: 1, choc: -9, ech: (this.T.echelle || (this.civ ? 1.30 : this.T.char ? (this.T.hero ? 1.22 : 1.10) : this.T.hero ? (this.cav ? 1.12 : 1.46) : this.cav ? 1 : 1.13)) * (femme ? .97 : 1) * (.96 + R() * .08), t: 0, ty: 0, hs: 0, geo: femme ? 'villageoise' : this.T.geo, teinte: this.civ ? TI : null, charge: 0 }; }
  place(i, coin) { // position dans la formation : x latéral, z avant
    const N = this.forme ? Math.max(1, this.membres.length) : this.N; if (N === 1) return [0, 0];
    if (this.cav) { const lg = this.T.char ? 1.75 : 1; if (coin) { let r = 0, k = i; while (k >= 2 * r + 1) { k -= 2 * r + 1; r++; } return [(k - r) * 2.5 * lg, -r * 3.3 * lg]; } const w = this.T.char ? 2 : N > 9 ? 5 : 4, r = i / w | 0, dr = Math.min(w, N - r * w); return [((i % w) - (dr - 1) / 2) * 2.7 * lg, -r * 3.9 * lg * 1.1]; }
    const w = this.col, r = i / w | 0, dr = Math.min(w, N - r * w), e = this.ecart; return [((i % w) - (dr - 1) / 2) * e, -r * e * 1.1];
  }
  get ecart() { return this.T.famille === 'arc' ? 1.8 : 1.6; }
  get colMax() { return this.T.famille === 'arc' ? 5 : 6; }
  get prof() { return this.cav ? 0 : (Math.ceil(this.membres.length / this.col) - 1) * this.ecart * 1.1; }
  // chacun prend la place la plus proche dans la nouvelle formation : personne ne se croise
  ranger(cap) { const L = this.membres; if (L.length < 2 || this.cav) return; const s = Math.sin(cap), c = Math.cos(cap), w = this.col, O = L.map(a => ({ a, f: a.x * s + a.z * c, l: a.x * c - a.z * s })).sort((p, q) => q.f - p.f); let i = 0; for (let r = 0; r < O.length; r += w) for (const o of O.slice(r, r + w).sort((p, q) => p.l - q.l)) o.a.i = i++; }
  // point du chemin déjà parcouru, à une distance donnée derrière le meneur : [x, z, sin, cos]
  derriere(d) { let x = this.x, z = this.z, s = Math.sin(this.cap), c = Math.cos(this.cap); const T = this.trace; for (let k = T.length - 1; k >= 0 && d > 0; k--) { const [u, v] = T[k], l = Math.hypot(x - u, z - v); if (l < .05) continue; s = (x - u) / l; c = (z - v) / l; if (l >= d) return [x - s * d, z - c * d, s, c]; d -= l; x = u; z = v; } return [x, z, s, c]; }
  marquer() { const T = this.trace, q = T[T.length - 1]; if (!q || Math.hypot(q[0] - this.x, q[1] - this.z) > .8) { T.push([this.x, this.z]); if (T.length > 110) T.splice(0, 30); } }
  // départ : on se tourne vers la première étape, le premier rang devant
  partir() { const q = this.route[0]; if (!q || this.cav || this.membres.length < 2) return; const cap = Math.atan2(q[0] - this.x, q[1] - this.z), s = Math.sin(cap), c = Math.cos(cap); this.col = this.colMax; this.ranger(cap); this.cap = cap; const p = this.prof / 2, x = this.x + s * p, z = this.z + c * p; if (p && vue(this.x, this.z, x, z)) { this.x = x; this.z = z; } this.trace = []; for (let d = this.prof + 2; d > 0; d -= 1) { const u = this.x - s * d, v = this.z - c * d; if (droit(this.x, this.z, u, v)) this.trace.push([u, v]); } this.trace.push([this.x, this.z]); }
  get vivants() { return this.membres.length; }
  get pv() { let s = 0; for (const a of this.membres) s += a.pv; return s / (this.N * this.T.pv); }
  centre() { let x = 0, z = 0; for (const a of this.membres) { x += a.x; z += a.z; } const n = this.membres.length || 1; return [x / n, z / n]; }
  aller(x, z, cap) { [x, z] = pointLibre(x, z); if (this.jeu.quitterMur(this)) this.route = []; this.ordre = 'aller'; this.cible = null; this.poste = [x, z]; this.capFin = cap; for (const a of this.membres) a.cible = null; if (!this.cav) { this.recaler(x, z); this.marche = false; } this.route = chemin(this.x, this.z, x, z); }
  attaquer(c) { if (this.haut && this.T.famille === 'arc') { const [u, v] = c.membres ? c.centre() : [c.x, c.z], [x, z] = this.centre(); if (Math.hypot(u - x, v - z) - (c.r || 0) < this.jeu.portee(this) + 4) { this.cible = c; this.voulu = c; return; } } this.jeu.quitterMur(this); if (this.camp && c.membres && this.cav) this.jeu.son.jouer('charge', this.x, this.z); this.ordre = 'attaquer'; this.cible = c; this.passe = null; this.route = []; this.suivi = 0; if (!this.cav) { this.recaler(); this.marche = false; } }
  // le meneur repart du milieu de sa troupe, à la place d'un homme bien réel : jamais de l'autre côté d'un mur
  recaler(tx, tz) { if (this.haut) return; if (this.marche && tx !== undefined && this.route.length) { const e = Math.abs(angle(Math.atan2(tx - this.x, tz - this.z) - this.cap)); if (e < 1.2) return; } const [x, z] = this.centre(); let m = 1e9, r = null; for (const a of this.membres) { if (a.etat !== 'vif' || a.sur) continue; const d = (a.x - x) ** 2 + (a.z - z) ** 2; if (d < m) { m = d; r = a; } } if (r) [this.x, this.z] = estLibre(x, z) && droit(r.x, r.z, x, z) ? [x, z] : pointLibre(r.x, r.z); }
}

export class Jeu {
  constructor(M, fx, son, sc, ch, demo) {
    if (typeof ch === 'number') ch = { niv: ch, hero: 'achille', dieu: 'zeus', camp: 1 }; const niv = ch.niv; this.ch = ch; this.dieu = ch.dieu; this.dons = HEROS[ch.hero].v || {}; Object.assign(this, { M, fx, son, sc, niv }); this.prendreDons(); this.t = 0; this.or = [350, 260, 200][niv]; this.bois = [380, 300, 240][niv]; this.nour = [420, 320, 260][niv]; this.pierre = [220, 160, 120][niv]; this.am = { lames: 0, cottes: 0, fleches: 0, bardes: 0 }; this.budget = 0; this.geos = { ...M.geos }; this.gloire = 0; this.base = 14 + (this.dons.armee || 0); this.bats = []; this.corps = []; this.batis = []; this.tues = 0; this.pertes = 0; this.vague = 0; this.proch = [150, 115, 90][niv]; this.fin = null; this.evts = []; this.corT = 0; this.herosT = 0; this.tirs = 0; this.secousse = 0;
    this.acte = 0; this.t0 = 0; this.reserve = []; ville.fermee = true; if (!M.porte.fermee) M.porte.basculer(false); M.porte.ouvre = M.porte.vers = 0; majPassages(); this.demo = demo; if (demo) { this.moulins = []; this.donjon = this.tourN = { mort: true, x: 999, z: 999, r: 1 }; [['achille', 0, 0], ['cavalier', -9, 11], ['cavalier', 9, 11], ['char', 0, 24]].forEach(([t, x, z]) => { const b = this.creer(t, 1, -62 - z, 172 + x * .6, -Math.PI / 2); b.boucle = [x, z]; b.ordre = 'defile'; b.age = 0; }); return; }
    const B = (o) => { this.batis.push(o); return o; };
    this.donjon = B({ genre: 'donjon', nom: 'Pavillon d’Agamemnon', camp: 1, x: FORT.donjon[0], z: FORT.donjon[1], r: 11.5, pv: 6500, max: 6500, h: 13, mesh: M.donjonMesh, chute: 1.6, pret: true, file: [], y: FORT.h });
    this.tourN = { genre: 'tour', nom: 'Palais de Priam', camp: 0, x: TROIE.palais[0], z: TROIE.palais[1], r: 11, pv: [14000, 26000, 36000][niv], max: [14000, 26000, 36000][niv], h: 18, tir: 0, mesh: M.palais, chute: 2.2 };
    ALLIES.forEach(({ x, z, nom, genre }, i) => B({ genre: 'hutte', peuple: genre, nom, camp: 0, x, z, r: 6.4, pv: [2200, 3200, 3900][niv], max: [2200, 3200, 3900][niv], h: 8, mesh: M.huttes[i] }));
    this.moulins = MOULINS.map(([x, z], i) => ({ x, z, i, camp: 0, prise: -1, m: M.moulins[i] }));
    this.construire('entrepot', ...ENTREPOT, -.9, true); this.construire('haras', 29, 122, -Math.PI / 2, true); this.construire('ferme', -30, 124, 1.2, true); this.creerFaune(); this.preparerRemparts();
    this.heros = this.creer(ch.hero, 1, 0, 116, Math.PI); this.creer('cavalier', 1, -7, 128, Math.PI); this.creer('hoplite', 1, 8, 128, Math.PI); [['nour', -26, 130], ['nour', -24, 128], ['bois', -62, 146], ['bois', -60, 148], ['or', -64, 146], ['pierre', -60, 128]].forEach(([t, x, z]) => { const v = this.creer('villageois', 1, x, z, -1.4); this.recolter(v, t, this.source(t, x, z)); });
    this.creer('dardanien', 0, MOULINS[0][0] + 9, MOULINS[0][1] - 9, .6, 8); this.creer('garde', 0, MOULINS[1][0] - 11, MOULINS[1][1] + 8, 0, 8);
    const G = (t, i, dx, dz, n) => { const a = ALLIES[i]; this.creer(t, 0, a.x + dx, a.z + dz, 0, n); }; G('amazone', 0, 6, 17); G('cyclope', 1, -6, 16); G('archerTroyen', 2, -5, 15); G('garde', 2, 8, 16); if (niv > 0) { G('amazone', 0, 18, 4); G('archerTroyen', 0, -4, 16); G('dardanien', 1, -20, 12); G('garde', 2, -16, 6); } if (niv > 1) { G('cyclope', 1, 8, 20); G('amazone', 0, -12, 18); G('charT', 2, 0, 24); } this.renfort = 90;
    this.bats.filter(b => !b.camp).forEach(b => { b.garnison = true; }); this.gardesDesMurs(); this.debuter();
  }
  // les atouts du héros choisi : prix, effectif, points de vie…
  prendreDons() { const d = this.dons; for (const T of Object.values(TYPES)) { T.b0 ??= { cout: T.cout, pv: T.pv, deg: T.deg, vit: T.vit }; Object.assign(T, T.b0); if (T.cout && T.famille !== 'civ' && d.prix) T.cout = Object.fromEntries(Object.entries(T.cout).map(([k, n]) => [k, Math.round(n * d.prix / 5) * 5])); if (d.cav && T.cheval && T.cout) T.vit *= d.cav; } if (d.hoplite) TYPES.hoplite.pv = Math.round(TYPES.hoplite.pv * d.hoplite); if (d.archer) TYPES.archer.deg *= d.archer; const C = BATIS.cheval; C.c0 ??= C.cout; C.cout = d.cheval ? { bois: Math.round(C.c0.bois * d.cheval / 10) * 10, or: Math.round(C.c0.or * d.cheval / 10) * 10 } : C.c0; }
  dire(k, o) { this.evts.push([k, o]); }
  creer(type, camp, x, z, cap, n) { [x, z] = pointLibre(x, z); const b = new Bataillon(this, type, camp, x, z, cap, n); this.bats.push(b); return b; }
  get cmd() { let s = 0; for (const b of this.bats) if (b.camp) s += b.T.cmd || 0; for (const b of this.batis) for (const f of b.file || []) s += TYPES[f.type]?.cmd || 0; return s; }
  get max() { let s = this.base; for (const b of this.batis) if (b.camp && b.pret) s += BATIS[b.genre]?.places || 0; return Math.min(36, s); }
  get revenu() { let n = 0; for (const b of this.batis) if (b.pret) n += BATIS[b.genre]?.revenu || 0; for (const m of this.moulins) if (m.camp) n += 3; return { or: [3.5, 2.6, 2][this.niv], nour: n }; }
  // la faveur des dieux : temples et sanctuaires la font monter sans combattre
  get piete() { let p = .12; for (const b of this.batis) if (b.genre === 'temple' && b.pret) p += .45; for (const m of this.moulins) if (m.camp) p += .22; return p; }
  portee(b) { return b.T.portee + (b.camp && b.T.famille === 'arc' ? 3 * this.am.fleches : 0) + (b.haut ? 14 : 0); }

  /* ----- bâtiments ----- */
  detruire(b) {
    b.mort = true; this.batis = this.batis.filter(q => q !== b); this.fx.boum(b.x, hauteur(b.x, b.z), b.z, 40, !b.camp); this.son.jouer('chute', b.x, b.z); this.secousse = Math.max(this.secousse, .6);
    if (b.occ) { for (const q of b.couv || []) decouvrir(...q); if (b.genre === 'bergerie') this.oterMoutons(b); for (const [x, z, r] of b.occ) obstacle(x, z, r, -1); if (b.ronde) this.perdreRonde(b); if (b.chantier) this.sc.remove(b.chantier); }
    if (b.genre === 'hutte') { decouvrir(b.x, b.z); obstacle(b.x, b.z, 5.2, -1); this.or += 220; this.allieTombe(b); } majPassages();
    if (b.mesh) this.M.detacher(b.mesh); this.ruines ??= []; if (b.mesh) this.ruines.push({ m: b.mesh, t: 0, y: b.mesh.position.y, a: b.chute || 1.6, T: b.chute ? 4.8 : 3, x: b.x, z: b.z, s: hauteur(b.x, b.z), r: b.chute ? 13 : 7 });
    if (b.genre === 'tour') this.finir(true); if (b.genre === 'donjon') this.finir(false); if (b.camp && b.genre !== 'donjon') this.dire('alerte', b.nom + ' : détruit !'); if (b.genre === 'cheval') this.chevalPerdu(b);
  }
  finir(v) { if (this.fin) return; if (!v && this.acte >= 5) this.dernierActe = 5; this.fin = { victoire: v, t: this.t }; this.dire('fin', v); this.son.jouer(v ? 'victoire' : 'defaite'); if (v) for (const b of this.bats) if (b.camp) for (const a of b.membres) { a.cri = 6 + R(); if (b.cav && R() < .5) a.veutCabrer = R() * 1.5; } }

  /* ----- le cri d'Achille ----- */
  // chaque héros a son don
  sonnerCor() {
    const h = this.heros; if (this.corT > 0 || !h || !h.membres.length || h.cache) return false; const a = h.membres[0], k = h.type; this.corT = 55; a.veutCabrer = 0; a.cri = 1.6; this.son.jouer('criAchille', a.x, a.z); const C = { ulysse: [.45, .75, 1], ajax: [.6, .9, .4], menelas: [1, .5, .3], enee: [.5, 1, .6], paris: [1, .8, .3], diomede: [.5, .8, 1] }[k] || [1, .74, .28]; this.fx.onde(a.x, a.z, 46, C, 1.6);
    const amis = (d, f) => { for (const b of this.bats) if (b.camp === h.camp && !b.civ) { const [x, z] = b.centre(); if (Math.hypot(x - a.x, z - a.z) < d) f(b); } }, eux = (d, f) => { for (const b of [...this.bats]) if (b.camp !== h.camp && !b.haut) { const [x, z] = b.centre(); if (Math.hypot(x - a.x, z - a.z) < d) f(b); } };
    if (k === 'ulysse') { eux(34, b => { b.egare = 8; b.cible = null; b.route = []; }); amis(40, b => b.bonus = 10); }
    else if (k === 'agamemnon') amis(90, b => b.bonus = 26);
    else if (k === 'menelas') amis(55, b => b.solide = 16);
    else if (k === 'ajax') { h.solide = 22; h.bonus = 12; eux(30, b => { b.cible = h; b.suivi = 0; }); }
    else if (k === 'diomede') { h.bonus = 18; h.solide = 8; amis(50, b => { if (b.cav) b.bonus = 18; }); eux(18, b => b.peur = 2.5); }
    else if (k === 'hector') amis(60, b => { b.bonus = 16; b.solide = 12; });
    else if (k === 'paris') { let n = 0; eux(62, b => { for (const m of b.membres) if (n < 26 && R() < .7) { n++; (this.traits ??= []).push({ t: .15 + n * .07, a: m, src: a }); } }); }
    else if (k === 'enee') amis(55, b => { for (const m of b.membres) { m.pv = Math.min(m.T.pv, m.pv + m.T.pv * .5); this.fx.soin(m.x, m.y + 1.2, m.z); } b.bonus = 8; });
    else if (k === 'penthesilee') { amis(60, b => { if (b.cav) b.bonus = 18; }); eux(22, b => b.peur = 2.6); }
    else { amis(60, b => b.bonus = 16); eux(34, b => b.peur = 3.6); }
    return true;
  }

  /* ----- animation ----- */
  anim(a, cl, vite = .16, ph = 0) { if (a.clB === cl) return; a.clA = a.clB; a.phA = a.phB; a.clB = cl; a.phB = ph; a.mx = 0; a.mvt = 1 / vite; }
  allure(a, al, vite = .32) { if (a.al === al) return; a.alA = a.al; a.chA = a.chB; a.al = al; if (al === 'death' || al === 'hit' || al === 'jump') a.chB = 0; a.chM = 0; a.cvt = 1 / vite; }

  /* ----- coups ----- */
  blesser(a, d, src, dx = 0, dz = 0) {
    if (a.etat === 'mort' || !a.bat || a.bat.egide > 0 || a.bat.cache) return; if (a.bat.solide > 0) d *= .38; if (a.bat.dort) this.reveiller(a.bat); if (src?.bat?.bonus > 0) d *= 1.5; if (!a.camp) d *= [1.25, 1, .85][this.niv] * (src?.camp ? 1 + .22 * (src.T.famille === 'arc' ? this.am.fleches : this.am.lames) : 1 + .22 * this.am.fleches); else d *= [.75, 1, 1.2][this.niv] * (1 - .15 * (a.bat.cav ? this.am.bardes : a.bat.civ ? 0 : this.am.cottes)) * (a.sur ? .55 : 1); a.pv -= d; a.eclat = a.T.geant ? .05 : .16; if (a.etat === 'vif' && !a.bat.cav && !a.T.geant && !(a.coup > 0) && R() < .5) a.touche = .33; if (a.bat.civ) { if (!(a.bat.fuite > 0)) a.bat.route = []; a.bat.fuite = 7; } else if (src?.bat && a.bat.ordre === 'garder' && !a.bat.cible) a.bat.riposte = src.bat; if (a.pv <= 0) this.tuer(a, dx, dz);
  }
  tuer(a, dx, dz) {
    const b = a.bat, l = Math.hypot(dx, dz); a.pv = 0; b.membres.splice(b.membres.indexOf(a), 1); { let d = null; for (const m of b.membres) if (!d || m.i > d.i) d = m; if (d && d.i > a.i) d.i = a.i; } a.rail = null; this.corps.push(a); if (a.camp) { if (!b.civ) this.pertes++; } else { this.tues++; if (!this.fin) this.gloire = Math.min(100, this.gloire + (a.T.geant ? 18 : a.T.hero ? 25 : a.T.char ? 4 : 1.15)); }
    if (a.etat !== 'vol') { a.etat = 'mort'; a.t = 0; if (b.cav) { this.allure(a, 'death', .12); const c = { ...a, bat: null, seul: true, etat: 'vol', t: 0, ty: 1.5, vx: Math.sin(a.cap) * a.v * .7 + dx, vz: Math.cos(a.cap) * a.v * .7 + dz, vy: 3.2, clA: 'vol', clB: 'vol', phB: R(), tang: 0, spin: 4, pv: 0 }; a.sansCavalier = true; this.corps.push(c); this.son.jouer('hennir', a.x, a.z); } else { this.anim(a, R() < .55 ? 'mortA' : 'mortB', .10); this.son.jouer('cri', a.x, a.z); this.son.jouer('corps', a.x, a.z); } if (a.T.geant) { this.secousse = .7; this.fx.boum(a.x, a.y, a.z, 20); this.son.jouer('chute', a.x, a.z); } } else a.t = 0;
    if (!b.membres.length) { this.bats.splice(this.bats.indexOf(b), 1); b.mort = true; if (b === this.heros) { this.herosT = 40; this.dire('alerte', b.T.nom + ' est à terre ! On le soigne, il reviendra au pavillon.'); } this.apresMort(b); }
  }
  projeter(a, dx, dz, f) { if (a.T.geant) return; a.etat = 'vol'; a.vx = dx * f + (R() - .5) * 2; a.vz = dz * f + (R() - .5) * 2; a.vy = 3.0 + f * .42 + R() * 1.6; a.ty = .05; a.spin = (R() < .5 ? -1 : 1) * (5 + R() * 6); a.cap = Math.atan2(-dx, -dz) + (R() - .5); this.anim(a, 'vol', .08); a.cible = null; }

  /* ----- boucle ----- */
  pas(dt) {
    if (!this.demo) this.degager(dt); this.nCh = 0; this.t += dt; this.corT = Math.max(0, this.corT - dt); if (this.demo) this.tourDePiste(); else if (!this.fin) { const v = this.revenu; this.gloire = Math.min(100, this.gloire + this.piete * dt); this.histoire(dt); this.or += v.or * dt; this.nour += v.nour * dt; this.economie(dt); this.faune(dt); this.ennemi(dt); } this.budget = Math.min(6, this.budget + dt * 70);
    if (this.fin?.victoire) for (const b of [...this.bats]) if (!b.camp) for (const a of [...b.membres]) if (R() < dt * .7) { a.T.geant ? this.tuer(a, 0, 0) : this.projeter(a, (R() - .5), (R() - .5), 2), a.pv > 0 && this.tuer(a, 0, 0); }
    this.grille(); for (const b of [...this.bats]) { if (b.cache) continue; b.age += dt; b.egide = Math.max(0, (b.egide || 0) - dt); b.bonus = Math.max(0, b.bonus - dt); b.solide = Math.max(0, (b.solide || 0) - dt); if (b.egare > 0) { b.egare -= dt; b.pense = .3; b.cible = null; } b.peur = Math.max(0, (b.peur || 0) - dt); b.pense -= dt; if (b.pense <= 0) { b.pense = .25; if (!b.civ) this.penser(b); } if (b.civ && !this.fin) this.villageois(b, dt); b.cav ? this.menerCav(b, dt) : this.menerInf(b, dt); }
    for (const b of [...this.bats]) if (!b.cache) for (const a of [...b.membres]) { if (b.dort && a.etat === 'vif') { this.anim(a, 'dort'); a.phB += dt / 4; a.v = 0; } else if (a.etat === 'vif') b.cav ? this.cheval(a, b, dt) : this.fantassin(a, b, dt); else this.envol(a, dt); this.commun(a, dt); }
    this.corps = this.corps.filter(a => { a.t += dt; if (a.etat === 'vol') this.envol(a, dt); this.commun(a, dt); a.v *= 1 - dt * 3; if (!a.seul && a.etat === 'mort' && a.bat?.cav) { a.x += Math.sin(a.cap) * a.v * dt; a.z += Math.cos(a.cap) * a.v * dt; a.y = hauteur(a.x, a.z); } if (a.t > 9) a.ty -= dt * .45; return a.t < 12.5; });
    if (this.corps.length > 90) this.corps.splice(0, this.corps.length - 90);
    if (this.ruines) this.ruines = this.ruines.filter(r => { r.t += dt; r.m.position.y = r.y - r.t * r.t * r.a; if (r.r < 10) r.m.rotation.z = Math.sin(r.t * 1.2) * .06 * r.t; else { r.m.position.x = Math.sin(r.t * 31) * .14; this.secousse = Math.max(this.secousse, .5); if (R() < dt * 3) this.son.jouer('chute', r.x, r.z); } for (let i = 0; i < (r.r > 10 ? 3 : 1); i++) if (R() < .6) this.fx.boum(r.x + (R() - .5) * r.r, r.s, r.z + (R() - .5) * r.r, r.r > 10 ? 3 : 1); if (r.t > r.T) { this.sc.remove(r.m); return false; } return true; });
    if (this.herosT > 0 && !this.fin && this.acte < 4) { this.herosT -= dt; if (this.herosT <= 0) { this.heros = this.creer(this.ch.hero, 1, this.donjon.x, this.donjon.z - this.donjon.r - 12, Math.PI); this.dire('info', this.heros.T.nom + ' est de retour au combat.'); } }
  }
  tourDePiste() { const P = [[-84, 171], [-104, 169], [-122, 164], [-127, 154], [-116, 149], [-100, 158], [-82, 163], [-64, 166], [-60, 174]]; for (const b of this.bats) if (b.route.length < 2) { b.k = (b.k ?? -1) + 1; const [x, z] = P[b.k % P.length]; b.route.push(pointLibre(x + b.boucle[0] * .5, z + b.boucle[1] * .3)); } }
  grille() { const G = this.G ??= new Map(); G.clear(); for (const b of this.bats) if (!b.cache) for (const a of b.membres) { if (a.etat !== 'vif' || a.sur) continue; const k = (Math.floor(a.x / 3) + 100) * 1000 + Math.floor(a.z / 3) + 100; let c = G.get(k); if (!c) G.set(k, c = []); c.push(a); } }
  autour(x, z, r, fn) { const r0 = Math.ceil(r / 3), i = Math.floor(x / 3) + 100, j = Math.floor(z / 3) + 100; for (let a = i - r0; a <= i + r0; a++) for (let b = j - r0; b <= j + r0; b++) { const c = this.G.get(a * 1000 + b); if (c) for (const m of c) { const d = (m.x - x) ** 2 + (m.z - z) ** 2; if (d < r * r) fn(m, d); } } }

  // les flèches guidées de Pâris
  traitsDivins(dt) { if (!this.traits?.length) return; this.traits = this.traits.filter(q => { if ((q.t -= dt) > 0) return true; if (q.a.etat === 'mort') return false; { const m = q.a, src = q.src, l = Math.hypot(m.x - src.x, m.z - src.z); this.fx.fleche([src.x, src.y + 2, src.z], [m.x, m.y + 1.1, m.z], .25 + l / 60, true, () => { if (m.etat !== 'mort') this.blesser(m, 85, src, 0, 0); }); } this.son.jouer('tir', q.src.x, q.src.z); return false; }); }
  fleches_d_Apollon(dt) { // tant que le jour dure, le dieu à l'arc d'argent frappe ceux qui serrent les murs de trop près
    const t = this.tourN; t.tir -= dt; if (t.tir > 0 || this.acte >= 4) return; let c = null, m = 1e9; for (const b of this.bats) if (b.camp && !b.cache) for (const a of b.membres) { const d = Math.hypot(a.x - TROIE.x, a.z - TROIE.z); if (d < 74 && d < m && R() < .5) { m = d; c = a; } } t.tir = c ? [5.2, 4.2, 3.4][this.niv] : .5; if (!c) return;
    const x = c.x + (R() - .5) * 3, z = c.z + (R() - .5) * 3, y = hauteur(x, z); this.son.jouer('feu', x, z); this.fx.fleche([TROIE.palais[0], this.M.feu[1], TROIE.palais[1]], [x, y, z], 1.5, true, () => { this.fx.boum(x, y, z, 20, true); this.son.jouer('chute', x, z); this.autour(x, z, 3.0, (a, d) => { if (!a.camp) return; const l = Math.sqrt(d) + .1; if (!a.bat.cav) this.projeter(a, (a.x - x) / l, (a.z - z) / l, 3.4); this.blesser(a, a.bat.cav ? 50 : 38, null, 0, 0); }); }); if (!this.apollon) { this.apollon = 1; this.dire('alerte', 'Apollon défend Troie de ses flèches de feu ! Ces murs ne céderont pas.'); }
  }
  tirer(x, y, z, c, deg, src) { const d = Math.hypot(c.x - x, c.z - z), T = .35 + d / 34, e = .25 + d * .022, tx = c.x + c.vx * T * .8 + (R() - .5) * e * 2, tz = c.z + c.vz * T * .8 + (R() - .5) * e * 2, camp = src ? src.camp : 1; if (c.sur) { this.son.jouer('arc', x, z); this.fx.fleche([x, y, z], [tx, c.y + .4 + R(), tz], T, false, () => { if (c.pv > 0 && c.sur && Math.hypot(c.x - tx, c.z - tz) < 1.3) { this.blesser(c, deg, src, 0, 0); this.son.jouer('impact', tx, tz); } else this.son.jouer('pierre', tx, tz); }); return; } this.son.jouer('arc', x, z); this.fx.fleche([x, y, z], [tx, hauteur(tx, tz) + (R() < .5 ? .9 : .05), tz], T, false, () => { let m = null, md = 2.6; this.autour(tx, tz, 1.6, (a, q) => { if (a.camp !== camp && q < md) { md = q; m = a; } }); if (m) { this.blesser(m, deg, src, 0, 0); this.son.jouer('impact', tx, tz); } }); }

  /* ----- vagues ----- */
  ennemi(dt) {
    const hut = this.batis.filter(b => b.genre === 'hutte'), PEUPLE = { amazones: ['amazone', 'archerTroyen'], cyclope: ['dardanien'], lyciens: ['archerTroyen', 'garde', 'dardanien'] }; if (this.acte > 1) return;
    // la garnison des alliés se reforme
    this.renfort -= dt; if (this.renfort <= 0) { this.renfort = [100, 70, 55][this.niv]; if (hut.length && this.bats.filter(b => b.garnison && !b.haut).length < [5, 8, 11][this.niv]) { const h = hut[R() * hut.length | 0], P = PEUPLE[h.peuple], b = this.creer(P[R() * P.length | 0], 0, h.x + (R() - .5) * 8, h.z + 15, 0); b.garnison = true; } }
    if (this.acte > 0) return; this.proch -= dt; if (this.proch > 0) return;
    this.vague++; const k = this.vague, n = this.niv, comp = []; let bud = (1 + k * [.34, .50, .56][n]) * [.8, 1, 1.15][n] * [.60, .72, .86, 1][hut.length]; const cy = hut.some(h => h.peuple === 'cyclope'), am = hut.some(h => h.peuple === 'amazones'); if (k % 4 === 0 && cy) { comp.push('cyclope'); bud -= 1.2; } const L = ['dardanien', 'archerTroyen', am ? 'amazone' : 'dardanien', 'garde', 'dardanien', 'garde', am ? 'amazone' : 'archerTroyen', 'charT']; let i = 0; while (bud > .6 && comp.length < 9) { const t = L[(i++ + (k > 2 ? k : 0)) % L.length]; if (t === 'charT' && k < 4) continue; comp.push(t); bud -= t === 'charT' ? 1.6 : t === 'amazone' ? 1.2 : 1; }
    const libres = this.moulins.filter(m => m.camp), dehors = this.batis.filter(b => b.camp && b.genre !== 'donjon' && Math.hypot(b.x - FORT.x, b.z - FORT.z) > FORT.r + 4), de = R(); const but = libres.length && de < .32 ? libres[R() * libres.length | 0] : dehors.length && de < .60 && k > 1 ? dehors[R() * dehors.length | 0] : this.donjon; const actifs = this.bats.filter(b => !b.camp && !b.haut).length; let porte = 0;
    comp.slice(0, Math.max(1, 14 - actifs)).forEach((t, i) => { const de_ = hut.find(h => h.peuple === (t === 'amazone' ? 'amazones' : t === 'cyclope' ? 'cyclope' : i % 2 ? 'lyciens' : '')); const [x, z] = de_ ? [de_.x + (R() - .5) * 7, de_.z + 15] : [((porte % 3) - 1) * 4.5, TROIE.porte[1] + 9 + (porte++ / 3 | 0) * 5], b = this.creer(t, 0, x, z, 0); b.but = but; b.ordre = 'assaut'; b.dec = [((i % 3) - 1) * 9, -(i / 3 | 0) * 8]; b.route = []; }); if (porte) this.sortie_ = 7;
    this.proch = Math.max([54, 44, 35][n], [74, 64, 55][n] - k * 2); this.dire('vague', { k, cyclope: comp.includes('cyclope'), but: but.genre ? (but === this.donjon ? '' : but.nom) : 'sanctuaire' }); this.son.jouer('tambour');
  }

  // qui se retrouve pris dans une poche sans issue en ressort tout seul
  degager(dt) {
    const note = (this.degT = (this.degT || 0) - dt) < 0; if (note) this.degT = .5; for (const b of this.bats) { if (b.haut || b.cache || b.dort) continue; if (note && b.cav && isole(b.x, b.z)) { [b.x, b.z] = pointLibre(b.x, b.z); b.route = []; b.passe = null; }
      // le meneur ne distance jamais ses chevaux : s'il les a perdus derrière un obstacle, il repart d'où ils sont
      if (note && b.cav && b.membres.length) { const [x, z] = b.centre(); if (Math.hypot(b.x - x, b.z - z) > (b.N > 1 ? 26 : 11)) { const f = b.route.at(-1); b.x = x; b.z = z; b.v = 1; b.passe = null; b.route = f ? chemin(x, z, ...f) : []; } }
      for (const a of b.membres) { if (a.sur || a.rail || a.etat !== 'vif') continue; if (note) { a.horsT = isole(a.x, a.z) ? (a.horsT || 0) + .5 : 0; if (a.horsT >= 1.5 && !a.sortie) a.sortie = pointLibre(a.x, a.z); } if (a.sortie) { const dx = a.sortie[0] - a.x, dz = a.sortie[1] - a.z, d = Math.hypot(dx, dz); if (d < .8 || d > 45) { a.sortie = null; a.horsT = 0; } else { a.x += dx / d * 7 * dt; a.z += dz / d * 7 * dt; } } } }
  }

  suivre(b, c, x, z, d) {
    b.suivi = .6 + Math.random() * .2; if (b.route.length && b.sC === c && this.t < b.sT && Math.hypot(x - b.sX, z - b.sZ) < Math.max(1.6, d * .13)) return; if (this.nCh > 1 && b.route.length) { b.suivi = .04 + Math.random() * .1; return; }
    this.nCh++; b.sC = c; b.sX = x; b.sZ = z; b.sT = this.t + 5; b.route = chemin(b.x, b.z, x, z);
  }

  /* ----- décisions ----- */
  proche(b, r) { const [x, z] = b.centre(), arc = b.T.famille === 'arc', P = []; let m = r * r, c = null; const T0 = dansTroie(x, z); for (const e of this.bats) if (e.camp !== b.camp && !e.cache && !(e.dort && e.camp) && e.membres.length && (arc || !e.haut)) { if (ville.fermee && !arc) { const [u, v] = e.centre(); if (dansTroie(u, v) !== T0) continue; } let d = 1e9; for (let i = 0; i < e.membres.length; i += 2) { const a = e.membres[i]; d = Math.min(d, (a.x - x) ** 2 + (a.z - z) ** 2); } if (e.civ) d = d * 1.7 + 30; if (d < m) { if (arc) { m = d; c = e; } else P.push([d, e]); } } if (arc) return c; P.sort((p, q) => p[0] - q[0]); for (const [, e] of P.slice(0, 4)) if (this.joignable(b, e, r)) return e; return null; }
  // un ennemi tout près mais derrière un mur ne compte pas si le détour est trop long
  joignable(b, e, r) { const [x, z] = b.centre(), [u, v] = e.centre(); if (droit(x, z, u, v)) return true; const M = b.loin ??= new Map(), q = M.get(e.id); if (q && q[1] > this.t) return q[0]; const ok = longueur(chemin(x, z, u, v), x, z) < r * 1.7 + 8; if (M.size > 40) M.clear(); M.set(e.id, [ok, this.t + 2 + R()]); return ok; }
  prochBati(b, r) { let m = r, c = null; const [x, z] = b.centre(); for (const e of this.batis) if (e.camp !== b.camp && !(e.genre === 'tour' && ville.fermee)) { const d = Math.hypot(e.x - x, e.z - z) - e.r; if (d < m) { m = d; c = e; } } return c; }
  penser(b) {
    if (b.cible?.mort) { b.cible = null; if (b.ordre === 'attaquer') { b.ordre = 'garder'; const c = b.cav ? [b.x, b.z] : b.centre(); b.poste = pointLibre(...c); } }
    const portee = b.T.famille === 'arc' ? this.portee(b) : 0;
    if (b.ordre === 'defile' || b.dort || b.fige) return; if (b.ordre === 'rempart') { if (b.haut) { if (b.voulu?.mort) b.voulu = null; const c = b.voulu || this.proche(b, this.portee(b)) || this.prochBati(b, this.portee(b) - 4); b.cible = c; } else b.cible = null; return; }
    if (b.ordre === 'garder' || b.ordre === 'assaut') {
      const r = portee || (b.cav ? 30 : b.ordre === 'assaut' ? 22 : 18); let c = this.proche(b, r) || (b.riposte && !b.riposte.mort ? b.riposte : null); b.riposte = null;
      if (c && b.ordre === 'garder' && !portee) { const [x, z] = c.centre(); if (Math.hypot(x - b.poste[0], z - b.poste[1]) > (b.cav ? 46 : 34)) c = null; }
      if (!c) c = this.prochBati(b, b.ordre === 'assaut' ? 15 : portee ? 30 : b.cav ? 14 : 12); if (c !== b.cible) { b.cible = c; b.passe = null; if (!c && b.ordre === 'garder' && !b.cav) { b.recaler(); b.marche = false; b.route = chemin(b.x, b.z, ...b.poste); } if (!c && b.cav) b.route = chemin(b.x, b.z, ...(b.ordre === 'garder' ? b.poste : [b.x, b.z])); }
      if (!c && b.ordre === 'assaut' && !b.route.length) { b.recaler(); b.marche = false; if (b.but.mort || !b.but.genre && !b.but.camp) b.but = this.donjon; const T = b.but === this.donjon ? [0, FORT.donjon[1] - 16] : [b.but.x, b.but.z]; if (Math.hypot(b.x - T[0], b.z - T[1]) > 14) b.route = chemin(b.x, b.z, T[0] + (Math.abs(b.z) < 80 ? b.dec[0] : 0), T[1]); }
    }
  }
  menerInf(b, dt) {
    const T = b.T, c = b.cible, vit = b.civ && b.membres[0]?.charge > 0 && !(b.fuite > 0) ? 2.9 : T.vit, arc = T.famille === 'arc'; let but = null, v = 0; const [cx, cz] = b.centre(); if (b.haut) { b.v = 0; if (b.ordre !== 'rempart' && !b.membres.some(a => a.sur)) { b.haut = false; b.marche = false; if (b.ordre === 'aller') b.route = chemin(b.x, b.z, ...b.poste); } else { this.rangs(b); return; } }
    if (c && (b.ordre !== 'aller')) { const [x, z] = c.membres ? c.centre() : [c.x, c.z], d = Math.hypot(x - cx, z - cz) - (c.r || 0), po = this.portee(b), arr = arc ? po * .86 : 9, mur = !arc && c.membres && !droit(b.x, b.z, x, z); b.melee = d < (arc ? po : 13); if (d > arr || mur) { b.suivi = (b.suivi || 0) - dt; if (b.suivi <= 0) this.suivre(b, c, x, z, d); } else b.route = []; } else b.melee = false;
    if (b.route.length) {
      if (!b.marche) { b.marche = true; b.partir(); b.col0 = 0; } but = b.route[0]; const dx = but[0] - b.x, dz = but[1] - b.z, d = Math.hypot(dx, dz), ret = Math.max(0, Math.hypot(b.x - cx, b.z - cz) - b.prof * .55); v = vit * borne(1.45 - ret / 6, .15, 1);
      if (d < .6) { b.route.shift(); if (!b.route.length && b.ordre === 'aller') { b.ordre = 'garder'; if (b.capFin !== undefined) b.cap = b.capFin; b.col = b.colMax; b.ranger(b.cap); } } else { b.cap += borne(angle(Math.atan2(dx, dz) - b.cap), -5 * dt, 5 * dt); const p = Math.min(d, v * dt); b.x += dx / d * p; b.z += dz / d * p; }
      b.marquer(); if (!b.civ && b.N > 1 && (b.col0 -= dt) <= 0) { b.col0 = .25; const s = Math.sin(b.cap), k = Math.cos(b.cap), l = Math.min(couloir(b.x, b.z, b.cap), couloir(b.x + s * 4, b.z + k * 4, b.cap)), w = borne(Math.floor((l - .6) / b.ecart) + 1, 2, b.colMax); if (w < b.col) { b.col = w; b.elarg = 0; b.ranger(b.cap); } else if (w > b.col && ++b.elarg > 4) { b.col = w; b.elarg = 0; b.ranger(b.cap); } }
    } else { if (b.marche && b.col !== b.colMax) { b.col = b.colMax; b.ranger(b.cap); } b.marche = false; }
    b.v = v; if (!b.civ) { this.rangs(b); this.debloquer(b, dt); }
  }
  // centre de chaque rang : en marche, les suivants passent exactement où le meneur est passé
  rangs(b) { const e = b.ecart * 1.1, n = Math.ceil(b.membres.length / b.col), G = b.rg; G.length = n; if (b.marche) { for (let r = 0; r < n; r++) G[r] = b.derriere(r * e); return; } const s = Math.sin(b.cap), c = Math.cos(b.cap); let x = b.x, z = b.z; for (let r = 0; r < n; r++) { if (r) { const u = x - s * e, v = z - c * e; if (droit(x, z, u, v)) { x = u; z = v; } } G[r] = [x, z, s, c]; } }
  // place d'un homme : il se serre vers le milieu si un mur occupe la sienne
  poste(b, a) { const g = b.rg[a.i / b.col | 0]; if (!g) return [b.x, b.z]; const [ox] = b.place(a.i), n = Math.ceil(Math.abs(ox) / .8), k = Math.sign(ox); let o = 0; for (let i = 1; i <= n; i++) { const q = Math.min(Math.abs(ox), i * .8); if (bloque(g[0] + g[3] * k * q, g[1] - g[2] * k * q)) break; o = q; } return [g[0] + g[3] * k * o, g[1] - g[2] * k * o]; }
  // un groupe qui n'avance plus repart d'un endroit dégagé, sur un nouveau chemin
  debloquer(b, dt) {
    if (!b.route.length || b.ordre === 'defile' && b.age < 2) { b.im = 0; b.pX = b.x; b.pZ = b.z; return; } b.im = (b.im || 0) + dt; if (b.im < 1.6) return; const d = Math.hypot(b.x - (b.pX ?? b.x + 9), b.z - (b.pZ ?? b.z)); b.im = 0; b.pX = b.x; b.pZ = b.z; if (d > 1.2) { b.coince = 0; return; } b.coince = (b.coince || 0) + 1;
    const [cx, cz] = b.centre(), loin = Math.hypot(cx - b.x, cz - b.z), but = b.route[b.route.length - 1], pr = b.membres.reduce((m, a) => Math.hypot(a.x - cx, a.z - cz) < Math.hypot(m.x - cx, m.z - cz) ? a : m), [x, z] = pointLibre(...(loin > 9 + b.prof ? [pr.x, pr.z] : [b.x, b.z])); b.trace = []; b.x = x; b.z = z; if (b.coince > 2) { const q = chemin(x, z, ...but)[0], l = Math.hypot(q[0] - x, q[1] - z) || 1, k = Math.min(1, 6 / l); [b.x, b.z] = pointLibre(x + (q[0] - x) * k + (R() - .5) * 4, z + (q[1] - z) * k + (R() - .5) * 4); if (b.coince > 4) { for (const a of b.membres) if (Math.hypot(a.x - b.x, a.z - b.z) < 14 && !vue(a.x, a.z, b.x, b.z)) [a.x, a.z] = [b.x, b.z]; b.coince = 0; } } b.route = chemin(b.x, b.z, ...but); const q = b.route[0]; if (b.cav && q) { b.cap = Math.atan2(q[0] - b.x, q[1] - b.z); b.v = 2.5; b.passe = null; } b.marche = false;
  }
  // un soldat séparé des siens par un mur reprend la trace du meneur, sinon il cherche son propre chemin
  detour(a, tx, tz, d, dt) {
    if (d < 1.8) { a.det = null; return null; } a.rc = (a.rc ?? R() * .3) - dt; if (a.det && Math.hypot(a.det[0] - a.x, a.det[1] - a.z) < .9) { a.det = a.suite?.shift() || null; if (!a.det) a.rc = 0; }
    if (a.rc <= 0) { a.rc = .4 + R() * .25; if (droit(a.x, a.z, tx, tz)) { a.det = a.suite = null; return null; } const T = a.bat.trace; let t = null; if (a.bat.marche && !a.cible) for (let k = T.length - 1; k >= 0; k -= 2) if (Math.hypot(T[k][0] - a.x, T[k][1] - a.z) > 1.1 && droit(a.x, a.z, T[k][0], T[k][1])) { t = T[k]; break; } if (t) { a.det = t; a.suite = null; } else if (this.budget >= 1) { this.budget--; a.rc = 1.1 + R() * .5; const q = chemin(a.x, a.z, tx, tz); a.det = q.shift(); a.suite = q; } }
    return a.det;
  }
  menerCav(b, dt) { // le meneur se conduit comme un cheval : il accélère, il s'incline, il ne tourne pas sur place
    const T = b.T, c = b.cible; let bx = null, bz, vm = T.vit * (b.bonus > 0 ? 1.12 : 1), frein = true; const [cx, cz] = b.centre();
    // passage étroit devant : on se met en file et on ralentit
    b.etroit = Math.max(0, b.etroit - dt); if (b.route.length || b.v > 3) { const s = Math.sin(b.cap), k = Math.cos(b.cap), l = 3 + b.v * .55, e = Math.min(couloir(b.x, b.z, b.cap), couloir(b.x + s * l, b.z + k * l, b.cap), couloir(b.x + s * l * .5, b.z + k * l * .5, b.cap)); if (e < 6.2) b.etroit = 2.2; if (e < 6.2) vm = Math.min(vm, 6.5); else if (e < 8.2) vm = Math.min(vm, 9.5); } b.marquer();
    if (b.ordre !== 'aller' && b.ordre !== 'defile' && c) {
      if (!c.membres) { const d = Math.hypot(c.x - cx, c.z - cz) - c.r; b.melee = d < 7; if (d > 5) { b.suivi = (b.suivi || 0) - dt; if (b.suivi <= 0) this.suivre(b, c, c.x, c.z, d); } else b.route = []; }
      else if (c.cav && b.N <= 4) { // char contre char, héros contre héros : on se range au flanc de l'autre et l'on se bat
        b.melee = true; b.passe = null; const [x, z] = c.centre(), d = Math.hypot(x - b.x, z - b.z); b.suivi = (b.suivi || 0) - dt;
        if (d > 30 || d > 9 && !vue(b.x, b.z, x, z)) { if (b.suivi <= 0) this.suivre(b, c, x, z, d); }
        else { b.route = []; const k = Math.cos(c.cap), q = Math.sin(c.cap), cote_ = (b.x - x) * k - (b.z - z) * q < 0 ? -1 : 1, av = Math.min(6, (c.v || 0) * .45); bx = x + k * cote_ * 2.9 + q * av; bz = z - q * cote_ * 2.9 + k * av; if (bloque(bx, bz)) { bx = x; bz = z; } if (Math.hypot(bx - b.x, bz - b.z) < 1.3 || d < 2.6) bx = null; if (d < 9) vm = Math.min(vm, Math.max(5.5, (c.v || 0) + 2)); } }
      else { b.melee = true; b.passeT = (b.passeT || 0) - dt; const [x, z] = c.centre(); if (!b.passe || b.passeT <= 0 || Math.hypot(b.passe[0] - b.x, b.passe[1] - b.z) < 5) { const d = Math.hypot(x - b.x, z - b.z) || 1; let ux = (x - b.x) / d, uz = (z - b.z) / d; const devant = Math.sin(b.cap) * ux + Math.cos(b.cap) * uz; if (d < 13 && devant < .6 && b.v > 4) { ux = Math.sin(b.cap); uz = Math.cos(b.cap); b.passe = pointLibre(b.x + ux * 16, b.z + uz * 16); } else b.passe = pointLibre(x + ux * 17, z + uz * 17); b.passeT = 6; b.route = d > 34 || !vue(b.x, b.z, x, z) ? chemin(b.x, b.z, x, z) : []; } if (!b.route.length) { [bx, bz] = b.passe; frein = false; } }
    } else b.melee = false;
    if (b.route.length) { [bx, bz] = b.route[0]; const d = Math.hypot(bx - b.x, bz - b.z), der = b.route.length === 1; if (d < (der ? 1.3 : 1.8) || !der && d < 6 && vue(b.x, b.z, ...b.route[1])) { b.route.shift(); if (!b.route.length && b.ordre === 'aller') { b.ordre = 'garder'; b.poste = [b.x, b.z]; } } frein = der && b.ordre !== 'defile' && !(c && c.membres); }
    let vv = 0; if (bx !== null && bx !== undefined) { const dx = bx - b.x, dz = bz - b.z, d = Math.hypot(dx, dz), e = angle(Math.atan2(dx, dz) - b.cap), ret = Math.hypot(b.x - cx, b.z - cz) - (b.N > 1 ? 4 : 0); vv = frein ? Math.min(vm, Math.sqrt(2 * 3.4 * Math.max(0, d - .8)) + .6) : vm; if (Math.abs(e) > .8) vv = Math.min(vv, 6); if (Math.abs(e) > 1.8) vv = Math.min(vv, 3.4); vv *= borne(1.35 - ret / 14, .3, 1); const w = mel(2.4, 1.05, borne(b.v / 13, 0, 1)); b.cap += borne(e * 2.4, -w, w) * dt; }
    else if (b.capFin !== undefined && b.ordre === 'garder' && !c) b.cap += borne(angle(b.capFin - b.cap), -.9 * dt, .9 * dt);
    b.v += borne(vv - b.v, -8 * dt, 5 * dt); const nx = b.x + Math.sin(b.cap) * b.v * dt, nz = b.z + Math.cos(b.cap) * b.v * dt; if (!bloque(nx, nz)) { b.x = nx; b.z = nz; } else { b.v *= .9; if (!bloque(nx, b.z)) b.x = nx; else if (!bloque(b.x, nz)) b.z = nz; if (b.passe) b.passeT = 0; }
    this.debloquer(b, dt);
  }

  /* ----- le cheval ----- */
  cheval(a, b, dt) {
    a.rech -= dt; if (a.coup > 0) a.coup -= dt;
    const vite = b.v > 5.5, [ox, oz] = b.place(a.i, vite && b.N > 1), s = Math.sin(b.cap), c = Math.cos(b.cap); let tx = b.x + ox * c + oz * s, tz = b.z - ox * s + oz * c; if (b.N > 1 && b.v > .8 && b.etroit > 0) { const g = b.derriere((a.i >> 1) * 3.6), o = a.i === b.membres.length - 1 && !(a.i & 1) ? 0 : a.i & 1 ? 1.3 : -1.3; tx = g[0] + g[3] * o; tz = g[1] - g[2] * o; if (bloque(tx, tz)) { tx = g[0]; tz = g[1]; } } else if (bloque(tx, tz) || !estLibre(tx, tz)) { const g = b.derriere(Math.max(0, -oz)); let l = Math.abs(ox); for (; l > 0; l -= .9) if (!bloque(g[0] + g[3] * Math.sign(ox) * l, g[1] - g[2] * Math.sign(ox) * l)) break; l = Math.max(0, l) * Math.sign(ox); tx = g[0] + g[3] * l; tz = g[1] - g[2] * l; }
    const T = a.T, bon = b.bonus > 0 ? 1.12 : 1; let ennemi = null;
    if (b.melee && b.cible && !b.cible.membres) { const e = b.cible, an = Math.atan2(a.x - e.x, a.z - e.z) + .0, r = e.r + 1.8; tx = e.x + Math.sin(an + (a.i % 2 ? .15 : -.15)) * r; tz = e.z + Math.cos(an) * r; }
    let dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz), vv, cv; const dt_ = this.detour(a, tx, tz, d, dt); if (dt_) { dx = dt_[0] - a.x; dz = dt_[1] - a.z; }
    if (dt_) { vv = Math.min(T.vit, 3 + Math.hypot(dx, dz) * .8); cv = Math.atan2(dx, dz); }
    else if (b.v > 1.2 && !(b.melee && !b.cible?.membres)) { const av = dx * s + dz * c; vv = borne(b.v + av * .95, 0, T.vit * bon * 1.22); cv = Math.atan2(dx + s * (4 + b.v * .55), dz + c * (4 + b.v * .55)); if (d > 14) { vv = T.vit * bon * 1.15; cv = Math.atan2(dx, dz); } }
    else { vv = d > .7 ? Math.min(T.vit * bon, Math.sqrt(5.2 * Math.max(0, d - .35))) : 0; cv = d > .7 ? Math.atan2(dx, dz) : b.melee && b.cible && !b.cible.membres ? Math.atan2(b.cible.x - a.x, b.cible.z - a.z) : b.cap; }
    if (a.cabre > 0 || a.stop > 0) vv = 0; a.stop = Math.max(0, (a.stop || 0) - dt);
    // séparation entre chevaux
    let px = 0, pz = 0; this.autour(a.x, a.z, 2.3, (m, q) => { if (m === a || m.camp !== a.camp) return; const l = Math.sqrt(q) + .01, R0 = (m.bat.cav ? 2.2 : 1.5) + (T.char ? 1.1 : 0) + (m.T.char ? 1.0 : 0); if (l < R0) { const f = (R0 - l) / l; px += (a.x - m.x) * f; pz += (a.z - m.z) * f; } });
    let e = angle(cv - a.cap); if (px || pz) { const lat = px * Math.cos(a.cap) - pz * Math.sin(a.cap); e += borne(lat * .35, -.5, .5); if (px * Math.sin(a.cap) + pz * Math.cos(a.cap) < -.5) vv *= .82; }
    if (a.v > 1.2) { const l = 1.4 + a.v * .32, w = k => bloque(a.x + Math.sin(a.cap + k) * l, a.z + Math.cos(a.cap + k) * l); if (w(0)) { const g = w(.55), h = w(-.55), k = g && !h ? -1 : h && !g ? 1 : a.evite || (e < 0 ? -1 : 1); a.evite = k; e = k * Math.max(.8, Math.abs(e) * .5); vv = Math.min(vv, 5.5); } else a.evite = 0; }
    if (Math.abs(e) > 1.1) vv = Math.min(vv, Math.abs(e) > 2 ? 2.4 : 5); const wm = a.v < .4 ? 1.5 : mel(2.7, 1.25, borne(a.v / 13, 0, 1)), w = borne(e * 3.2, -wm, wm); if (vv === 0 && Math.abs(e) > .25 && a.v < .6) vv = .75;
    a.v += borne(vv - a.v, -8.5 * dt, 5.6 * dt); if (a.v < .02) a.v = 0; a.cap += w * dt; a.roul += (borne(-w * a.v * .030, -.30, .30) - a.roul) * Math.min(1, dt * 5);
    a.vx = Math.sin(a.cap) * a.v; a.vz = Math.cos(a.cap) * a.v; this.bouger(a, a.vx * dt + px * dt * 1.5, a.vz * dt + pz * dt * 1.5);
    const h1 = hauteur(a.x + Math.sin(a.cap) * 1.1, a.z + Math.cos(a.cap) * 1.1), h0 = hauteur(a.x - Math.sin(a.cap) * .9, a.z - Math.cos(a.cap) * .9); a.y += ((h1 + h0) / 2 - a.y) * Math.min(1, dt * 16); a.tang += (-Math.atan2(h1 - h0, 2) * .85 - a.tang) * Math.min(1, dt * 9);
    // allures
    const al = a.al, v = a.v; let n = v < .15 ? 'idle' : v < (al === 'walk' ? 2.7 : 2.2) ? 'walk' : v < (al === 'trot' ? 5.4 : 4.8) ? 'trot' : v < (al === 'canter' ? 8.6 : 7.8) ? 'canter' : 'gallop'; if (al === 'hit' && a.chB < .8) n = al; if (n !== al) this.allure(a, n);
    const fl = { idle: 0, walk: 1.95, trot: 2.75, canter: 4.1, gallop: 6.9 }[a.al] || 0; if (a.al === 'idle') a.chB += dt / 3.33; else if (a.al === 'hit') a.chB = Math.min(.99, a.chB + dt / 1.1); else { const p0 = a.chB % 1; a.chB += v * dt / fl; a.chA += v * dt / fl; const p1 = p0 + v * dt / fl, L = FOULEE[a.al]; if (L && !this.demo) for (let k = 0; k < L.length; k++) { const [q, f] = L[k]; if (p0 <= q && p1 > q || p1 > 1 + q) { this.son.sabot(a.x, a.z, f, a.y < .1 ? 2 : surface(a.x, a.z)); this.empreinte(a, k); } } }
    a.foul = (a.foul || 0) + v * dt; if (v > 4.5 && a.foul > (v > 8 ? 1.7 : 2.6)) { a.foul = 0; const q = -.9 + R() * 1.6, X = a.x + Math.sin(a.cap) * q, Z = a.z + Math.cos(a.cap) * q; if (a.y < .12) this.fx.goutte(X, 0, Z, a.vx, a.vz); else { const m = matiere(X, Z); this.fx.sillage(X, a.y, Z, a.vx, a.vz, v > 8 ? 1.15 : .75, m); if (v > 8 && m !== 1) { if (m === 0) this.fx.brins(X, a.y, Z, a.vx, a.vz); if (R() < .6) this.fx.motte(X, a.y, Z, a.vx, a.vz); } } }
    // cabrer
    if (a.veutCabrer !== undefined && a.v < 2.5) { a.veutCabrer -= dt; if (a.veutCabrer <= 0) { a.veutCabrer = undefined; a.cabre = 1.9; this.son.jouer('hennir', a.x, a.z); } } if (a.cabre > 0) a.cabre -= dt;
    // le choc de la charge
    const ux = Math.sin(a.cap), uz = Math.cos(a.cap); let md = T.portee ** 2;
    this.autour(a.x + ux * (T.char ? -.4 : 1.0), a.z + uz * (T.char ? -.4 : 1.0), T.char ? 4.6 : 3.4, (m) => { if (m.camp === a.camp) return; const ex = m.x - a.x, ez = m.z - a.z, q = ex * ex + ez * ez, av = ex * ux + ez * uz, la = Math.abs(ex * uz - ez * ux); if (q < md || (m.T.geant && q < 16)) { md = q; ennemi = m; }
      if (a.v > 5.2 && av > (T.char ? -3.4 : -.4) && av < 2.0 && la < (T.char ? 1.7 : 1.05) && this.t - m.choc > .7 && !m.bat.cav) { m.choc = this.t; const herisse = m.T.pique && Math.sin(m.cap) * -ux + Math.cos(m.cap) * -uz > .35 && !(m.bat.peur > 0); const dg = (24 + a.v * 5.2) * (T.hero ? 1.6 : T.char ? 1.35 : 1);
        if (m.T.geant) { this.blesser(m, dg * 1.3, a, ux, uz); a.v *= .55; this.allure(a, 'hit', .1); }
        else if (herisse) { a.v *= .30; a.stop = .35; if (a.al !== 'hit') this.allure(a, 'hit', .12); this.blesser(a, 46, m, -ux * 2, -uz * 2); this.blesser(m, dg * .55, a, ux * 3, uz * 3); if (R() < .4 && m.pv > 0) this.projeter(m, ux, uz, 4); }
        else { const lat = Math.sign(ex * uz - ez * ux) || 1; this.projeter(m, ux * .85 + uz * lat * .35, uz * .85 - ux * lat * .35, 3.2 + a.v * .55); this.blesser(m, dg, a, ux * 3, uz * 3); a.v *= .955; this.fx.poussiere(m.x, a.y + .4, m.z, a.vx, a.vz, 1.1); this.secousse = Math.max(this.secousse, .12); }
        this.son.jouer('choc', m.x, m.z); } });
    if (b.melee && b.cible && !b.cible.membres && Math.hypot(b.cible.x - a.x, b.cible.z - a.z) < b.cible.r + 3.4) ennemi = b.cible;
    if (ennemi && a.rech <= 0 && a.v < 8.5 && a.etat === 'vif') { a.rech = T.cad * (.9 + R() * .3); a.coup = .95; a.clB = ''; this.anim(a, 'selleFrappe', .12); const m = ennemi; a.frappe = { m, t: .42, d: T.deg }; if (R() < .6) this.son.jouer('souffle', a.x, a.z); }
    this.frapper(a, dt); if (T.char) this.atteler(a, dt);
    if (!(a.coup > 0)) this.anim(a, a.cri > 0 ? 'selleCri' : a.v > 7 && (b.melee || b.ordre === 'defile') ? 'selleCharge' : a.v > 2.6 ? 'selleGalop' : 'selleRepos', .28, a.chB % 1); if (a.cri > 0) a.cri -= dt;
    if (a.clB === 'selleGalop' || a.clB === 'selleCharge') a.phB = a.chB; else if (a.clB === 'selleFrappe') a.phB = Math.min(.999, a.phB + dt / .95); else if (a.clB === 'selleCor') a.phB = Math.min(.999, a.phB + dt / 1.7); else a.phB += dt / (a.clB === 'selleCri' ? 1 : 3);
  }
  // le char suit ses chevaux comme une remorque : il chasse dans les virages et saute sur les bosses
  atteler(a, dt) { const D = 2.9; let dx = a.x - a.ax, dz = a.z - a.az, l = Math.hypot(dx, dz); if (l > 9 || l < .01) { a.ax = a.x - Math.sin(a.cap) * D; a.az = a.z - Math.cos(a.cap) * D; dx = a.x - a.ax; dz = a.z - a.az; l = D; } let c = Math.atan2(dx, dz); const e = angle(c - a.cap); if (Math.abs(e) > .9) c = a.cap + Math.sign(e) * .9; const x = a.x - Math.sin(c) * D, z = a.z - Math.cos(c) * D, av = (x - a.ax) * Math.sin(c) + (z - a.az) * Math.cos(c); a.ax = x; a.az = z; a.roue = (a.roue || 0) + av / .46; const w = angle(c - (a.acap ?? c)) / Math.max(dt, .001); a.acap = c; const y = hauteur(x, z); a.ay = a.ay === undefined ? y : a.ay + (y - a.ay) * Math.min(1, dt * 14); a.api = (a.api || 0) + (Math.atan2(a.y - a.ay, D) - (a.api || 0)) * Math.min(1, dt * 8); a.aro = (a.aro || 0) + (borne(-w * a.v * .018, -.16, .16) - (a.aro || 0)) * Math.min(1, dt * 5); a.cah = Math.sin(a.roue * 1.3 + a.id) * .012 * Math.min(1, a.v / 6); if (a.v > 5 && a.ay > .1 && R() < dt * 14) { const k = R() < .5 ? .8 : -.8, X = x + Math.cos(c) * k, Z = z - Math.sin(c) * k; this.fx.sillage(X, a.ay, Z, a.vx, a.vz, .9, matiere(X, Z)); } }
  frapper(a, dt) { const f = a.frappe; if (!f) return; f.t -= dt; if (f.t > 0) return; a.frappe = null; const m = f.m; if (m.mort || m.etat === 'mort') return; const ux = Math.sin(a.cap), uz = Math.cos(a.cap); if (m.genre) { this.frapperBati(m, f.d * (a.bat?.cav ? .7 : 1.15) * (a.camp ? 1 + .22 * this.am.lames : 1), a); return; } if (Math.hypot(m.x - a.x, m.z - a.z) > a.T.portee + (m.T.geant ? 2.4 : 1.2)) return; let d = f.d * (.8 + R() * .4); if (a.T.contre && (m.T.geant || m.bat?.cav)) d *= a.T.contre; if (a.T.pique && m.bat?.cav) d *= 2.2; this.son.jouer(m.bat && !m.bat.civ && m.T.famille === 'inf' ? (R() < .5 ? 'bouclier' : 'fer') : 'fer', m.x, m.z); if (R() < .5) this.fx.eclat(m.x, m.y + (m.bat?.cav ? 2 : 1.3), m.z);
    if (a.T.geant) { this.fx.boum(m.x, m.y, m.z, 9); this.son.jouer('choc', m.x, m.z); this.son.jouer('lourd', m.x, m.z); this.secousse = Math.max(this.secousse, .3); this.autour(m.x, m.z, 3, (q, l) => { if (q.camp === a.camp) return; const n = Math.sqrt(l) + .2; if (!q.bat.cav) this.projeter(q, (q.x - a.x) / 4, (q.z - a.z) / 4, 5); else if (q.al !== 'hit') this.allure(q, 'hit', .1); this.blesser(q, d * (l < 1 ? 1 : .55), a, ux * 4, uz * 4); }); return; }
    this.blesser(m, d, a, ux * 1.5, uz * 1.5); }
  frapperBati(b, d, src) { if (b.mort || b.genre === 'tour' && ville.fermee) return; if (src?.bat?.bonus > 0) d *= 1.5; b.pv -= d; b.touche = this.t; if (R() < .25) this.fx.eclat(src.x + Math.sin(src.cap) * 1.4, src.y + 1.4, src.z + Math.cos(src.cap) * 1.4); this.son.jouer('pierre', b.x, b.z); if (b.camp && (!this.alT || this.t - this.alT > 22)) { this.alT = this.t; this.dire('alerte', b.nom + ' est attaqué !'); this.dire('ping', [b.x, b.z]); } if (!b.camp && !b.sursaut && b.pv < b.max * .65) { b.sursaut = true; const P = b.genre === 'tour' ? [['garde', 'garde'], ['garde', 'dardanien', 'garde'], ['garde', 'dardanien', 'charT', 'garde']][this.niv] : { amazones: [['amazone'], ['amazone', 'archerTroyen'], ['amazone', 'amazone']], cyclope: [['dardanien'], ['cyclope'], ['cyclope', 'dardanien']], lyciens: [['garde'], ['garde', 'dardanien'], ['garde', 'charT', 'dardanien']] }[b.peuple][this.niv]; P.forEach((t, i) => this.creer(t, 0, b.x + (i - (P.length - 1) / 2) * 8, b.z + b.r + 7, 0)); this.dire('alerte', b.genre === 'tour' ? 'La garde de Priam se jette dans la bataille !' : b.nom + ' : des renforts surgissent !'); this.son.jouer('tambour'); } if (b.pv <= 0) this.detruire(b); }
  bouger(a, mx, mz) { // on glisse le long de l'obstacle, toujours du même côté
    const x = a.x + mx, z = a.z + mz; if (!bloque(x, z)) { a.x = x; a.z = z; return; } if (bloque(a.x, a.z)) { const [q, s] = pointLibre(a.x, a.z), d = Math.hypot(q - a.x, s - a.z) || 1; a.x += (q - a.x) / d * .12; a.z += (s - a.z) / d * .12; return; }
    const p = a.gl || 1; for (const t of [.45, .9, 1.4]) for (const k of [p, -p]) { const c = Math.cos(t), s = Math.sin(t) * k, f = .45 + .55 * c, u = a.x + (mx * c + mz * s) * f, v = a.z + (mz * c - mx * s) * f; if (!bloque(u, v)) { a.x = u; a.z = v; a.gl = k; return; } } a.gl = -p; if (a.bat?.cav) a.v *= .9;
  }

  /* ----- le fantassin ----- */
  fantassin(a, b, dt) {
    a.rech -= dt; if (a.coup > 0) a.coup -= dt; if (a.sur || b.ordre === 'rempart' && this.embarquer(a, b)) { this.rempart(a, b, dt); this.lacher(a, dt); this.gestes(a, b, dt); return; } const T = a.T, arc = T.famille === 'arc'; let tx, tz, vv = T.vit * (b.bonus > 0 ? 1.15 : 1), cv = null, e = a.cible;
    if (b.peur > 0) { a.cible = e = null; const h = this.heros?.membres[0]; if (h) { const dx = a.x - h.x, dz = a.z - h.z, l = Math.hypot(dx, dz) || 1; tx = a.x + dx / l * 5; tz = a.z + dz / l * 5; } else { tx = a.x; tz = a.z; } }
    else if (b.melee && b.cible) {
      a.chx = (a.chx || 0) - dt; if (!e || e.etat !== 'vif' || e.pv <= 0 || e.mort || a.chx <= 0) { a.chx = .5 + R() * .3; e = null; let m = 1e9; if (!b.cible.membres) { this.autour(a.x, a.z, arc ? 16 : 6.5, (q, d) => { if (q.camp !== a.camp && d < m && (arc || droit(a.x, a.z, q.x, q.z))) { m = d; e = q; } }); e ??= b.cible; } else { for (const q of b.cible.membres) { if (q.etat !== 'vif') continue; const d = (q.x - a.x) ** 2 + (q.z - a.z) ** 2 + (arc ? R() * 200 : 0); if (d < m) { m = d; e = q; } } if (!arc) this.autour(a.x, a.z, 5, (q, d) => { if (q.camp !== a.camp && d < m && droit(a.x, a.z, q.x, q.z)) { m = d; e = q; } }); } a.cible = e; }
      if (e) { const ex = e.x - a.x, ez = e.z - a.z, d = Math.hypot(ex, ez), rr = (e.r || (e.T?.geant ? 1.4 : e.bat?.cav ? .8 : 0)), po = arc ? this.portee(b) : T.portee; cv = Math.atan2(ex, ez);
        if (d - rr < po) { tx = a.x; tz = a.z; vv = 0; if (a.rech <= 0 && a.v < 1.5) { a.rech = T.cad * (.85 + R() * .3); const A = MVT[b.type].att, [cl, du, im] = A[R() * A.length | 0]; a.coup = a.duree = du; a.clB = ''; this.anim(a, cl, .12); if (arc) a.fleche = { e, t: im }; else { a.frappe = { m: e, t: im, d: T.deg }; if (R() < .5) this.son.jouer('souffle', a.x, a.z); } } }
        else { const k = e.genre ? (rr + 1) / d : 0, q = this.detour(a, e.x - ex * k, e.z - ez * k, d - rr, dt); if (q) { const u = q[0] - a.x, w = q[1] - a.z, l = Math.hypot(u, w) || 1; tx = a.x + u / l * 3; tz = a.z + w / l * 3; cv = null; } else { tx = a.x + ex / d * 3; tz = a.z + ez / d * 3; } } }
    } else a.cible = null;
    if (tx === undefined) [tx, tz] = b.civ || b.N === 1 ? [b.x, b.z] : b.ordre === 'rempart' && !b.route.length && b.esc ? b.esc.pied : this.poste(b, a);
    let dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz); if (!a.cible) { const q = this.detour(a, tx, tz, d, dt); if (q) { dx = q[0] - a.x; dz = q[1] - a.z; d = Math.max(4.1, Math.hypot(dx, dz)); } } if (d < .25) vv = 0; else if (!a.cible) vv = Math.min(vv * (d > 4 ? 1.25 : 1), d * 2.4);
    let wx = d > .01 ? dx / d * vv : 0, wz = d > .01 ? dz / d * vv : 0; const rs = T.geant ? 1.9 : 1.12; let px = 0, pz = 0; this.autour(a.x, a.z, rs + .5, (m, q) => { if (m === a) return; const l = Math.sqrt(q) + .01, r = m.bat.cav ? 1.25 : m.T.geant ? 1.9 : rs; if (l < r) { const f = (r - l) / l * (m.camp === a.camp ? 2.6 : 4); px += (a.x - m.x) * f; pz += (a.z - m.z) * f; } });
    a.vx += (wx + px - a.vx) * Math.min(1, dt * 9); a.vz += (wz + pz - a.vz) * Math.min(1, dt * 9); if (Math.abs(a.vx) + Math.abs(a.vz) < .12) a.vx = a.vz = 0; this.bouger(a, a.vx * dt, a.vz * dt); a.v = Math.hypot(a.vx, a.vz); a.y += (hauteur(a.x, a.z) - a.y) * Math.min(1, dt * 16);
    if (cv === null) cv = a.v > .7 ? Math.atan2(a.vx, a.vz) : a.versX !== null && a.versX !== undefined ? Math.atan2(a.versX - a.x, a.versZ - a.z) : b.cap; a.cap += borne(angle(cv - a.cap), -9 * dt, 9 * dt);
    this.lacher(a, dt); this.gestes(a, b, dt);
  }
  lacher(a, dt) { if (a.fleche) { a.fleche.t -= dt; if (a.fleche.t <= 0) { const m = a.fleche.e; a.fleche = null; if (m && !m.mort && m.etat !== 'mort') m.genre ? this.tirerBati(a, m) : this.tirer(a.x + Math.sin(a.cap) * .7, a.y + 1.5, a.z + Math.cos(a.cap) * .7, m, a.T.deg, a); } } this.frapper(a, dt); }
  gestes(a, b, dt) {
    const T = a.T;
    if (!(a.coup > 0) && b.civ && !(a.touche > 0)) { const g = a.geste && a.v < 1 ? a.geste : a.charge > 0 && !(b.fuite > 0) ? a.v > .4 ? a.quoi === 'bois' ? 'vPorteBois' : 'vPorteOr' : 'vRepos' : a.v > 2.6 ? 'vCourse' : a.v > .4 ? 'vMarche' : 'vRepos'; this.anim(a, g, .22, PAS[a.clB] ? a.phB % 1 : 0); if (a.geste && a.phGeste !== undefined && g !== 'vBatir') a.phB = a.phGeste; }
    else if (!(a.coup > 0)) { const M = MVT[b.type]; this.anim(a, a.cri > 0 ? 'cri' : a.touche > 0 ? 'touche' : a.v > 2.6 ? M.course : a.v > .4 ? M.marche : b.melee || T.pique && b.garnison ? M.garde : M.repos, .2, a.v > .4 && PAS[a.clB] ? a.phB % 1 : R()); }; if (a.cri > 0) a.cri -= dt;
    a.touche = Math.max(0, (a.touche || 0) - dt); const c = a.clB; if (PAS[c]) { const p = Math.floor(a.phB * 2 + .2); a.phB += a.v * dt / (PAS[c] * (T.geant ? 1 : a.ech)); if (Math.floor(a.phB * 2 + .2) !== p && !a.sur && a.v > .5 && !this.demo) this.pied(a, Math.floor(a.phB * 2 + .2) & 1); } else if (a.coup > 0) a.phB = Math.min(.999, a.phB + dt / a.duree); else if (c === 'touche') a.phB = Math.min(.999, a.phB + dt / .33); else if (c === 'vCouper' || c === 'vMiner' || c === 'vFaucher' || c === 'vTir') { } else a.phB += dt / (c === 'cri' ? 1 : c === 'vBatir' ? 1.1 : c === 'vDepecer' ? 2.1 : 2.5);
  }
  tirerBati(a, b) { const an = Math.atan2(a.x - b.x, a.z - b.z), x = b.x + Math.sin(an) * b.r * .8, z = b.z + Math.cos(an) * b.r * .8; this.son.jouer('arc', a.x, a.z); this.fx.fleche([a.x, a.y + 1.5, a.z], [x, hauteur(x, z) + 2 + R() * 3, z], .5 + Math.hypot(x - a.x, z - a.z) / 34, false, () => { if (!b.mort) this.frapperBati(b, a.T.deg * .5, a); }); }
  envol(a, dt) {
    if (a.etat === 'vol') { a.vy -= 15 * dt; a.ty += a.vy * dt; const x = a.x + a.vx * dt, z = a.z + a.vz * dt; if (!bloque(x, z)) { a.x = x; a.z = z; } a.y = hauteur(a.x, a.z); a.tang += a.spin * dt; a.phB += dt * 1.4; a.v = 0; if (a.ty <= 0 && a.vy < 0) { a.ty = 0; a.tang = 0; a.etat = a.pv > 0 ? 'terre' : 'mort'; a.t = 0; a.clB = a.pv > 0 ? 'releve' : 'mortB'; a.phB = a.pv > 0 ? 0 : .999; a.mx = 1; a.cap += Math.PI * 0; this.fx.poussiere(a.x, a.y, a.z, a.vx, a.vz, 1); a.vx = a.vz = 0; } }
    else if (a.etat === 'terre') { a.t += dt; if (a.t > .6) { a.phB += dt / 1.15; if (a.phB >= .97) { a.etat = 'vif'; a.phB = .97; this.anim(a, MVT[a.bat.type]?.garde || 'repos', .2); } } }
  }
  // étoffes et crins : l'élan suit en retard, le balancement réagit aux virages comme un ressort
  souffler(a, dt) {
    const S = a.sou ??= [R() * 6, 0, 0, 0], e = a.etat === 'vol' ? .6 : borne((a.v || 0) / 11.5, 0, 1); S[1] += (e - S[1]) * (1 - Math.exp(-dt * 2.6)); S[0] += dt * (1.9 + 5.2 * S[1]);
    const w = dt > 0 ? borne(angle(a.cap - (a.capA ?? a.cap)) / dt, -4, 4) : 0; a.capA = a.cap; a.vb = (a.vb || 0) + (( w * .22 * (.35 + S[1]) - S[2]) * 26 - (a.vb || 0) * 6.5) * Math.min(dt, .05); S[2] = borne(S[2] + a.vb * dt, -.7, .7);
    const r = a.T.cheval && a.v > 2.5 ? Math.sin((a.chB || 0) * TAU) * .05 * S[1] : 0; S[3] += (r - S[3]) * Math.min(1, dt * 10);
  }
  /* ----- traces de passage ----- */
  empreinte(a, k) { // un sabot touche le sol
    const lat = k & 1 ? .20 : -.20, av = k > 1 ? .62 : -.72, s = Math.sin(a.cap), c = Math.cos(a.cap), x = a.x + s * av + c * lat, z = a.z + c * av - s * lat; if (a.y < .1) { if (a.v > 1) this.fx.goutte(x, 0, z, a.vx * .6, a.vz * .6); return; } const m = matiere(x, z); if (m !== 1) this.fx.trace(x, z, a.cap + (R() - .5) * .2, 0, 1, m); if (a.v > 1.2 && a.v < 4.6 && R() < .5) this.fx.sillage(x, a.y, z, a.vx, a.vz, .32, m); }
  pied(a, g) { // un pas de fantassin
    const T = a.T, s = Math.sin(a.cap), c = Math.cos(a.cap), l = (g ? .13 : -.13) * a.ech, x = a.x + c * l, z = a.z - s * l; if (a.y < .1) { this.fx.goutte(x, 0, z, a.vx * .4, a.vz * .4); return; } const m = matiere(x, z);
    if (T.geant) { this.fx.trace(x + c * l * 2, z - s * l * 2, a.cap, 1, 3.4, m); for (let i = 0; i < 7; i++) { const b = i / 7 * TAU; this.fx.sillage(x + Math.cos(b) * .9, a.y, z + Math.sin(b) * .9, Math.cos(b) * 9, Math.sin(b) * 9, 1.1, m); } this.fx.motte(x, a.y, z, 0, 0); this.secousse = Math.max(this.secousse, .10); return; }
    if (m !== 1) this.fx.trace(x, z, a.cap, 1, a.ech, m); if (a.v > 2.2 || R() < .35) this.fx.sillage(x, a.y, z, a.vx, a.vz, a.v > 2.2 ? .55 : .30, m); if (m === 0 && a.v > 2.2 && R() < .25) this.fx.brins(x, a.y, z, a.vx, a.vz); }
  commun(a, dt) { this.souffler(a, dt); if (a.etat !== 'vol' && !a.sur && a.y > .1 && !this.demo) this.M.ancrage?.fouler(a.x, a.z, a.T.geant ? 1.5 : a.T.char ? 1.3 : a.T.cheval && !a.seul ? 1.0 : .5, a.v > .3 || a.etat === 'mort' ? 1 : .8, dt * (a.v > .5 ? a.T.geant ? 3 : a.T.cheval ? 2.2 : 1.0 : .03)); a.eclat = Math.max(0, a.eclat - dt); if (a.mx < 1) a.mx = Math.min(1, a.mx + dt * (a.mvt || 6)); if (a.chM < 1) a.chM = Math.min(1, a.chM + dt * (a.cvt || 3)); if (a.etat === 'mort') { if (a.al === 'death') a.chB = Math.min(.999, a.chB + dt / 1.7); if (a.clB.startsWith('mort')) a.phB = Math.min(.999, a.phB + dt / (a.clB === 'mortA' ? 1.9 : 1.0) / (a.T.geant ? 1.5 : 1)); } }
  couleur(a) { return a.teinte || (a.T.hero && !a.geo ? HEROS[a.T.geo].tenue : a.camp ? COUL.joueur : COUL[a.geo || a.T.geo] || COUL.ennemi); }
}

/* ---------- mise en image ---------- */
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const SIL = { joueur: [.20, .50, 1], ennemi: [1, .20, .08], civil: [1, .84, .42] };
const ASSISE = .86; // hauteur du fessier dans le modèle debout
const CAPE = { hoplite: 0, myrmidon: 0, cavalier: 1, achille: 0, ulysse: 0, hector: 0, dardanien: 0 };
const SURCHAR = { selleRepos: 'charRepos', selleGalop: 'charPret', selleCharge: 'charPret', selleFrappe: 'charFrappe', selleCri: 'cri', selleCor: 'cri' };
export class Rendu {
  constructor(sc, ch, so, be, Troupe, Silhouette, q) {
    this.ch = ch; this.so = so; this.q = q; const n = q.chevaux; this.corpsC = ch.geos.map((g, i) => new Troupe(g, ch.mats[i], i ? n : 14, sc, i === 2)); const inv = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); this.ombres = new Troupe(ch.geos[2], [inv, ch.mats[2][1]], n, sc); this.ombres.mesh.receiveShadow = false; this.crins = new Troupe(ch.crins.geo, ch.crins.mats, n, sc, true, true); this.selles = ch.selle.geos.map((g, i) => new Troupe(g, ch.selle.mats, i ? n : 14, sc, i === 1));
    this.sol = {}; this.solO = {}; const vus = Object.keys(so.geos).filter(k => so.geos[k][2]); for (const k of vus) { const N = HEROS[k] ? 2 : { cyclope: 8, cavalier: 90, amazone: 60, cocher: 50, villageois: 26, villageoise: 26 }[k] || 150; this.sol[k] = so.geos[k].map((g, i) => new Troupe(g, so.mats[k], i ? N : Math.min(N, q.detail < 1 ? 10 : 26), sc, i === 2)); this.solO[k] = new Troupe(so.geos[k][2], [inv, so.mats[k][1]], N, sc); this.solO[k].mesh.receiveShadow = false; }
    this.capes = { h: new Troupe(so.capes.h.geo, so.capes.h.mats, 260, sc, true, true), f: new Troupe(so.capes.f.geo, so.capes.f.mats, 2, sc, true, true) };
    this.be = be; this.betes = {}; for (const k in be.geos) this.betes[k] = be.geos[k].map((g, i) => new Troupe(g, be.mats, k === 'mouton' ? 60 : 48, sc, true));
    this.sil = { cheval: new Silhouette(ch.geos[2], ch.os, n, sc) }; for (const k of vus) this.sil[k] = new Silhouette(so.geos[k][2], so.os[so.rig(k)], HEROS[k] || k === 'cyclope' ? 8 : 90, sc); this.tour = 0; this.chars = creerChars(sc, q);
    this.toutes = [...Object.values(this.betes).flat(), ...Object.values(this.sil), ...this.corpsC, ...this.selles, this.ombres, this.crins, ...Object.values(this.sol).flat(), ...Object.values(this.solO), this.capes.h, this.capes.f]; this.r = [0, 0, 0];
  }
  // image courante et suivante : entre deux poses, le mouvement est lissé
  img(C, cl, ph) { const c = C[cl]; if (!c) return 0; const p = c.loop ? ph - Math.floor(ph) : Math.min(.999, Math.max(0, ph)); return c.start + Math.min(c.n - 1, Math.floor(p * c.n)); }
  paire(C, clA, phA, clB, phB, mx) { const o = this.r; if (mx < 1) { o[0] = this.img(C, clA, phA); o[1] = this.img(C, clB, phB); o[2] = mx; return o; } const c = C[clB]; if (!c) { o[0] = o[1] = 0; o[2] = 1; return o; } const p = (c.loop ? phB - Math.floor(phB) : Math.min(.999, Math.max(0, phB))) * (c.loop ? c.n : c.n - 1), i = Math.floor(p); o[0] = c.start + i % c.n; o[1] = c.start + (c.loop ? (i + 1) % c.n : Math.min(c.n - 1, i + 1)); o[2] = p - i; return o; }
  dessiner(jeu, cam, fr) {
    for (const t of this.toutes) t.vider(); this.chars.vider(); this.tour++; const C = this.ch.clips, As = this.ch.assise, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z; this.sph ??= new THREE.Sphere(); const zoom = Math.tan(cam.fov * Math.PI / 360) / .364;
    const un = a => {
      if (a.bat?.cache) return; const m = ((a.x - cx) ** 2 + (a.y - cy) ** 2 + (a.z - cz) ** 2) * zoom * zoom; if (m < (a.T.geant ? 70 : 6) * zoom * zoom && !jeu.demo) return; if (m > 900) { V.set(a.x, a.y + 1, a.z); if (!fr.intersectsSphere(this.sph.set(V, a.T.char ? 7 : 5))) return; }
      if (a.etat !== 'mort' && !jeu.demo && (this.tour + (a.id | 0)) % 5 === 0) a.cache = m > 150 && cache(a.x, a.y + (a.T.cheval ? 1.7 : 1.3) * (a.T.geant ? 2.4 : 1), a.z, cx, cy, cz); const S = a.cache && a.etat !== 'mort' && !jeu.demo ? a.camp ? a.bat?.civ ? SIL.civil : SIL.joueur : SIL.ennemi : null;
      const co = jeu.couleur(a), g = Math.floor(co[1] * 255) + borne(co[2], .02, .97), has = a.id % 997, elan = borne((a.v || 0) / 12, .02, .97), vol = a.etat === 'vol' ? .6 : 0; let y = a.y + a.ty, x = a.x, z = a.z, tang = a.tang, cap = a.cap, roul = 0;
      if (a.T.char && !a.seul && a.ax !== undefined) { this.char(a, m, C, S, co, g, has, elan, jeu); return; }
      if (a.T.cheval && !a.seul) {
        let cb = 0; if (a.cabre > 0) { const t = 1 - a.cabre / 1.9; cb = lisse(t, 0, .28) * (1 - lisse(t, .62, 1)); } const te = tang - cb * .82; let ax = x, ay = y, az = z; if (cb) { const p = -.72, r = p - Math.cos(te) * p; ax += Math.sin(cap) * r; az += Math.cos(cap) * r; ay += Math.sin(te) * p; }
        let [fa, fb, mx] = this.paire(C, a.alA, a.chA, a.al, a.chB, a.chM); if (cb > .02) { fa = fb; fb = C.jump.start + 5; mx = Math.max(cb * .8, 0); }
        const l = m < 500 * this.q.detail && this.corpsC[0].n < 14 ? 0 : m < 3800 * this.q.detail ? 1 : 2; if (l < 2) this.ombres.mettre(ax, ay, az, cap, te, a.roul, a.ech, 0, fa, fb, mx, has / 997, 0, 0, 0, has); this.corpsC[l].mettre(ax, ay, az, cap, te, a.roul, a.ech, a.eclat, fa, fb, mx, has / 997, a.robe, g, co[0], has + elan); if (m < 22000) this.crins.mettre(ax, ay, az, cap, te, a.roul, a.ech, 0, fa, fb, mx, has / 997, a.robe, g, co[0], has + elan, a.sou); if (l < 2) this.selles[l].mettre(ax, ay, az, cap, te, a.roul, a.ech, 0, fa, fb, mx, has / 997, a.robe, g, co[0], has + elan);
        if (S) this.sil.cheval.mettre(ax, ay, az, cap, te, a.roul, a.ech, 0, fa, fb, mx, 0, S[0], S[1], S[2], 0); if (a.sansCavalier) return;
        // le cavalier est posé sur la selle, au même os que le cuir : il ne peut pas s'en décoller
        const s = (k) => mel(As[fa * 4 + k], As[fb * 4 + k], mx); tang = te + s(2) * .75; roul = a.roul; V.set(0, s(0) * a.ech, s(1) * a.ech).applyEuler(E.set(te, cap, a.roul, 'YXZ')); x = ax + V.x; y = ay + V.y; z = az + V.z;
        V.set(0, ASSISE * a.ech, 0).applyEuler(E.set(tang, cap, roul, 'YXZ')); x -= V.x; y -= V.y; z -= V.z;
      } else if (a.etat === 'vol') { const p = .95; x += -Math.sin(tang) * p * Math.sin(cap); z += -Math.sin(tang) * p * Math.cos(cap); y += p - Math.cos(tang) * p; }
      const k = a.geo || a.T.geo, rg = this.so.rig(k), [f0, f1, mx] = this.paire(this.so.clips[k], a.clA, a.phA, a.clB, a.phB, a.mx), T = this.sol[k], gd = (a.T.geant ? 6 : 1) * this.q.detail, l = m < 190 * gd && T[0].n < T[0].max ? 0 : m < 1700 * gd ? 1 : 2, el = has + Math.max(elan, vol);
      T[l].mettre(x, y, z, cap, tang, roul, a.ech, a.eclat, f0, f1, mx, has / 997, 0, g, co[0], el); if (l < 2) this.solO[k].mettre(x, y, z, cap, tang, roul, a.ech, 0, f0, f1, mx, has / 997, 0, g, co[0], el);
      if (S && !jeu.cine) this.sil[k].mettre(x, y, z, cap, tang, roul, a.ech, 0, f0, f1, mx, 0, S[0], S[1], S[2], 0);
      let cp = CAPE[k]; if (a.seul) cp = 0; if (cp !== undefined && m < 9000) this.capes[rg].mettre(x, y, z, cap, tang, roul, a.ech, 0, f0, f1, mx, has / 997, cp, g, co[0], el, a.sou);
    };
    for (const b of jeu.bats) for (const a of b.membres) un(a); for (const a of jeu.corps) un(a); for (const d of jeu.figurants || []) un(d);
    for (const L of [jeu.betes, jeu.moutons]) for (const a of L || []) { const m = ((a.x - cx) ** 2 + (a.y - cy) ** 2 + (a.z - cz) ** 2) * zoom * zoom; if (m > 60000) continue; V.set(a.x, a.y + 1, a.z); if (!fr.intersectsSphere(this.sph.set(V, 5))) continue; const [f0, f1, mx] = this.paire(this.be.clips[a.bete], a.clA, a.phA, a.clB, a.phB, a.mx), h = a.id % 97 / 97; this.betes[a.bete][m < 1500 * this.q.detail ? 0 : 1].mettre(a.x, a.y, a.z, a.cap, 0, 0, a.ech, 0, f0, f1, mx, h, .88 + h * .24, h, 0, 0); } for (const t of this.toutes) t.envoyer(); this.chars.envoyer();
  }
  // un char : deux chevaux côte à côte, la caisse, ses roues, le cocher et le combattant debout
  char(a, m, C, S, co, g, has, elan, jeu) {
    const mort = a.etat === 'mort', c = Math.cos(a.cap), s = Math.sin(a.cap), l = m < 460 * this.q.detail && this.corpsC[0].n < 13 ? 0 : m < 3800 * this.q.detail ? 1 : 2; let cb = 0; if (a.cabre > 0) { const t = 1 - a.cabre / 1.9; cb = lisse(t, 0, .28) * (1 - lisse(t, .62, 1)); }
    for (const e of [-1, 1]) { const ph = e > 0 ? .07 : 0; let [fa, fb, mx] = this.paire(C, a.alA, a.chA + (a.alA === 'death' ? 0 : ph), a.al, a.al === 'death' ? a.chB : a.chB + ph, a.chM); const te = a.tang - cb * .62 * (e > 0 ? 1 : .8), y0 = cb ? Math.sin(te) * -.72 : 0; if (cb > .02) { fa = fb; fb = C.jump.start + 5; mx = cb * .8; } const x = a.x + c * e * .60, z = a.z - s * e * .60, y = a.y + a.ty + y0, cap = a.cap + (mort ? e * .25 : 0), h2 = (has + (e > 0 ? 13 : 0)) % 997; if (l < 2) this.ombres.mettre(x, y, z, cap, te, a.roul, a.ech * .95, 0, fa, fb, mx, h2 / 997, 0, 0, 0, h2); this.corpsC[l].mettre(x, y, z, cap, te, a.roul, a.ech * .95, a.eclat, fa, fb, mx, h2 / 997, a.robe, g, co[0], h2 + elan); if (m < 22000) this.crins.mettre(x, y, z, cap, te, a.roul, a.ech * .95, 0, fa, fb, mx, h2 / 997, a.robe, g, co[0], h2 + elan, a.sou); if (S) this.sil.cheval.mettre(x, y, z, cap, te, a.roul, a.ech * .95, 0, fa, fb, mx, 0, S[0], S[1], S[2], 0); }
    const k = mort ? Math.min(1, a.t * 1.6) : 0, ar = (a.aro || 0) + k * 1.1, ap = -(a.api || 0) + (a.cah || 0), Y = a.ay + a.ty + (a.cah || 0) - k * .1; this.chars.mettre(a.ax, Y, a.az, a.acap, ap, ar, a.roue, a.T.hero ? (a.camp ? 2 : 3) : a.camp ? 0 : 1); if (mort) return;
    const cc = Math.cos(a.acap), ss = Math.sin(a.acap), pied = (u, w) => [a.ax + cc * u + ss * w - Math.sin(ar) * 0, Y + .60 + w * -Math.sin(ap) - u * Math.sin(ar), a.az - ss * u + cc * w], ll = m < 190 * this.q.detail ? 0 : m < 1700 * this.q.detail ? 1 : 2; const homme = (ge, u, w, cl, clA, ph, phA, mx0, cape, tour = 0) => { const T = this.sol[ge], [x, y, z] = pied(u, w), [f0, f1, mx] = this.paire(this.so.clips[ge], clA, phA, cl, ph, mx0), q = Math.min(ll, 2), lv = q === 0 && T[0].n >= T[0].max ? 1 : q; T[lv].mettre(x, y, z, a.acap + tour, ap * .6, ar * .6, 1.02, a.eclat, f0, f1, mx, has / 997, 0, g, co[0], has + elan); if (lv < 2) this.solO[ge].mettre(x, y, z, a.acap + tour, ap * .6, ar * .6, 1.02, 0, f0, f1, mx, has / 997, 0, g, co[0], has + elan); if (S) this.sil[ge].mettre(x, y, z, a.acap + tour, 0, 0, 1.02, 0, f0, f1, mx, 0, S[0], S[1], S[2], 0); if (cape && m < 9000) this.capes[this.so.rig(ge)].mettre(x, y, z, a.acap + tour, ap * .6, 0, 1.02, 0, f0, f1, mx, has / 997, 0, g, co[0], has + elan, a.sou); };
    const e = a.T.hero ? .30 : .28; homme('cocher', -e, .12, 'cocher', 'cocher', a.chB * .5, 0, 1, false); homme(a.T.geo, e + .02, -.10, SURCHAR[a.clB] || 'charRepos', SURCHAR[a.clA] || 'charRepos', a.phB, a.phA, a.mx, CAPE[a.T.geo] !== undefined);
  }
}
Object.assign(Jeu.prototype, Cite, Remparts, Faune); Object.defineProperties(Jeu.prototype, Object.getOwnPropertyDescriptors(Histoire));
