// La cité : villageois, récolte du bois et de l'or, constructions libres.
import * as THREE from '../lib/three.module.min.js';
import { sol, hauteur, bloque, mur, obstacle, FORT, CENDRE, MOULINS, PONT, PLANS, chantier, matBati, LX, LZ, lisse, mel } from './monde.js';
import { TYPES, chemin, pointLibre, majPassages } from './bataille.js';

export const BATIS = {
  ferme: { nom: 'Ferme', or: 0, bois: 60, pv: 1100, temps: 15, r: 6, forme: [], role: '+2 or par seconde, +3 places', revenu: 2, places: 3 },
  entrepot: { nom: 'Entrepôt', or: 0, bois: 80, pv: 1000, temps: 12, r: 5.4, forme: [], role: 'Dépôt de bois et d’or, à placer près des arbres ou d’une mine', depot: 1 },
  caserne: { nom: 'Caserne', or: 0, bois: 140, pv: 2200, temps: 22, r: 6.6, forme: ['epee', 'lance'], role: 'Forme les gardes et les lanciers' },
  archerie: { nom: 'Archerie', or: 0, bois: 160, pv: 1600, temps: 22, r: 6.4, forme: ['arc'], role: 'Forme les archers' },
  haras: { nom: 'Haras', or: 0, bois: 200, pv: 1800, temps: 25, r: 7.4, forme: ['cavalier'], role: 'Forme les cavaliers' },
  tourGuet: { nom: 'Tour de guet', or: 100, bois: 90, pv: 1900, temps: 24, r: 4, h: 15, forme: [], role: 'Tire sur les ennemis qui approchent', tir: 12.5 },
  forteresse: { nom: 'Forteresse', or: 450, bois: 450, pv: 5600, temps: 75, r: 15.5, h: 22, forme: ['villageois', 'epee', 'lance', 'arc', 'cavalier'], role: 'Un vrai château : forme tout, stocke, tire et résiste, +8 places', depot: 1, places: 8, tir: 15 },
  donjon: { nom: 'Château de Hautgarde', forme: ['villageois'], role: '', depot: 1 },
};
export const CONSTRUCTIBLES = ['ferme', 'entrepot', 'caserne', 'archerie', 'haras', 'tourGuet', 'forteresse'];
const CHARGE = 12, MAX_VIL = 24, R = Math.random, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v;

export const Cite = {
  /* ----- où peut-on bâtir ? ----- */
  peutBatir(genre, x, z) {
    const D = BATIS[genre], r = D.r; if (Math.abs(x) > 136 - r || Math.abs(z) > 212 - r * .5) return 'Hors du territoire'; if (Math.hypot(x - CENDRE.x, z - CENDRE.z) < CENDRE.r + 22 + r) return 'Trop près de l’ennemi';
    for (const b of this.batis) if (Math.hypot(b.x - x, b.z - z) < (b.genre === 'donjon' ? 15 : b.r) + r + 1.5) return 'Trop près d’un bâtiment'; for (const [a, b] of MOULINS) if (Math.hypot(a - x, b - z) < 13 + r) return 'Trop près du moulin'; for (const m of this.M.mines) if (Math.hypot(m.x - x, m.z - z) < 6 + r) return 'Trop près de la mine';
    if (Math.abs(x) < 7 + r && Math.abs(z - FORT.porte[1]) < 9 + r || Math.abs(Math.abs(x) - 53) < 8 + r && Math.abs(z - 147) < 7 + r) return 'Il faut laisser la porte libre'; if (Math.hypot(x - PONT.x, z - PONT.z) < 25 + r) return 'Il faut laisser le pont libre';
    let m = 99, M = -99; for (let k = 0; k < 16; k++) for (const q of [.5, 1]) { const h = sol(x + Math.cos(k / 16 * TAU) * r * q, z + Math.sin(k / 16 * TAU) * r * q); m = Math.min(m, h); M = Math.max(M, h); } if (m < .75) return 'Trop près de l’eau'; if (M - m > (r > 10 ? 6.5 : 4)) return 'Le terrain est trop en pente';
    const A = this.arbresSous(x, z, r + .6); if (A.length > (r > 10 ? 9 : 4)) return 'Trop d’arbres : coupe-les d’abord'; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j < r * r && bloque(x + i, z + j) && !A.some(a => Math.hypot(a.x - x - i, a.z - z - j) < 2)) return 'Un obstacle gêne'; return '';
  },
  arbresSous(x, z, r) { return this.M.arbres.filter(a => Math.abs(a.x - x) < r && Math.abs(a.z - z) < r && Math.hypot(a.x - x, a.z - z) < r); },
  construire(genre, x, z, ry, gratuit) {
    const D = BATIS[genre]; if (!gratuit && (this.or < D.or || this.bois < D.bois || this.peutBatir(genre, x, z))) return null; if (!gratuit) { this.or -= D.or; this.bois -= D.bois; } for (const a of this.arbresSous(x, z, D.r + 1.5)) this.abattre(a, true);
    const y = this.M.preparer(x, z, D.r), m = new THREE.Mesh(this.geos[genre] ??= PLANS[genre]().geo(), matBati); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); m.rotation.y = ry;
    const b = { genre, nom: D.nom, camp: 1, x, z, r: D.r, pv: gratuit ? D.pv : D.pv * .12, max: D.pv, h: D.h || 7, mesh: m, y, avance: gratuit ? 1 : 0, pret: !!gratuit, file: [], ry, tir: 0, occ: [] }; if (!gratuit) { m.scale.y = .02; b.chantier = chantier(); b.chantier.position.set(x, y, z); b.chantier.rotation.y = ry; b.chantier.scale.setScalar(D.r / 5.4); b.chantier.scale.y = Math.min(2.2, D.r / 5.4); this.sc.add(b.chantier); }
    this.sc.add(m); this.batis.push(b); const o = (u, v, r) => { b.occ.push([x + u * Math.cos(ry) + v * Math.sin(ry), z - u * Math.sin(ry) + v * Math.cos(ry), r]); }; if (genre === 'forteresse') { o(0, 0, 12.4); for (const a of [-1, 1]) for (const c of [-1, 1]) o(a * 11.7, c * 11.7, 3.4); } else o(0, 0, D.r * .74); for (const q of b.occ) obstacle(...q, 1); majPassages(x, z, D.r + 4); for (const u of this.bats) for (const a of u.membres) if (bloque(a.x, a.z)) { const [p, q] = pointLibre(a.x, a.z); a.x = p; a.z = q; if (u.membres.length === 1) { u.x = p; u.z = q; } } if (gratuit) this.finirBati(b, true); return b;
  },
  finirBati(b, muet) { b.pret = true; b.avance = 1; b.mesh.scale.y = 1; if (b.chantier) { this.sc.remove(b.chantier); b.chantier = null; } if (b.genre === 'ferme') { for (const s of [1, -1]) { const u = 12 * s, x = b.x + Math.cos(b.ry) * u, z = b.z - Math.sin(b.ry) * u; if (this.batis.some(q => q !== b && Math.hypot(q.x - x, q.z - z) < q.r + 7) || sol(x, z) < 1 || Math.hypot(x - FORT.x, z - FORT.z) < 60 && Math.abs(Math.hypot(x - FORT.x, z - FORT.z) - FORT.r) < 11) continue; this.M.peindreZone(x, z, 9, { a: b.ry, l: 5.4, L: 7 }); break; } } if (!muet) { this.son.jouer('pret', b.x, b.z); this.dire('info', b.nom + ' : construction terminée.'); } },
  former(b, type) { const T = TYPES[type]; if (!b.pret || this.or < T.cout || this.bois < (T.bois || 0) || (type === 'villageois' ? this.nbVil() >= MAX_VIL : this.cmd + T.cmd > this.max) || b.file.length >= 5) return false; this.or -= T.cout; this.bois -= T.bois || 0; b.file.push({ type, t: 0 }); return true; },
  bloqueFormer(b, type) { const T = TYPES[type]; return this.or < T.cout ? 'Pas assez d’or' : this.bois < (T.bois || 0) ? 'Pas assez de bois' : type === 'villageois' ? (this.nbVil() >= MAX_VIL ? 'Village au complet' : '') : this.cmd + T.cmd > this.max ? 'Armée au complet : bâtis des fermes' : b.file.length > 4 ? 'File pleine' : ''; },
  nbVil() { let n = 0; for (const b of this.bats) if (b.civ) n++; for (const b of this.batis) for (const f of b.file || []) if (f.type === 'villageois') n++; return n; },

  /* ----- arbres et mines ----- */
  abattre(a, net) { const i = this.M.arbres.indexOf(a); if (i < 0) return; this.M.arbres.splice(i, 1); a.mort = true; a.dir = R() * TAU; a.vp = net ? .35 : .12; (this.chutes ??= []).push(a); obstacle(a.x, a.z, .9, -1); majPassages(a.x, a.z, 3); this.M.souche?.(a); },
  tomber(dt) { if (this.secoues) this.secoues = this.secoues.filter(a => { a.coup -= dt; a.pen = a.mort ? a.pen : Math.max(0, a.coup) * .045 * Math.sin(a.coup * 34); return a.coup > 0 && !a.mort; }); if (!this.chutes) return; this.chutes = this.chutes.filter(a => { a.vp += dt * 1.5 * Math.sin(Math.min(1.5, a.pen + .12)); a.pen += a.vp * dt; if (a.pen > 1.50) { if (!a.sol) { a.sol = 2.6; this.son.jouer('arbre', a.x, a.z); const c = Math.sin(a.dir), s = -Math.cos(a.dir); for (let i = 0; i < 12; i++) this.fx.poussiere(a.x + s * -i * .8 * a.ech, a.y + .3, a.z - c * -i * .8 * a.ech, 0, 0, 1.1); } a.pen = 1.50; a.vp = 0; a.sol -= dt; if (a.sol < 1) a.y -= dt * 1.3; if (a.sol <= 0) { const F = this.M.foret.liste; F.splice(F.indexOf(a), 1); return false; } } return true; }); },
  source(type, x, z, excl) { // la plus proche, sans s'entasser
    let m = 1e9, r = null; if (type === 'or') { for (const q of this.M.mines) if (q.or > 0) { const d = Math.hypot(q.x - x, q.z - z); if (d < m) { m = d; r = q; } } return r; }
    const pris = new Map(); for (const b of this.bats) if (b.civ && b.tache?.src) pris.set(b.tache.src, (pris.get(b.tache.src) || 0) + 1); for (const a of this.M.arbres) { if (a === excl) continue; const d = (a.x - x) ** 2 + (a.z - z) ** 2; if (d < m && (pris.get(a) || 0) < 2) { m = d; r = a; } } return r;
  },
  depot(x, z) { let m = 1e9, r = null; for (const b of this.batis) if (b.camp && b.pret && BATIS[b.genre]?.depot) { const d = Math.hypot(b.x - x, b.z - z) - b.r; if (d < m) { m = d; r = b; } } return r; },

  /* ----- ordres aux villageois ----- */
  recolter(b, type, src) { b.tache = { k: 'recolte', type, src: src || this.source(type, b.x, b.z) }; b.phase = 'va'; b.route = []; const a = b.membres[0]; if (a && a.charge > 0 && a.quoi !== type) b.phase = 'rentre'; },
  batir(b, c) { b.avant = b.tache?.k === 'recolte' ? b.tache : b.avant; b.tache = { k: 'batir', bati: c }; b.phase = 'va'; b.route = []; },
  auto(b) { let o = 0, w = 0; for (const q of this.bats) if (q.civ && q !== b && q.tache?.k === 'recolte') q.tache.type === 'or' ? o++ : w++; const D = this.depot(b.x, b.z); const t = w < o ? 'bois' : 'or'; const s = D && this.source(t, D.x, D.z); if (s) this.recolter(b, t, s); },
  viser_(b, x, z, r) { // place de travail au bord d'un cercle, côté villageois
    const an = Math.atan2(b.x - x, b.z - z) + (b.dec ??= (R() - .5) * 1.5); return [x + Math.sin(an) * r, z + Math.cos(an) * r];
  },
  villageois(b, dt) {
    const a = b.membres[0]; if (!a || a.etat !== 'vif') return; const t = b.tache; a.geste = null; a.versX = null; b.fuite = Math.max(0, (b.fuite || 0) - dt);
    if (b.fuite > 0) { if (!b.route.length) { const d = this.depot(b.x, b.z); if (d && Math.hypot(d.x - b.x, d.z - b.z) > d.r + 4) b.route = chemin(b.x, b.z, ...this.viser_(b, d.x, d.z, d.r + 2.5)); } return; }
    if (b.ordre === 'aller') { if (!b.route.length) { b.ordre = 'garder'; } b.oisif = false; return; } if (!t) { b.oisif = true; return; } b.oisif = false;
    const joindre = (x, z, r, tol = 1.2) => { // vrai quand on est en place
      if (b.route.length) { b.sur = (b.sur || 0) + dt; return false; } const [px, pz] = b.but_ ??= this.viser_(b, x, z, r), d = Math.hypot(px - a.x, pz - a.z), dc = Math.hypot(x - a.x, z - a.z); if (dc < r + tol) { b.but_ = null; return true; }
      if (d > 6 || !b.essai) { b.route = chemin(b.x, b.z, px, pz); b.essai = 1; if (b.route.length) return false; } b.x += (px - b.x) * Math.min(1, dt * 3); b.z += (pz - b.z) * Math.min(1, dt * 3); b.bute = (b.bute || 0) + dt; if (b.bute > 3) { b.bute = 0; b.dec = (R() - .5) * 5; b.but_ = null; b.essai = 0; [b.x, b.z] = pointLibre(a.x, a.z); if ((b.rate = (b.rate || 0) + 1) > 3) { b.rate = 0; return 'non'; } } return false;
    }, neuf = () => { b.but_ = null; b.essai = 0; b.bute = 0; b.rate = 0; }, face = (x, z, g) => { a.versX = x; a.versZ = z; a.geste = g; };
    if (t.k === 'batir') {
      const c = t.bati, fini = c.mort || c.pret && c.pv >= c.max; if (fini) { neuf(); const n = this.batis.find(q => q.camp && !q.pret && q !== c && Math.hypot(q.x - b.x, q.z - b.z) < 45); if (n) { b.tache.bati = n; return; } b.tache = null; b.dec = undefined; if (!c.mort && c.genre === 'entrepot') { const w = this.source('bois', c.x, c.z), g = this.source('or', c.x, c.z); const dw = w ? Math.hypot(w.x - c.x, w.z - c.z) : 1e9, dg = g ? Math.hypot(g.x - c.x, g.z - c.z) : 1e9; if (Math.min(dw, dg) < 40) return this.recolter(b, dg < 24 && dg < dw + 16 ? 'or' : 'bois', dg < 24 && dg < dw + 16 ? g : w); } if (b.avant) { b.tache = b.avant; b.avant = null; b.phase = 'va'; } else this.auto(b); return; }
      const ok = joindre(c.x, c.z, c.r * .74 + 1.5, 2.2); if (ok === true || ok === 'non' && Math.hypot(c.x - a.x, c.z - a.z) < c.r + 5) { face(c.x, c.z, 'vBatir'); (c.ouvriers ??= new Set()).add(b); b.tape = (b.tape || 0) - dt; if (b.tape <= 0) { b.tape = .55 + R() * .1; this.son.jouer('marteau', a.x, a.z); if (R() < .5) this.fx.copeaux(a.x + Math.sin(a.cap) * .8, a.y + 1.1, a.z + Math.cos(a.cap) * .8); } } return;
    }
    // récolte
    if (b.phase === 'rentre') { const d = this.depot(a.x, a.z); if (!d) return; if (d !== b.dep) { b.dep = d; neuf(); b.route = []; } const ok = joindre(d.x, d.z, d.genre === 'donjon' ? 15.5 : d.r * .74 + 1.4, 3.2); if (ok) { neuf(); if (a.quoi === 'bois') this.bois += a.charge; else this.or += a.charge; this.dire('gain', { x: a.x, y: a.y + 2.4, z: a.z, n: a.charge, q: a.quoi }); this.son.jouer(a.quoi === 'bois' ? 'depose' : 'pieces', a.x, a.z); a.charge = 0; b.phase = 'va'; b.dep = null; } return; }
    let s = t.src; if (!s || s.mort || t.type === 'or' && s.or <= 0) { neuf(); s = t.src = this.source(t.type, s ? s.x : a.x, s ? s.z : a.z, s); if (!s) { if (a.charge > 0) { b.phase = 'rentre'; return; } b.tache = null; this.dire('info', t.type === 'or' ? 'Les mines d’or sont épuisées.' : 'Il n’y a plus d’arbres à couper.'); return; } }
    if (t.type === 'or' && s.r) b.dec ??= (R() - .5) * 2.6; const ok = joindre(s.x, s.z, t.type === 'or' ? 5.6 : 1.55, t.type === 'or' ? 1.6 : 1.3); if (ok === 'non') { neuf(); t.src = this.source(t.type, a.x + (R() - .5) * 20, a.z + (R() - .5) * 20, s); return; } if (!ok) { b.phase = 'va'; b.tps = 0; return; }
    b.phase = 'travaille'; face(s.x, s.z, t.type === 'or' ? 'vMiner' : 'vCouper'); a.quoi = t.type; const P = t.type === 'or' ? 1.35 : 1.25, im = t.type === 'or' ? .60 : .58; b.tps = (b.tps || 0) + dt; const ph = b.tps / P; a.phGeste = ph % 1; if (Math.floor(ph - im) > (b.cp ?? -1)) { b.cp = Math.floor(ph - im); if (b.cp >= 0) { a.charge = (a.charge || 0) + 2; if (t.type === 'or') { s.or -= 2; this.son.jouer('pioche', a.x, a.z); this.fx.eclat(a.x + Math.sin(a.cap) * 1.1, a.y + .9, a.z + Math.cos(a.cap) * 1.1); } else { s.bois -= 2; s.coup = .45; (this.secoues ??= []).includes(s) || this.secoues.push(s); s.dir = a.cap; this.son.jouer('hache', a.x, a.z); this.fx.copeaux(a.x + Math.sin(a.cap) * .9, a.y + 1.0, a.z + Math.cos(a.cap) * .9); if (s.bois <= 0) { this.abattre(s); t.src = null; } } } }
    if (a.charge >= CHARGE) { b.phase = 'rentre'; b.tps = 0; b.cp = -1; neuf(); b.dep = null; }
  },

  /* ----- chantiers, recrues, tours ----- */
  economie(dt) {
    this.tomber(dt);
    for (const b of this.batis) {
      if (b.camp && b.ouvriers) { const n = b.ouvriers.size; if (n) { const k = Math.pow(n, .8) * dt; if (!b.pret) { b.avance = Math.min(1, b.avance + k / BATIS[b.genre].temps); b.pv = Math.min(b.max, b.pv + b.max * .88 * k / BATIS[b.genre].temps); b.mesh.scale.y = .02 + .98 * lisse(b.avance, 0, 1); if (R() < dt * 6) this.fx.poussiere(b.x + (R() - .5) * b.r * 1.6, b.y, b.z + (R() - .5) * b.r * 1.6, 0, 0, 1); if (b.avance >= 1) this.finirBati(b); } else b.pv = Math.min(b.max, b.pv + 38 * k); b.ouvriers.clear(); } }
      if (b.file?.length) { const f = b.file[0]; f.t += dt / TYPES[f.type].temps; if (f.t >= 1) { b.file.shift(); const ry = b.genre === 'donjon' ? Math.PI : b.ry, ux = Math.sin(ry), uz = Math.cos(ry), dd = (b.genre === 'donjon' ? 19 : b.r) + 3, n = this.creer(f.type, 1, b.x + ux * dd, b.z + uz * dd, ry); if (n.civ) { this.son.jouer('villageois', b.x, b.z); this.auto(n); } else { const k = this.sortie = ((this.sortie || 0) + 1) % 5; n.aller(b.x + ux * (dd + 9) + uz * (k - 2) * 6, b.z + uz * (dd + 9) - ux * (k - 2) * 6, ry); this.son.jouer(n.cav ? 'hennir' : 'pret', b.x, b.z); this.dire('info', n.T.nom + ' : prêts au combat.'); } } }
      const D = BATIS[b.genre]; if (b.camp && b.pret && D?.tir) { b.tir -= dt; if (b.tir <= 0) { let c = null, m = 40 * 40; for (const u of this.bats) if (!u.camp) for (const a of u.membres) { const d = (a.x - b.x) ** 2 + (a.z - b.z) ** 2; if (d < m && a.etat === 'vif') { m = d; c = a; } } b.tir = c ? (b.genre === 'forteresse' ? .45 : .8) : .5; if (c) { const an = b.genre === 'forteresse' ? Math.atan2(c.x - b.x, c.z - b.z) + (R() - .5) * 1.2 : 0, q = b.genre === 'forteresse' ? 13 : 0; this.tirer(b.x + Math.sin(an) * q, b.y + D.tir, b.z + Math.cos(an) * q, c, 20, null); } } }
    }
    for (const m of this.moulins) { let j = 0, e = 0; for (const b of this.bats) { if (b.civ) continue; const [x, z] = b.centre(); if (Math.hypot(x - m.x, z - m.z) < 19) b.camp ? j++ : e++; } const s = j && !e ? 1 : e && !j ? -1 : 0; if (s) m.prise = borne(m.prise + s * dt / 6, -1, 1); if (m.prise >= 1 && !m.camp) { m.camp = 1; this.dire('moulin', m); this.dire('info', 'Moulin libéré : +4 or par seconde.'); this.son.jouer('pret', m.x, m.z); this.or += 100; } if (m.prise <= -1 && m.camp) { m.camp = 0; this.dire('moulin', m); this.dire('alerte', 'Un moulin est tombé aux mains des Cendreux !'); } m.conteste = s && Math.abs(m.prise) < 1; }
    this.tirs -= dt; if (this.tirs <= 0) { this.tirs = .5; for (const [x, y, z] of this.M.tours) { let c = null, m = 48 * 48; for (const b of this.bats) if (!b.camp) for (const a of b.membres) { const d = (a.x - x) ** 2 + (a.z - z) ** 2; if (d < m && a.etat === 'vif') { m = d; c = a; } } if (c) this.tirer(x, y, z, c, 20, null); } }
    this.feuDeCendre(dt);
  },
};
