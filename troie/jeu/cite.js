// Le camp : ouvriers, quatre ressources, constructions libres, forge, sanctuaire et cheval de bois.
import * as THREE from '../lib/three.module.min.js';
import { sol, hauteur, bloque, mur, obstacle, couvrir, FORT, TROIE, HUTTES, cote, MOULINS, PONT, PLANS, chantier, matBati, LX, LZ, lisse, mel } from './monde.js';
import { TYPES, chemin, pointLibre, majPassages } from './bataille.js';

export const BATIS = {
  ferme: { nom: 'Champ d’orge', cout: { bois: 70 }, pv: 1100, temps: 14, r: 9.6, forme: [], role: 'Moissonné par deux ouvriers, +3 places', places: 3, garde: 'nour' },
  bergerie: { nom: 'Bergerie', cout: { bois: 90, or: 30 }, pv: 1000, temps: 16, r: 7.4, forme: [], role: 'Ses moutons donnent 2 nourritures par seconde, +2 places', revenu: 2, places: 2 },
  entrepot: { nom: 'Réserve', cout: { bois: 80 }, pv: 1000, temps: 12, r: 5.4, forme: [], role: 'Dépôt à placer près du bois, de la pierre, de l’or ou du gibier', depot: 1 },
  caserne: { nom: 'Quartier des hoplites', cout: { bois: 140 }, pv: 2200, temps: 22, r: 6.6, forme: ['hoplite', 'myrmidon'], role: 'Forme les hoplites et les Myrmidons' },
  archerie: { nom: 'Camp des archers', cout: { bois: 150 }, pv: 1600, temps: 22, r: 6.4, forme: ['archer'], role: 'Forme les archers crétois' },
  haras: { nom: 'Écuries', cout: { bois: 180, nour: 60 }, pv: 1800, temps: 25, r: 7.4, forme: ['cavalier', 'char'], role: 'Forme les cavaliers et les chars de guerre' },
  forge: { nom: 'Forge d’Héphaïstos', cout: { bois: 120, pierre: 100 }, pv: 1900, temps: 24, r: 6.4, forme: [], role: 'Améliore les armes et les armures de toute l’armée' },
  hospice: { nom: 'Autel d’Asclépios', cout: { bois: 100, pierre: 120 }, pv: 1700, temps: 24, r: 7.2, forme: [], role: 'Soigne les blessés alentour et complète les armées' },
  temple: { nom: 'Grand temple', cout: { pierre: 260, bois: 120, or: 80 }, pv: 3200, temps: 42, r: 11, h: 11, forme: [], role: 'La faveur des dieux monte bien plus vite, +4 places', places: 4 },
  tourGuet: { nom: 'Tour de guet', cout: { pierre: 90, bois: 80 }, pv: 1900, temps: 22, r: 4, h: 15, forme: [], role: 'Tire sur les ennemis qui approchent', tir: 12 },
  cheval: { nom: 'Cheval de Troie', cout: { bois: 400, or: 150 }, pv: 4200, temps: 80, r: 7.2, h: 12, forme: [], role: 'La ruse d’Ulysse : le présent qui prendra la ville', unique: 1 },
  donjon: { nom: 'Pavillon d’Agamemnon', forme: ['villageois'], role: '', depot: 1 },
};
export const CONSTRUCTIBLES = ['ferme', 'bergerie', 'entrepot', 'caserne', 'archerie', 'haras', 'forge', 'hospice', 'temple', 'tourGuet', 'cheval'];
// la forge : deux degrés pour chaque métier d'armes
export const FORGE = {
  lames: { nom: 'Fers de lance', role: 'Lances et glaives : dégâts +22 %', cout: [{ or: 110, bois: 60 }, { or: 220, bois: 120 }] },
  cottes: { nom: 'Cuirasses de bronze', role: 'Soldats à pied : blessures -15 %', cout: [{ or: 90, pierre: 80 }, { or: 190, pierre: 160 }] },
  fleches: { nom: 'Pointes barbelées', role: 'Archers et tours : dégâts +22 %, plus longue portée', cout: [{ bois: 120, or: 50 }, { bois: 220, or: 120 }] },
  bardes: { nom: 'Harnais de bronze', role: 'Chevaux, chars et cavaliers : blessures -15 %', cout: [{ or: 120, nour: 90 }, { or: 240, nour: 180 }] },
};
export const RES = { nour: 'nourriture', bois: 'bois', pierre: 'pierre', or: 'or' };
const CHARGE = 15, MAX_VIL = 30, R = Math.random, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v;
// geste, durée d'un coup, instant du coup, récolte par coup, distance de travail
const METIER = {
  bois: { q: 'bois', g: 'vCouper', P: 1.15, im: .58, n: 6, r: 1.6, tol: 1.3, son: 'hache' }, or: { q: 'or', g: 'vMiner', P: 1.35, im: .60, n: 2.5, r: 5.6, tol: 1.6, son: 'pioche' }, pierre: { q: 'pierre', g: 'vMiner', P: 1.35, im: .60, n: 2.5, r: 4.9, tol: 1.5, son: 'pioche' },
  champ: { q: 'nour', g: 'vFaucher', P: 1.7, im: .52, n: 3, r: 0, tol: .7, son: 'faux' }, gibier: { q: 'nour', g: 'vDepecer', P: 1.3, im: .5, n: 3, r: 1.1, tol: .8, son: 'couteau' },
};
const local = (b, u, v) => [b.x + u * Math.cos(b.ry) + v * Math.sin(b.ry), b.z - u * Math.sin(b.ry) + v * Math.cos(b.ry)];

export const Cite = {
  /* ----- la bourse ----- */
  manque(c) { for (const k in c || {}) if (this[k] < c[k]) return 'Pas assez ' + (k === 'or' ? 'd’or' : 'de ' + RES[k]); return ''; },
  payer(c) { if (this.manque(c)) return false; for (const k in c || {}) this[k] -= c[k]; return true; },
  /* ----- où peut-on bâtir ? ----- */
  peutBatir(genre, x, z) {
    const D = BATIS[genre], r = D.r; if (genre === 'cheval') { if (this.acte < 2) return 'Ulysse n’a pas encore eu cette idée'; if (this.batis.some(b => b.genre === 'cheval')) return 'Un seul cheval suffit'; if (z < 60) return 'Bâtis-le plus près du camp'; } if (Math.abs(x) > 136 - r || z < -210) return 'Hors du territoire'; if (z > cote(x) - 10 - r * .4) return 'Trop près de la mer'; if (Math.hypot(x - TROIE.x, z - TROIE.z) < TROIE.r + 24 + r) return 'Trop près de Troie';
    for (const b of this.batis) if (Math.hypot(b.x - x, b.z - z) < (b.genre === 'donjon' ? 14 : b.genre === 'hutte' ? 16 : b.r) + r + 1.5) return b.camp ? 'Trop près d’un bâtiment' : 'Trop près de l’ennemi'; for (const [a, b] of MOULINS) if (Math.hypot(a - x, b - z) < 11 + r) return 'Trop près du sanctuaire'; for (const m of this.M.mines) if (Math.hypot(m.x - x, m.z - z) < 6 + r) return 'Trop près de la mine'; for (const m of this.M.carrieres) if (Math.hypot(m.x - x, m.z - z) < 5.5 + r) return 'Trop près de la carrière';
    if (Math.abs(x) < 6 + r && Math.abs(z - FORT.porte[1]) < 8 + r || Math.abs(Math.abs(x) - 53) < 7 + r && Math.abs(z - 139.5) < 6 + r) return 'Il faut laisser la porte libre'; if (Math.hypot(x - PONT.x, z - PONT.z) < 25 + r) return 'Il faut laisser le pont libre'; for (const ro of this.rondes || []) for (const e of ro.marches) if (Math.hypot(e.pied[0] - x, e.pied[1] - z) < 4 + r) return 'Il faut laisser l’escalier libre';
    let m = 99, M = -99; for (let k = 0; k < 16; k++) for (const q of [.5, 1]) { const h = sol(x + Math.cos(k / 16 * TAU) * r * q, z + Math.sin(k / 16 * TAU) * r * q); m = Math.min(m, h); M = Math.max(M, h); } if (m < .75) return 'Trop près de l’eau'; if (M - m > (r > 10 ? 6.5 : 4)) return 'Le terrain est trop en pente';
    const A = this.arbresSous(x, z, r + .6); if (A.length > (r > 10 ? 9 : 4)) return 'Trop d’arbres : coupe-les d’abord'; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j < r * r && bloque(x + i, z + j) && !A.some(a => Math.hypot(a.x - x - i, a.z - z - j) < 2)) return 'Un obstacle gêne'; return '';
  },
  arbresSous(x, z, r) { return this.M.arbres.filter(a => Math.abs(a.x - x) < r && Math.abs(a.z - z) < r && Math.hypot(a.x - x, a.z - z) < r); },
  construire(genre, x, z, ry, gratuit) {
    const D = BATIS[genre]; if (!gratuit && (this.manque(D.cout) || this.peutBatir(genre, x, z))) return null; if (!gratuit) this.payer(D.cout); for (const a of this.arbresSous(x, z, D.r + 1.5)) this.abattre(a, true);
    const y = this.M.preparer(x, z, D.r), m = new THREE.Mesh(this.geos[genre] ??= PLANS[genre]().geo(), matBati); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); m.rotation.y = ry;
    const b = { genre, nom: D.nom, camp: 1, x, z, r: D.r, pv: gratuit ? D.pv : D.pv * .12, max: D.pv, h: D.h || 7, mesh: m, y, avance: gratuit ? 1 : 0, pret: !!gratuit, file: [], ry, tir: 0, occ: [] }; if (genre === 'cheval') { m.material = this.M.matCheval; this.M.coupe.constant = y; } else if (!gratuit) m.scale.y = .02; if (!gratuit) { b.chantier = chantier(); b.chantier.position.set(x, y, z); b.chantier.rotation.y = ry; b.chantier.scale.setScalar(D.r / 5.4); b.chantier.scale.y = Math.min(2.2, D.r / 5.4); this.sc.add(b.chantier); }
    this.sc.add(m); this.batis.push(b); const o = (u, v, r) => { b.occ.push([x + u * Math.cos(ry) + v * Math.sin(ry), z - u * Math.sin(ry) + v * Math.cos(ry), r]); }; if (genre === 'temple') { for (const e of [-1, 0, 1]) o(0, e * 5.4 - 1, 5.6); } else if (genre === 'cheval') { for (const e of [-1, 0, 1]) o(0, e * 3.2 + .4, 2.9); } else if (genre === 'ferme') o(0, -6.2, 4.3); else if (genre === 'bergerie') o(0, -3.9, 3.9); else o(0, 0, D.r * .74); { const [u, v] = genre === 'ferme' ? local(b, 0, -6.2) : genre === 'bergerie' ? local(b, 0, -3.9) : [x, z]; b.couv = [[u, v]]; b.porte = [u, v, genre === 'ferme' ? 4.6 : genre === 'bergerie' ? 4.2 : D.r * .74]; couvrir(u, v, genre === 'ferme' || genre === 'bergerie' ? 3.6 : genre === 'cheval' ? 3 : D.r * .72, y + (genre === 'tourGuet' ? 13 : genre === 'temple' || genre === 'cheval' ? 9 : genre === 'hospice' ? 6 : 4.5)); } for (const q of b.occ) obstacle(...q, 1); majPassages(x, z, D.r + 4); for (const u of this.bats) for (const a of u.membres) if (!a.sur && bloque(a.x, a.z)) { const [p, q] = pointLibre(a.x, a.z); a.x = p; a.z = q; if (u.membres.length === 1) { u.x = p; u.z = q; } } if (gratuit) this.finirBati(b, true); return b;
  },
  finirBati(b, muet) { b.pret = true; b.avance = 1; b.mesh.scale.y = 1; if (b.genre === 'cheval') { b.mesh.material = matBati; } if (b.chantier) { this.sc.remove(b.chantier); b.chantier = null; } this.M.fixer(b.mesh); if (b.genre === 'ferme') this.M.peindreZone(...local(b, 0, 5.2), 9, { a: b.ry, l: 8.2, L: 3.9 }); if (b.genre === 'bergerie') this.mettreMoutons(b); if (b.genre === 'cheval') this.chevalPret(b); if (!muet) { this.son.jouer('pret', b.x, b.z); this.dire('info', b.nom + ' : construction terminée.'); } },
  former(b, type) { const T = TYPES[type]; if (!b.pret || this.bloqueFormer(b, type) || !this.payer(T.cout)) return false; b.file.push({ type, t: 0 }); return true; },
  bloqueFormer(b, type) { const T = TYPES[type]; return this.manque(T.cout) || (type === 'villageois' ? (this.nbVil() >= MAX_VIL ? 'Assez d’ouvriers' : '') : this.cmd + T.cmd > this.max ? 'Armée au complet : sème des champs d’orge' : '') || (b.file.length > 4 ? 'File pleine' : ''); },
  /* ----- la forge ----- */
  bloqueForge(b, k) { const n = this.am[k], D = FORGE[k]; if (this.batis.some(q => q.file?.some(f => f.am === k))) return 'En cours'; return n > 1 ? 'Au plus haut degré' : this.manque(D.cout[n]) || (b.file.length > 2 ? 'File pleine' : ''); },
  forger(b, k) { if (!b.pret || this.bloqueForge(b, k) || !this.payer(FORGE[k].cout[this.am[k]])) return false; b.file.push({ am: k, t: 0 }); return true; },
  nbVil() { let n = 0; for (const b of this.bats) if (b.civ) n++; for (const b of this.batis) for (const f of b.file || []) if (f.type === 'villageois') n++; return n; },

  /* ----- arbres et mines ----- */
  abattre(a, net) { const i = this.M.arbres.indexOf(a); if (i < 0) return; this.M.arbres.splice(i, 1); a.mort = true; a.dir = R() * TAU; a.vp = net ? .35 : .12; this.M.ombres.salir(a, 18); (this.chutes ??= []).push(a); obstacle(a.x, a.z, .9, -1); majPassages(a.x, a.z, 3); this.M.souche?.(a); },
  tomber(dt) { if (this.secoues) this.secoues = this.secoues.filter(a => { a.coup -= dt; a.pen = a.mort ? a.pen : Math.max(0, a.coup) * .045 * Math.sin(a.coup * 34); return a.coup > 0 && !a.mort; }); if (!this.chutes) return; this.chutes = this.chutes.filter(a => { a.vp += dt * 1.5 * Math.sin(Math.min(1.5, a.pen + .12)); a.pen += a.vp * dt; if (a.pen > 1.50) { if (!a.sol) { a.sol = 2.6; this.son.jouer('arbre', a.x, a.z); const c = Math.sin(a.dir), s = -Math.cos(a.dir); for (let i = 0; i < 12; i++) this.fx.poussiere(a.x + s * -i * .8 * a.ech, a.y + .3, a.z - c * -i * .8 * a.ech, 0, 0, 1.1); } a.pen = 1.50; a.vp = 0; a.sol -= dt; if (a.sol < 1) a.y -= dt * 1.3; if (a.sol <= 0) { const F = this.M.foret.liste; F.splice(F.indexOf(a), 1); return false; } } return true; }); },
  pris() { const P = new Map(); for (const b of this.bats) if (b.civ && b.tache?.src) P.set(b.tache.src, (P.get(b.tache.src) || 0) + 1); return P; },
  source(type, x, z, excl) { // la plus proche, sans s'entasser
    let m = 1e9, r = null; const plus = (L, ok) => { for (const q of L) if (q !== excl && ok(q)) { const d = Math.hypot(q.x - x, q.z - z); if (d < m) { m = d; r = q; } } return r; };
    if (type === 'or') return plus(this.M.mines, q => q.or > 0); if (type === 'pierre') return plus(this.M.carrieres, q => q.pierre > 0); const P = this.pris();
    if (type === 'champ' || type === 'nour') { plus(this.batis, q => q.genre === 'ferme' && q.pret && (P.get(q) || 0) < 2); if (type === 'champ' || r && m < 90) return r; m = 1e9; r = null; }
    if (type === 'gibier' || type === 'nour') { plus(this.betes, q => q.viande > 0 && q.etat === 'mort' && (P.get(q) || 0) < 3); if (r && m < 40) return r; m = 1e9; r = null; plus(this.betes, q => q.viande > 0 && (P.get(q) || 0) < 2 && q.ech > .75); return r && m < 95 ? r : null; }
    return plus(this.M.arbres, q => (P.get(q) || 0) < 2);
  },
  depot(x, z, q) { let m = 1e9, r = null; for (const b of this.batis) if (b.camp && b.pret && (BATIS[b.genre]?.depot || q && BATIS[b.genre]?.garde === q)) { const [u, v] = b.porte || [b.x, b.z], d = Math.hypot(u - x, v - z) - (b.porte ? b.porte[2] : b.r); if (d < m) { m = d; r = b; } } return r; },

  /* ----- ordres aux villageois ----- */
  recolter(b, type, src) { src ||= this.source(type, b.x, b.z); if (type === 'nour' && src) type = src.bete ? 'gibier' : 'champ'; b.tache = { k: 'recolte', type, src }; b.phase = 'va'; b.route = []; b.but_ = null; b.essai = 0; const a = b.membres[0]; if (a) a.arme = 0; if (a && a.charge > 0 && a.quoi !== METIER[type]?.q) b.phase = 'rentre'; },
  batir(b, c) { b.avant = b.tache?.k === 'recolte' ? b.tache : b.avant; b.tache = { k: 'batir', bati: c }; b.phase = 'va'; b.route = []; },
  // sans ordre, un villageois va là où l'on manque de bras
  auto(b) { const n = { nour: 0, bois: 0, or: 0, pierre: 0 }; let t = 1; for (const q of this.bats) if (q.civ && q !== b && q.tache?.k === 'recolte') { n[METIER[q.tache.type]?.q || 'bois']++; t++; } const V = { nour: .34, bois: .35, or: .18, pierre: .13 }, D = this.batis.filter(q => q.camp && q.pret && BATIS[q.genre]?.depot); for (const k of Object.keys(V).sort((p, q) => V[q] * t - n[q] - V[p] * t + n[p])) { let m = 1e9, r = null; for (const d of D) { const s = this.source(k, d.x, d.z); if (!s) continue; const l = Math.hypot(s.x - d.x, s.z - d.z) * 2.5 + Math.hypot(b.x - d.x, b.z - d.z) * .3; if (l < m) { m = l; r = s; } } if (r) return this.recolter(b, k, r); } },
  viser_(b, x, z, r) { // place de travail au bord d'un cercle, côté villageois
    const an = Math.atan2(b.x - x, b.z - z) + (b.dec ??= (R() - .5) * 1.5); return [x + Math.sin(an) * r, z + Math.cos(an) * r];
  },
  villageois(b, dt) {
    const a = b.membres[0]; if (!a || a.etat !== 'vif') return; const t = b.tache; a.geste = null; a.versX = null; b.fuite = Math.max(0, (b.fuite || 0) - dt);
    if (b.fuite > 0) { if (!b.route.length) { const d = this.depot(b.x, b.z); if (d && Math.hypot(d.x - b.x, d.z - b.z) > d.r + 4) b.route = chemin(b.x, b.z, ...this.viser_(b, d.x, d.z, d.r + 2.5)); } return; }
    if (b.ordre === 'aller') { if (!b.route.length) { b.ordre = 'garder'; } b.oisif = false; return; } if (!t) { b.oisif = true; return; } b.oisif = false;
    const joindre = (x, z, r, tol = 1.2, place) => { // vrai quand on est en place
      if (b.route.length) return false; const [px, pz] = b.but_ ??= place || this.viser_(b, x, z, r), d = Math.hypot(px - a.x, pz - a.z), dc = Math.hypot(x - a.x, z - a.z); if (place ? d < tol : dc < r + tol) { b.but_ = null; return true; }
      if (d > 6 || !b.essai) { b.route = chemin(b.x, b.z, px, pz); b.essai = 1; if (b.route.length) return false; } b.x += (px - b.x) * Math.min(1, dt * 3); b.z += (pz - b.z) * Math.min(1, dt * 3); b.bute = (b.bute || 0) + dt; if (b.bute > 3) { b.bute = 0; b.dec = (R() - .5) * 5; b.but_ = null; b.essai = 0; [b.x, b.z] = pointLibre(a.x, a.z); if ((b.rate = (b.rate || 0) + 1) > 3) { b.rate = 0; return 'non'; } } return false;
    }, neuf = () => { b.but_ = null; b.essai = 0; b.bute = 0; b.rate = 0; }, face = (x, z, g) => { a.versX = x; a.versZ = z; a.geste = g; };
    if (t.k === 'batir') {
      const c = t.bati, fini = c.mort || c.pret && c.pv >= c.max; if (fini) { neuf(); const n = this.batis.find(q => q.camp && !q.pret && q !== c && Math.hypot(q.x - b.x, q.z - b.z) < 45); if (n) { b.tache.bati = n; return; } b.tache = null; b.dec = undefined; if (!c.mort && c.genre === 'ferme' && this.source('champ', c.x, c.z) === c) return this.recolter(b, 'champ', c); if (!c.mort && c.genre === 'entrepot') { let m = 40, q = null; for (const [k, g] of [['or', 16], ['pierre', 16], ['gibier', 6], ['bois', 0]]) { const s = this.source(k, c.x, c.z); if (!s) continue; const l = Math.hypot(s.x - c.x, s.z - c.z) - g; if (l < m) { m = l; q = [k, s]; } } if (q) return this.recolter(b, ...q); } if (b.avant) { b.tache = b.avant; b.avant = null; b.phase = 'va'; } else this.auto(b); return; }
      const [ux, uz, ur] = c.porte || [c.x, c.z, c.r * .74], ok = joindre(ux, uz, ur + 1.5, 2.2); if (ok === true || ok === 'non' && Math.hypot(c.x - a.x, c.z - a.z) < c.r + 5) { face(ux, uz, 'vBatir'); (c.ouvriers ??= new Set()).add(b); b.tape = (b.tape || 0) - dt; if (b.tape <= 0) { b.tape = .55 + R() * .1; this.son.jouer('marteau', a.x, a.z); if (R() < .5) this.fx.copeaux(a.x + Math.sin(a.cap) * .8, a.y + 1.1, a.z + Math.cos(a.cap) * .8); } } return;
    }
    // récolte, chasse et moisson
    const X = METIER[t.type]; if (b.phase === 'rentre') { const d = this.depot(a.x, a.z, a.quoi); if (!d) return; if (d !== b.dep) { b.dep = d; neuf(); b.route = []; } const [ux, uz, ur] = d.porte || [d.x, d.z, 11.6], ok = joindre(ux, uz, ur + 1.4, 3.2); if (ok) { neuf(); const n = Math.round(a.charge); this[a.quoi] += n; this.dire('gain', { x: a.x, y: a.y + 2.9, z: a.z, n, q: a.quoi }); this.son.jouer(a.quoi === 'bois' ? 'depose' : a.quoi === 'or' ? 'pieces' : 'depose', a.x, a.z); a.charge = 0; b.phase = 'va'; b.dep = null; } return; }
    let s = t.src; const P = t.type, vide = s && (s.mort || P === 'or' && s.or <= 0 || P === 'pierre' && s.pierre <= 0 || P === 'gibier' && s.viande <= 0); if (!s || vide) { neuf(); a.arme = 0; const u = s ? s.x : a.x, w = s ? s.z : a.z; s = t.src = this.source(P, u, w, s); if (!s && a.charge > 0) { b.phase = 'rentre'; t.src = vide; return; } if (!s && (P === 'gibier' || P === 'champ')) { s = this.source('nour', u, w); if (s) return this.recolter(b, 'nour', s); } if (!s) { b.tache = null; this.dire('info', P === 'or' ? 'Les mines d’or sont épuisées.' : P === 'pierre' ? 'Les carrières sont épuisées.' : P === 'gibier' ? 'Plus de gibier alentour : sème un champ d’orge.' : 'Il n’y a plus rien à récolter ici.'); this.auto(b); return; } }
    if (P === 'gibier' && this.chasser(b, a, dt, t)) return; if (P === 'gibier') { if (!b.pres) { b.route = []; neuf(); b.pres = s; } else if (b.pres !== s) b.pres = null; }
    if ((P === 'or' || P === 'pierre') && s.r) b.dec ??= (R() - .5) * 2.6; if (P === 'champ' && !b.coin) b.coin = local(s, (R() - .5) * 13, 2.2 + R() * 5.6); const ok = joindre(s.x, s.z, X.r, X.tol, P === 'champ' ? b.coin : null); if (ok === 'non') { neuf(); b.coin = null; if (P !== 'champ') t.src = this.source(P, a.x + (R() - .5) * 20, a.z + (R() - .5) * 20, s); return; } if (!ok) { b.phase = 'va'; b.tps = 0; b.cp = -1; return; }
    b.phase = 'travaille'; if (P === 'champ') { b.sens ??= R() * TAU; face(a.x + Math.sin(b.sens) * 3, a.z + Math.cos(b.sens) * 3, X.g); } else face(s.x, s.z, X.g); a.quoi = X.q; b.tps = (b.tps || 0) + dt; const ph = b.tps / X.P; a.phGeste = X.g === 'vDepecer' ? undefined : ph % 1;
    if (Math.floor(ph - X.im) > (b.cp ?? -1)) { b.cp = Math.floor(ph - X.im); if (b.cp >= 0) { a.charge = (a.charge || 0) + X.n; this.son.jouer(X.son, a.x, a.z); const u = a.x + Math.sin(a.cap), w = a.z + Math.cos(a.cap); if (P === 'or' || P === 'pierre') { s[P] -= X.n; P === 'or' ? this.fx.eclat(u, a.y + 1.1, w) : this.fx.gravats(u, a.y + 1.1, w); } else if (P === 'champ') this.fx.epis(u, a.y + .5, w); else if (P === 'gibier') s.viande -= X.n; else { s.bois -= X.n; s.coup = .45; (this.secoues ??= []).includes(s) || this.secoues.push(s); s.dir = a.cap; this.fx.copeaux(u, a.y + 1.2, w); if (s.bois <= 0) { this.abattre(s); t.src = null; } } } }
    if (a.charge >= CHARGE * (P === 'bois' ? 1.6 : 1)) { b.phase = 'rentre'; b.tps = 0; b.cp = -1; b.coin = null; b.sens = undefined; b.pres = null; neuf(); b.dep = null; }
  },

  /* ----- chantiers, recrues, tours ----- */
  economie(dt) {
    this.tomber(dt);
    for (const b of this.batis) {
      if (b.camp && b.ouvriers) { const n = b.ouvriers.size; if (n) { const k = Math.pow(n, .8) * dt * (this.dons.batir || 1); if (!b.pret) { b.avance = Math.min(1, b.avance + k / BATIS[b.genre].temps); b.pv = Math.min(b.max, b.pv + b.max * .88 * k / BATIS[b.genre].temps); if (b.genre === 'cheval') this.M.coupe.constant = b.y + .4 + 12.2 * b.avance; else b.mesh.scale.y = .02 + .98 * lisse(b.avance, 0, 1); if (R() < dt * 6) this.fx.poussiere(b.x + (R() - .5) * b.r * 1.6, b.y, b.z + (R() - .5) * b.r * 1.6, 0, 0, 1); if (b.avance >= 1) this.finirBati(b); } else b.pv = Math.min(b.max, b.pv + 38 * k); b.ouvriers.clear(); } }
      if (b.genre === 'hospice' && b.pret) this.soigner(b, dt);
      if (b.file?.[0]?.am) { const f = b.file[0]; f.t += dt / (this.am[f.am] ? 38 : 24); if (R() < dt * 7) { const [u, w] = local(b, -3.1, 2.6); this.fx.braise(u, b.y + 1.5, w, .5); } if (R() < dt * 1.4) this.son.jouer('enclume', b.x, b.z); if (f.t >= 1) { b.file.shift(); this.am[f.am]++; this.son.jouer('pret', b.x, b.z); this.dire('info', FORGE[f.am].nom + (this.am[f.am] > 1 ? ', second degré' : '') + ' : toute l’armée en profite.'); } }
      else if (b.file?.length) { const f = b.file[0]; f.t += dt / TYPES[f.type].temps; if (f.t >= 1) { b.file.shift(); const ry = b.genre === 'donjon' ? Math.PI : b.ry, ux = Math.sin(ry), uz = Math.cos(ry), dd = (b.genre === 'donjon' ? 14 : b.r) + 3, n = this.creer(f.type, 1, b.x + ux * dd, b.z + uz * dd, ry); if (n.civ) { this.son.jouer('villageois', b.x, b.z); this.auto(n); } else { const k = this.sortie = ((this.sortie || 0) + 1) % 5; n.aller(b.x + ux * (dd + 9) + uz * (k - 2) * 6, b.z + uz * (dd + 9) - ux * (k - 2) * 6, ry); this.son.jouer(n.cav ? 'hennir' : 'pret', b.x, b.z); this.dire('info', n.T.nom + ' : prêts au combat.'); } } }
      const D = BATIS[b.genre]; if (b.camp && b.pret && D?.tir) { b.tir -= dt; if (b.tir <= 0) { let c = null, m = 40 * 40; for (const u of this.bats) if (!u.camp) for (const a of u.membres) { const d = (a.x - b.x) ** 2 + (a.z - b.z) ** 2; if (d < m && a.etat === 'vif') { m = d; c = a; } } b.tir = c ? .8 : .5; if (c) this.tirer(b.x, b.y + D.tir, b.z, c, 20, null); } }
    }
    for (const m of this.moulins) { let j = 0, e = 0; for (const b of this.bats) { if (b.civ || b.cache) continue; const [x, z] = b.centre(); if (Math.hypot(x - m.x, z - m.z) < 19) b.camp ? j++ : e++; } const s = j && !e ? 1 : e && !j ? -1 : 0; if (s) m.prise = borne(m.prise + s * dt / 6, -1, 1); if (m.prise >= 1 && !m.camp) { m.camp = 1; this.dire('moulin', m); this.dire('info', 'Sanctuaire libéré : ses offrandes te nourrissent, les dieux t’écoutent.'); this.son.jouer('pret', m.x, m.z); this.nour += 120; } if (m.prise <= -1 && m.camp) { m.camp = 0; this.dire('moulin', m); this.dire('alerte', 'Les Troyens ont repris un sanctuaire !'); } m.conteste = s && Math.abs(m.prise) < 1; }
    this.tirs -= dt; if (this.tirs <= 0) { this.tirs = .5; for (const [x, y, z] of this.M.tours) { let c = null, m = 42 * 42; for (const b of this.bats) if (!b.camp) for (const a of b.membres) { const d = (a.x - x) ** 2 + (a.z - z) ** 2; if (d < m && a.etat === 'vif') { m = d; c = a; } } if (c) this.tirer(x, y, z, c, 20, null); } }
  },
  // l'hospice : il referme les plaies, puis de nouvelles recrues rejoignent les bataillons incomplets
  soigner(b, dt) {
    b.soin = (b.soin || 0) - dt; if (b.soin > 0) return; b.soin = .5; for (const u of this.bats) { if (!u.camp || u.haut) continue; const [x, z] = u.centre(); if (Math.hypot(x - b.x, z - b.z) > 25) continue; for (const a of u.membres) if (a.pv < a.T.pv) { a.pv = Math.min(a.T.pv, a.pv + a.T.pv * .022); if (R() < .35) this.fx.soin(a.x, a.y + (u.cav ? 2 : 1.2), a.z); }
      if (u.civ || u.N < 2 || u.membres.length >= u.N || u.melee || u.ordre === 'aller') continue; const c = u.T.char ? 40 : u.cav ? 18 : 9; u.rec = (u.rec || 0) + .5; if (u.rec < (u.cav ? 5 : 3) || this.nour < c) continue; u.rec = 0; this.nour -= c; const a = u.agent(u.membres.length), [p, q] = pointLibre(...local(b, 0, 7.5)); a.x = p; a.z = q; a.y = hauteur(p, q); a.robe = R() * 5 | 0; if (u.T.char) { a.ax = p; a.az = q - 2.9; } u.membres.push(a); this.fx.soin(p, a.y + 1.4, q); this.son.jouer('villageois', p, q); } },
  // envoyer les blessés à l'hospice
  rapatrier(b) { const L = this.bats.filter(u => u.camp && !u.civ  && !u.haut && (u.pv < .97 || u.membres.length < u.N)); L.forEach((u, i) => { const [x, z] = local(b, ((i % 4) - 1.5) * 9, 13 + (i / 4 | 0) * 8); u.aller(x, z); }); return L.length; },
};
