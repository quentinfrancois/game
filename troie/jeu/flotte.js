// La flotte : le port bâtit les navires sur sa cale, les met à l'eau, et ils vivent leur vie en mer. Ils prennent le vent, rament contre lui, accostent, embarquent des troupes, commercent et se battent.
// Tout vit ici hors des bataillons : un navire n'est pas une troupe. Le dessin est partagé : une forme par genre de coque, toutes les voiles ensemble, toutes les rames ensemble.
import * as THREE from '../lib/three.module.min.js';
import { coque } from './navires.js'; import { Voiles, Rames, Sillages } from './greement.js';
import { CALE, MOLE, QUAI, DZ, pente } from './port.js';
import { matBati } from './bati.js'; import { ILE } from './chapitre.js'; import { brume } from './brume.js'; import { vent } from './vent.js'; import { temps } from './troupes.js';
import { NIVEAU } from './eau.js'; import { BX, LZ, large, fleuve, sol, bloque, hauteur, obstacle } from './monde.js'; import { paroi } from './parois.js';
import { RES } from './cite.js'; import { pointLibre, MVT, majPassages } from './bataille.js';

const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, R = Math.random, borne = (v, a, b) => v < a ? a : v > b ? b : v, mel = (a, b, t) => a + (b - a) * t, lisse = (t, a = 0, b = 1) => { t = borne((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, tour = a => a - Math.round(a / TAU) * TAU, vers = (a, b, d) => a + borne(b - a, -d, d);
export const AU_LARGE = ILE ? LZ - 8 : LZ + 66; // jusqu'où l'on navigue : passé le bord du pays, la mer continue, et un navire a besoin de place pour virer
export const ORDRE_NEFS = ['transport', 'marchand', 'assaut', 'geante'], MAXN = 8;
// vit : mètres par seconde ; tour : radians par seconde ; bord : troupes à bord ; marge : eau qu'il lui faut autour de lui
export const NAVIRES = {
  transport: { nom: 'Navire de transport', ico: 'nef', cout: { bois: 160 }, temps: 24, pv: 1900, vit: 10.5, acc: 2.3, tour: .50, bord: 4, marge: 9, role: 'Porte quatre troupes et les débarque où tu veux sur le rivage' },
  marchand: { nom: 'Navire marchand', ico: 'amphore', cout: { bois: 140, nour: 40 }, temps: 24, pv: 1500, vit: 9, acc: 1.8, tour: .42, bord: 0, marge: 9, role: 'Part au loin et revient chargé : vivres, fer ou bois, à toi de choisir' },
  assaut: { nom: 'Trirème d’assaut', ico: 'eperon', cout: { bois: 220, fer: 90 }, temps: 36, pv: 2800, vit: 14, acc: 3.3, tour: .66, bord: 1, marge: 10, role: 'Éperon de bronze et archers : elle coule les pirates et couvre le rivage' },
  geante: { nom: 'La Syracusaine', ico: 'trident', cout: { bois: 700, pierre: 160, fer: 220, nour: 200 }, temps: 95, pv: 9500, vit: 6.6, acc: .8, tour: .17, bord: 8, marge: 24, role: 'Énorme : huit tours, une catapulte, des jardins, et huit troupes à bord' },
};
// ce que le marchand emporte, ce qu'il rapporte
export const ROUTES = {
  vin: { nom: 'Vivres de Lemnos', ico: 'nour', donne: { fer: 20 }, rend: ['nour', 190], dit: 'Sur la plage de Troie, les nefs de Lemnos livrent le vin du fils de Jason ; les Achéens le paient en bronze, en fer, en peaux et en bœufs (Iliade, VII, 467).' },
  fer: { nom: 'Fer des Taphiens', ico: 'fer', donne: { nour: 110 }, rend: ['fer', 60], dit: 'Mentès, roi des Taphiens amis de la rame, traverse la mer avec une cargaison de fer étincelant (Odyssée, I, 184).' },
  bois: { nom: 'Bois des forêts', ico: 'bois', donne: { nour: 80 }, rend: ['bois', 170], dit: 'L’épave d’Uluburun, coulée vers 1300 avant J.-C., portait des billes d’ébène, dix tonnes de cuivre et une tonne d’étain.' },
};

/* ---------- le rivage ---------- */
const penteMer = (x, z, e = 9) => { const a = large(x + e, z) - large(x - e, z), b = large(x, z + e) - large(x, z - e), l = Math.hypot(a, b) || 1; return [a / l, b / l]; }; // vers le large
const auRivage = (x, z, d = 0) => { for (let i = 0; i < 8; i++) { const k = d - large(x, z); if (Math.abs(k) < .04) break; const [a, b] = penteMer(x, z); x += a * k; z += b * k; } return [x, z]; };
// du repère du port (u le long du rivage, v vers le large, 0 au bord de l'eau) au monde, et retour
export const duPort = (b, u, v) => { const c = C(b.ry), s = S(b.ry); v += DZ; return [b.x + u * c + v * s, b.z - u * s + v * c]; };
export const auPort = (b, x, z) => { const c = C(b.ry), s = S(b.ry), dx = x - b.x, dz = z - b.z; return [dx * c - dz * s, dx * s + dz * c - DZ]; };
const DEMI = 22.5, FOND_ = -21;

/* ---------- ce qui est partagé par tous les navires ---------- */
let VUE = null; const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
function monterVue(sc) {
  if (VUE?.sc === sc) return VUE; const V = VUE = { sc, voiles: new Voiles(sc), sillages: new Sillages(sc, 24), rames: {}, rameurs: {}, sombre: null };
  for (const k of [...ORDRE_NEFS, 'barque']) { const c = coque(k); V.rames[k] = new Rames(sc, c.rames, k === 'geante' ? 2 : MAXN); const L = []; for (const [x, y, z, , r] of c.rames) if (!r && k !== 'geante') for (const s of [-1, 1]) L.push([s * (x - .62), y - 1.02, z + .30]); V.rameurs[k] = L; }
  { const g = coque('transport').geo, n = new THREE.BufferGeometry(), c = g.attributes.color, a = new Float32Array(c.count * 3); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(g.index); for (let i = 0; i < c.count; i++) { const r = c.getX(i), v = c.getY(i), b = c.getZ(i), bleu = b > r * 1.25, l = (r + v + b) / 3; a.set(bleu ? [.34, .035, .02] : [l * .62, l * .46, l * .36], i * 3); } n.setAttribute('color', new THREE.BufferAttribute(a, 3)); n.boundingSphere = g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere); V.sombre = n; }
  V.canots = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(coque('barque').geo, matBati); m.visible = false; m.castShadow = m.receiveShadow = true; m.userData.mobile = true; m.rotation.order = 'YXZ'; sc.add(m); return m; });
  // toutes les coques passent une fois par la puce avant la partie
  for (const g of [...ORDRE_NEFS.map(k => coque(k).geo), V.sombre]) { const m = new THREE.Mesh(g, matBati); m.visible = false; m.castShadow = m.receiveShadow = true; m.userData.mobile = true; sc.add(m); }
  return V;
}
// la même coque, dont on ne montre que le début : elle se monte pièce à pièce sans rien renvoyer à la puce
const enChantier = g => { const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(g.index); n.boundingSphere = g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere); n.setDrawRange(0, 0); return n; };
const homme = (geo, id, camp = 1) => ({ bat: null, camp, T: { geo }, etat: 'vif', clA: 'vRepos', clB: 'vRepos', phA: 0, phB: R(), mx: 1, tang: 0, roul: 0, eclat: 0, id, ty: 0, v: 0, x: 0, y: 0, z: 0, cap: 0, ech: 1 });
const geste = (f, cl) => { if (f.clB !== cl) { f.clA = f.clB; f.phA = f.phB; f.clB = cl; f.mx = 0; f.phB = 0; } };

export const Flotte = {
  // avant la partie : la mer est prête, vide
  monterFlotte() { this.vueF = monterVue(this.sc); this.flotte = []; this.marins = []; this.nNef = 0; this.pirT = 240; },
  ports() { return this.batis.filter(b => b.genre === 'port' && b.camp && !b.mort); },
  nefDe(id) { return this.flotte?.find(n => n.id === id) || null; },
  miennes() { return this.flotte ? this.flotte.filter(n => n.camp && n.etat !== 'chantier' && n.etat !== 'coule') : []; },

  /* ---------- où poser le port ---------- */
  calerPort(x, z) { [x, z] = auRivage(x, z, -DZ); const [a, b] = penteMer(x, z, 18); return [x, z, Math.atan2(a, b)]; },
  peutPort(x, z, ry) {
    if (!this.grec) return 'Les Achéens tiennent le rivage'; if (Math.abs(large(x, z) + DZ) > 1.5) return 'À bâtir sur le rivage'; if (this.ports().length > 1) return 'Deux ports suffisent'; if (Math.abs(x) > BX - 24) return 'Hors du territoire';
    const b = { x, z, ry }, P = (u, v) => duPort(b, u, v); for (const u of [-DEMI, 0, DEMI]) if (fleuve(...P(u, 0)) < 12) return 'Le fleuve ensablerait le port';
    for (const f of this.forts) { const no = f.camp && this.presDuFort_(f, x, z, 15, 'port'); if (no) return no; }
    for (const q of this.batis) { if (q.genre === 'fort') continue; const [u, v] = auPort(b, q.x, q.z), r = (q.genre === 'donjon' ? 13.5 : q.genre === 'hutte' ? 16 : q.genre === 'aqueduc' ? 1.2 : q.genre === 'canal' ? .5 : q.trace ? 2.2 : q.genre === 'port' ? 44 : q.r) + 1; if (Math.hypot(Math.max(0, Math.abs(u) - DEMI), Math.max(0, v - 4, FOND_ - v)) < r) return q.camp ? 'Trop près d’un bâtiment' : 'Trop près de l’ennemi'; }
    let M = -9; for (let u = -22; u <= 22; u += 4) for (let v = -20; v <= 0; v += 4) { const [a, c] = P(u, v); if (!ILE && paroi(a, c) < 1) return 'La falaise gêne'; M = Math.max(M, sol(a, c)); if (bloque(a, c) && !this.auTissu(a, c) && !this.M.arbres.some(t => Math.hypot(t.x - a, t.z - c) < 2.4) && !this.M.nefs?.some(m => m.visible && Math.abs(m.position.x - a) < 4.5 && Math.abs(m.position.z - c) < 15)) return 'Un obstacle gêne'; } if (M > 6.5) return 'Le terrain est trop en pente';
    for (const u of [-34, 0, 34]) if (large(...P(u, 58)) < 34) return 'La mer manque de place ici'; return '';
  },
  // la place la plus proche où un port tient ; x, z : d'où l'on regarde
  lieuPort(x, z) { let m = 1e9, r = null; for (let k = 0; k < (ILE ? 180 : 200); k++) { const a = k / 180 * TAU, [u, v, ry] = ILE ? this.calerPort(S(a) * 190, C(a) * 250) : this.calerPort(-BX + 20 + k * 2, 270), d = Math.hypot(u - x, v - z); if (d < m && !this.peutPort(u, v, ry)) { m = d; r = [u, v, ry]; } } return r; },
  // le sol s'efface sous le quai et sous la cale
  preparerPort_(x, z, ry) {
    const b = { x, z, ry }; this.M.terrasser((i, j) => { const [u, v] = auPort(b, i, j), du = Math.max(0, Math.abs(u) - DEMI), dv = Math.max(0, FOND_ - v, v - 4), d = Math.hypot(du, dv); if (d > 5) return; const h = Math.abs(u) < 7.4 && v > -25 ? Math.min(QUAI - .3, pente(v) - .55) : QUAI - .3; return sol(i, j) > h ? [h, 1 - lisse(d, .4, 5)] : null; }, ...duPort(b, 0, -9), 32, () => 0); return .03;
  },
  // les nefs noires tirées au sec à cet endroit lui laissent la place
  rangerNefs_(b) { for (const m of this.M.nefs || []) { const [u, v] = auPort(b, m.position.x, m.position.z); if (!m.visible || Math.abs(u) > DEMI + 3.5 || Math.abs(v) > 44) continue; const z = this.navires?.find(q => q.m === m)?.p?.z ?? m.userData.z0; for (let q = -9; q <= 9; q += 1.5) obstacle(m.position.x, z + q, 2.4, -1); this.M.detacher(m); m.visible = false; m.userData.port = true; majPassages(m.position.x, z, 16); } },
  occPort_(o) { const V = v => v + DZ; for (const c of [-1, 1]) for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) o(c * (9.6 + i * 4.6), V(-17.6 + k * 5.6), 2.9); for (let k = 0; k < 5; k++) o(0, V(-20 + k * 6), 5.2); },

  /* ---------- le chantier ---------- */
  enCale_() { let n = 0; for (const b of this.ports()) n += (b.cale || []).filter(f => !f.n).length; return n; },
  bloqueNef(b, k) { const D = NAVIRES[k], F = this.flotte || []; if (!b.pret) return 'Le port n’est pas fini'; if (k === 'geante' && (F.some(n => n.camp && n.k === k) || this.ports().some(p => p.cale?.some(f => f.k === k)))) return 'Il n’y en eut qu’une au monde'; if (F.filter(n => n.camp && n.etat !== 'coule').length + this.enCale_() >= MAXN) return 'Huit navires : la rade est pleine'; if ((b.cale?.length || 0) > 3) return 'Quatre commandes attendent déjà'; return this.manque(D.cout); },
  formerNef(b, k) { if (!NAVIRES[k] || this.bloqueNef(b, k) || !this.payer(NAVIRES[k].cout)) return false; (b.cale ??= []).push({ k, t: 0 }); return true; },
  naitreNef_(k, camp, o) { const D = NAVIRES[k], n = { id: ++this.nNef, k, camp, x: 0, z: 0, y: 0, cap: 0, tang: 0, roul: 0, v: 0, w: 0, pv: D.pv, max: D.pv, etat: 'mer', t: 0, bord: [], route: [], ordre: null, flot: 1, pli: 1, gonf: 0, br: 0, dehors: 0, am: 0, phR: R() * TAU, che: R() * 300, ph: R() * 99, tir: R() * 2, hauteT: 4, ...o }; this.flotte.push(n); this.habillerNef_(n); return n; },
  habillerNef_(n) { const g = n.camp ? coque(n.k).geo : this.vueF.sombre, m = n.mesh = new THREE.Mesh(n.etat === 'chantier' ? enChantier(g) : g, matBati); m.castShadow = m.receiveShadow = true; m.userData.mobile = true; m.rotation.order = 'YXZ'; this.sc.add(m); n.homs = null; },
  // où la coque repose sur la cale ; la géante naît à flot, comme celle d'Archimède, achevée sur l'eau
  poserCale_(n, b, v) { const c = coque(n.k); [n.x, n.z] = duPort(b, 0, v); n.cap = b.ry; const y = pente(v) + c.fond, a = Math.atan2(pente(-10) - pente(10), 20), k = lisse(y, -.2, .9); n.y = Math.max(0, y); n.tang = a * k; n.flot = 1 - k; },
  // un port démoli rend ses commandes : tout si la coque n'est pas commencée, la moitié sinon
  rendreCale_(b) { for (const f of b.cale || []) { const C = NAVIRES[f.k].cout; for (const k in C) this[k] += Math.round(C[k] * (f.t > 0 ? .5 : 1)); } b.cale = null; },
  majPorts_(dt) {
    for (const n of [...this.flotte]) if (n.etat === 'chantier' && n.port?.mort) { for (let i = -1; i < 2; i++) this.fx.gravats(n.x + S(n.cap) * i * 9, 2, n.z + C(n.cap) * i * 9); this.son.jouer('chute', n.x, n.z); this.oterNef_(n); }
    for (const b of this.ports()) {
      if (!b.pret || !b.cale?.length) continue; const f = b.cale[0], D = NAVIRES[f.k]; if (!f.n) { const occ = this.flotte.some(q => q.etat === 'lancement' && q.port === b); if (occ) continue; const g = f.k === 'geante', n = this.naitreNef_(f.k, 1, { etat: 'chantier', port: b }); f.n = n.id; if (g) { [n.x, n.z, n.cap] = n.mou = this.placeGeante_(b); n.y = 0; } else this.poserCale_(n, b, coque(f.k).L + CALE.z0 - .5); b.nefC = n.id; }
      const n = this.nefDe(f.n); if (!n) { b.cale.shift(); continue; } f.t = Math.min(1, f.t + dt * (this.cadence(b) || 1) / D.temps); n.av = f.t;
      if ((b.sonT = (b.sonT || 0) - dt) <= 0) { b.sonT = .42 + R() * .5; this.son.jouer(R() < .3 ? 'scie' : 'marteau', n.x, n.z); const c = coque(n.k), s = R() < .5 ? -1 : 1, z = (R() * 2 - 1) * c.L * .7, x = s * c.l * .9; this.fx.copeaux(n.x + C(n.cap) * x + S(n.cap) * z, n.y + 1 + R() * 2, n.z - S(n.cap) * x + C(n.cap) * z); }
      if (f.t >= 1) { b.cale.shift(); n.etat = 'lancement'; n.t = 0; n.gv = 0; n.gl = coque(n.k).L + CALE.z0 - .5; n.mesh.geometry = coque(n.k).geo; this.son.jouer('cor', n.x, n.z); this.dire('info', n.k === 'geante' ? 'La Syracusaine est achevée : le plus grand navire de son siècle.' : D.nom + ' : à l’eau !'); }
    }
  },

  /* ---------- la carte de la mer ---------- */
  // un navire à l'ancre, qui n'a nulle part où aller
  ancre_(q) { return q.etat === 'mer' && !q.route.length && !q.cul && Math.abs(q.v) < .6 && !q.auLoin; },
  // la géante à l'ancre, les navires tirés sur la plage et, pour le navire m, ceux qui mouillent comptent comme des récifs
  fixes_(gros, m) { const L = []; for (const n of this.flotte) { if (n === m) continue; if (m && n.k !== 'geante' && this.ancre_(n)) { const k = coque(n.k); L.push([n.x, n.z, n.cap, k.L, k.l + coque(m.k).l + 5 - NAVIRES[m.k].marge]); continue; } if (n.etat === 'echoue' || n.k === 'geante' && !gros && n.etat !== 'coule' && !n.route.length && Math.abs(n.v) < .6) { const k = coque(n.k); L.push([n.x, n.z, n.cap, k.L, k.l + 3]); } } return L; },
  fond_(x, z, F) { let d = large(x, z) - 12; for (const [p, q, c, L, l] of F) { const a = x - p, b = z - q, s = S(c), o = C(c), t = borne(a * s + b * o, -L, L); d = Math.min(d, Math.hypot(a - s * t, b - o * t) - l); } for (const b of this.ports()) { const [u, v] = auPort(b, x, z); if (Math.abs(u) > 90 || v > 130) continue; d = Math.min(d, Math.hypot(u - MOLE.x, v - borne(v, 0, MOLE.z)) - 6, Math.hypot(u - 15.4, v - borne(v, 0, 26)) - 3); } return d; },
  carteMer_(gros, n) {
    const F = this.fixes_(gros, n), cle = this.ports().map(b => b.x | 0).join() + F.map(f => '/' + f.map(v => Math.round(v))), M = this.mers_ ||= {}, i_ = gros ? 1 : 0; if (M[i_]?.cle === cle) return M[i_]; const P = 10, x0 = ILE ? -BX - 90 : -BX - 40, z0 = ILE ? -LZ - 64 : 240, nx = Math.ceil(-2 * x0 / P) + 1, nz = Math.ceil((AU_LARGE + 32 - z0) / P) + 1, D = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) D[j * nx + i] = this.fond_(x0 + i * P, z0 + j * P, F); return M[i_] = { cle, P, x0, z0, nx, nz, D };
  },
  droitMer_(x, z, u, v, m, F) { const l = Math.hypot(u - x, v - z), n = Math.ceil(l / 5); for (let i = 1; i <= n; i++) if (this.fond_(mel(x, u, i / n), mel(z, v, i / n), F) < m && l * i / n > 14) return false; return true; },
  cheminMer(x, z, u, v, m, n) {
    const F = this.fixes_(m > 20, n); if (this.droitMer_(x, z, u, v, m, F)) return [[u, v]]; const G = this.carteMer_(m > 20, n), { P, x0, z0, nx, nz, D } = G, pres = (x, z) => { let d = 1e9, r = -1; for (let k = 0; k < D.length; k++) if (D[k] >= m) { const l = (x0 + k % nx * P - x) ** 2 + (z0 + (k / nx | 0) * P - z) ** 2; if (l < d) { d = l; r = k; } } return r; };
    const a = pres(x, z), b = pres(u, v); if (a < 0 || b < 0) return []; const g = new Float32Array(D.length).fill(1e9), de = new Int32Array(D.length).fill(-1), T = [[0, a]], bx = b % nx, bz = b / nx | 0; g[a] = 0;
    while (T.length) { // un petit tas
      const t = T[0], f = T.pop(); if (T.length) { let i = 0; T[0] = f; for (;;) { let k = i, l = 2 * i + 1; if (l < T.length && T[l][0] < T[k][0]) k = l; if (l + 1 < T.length && T[l + 1][0] < T[k][0]) k = l + 1; if (k === i) break; [T[i], T[k]] = [T[k], T[i]]; i = k; } } const c = t[1]; if (c === b) break; const cx = c % nx, cz = c / nx | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const i = cx + dx, j = cz + dz; if (i < 0 || j < 0 || i >= nx || j >= nz) continue; const q = j * nx + i; if (D[q] < m) continue; const l = g[c] + Math.hypot(dx, dz) * (1 + 1.2 * Math.max(0, 1 - (D[q] - m) / 16)); if (l >= g[q]) continue; g[q] = l; de[q] = c; T.push([l + Math.hypot(i - bx, j - bz), q]); let n = T.length - 1; while (n && T[n][0] < T[(n - 1) >> 1][0]) { const p = (n - 1) >> 1;[T[n], T[p]] = [T[p], T[n]]; n = p; } }
    }
    if (g[b] > 1e8) return []; const L = []; for (let c = b; c >= 0; c = de[c]) L.unshift([x0 + c % nx * P, z0 + (c / nx | 0) * P]); if (this.fond_(u, v, []) >= m) L.push([u, v]); const O = []; let p = [x, z]; for (let i = 0; i < L.length;) { let k = i; while (k + 1 < L.length && this.droitMer_(...p, ...L[k + 1], m, F)) k++; O.push(p = L[k]); i = k + 1; } return O;
  },
  // la route tracée au doigt : on garde chaque point où la coque passe ; trop près du bord il est poussé au large, sur la terre il est oublié. dec : l'écart au trait, quand plusieurs navires le suivent
  tracee_(n, P, dec = 0) {
    const m = NAVIRES[n.k].marge, F = this.fixes_(m > 20, n), r = coque(n.k).L * 1.1, V = []; let sorti = false; P.forEach(([x, z], i) => {
      if (!sorti && Math.hypot(x - n.x, z - n.z) < r) return; sorti = true; if (dec) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; x += (b[1] - a[1]) / l * dec; z -= (b[0] - a[0]) / l * dec; } z = borne(z, 8 - LZ, AU_LARGE);
      const d = large(x, z); if (d < -20) return; const pousse = d < m + 13; if (pousse) [x, z] = auRivage(x, z, m + 13); const q = V.at(-1); if (q && Math.hypot(q[0] - x, q[1] - z) < 4 || this.fond_(x, z, F) < m) return; const v = [x, z]; v.via = true; v.pousse = pousse; V.push(v); }); return V;
  },
  // la route entière : chaque point tracé, puis le but ; de l'un à l'autre, au plus court par la mer. pres : assez près du but, le trait ne compte plus
  parcours_(n, V, u, v, pres = 8) {
    const m = NAVIRES[n.k].marge, L = V ? V.slice() : [], R_ = []; while (L.length && Math.hypot(L.at(-1)[0] - u, L.at(-1)[1] - v) < pres) L.pop(); let [x, z] = [n.x, n.z]; if (n.sors) { R_.push(n.sors); [x, z] = n.sors; n.sors = null; }
    for (const p of L) { const C_ = this.cheminMer(x, z, ...p, m, n); if (!C_.length || C_.length > 1 && p.pousse) continue; /* un point poussé au large ne vaut pas un détour */ C_[C_.length - 1] = p; R_.push(...C_); [x, z] = p; } const fin = this.cheminMer(x, z, u, v, m, n); return fin.length ? [...R_, ...fin] : [];
  },
  // avant d'aborder en P, d mètres de coque : le trait s'arrête là où commence l'entrée, tout droit vers le sable
  versPlage_(V, P, d) { const L = V ? V.slice() : []; while (L.length && large(...L.at(-1)) < d + 6 && Math.hypot(L.at(-1)[0] - P[0], L.at(-1)[1] - P[1]) < d + 40) L.pop(); return L; },
  // un autre navire mouille déjà là : on s'arrête juste à côté. avec : ceux qui partent ensemble
  aCote_(n, x, z, avec = []) {
    const c = coque(n.k), m = NAVIRES[n.k].marge, O = this.flotte.filter(q => q !== n && !avec.includes(q) && q.etat !== 'coule' && q.tr?.ph !== 'loin' && (q.mou || !q.route.length)).map(q => [...q.mou || [q.x, q.z, q.cap], coque(q.k)]), pris = (a, b) => O.some(([X, Z, K, k]) => { const dx = a - X, dz = b - Z, t = borne(dx * S(K) + dz * C(K), -k.L, k.L); return Math.hypot(dx - S(K) * t, dz - C(K) * t) < k.l + c.L * .62 + 4; }); if (!pris(x, z)) return [x, z];
    const F = this.fixes_(m > 20); for (let r = 8; r < 140; r += 8) { let s = null, e = 1e9; for (let i = 0; i < 16; i++) { const a = x + S(i / 16 * TAU) * r, b = z + C(i / 16 * TAU) * r, d = Math.hypot(a - n.x, b - n.z); if (d < e && Math.abs(a) < BX + 20 && Math.abs(b) <= AU_LARGE && large(a, b) >= m + 12 && this.fond_(a, b, F) >= m && !pris(a, b)) { e = d; s = [a, b]; } } if (s) return s; } return [x, z];
  },
  // la géante se bâtit et mouille le long du rivage, là où la rade est assez longue
  placeGeante_(b) { const L = coque('geante').L; for (const u of [80, -104, 98, -122, 62, -86]) { const [x, z] = duPort(b, u, 54), c = b.ry + PI / 2; if ([-1, -.5, 0, .5, 1].every(t => { const a = x + S(c) * L * t, e = z + C(c) * L * t; return Math.abs(a) < BX + 14 && Math.abs(e) < LZ - 8 && this.fond_(a, e, []) > 13; })) return [x, z, c]; } const [x, z] = duPort(b, 6, 72); return [x, z, b.ry + PI / 2]; },
  // rien ne touche-t-il un navire posé là ? les autres, les nefs tirées au sec, la place de la géante
  rade_(n, x, z, cap, e_ = 3) {
    const c = coque(n.k), T = (X, Z, K, L, l) => { for (let i = -2; i <= 2; i++) { const a = x + S(cap) * c.L * i / 2, e = z + C(cap) * c.L * i / 2, dx = a - X, dz = e - Z, t = borne(dx * S(K) + dz * C(K), -L, L); if (Math.hypot(dx - S(K) * t, dz - C(K) * t) < l + c.l + e_) return true; } return false; };
    for (const q of this.flotte) if (q !== n && q.etat !== 'coule' && (q.mou || !q.route.length)) { const p = q.mou || [q.x, q.z, q.cap], k = coque(q.k); if (T(p[0], p[1], p[2], k.L, k.l)) return false; } for (const m of this.M.nefs || []) if (m.visible && T(m.position.x, m.position.z, 0, 14, 2.6)) return false;
    if (n.k !== 'geante') for (const b of this.ports()) if (b.cale?.some(f => f.k === 'geante')) { const g = this.placeGeante_(b), k = coque('geante'); if (T(...g, k.L, k.l)) return false; } return true;
  },
  // une place où mouiller près du port : le marchand contre le môle, les autres en rang, la proue au large
  mouillage_(n) {
    const P = this.ports(), b = n.port && !n.port.mort ? n.port : P.reduce((m, p) => !m || Math.hypot(p.x - n.x, p.z - n.z) < Math.hypot(m.x - n.x, m.z - n.z) ? p : m, null); if (!b) return null; const c = coque(n.k), D = NAVIRES[n.k], L = [], P0 = n.k === 'marchand' ? [[MOLE.x - 5.5 - c.l - 4.6, c.L + 9]] : []; if (n.k !== 'geante') for (const r of [0, 25, 62]) for (let i = 0; i < 9; i++) { const v = c.L + 9 + (i % 2) * 4 + r; L.push([33 + i * 21, v]); L.push([-51 - i * 21, v]); }
    if (n.k === 'geante') { const g = this.placeGeante_(b); if (this.rade_(n, ...g)) return n.mou = g; } L.sort((a, b) => Math.abs(a[0]) + a[1] * .7 - Math.abs(b[0]) - b[1] * .7); /* la plus proche du port d'abord */ const U = this.flotte.filter(q => q !== n && q.mou && q.camp && q.k !== 'geante' && q.etat !== 'coule').map(q => auPort(b, q.mou[0], q.mou[1])[0]); for (const [u, v] of [...P0, ...L]) { if (U.some(w => Math.abs(w - u) < 15)) continue; /* jamais l'un devant l'autre : chacun garde sa sortie vers le large */ const [x, z] = duPort(b, u, v); if (Math.abs(x) > BX - 8 || Math.abs(z) > LZ + 4 || this.fond_(x, z, []) < D.marge - 1) continue; const [a, e] = penteMer(x, z, 14), cap = Math.atan2(a, e); if (this.rade_(n, x, z, cap)) return n.mou = [x, z, cap]; }
    if (large(n.x, n.z) < 20) { const [x, z] = duPort(b, -8, 100), [a, e] = penteMer(x, z, 14); return n.mou = [x, z, Math.atan2(a, e)]; } return n.mou = [n.x, n.z, n.cap];
  },
  // le rivage où l'on peut échouer la proue, au plus près de x, z
  plage_(x, z, n) {
    let P = auRivage(x, z); const ok = ([a, b]) => { const [u, v] = penteMer(a, b), I = d => [a - u * d, b - v * d]; if (Math.abs(a) > BX - 10 || fleuve(a, b) < 15) return false; if (!ILE && paroi(...I(6)) < 3) return false; if (hauteur(...I(9)) > 5.5 || bloque(...I(5)) || bloque(...I(9))) return false; if (n.k === 'geante') return !(this.M.nefs || []).some(m => m.visible && Math.abs(m.position.x - a) < 7 && Math.abs(m.position.z - b) < 24) && !this.ports().some(p => { const [e, f] = auPort(p, a, b); return Math.abs(e) < 27 && Math.abs(f) < 60; }); /* elle reste au large : ses barques se glissent partout */ { const d = coque(n.k).L - 4.5; if (!this.rade_(n, a + u * d, b + v * d, Math.atan2(-u, -v), .9)) return false; } if (this.ports().some(p => { const [e, f] = auPort(p, a, b); return Math.abs(e) < 33 && Math.abs(f) < 60; })) return false; return !this.flotte.some(q => q !== n && q.plage && Math.hypot(q.plage[0] - a, q.plage[1] - b) < coque(q.k).l + coque(n.k).l + 7); };
    for (let k = 0, g = P.slice(), d = P.slice(); k < 92; k++) for (const [Q, s] of k ? [[g, -1], [d, 1]] : [[P, 1]]) { if (k) { const [u, v] = penteMer(...Q), N = auRivage(Q[0] + v * s * 2.5, Q[1] - u * s * 2.5); Q[0] = N[0]; Q[1] = N[1]; } if (ok(Q)) { const [u, v] = penteMer(...Q); return [Q[0], Q[1], u, v]; } } return null;
  },

  /* ---------- les ordres ---------- */
  // ids : numéros des navires ; x, z : où ; c : un navire ennemi (son numéro), une troupe ou un bâtiment ennemi ; s : la route tracée au doigt, des points [x, z] en texte
  ordreFlotte(ids, x, z, c, s) {
    let ok = 0, P = null; try { P = s ? JSON.parse(s) : null; } catch { } const L = String(ids).split(' ').map(i => this.nefDe(+i)).filter(n => n?.camp && n.etat !== 'coule'); L.forEach((n, i) => {
      const cible = typeof c === 'number' ? this.nefDe(c) : c && !c.mort ? c : null, arme = n.k === 'assaut' || n.k === 'geante'; if (cible?.flot !== undefined && !arme) return; if (n.tr) n.tr.arret = true; const k = i - (L.length - 1) / 2, via = P?.length ? this.tracee_(n, P, k * 18) : null; if (cible && !cible.camp && arme && !(n.k === 'geante' && n.bord.length && cible.flot === undefined)) { ok++; return this.ordonnerNef_(n, { t: 'attaque', c: cible, via }); }
      const D = NAVIRES[n.k]; if (cible) [x, z] = cible.membres ? cible.centre() : [cible.x, cible.z]; const e = large(x, z); if (e < 7) { const P = this.plage_(x + (i - (L.length - 1) / 2) * 16, z, n); if (!P || n.k === 'geante') { if (n.k === 'geante') this.dire('info', 'Trop grande pour s’échouer : la Syracusaine débarque ses hommes en barques.'); else { this.dire('info', 'Aucun navire ne peut aborder ici.'); return; } } ok++; return this.ordonnerNef_(n, { t: 'terre', P, via, vers: n.bord.length && (e < -1 || cible) ? [x, z, cible] : null }); }
      const [u, v] = penteMer(x, z); let X = x + v * k * 18, Z = borne(z - u * k * 18, 8 - LZ, AU_LARGE); if (large(X, Z) < D.marge + 12) [X, Z] = auRivage(X, Z, D.marge + 13); [X, Z] = this.aCote_(n, X, Z, L); ok++; this.ordonnerNef_(n, { t: 'aller', x: X, z: Z, via });
    }); return ok;
  },
  ordonnerNef_(n, o) { if (n.etat === 'chantier' || n.etat === 'lancement') return n.apres = o; n.mou = null; if (n.etat === 'echoue' || n.etat === 'echouage') { if (o.t === 'terre' && o.P && n.plage && Math.hypot(o.P[0] - n.plage[0], o.P[1] - n.plage[1]) < 12) { if (o.vers) n.sortie = o.vers; return; } n.etat = 'recule'; n.apres = o; n.sortie = null; n.plage = null; return; } this.suivreOrdre_(n, o); },
  // une coque voisine l'empêcherait-elle de virer ici ?
  genee_(n, x, z) { const c = coque(n.k); return this.flotte.some(q => { if (q === n || q.etat === 'coule' || q.etat === 'chantier' && q.k !== 'geante' || q.tr?.ph === 'loin') return false; const k = coque(q.k), a = x - q.x, b = z - q.z, t = borne(a * S(q.cap) + b * C(q.cap), -k.L, k.L); return Math.hypot(a - S(q.cap) * t, b - C(q.cap) * t) < c.L + k.l + 3; }); },
  suivreOrdre_(n, o) { const serre = n.k !== 'geante' && n.etat === 'mer' && Math.abs(n.v) < 2 && this.genee_(n, n.x, n.z), [u, v] = penteMer(n.x, n.z, 20); n.sors = null; if (serre && S(n.cap) * u + C(n.cap) * v > .7) { let d = 8, x, z; do { x = n.x + S(n.cap) * d; z = n.z + C(n.cap) * d; d += 6; } while (d < coque(n.k).L + 34 && this.genee_(n, x, z)); if (Math.abs(x) < BX + 20 && z < AU_LARGE + 26) n.sors = [x, z]; } this.tracerOrdre_(n, o); n.sors = null; }, // dans la rade, on sort droit, juste ce qu'il faut pour virer
  tracerOrdre_(n, o) {
    n.ordre = o; n.cul = null; n.sortie = null; n.capFin = null; n.plage = null; const D = NAVIRES[n.k], c = coque(n.k); n.etat = 'mer';
    if (o.t === 'aller') {
      // au mouillage, on vire au large puis on entre à reculons, la proue vers la mer
      if (o.mou) { const [x, z, a] = n.mou = o.mou, d = Math.min(2 * c.L + 10, S(a) > .2 ? (BX + 20 - x) / S(a) : 999, C(a) > .2 ? (AU_LARGE + 58 - z) / C(a) : 999); o.x = x; o.z = z; o.cap = a; if (n.k !== 'geante' && Math.hypot(n.x - x, n.z - z) > 9 && d > c.L) { o.rade = o.mou; o.x += S(a) * d; o.z += C(a) * d; } } n.route = this.parcours_(n, o.via, o.x, o.z);
    } else if (o.t === 'terre') {
      if (n.k === 'geante') { const A = o.vers || o.P || [n.x, n.z], [x, z] = auRivage(A[0], A[1], D.marge + 13); const Q = auRivage(A[0], A[1]); o.barques = o.vers || [x, z]; if (Math.hypot(Q[0] - n.x, Q[1] - n.z) < 88) { n.route = []; return; } n.route = this.parcours_(n, o.via, x, z); o.pres = Q; return; }
      const [x, z, u, v] = o.P, d = c.L + 17; n.plage = o.P; let loin = d; while (loin < 110 && this.genee_(n, x + u * loin, z + v * loin)) loin += 12; /* des navires au mouillage : on s'aligne au large, puis on entre tout droit */ n.route = this.parcours_(n, this.versPlage_(o.via, o.P, loin), x + u * loin, z + v * loin, 20); if (loin > d && n.route.length) n.route.push([x + u * d, z + v * d]); if (!n.route.length) { n.plage = n.ordre = null; if (n.camp) this.dire('info', 'Aucune route par la mer jusqu’à cette plage.'); return; } n.capFin = Math.atan2(-u, -v); n.etat = 'aborde'; n.sortie = o.vers;
    } else if (o.t === 'attaque') { n.route = o.via?.length ? this.parcours_(n, o.via, ...o.via.at(-1)) : []; o.suit = n.route.length > 0; n.relT = 0; } // un assaut tracé : d'abord la route, puis l'éperon
  },
  // débarquer au plus près, sans autre but que de prendre pied
  debarquerNef(ids) { let ok = 0; for (const i of String(ids).split(' ')) { const n = this.nefDe(+i); if (!n?.bord.length || ['chantier', 'lancement', 'coule'].includes(n.etat)) continue; const P = n.plage || this.plage_(n.x, n.z, n); if (!P) continue; ok++; this.ordonnerNef_(n, { t: 'terre', P, vers: [P[0] - P[2] * 20, P[1] - P[3] * 20] }); } return ok; },
  // ce que fera le navire si l'on montre ce point : la route, et la plage s'il touche terre. V : ce que le doigt a tracé jusque-là (tracee_)
  apercuNef(n, x, z, c, V, avec) {
    const D = NAVIRES[n.k], L = coque(n.k).L * .8, dep = [n.x + S(n.cap) * L, n.z + C(n.cap) * L], R_ = (a, b, pres, W = V) => { const P = this.parcours_(n, W, a, b, pres); if (V?.length || P.length && Math.hypot(P[0][0] - dep[0], P[0][1] - dep[1]) < L * .8) return [[n.x, n.z], ...P]; return [dep, ...P]; }; if (c) [x, z] = c.membres ? c.centre() : [c.x, c.z]; if (c?.flot !== undefined) return { P: [...R_(x, z)] };
    if (large(x, z) >= 7) { const [a, b] = large(x, z) < D.marge + 12 ? auRivage(x, z, D.marge + 13) : [x, z]; return { P: R_(...this.aCote_(n, a, b, avec)) }; } if (n.k === 'geante') { const [a, b] = auRivage(x, z, D.marge + 13); return { P: [...R_(a, b), ...(n.bord.length ? [[x, z]] : [])] }; } if (c && n.k === 'assaut') { const [a, b] = auRivage(x, z, D.marge + 14); return { P: [...R_(a, b), [x, z]] }; }
    const P = this.plage_(x, z, n); if (!P) return { P: [dep, [x, z]], non: true }; const d = coque(n.k).L + 17; return { P: [...R_(P[0] + P[2] * d, P[1] + P[3] * d, 20, this.versPlage_(V, P, d)), [P[0], P[1]], ...(n.bord.length && large(x, z) < -1 ? [[x, z]] : [])], terre: true };
  },
  // le marchand change de route, ou reprend la mer
  routeNef(ids, k) { if (!ROUTES[k]) return 0; let ok = 0; for (const i of String(ids).split(' ')) { const n = this.nefDe(+i); if (n?.k !== 'marchand') continue; ok++; if (n.tr && !n.tr.arret && n.tr.ph !== 'quai') { n.tr.suite = k; continue; } n.tr = { k, ph: 'quai', t: 0 }; if (['echoue', 'echouage'].includes(n.etat)) { n.etat = 'recule'; n.apres = null; n.plage = null; } else if (n.etat === 'mer' || n.etat === 'aborde') { n.etat = 'mer'; n.ordre = null; n.route = []; n.mou = null; } } return ok; },
  rentrerNef(ids) { let ok = 0; for (const i of String(ids).split(' ')) { const n = this.nefDe(+i); if (!n || n.etat === 'chantier') continue; n.mou = null; const m = this.mouillage_(n); if (!m) continue; if (n.tr) n.tr.arret = true; this.ordonnerNef_(n, { t: 'aller', mou: m }); ok++; } return ok; },

  /* ---------- embarquer, débarquer ---------- */
  peutEmbarquer(b) { return !!b && b.camp && !b.civ && !b.haut && !b.mort && !b.cache && !b.T.geant && !b.T.titan && !b.T.tour && !b.T.creature && !b.T.char && !b.garnison && b.aileC === undefined && b.membres.length > 0; },
  placesNef(n) { return NAVIRES[n.k].bord - n.bord.length - this.bats.filter(b => b.nef === n.id && !b.cache).length; },
  embarquerNef(L, id) {
    const n = this.nefDe(id); if (!n || !n.camp || n.etat === 'coule') return 0; let p = this.placesNef(n), k = 0; for (const b of L) { if (b.nef === n.id) { k++; continue; } if (p < 1 || !this.peutEmbarquer(b)) continue; b.nef = n.id; b.nefP = null; p--; k++; } if (!k) return 0; if (n.tr) n.tr.arret = true;
    if (n.etat !== 'echoue' && !(n.etat === 'aborde' || n.etat === 'echouage') || n.sortie) { let x = 0, z = 0, m = 0; for (const b of this.bats) if (b.nef === n.id && !b.cache) { const [u, v] = b.centre(); x += u; z += v; m++; } const P = m && this.plage_(x / m, z / m, n); if (!P) { for (const b of L) if (b.nef === n.id) b.nef = undefined; return 0; } n.sortie = null; if (n.k === 'geante') { n.embarque = P; const [u, v] = auRivage(P[0], P[1], NAVIRES.geante.marge + 13); if (Math.hypot(P[0] - n.x, P[1] - n.z) > 88) this.ordonnerNef_(n, { t: 'aller', x: u, z: v, pres: P }); else if (n.etat === 'mer') { n.ordre = null; n.route = []; n.cul = null; } } else this.ordonnerNef_(n, { t: 'terre', P, vers: null }); } return k;
  },
  appelerBord_(n) { // ceux qui doivent monter marchent jusqu'à la proue
    const P = n.k === 'geante' ? n.embarque : n.plage; if (!P) return; const X = P[0] - P[2] * 6, Z = P[1] - P[3] * 6, pret = n.k === 'geante' ? n.etat === 'mer' && !n.route.length : n.etat === 'echoue';
    for (const b of this.bats) { if (b.nef !== n.id || b.cache || this.passeur_(n, b)) continue; if (b.mort || b.ordre === 'attaquer' || b.nefP && b.ordre === 'aller' && b.poste && Math.hypot(b.poste[0] - b.nefP[0], b.poste[1] - b.nefP[1]) > 14) { b.nef = undefined; continue; } const [x, z] = b.centre(); if (Math.hypot(x - X, z - Z) < (b.nefP && b.ordre !== 'aller' ? 28 : 15)) { if (!pret || (b.nefT = (b.nefT || 0) + .5) < 1) { if (!b.nefP) { b.aller(X, Z); b.nefP = b.poste.slice(); } continue; } if (n.k === 'geante') this.passer_(n, b, -1, P); else this.monterBord_(n, b); continue; } if (!b.nefP || b.ordre !== 'aller' && !b.melee) { b.aller(X, Z); b.nefP = b.poste.slice(); } }
  },
  monterBord_(n, b, muet) { n.bord.push(b); b.cache = true; b.nef = n.id; b.nefT = 0; b.route = []; b.cible = null; b.ordre = 'garder'; n.homs = null; if (!muet) { this.son.jouer('depose', n.x, n.z); this.dire('info', `${b.T.nom} : à bord (${n.bord.length} sur ${NAVIRES[n.k].bord}).`); this.dire('nefs'); } },
  descendre_(n, b, P, but) {
    n.bord = n.bord.filter(q => q !== b); n.homs = null; b.nef = undefined; b.nefP = null; b.cache = false; const [x, z, u, v] = P, N = b.membres.length, col = Math.min(6, Math.ceil(Math.sqrt(N * 1.6))), e = b.cav ? 2.4 : 1.55; b.cap = Math.atan2(-u, -v); b.v = 0; b.trace.length = 0; b.route = [];
    b.membres.forEach((a, i) => { const c = (i % col - (col - 1) / 2) * e, r = 4.5 + (i / col | 0) * e * 1.15; [a.x, a.z] = [x - u * r + v * c, z - v * r - u * c]; if (bloque(a.x, a.z)) [a.x, a.z] = pointLibre(a.x, a.z); a.y = hauteur(a.x, a.z); a.cap = b.cap; a.v = a.vx = a.vz = 0; a.cible = null; if (a.ax !== undefined) { a.ax = a.x; a.az = a.z; } if (i < 5) this.fx.goutte(a.x, .2, a.z, (R() - .5) * 2, (R() - .5) * 2); }); const [p, q] = b.centre(); b.x = p; b.z = q; b.poste = [p, q]; b.ordre = 'garder'; this.son.jouer('plouf', x, z); this.dire('nefs'); if (but) { if (but[2] && !but[2].mort) b.attaquer(but[2]); else b.aller(but[0], but[1]); }
  },

  /* ---------- les quatre barques de la géante : en remorque quand elle marche, à couple quand elle mouille ---------- */
  passeur_(n, b) { return n.passe?.find(m => m.b === b); },
  posteBarque_(n, i) { const c = coque(n.k), s = S(n.cap), o = C(n.cap), d = c.l + 7, r = large(n.x + o * d, n.z - s * d) < large(n.x - o * d, n.z + s * d) ? 1 : -1, file = n.route.length || Math.abs(n.v) > .7, u = file ? 0 : r * (c.l + 2.3), w = file ? -c.L - 8 - i * 13 : -23 + i * 13; return [n.x + o * u + s * w, n.z - s * u + o * w]; },
  // de là à là sans traverser la grande coque : on la contourne par ses bouts
  tournerCoque_(n, x0, z0, x1, z1) {
    const c = coque(n.k), s = S(n.cap), o = C(n.cap), L = (x, z) => [(x - n.x) * o - (z - n.z) * s, (x - n.x) * s + (z - n.z) * o], M = (u, w) => [n.x + o * u + s * w, n.z - s * u + o * w], [a, p] = L(x0, z0), [b, q] = L(x1, z1); let gene = false; for (let i = 1; i < 16; i++) { const t = i / 16, u = mel(a, b, t), w = mel(p, q, t); if (Math.abs(w) < c.L + 2 && Math.abs(u) < c.l + 1.6) gene = true; } if (!gene) return [];
    const r = Math.sign(Math.abs(a) > Math.abs(b) && Math.abs(p) < c.L ? a : b) || 1, u = c.l + 5; if (a * b < 0 && Math.abs(p) < c.L && Math.abs(q) < c.L) { const e = Math.sign(p + q) || 1; return [M(Math.sign(a) * u, e * (c.L + 6)), M(Math.sign(b) * u, e * (c.L + 6))]; } return [-c.L * .96, c.L * .96].filter(w => (w - p) * (w - q) < 0).sort((e, f) => Math.abs(e - p) - Math.abs(f - p)).map(w => M(r * u, w));
  },
  // sens : 1 vers la terre, -1 vers le bord. Une ou deux barques par troupe, selon sa taille
  passer_(n, b, sens, P, but) {
    const B = this.barquesDe_(n).filter(q => !q.mis), nb = Math.min(3, Math.ceil(b.membres.length / (b.cav ? 6 : 10))); if (B.length < nb || Math.abs(n.v) > .5) return false; n.passe ??= []; const [x, z, u, v] = P, pris = n.passe.flatMap(m => m.L.map(q => q.lieu)), A = [0, 1, -1, 2, -2, 3, -3, 4, -4].map(k => auRivage(x + v * k * 8, z - u * k * 8)).filter(([a, e]) => !pris.some(q => Math.hypot(q[0] - a, q[1] - e) < 7.5) && !(this.M.nefs || []).some(q => q.visible && Math.abs(q.position.x - a) < 7 && Math.abs(q.position.z - e) < 24) && !this.ports().some(p => { const [g, h] = auPort(p, a, e); return Math.abs(g) < 27 && Math.abs(h) < 60; })); if (A.length < nb) return false; const m = { b, sens, P: [...auRivage(A.slice(0, nb).reduce((s, q) => s + q[0], 0) / nb, A.slice(0, nb).reduce((s, q) => s + q[1], 0) / nb), u, v], but, t: 0, ph: sens > 0 ? 'charge' : 'va', L: [] };
    B.sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z)); for (let i = 0; i < nb; i++) { const q = B[i]; q.mis = m; q.rang = i; q.la = false; q.homs = null; q.lieu = A[i]; m.L.push(q); if (m.ph === 'va') this.versTerre_(n, q, m); } n.passe.push(m); n.homs = null; return true;
  },
  versTerre_(n, q, m) { const [, , u, v] = m.P, l = coque('barque').L, [a, b] = q.lieu, F = [a + u * 22, b + v * 22]; q.la = false; q.route = [...this.tournerCoque_(n, q.x, q.z, ...F), F, [a + u * (l - 1.4), b + v * (l - 1.4)]]; },
  versBord_(n, q) { const P = this.posteBarque_(n, n.barq.indexOf(q)), [, , u, v] = q.mis.P, F = [q.x + u * 9, q.z + v * 9]; q.la = false; q.recule = 2.2; q.route = [...this.tournerCoque_(n, ...F, ...P), P]; },
  barquesDe_(n) { return n.barq ??= Array.from({ length: 4 }, (_, i) => { const [x, z] = this.posteBarque_(n, i); return { x, z, cap: n.cap, v: 0, w: 0, ph: R() * TAU, am: 0, dehors: 0, route: [], mis: null, che: 0, id: i }; }); },
  menerBarques_(n, dt) {
    const B = this.barquesDe_(n); B.forEach((q, i) => {
      if (q.recule > 0) { q.recule -= dt; q.v = vers(q.v, -2.6, dt * 3); q.w = 0; } else {
        const libre = !q.mis && !q.route.length, P = libre ? this.posteBarque_(n, i) : q.route[0]; if (!P) { q.v = vers(q.v, 0, dt * 4); q.w = 0; return; } const dx = P[0] - q.x, dz = P[1] - q.z, d = Math.hypot(dx, dz), fin = q.route.length < 2;
        if (libre && d < (n.v > .7 ? 4 : 1.6)) { const k = Math.min(1, dt * 1.6); q.x += dx * k; q.z += dz * k; q.cap = tour(q.cap + tour(n.cap - q.cap) * Math.min(1, dt * .9)); q.v = vers(q.v, n.v, dt * 2); q.w = 0; q.che += q.v * dt; return; } // amarrée
        if (!libre && d < (fin ? .9 : 3.4)) { q.route.shift(); if (!q.route.length) q.la = true; return; }
        const e = tour(Math.atan2(dx, dz) - q.cap), V = libre ? Math.max(5, Math.abs(n.v) * 1.4 + 1.5) : 6.4, des = Math.min(V, (fin ? .5 : 2.6) + d * .55) * Math.max(.12, C(borne(e, -1.5, 1.5))); q.v = vers(q.v, des, dt * (des < q.v ? 3.4 : 2)); q.w = borne(e * 2.4, -1.25, 1.25);
      } q.cap = tour(q.cap + q.w * dt); q.x += S(q.cap) * q.v * dt; q.z += C(q.cap) * q.v * dt; q.che += q.v * dt;
    });
    for (const m of [...n.passe || []]) {
      m.t += dt; const ici = m.L.every(q => q.la), fini = () => { for (const q of m.L) if (q.mis === m) { q.mis = null; q.la = false; } n.passe = n.passe.filter(q => q !== m); n.homs = null; for (const q of B) q.homs = null; };
      if (m.ph === 'charge') { if (m.t > 1.6) { m.ph = 'va'; m.t = 0; for (const q of m.L) this.versTerre_(n, q, m); } }
      else if (m.ph === 'va' && (ici || m.t > 40)) { m.ph = 'plage'; m.t = 0; for (const q of m.L) { q.v = 0; this.fx.gerbe(q.x + S(q.cap) * 5, q.z + C(q.cap) * 5, .4); } this.son.jouer('plouf', m.P[0], m.P[1]); }
      else if (m.ph === 'plage' && m.t > .7) {
        if (m.sens > 0) { if (n.bord.includes(m.b)) this.descendre_(n, m.b, m.P, m.but); for (const q of m.L) { this.versBord_(n, q); q.homs = null; } fini(); }
        else if (m.b.mort || m.b.nef !== n.id || !m.b.membres.length) { for (const q of m.L) this.versBord_(n, q); fini(); } else { this.monterBord_(n, m.b); m.ph = 'revient'; m.t = 0; for (const q of m.L) { q.homs = null; this.versBord_(n, q); } }
      } else if (m.ph === 'revient' && (ici || m.t > 40)) fini();
    }
  },
  voirBarques_(J, dt) {
    const V = this.vueF, t = temps.value, c = coque('barque'), [ox, oz, od] = this.son.oreille || [0, 0, 60]; let i = 0; for (const n of this.flotte) { if (!n.barq || n.etat === 'chantier' || n.etat === 'coule') continue; for (const q of n.barq) {
      const m = V.canots[i++]; if (!m) break; const e = lisse(c.L + 1 - large(q.x, q.z), 0, 3); m.visible = true; m.position.set(q.x, (1 - e) * (.13 * S(t * 1.1 + q.ph) + .07 * S(t * 1.9 + q.ph * 2.1)) + e * .16, q.z); m.rotation.set((1 - e) * .03 * S(t * .97 + q.ph * 1.7) - e * .03, q.cap, (1 - e) * .05 * S(t * .9 + q.ph) - q.w * q.v * .02); m.updateMatrixWorld(); m.castShadow = od < 120;
      const nage = !!q.route.length || q.recule > 0, fo = nage ? borne(Math.abs(q.v) / 6, .4, 1) : 0; q.dehors = vers(q.dehors, nage ? 1 : 0, dt * 1.6); q.am = vers(q.am, fo ? .6 + .4 * fo : 0, dt * 2); if (fo) q.ph_ = (q.ph_ || 0) + dt * (.5 + .25 * fo) * TAU * (q.v < -.1 ? -1 : 1); V.rames.barque.mettre(m.matrixWorld, q.ph_ || 0, q.am, 0, q.dehors); if (e < .5) V.sillages.mettre(q.x, q.z, q.cap, borne(Math.abs(q.v) / 9, 0, 1), c.L * .97, c.l * .96, 0, q.che);
      if (od < 120 && Math.hypot(q.x - ox, q.z - oz) < 40 + od) {
        const H = q.homs ??= (() => { const L = [], id = n.id * 977 + q.id * 31; V.rameurs.barque.forEach((p, k) => L.push([homme('ouvrier', id + k, n.camp), p, 'rame'])); L.push([homme('ancien', id + 9, n.camp), c.timonier, 'barre']); const M = q.mis; if (M && (M.sens > 0 || M.ph === 'revient')) { const T = M.b.membres.slice(Math.floor(M.b.membres.length * q.rang / M.L.length), Math.floor(M.b.membres.length * (q.rang + 1) / M.L.length)), P = M.b.cav ? [1, 5, 9].map(k => [0, c.places[k][1], c.places[k][2]]) : c.places; T.slice(0, P.length).forEach((a, k) => { const f = homme(a.geo || a.T.geo, a.id, 1); f.robe = a.robe; f.rg_ = MVT[M.b.type]?.repos; L.push([f, P[k], 'bord']); }); } return L; })();
        const ph = (((q.ph_ || 0) / TAU) % 1 + 1) % 1; for (const [f, p, r] of H) { if (r !== 'bord' && !nage && f.id % 3) continue; _v.set(p[0], p[1], p[2]).applyMatrix4(m.matrixWorld); f.x = _v.x; f.y = _v.y; f.z = _v.z; f.ech = 1.26 / J; f.cap = q.cap; f.tang = m.rotation.x; let cl = 'vRepos'; if (r === 'rame') { cl = 'sRame'; f.cap = q.cap + PI; f.tang = -f.tang; } else if (r === 'bord') cl = f.rg_ || 'repos'; geste(f, cl); f.mx = Math.min(1, f.mx + dt * 5); f.phB = cl === 'sRame' ? nage ? ph : .25 : f.phB + dt * .25; this.marins.push(f); }
      }
    } } for (; i < V.canots.length; i++) V.canots[i].visible = false; V.rames.barque.envoyer();
  },

  /* ---------- la vie d'un navire ---------- */
  majFlotte(dt) {
    const F = this.flotte; if (!F) return; if (this.tisFige) this.suivreNefs_(dt); else { this.majPorts_(dt); for (const n of [...F]) this.menerNef_(n, dt); this.ecarterNefs_(dt); this.majPirates_(dt); }
    if ((this.brT_ = (this.brT_ || 0) - dt) <= 0) { this.brT_ = .5; for (const n of F) { if (!n.camp || n.etat === 'chantier') continue; if (n.vuX === undefined || Math.hypot(n.vuX - n.x, n.vuZ - n.z) > 4) { n.vuX = n.x; n.vuZ = n.z; brume.devoiler(n.x, Math.min(LZ - 10, n.z), n.k === 'geante' ? 95 : 72); } for (const b of n.bord) for (const a of b.membres) { a.x = n.x; a.z = n.z; } if (!this.tisFige) this.appelerBord_(n); } } this.voirFlotte_(dt);
  },
  menerNef_(n, dt) {
    const D = NAVIRES[n.k], c = coque(n.k); n.t += dt; n.boost = 1;
    if (n.etat === 'chantier') return; if (n.etat === 'lancement') return this.lancerNef_(n, dt); if (n.etat === 'coule') { n.v *= 1 - dt; n.x += S(n.cap) * n.v * dt; n.z += C(n.cap) * n.v * dt; if (R() < dt * 5) this.fx.goutte(n.x + (R() - .5) * c.l * 2, .2, n.z + (R() - .5) * c.L, 0, 0); if (n.t > 11) this.oterNef_(n); return; }
    if (n.camp && n.pv < n.max && this.t - (n.touche ?? -99) > 8 && this.ports().some(b => b.pret && Math.hypot(b.x - n.x, b.z - n.z) < 120)) n.pv = Math.min(n.max, n.pv + D.pv * .012 * dt);
    if (n.etat === 'recule') { n.v = vers(n.v, large(n.x, n.z) > c.L + 8 ? -4.4 : -2.6, dt * 1.6); n.w = 0; this.avancerNef_(n, dt); if (large(n.x, n.z) > c.L + 15 && (large(n.x, n.z) > 118 || !this.genee_(n, n.x, n.z))) { const o = n.apres; n.apres = null; n.etat = 'mer'; n.ordre = null; n.route = []; if (o) this.suivreOrdre_(n, o); } return; }
    if (n.etat === 'echoue') { n.v = n.w = 0; if (n.sortie && n.bord.length && (n.descT = (n.descT ?? .6) - dt) <= 0) { n.descT = .9; const b = n.bord[0], i = NAVIRES[n.k].bord - n.bord.length, k = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 9, [x, z, u, v] = n.plage, [p, q] = [x + v * k * .5, z - u * k * .5]; this.descendre_(n, b, [p, q, u, v], [n.sortie[0] + v * k, n.sortie[1] - u * k, n.sortie[2]]); } return; }
    if (n.etat === 'echouage') { const d = large(n.x, n.z), b = c.L - 4.5; n.w = 0; n.v = vers(n.v, d > b + 3 ? 3 : 1.4, dt * 1.5); this.avancerNef_(n, dt); if (d <= b) { n.etat = 'echoue'; n.v = 0; n.t = 0; n.descT = .6; this.son.jouer('plouf', n.x, n.z); const e = c.L * .9; this.fx.gerbe(n.x + S(n.cap) * e, n.z + C(n.cap) * e, .8); } return; }
    // deux navires qui se barrent la route : chacun recule un peu, puis reprend
    if (n.degage > 0) { n.degage -= dt; n.v = vers(n.v, n.degS * 3.6, dt * 2.4); n.w = vers(n.w, n.degW, dt * .2); this.avancerNef_(n, dt); if (n.degage <= 0) { const o = n.ordre; if (o?.via) o.via = o.via.filter(p => n.route.includes(p)); if (o && o.t !== 'attaque') this.tracerOrdre_(n, o.mou ? { t: 'aller', mou: o.mou } : o); } return; }
    if (n.camp && (n.route.length || n.cul) && !(n.passe?.length) && (n.blT = (n.blT || 0) + dt) > 5) { const d = Math.hypot(n.x - (n.blX ?? 1e9), n.z - (n.blZ ?? 1e9)) + Math.abs(tour(n.cap - (n.blC ?? 9))) * 14; n.blT = 0; n.blX = n.x; n.blZ = n.z; n.blC = n.cap; if (d < 2.5) { n.degage = 5; n.degS = n.cul ? 1 : -1; n.degW = (R() < .5 ? -1 : 1) * .09; n.cul = null; } }
    if (n.k === 'geante') { this.menerBarques_(n, dt); if (n.ordre?.pres && n.route.length && Math.hypot(n.ordre.pres[0] - n.x, n.ordre.pres[1] - n.z) < 72) n.route = []; /* assez près : les barques font le reste */ if (n.passe?.length && n.route.length) { n.v = vers(n.v, 0, dt * .6); n.w = vers(n.w, 0, dt * .1); this.avancerNef_(n, dt); this.tirerNef_(n, dt); return; } } // elle attend ses barques
    if (n.camp) this.commercer_(n, dt); else if (this.pirate_(n, dt)) return; if (n.ordre?.t === 'attaque' && this.assaillir_(n, dt)) return;
    if (n.cul) { const [x, z, a] = n.cul, ex = n.x - x, ez = n.z - z, d = ex * S(a) + ez * C(a), l = ex * C(a) - ez * S(a), k = Math.min(1, dt * .4); n.x -= C(a) * l * k; n.z += S(a) * l * k; n.w = vers(n.w, borne(tour(a - n.cap), -.12, .12), dt * .3); n.v = vers(n.v, d > .6 ? -borne(d * .34, .5, 3.4) : 0, dt * 1.5); this.avancerNef_(n, dt); this.tirerNef_(n, dt); if (d <= .6 && Math.abs(l) < 2 && Math.abs(n.v) < .1) { n.cul = n.ordre = null; n.v = n.w = 0; } return; }
    if (n.mou && !n.ordre && !n.route.length) { const dx = n.mou[0] - n.x, dz = n.mou[1] - n.z, d = Math.hypot(dx, dz); if (d > 1.5) { const k = Math.min(1, .9 * dt / d); n.x += dx * k; n.z += dz * k; } } // à l'ancre, il revient à sa place quand on l'a bousculé
    this.barrer_(n, dt); this.tirerNef_(n, dt);
    if (!n.route.length && Math.abs(n.v) < .5) { if (n.etat === 'aborde') { if (!n.glisse && Math.abs(tour(n.capFin - n.cap)) < .06) { n.etat = 'echouage'; n.cap = n.capFin; } } else if (n.ordre?.barques && n.bord.length) { if ((n.descT = (n.descT ?? .8) - dt) <= 0) { n.descT = .8; const b = n.bord.find(q => !this.passeur_(n, q)), P = b && this.plage_(n.ordre.barques[0], n.ordre.barques[1], n); if (P) this.passer_(n, b, 1, P, [n.ordre.barques[0] + (R() - .5) * 20, n.ordre.barques[1] + (R() - .5) * 8, n.ordre.barques[2]]); else if (b) n.ordre = null; } } else if (n.ordre?.t === 'aller' && (n.ordre.cap === undefined || Math.abs(tour(n.ordre.cap - n.cap)) < .06)) { if (n.ordre.rade) n.cul = n.ordre.rade; else n.ordre = null; } }
  },
  avancerNef_(n, dt) { n.cap = tour(n.cap + n.w * dt); n.x += S(n.cap) * n.v * dt; n.z += C(n.cap) * n.v * dt; n.che += n.v * dt; },
  // tenir la barre : le prochain point, moins vite quand il faut virer, et l'écart que demandent les autres
  barrer_(n, dt) {
    const D = NAVIRES[n.k], c = coque(n.k), M = D.tour * (.7 + .3 * Math.min(1, Math.abs(n.v) / D.vit)); let b = n.route[0], des = 0, vise = n.capFin ?? n.ordre?.cap; while (b) { const d = Math.hypot(b[0] - n.x, b[1] - n.z), q = b.via && d < 45 && n.route[1]; if (q && (n.x - b[0]) * (q[0] - b[0]) + (n.z - b[1]) * (q[1] - b[1]) > 0 || /* un point du trait déjà dépassé */ d < (n.route.length > 1 ? 12 + c.L * .25 : n.ordre?.rade ? 8 : 2.6) || n.route.length === 1 && d < 13 && Math.abs(tour(Math.atan2(b[0] - n.x, b[1] - n.z) - n.cap)) > 1.2) { if (n.route.length === 1) n.glisse = b; n.route.shift(); b = n.route[0]; continue; } break; }
    // gêné tout près du but : au bout de douze secondes, il s'arrête où il est
    if (b && n.route.length === 1 && n.etat === 'mer' && n.ordre?.t === 'aller' && !n.ordre.rade && Math.hypot(b[0] - n.x, b[1] - n.z) < 34) { if ((n.finT = (n.finT || 0) + dt) > 12) { n.route = []; b = null; n.glisse = null; } } else n.finT = 0;
    // tout près du but, il ne tourne plus autour : il se laisse porter les derniers mètres
    if (b) n.glisse = null; else if (n.glisse) { const ex = n.glisse[0] - n.x, ez = n.glisse[1] - n.z, d = Math.hypot(ex, ez); if (d < .7 || (n.glT = (n.glT || 0) + dt) > 14) { n.glisse = null; n.glT = 0; } else { const k = Math.min(1, 1.5 * dt / d); n.x += ex * k; n.z += ez * k; } }
    if (b) {
      let dx = b[0] - n.x, dz = b[1] - n.z; const d = Math.hypot(dx, dz), fin = n.route.length === 1; dx /= d; dz /= d; const bord = large(n.x, n.z), cote = bord < 80 && !(fin && n.etat === 'aborde') ? penteMer(n.x, n.z) : null; if (!(fin && n.etat === 'aborde')) for (const q of this.flotte) { if (q === n || q.etat === 'coule' || q.etat === 'chantier' && q.k !== 'geante') continue; const k = coque(q.k), ex = n.x - q.x, ez = n.z - q.z, t = borne(ex * S(q.cap) + ez * C(q.cap), -k.L, k.L), ux = ex - S(q.cap) * t, uz = ez - C(q.cap) * t, l = Math.hypot(ux, uz) || 1, fixe = this.ancre_(q), m = fixe ? k.l + c.l + 7 : k.l + c.L * .8 + 9; /* la route contourne déjà ceux qui mouillent */ if (l < m && d > l) { const f = (1 - l / m) * 1.7, s = fixe ? 0 : (cote ? Math.sign(dx * cote[1] - dz * cote[0]) : 0) || Math.sign(dx * uz - dz * ux) || 1, r = !fixe && cote && ux * cote[0] + uz * cote[1] < 0 ? .2 : 1; /* près de terre, on double toujours par le large */ dx += ux / l * f * r - dz * s * f * .5; dz += uz / l * f * r + dx * s * f * .5; } }
      if (cote && bord < D.marge + 22) { const f = 1.4 * (1 - Math.max(0, bord - 12) / (D.marge + 10)); dx += cote[0] * f; dz += cote[1] * f; } // et l'on ne rase pas les rochers
      vise = Math.atan2(dx, dz); const e = Math.abs(tour(vise - n.cap)); des = D.vit * n.boost * Math.max(.26, e < 1.5 ? C(e) : 0); if (e > .12) des = Math.min(des, Math.max(.35, M * .85 * d / (2 * (e < 1.571 ? S(e) : 1)))); /* jamais plus vite que son virage ne le permet, sinon il tourne autour du but */ if (fin) des = Math.min(des, n.etat === 'aborde' ? .6 + d * .32 : .5 + Math.sqrt(2 * D.acc * d)); if (e > 1.9 && d < 50) des = .35;
    }
    if (vise !== undefined && vise !== null) { n.w = vers(n.w, borne(tour(vise - n.cap) * 1.5, -M, M), dt * D.tour * 1.8); } else n.w = vers(n.w, 0, dt * D.tour);
    n.v = vers(n.v, des, dt * (des < n.v ? D.acc * 1.6 : D.acc)); this.avancerNef_(n, dt);
  },
  // deux coques ne se traversent jamais
  ecarterNefs_() {
    const F = this.flotte, fixe = n => ['chantier', 'lancement', 'echoue', 'coule'].includes(n.etat); for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) { const a = F[i], b = F[j]; if (a.etat === 'coule' || b.etat === 'coule' || fixe(a) && fixe(b)) continue; const A = coque(a.k), B = coque(b.k); if (Math.hypot(a.x - b.x, a.z - b.z) > A.L + B.L + 4) continue; let m = 1e9, dx = 0, dz = 0; for (let p = -2; p <= 2; p++) { const x = a.x + S(a.cap) * A.L * .42 * p, z = a.z + C(a.cap) * A.L * .42 * p, ex = x - b.x, ez = z - b.z, t = borne(ex * S(b.cap) + ez * C(b.cap), -B.L * .9, B.L * .9), ux = ex - S(b.cap) * t, uz = ez - C(b.cap) * t, l = Math.hypot(ux, uz); if (l < m) { m = l; dx = ux; dz = uz; } } const r = A.l + B.l + .6; if (m >= r) continue; const l = m || 1, e = (r - m) / l, k = fixe(a) ? 0 : fixe(b) ? 1 : B.L / (A.L + B.L); a.x += dx * e * k; a.z += dz * e * k; b.x -= dx * e * (1 - k); b.z -= dz * e * (1 - k); }
    // ni une coque et le môle, la jetée, ou une nef tirée au sec
    const P = this.ports(); for (const n of F) { if (fixe(n) || n.auLoin) continue; const c = coque(n.k), s = S(n.cap), o = C(n.cap), ecarte = (ax, az, bx, bz, r) => { const X = bx - ax, Z = bz - az, q = X * X + Z * Z || 1; for (let i = -2; i <= 2; i++) { const x = n.x + s * c.L * .46 * i, z = n.z + o * c.L * .46 * i, t = borne(((x - ax) * X + (z - az) * Z) / q, 0, 1), dx = x - ax - X * t, dz = z - az - Z * t, d = Math.hypot(dx, dz), m = r + c.l * (1 - .13 * i * i) - d; if (m > 0 && d > .01) { n.x += dx / d * m; n.z += dz / d * m; } } };
      for (const b of P) { if (Math.hypot(b.x - n.x, b.z - n.z) > 90 + c.L) continue; const M = duPort(b, MOLE.x, MOLE.z); ecarte(...duPort(b, MOLE.x, 0), ...M, 4.8); ecarte(...M, ...M, 8.6); ecarte(...duPort(b, 15.4, 2), ...duPort(b, 15.4, 26), 2.8); } for (const m of this.M.nefs || []) if (m.visible && Math.hypot(m.position.x - n.x, m.position.z - n.z) < c.L + 16) ecarte(m.position.x, m.position.z - 12, m.position.x, m.position.z + 12, 3); }
    for (const n of F) if (!fixe(n) && !['echouage', 'aborde', 'recule'].includes(n.etat) && !n.auLoin) { const d = large(n.x, n.z) - 14; if (d < 0) { const [u, v] = penteMer(n.x, n.z), k = d < -3 ? .22 : .05; n.x -= u * d * k; n.z -= v * d * k; } }
  },
  lancerNef_(n, dt) {
    if (n.camp) this.noterEssai_('nef_' + n.k);
    const b = n.port, c = coque(n.k); if (n.k === 'geante' || !b || b.mort) { n.etat = 'mer'; if (!b || b.mort) [n.x, n.z] = auRivage(n.x, n.z, 40); return this.auMouillage_(n); } if (n.t < .9) return; // les cales sautent
    n.gv = Math.min(8.5, n.gv + dt * (n.flot > .8 ? -2.2 : 2.6)); if (n.flot > .8) n.gv = Math.max(4.2, n.gv); n.gl += n.gv * dt; n.v = n.gv; this.poserCale_(n, b, n.gl); n.che += n.gv * dt; const e = c.L * .92, px = n.x + S(n.cap) * e, pz = n.z + C(n.cap) * e; if (large(px, pz) > 1 && large(px, pz) < c.L * 2.2 && R() < dt * 9) this.fx.gerbe(px + (R() - .5) * 5, pz, .5 + R() * .6); if (!n.plouf && large(px, pz) > 9) { n.plouf = 1; for (const s of [-1, 0, 1]) this.fx.gerbe(px + C(n.cap) * s * 4, pz - S(n.cap) * s * 4, 1.5); this.son.jouer('plouf', px, pz); this.secousse = Math.max(this.secousse, .16); }
    if (n.gl > c.L + 24) { n.etat = 'mer'; n.flot = 1; n.tang = 0; n.y = 0; this.auMouillage_(n); }
  },
  auMouillage_(n) { const o = n.apres; n.apres = null; if (n.k === 'marchand') n.tr = { k: 'vin', ph: 'quai', t: 0 }; if (o) return this.suivreOrdre_(n, o); const m = this.mouillage_(n); if (m) this.suivreOrdre_(n, { t: 'aller', mou: m }); if (n.k !== 'geante' && n.port && !n.port.mort) n.route.unshift(duPort(n.port, 0, coque(n.k).L + 62)); this.dire('nefs'); },

  /* ---------- le commerce ---------- */
  commercer_(n, dt) {
    const T = n.tr; if (!T || T.arret) return; const Q = ROUTES[T.k]; T.t += dt; T.att = '';
    if (T.ph === 'quai' || T.ph === 'decharge') { if (!n.mou) { const m = this.mouillage_(n); if (!m) return; this.suivreOrdre_(n, { t: 'aller', mou: m }); } if (n.ordre || n.route.length) { T.t = 0; return; } if (Math.hypot(n.x - n.mou[0], n.z - n.mou[1]) > 9) { this.suivreOrdre_(n, { t: 'aller', mou: n.mou }); T.t = 0; return; }
      if (T.ph === 'decharge') { if (T.t < 5) return; const [k, q] = ROUTES[T.k].rend; this[k] += q; this.noterRecolte_(k, q); this.son.jouer('depose', n.x, n.z); T.ph = 'quai'; T.t = 0; T.plein = false; if (T.suite) { T.k = T.suite; T.suite = null; } return; }
      if (T.t < 6) return; const no = this.manque(Q.donne); if (no) { T.att = no; T.t = 5; return; } this.payer(Q.donne); T.ph = 'part'; T.t = 0; n.ordre = null; const [u, v] = penteMer(n.x, n.z, 20); T.H = [n.x + u * 250, n.z + v * 250, u, v]; n.route = [[n.x + u * 60, n.z + v * 60], [T.H[0], T.H[1]]]; return; }
    if (T.ph === 'part') { n.auLoin = true; if (!n.route.length) { T.ph = 'loin'; T.t = 0; n.v = 0; n.mesh.visible = false; } return; }
    if (T.ph === 'loin') { n.route = []; n.v = 0; if (T.t < 20) return; T.ph = 'retour'; T.plein = true; n.cap = Math.atan2(-T.H[2], -T.H[3]); n.v = NAVIRES.marchand.vit; n.mou = null; const m = this.mouillage_(n); n.route = m ? [[m[0] + T.H[2] * 75, m[1] + T.H[3] * 75]] : []; n.ordre = null; if (!m) { n.tr = null; n.auLoin = false; } return; }
    if (T.ph === 'retour' && !n.route.length) { n.auLoin = false; T.ph = 'decharge'; T.t = 0; if (n.mou) this.suivreOrdre_(n, { t: 'aller', mou: n.mou }); }
  },

  /* ---------- combattre ---------- */
  toucherNef_(n, d, x, z) { if (n.etat === 'coule' || n.etat === 'chantier') return; n.pv -= d; n.touche = this.t; if (n.camp && (!this.alNef_ || this.t - this.alNef_ > 20)) { this.alNef_ = this.t; this.dire('alerte', 'Des pirates attaquent ' + (n.k === 'marchand' ? 'ton marchand' : n.k === 'assaut' ? 'ta trirème' : n.k === 'geante' ? 'la Syracusaine' : 'ton transport') + ' !'); this.dire('ping', [n.x, n.z]); } if (n.pv <= 0) this.coulerNef_(n); },
  coulerNef_(n) {
    n.etat = 'coule'; n.t = 0; n.route = []; n.passe = n.barq = null; n.penche = R() < .5 ? -1 : 1; for (let i = 0; i < 4; i++) this.fx.gerbe(n.x + (R() - .5) * 9, n.z + (R() - .5) * 20, 1); this.fx.gravats(n.x, 2, n.z); this.son.jouer('chute', n.x, n.z); this.son.jouer('plouf', n.x, n.z);
    if (n.camp) { this.dire('alerte', NAVIRES[n.k].nom + ' : coulé !'); const P = n.bord.length && this.plage_(n.x, n.z, n); for (const b of [...n.bord]) { b.cache = false; while (b.membres.length > Math.ceil(b.N * .5) && b.membres.length > 1) b.membres.pop(); if (P) this.descendre_(n, b, P); } } else { this.bois += 60; this.fer += 40; this.noterRecolte_('bois', 60); this.noterRecolte_('fer', 40); this.gloire = Math.min(100, this.gloire + 12); this.dire('gain', { x: n.x, y: 6, z: n.z, n: 60, q: 'bois' }); this.dire('info', 'Le pirate coule ! Son épave te rend du bois et du fer.'); } for (const q of this.flotte) if (q.ordre?.c === n) { q.ordre = null; q.route = []; } this.dire('nefs');
  },
  oterNef_(n) { this.sc.remove(n.mesh); if (n.mesh.geometry !== coque(n.k).geo && n.mesh.geometry !== this.vueF.sombre) n.mesh.geometry.setDrawRange(0, 0); this.flotte = this.flotte.filter(q => q !== n); },
  cibleNef_(n, r) { let m = r, c = null; for (const q of this.flotte) { if (!!q.camp === !!n.camp || ['coule', 'chantier'].includes(q.etat) || q.auLoin && q.tr?.ph === 'loin') continue; const d = Math.hypot(q.x - n.x, q.z - n.z); if (d < m) { m = d; c = q; } } return c; },
  // poursuivre, puis éperonner (la trirème), ou tenir à portée (les autres)
  assaillir_(n, dt) {
    const o = n.ordre, q = o.c, c = coque(n.k), D = NAVIRES[n.k]; if (!q || q.mort || q.etat === 'coule' || q.membres && !q.membres.length || q.auLoin && q.tr?.ph === 'loin') { n.ordre = null; n.route = []; return false; } const mer = q.route !== undefined && q.mesh && q.flot !== undefined, [x, z] = q.membres ? q.centre() : [q.x, q.z]; if (o.suit) { if (n.route.length && !(mer && Math.hypot(x - n.x, z - n.z) < 60)) return false; o.suit = false; } if ((n.relT -= dt) <= 0) { n.relT = mer ? .8 : 3; let u = x, v = z; if (!mer) [u, v] = auRivage(x, z, D.marge + 14); else if (n.k !== 'assaut') { const d = Math.hypot(n.x - x, n.z - z) || 1, k = Math.min(1, 46 / d); u = x + (n.x - x) * k; v = z + (n.z - z) * k; } else { u += S(q.cap) * q.v * 2; v += C(q.cap) * q.v * 2; } n.route = Math.hypot(u - n.x, v - n.z) > 9 ? this.cheminMer(n.x, n.z, u, v, D.marge, n) : []; }
    if (!mer || n.k !== 'assaut') return false; const d = Math.hypot(x - n.x, z - n.z); n.recT = Math.max(0, (n.recT || 0) - dt); if (n.recT > 0) { n.v = vers(n.v, -3, dt * 5); n.w = vers(n.w, 0, dt); this.avancerNef_(n, dt); this.tirerNef_(n, dt); return true; } if (d > 80) return false; n.boost = 1.3; // « à force de rames ! »
    const Q = coque(q.k), px = n.x + S(n.cap) * c.L, pz = n.z + C(n.cap) * c.L, ex = px - q.x, ez = pz - q.z, t = borne(ex * S(q.cap) + ez * C(q.cap), -Q.L * .92, Q.L * .92), l = Math.hypot(ex - S(q.cap) * t, ez - C(q.cap) * t); if (l < Q.l + 1.2 && n.v > 3.5) { const f = Math.abs(S(tour(n.cap - q.cap))), dg = (420 + n.v * 62) * (.45 + .55 * f); n.recT = 2.6; n.v = -1.5; q.v *= .4; q.roulK = (q.roulK || 0) + .22 * Math.sign(S(tour(n.cap - q.cap)) || 1); q.x += S(n.cap) * 1.4; q.z += C(n.cap) * 1.4; this.son.jouer('chute', px, pz); this.son.jouer('choc', px, pz); this.son.jouer('plouf', px, pz); for (let i = 0; i < 3; i++) { this.fx.gerbe(px, pz, 1.3); this.fx.gravats(px, 1.6, pz); this.fx.copeaux(px, 2, pz); } this.secousse = Math.max(this.secousse, .32); this.toucherNef_(q, dg, px, pz); return true; }
    if (d < 46) { const a = Math.atan2(x + S(q.cap) * q.v * .8 - n.x, z + C(q.cap) * q.v * .8 - n.z); n.route = [[n.x + S(a) * (d + 20), n.z + C(a) * (d + 20)]]; } return false;
  },
  // les archers du pont tirent d'eux-mêmes ; les tours et la catapulte de la géante aussi
  tirerNef_(n, dt) {
    const k = n.k; if (k === 'marchand' || k === 'transport' && n.camp || n.auLoin) return; n.tir -= dt; if (k === 'geante') this.catapulteNef_(n, dt); if (n.tir > 0) return; const c = coque(k); n.tir = (k === 'geante' ? 1.2 : 2.3) * (.85 + R() * .3); const nb = k === 'geante' ? 3 : 5, L = n.tireurs_ ||= this.archersNef_(n), q = this.cibleNef_(n, k === 'geante' ? 82 : 66);
    if (q) { n.viseur = [q.x, q.z]; const Q = coque(q.k); for (let i = 0; i < nb; i++) { const a = this.duNavire_(n, L[R() * L.length | 0]), t = (R() * 2 - 1) * Q.L * .8, x = q.x + S(q.cap) * t + (R() - .5) * Q.l, z = q.z + C(q.cap) * t + (R() - .5) * Q.l, d = Math.hypot(x - a[0], z - a[2]); this.fx.fleche(a, [x, Q.pont + .6, z], .35 + d / 34, false, () => { if (q.pv > 0) this.toucherNef_(q, k === 'geante' ? 20 : 15, x, z); }); } this.son.jouer('arc', n.x, n.z); return; }
    if (!n.camp) return; let m = k === 'geante' ? 78 : 64, r = null; for (const b of this.bats) { if (b.camp || b.cache || b.haut || b.dort || !b.membres.length || b.paix) continue; const [x, z] = b.centre(), d = Math.hypot(x - n.x, z - n.z); if (d < m) { m = d; r = b; } } n.viseur = r ? r.centre() : null; if (!r) { n.tir = .6; return; } for (let i = 0; i < nb; i++) { const a = r.membres[R() * r.membres.length | 0]; if (a) this.tirer(...this.duNavire_(n, L[R() * L.length | 0]), a, k === 'geante' ? 20 : 15, null); }
  },
  archersNef_(n) { const c = coque(n.k); return n.k === 'geante' ? c.tours.map(([x, y, z]) => [x, y + 1.6, z]) : [-.55, -.3, -.05, .2, .42, .55].flatMap(t => [-1, 1].map(s => [s * c.l * .42, c.pont + 1.5, t * c.L])); },
  duNavire_(n, p) { const c = C(n.cap), s = S(n.cap); return [n.x + p[0] * c + p[2] * s, n.y + p[1], n.z - p[0] * s + p[2] * c]; },
  // la catapulte d'Archimède, sur le pont : un rocher toutes les onze secondes, jamais près des nôtres
  catapulteNef_(n, dt) {
    if ((n.rocT = (n.rocT ?? 5) - dt) > 0) return; n.rocT = 1; let m = 0, r = null; for (const b of this.bats) { if (b.camp || b.cache || b.haut || b.mort || b.paix || !b.membres.length) continue; const [x, z] = b.centre(), d = Math.hypot(x - n.x, z - n.z); if (d < 42 || d > 185 || !brume.vu(x, z)) continue; const s = (b.T.geant ? 20 : b.membres.length) / (40 + d); if (s > m) { let nous = false; this.autour(x, z, 12, q => { if (q.camp) nous = true; }); if (!nous) { m = s; r = [x, z]; } } }
    if (!r) return; n.rocT = 11; const [x, y, z] = this.duNavire_(n, coque('geante').machine), cap = Math.atan2(r[0] - x, r[1] - z); n.capC = cap; this.jeterRoc_({ x, y: y - 1, z, hE: 0, eE: 1.15, engin: { rotation: { y: cap } } }, { x: r[0], z: r[1], r: 4, seul: true }); this.son.jouer('catapulte', x, z);
  },

  /* ---------- les pirates : avant Minos, dit Thucydide, ils couraient toutes les îles ---------- */
  majPirates_(dt) {
    if (this.essai && !this.pirE_ || this.gb || this.fin || this.acte > 2) return; const F = this.miennes(); if (!F.length || this.flotte.some(n => !n.camp)) return; if ((this.pirT -= dt) > 0) return; const q = F.filter(n => !n.auLoin && n.etat === 'mer'); if (!q.length) { this.pirT = 20; return; }
    this.nPir = (this.nPir || 0) + 1; this.pirT = 330 + R() * 150; const v = q.find(n => n.k === 'marchand') || q[0], [a, b] = penteMer(v.x, v.z, 20), N = this.nPir > 3 && F.some(n => n.k === 'assaut' || n.k === 'geante') ? 2 : 1; for (let i = 0; i < N; i++) { const s = (i ? 1 : -1) * 34, n = this.naitreNef_('transport', 0, { x: v.x + a * 190 + b * s, z: v.z + b * 190 - a * s, cap: Math.atan2(-a, -b), v: 8, pv: 1500, max: 1500, etat: 'mer', but: 0, auLoin: true }); n.proie = v; } this.dire('alerte', N > 1 ? 'Voiles noires au large : deux navires pirates !' : 'Voile noire au large : un navire pirate !'); this.dire('ping', [v.x + a * 60, v.z + b * 60]); this.son.jouer('cor', v.x, v.z);
  },
  // il harcèle, pille le marchand s'il le peut, puis s'enfuit ; vrai quand il a fini
  pirate_(n, dt) {
    const c = coque(n.k); if (large(n.x, n.z) < 84) n.auLoin = false; if (n.fuit) { n.auLoin = true; if (!n.route.length || n.t > 60) { this.oterNef_(n); return true; } return false; } let q = n.proie; if (!q || q.etat === 'coule' || q.auLoin || !this.flotte.includes(q)) q = n.proie = this.cibleNef_(n, 400); const fuir = () => { const [u, v] = penteMer(n.x, n.z, 20); n.fuit = true; n.t = 0; n.ordre = null; n.route = [[n.x + u * 60, n.z + v * 60], [n.x + u * 260, n.z + v * 260]]; };
    if (!q || n.pv < n.max * .35 || n.t > 75) { fuir(); return false; } const d = Math.hypot(q.x - n.x, q.z - n.z); if ((n.relT = (n.relT || 0) - dt) <= 0) { n.relT = 1.2; const k = (q.k === 'marchand' ? 17 : 38) + coque(q.k).l, e = Math.max(d, 1); n.route = d > k + 6 ? this.cheminMer(n.x, n.z, q.x + (n.x - q.x) / e * k, q.z + (n.z - q.z) / e * k, 9) : []; }
    if (q.k === 'marchand' && d < 30) { if ((n.pille = (n.pille || 0) + dt) > 9) { const k = q.tr?.plein ? ROUTES[q.tr.k].rend[0] : 'nour', v = Math.min(60, this[k] | 0); this[k] -= v; if (q.tr) { q.tr.plein = false; if (q.tr.ph === 'decharge') q.tr.ph = 'quai'; } this.dire('alerte', `Les pirates ont pillé ton marchand${v ? ' : ' + v + ' de ' + RES[k] + ' perdus' : ''}. Une trirème les tiendrait à distance.`); this.son.jouer('hourra', n.x, n.z); fuir(); } } return false;
  },
  // la trirème au mouillage part d'elle-même au-devant des pirates
  veillerMer_() { for (const n of this.flotte) if (n.camp && (n.k === 'assaut' || n.k === 'geante') && n.etat === 'mer' && !n.ordre) { const q = this.cibleNef_(n, n.k === 'assaut' ? 150 : 90); if (q && !q.fuit) { n.garde = [n.x, n.z, n.cap]; n.mou ||= n.garde; const m = n.mou; this.suivreOrdre_(n, { t: 'attaque', c: q }); n.mou = m; } else if (n.garde && !q) { const g = n.garde; n.garde = null; if (Math.hypot(g[0] - n.x, g[1] - n.z) > 9) { this.suivreOrdre_(n, { t: 'aller', mou: g }); } } } },

  /* ---------- ce qu'on voit ---------- */
  voirFlotte_(dt) {
    const V = this.vueF, t = temps.value, M = this.marins; M.length = 0; const [ox, oz, od] = this.son.oreille || [0, 0, 60], J = this.loupe || 1; if ((this.veT_ = (this.veT_ || 0) - dt) <= 0) { this.veT_ = .7; if (!this.tisFige) this.veillerMer_(); } V.voiles.vider();
    for (const n of this.flotte) {
      const c = coque(n.k), D = NAVIRES[n.k], m = n.mesh, loin = n.tr?.ph === 'loin', chantier = n.etat === 'chantier'; m.visible = !loin; if (loin) continue; const gros = 22 / c.L, f = n.flot, a = f * gros ** .7 * (n.v > 2 ? 1.25 : 1), dv = Math.hypot(n.x - ox, n.z - oz), pres = dv < 40 + od * 1.2 && od < 128;
      n.roulK = (n.roulK || 0) * Math.exp(-dt * .5); let y = n.y + a * (.20 * S(t * .83 + n.ph) + .11 * S(t * 1.37 + n.ph * 2.3)), ta = n.tang + a * (.016 * S(t * .71 + n.ph * 1.7) - .0016 * Math.max(0, n.v)), ro = a * .026 * S(t * .62 + n.ph * .7) + n.roulK * S(t * 2.2 + n.ph) - n.w * n.v * .018; if (n.etat === 'echoue' || n.etat === 'echouage') { const k = lisse(c.L + 4 - large(n.x, n.z), 0, 8); n.ech_ = k; } else n.ech_ = Math.max(0, (n.ech_ || 0) - dt * .4); ta = mel(ta, -.022, n.ech_); ro *= 1 - .8 * n.ech_; y = mel(y, .22, n.ech_);
      if (n.etat === 'coule') { const k = lisse(n.t, 0, 9); ro += n.penche * k * .9; ta += k * .22; y -= k * k * (c.pont + 11); } m.position.set(n.x, y, n.z); m.rotation.set(ta, n.cap, ro); m.updateMatrixWorld(); m.castShadow = dv < 130 && od < 150;
      // le chantier : la coque se monte bordé après bordé
      if (chantier) { const I = m.geometry.index.count, k = lisse(n.av || 0, 0, 1) * .25 + (n.av || 0) * .75; m.geometry.setDrawRange(0, Math.max(3, Math.floor(I / 3 * Math.min(1, k * 1.03 + .02)) * 3)); }
      // le vent : on hisse quand il porte, on cargue et on rame quand il vient de face
      const rel = tour(vent.cap - n.cap), porte = C(rel), marche = Math.abs(n.v) > .9, combat = n.ordre?.t === 'attaque' && n.k === 'assaut', serre = n.etat === 'echoue' || n.etat === 'echouage' || n.etat === 'recule' || combat || n.etat === 'lancement', pli = chantier || serre ? 1 : marche ? porte < -.15 ? 1 : 0 : .0; n.pli = vers(n.pli, pli, dt * .36); const gv = borne(marche ? .28 + .62 * Math.max(0, porte) * (.55 + .45 * vent.f) : .16 + .14 * Math.max(0, porte) * vent.f, 0, .95); n.gonf = vers(n.gonf, gv, dt * .5); n.br = vers(n.br, borne(rel * .42, -.62, .62), dt * .3);
      if (!chantier || n.av > .96) for (const s of c.mats) { _v.set(s.x, s.y, s.z).applyMatrix4(m.matrixWorld); V.voiles.mettre(_v, m.quaternion, s.w, s.h, n.gonf * (1 + .1 * S(t * .9 + n.ph + s.z)), n.pli, s.s, n.camp, n.br, n.ph + s.z, s.bome); }
      const rame = !chantier && n.etat !== 'echoue' && n.etat !== 'coule' && n.etat !== 'lancement' && (marche && (n.pli > .6 || combat || n.k === 'assaut' || n.k === 'geante') || Math.abs(n.w) > .03 && Math.abs(n.v) < 3 || n.etat === 'recule' || n.etat === 'aborde' || n.etat === 'echouage'); n.dehors = vers(n.dehors, rame ? 1 : 0, dt * .7); const fo = rame && n.dehors > .9 ? borne(Math.abs(n.v) / D.vit, .35, 1.25) : 0; n.am = vers(n.am, fo > 0 ? .55 + .45 * fo : 0, dt * 1.2); const cad = (n.k === 'geante' ? .30 : .44) + .26 * fo; if (fo > 0) { const p = n.phR; n.phR += dt * cad * TAU * (n.v < -.2 ? -1 : 1); if (pres && Math.floor(p / TAU) !== Math.floor(n.phR / TAU)) this.coupDeRame_(n, c); }
      if (pres && !chantier) this.etrave_(n, c, dt);
      if (!chantier) V.rames[n.k].mettre(m.matrixWorld, n.phR, n.am, borne(-n.w / D.tour * (1 - Math.min(1, Math.abs(n.v) / D.vit)) * 1.4, -1.6, 1.6), n.dehors);
      if (f > .6 && n.ech_ < .5 && (n.etat !== 'coule' || n.t < 5)) V.sillages.mettre(n.x, n.z, n.cap, borne(Math.abs(n.v) / 11, 0, 1), c.L * .97, c.l * .96, borne(n.w * n.v * .05, -.5, .5), n.che);
      if (pres && !chantier && n.etat !== 'coule') this.equipage_(n, c, J, dt);
    }
    for (const b of this.ports()) if (b.pret && !b.vuMer) { b.vuMer = true; brume.zone((x, z) => large(x, z) > 2 && (ILE || z > 200)); } // du feu du môle, on voit venir toutes les voiles
    for (const b of this.ports()) if (b.pret && od < 128 && Math.hypot(b.x - ox, b.z - oz) < 60 + od) this.dockers_(b, J, dt);
    this.voirBarques_(J, dt); V.voiles.envoyer(); V.sillages.envoyer(); for (const k of ORDRE_NEFS) V.rames[k].envoyer();
  },
  // les pelles entrent toutes ensemble : une gerbe au bout de quelques rames, et leur bruit
  coupDeRame_(n, c) { const s = S(n.cap), k = C(n.cap), N = Math.min(5, c.rames.length); for (const b of [-1, 1]) for (let i = 0; i < N; i++) { const q = c.rames[Math.min(c.rames.length - 1, (i + R()) / N * c.rames.length | 0)], u = b * (q[0] + q[3] * .80), v = q[2] + (R() - .5); this.fx.ecume(n.x + u * k + v * s, NIVEAU, n.z - u * s + v * k, -s * 1.2, 1, -k * 1.2, .5, { t: .8 + R() * .5, vie: .9, k: .8 }); } this.son.jouer('rame', n.x, n.z); },
  // l'étrave ouvre l'eau : deux bourrelets blancs qui roulent de chaque côté, d'autant plus gros qu'il va vite ; à la poupe, l'eau bouillonne
  etrave_(n, c, dt) {
    const v = Math.abs(n.v); if (v < 1.6 || n.ech_ > .5 || n.etat === 'coule') return; if ((n.emb = (n.emb || 0) - v * dt) > 0) return; n.emb = .8 + R() * .5; const s = S(n.cap), k = C(n.cap), f = borne(v / 9, .2, 1.1), g = Math.sqrt(c.L / 18), d = n.v < 0 ? -1 : 1, P = (u, w) => [n.x + u * k + w * s, NIVEAU, n.z - u * s + w * k];
    for (const b of [-1, 1]) { const w = c.L * (.93 - R() * .22), u = b * (c.l * Math.max(0, 1 - (w / c.L) ** 2.7) ** .6 + .25); this.fx.ecume(...P(u, w * d), s * n.v * .45 + k * b * (.8 + f), 1, k * n.v * .45 - s * b * (.8 + f), f, { t: (1.0 + 1.7 * f) * g, vie: 1.0 + .5 * f, plat: R() < .6, k: .7 + .6 * f }); }
    this.fx.ecume(...P((R() - .5) * c.l * 1.2, -c.L * .96 * d), s * n.v * .15, .5, k * n.v * .15, f, { t: (1.2 + 1.3 * f) * g, vie: 1.5, plat: true, k: .55 + .4 * f });
  },
  // rameurs assis, timonier, maître de nage, archers, et les troupes embarquées
  equipage_(n, c, J, dt) {
    const H = n.homs ??= (() => { const L = [], id = n.id * 131; this.vueF.rameurs[n.k].forEach((p, i) => L.push([homme('ouvrier', id + i, n.camp), p, 'rame'])); L.push([homme('ancien', id + 71, n.camp), c.timonier, 'barre']); if (c.chef) L.push([homme(n.camp ? 'hoplite' : 'dardanien', id + 72, n.camp), c.chef, 'chef']); if (n.k === 'assaut') for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1; L.push([homme('archer', id + 80 + i, n.camp), [s * c.l * .40, c.pont + .03, mel(-.42, .5, (i >> 1) / 4) * c.L], 'arc']); } if (!n.camp) for (let i = 0; i < 6; i++) L.push([homme('archerTroyen', id + 80 + i, 0), [(i % 2 ? .5 : -.5), c.pont + .04, mel(-.34, .5, i / 5) * c.L], 'arc']); if (n.k === 'geante') for (let i = 0; i < Math.min(8, c.tours.length); i++) L.push([homme('archer', id + 80 + i, 1), c.tours[i], 'arc']);
      let k = 0; const P = c.places, N = n.bord.reduce((s, b) => s + b.membres.length, 0), pas = Math.max(1, N / P.length); let j = 0; for (const b of n.bord) if (!this.passeur_(n, b)) for (const a of b.membres) { if (k++ < j * pas || j >= P.length) continue; const f = homme(a.geo || a.T.geo, a.id, 1); f.T = { geo: f.T.geo }; f.robe = a.robe; f.rg_ = MVT[b.type]?.repos; L.push([f, P[j++], 'bord']); } return L; })(), W = n.mesh.matrixWorld, ph = ((n.phR / TAU) % 1 + 1) % 1, nage = n.am > .05;
    for (const [f, p, r] of H) {
      if (r === 'rame' && n.dehors < .4 && n.k !== 'assaut' && n.camp) { /* rames rentrées : la moitié de la nage se repose à terre ou sous le pont */ if (f.id % 2) continue; } _v.set(p[0], p[1], p[2]).applyMatrix4(W); f.x = _v.x; f.y = _v.y; f.z = _v.z; f.ech = 1.26 / J; f.cap = n.cap; f.tang = n.mesh.rotation.x; let cl = 'vRepos';
      if (r === 'rame') { cl = 'sRame'; f.cap = n.cap + PI; f.tang = -f.tang; } else if (r === 'arc') { if (n.viseur && n.tir < 1.1) { cl = 'tir'; f.cap = Math.atan2(n.viseur[0] - f.x, n.viseur[1] - f.z); } else { cl = 'repos'; f.cap = n.cap + (p[0] > 0 ? .9 : -.9); } } else if (r === 'chef') { cl = nage ? 'vParle' : 'repos'; f.cap = n.cap; } else if (r === 'bord') { cl = f.rg_ || 'repos'; f.cap = n.cap + (f.id % 7 - 3) * .16; }
      geste(f, cl); f.mx = Math.min(1, f.mx + dt * 5); f.phB = cl === 'sRame' ? nage ? ph : .25 : cl === 'tir' ? borne(1 - n.tir / 1.1, 0, 1) : f.phB + dt * .25; this.marins.push(f);
    }
  },
  // sur le quai : les charpentiers quand une coque monte, et ceux qui vont et viennent
  dockers_(b, J, dt) {
    const L = b.docks ??= Array.from({ length: 9 }, (_, i) => homme(['ouvrier', 'ouvrier', 'ouvrier', 'ouvrier', 'ouvrier', 'ancien', 'ouvrier', 'villageois', 'hoplite'][i], 7000 + i * 13 + (Math.abs(b.x) | 0))), n = b.cale?.[0]?.n && this.nefDe(b.cale[0].n), ba = n && n.k !== 'geante'; L.forEach((f, i) => {
      let u, v, y = QUAI + .03, w, cl = 'vRepos', vi = .25; if (i < 4) { const s = i % 2 ? 1 : -1; u = s * 7.9; v = [-15, -15, -3, -3][i]; w = ba ? -s * PI / 2 : s * .7 + i; cl = ba ? 'vBatir' : i < 2 ? 'vParle' : 'vRepos'; vi = ba ? .8 : .25; if (i === 1 || i === 3) v -= 2.3; } else if (i < 7) { const T = 34, q = (this.t / T + i * .37) % 1, k = q < .5 ? q * 2 : 2 - q * 2, e = lisse(k, .08, .92), m = e > .001 && e < .999; u = -19 + (i - 5) * .9; v = mel(-4.5, 41, e); w = q < .5 ? 0 : PI; cl = m ? q < .5 ? 'vPorteBois' : 'vMarche' : 'vRepos'; vi = m ? .9 : .25; if (i === 6) { u = mel(-14.5, -11, e); v = mel(-8.5, 1, e); } } else if (i === 7) { u = 15.2; v = 23.5; y = QUAI - .14; w = .4; } else { u = MOLE.x + 3.2; v = MOLE.z + 2.5; w = .5; cl = 'repos'; }
      const [x, z] = duPort(b, u, v); f.x = x; f.z = z; f.y = b.y + y; f.cap = b.ry + w; f.ech = 1.34 / J; geste(f, cl); f.mx = Math.min(1, f.mx + dt * 4); f.phB += dt * vi; this.marins.push(f); });
  },

  // le mode test : un port achevé, trois navires au mouillage, et la géante bientôt finie
  garnirPort_() {
    const q = this.lieuPort(74, 270), b = q && this.construire('port', ...q, true); if (!b) return; b.cale = [{ k: 'geante', t: .62 }]; for (const k of ['assaut', 'transport', 'marchand']) { const n = this.naitreNef_(k, 1, { port: b, pli: 0 }), m = this.mouillage_(n); [n.x, n.z, n.cap] = m; if (k === 'marchand') n.tr = { k: 'vin', ph: 'quai', t: 0 }; }
  },

  /* ---------- garder la partie, jouer ensemble ---------- */
  photoFlotte() { if (!this.flotte) return undefined; const r = v => Math.round(v * 10) / 10; return { p: r(this.pirT), np: this.nPir || 0, L: this.flotte.filter(n => n.camp && n.etat !== 'coule' && n.etat !== 'chantier').map(n => ({ k: n.k, x: r(n.mou ? n.mou[0] : n.x), z: r(n.mou ? n.mou[1] : n.z), cap: r(n.mou ? n.mou[2] : n.cap), pv: r(n.pv / n.max * 100) / 100, tr: n.tr && !n.tr.arret ? n.tr.k : undefined, b: n.id })) }; },
  rendreFlotte_(o) { if (!o || !this.flotte) return; this.pirT = o.p ?? this.pirT; this.nPir = o.np || 0; for (const q of o.L) { let { x, z } = q; if (large(x, z) < 26) [x, z] = auRivage(x, z, 40); const n = this.naitreNef_(q.k, 1, { x, z, cap: q.cap, etat: 'mer', pli: 0 }); n.pv = n.max * q.pv; n.vieux = q.b; if (q.k === 'marchand') n.tr = { k: q.tr || 'vin', ph: 'quai', t: 0, arret: !q.tr }; } },
  etatFlotte_() { const r = v => Math.round(v * 100) / 100; return this.flotte?.map(n => [n.id, ORDRE_NEFS.indexOf(n.k), n.camp ? 1 : 0, r(n.x), r(n.z), r(n.y), r(n.cap), r(n.tang), r(n.v), r(n.w), ETATS.indexOf(n.etat), r(n.pv / n.max), r(n.av || 0), n.ordre?.t === 'attaque' ? 1 : 0, n.tr ? [n.tr.k, n.tr.ph, n.tr.arret ? 1 : 0, n.tr.att || ''] : 0, n.bord.map(b => b.id), n.plage ? n.plage.map(r) : 0, n.barq ? n.barq.map(q => [r(q.x), r(q.z), r(q.cap), r(q.v), q.route.length || q.recule > 0 ? 1 : 0, q.mis && (q.mis.sens > 0 || q.mis.ph === 'revient') ? [q.mis.b.id, q.rang, q.mis.L.length, q.mis.sens] : 0]) : 0]); },
  lireFlotte_(L) { if (!this.flotte) return; const vus = new Set(); for (const [id, k, camp, x, z, y, cap, tang, v, w, et, pv, av, att, tr, bord, plage, bq] of L) { let n = this.nefDe(id); if (!n) { n = this.naitreNef_(ORDRE_NEFS[k], camp, { x, z, cap, etat: ETATS[et] }); n.id = id; } vus.add(n); const ch = n.etat === 'chantier'; if (n.etat !== ETATS[et]) { n.etat = ETATS[et]; n.t = 0; if (n.etat === 'coule') n.penche = 1; } if (ch && n.etat !== 'chantier') n.mesh.geometry = camp ? coque(n.k).geo : this.vueF.sombre; n.recu = [x, z, y, cap, tang, v, w]; n.pv = n.max * pv; n.av = av; n.ordre = att ? { t: 'attaque' } : null; n.tr = tr ? { k: tr[0], ph: tr[1], arret: !!tr[2], att: tr[3] } : null; n.plage = plage || null; const B = bord.map(i => this.bats.find(b => b.nid === i)).filter(Boolean); if (B.length !== n.bord.length) n.homs = null; n.bord = B; if (bq) { this.barquesDe_(n); n.passe = []; n.barq.forEach((q, i) => { const [a, b, e, f, g, M] = bq[i]; q.recu = [a, b, e, f]; q.route = g ? [1] : []; const T = M && this.bats.find(t => t.nid === M[0]), m = T ? { b: T, sens: M[3], ph: 'revient', L: { length: M[2] } } : null; if (q.mis?.b !== m?.b) { q.homs = null; n.homs = null; } q.mis = m; q.rang = M ? M[1] : 0; if (m) n.passe.push(m); }); } } for (const n of [...this.flotte]) if (!vus.has(n)) this.oterNef_(n); },
  suivreNefs_(dt) { const k = 1 - Math.exp(-dt * 5); for (const n of this.flotte) { const q = n.recu; n.t += dt; if (!q) continue; q[0] += S(q[3]) * q[5] * dt; q[1] += C(q[3]) * q[5] * dt; if (Math.hypot(q[0] - n.x, q[1] - n.z) > 30) { n.x = q[0]; n.z = q[1]; n.cap = q[3]; } n.x += (q[0] - n.x) * k; n.z += (q[1] - n.z) * k; n.y += (q[2] - n.y) * k; n.cap = tour(n.cap + tour(q[3] - n.cap) * k); n.tang += (q[4] - n.tang) * k; n.v = q[5]; n.w = q[6]; n.che += n.v * dt; n.flot = n.etat === 'chantier' && n.k !== 'geante' ? 0 : 1; for (const b of n.barq || []) { const p = b.recu; if (!p) continue; p[0] += S(p[2]) * p[3] * dt; p[1] += C(p[2]) * p[3] * dt; b.x += (p[0] - b.x) * k; b.z += (p[1] - b.z) * k; b.cap = tour(b.cap + tour(p[2] - b.cap) * k); b.v = p[3]; b.che += b.v * dt; } } },
};
const ETATS = ['chantier', 'lancement', 'mer', 'aborde', 'echouage', 'echoue', 'recule', 'coule'];
