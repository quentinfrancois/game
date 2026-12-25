// La cité : maisons, métiers, eau, cultes et fêtes, beauté, incendies et disette. Bien bâtir vaut autant que bien se battre.
import * as THREE from '../lib/three.module.min.js';
import { sol, hauteur, cote, coursX, coursP, SOURCES, bloque } from './monde.js';
import { PLANS, matBati, matDore, matMontee, matSuie, maille } from './bati.js';
import { parure } from './modeles.js';
import { TYPES, chemin, pointLibre, graines } from './bataille.js';
import { BATIS } from './cite.js';
import { TRACES, surRoute } from './reseau.js';
import { Conduites, Fontaines, couler } from './conduites.js';

/* l'eau que boit chaque bâtiment ; à sec, il travaille dix fois moins vite */
export const BOIT = { maison: .5, ecole: 1, caserne: 1, archerie: .9, haras: 1.2, forge: 1.1, hospice: 1, ferme: 1.2, bergerie: 1, taverne: 1, jardin: .6, stade: .5, theatre: .4, tholos: .4, temple: .5 };
export const JARRE = 16, SEC = .1; // contenance d'une jarre, et ce qui reste de cadence quand elle est vide
const pres = (L, x, z, d) => L.some(s => [s.a, s.b].some(q => Math.hypot(q[0] - x, q[1] - z) < d)), auPas = (s, x, z) => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], t = Math.min(1, Math.max(0, ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - s.a[0] - dx * t, z - s.a[1] - dz * t); };
const paquets = (L, tol) => { const R_ = [], vus = new Set(); for (const s0 of L) { if (vus.has(s0)) continue; const K = [s0]; vus.add(s0); for (let i = 0; i < K.length; i++) for (const t of L) if (!vus.has(t) && [t.a, t.b].some(q => [K[i].a, K[i].b].some(u => Math.hypot(q[0] - u[0], q[1] - u[1]) < tol))) { vus.add(t); K.push(t); } R_.push(K); } return R_; };
const R = Math.random, borne = (v, a, b) => v < a ? a : v > b ? b : v, mel = (a, b, t) => a + (b - a) * t;

/* métiers appris à l'académie : la couleur de la tunique et le médaillon suivent la ressource */
export const METIERS = {
  nour: { nom: 'Nourricier', role: 'Champs, chasse et troupeaux', c: [.66, .44, .13] }, bois: { nom: 'Bûcheron', role: 'Abat et porte le bois', c: [.16, .27, .10] },
  pierre: { nom: 'Carrier', role: 'Taille le marbre et la pierre', c: [.50, .47, .42] }, eau: { nom: 'Porteur d’eau', role: 'Porte l’eau de la citerne aux bâtiments assoiffés', c: [.07, .26, .42] }, or: { nom: 'Mineur d’or', role: 'Extrait l’or de la montagne', c: [.74, .50, .08] },
};
Object.assign(BATIS, {
  maison: { nom: 'Pâté de maisons', cout: { bois: 50, pierre: 20 }, pv: 900, temps: 12, r: 6.6, h: 6, forme: [], role: 'Loge 6 habitants. Bâtis serré : les vides se remplissent de maisons, qui logent encore du monde', loge: 6, cat: 'cite' },
  agora: { nom: 'Agora', cout: { pierre: 170, bois: 120, or: 60 }, pv: 3400, temps: 40, r: 11, h: 7, forme: [], role: 'Fonde une nouvelle cité : 12 habitants, dépôt, marché', loge: 12, depot: 1, cat: 'cite' },
  avantposte: { nom: 'Avant-poste', cout: { bois: 90, pierre: 40 }, pv: 1700, temps: 18, r: 7.4, h: 6, forme: [], role: 'Un camp au loin : dépôt, archers de garde, et le don de la terre où il se dresse', loge: 4, depot: 1, tir: 4.2, cat: 'cite' },
  ecole: { nom: 'Académie', cout: { bois: 120, pierre: 70 }, pv: 1700, temps: 26, r: 8.2, h: 7, forme: [], role: 'Forme les villageois au métier de ton choix', cat: 'cite' },
  citerne: { nom: 'Citerne', cout: { pierre: 80, bois: 20 }, pv: 1800, temps: 16, r: 5.2, h: 6, forme: [], role: 'Le cœur de l’eau : le grand aqueduc la remplit, et elle sert toute la cité autour d’elle. Réserve de 250', cuve: 250, point: 1, cat: 'eau', pierre: 1 },
  captage: { nom: 'Prise d’eau', cout: { bois: 60, pierre: 30 }, pv: 1100, temps: 14, r: 4.4, h: 5, forme: [], role: 'À poser au bord de la rivière ou sur une source', debit: 1.5, cat: 'eau', point: 1 },
  dessalement: { nom: 'Alambics de Poséidon', cout: { bois: 130, pierre: 90, or: 60 }, pv: 1500, temps: 30, r: 6.6, h: 5, forme: [], role: 'Près du rivage : tire de l’eau douce de la mer', debit: 1.1, cat: 'eau', point: 1 },
  autel: { nom: 'Autel de Zeus', cout: { pierre: 90, or: 30 }, pv: 1500, temps: 18, r: 5.0, h: 5, forme: [], role: 'Culte : le peuple devient solidaire', culte: 1, beau: .8, cat: 'culte', pierre: 1 },
  tholos: { nom: 'Sanctuaire d’Athéna', cout: { pierre: 170, bois: 60, or: 60 }, pv: 2300, temps: 30, r: 6.6, h: 9, forme: [], role: 'Culte : solidarité et faveur des dieux', culte: 1, beau: 1.4, cat: 'culte' },
  theatre: { nom: 'Théâtre', cout: { pierre: 200, bois: 80, or: 60 }, pv: 2600, temps: 34, r: 12, h: 6, forme: [], role: 'Fête : on travaille plus vite, on s’entraide moins', fete: 1, beau: 1.6, cat: 'fete', pierre: 1 },
  stade: { nom: 'Stade', cout: { pierre: 130, bois: 110, or: 40 }, pv: 2200, temps: 28, r: 11.5, h: 5, forme: [], role: 'Fête : les jeux donnent du cœur à l’ouvrage', fete: 1, beau: 1.1, cat: 'fete', pierre: 1 },
  taverne: { nom: 'Maison de Dionysos', cout: { bois: 110, nour: 60, or: 20 }, pv: 1300, temps: 18, r: 6.6, h: 5, forme: [], role: 'Fête : vin, musique et bonne humeur', fete: 1, beau: .6, cat: 'fete' },
  statue: { nom: 'Statue d’or', cout: { pierre: 30, or: 130 }, pv: 900, temps: 14, r: 3.2, h: 7, forme: [], role: 'Un dieu veille sur la place', beau: 2.2, cat: 'beau', pierre: 1 },
  jardin: { nom: 'Jardin', cout: { bois: 40, nour: 30, or: 20 }, pv: 500, temps: 10, r: 5.6, h: 3, forme: [], role: 'Cyprès, lavande et bassin', beau: 1.5, cat: 'beau' },
  fontaine: { nom: 'Fontaine des nymphes', cout: { pierre: 70, or: 50 }, pv: 900, temps: 14, r: 4.0, h: 4, forme: [], role: 'Belle, et l’on y puise contre le feu', beau: 1.8, point: 1, cat: 'beau', pierre: 1 },
});
Object.assign(BATIS.ferme, { cat: 'vivres', role: 'Moissonné par deux villageois', places: 0 }); Object.assign(BATIS.bergerie, { cat: 'vivres', role: 'Ses moutons donnent 1 nourriture par seconde', revenu: 1, places: 0 }); Object.assign(BATIS.entrepot, { cat: 'vivres' });
for (const k of ['caserne', 'archerie', 'haras', 'forge', 'hospice']) BATIS[k].cat = 'armee'; Object.assign(BATIS.temple, { cat: 'culte', culte: 1, beau: 2.4, places: 0, role: 'Culte : les dieux répondent bien plus vite', pierre: 1 }); BATIS.tourGuet.cat = 'defense'; BATIS.donjon.loge = 24; BATIS.donjon.cuve = 200; BATIS.donjon.point = 1; BATIS.donjon.forme = [];
PLANS.maison_ = PLANS.maison;
// des cités de Troade, avec ce que raconte la légende
export const NOMS = [
  ['Camp des nefs', 'Les Achéens ont tiré mille nefs sur ce rivage et y ont vécu dix ans.'], ['Sigée', 'Sur ce cap, dit-on, Achille et Patrocle partagent le même tombeau.'], ['Chrysé', 'Ville du prêtre Chrysès : pour sa fille captive, Apollon envoya la peste aux Grecs.'], ['Lyrnessos', 'Achille y prit Briséis. Leur séparation causa sa grande colère.'], ['Dardanos', 'Fondée par Dardanos, fils de Zeus et ancêtre des rois de Troie.'], ['Ténédos', 'L’île derrière laquelle la flotte grecque se cacha, la nuit du cheval.'], ['Rhoitéion', 'Le tombeau d’Ajax y regarde encore la mer.'], ['Thèbes sous le Placos', 'La cité d’Andromaque, femme d’Hector.'],
];

const NOMS_T = [['Dardanos', 'Fondée par Dardanos, fils de Zeus et ancêtre des rois de Troie.'], ['Thymbra', 'Là se dressait le temple d’Apollon où, dit-on, Achille tomba.'], ['Thèbes sous le Placos', 'La cité d’Andromaque, femme d’Hector.'], ['Zéleia', 'La ville de Pandaros, l’archer qui rompit la trêve.'], ['Abydos', 'Au bord de l’Hellespont. Léandre, plus tard, y nagera chaque nuit vers Héro.'], ['Percote', 'Le devin Mérops y supplia ses fils de ne pas partir. Ils n’écoutèrent pas.']];

export const Polis = {
  fonderCites() { this.eau = [180, 140, 110][this.niv]; this.faim = 0; this.cites = [{ id: 0, bati: this.donjon, x: this.donjon.x, z: this.devant(16)[1], r: 86, nom: this.grec ? NOMS[0][0] : 'Faubourg de Troie', conte: this.grec ? NOMS[0][1] : 'Hors des murs vivent les potiers, les forgerons et les éleveurs. Homère nomme leur ville « Ilion aux beaux chevaux ».', note: .2, n: {} }]; this.recT = 0; this.brasiers = []; this.sols = []; this.embellir(0); this.irriguer(); this.recenser(); },
  citeDe(x, z) { let m = 1e9, r = null; for (const c of this.cites) { const d = Math.hypot(c.x - x, c.z - z); if (d < c.r && d < m) { m = d; r = c; } } return r; },
  nouvelleCite(b) { const n = this.cites.length, [nom, conte] = this.grec ? NOMS[Math.min(NOMS.length - 1, n)] : NOMS_T[Math.min(NOMS_T.length - 1, n - 1)], c = { id: n, bati: b, x: b.x, z: b.z, r: 44, nom, conte, note: .2, n: {} }; this.cites.push(c); graines.push([b.x, b.z + b.r + 4]); b.nom = 'Agora de ' + nom; this.dire('recit', [nom, conte]); this.irriguer(); this.recenser(); return c; },

  /* ----- habitants et logements ----- */
  get habitants() { let s = 0; for (const b of this.bats) if (b.camp && !b.decor) s += b.civ ? 1 : b.T.pop || 0; for (const b of this.batis) for (const f of b.file || []) s += f.type === 'villageois' ? 1 : TYPES[f.type]?.pop || 0; return s; },
  get logements() { let s = this.dons.armee || 0; for (const b of this.batis) if (b.camp && b.pret) s += BATIS[b.genre]?.loge || 0; return Math.min(170, s + this.logeTissu); },

  /* ----- l'eau ----- */
  // grand aqueduc : de la source à la citerne. Ensuite, des conduites enterrées nourrissent toute la cité : la citerne suffit.
  conduire(res, bat) {
    (this.cond ??= new Conduites(this.M, this.sc)).refaire(res.map(b => [b.x, b.z, b.r]), bat.filter(b => b.relie && b.pret && !b.mort && b.genre !== 'citerne').map(b => [b.x, b.z, b.r, 1])); this.fontainer();
  },
  fontainer() {
    this.fonV = (this.tisV || 0) + this.batis.length * 1000; const ok = b => b.camp && b.pret && !b.mort, dr = q => ({ x: q.x, z: q.z, ry: q.ry || 0, w: q.w, d: q.d }), res = this.batis.filter(b => ok(b) && b.genre === 'citerne'), M = [...this.batis.filter(b => ok(b) && b.genre === 'maison' && b.w).map(dr), ...(this.tissu || []).filter(q => q.k === 'i').map(dr)]; (this.fon ??= new Fontaines(this.M, this.sc)).refaire(M, this.batis.filter(b => ok(b) && (b.genre === 'fontaine' || b.genre === 'citerne')), res);
  },
  // la citerne sert toute la cité autour d'elle ; plus loin, une rue pavée fait suivre l'eau
  servir(res, bat) {
    const P = bat.filter(b => b.pret && !b.mort), file = []; for (const b of bat) b.relie = false; if (res.length) for (const b of P) if (res.some(q => Math.hypot(q.x - b.x, q.z - b.z) < 62) || this.M.servi?.(b.x, b.z, b.r)) { b.relie = true; file.push(b); } while (file.length) { const q = file.pop(); for (const b of P) if (!b.relie && Math.hypot(q.x - b.x, q.z - b.z) - q.r - b.r < 22) { b.relie = true; file.push(b); } } return P.filter(b => b.relie).length;
  },
  irriguer() {
    const ok = b => b.camp && b.pret && !b.mort, src = this.batis.filter(b => ok(b) && BATIS[b.genre]?.debit), res = this.batis.filter(b => ok(b) && b.genre === 'citerne'), G = this.batis.filter(b => b.genre === 'aqueduc' && ok(b)), avant = new Map(G.map(s => [s, !!s.eau])), n0 = this.nIrr;
    for (const s of G) s.eau = false; for (const c of this.cites || []) { c.debit = 0; c.src = []; } this.fuites = []; for (const q of src) q.sert = false; const vers = new Map();
    const bout = (K, tol, loin, fait) => { let m = -1, e = null; for (const s of K) for (const q of [s.a, s.b]) { if (K.filter(t => [t.a, t.b].some(u => Math.hypot(u[0] - q[0], u[1] - q[1]) < tol)).length > 1 && K.length > 1) continue; const d = loin(q); if (d > m) { m = d; e = q; } } if (e) this.fuites.push([e[0], e[1], fait]); }, sens = (K, dep) => { const T = new Set(K.map(s => s.trace)); for (const c of T) { const a = Math.min(...dep.map(q => Math.hypot(q.x - c.P[0][0], q.z - c.P[0][1]))), b = Math.min(...dep.map(q => Math.hypot(q.x - c.P.at(-1)[0], q.z - c.P.at(-1)[1]))); c.sens = a <= b ? 1 : -1; } };
    for (const K of paquets(G, 5)) {
      const S = src.filter(q => pres(K, q.x, q.z, q.r + 7)), D = res.filter(q => pres(K, q.x, q.z, q.r + 8)); if (S.length && D.length) { for (const s of K) s.eau = true; sens(K, S); for (const q of S) vers.set(q, [...new Set([...(vers.get(q) || []), ...D])]); continue; }
      const d2 = (L, q) => L.length ? Math.min(...L.map(b => Math.hypot(b.x - q[0], b.z - q[1]))) : 0; if (S.length || !D.length) bout(K, 5, q => S.length ? d2(S, q) : -d2(res.length ? res : [this.donjon], q) + 1e4, 'citerne'); if (D.length || !S.length) bout(K, 5, q => D.length ? d2(D, q) : -d2(src.length ? src : res.length ? res : [this.donjon], q) + (src.length ? 1e4 : 2e4 + 2 * d2(res.length ? res : [this.donjon], q)), 'source');
    }
    for (const q of src) { for (const b of res) if (Math.hypot(b.x - q.x, b.z - q.z) < b.r + q.r + 9) vers.set(q, [...(vers.get(q) || []), b]); const D = vers.get(q); if (!D) continue; q.sert = true; const L = [...new Set(D.map(b => this.citeDe(b.x, b.z) || this.cites?.[0]).filter(Boolean))]; for (const c of L) { c.debit += BATIS[q.genre].debit / L.length; c.src.push(q); } }
    this.M.abreuver?.(res.map(b => [b.x, b.z, b.r + 2.2]), this.eau > 0); const bat = this.batis.filter(b => BOIT[b.genre] && b.camp); this.nRel = this.servir(res, bat); this.conduire(res, bat);
    const neufs = new Set(); for (const [s, a] of avant) if (a !== !!s.eau) { s.trace.sale = true; if (s.eau) neufs.add(s.trace); } for (const c of neufs) if (n0 !== undefined && (c.plein === undefined || !c.pas.some(s => avant.get(s)))) c.plein = 0; const n = this.cites?.filter(c => c.debit > 0).length || 0;
    if (n0 !== undefined && n > n0) { this.eauVueT = this.t + 9; this.dire('info', 'L’aqueduc est relié : la citerne sert toute la cité !'); this.son.jouer('pret'); this.son.jouer('plouf'); } else if (n0 !== undefined && n < n0) this.dire('alerte', 'L’eau n’arrive plus : le grand aqueduc est coupé !'); this.nIrr = n;
  },
  coulerCite(dt) { couler(dt, this.eau > 0 && this.batis.some(b => b.camp && b.pret && !b.mort && b.genre === 'citerne'), this.eauVue || this.t < (this.eauVueT || 0), this.cond); if ((this.fonT = (this.fonT || 0) - dt) < 0) { this.fonT = 2.5; if (this.fonV !== (this.tisV || 0) + this.batis.length * 1000) this.fontainer(); } },
  // ce que boit un bâtiment, et son état : 1 plein, 0 à sec
  soif(b) { return b.camp && b.pret && !b.mort && !b.trace ? BOIT[b.genre] || 0 : 0; },
  aSec(b) { return BATIS[b.genre]?.cuve ? this.eau <= 0 : this.soif(b) > 0 && (b.jarre ?? 1) <= 0; },
  boire(dt) {
    let bes = 0, ns = 0; for (const b of this.batis) { const k = this.soif(b); if (!k) continue; b.jarre ??= 1; const v = k * (b.file?.length ? .0085 : .0036); bes += k * .0036 * JARRE * (b.file?.length ? 1.6 : 1); b.jarre = Math.max(0, b.jarre - v * dt); if (b.relie && this.eau > 0) { const n = Math.min(1 - b.jarre, dt * .16); b.jarre += n; this.eau = Math.max(0, this.eau - n * JARRE); }
      if (b.jarre <= 0) { ns++; if (!b.secT) { b.secT = 1; if (!this.alSec || this.t - this.alSec > 26) { this.alSec = this.t; this.dire('alerte', b.nom + ' n’a plus d’eau : le travail y est dix fois plus lent.'); this.dire('ping', [b.x, b.z]); } } } else if (b.jarre > .2) b.secT = 0; } this.besoinEau = bes; this.nSec = ns;
  },
  // la prochaine tournée d'un porteur : de la citerne au plus assoiffé ; sinon, remplir la citerne
  tournee(b) {
    const P = new Map(); for (const q of this.bats) if (q.civ && q !== b && q.tache?.m) P.set(q.tache.m.vers, (P.get(q.tache.m.vers) || 0) + 1); let m = 0, c = null; for (const q of this.batis) { const k = this.soif(q); if (!k || q.relie) continue; const v = 1 - (q.jarre ?? 1) - (P.get(q) || 0) * .95; if (v < .34) continue; const s = v + (q.file?.length ? .3 : 0) + k * .1 - Math.hypot(q.x - b.x, q.z - b.z) * .0022; if (s > m) { m = s; c = q; } }
    const cuve = (x, z) => { let d = 1e9, r = null; for (const q of this.batis) if (q.camp && q.pret && !q.mort && BATIS[q.genre]?.cuve) { const l = Math.hypot(q.x - x, q.z - z) - q.r; if (l < d) { d = l; r = q; } } return r; }; if (c) { const q = this.eau >= 10 && cuve(c.x, c.z); return q ? { de: q, res: 1, vers: c } : { de: this.puits(c.x, c.z), vers: c }; }
    if (this.eau < this.cuve * .97 && (this.debitEau < this.besoinEau * 1.1 || this.eau < this.cuve * .6)) { const q = cuve(b.x, b.z); if (q) return { de: this.puits(q.x, q.z), vers: q, cit: 1 }; } return null;
  },
  porteur(b, a, dt, t, joindre, neuf, face) {
    let m = t.m; if (!m || m.vers.mort || m.res && m.de.mort) { b.attE = (b.attE || 0) - dt; if (b.attE > 0) return; m = t.m = this.tournee(b); neuf(); b.route = []; b.tps = 0; if (!m) { b.attE = 1.6; return; } b.phase = a.charge > 0 && a.quoi === 'eau' ? 'porte' : 'va'; if (b.phase === 'va') a.charge = 0; }
    if (b.phase !== 'porte') { const d = m.de, ok = joindre(d.x, d.z, d.genre === 'donjon' ? 11.6 : (d.r || 2.5) + 1, 2.8); if (ok === 'non') { t.m = null; return; } if (!ok) { b.phase = 'va'; b.tps = 0; return; } b.phase = 'travaille'; face(d.x, d.z, 'vSeau'); b.tps = (b.tps || 0) + dt; if (R() < dt * 5) this.fx.goutte(a.x + Math.sin(a.cap) * .9, 0, a.z + Math.cos(a.cap) * .9, 0, 0); if (b.tps < 1.8) return; if (m.res) { if (this.eau < 4) { t.m = null; return; } this.eau = Math.max(0, this.eau - JARRE); } a.charge = JARRE; a.quoi = 'eau'; b.phase = 'porte'; b.tps = 0; this.son.jouer('depose', a.x, a.z); neuf(); return; }
    const d = m.vers, ok = joindre(d.x, d.z, d.genre === 'donjon' ? 11.6 : d.r + 1, 3); if (ok === 'non') { t.m = null; return; } if (!ok) { b.tps = 0; return; } face(d.x, d.z, 'vJette'); b.tps = (b.tps || 0) + dt; if (b.tps < .9) return; const n = Math.round(JARRE * (b.spec === 'eau' ? 1.25 : 1)); if (m.cit) this.eau = Math.min(this.cuve, this.eau + n); else { d.jarre = Math.min(1, (d.jarre || 0) + n / JARRE); d.secT = 0; } this.dire('gain', { x: a.x, y: a.y + 2.9, z: a.z, n, q: 'eau' }); this.fx.gerbe(a.x + Math.sin(a.cap), a.z + Math.cos(a.cap), .4); this.son.jouer('depose', a.x, a.z); a.charge = 0; t.m = null; b.tps = 0; b.phase = 'va'; neuf();
  },
  get cuve() { let s = 0; for (const b of this.batis) if (b.camp && b.pret) s += BATIS[b.genre]?.cuve || 0; return s; },

  /* ----- la note de la cité ----- */
  recenser() {
    const V = this.bats.filter(b => b.civ), A = this.bats.filter(b => b.camp && !b.civ); for (const c of this.cites) c.B = []; for (const b of this.batis) { b.cite = null; if (!b.camp || b.trace || b.genre === 'cheval') continue; const c = this.citeDe(b.x, b.z); b.cite = c; if (c) c.B.push(b); }
    // la cité s'étend de proche en proche : ce qui touche ses faubourgs en fait partie
    { const H = this.batis.filter(b => !b.cite && b.camp && !b.trace && !b.mort && !['cheval', 'captage', 'dessalement', 'avantposte'].includes(b.genre)), F = this.cites.flatMap(c => c.B); while (H.length && F.length) { const q = F.pop(); for (let i = H.length - 1; i >= 0; i--) { const b = H[i]; if (Math.hypot(b.x - q.x, b.z - q.z) - b.r - q.r < 22) { H.splice(i, 1); b.cite = q.cite; q.cite.B.push(b); F.push(b); } } } }
    let culte = 0, fete = 0; for (const c of this.cites) {
      const B = c.B.filter(b => b.pret), M = B.filter(b => !b.tourDe); let beau = 0, or = 0; c.culte = c.fete = 0; for (const b of B) { const D = BATIS[b.genre] || {}; beau += D.beau || 0; if (b.arme === 'apparat') beau += 2.4; if (b.orne) { beau += 1.5; or++; } c.culte += D.culte || 0; c.fete += D.fete || 0; } culte += c.culte; fete += c.fete;
      const O = M.filter(b => b.genre !== 'donjon' && b.genre !== 'statue' && b.genre !== 'jardin' && b.genre !== 'fontaine'); c.ornes = O.filter(b => b.orne).length; c.aOrner = O.length; c.or = O.length >= 5 && c.ornes === O.length; const vil = V.filter(b => this.citeDe(b.x, b.z) === c).length, W = M.filter(b => BOIT[b.genre]); c.nW = W.length; c.nR = W.filter(b => b.relie).length; c.nS = W.filter(b => (b.jarre ?? 1) <= .02).length;
      c.n.beaute = borne(beau / (3 + M.length * .62), 0, 1); c.n.eau = W.length ? borne((c.debit > 0 ? .30 : 0) + .45 * c.nR / W.length + .25 * (1 - c.nS / W.length), 0, 1) : c.debit > 0 ? 1 : 0; const R_ = M.filter(b => b.genre !== 'statue' && b.genre !== 'jardin' && b.genre !== 'fontaine'), desservis = R_.filter(b => { for (let k = 0; k < 16; k++) for (const q of [b.r, b.r + 3]) if (this.M.dalle(b.x + Math.cos(k * .3927) * q, b.z + Math.sin(k * .3927) * q)) return true; return false; }).length; c.serre = borne((this.tissu || []).filter(q => q.c === c.id && q.k === 'i').length / Math.max(4, R_.length * 1.1), 0, 1); c.n.routes = R_.length ? .5 * desservis / R_.length + .5 * c.serre : 0;
      let f = 0; for (const b of A) f += (b.T.hero ? 4 : b.T.pop || 2) * b.membres.length / b.N; for (const b of B) if (b.tourDe) f += 1.2; c.n.armee = borne(f / (10 + vil * .7), 0, 1); c.vise = (c.n.beaute + c.n.eau + c.n.routes + c.n.armee) / 4 * (.52 + .48 * borne((M.length - 2) / 20, 0, 1)); c.note += (c.vise - c.note) * .5; c.habitants = vil;
    }
    this.culte = culte; this.fete = fete; const d = culte - fete; this.solidaire = d > 0 ? 1 : d < 0 ? .5 : culte ? .85 : .75; this.ardeur = 1 + .10 * Math.min(4, fete) - .05 * Math.min(4, culte); this.debitEau = this.cites.reduce((s, c) => s + (c.debit || 0), 0);
  },
  // rendement d'un villageois : métier, note de la cité, ardeur, soif
  rendement(b, q) { const c = this.citeDe(b.x, b.z) || this.cites[0]; return .70 * (b.spec === q ? 1.5 : 1) * (.82 + .5 * c.note) * this.ardeur * (1 - .5 * (c.nS || 0) / Math.max(1, c.nW || 1)) * (c.or ? 1.3 : 1); },
  // cadence des ateliers : à sec, dix fois moins vite
  cadence(b) { const sec = this.aSec(b) ? SEC : 1; const c = b.cite || this.cites[0]; return sec * (.85 + .4 * c.note) * (c.or ? 1.3 : 1); },

  // une façade regarde toujours la rue ou la place, une prise d'eau regarde le courant
  orienter(genre, x, z) { if (genre === 'captage') { const s = SOURCES.find(q => Math.hypot(q[0] - x, q[1] - z) < 10); return s ? Math.atan2(s[0] - x, s[1] - z) : coursX(z) > x ? Math.PI / 2 : -Math.PI / 2; } if (genre === 'dessalement') return Math.PI; let m = 15, r = null; for (let k = 0; k < 24; k++) for (let d = 4; d < m; d += 1.5) { const a = k * .2618; if (surRoute(x + Math.sin(a) * d, z + Math.cos(a) * d)) { m = d; r = a; break; } } if (r === null) { const c = this.citeDe(x, z) || this.cites[0]; r = Math.atan2(c.x - x, c.z - z); } return Math.round(r / (Math.PI / 2)) * Math.PI / 2; },
  /* ----- parer d'or un bâtiment ----- */
  prixOr(b) { const D = BATIS[b.genre] || {}; return { or: Math.round((40 + (D.r || 8) * 13) / 10) * 10 }; },
  ornable(b) { return b.pret && !b.orne && !b.tourDe && !b.trace && b.genre !== 'cheval' && b.genre !== 'statue' && b.genre !== 'jardin' && b.genre !== 'fontaine'; },
  orner(b, gratuit) { if (!this.ornable(b)) return false; if (!gratuit) { const p = this.prixOr(b); if (this.manque(p)) return false; this.payer(p); } b.orne = true; const M_ = gratuit ? matDore : matMontee(); b.mesh.material = M_; const m = b.parure = new THREE.Mesh(parure(b.genre, b.genre === 'donjon' ? 14.6 : b.r, b.h, b.mesh.geometry, b.w, b.d).geo(), M_); if (!gratuit) (this.montees ??= []).push({ b, m: M_, y: b.y - .6, h: b.h + 4.5, t: 0 }); m.castShadow = m.receiveShadow = true; m.position.set(b.x, b.y + .02, b.z); m.rotation.y = b.mesh.rotation.y; this.sc.add(m); this.M.fixer(m); if (!gratuit) { this.fx.onde(b.x, b.z, b.r + 3, [1, .80, .32], 1.6); for (let i = 0; i < 26; i++) this.fx.soin(b.x + (R() - .5) * b.r * 2, b.y + 1 + R() * b.h, b.z + (R() - .5) * b.r * 2); this.son.jouer('pieces', b.x, b.z); this.son.jouer('pret', b.x, b.z); } this.recenser(); if (!gratuit && b.cite?.or && !b.cite.fete_) { b.cite.fete_ = 1; this.dire('recit', [b.cite.nom, 'Pas une demeure qui ne brille : la cité entière est d’or. Le peuple travaille avec fierté, tout va bien plus vite.']); this.son.jouer('hourra'); } return true; },

  // un chantier oublié depuis un moment : le villageois le plus proche s'y remet de lui-même
  reprendre(dt) { if ((this.repT = (this.repT ?? 5) - dt) > 0) return; this.repT = 3; if (this.auFeu) return; const pris = new Set(); for (const v of this.bats) if (v.civ && v.tache?.k === 'batir') { pris.add(v.tache.bati); if (v.tache.bati?.trace) pris.add(v.tache.bati.trace); } for (const b of this.batis) { if (!b.camp || b.pret || b.mort || pris.has(b) || b.trace && b.trace.pas && pris.has(b.trace)) { b.oubli = 0; continue; } b.oubli = (b.oubli || 0) + 3; if (b.oubli < 15) continue; let m = 1e9, w = null; for (const v of this.bats) if (v.civ && !v.mort && !v.cache && (!v.tache || v.tache.k === 'recolte') && v.ordre !== 'aller') { const [x, z] = v.centre(), d = Math.hypot(x - b.x, z - b.z) + (v.tache ? 30 : 0); if (d < m) { m = d; w = v; } } if (w) { b.oubli = 0; w.ordre = 'garder'; this.batir(w, b); } return; } },
  // l'or monte lentement du sol au faîte, une pluie d'étincelles avec lui
  dorer(dt) { for (let i = (this.montees?.length || 0) - 1; i >= 0; i--) { const q = this.montees[i], b = q.b; q.t += dt / 2.8; const y = q.m.u.value = q.y + q.h * q.t * (1.4 - .4 * q.t); if (q.t >= 1 || b.mort) { this.montees.splice(i, 1); if (b.mesh.material === q.m) b.mesh.material = matDore; if (b.parure) b.parure.material = matDore; q.m.dispose(); continue; } for (let k = 0; k < 3; k++) { const a = R() * 6.283, r = b.r * (.4 + .6 * R()); this.fx.un?.(b.x + Math.sin(a) * r, y + R() * .5, b.z + Math.cos(a) * r, (R() - .5) * .8, .8 + R() * 1.4, (R() - .5) * .8, .9 + R() * .6, -1.1, .10, .02, 1, .80, .34, .95); } } },
  /* ----- le temps qui passe ----- */
  majCite(dt) {
    this.recT -= dt; if (this.recT <= 0) { this.recT = 1; this.recenser(); if (this.cuveSale) { this.cuveSale = false; this.irriguer(); } }
    this.dorer(dt); this.reprendre(dt); const cu = this.cuve; this.eau = borne(this.eau + Math.min(this.debitEau, 9) * dt, 0, cu); this.boire(dt); this.coulerCite(dt); if (this.eau <= 0 && !this.sec) { this.sec = true; this.eauSale = true; this.dire('alerte', 'La citerne est vide ! Relie-la à une source par un grand aqueduc.'); this.son.jouer('non'); } else if (this.eau > 12 && this.sec) { this.sec = false; this.eauSale = true; }
    // la table commune
    const faim = this.habitants * .0135; this.nour = Math.max(0, this.nour - faim * dt); if (this.nour <= 0) { this.faim += dt; if (!this.disette) { this.disette = true; this.dire('alerte', 'Plus rien à manger ! Sans récolte, les tiens vont mourir un à un.'); this.son.jouer('tambour'); this.faimT = 18; } this.faimT -= dt; if (this.faimT <= 0) { this.faimT = 7; const L = this.bats.filter(b => b.camp && !b.cache && !b.T.hero && !b.haut && (!b.civ || this.nbVil() > 4)), b = L[R() * L.length | 0], a = b?.membres[R() * b.membres.length | 0]; if (a && a.etat === 'vif') { this.tuer(a, 0, 0); this.dire('info', b.civ ? 'Un villageois est mort de faim.' : b.T.nom + ' : un homme est mort de faim.'); } } } else if (this.nour > 15) { this.disette = false; this.faim = 0; }
    for (const p of this.fuites || []) if (p[2] === 'citerne' && this.batis.some(b => BATIS[b.genre]?.debit && b.pret) && R() < dt * 3) { const y = sol(p[0], p[1]) + 1.8; this.fx.goutte?.(p[0], 0, p[1], (R() - .5) * 3, (R() - .5) * 3); this.fx.un?.(p[0], y, p[1], (R() - .5) * 2, .5, (R() - .5) * 2, .9, -7, .16, .30, .55, .75, .85, .8); }
    for (const b of this.batis) if (b.roue) b.roue.rotation.x -= dt * (b.sert ? .9 : .35); this.incendies_(dt);
  },

  /* ----- le feu ----- */
  brulable(b) { return b.camp && !b.mort && b.pret && !BATIS[b.genre]?.pierre && !['aqueduc', 'route', 'place', 'rempart', 'captage', 'porte'].includes(b.genre) && !(b.tourDe && b.tourDe.type === 'rempart'); },
  allumer(b, q = .12) { if (!this.brulable(b)) return; if (!(b.feu > 0)) { b.feu = .01; if (!this.auFeu) { this.auFeu = true; this.dire('alerte', 'Au feu ! ' + b.nom + ' brûle : appelle les seaux.'); this.dire('ping', [b.x, b.z]); this.son.jouer('tambour'); } } b.feu = Math.min(1, b.feu + q); },
  allumerSol(x, z, r, T) { this.sols.push({ x, z, r, T, t: 0 }); for (const b of this.batis) if (b.camp && Math.hypot(b.x - x, b.z - z) < r + b.r * .7) this.allumer(b, .22); },
  incendies_(dt) {
    this.sols = this.sols.filter(s => { s.t += dt; if (R() < dt * 22) { const a = R() * 6.28, q = Math.sqrt(R()) * s.r, x = s.x + Math.cos(a) * q, z = s.z + Math.sin(a) * q; this.fx.incendie(x, hauteur(x, z), z, .5); } s.k = (s.k || 0) - dt; if (s.k <= 0) { s.k = .5; this.autour(s.x, s.z, s.r, a => this.blesser(a, 9, null, 0, 0)); } return s.t < s.T; });
    const L = this.batis.filter(b => b.feu > 0); let ch = L.length !== this.brasiers.length; for (const b of L) {
      if (b.mort) continue; if (b.feu > .45 && !b.suie && b.mesh) { b.suie = true; b.mesh.material = matSuie; } b.feu = Math.min(1, b.feu + dt * (.022 + .02 * b.feu)); b.pv -= b.max * b.feu * .0085 * dt; b.touche = this.t; const n = 10 + 34 * b.feu; if (R() < dt * n) { const a = R() * 6.28, q = (.55 + .35 * R()) * b.r; this.fx.incendie(b.x + Math.cos(a) * q, (b.mesh?.position.y ?? sol(b.x, b.z)) + (.25 + .75 * R()) * Math.min(b.h || 4, 9), b.z + Math.sin(a) * q, .55 + .75 * b.feu); } if (R() < dt * .8) this.son.jouer('feu', b.x, b.z);
      b.prop = (b.prop ?? 5) - dt; if (b.prop <= 0) { b.prop = 4.5; if (b.feu > .4) for (const q of this.batis) if (q !== b && !(q.feu > 0) && this.brulable(q) && Math.hypot(q.x - b.x, q.z - b.z) < q.r + b.r + 4.5 && R() < b.feu * .24) { this.allumer(q, .08); this.dire('info', 'Le feu gagne : ' + q.nom.toLowerCase() + '.'); } } if (b.pv <= 0) { b.feu = 0; this.detruire(b); } }
    if (ch) this.brasiers = L; this.suieT = (this.suieT || 0) - dt; if (this.suieT <= 0) { this.suieT = 2; for (const b of this.batis) if (b.suie && !(b.feu > 0) && b.pv > b.max * .97) { b.suie = false; if (b.mesh) b.mesh.material = b.orne ? matDore : matBati; } } if (!L.length && this.auFeu) { this.auFeu = false; if (this.seaux) this.leverSeaux(false, true); } if (this.seaux) this.chaine(dt, L);
  },
  // le bouton « Incendie » : les solidaires font la chaîne, les autres s'enfuient
  leverSeaux(v, fini) {
    if (v === !!this.seaux) return; this.seaux = v; const V = this.bats.filter(b => b.civ && !b.mort);
    if (!v) { for (const b of V) if (b.tache?.k === 'seau' || b.tache?.k === 'fuit') { b.tache = b.avSeau || null; b.avSeau = null; b.phase = 'va'; b.route = []; if (!b.tache) this.auto(b); } if (fini) { this.dire('info', 'L’incendie est éteint. Le travail reprend.'); this.son.jouer('hourra'); } return; }
    const L = this.batis.filter(b => b.feu > 0), c = L[0] || this.donjon, D = V.filter(b => Math.hypot(b.x - c.x, b.z - c.z) < 95).sort((p, q) => Math.hypot(p.x - c.x, p.z - c.z) - Math.hypot(q.x - c.x, q.z - c.z)), n = Math.max(2, Math.round(D.length * this.solidaire)); D.forEach((b, i) => { b.avSeau = b.tache?.k === 'recolte' || b.tache?.k === 'batir' ? b.tache : b.avSeau; b.route = []; b.but_ = null; b.tache = { k: (i * 7 + 3) % D.length < n || D.length < 3 ? 'seau' : 'fuit' }; const a = b.membres[0]; if (a) a.arme = 0; }); const f = D.filter(b => b.tache.k === 'fuit').length; this.dire('info', f ? `${D.length - f} villageois prennent les seaux, ${f} s’enfuient.` : 'Tous prennent les seaux !'); this.son.jouer('cor'); this.chT = 0;
  },
  chaine(dt, L) {
    if (!L.length) return; this.chT -= dt; const V = this.bats.filter(b => b.civ && b.tache?.k === 'seau' && !(b.fuite > 0)); if (this.chT <= 0) { this.chT = 1.2; const f = L.reduce((m, b) => b.feu * (b.genre === 'donjon' ? 2 : 1) > m.feu ? b : m, L[0]); let p = null, m = 1e9; for (const b of this.batis) if (b.camp && b.pret && BATIS[b.genre]?.point) { const d = Math.hypot(b.x - f.x, b.z - f.z) - b.r; if (d < m) { m = d; p = b; } } this.maillons = null; if (p && V.length) { const an = Math.atan2(f.x - p.x, f.z - p.z), A = pointLibre(p.x + Math.sin(an) * (p.r + 1.6), p.z + Math.cos(an) * (p.r + 1.6)), Z = pointLibre(f.x - Math.sin(an) * (f.r + 1.4), f.z - Math.cos(an) * (f.r + 1.4)), P = [A, ...chemin(A[0], A[1], Z[0], Z[1])], cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const tot = cum.at(-1), n = V.length, at = d => { let i = 0; while (i < P.length - 2 && cum[i + 1] < d) i++; const t = borne((d - cum[i]) / ((cum[i + 1] - cum[i]) || 1), 0, 1); return [mel(P[i][0], P[i + 1]?.[0] ?? P[i][0], t), mel(P[i][1], P[i + 1]?.[1] ?? P[i][1], t)]; };
        const places = V.map((_, i) => at(n > 1 ? tot * i / (n - 1) : tot)), libres = [...V]; places.forEach((q, i) => { let k = 0, w = 1e9; libres.forEach((b, j) => { const d = Math.hypot(b.x - q[0], b.z - q[1]) - (b.tache.i === i ? 3 : 0); if (d < w) { w = d; k = j; } }); const b = libres.splice(k, 1)[0]; b.tache.i = i; b.tache.n = n; b.tache.p = q; b.tache.vers = i < n - 1 ? places[i + 1] : [f.x, f.z]; }); this.maillons = { f, p, tot, n }; } }
    if (!this.maillons) return; const pret = V.filter(b => b.tache.p && Math.hypot(b.membres[0].x - b.tache.p[0], b.membres[0].z - b.tache.p[1]) < 1.6).length, maille_ = borne(pret * 2.8 / Math.max(6, this.maillons.tot), .12, 1.4); if (pret > 1 && this.eau > 0) { this.eau = Math.max(0, this.eau - 1.1 * maille_ * dt); const f = this.maillons.f; { const k = dt * maille_ * (this.culte > this.fete ? 1.35 : 1); f.feu = Math.max(0, f.feu - .19 * k); for (const q of L) if (q !== f && q.feu > 0 && Math.hypot(q.x - f.x, q.z - f.z) < q.r + f.r + 12) q.feu = Math.max(.004, q.feu - .07 * k); } this.jet = (this.jet || 0) - dt; if (this.jet <= 0) { this.jet = 1.0 / Math.max(.4, maille_); const q = V.find(b => b.tache.i === this.maillons.n - 1)?.membres[0]; if (q) { for (let i = 0; i < 9; i++) this.fx.un?.(q.x, q.y + 1.5, q.z, (f.x - q.x) * .8 + (R() - .5) * 2, 3.5 + R() * 2, (f.z - q.z) * .8 + (R() - .5) * 2, .8, -9, .16, .30, .62, .80, .88, .85); this.son.jouer('depose', q.x, q.z); } } if (f.feu <= .005) { f.feu = 0; f.prop = 5; this.chT = 0; this.son.jouer('pret', f.x, f.z); } }
  },
  tenirSeau(b, a, t, joindre) { // un maillon de la chaîne
    if (!t.p) { a.geste = null; return; } if (joindre(t.p[0], t.p[1], 0, 1.1, t.p) === true || Math.hypot(a.x - t.p[0], a.z - t.p[1]) < 1.2) { a.versX = t.vers[0]; a.versZ = t.vers[1]; a.geste = t.i === 0 ? 'vSeau' : t.i === t.n - 1 ? 'vJette' : 'vPasse'; }
  },

  /* ----- l'académie ----- */
  formerMetier(b, spec) { const T = TYPES.villageois; if (!b.pret || this.bloqueMetier(b)) return false; this.payer(T.cout); b.file.push({ type: 'villageois', spec, t: 0 }); return true; },
  bloqueMetier(b) { return this.manque(TYPES.villageois.cout) || (this.habitants + 1 > this.logements ? 'Il manque des logements : bâtis des maisons, serrées' : '') || (b.file.length > 5 ? 'File pleine' : ''); },
  // où puiser à la main : la rive, une source ou une prise d'eau
  puits(x, z) { let m = 1e9, r = null; for (const s of SOURCES) { const d = Math.hypot(s[0] - x, s[1] - z); if (d < m) { m = d; r = { x: s[0], z: s[1], r: 2.4 }; } } for (const b of this.batis) if (b.camp && b.pret && BATIS[b.genre]?.debit) { const d = Math.hypot(b.x - x, b.z - z); if (d < m) { m = d; r = { x: b.x, z: b.z, r: b.r }; } } for (const s of [-1, 1]) for (const u of [-8, 0, 8]) { const w = coursX(z + u) + s * 13 * Math.sqrt(1 + coursP(z + u) ** 2), d = Math.hypot(u, w - x); if (d < m && !bloque(w, z + u)) { m = d; r = { x: w - s * 2.5, z: z + u, r: 2.5 }; } } return r; },
};
