// La bataille : bataillons, chevaux, combats, économie, vagues ennemies.
import * as THREE from '../lib/three.module.min.js';
import { hauteur, bloque, obstacle, FORT, CENDRE, PARCELLES, HUTTES, MOULINS, PLANS, chantier, matBati, LX, LZ, lisse, mel } from './monde.js';

export const TYPES = {
  epee:    { nom: 'Gardes', famille: 'inf', geo: 'epee', n: 12, cout: 200, cmd: 1, pv: 95, deg: 19, vit: 4.8, portee: 1.7, cad: 1.35, temps: 11, bat: 'caserne', role: 'Solides au corps à corps' },
  lance:   { nom: 'Lanciers', famille: 'inf', geo: 'lance', n: 12, cout: 260, cmd: 1, pv: 90, deg: 13, vit: 4.4, portee: 2.6, cad: 1.25, temps: 13, bat: 'caserne', role: 'Efficaces contre le colosse', contre: 3 },
  arc:     { nom: 'Archers', famille: 'arc', geo: 'arc', n: 10, cout: 300, cmd: 1, pv: 60, deg: 17, vit: 4.9, portee: 40, cad: 2.3, temps: 14, bat: 'archerie', role: 'Tirent de loin' },
  cavalier:{ nom: 'Cavaliers', famille: 'cav', geo: 'cavalier', n: 9, cout: 450, cmd: 2, pv: 190, deg: 26, vit: 12.6, portee: 2.8, cad: 1.05, temps: 18, bat: 'haras', role: 'Renversent l’infanterie au galop', cheval: 1 },
  ysoline: { nom: 'Ysoline', famille: 'hero', geo: 'ysoline', n: 1, cout: 0, cmd: 0, pv: 1700, deg: 75, vit: 13.4, portee: 3.0, cad: .85, cheval: 1, rang: 'Capitaine de Hautgarde' },
  aube:    { nom: 'Cavaliers de l’aube', famille: 'cav', geo: 'cavalier', n: 13, cmd: 0, pv: 420, deg: 40, vit: 13.6, portee: 2.8, cad: 1, cheval: 1, passage: 1 },
  pillard: { nom: 'Pillards', famille: 'inf', geo: 'pillard', n: 13, pv: 62, deg: 13.5, vit: 4.7, portee: 1.7, cad: 1.42 },
  piquier: { nom: 'Piquiers noirs', famille: 'inf', geo: 'piquier', n: 11, pv: 72, deg: 13, vit: 4.0, portee: 3.0, cad: 1.4, pique: 1 },
  archerNoir: { nom: 'Archers noirs', famille: 'arc', geo: 'archerNoir', n: 9, pv: 48, deg: 11, vit: 4.6, portee: 35, cad: 2.6 },
  colosse: { nom: 'Colosse', famille: 'inf', geo: 'colosse', n: 1, pv: 2300, deg: 120, vit: 3.7, portee: 4.4, cad: 2.4, echelle: 2.7, geant: 1 },
};
export const BATIS = {
  haras: { nom: 'Haras', cout: 300, pv: 1500, temps: 9, forme: ['cavalier'], role: 'Forme les cavaliers' },
  caserne: { nom: 'Caserne', cout: 200, pv: 1900, temps: 8, forme: ['epee', 'lance'], role: 'Forme gardes et lanciers' },
  archerie: { nom: 'Archerie', cout: 250, pv: 1400, temps: 8, forme: ['arc'], role: 'Forme les archers' },
  ferme: { nom: 'Ferme', cout: 150, pv: 1100, temps: 6, forme: [], role: '+3 or par seconde', revenu: 3 },
};
// mouvements de chaque unité ; attaque : [mouvement, durée, instant du coup]
const EPEE = [['tailleA', 1.05, .26], ['tailleB', 1.12, .30], ['tailleC', 1.25, .50]];
const MVT = {
  epee: { repos: 'repos', garde: 'garde', marche: 'marche', course: 'course', att: EPEE }, lance: { repos: 'lanceRepos', garde: 'piques', marche: 'lanceMarche', course: 'lanceCourse', att: [['estoc', .95, .40]] },
  arc: { repos: 'repos', garde: 'repos', marche: 'marche', course: 'course', att: [['tir', 1.5, .96]] }, pillard: { repos: 'gardeEpee', garde: 'gardeEpee', marche: 'marche', course: 'sprint', att: EPEE },
  piquier: { repos: 'lanceRepos', garde: 'piques', marche: 'lanceMarche', course: 'lanceCourse', att: [['estoc', .95, .40]] }, archerNoir: { repos: 'repos', garde: 'repos', marche: 'marche', course: 'course', att: [['tir', 1.5, .96]] },
  colosse: { repos: 'geantRepos', garde: 'geantRepos', marche: 'geantMarche', course: 'geantMarche', att: [['geantFrappe', 2.1, 1.0]] },
};
const PAS = { marche: 1.5, course: 3.7, sprint: 4.1, lanceMarche: 1.5, lanceCourse: 3.7, geantMarche: 3.4 };
const COUL = { joueur: [.022, .105, .46], ysoline: [.74, .62, .40], aube: [.82, .50, .10], ennemi: [.30, .034, .014] };
const R = Math.random, TAU = Math.PI * 2, angle = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; }, borne = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- chemins ---------- */
const PX = 131, PZ = 171, libre = new Uint8Array(PX * PZ);
export function majPassages() { for (let j = 0; j < PZ; j++) for (let i = 0; i < PX; i++) { const x = i * 2 - LX, z = j * 2 - LZ; let ok = 1; for (const [a, b] of [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]]) if (bloque(x + a, z + b)) { ok = 0; break; } libre[j * PX + i] = ok; } }
const cel = (x, z) => [borne(Math.round((x + LX) / 2), 0, PX - 1), borne(Math.round((z + LZ) / 2), 0, PZ - 1)];
const estLibre = (x, z) => { const [i, j] = cel(x, z); return libre[j * PX + i] > 0; };
const vue = (x0, z0, x1, z1) => { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 1.2); for (let i = 1; i <= n; i++) if (!estLibre(mel(x0, x1, i / n), mel(z0, z1, i / n))) return false; return true; };
export function pointLibre(x, z) { if (estLibre(x, z)) return [x, z]; for (let r = 2; r < 40; r += 2) for (let k = 0; k < 16; k++) { const a = x + Math.cos(k / 16 * TAU) * r, b = z + Math.sin(k / 16 * TAU) * r; if (estLibre(a, b)) return [a, b]; } return [x, z]; }
const gS = new Float32Array(PX * PZ), de = new Int32Array(PX * PZ), vu = new Uint32Array(PX * PZ); let tour = 0;
export function chemin(x0, z0, x1, z1) {
  [x1, z1] = pointLibre(x1, z1); if (vue(x0, z0, x1, z1)) return [[x1, z1]]; const [a, b] = pointLibre(x0, z0); const [si, sj] = cel(a, b), [ti, tj] = cel(x1, z1), but = tj * PX + ti; tour++;
  const tas = [], pr = []; const push = (n, p) => { let i = tas.length; tas.push(n); pr.push(p); while (i) { const q = (i - 1) >> 1; if (pr[q] <= pr[i]) break;[tas[q], tas[i]] = [tas[i], tas[q]];[pr[q], pr[i]] = [pr[i], pr[q]]; i = q; } }; const pop = () => { const r = tas[0], l = tas.pop(), p = pr.pop(); if (tas.length) { tas[0] = l; pr[0] = p; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= tas.length) break; if (c + 1 < tas.length && pr[c + 1] < pr[c]) c++; if (pr[i] <= pr[c]) break;[tas[c], tas[i]] = [tas[i], tas[c]];[pr[c], pr[i]] = [pr[i], pr[c]]; i = c; } } return r; };
  const s = sj * PX + si; gS[s] = 0; vu[s] = tour; de[s] = -1; push(s, 0); let ok = false, garde = 0;
  while (tas.length && garde++ < 30000) { const n = pop(); if (n === but) { ok = true; break; } const i = n % PX, j = n / PX | 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const u = i + di, v = j + dj; if (u < 0 || v < 0 || u >= PX || v >= PZ) continue; const m = v * PX + u; if (!libre[m] || (di && dj && (!libre[j * PX + u] || !libre[v * PX + i]))) continue; const g = gS[n] + (di && dj ? 1.414 : 1); if (vu[m] !== tour || g < gS[m]) { vu[m] = tour; gS[m] = g; de[m] = n; const h = Math.hypot(u - ti, v - tj); push(m, g + h); } } }
  if (!ok) return [[x1, z1]]; const pts = []; for (let n = but; n >= 0; n = de[n]) pts.push([(n % PX) * 2 - LX, (n / PX | 0) * 2 - LZ]); pts.reverse(); pts.push([x1, z1]);
  const L = []; let k = 0; let cx = x0, cz = z0; while (k < pts.length - 1) { let m = pts.length - 1; while (m > k + 1 && !vue(cx, cz, ...pts[m])) m--; L.push(pts[m]);[cx, cz] = pts[m]; k = m; } return L.length ? L : [[x1, z1]];
}

let compteur = 1;
class Bataillon {
  constructor(jeu, type, camp, x, z, cap = Math.PI, n) {
    this.id = compteur++; this.jeu = jeu; this.type = type; this.T = TYPES[type]; this.camp = camp; this.x = x; this.z = z; this.cap = cap; this.v = 0; this.ordre = 'garder'; this.poste = [x, z]; this.route = []; this.cible = null; this.pense = R() * .3; this.membres = []; this.cav = !!this.T.cheval; this.bonus = 0; this.age = 0; this.larg = this.cav ? 3 : 6;
    const N = n || this.T.n; this.N = N; for (let i = 0; i < N; i++) this.membres.push(this.agent(i));
    const robes = type === 'ysoline' ? [5] : type === 'aube' ? [5, 0, 6] : [1, 2, 3, 4, 0, 1, 4, 6, 2]; const d = compteur * 3; this.membres.forEach((a, i) => { a.robe = robes[(i + d) % robes.length]; });
  }
  agent(i) { const [ox, oz] = this.place(i, false), c = Math.cos(this.cap), s = Math.sin(this.cap); const x = this.x + ox * c + oz * s, z = this.z - ox * s + oz * c; return { bat: this, camp: this.camp, T: this.T, i, x, z, y: hauteur(x, z), cap: this.cap, v: 0, vx: 0, vz: 0, pv: this.T.pv, etat: 'vif', cible: null, rech: R(), clA: this.cav ? 'selleRepos' : MVT[this.type].repos, clB: this.cav ? 'selleRepos' : MVT[this.type].repos, phA: 0, phB: R(), mx: 1, al: 'idle', alA: 'idle', chA: 0, chB: R(), chM: 1, tang: 0, roul: 0, cabre: 0, eclat: 0, id: compteur * 31 + i * 7, robe: 1, choc: -9, ech: (this.T.echelle || 1) * (.96 + R() * .08), t: 0, ty: 0, hs: 0 }; }
  place(i, coin) { // position dans la formation : x latéral, z avant
    if (this.N === 1) return [0, 0];
    if (this.cav) { if (coin) { let r = 0, k = i; while (k >= 2 * r + 1) { k -= 2 * r + 1; r++; } return [(k - r) * 2.5, -r * 3.3]; } const w = this.N > 9 ? 5 : 3, r = i / w | 0, dr = Math.min(w, this.N - r * w); return [((i % w) - (dr - 1) / 2) * 2.7, -r * 3.9]; }
    const w = this.T.famille === 'arc' ? 5 : 6, r = i / w | 0, dr = Math.min(w, this.N - r * w), e = this.T.famille === 'arc' ? 1.75 : 1.5; return [((i % w) - (dr - 1) / 2) * e, -r * e * 1.1];
  }
  get vivants() { return this.membres.length; }
  get pv() { let s = 0; for (const a of this.membres) s += a.pv; return s / (this.N * this.T.pv); }
  centre() { let x = 0, z = 0; for (const a of this.membres) { x += a.x; z += a.z; } const n = this.membres.length || 1; return [x / n, z / n]; }
  aller(x, z, cap) { [x, z] = pointLibre(x, z); this.ordre = 'aller'; this.cible = null; this.poste = [x, z]; this.capFin = cap; if (!this.cav) this.recaler(); this.route = chemin(this.x, this.z, x, z); for (const a of this.membres) a.cible = null; }
  attaquer(c) { if (this.camp && c.membres && this.cav) this.jeu.son.jouer('charge', this.x, this.z); this.ordre = 'attaquer'; this.cible = c; this.passe = null; this.route = []; this.suivi = 0; if (!this.cav) this.recaler(); }
  recaler() { const [x, z] = this.centre(); if (estLibre(x, z)) { this.x = x; this.z = z; } }
}

export class Jeu {
  constructor(M, fx, son, sc, niv, demo) {
    Object.assign(this, { M, fx, son, sc, niv }); this.t = 0; this.or = [950, 700, 550][niv]; this.gloire = 0; this.max = 18; this.bats = []; this.corps = []; this.batis = []; this.tues = 0; this.pertes = 0; this.vague = 0; this.proch = [75, 55, 40][niv]; this.fin = null; this.evts = []; this.corT = 0; this.herosT = 0; this.tirs = 0; this.secousse = 0;
    majPassages(); this.demo = demo; if (demo) { this.moulins = []; this.parcelles = []; this.donjon = this.tourN = { mort: true, x: 999, z: 999, r: 1 }; [['ysoline', 0, 0], ['cavalier', -9, 9], ['cavalier', 9, 9], ['aube', 0, 20]].forEach(([t, x, z]) => { const b = this.creer(t, 1, 14 + x, 58 + z, Math.PI); b.boucle = [x, z]; b.ordre = 'aube'; b.age = 0; b.passage = 0; }); return; }
    const B = (o) => { this.batis.push(o); return o; };
    this.donjon = B({ genre: 'donjon', nom: 'Hautgarde', camp: 1, x: FORT.donjon[0], z: FORT.donjon[1], r: 9.5, pv: 6500, max: 6500, h: 20, mesh: M.donjonMesh, chute: 2.0 });
    this.tourN = B({ genre: 'tour', nom: 'Tour de Cendre', camp: 0, x: CENDRE.tour[0], z: CENDRE.tour[1], r: 7.6, pv: [6000, 9000, 10500][niv], max: [6000, 9000, 10500][niv], h: 26, tir: 0, mesh: M.tourMesh, chute: 2.0 });
    HUTTES.forEach(([x, z], i) => B({ genre: 'hutte', nom: 'Antre des Cendreux', camp: 0, x, z, r: 5, pv: [1700, 2500, 2700][niv], max: [1700, 2500, 2700][niv], h: 7, mesh: M.huttes[i] }));
    this.moulins = MOULINS.map(([x, z], i) => ({ x, z, i, camp: 0, prise: -1, m: M.moulins[i] }));
    this.parcelles = PARCELLES.map(([x, z], i) => ({ i, x, z, bati: null }));
    this.construire(0, 'haras', true); this.construire(1, 'ferme', true);
    const [cx, cz] = [0, 60]; this.heros = this.creer('ysoline', 1, cx, cz - 9, Math.PI); this.creer('cavalier', 1, cx - 5.5, cz, Math.PI); this.creer('epee', 1, cx + 6.5, cz, Math.PI);
    this.creer('pillard', 0, MOULINS[0][0] + 7, MOULINS[0][1] - 6, .6, 8); this.creer('piquier', 0, MOULINS[1][0] - 8, MOULINS[1][1] + 6, 0, 8); this.creer('pillard', 0, -9, -88, 0); this.creer('piquier', 0, 9, -88, 0); if (niv > 0) { this.creer('archerNoir', 0, 0, -101, 0); this.creer('piquier', 0, 0, -86, 0); this.creer('colosse', 0, 0, -112, 0); }
    this.bats.filter(b => !b.camp).forEach(b => b.garnison = true);
  }
  dire(k, o) { this.evts.push([k, o]); }
  creer(type, camp, x, z, cap, n) { [x, z] = pointLibre(x, z); const b = new Bataillon(this, type, camp, x, z, cap, n); this.bats.push(b); return b; }
  get cmd() { let s = 0; for (const b of this.bats) if (b.camp) s += b.T.cmd || 0; for (const b of this.batis) for (const f of b.file || []) s += TYPES[f.type].cmd; return s; }
  get revenu() { let s = [9, 6, 6][this.niv]; for (const b of this.batis) if (b.pret) s += BATIS[b.genre]?.revenu || 0; for (const m of this.moulins) if (m.camp) s += 4; return s; }

  /* ----- bâtiments ----- */
  construire(i, genre, gratuit) {
    const p = this.parcelles[i], D = BATIS[genre]; if (p.bati || (!gratuit && this.or < D.cout)) return false; if (!gratuit) this.or -= D.cout;
    const y = hauteur(p.x, p.z), ry = Math.atan2(-p.x, FORT.cour[1] - p.z), m = new THREE.Mesh(PLANS[genre]().geo(), matBati); m.castShadow = m.receiveShadow = true; m.position.set(p.x, y, p.z); m.rotation.y = ry; const b = { genre, nom: D.nom, camp: 1, x: p.x, z: p.z, r: 5.4, pv: D.pv, max: D.pv, h: 6, mesh: m, y, avance: gratuit ? 1 : 0, pret: !!gratuit, file: [], parcelle: p, ry };
    if (!gratuit) { m.scale.y = .02; b.chantier = chantier(); b.chantier.position.set(p.x, y, p.z); b.chantier.rotation.y = ry; this.sc.add(b.chantier); } this.sc.add(m); this.M.parcelles[i].visible = false; p.bati = b; this.batis.push(b); obstacle(p.x, p.z, 4.0, 1); majPassages(); return b;
  }
  former(b, type) { const T = TYPES[type]; if (!b.pret || this.or < T.cout || this.cmd + T.cmd > this.max || b.file.length >= 4) return false; this.or -= T.cout; b.file.push({ type, t: 0 }); return true; }
  detruire(b) {
    b.mort = true; this.batis = this.batis.filter(q => q !== b); this.fx.boum(b.x, hauteur(b.x, b.z), b.z, 40, !b.camp); this.son.jouer('chute', b.x, b.z); this.secousse = Math.max(this.secousse, .6);
    if (b.parcelle) { b.parcelle.bati = null; this.M.parcelles[b.parcelle.i].visible = true; obstacle(b.x, b.z, 4.0, 0); if (b.chantier) this.sc.remove(b.chantier); }
    if (b.genre === 'hutte') { obstacle(b.x, b.z, 4.2, 0); this.dire('info', 'Un antre des Cendreux est détruit : leurs vagues faiblissent.'); this.or += 200; } majPassages();
    this.ruines ??= []; if (b.mesh) this.ruines.push({ m: b.mesh, t: 0, y: b.mesh.position.y, a: b.chute || 1.6, T: b.chute ? 4.8 : 3, x: b.x, z: b.z, s: hauteur(b.x, b.z), r: b.chute ? 13 : 7 });
    if (b.genre === 'tour') this.finir(true); if (b.genre === 'donjon') this.finir(false); if (b.camp && b.genre !== 'donjon') this.dire('alerte', b.nom + ' détruit !');
  }
  finir(v) { if (this.fin) return; this.fin = { victoire: v, t: this.t }; this.dire('fin', v); this.son.jouer(v ? 'victoire' : 'defaite'); if (v) for (const b of this.bats) if (b.camp) for (const a of b.membres) { a.cri = 6 + R(); if (b.cav && R() < .5) a.veutCabrer = R() * 1.5; } }

  /* ----- pouvoirs ----- */
  sonnerCor() { const h = this.heros; if (this.corT > 0 || !h || !h.membres.length) return false; const a = h.membres[0]; this.corT = 55; a.veutCabrer = 0; this.anim(a, 'selleCor'); a.coup = 1.6; this.son.jouer('cor'); this.fx.onde(a.x, a.z, 46, [1, .74, .28], 1.6); for (const b of this.bats) { const [x, z] = b.centre(); const d = Math.hypot(x - a.x, z - a.z); if (b.camp && d < 60) b.bonus = 16; if (!b.camp && d < 34) b.peur = 3.2; } return true; }
  aube(x, z) {
    if (this.gloire < 100) return false; this.gloire = 0; const cote = x > 0 ? 1 : -1, z0 = borne(z + 16, -70, 66), X = cote * 90; this.son.jouer('aube');
    for (let k = 0; k < 2; k++) { const b = this.creer('aube', 1, X, z0 + (k - .5) * 20, Math.atan2(x - X, z - z0)); b.bonus = 40; b.passage = 34; b.v = 11; for (const a of b.membres) { a.v = 11; a.al = a.alA = 'gallop'; } b.ordre = 'aube'; b.vise = [x, z]; b.route = [...chemin(b.x, b.z, x, z), ...chemin(x, z, -X * .75, borne(2 * z - z0, -72, 70))]; }
    this.dire('camera', [mel(X, x, .45), z]); return true;
  }

  /* ----- animation ----- */
  anim(a, cl, vite = .16, ph = 0) { if (a.clB === cl) return; a.clA = a.clB; a.phA = a.phB; a.clB = cl; a.phB = ph; a.mx = 0; a.mvt = 1 / vite; }
  allure(a, al, vite = .32) { if (a.al === al) return; a.alA = a.al; a.chA = a.chB; a.al = al; if (al === 'death' || al === 'hit' || al === 'jump') a.chB = 0; a.chM = 0; a.cvt = 1 / vite; }

  /* ----- coups ----- */
  blesser(a, d, src, dx = 0, dz = 0) {
    if (a.etat === 'mort' || !a.bat) return; if (src?.bat?.bonus > 0) d *= 1.5; if (!a.camp) d *= [1.25, 1, .85][this.niv]; else d *= [.75, 1, 1.2][this.niv]; a.pv -= d; a.eclat = a.T.geant ? .05 : .16; if (a.etat === 'vif' && !a.bat.cav && !a.T.geant && !(a.coup > 0) && R() < .5) a.touche = .33; if (src?.bat && a.bat.ordre === 'garder' && !a.bat.cible) a.bat.riposte = src.bat; if (a.pv <= 0) this.tuer(a, dx, dz);
  }
  tuer(a, dx, dz) {
    const b = a.bat, l = Math.hypot(dx, dz); a.pv = 0; b.membres.splice(b.membres.indexOf(a), 1); b.membres.forEach((m, i) => m.i = i); this.corps.push(a); if (a.camp) { if (b.type !== 'aube') this.pertes++; } else { this.tues++; if (!this.fin) this.gloire = Math.min(100, this.gloire + (a.T.geant ? 18 : 1.15)); }
    if (a.etat !== 'vol') { a.etat = 'mort'; a.t = 0; if (b.cav) { this.allure(a, 'death', .12); const c = { ...a, bat: null, seul: true, etat: 'vol', t: 0, ty: 1.5, vx: Math.sin(a.cap) * a.v * .7 + dx, vz: Math.cos(a.cap) * a.v * .7 + dz, vy: 3.2, clA: 'vol', clB: 'vol', phB: R(), tang: 0, spin: 4, pv: 0 }; a.sansCavalier = true; this.corps.push(c); this.son.jouer('hennir', a.x, a.z); } else { this.anim(a, R() < .55 ? 'mortA' : 'mortB', .10); this.son.jouer('cri', a.x, a.z); this.son.jouer('corps', a.x, a.z); } if (a.T.geant) { this.secousse = .7; this.fx.boum(a.x, a.y, a.z, 20); this.son.jouer('chute', a.x, a.z); } } else a.t = 0;
    if (!b.membres.length) { this.bats.splice(this.bats.indexOf(b), 1); b.mort = true; if (b === this.heros) { this.herosT = 40; this.dire('alerte', 'Ysoline est à terre ! Elle reviendra au donjon.'); } }
  }
  projeter(a, dx, dz, f) { if (a.T.geant) return; a.etat = 'vol'; a.vx = dx * f + (R() - .5) * 2; a.vz = dz * f + (R() - .5) * 2; a.vy = 3.0 + f * .42 + R() * 1.6; a.ty = .05; a.spin = (R() < .5 ? -1 : 1) * (5 + R() * 6); a.cap = Math.atan2(-dx, -dz) + (R() - .5); this.anim(a, 'vol', .08); a.cible = null; }

  /* ----- boucle ----- */
  pas(dt) {
    this.t += dt; this.corT = Math.max(0, this.corT - dt); if (this.demo) this.tourDePiste(); else if (!this.fin) { this.or += this.revenu * dt; this.economie(dt); this.ennemi(dt); }
    if (this.fin?.victoire) for (const b of [...this.bats]) if (!b.camp) for (const a of [...b.membres]) if (R() < dt * .7) { a.T.geant ? this.tuer(a, 0, 0) : this.projeter(a, (R() - .5), (R() - .5), 2), a.pv > 0 && this.tuer(a, 0, 0); }
    this.grille(); for (const b of [...this.bats]) { b.age += dt; b.bonus = Math.max(0, b.bonus - dt); b.peur = Math.max(0, (b.peur || 0) - dt); b.pense -= dt; if (b.pense <= 0) { b.pense = .25; this.penser(b); } b.cav ? this.menerCav(b, dt) : this.menerInf(b, dt); }
    for (const b of [...this.bats]) for (const a of [...b.membres]) { if (a.etat === 'vif') b.cav ? this.cheval(a, b, dt) : this.fantassin(a, b, dt); else this.envol(a, dt); this.commun(a, dt); }
    this.corps = this.corps.filter(a => { a.t += dt; if (a.etat === 'vol') this.envol(a, dt); this.commun(a, dt); a.v *= 1 - dt * 3; if (!a.seul && a.etat === 'mort' && a.bat?.cav) { a.x += Math.sin(a.cap) * a.v * dt; a.z += Math.cos(a.cap) * a.v * dt; a.y = hauteur(a.x, a.z); } if (a.t > 9) a.ty -= dt * .45; return a.t < 12.5; });
    if (this.corps.length > 90) this.corps.splice(0, this.corps.length - 90);
    if (this.ruines) this.ruines = this.ruines.filter(r => { r.t += dt; r.m.position.y = r.y - r.t * r.t * r.a; if (r.r < 10) r.m.rotation.z = Math.sin(r.t * 1.2) * .06 * r.t; else { r.m.position.x = Math.sin(r.t * 31) * .14; this.secousse = Math.max(this.secousse, .5); if (R() < dt * 3) this.son.jouer('chute', r.x, r.z); } for (let i = 0; i < (r.r > 10 ? 3 : 1); i++) if (R() < .6) this.fx.boum(r.x + (R() - .5) * r.r, r.s, r.z + (R() - .5) * r.r, r.r > 10 ? 3 : 1); if (r.t > r.T) { this.sc.remove(r.m); return false; } return true; });
    if (this.herosT > 0 && !this.fin) { this.herosT -= dt; if (this.herosT <= 0) { this.heros = this.creer('ysoline', 1, 0, 108, Math.PI); this.dire('info', 'Ysoline est de retour.'); } }
  }
  tourDePiste() { const P = [[14, 44], [6, 14], [-18, -14], [-40, -22], [-40, 6], [-26, 36], [-4, 52]]; for (const b of this.bats) if (b.route.length < 2) { b.k = (b.k ?? -1) + 1; const [x, z] = P[b.k % P.length]; b.route.push(pointLibre(x + b.boucle[0] * .6, z + b.boucle[1] * .3)); } }
  grille() { const G = this.G ??= new Map(); G.clear(); for (const b of this.bats) for (const a of b.membres) { if (a.etat !== 'vif') continue; const k = (Math.floor(a.x / 3) + 100) * 1000 + Math.floor(a.z / 3) + 100; let c = G.get(k); if (!c) G.set(k, c = []); c.push(a); } }
  autour(x, z, r, fn) { const r0 = Math.ceil(r / 3), i = Math.floor(x / 3) + 100, j = Math.floor(z / 3) + 100; for (let a = i - r0; a <= i + r0; a++) for (let b = j - r0; b <= j + r0; b++) { const c = this.G.get(a * 1000 + b); if (c) for (const m of c) { const d = (m.x - x) ** 2 + (m.z - z) ** 2; if (d < r * r) fn(m, d); } } }

  economie(dt) {
    for (const b of this.batis) { if (b.avance !== undefined && b.avance < 1) { b.avance = Math.min(1, b.avance + dt / BATIS[b.genre].temps); b.mesh.scale.y = .02 + .98 * b.avance; if (R() < dt * 9) this.fx.poussiere(b.x + (R() - .5) * 9, b.y, b.z + (R() - .5) * 9, 0, 0, 1); if (b.avance >= 1) { b.pret = true; this.sc.remove(b.chantier); this.son.jouer('pret', b.x, b.z); this.dire('info', b.nom + ' : construction terminée.'); } }
      if (b.file?.length) { const f = b.file[0]; f.t += dt / TYPES[f.type].temps; if (f.t >= 1) { b.file.shift(); const ux = Math.sin(b.ry), uz = Math.cos(b.ry), n = this.creer(f.type, 1, b.x + ux * 8.5, b.z + uz * 8.5, b.ry); const k = this.sortie = ((this.sortie || 0) + 1) % 5; n.aller(-14 + k * 7, 66 - (n.cav ? 6 : 0), Math.PI); this.son.jouer(n.cav ? 'hennir' : 'pret', b.x, b.z); this.dire('info', n.T.nom + ' : prêts au combat.'); } } }
    for (const m of this.moulins) { let j = 0, e = 0; for (const b of this.bats) { const [x, z] = b.centre(); if (Math.hypot(x - m.x, z - m.z) < 17) b.camp ? j++ : e++; } const s = j && !e ? 1 : e && !j ? -1 : 0; if (s) m.prise = borne(m.prise + s * dt / 6, -1, 1); if (m.prise >= 1 && !m.camp) { m.camp = 1; this.dire('moulin', m); this.dire('info', 'Moulin libéré : +4 or par seconde.'); this.son.jouer('pret', m.x, m.z); this.or += 100; } if (m.prise <= -1 && m.camp) { m.camp = 0; this.dire('moulin', m); this.dire('alerte', 'Un moulin est tombé aux mains des Cendreux !'); } m.conteste = s && Math.abs(m.prise) < 1; }
    // tours de la porte
    this.tirs -= dt; if (this.tirs <= 0) { this.tirs = .55; for (const [x, y, z] of this.M.tours) { let c = null, m = 46 * 46; for (const b of this.bats) if (!b.camp) for (const a of b.membres) { const d = (a.x - x) ** 2 + (a.z - z) ** 2; if (d < m && a.etat === 'vif') { m = d; c = a; } } if (c) this.tirer(x, y, z, c, 20, null); } }
    // la Tour de Cendre lance du feu
    const t = this.tourN; t.tir -= dt; if (t.tir <= 0 && !t.mort) { let c = null, m = 44 * 44; for (const b of this.bats) if (b.camp) for (const a of b.membres) { const d = (a.x - t.x) ** 2 + (a.z - t.z) ** 2; if (d < m) { m = d; c = a; } } t.tir = c ? [4.2, 3.4, 2.7][this.niv] : .5; if (c) { const x = c.x + (R() - .5) * 3, z = c.z + (R() - .5) * 3, y = hauteur(x, z); this.son.jouer('feu', t.x, t.z); this.fx.fleche([t.x, 33, t.z], [x, y, z], 1.5, true, () => { this.fx.boum(x, y, z, 26, true); this.son.jouer('chute', x, z); this.autour(x, z, 3.4, (a, d) => { if (!a.camp) return; const l = Math.sqrt(d) + .1; if (!a.bat.cav) this.projeter(a, (a.x - x) / l, (a.z - z) / l, 4); this.blesser(a, a.bat.cav ? 55 : 42, null, 0, 0); }); }); } }
  }
  tirer(x, y, z, c, deg, src) { const d = Math.hypot(c.x - x, c.z - z), T = .35 + d / 34, e = .25 + d * .022, tx = c.x + c.vx * T * .8 + (R() - .5) * e * 2, tz = c.z + c.vz * T * .8 + (R() - .5) * e * 2, camp = src ? src.camp : 1; this.son.jouer('arc', x, z); this.fx.fleche([x, y, z], [tx, hauteur(tx, tz) + (R() < .5 ? .9 : .05), tz], T, false, () => { let m = null, md = 2.6; this.autour(tx, tz, 1.6, (a, q) => { if (a.camp !== camp && q < md) { md = q; m = a; } }); if (m) { this.blesser(m, deg, src, 0, 0); this.son.jouer('impact', tx, tz); } }); }

  /* ----- vagues ----- */
  ennemi(dt) {
    const hut = this.batis.filter(b => b.genre === 'hutte'); this.proch -= dt; if (this.proch > 0) return;
    if (!hut.length) { this.proch = 9e9; return; }
    this.vague++; const k = this.vague, n = this.niv, comp = []; let bud = (1 + k * [.34, .50, .56][n]) * [.8, 1, 1.15][n] * [.55, .8, 1][hut.length - 1]; if (k % 4 === 0) { comp.push('colosse'); bud -= 1.2; } const L = ['pillard', 'archerNoir', 'pillard', 'piquier', 'pillard', 'piquier', 'archerNoir']; let i = 0; while (bud > .6 && comp.length < 9) { comp.push(L[(i++ + (k > 2 ? k : 0)) % L.length]); bud--; }
    const libres = this.moulins.filter(m => m.camp), but = libres.length && R() < .4 ? libres[R() * libres.length | 0] : this.donjon; const actifs = this.bats.filter(b => !b.camp).length;
    comp.slice(0, Math.max(1, 13 - actifs)).forEach((t, i) => { const h = hut[i % hut.length], b = this.creer(t, 0, h.x + (R() - .5) * 6, h.z + 8 + (i / 3 | 0) * 3, 0); b.but = but; b.ordre = 'assaut'; b.dec = [((i % 3) - 1) * 9, -(i / 3 | 0) * 8]; b.route = []; });
    this.proch = Math.max([52, 42, 33][n], [70, 60, 52][n] - k * 2); this.dire('vague', { k, colosse: comp.includes('colosse'), moulin: but !== this.donjon }); this.son.jouer('tambour');
  }

  /* ----- décisions ----- */
  proche(b, r) { const [x, z] = b.centre(); let m = r * r, c = null; for (const e of this.bats) if (e.camp !== b.camp && e.membres.length) { let d = 1e9; for (let i = 0; i < e.membres.length; i += 2) { const a = e.membres[i]; d = Math.min(d, (a.x - x) ** 2 + (a.z - z) ** 2); } if (d < m) { m = d; c = e; } } return c; }
  prochBati(b, r) { let m = r, c = null; const [x, z] = b.centre(); for (const e of this.batis) if (e.camp !== b.camp) { const d = Math.hypot(e.x - x, e.z - z) - e.r; if (d < m) { m = d; c = e; } } return c; }
  penser(b) {
    if (b.cible?.mort) { b.cible = null; if (b.ordre === 'attaquer') { b.ordre = 'garder'; const c = b.cav ? [b.x, b.z] : b.centre(); b.poste = pointLibre(...c); } }
    const portee = b.T.famille === 'arc' ? b.T.portee : 0;
    if (b.ordre === 'aube') return;
    if (b.ordre === 'garder' || b.ordre === 'assaut') {
      const r = portee || (b.cav ? 30 : b.ordre === 'assaut' ? 22 : 18); let c = this.proche(b, r) || (b.riposte && !b.riposte.mort ? b.riposte : null); b.riposte = null;
      if (c && b.ordre === 'garder' && !portee) { const [x, z] = c.centre(); if (Math.hypot(x - b.poste[0], z - b.poste[1]) > (b.cav ? 46 : 34)) c = null; }
      if (!c) c = this.prochBati(b, b.ordre === 'assaut' ? 15 : portee ? 30 : b.cav ? 14 : 12); if (c !== b.cible) { b.cible = c; b.passe = null; if (!c && b.ordre === 'garder' && !b.cav) { b.recaler(); b.route = chemin(b.x, b.z, ...b.poste); } if (!c && b.cav) b.route = chemin(b.x, b.z, ...(b.ordre === 'garder' ? b.poste : [b.x, b.z])); }
      if (!c && b.ordre === 'assaut' && !b.route.length) { b.recaler(); if (b.but.mort) b.but = this.donjon; const T = b.but === this.donjon ? [0, 113] : [b.but.x, b.but.z]; if (Math.hypot(b.x - T[0], b.z - T[1]) > 14) b.route = chemin(b.x, b.z, T[0] + (Math.abs(b.z) < 60 ? b.dec[0] : 0), T[1]); }
    }
  }
  menerInf(b, dt) {
    const T = b.T, c = b.cible; let but = null, v = 0; const [cx, cz] = b.centre();
    if (c && (b.ordre !== 'aller')) { const [x, z] = c.membres ? c.centre() : [c.x, c.z], d = Math.hypot(x - cx, z - cz) - (c.r || 0), arr = T.famille === 'arc' ? T.portee * .86 : 9; b.melee = d < (T.famille === 'arc' ? T.portee : 13); if (d > arr) { b.suivi = (b.suivi || 0) - dt; if (b.suivi <= 0) { b.suivi = .7; b.route = chemin(b.x, b.z, x, z); } } else b.route = []; } else b.melee = false;
    if (b.route.length) { but = b.route[0]; const dx = but[0] - b.x, dz = but[1] - b.z, d = Math.hypot(dx, dz), ret = Math.hypot(b.x - cx, b.z - cz); v = T.vit * borne(1.5 - ret / 7, .15, 1); if (d < 1) { b.route.shift(); if (!b.route.length && b.ordre === 'aller') { b.ordre = 'garder'; if (b.capFin !== undefined) b.cap = b.capFin; } } else { b.cap += borne(angle(Math.atan2(dx, dz) - b.cap), -2.6 * dt, 2.6 * dt); const p = Math.min(d, v * dt); b.x += dx / d * p; b.z += dz / d * p; } } b.v = v;
  }
  menerCav(b, dt) { // le meneur se conduit comme un cheval : il accélère, il s'incline, il ne tourne pas sur place
    const T = b.T, c = b.cible; let bx = null, bz, vm = T.vit * (b.bonus > 0 ? 1.12 : 1), frein = true; const [cx, cz] = b.centre();
    if (b.ordre !== 'aller' && b.ordre !== 'aube' && c) {
      if (!c.membres) { const d = Math.hypot(c.x - cx, c.z - cz) - c.r; b.melee = d < 7; if (d > 5) { b.suivi = (b.suivi || 0) - dt; if (b.suivi <= 0) { b.suivi = .8; b.route = chemin(b.x, b.z, c.x, c.z); } } else b.route = []; }
      else { b.melee = true; b.passeT = (b.passeT || 0) - dt; const [x, z] = c.centre(); if (!b.passe || b.passeT <= 0 || Math.hypot(b.passe[0] - b.x, b.passe[1] - b.z) < 5) { const d = Math.hypot(x - b.x, z - b.z) || 1; let ux = (x - b.x) / d, uz = (z - b.z) / d; const devant = Math.sin(b.cap) * ux + Math.cos(b.cap) * uz; if (d < 13 && devant < .6 && b.v > 4) { ux = Math.sin(b.cap); uz = Math.cos(b.cap); b.passe = pointLibre(b.x + ux * 16, b.z + uz * 16); } else b.passe = pointLibre(x + ux * 17, z + uz * 17); b.passeT = 6; b.route = d > 34 || !vue(b.x, b.z, x, z) ? chemin(b.x, b.z, x, z) : []; } if (!b.route.length) { [bx, bz] = b.passe; frein = false; } }
    } else b.melee = false;
    if (b.route.length) { [bx, bz] = b.route[0]; const d = Math.hypot(bx - b.x, bz - b.z), der = b.route.length === 1; if (d < (der ? 1.3 : 5)) { b.route.shift(); if (!b.route.length && b.ordre === 'aller') { b.ordre = 'garder'; b.poste = [b.x, b.z]; } } frein = der && b.ordre !== 'aube' && !(c && c.membres); }
    let vv = 0; if (bx !== null && bx !== undefined) { const dx = bx - b.x, dz = bz - b.z, d = Math.hypot(dx, dz), e = angle(Math.atan2(dx, dz) - b.cap), ret = Math.hypot(b.x - cx, b.z - cz) - (b.N > 1 ? 4 : 0); vv = frein ? Math.min(vm, Math.sqrt(2 * 3.4 * Math.max(0, d - .8)) + .6) : vm; if (Math.abs(e) > .8) vv = Math.min(vv, 6); if (Math.abs(e) > 1.8) vv = Math.min(vv, 3.4); vv *= borne(1.35 - ret / 14, .3, 1); const w = mel(2.4, 1.05, borne(b.v / 13, 0, 1)); b.cap += borne(e * 2.4, -w, w) * dt; }
    else if (b.capFin !== undefined && b.ordre === 'garder' && !c) b.cap += borne(angle(b.capFin - b.cap), -.9 * dt, .9 * dt);
    b.v += borne(vv - b.v, -8 * dt, 5 * dt); const nx = b.x + Math.sin(b.cap) * b.v * dt, nz = b.z + Math.cos(b.cap) * b.v * dt; if (!bloque(nx, nz)) { b.x = nx; b.z = nz; } else { b.v *= .8; const [q, s] = pointLibre(b.x, b.z); b.x += (q - b.x) * dt * 2; b.z += (s - b.z) * dt * 2; if (b.passe) b.passeT = 0; }
    if (b.passage) { b.passage -= dt; if (b.passage <= 0 || (!b.route.length && b.age > 8)) { if (b.parti) { this.bats.splice(this.bats.indexOf(b), 1); b.mort = true; } else { b.parti = true; b.passage = 14; b.route = chemin(b.x, b.z, Math.sign(b.x || 1) * 92, b.z); } } }
  }

  /* ----- le cheval ----- */
  cheval(a, b, dt) {
    a.rech -= dt; if (a.coup > 0) a.coup -= dt;
    const vite = b.v > 5.5, [ox, oz] = b.place(a.i, vite && b.N > 1), s = Math.sin(b.cap), c = Math.cos(b.cap); let tx = b.x + ox * c + oz * s, tz = b.z - ox * s + oz * c; if (bloque(tx, tz) || !estLibre(tx, tz)) { tx = b.x; tz = b.z; }
    const T = a.T, bon = b.bonus > 0 ? 1.12 : 1; let ennemi = null;
    if (b.melee && b.cible && !b.cible.membres) { const e = b.cible, an = Math.atan2(a.x - e.x, a.z - e.z) + .0, r = e.r + 1.8; tx = e.x + Math.sin(an + (a.i % 2 ? .15 : -.15)) * r; tz = e.z + Math.cos(an) * r; }
    let dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz), vv, cv;
    if (b.v > 1.2 && !(b.melee && !b.cible?.membres)) { const av = dx * s + dz * c; vv = borne(b.v + av * .95, 0, T.vit * bon * 1.22); cv = Math.atan2(dx + s * (4 + b.v * .55), dz + c * (4 + b.v * .55)); if (d > 14) { vv = T.vit * bon * 1.15; cv = Math.atan2(dx, dz); } }
    else { vv = d > .7 ? Math.min(T.vit * bon, Math.sqrt(5.2 * Math.max(0, d - .35))) : 0; cv = d > .7 ? Math.atan2(dx, dz) : b.melee && b.cible && !b.cible.membres ? Math.atan2(b.cible.x - a.x, b.cible.z - a.z) : b.cap; }
    if (a.cabre > 0 || a.stop > 0) vv = 0; a.stop = Math.max(0, (a.stop || 0) - dt);
    // séparation entre chevaux
    let px = 0, pz = 0; this.autour(a.x, a.z, 2.3, (m, q) => { if (m === a || m.camp !== a.camp) return; const l = Math.sqrt(q) + .01, R0 = m.bat.cav ? 2.2 : 1.5; if (l < R0) { const f = (R0 - l) / l; px += (a.x - m.x) * f; pz += (a.z - m.z) * f; } });
    let e = angle(cv - a.cap); if (px || pz) { const lat = px * Math.cos(a.cap) - pz * Math.sin(a.cap); e += borne(lat * .35, -.5, .5); if (px * Math.sin(a.cap) + pz * Math.cos(a.cap) < -.5) vv *= .82; }
    if (Math.abs(e) > 1.1) vv = Math.min(vv, Math.abs(e) > 2 ? 2.4 : 5); const wm = a.v < .4 ? 1.5 : mel(2.7, 1.25, borne(a.v / 13, 0, 1)), w = borne(e * 3.2, -wm, wm); if (vv === 0 && Math.abs(e) > .25 && a.v < .6) vv = .75;
    a.v += borne(vv - a.v, -8.5 * dt, 5.6 * dt); if (a.v < .02) a.v = 0; a.cap += w * dt; a.roul += (borne(-w * a.v * .030, -.30, .30) - a.roul) * Math.min(1, dt * 5);
    a.vx = Math.sin(a.cap) * a.v; a.vz = Math.cos(a.cap) * a.v; this.bouger(a, a.vx * dt + px * dt * 1.5, a.vz * dt + pz * dt * 1.5);
    const h1 = hauteur(a.x + Math.sin(a.cap) * 1.1, a.z + Math.cos(a.cap) * 1.1), h0 = hauteur(a.x - Math.sin(a.cap) * .9, a.z - Math.cos(a.cap) * .9); a.y += ((h1 + h0) / 2 - a.y) * Math.min(1, dt * 16); a.tang += (-Math.atan2(h1 - h0, 2) * .85 - a.tang) * Math.min(1, dt * 9);
    // allures
    const al = a.al, v = a.v; let n = v < .15 ? 'idle' : v < (al === 'walk' ? 2.7 : 2.2) ? 'walk' : v < (al === 'trot' ? 5.4 : 4.8) ? 'trot' : v < (al === 'canter' ? 8.6 : 7.8) ? 'canter' : 'gallop'; if (al === 'hit' && a.chB < .8) n = al; if (n !== al) this.allure(a, n);
    const fl = { idle: 0, walk: 1.95, trot: 2.75, canter: 4.1, gallop: 6.9 }[a.al] || 0; if (a.al === 'idle') a.chB += dt / 3.33; else if (a.al === 'hit') a.chB = Math.min(.99, a.chB + dt / 1.1); else { a.chB += v * dt / fl; a.chA += v * dt / fl; }
    a.foul = (a.foul || 0) + v * dt; if (v > 4.5 && a.foul > (v > 8 ? 1.7 : 2.6)) { a.foul = 0; const q = -.9 + R() * 1.6, X = a.x + Math.sin(a.cap) * q, Z = a.z + Math.cos(a.cap) * q; if (a.y < .12) this.fx.goutte(X, 0, Z, a.vx, a.vz); else { this.fx.poussiere(X, a.y, Z, a.vx, a.vz, v > 8 ? 1 : .7); if (v > 8 && R() < .7) this.fx.motte(X, a.y, Z, a.vx, a.vz); } }
    // cabrer
    if (a.veutCabrer !== undefined && a.v < 2.5) { a.veutCabrer -= dt; if (a.veutCabrer <= 0) { a.veutCabrer = undefined; a.cabre = 1.9; this.son.jouer('hennir', a.x, a.z); } } if (a.cabre > 0) a.cabre -= dt;
    // le choc de la charge
    const ux = Math.sin(a.cap), uz = Math.cos(a.cap); let md = T.portee ** 2;
    this.autour(a.x + ux * 1.0, a.z + uz * 1.0, 3.4, (m) => { if (m.camp === a.camp) return; const ex = m.x - a.x, ez = m.z - a.z, q = ex * ex + ez * ez, av = ex * ux + ez * uz, la = Math.abs(ex * uz - ez * ux); if (q < md || (m.T.geant && q < 16)) { md = q; ennemi = m; }
      if (a.v > 5.2 && av > -.4 && av < 2.0 && la < 1.05 && this.t - m.choc > .7 && !m.bat.cav) { m.choc = this.t; const herisse = m.T.pique && Math.sin(m.cap) * -ux + Math.cos(m.cap) * -uz > .35 && !(m.bat.peur > 0); const dg = (24 + a.v * 5.2) * (b.type === 'ysoline' ? 1.5 : 1);
        if (m.T.geant) { this.blesser(m, dg * 1.3, a, ux, uz); a.v *= .55; this.allure(a, 'hit', .1); }
        else if (herisse) { a.v *= .30; a.stop = .35; if (a.al !== 'hit') this.allure(a, 'hit', .12); this.blesser(a, 46, m, -ux * 2, -uz * 2); this.blesser(m, dg * .55, a, ux * 3, uz * 3); if (R() < .4 && m.pv > 0) this.projeter(m, ux, uz, 4); }
        else { const lat = Math.sign(ex * uz - ez * ux) || 1; this.projeter(m, ux * .85 + uz * lat * .35, uz * .85 - ux * lat * .35, 3.2 + a.v * .55); this.blesser(m, dg, a, ux * 3, uz * 3); a.v *= .955; this.fx.poussiere(m.x, a.y + .4, m.z, a.vx, a.vz, 1.1); this.secousse = Math.max(this.secousse, .12); }
        this.son.jouer('choc', m.x, m.z); } });
    if (b.melee && b.cible && !b.cible.membres && Math.hypot(b.cible.x - a.x, b.cible.z - a.z) < b.cible.r + 3.4) ennemi = b.cible;
    if (ennemi && a.rech <= 0 && a.v < 8.5 && a.etat === 'vif') { a.rech = T.cad * (.9 + R() * .3); a.coup = .95; a.clB = ''; this.anim(a, 'selleFrappe', .12); const m = ennemi; a.frappe = { m, t: .42, d: T.deg }; if (R() < .6) this.son.jouer('souffle', a.x, a.z); }
    this.frapper(a, dt);
    if (!(a.coup > 0)) this.anim(a, a.cri > 0 ? 'selleCri' : a.v > 7 && (b.melee || b.ordre === 'aube') && b.type !== 'ysoline' ? 'selleCharge' : a.v > 2.6 ? 'selleGalop' : 'selleRepos', .28, a.chB % 1); if (a.cri > 0) a.cri -= dt;
    if (a.clB === 'selleGalop' || a.clB === 'selleCharge') a.phB = a.chB; else if (a.clB === 'selleFrappe') a.phB = Math.min(.999, a.phB + dt / .95); else if (a.clB === 'selleCor') a.phB = Math.min(.999, a.phB + dt / 1.7); else a.phB += dt / (a.clB === 'selleCri' ? 1 : 3);
  }
  frapper(a, dt) { const f = a.frappe; if (!f) return; f.t -= dt; if (f.t > 0) return; a.frappe = null; const m = f.m; if (m.mort || m.etat === 'mort') return; const ux = Math.sin(a.cap), uz = Math.cos(a.cap); if (m.genre) { this.frapperBati(m, f.d * (a.bat?.cav ? .7 : 1.15), a); return; } if (Math.hypot(m.x - a.x, m.z - a.z) > a.T.portee + (m.T.geant ? 2.4 : 1.2)) return; let d = f.d * (.8 + R() * .4); if (a.T.contre && (m.T.geant || m.bat?.cav)) d *= a.T.contre; if (a.T.pique && m.bat?.cav) d *= 2.2; this.son.jouer(m.T?.geo === 'epee' || m.T?.geo === 'lance' ? (R() < .5 ? 'bouclier' : 'fer') : 'fer', m.x, m.z); if (R() < .5) this.fx.eclat(m.x, m.y + (m.bat?.cav ? 2 : 1.3), m.z);
    if (a.T.geant) { this.fx.boum(m.x, m.y, m.z, 9); this.son.jouer('choc', m.x, m.z); this.son.jouer('lourd', m.x, m.z); this.secousse = Math.max(this.secousse, .3); this.autour(m.x, m.z, 3, (q, l) => { if (q.camp === a.camp) return; const n = Math.sqrt(l) + .2; if (!q.bat.cav) this.projeter(q, (q.x - a.x) / 4, (q.z - a.z) / 4, 5); else if (q.al !== 'hit') this.allure(q, 'hit', .1); this.blesser(q, d * (l < 1 ? 1 : .55), a, ux * 4, uz * 4); }); return; }
    this.blesser(m, d, a, ux * 1.5, uz * 1.5); }
  frapperBati(b, d, src) { if (b.mort) return; if (src?.bat?.bonus > 0) d *= 1.5; b.pv -= d; b.touche = this.t; if (R() < .25) this.fx.eclat(src.x + Math.sin(src.cap) * 1.4, src.y + 1.4, src.z + Math.cos(src.cap) * 1.4); this.son.jouer('pierre', b.x, b.z); if (b.camp && (!this.alT || this.t - this.alT > 22)) { this.alT = this.t; this.dire('alerte', b.nom + ' est attaqué !'); this.dire('ping', [b.x, b.z]); } if (!b.camp && !b.sursaut && b.pv < b.max * .65) { b.sursaut = true; const L = b.genre === 'tour' ? [['piquier'], ['colosse', 'piquier'], ['colosse', 'colosse', 'pillard']][this.niv] : [['pillard'], ['pillard', 'piquier'], ['pillard', 'piquier', 'pillard']][this.niv]; L.forEach((t, i) => this.creer(t, 0, b.x + (i - (L.length - 1) / 2) * 8, b.z + b.r + 5, 0)); this.dire('alerte', b.genre === 'tour' ? 'La Tour de Cendre lâche ses derniers gardiens !' : 'Des défenseurs surgissent de l’antre !'); this.son.jouer('tambour'); } if (b.pv <= 0) this.detruire(b); }
  bouger(a, mx, mz) { const x = a.x + mx, z = a.z + mz; if (!bloque(x, z)) { a.x = x; a.z = z; } else if (!bloque(x, a.z)) a.x = x; else if (!bloque(a.x, z)) a.z = z; else if (bloque(a.x, a.z)) { const [q, s] = pointLibre(a.x, a.z), d = Math.hypot(q - a.x, s - a.z) || 1; a.x += (q - a.x) / d * .1; a.z += (s - a.z) / d * .1; } }

  /* ----- le fantassin ----- */
  fantassin(a, b, dt) {
    a.rech -= dt; if (a.coup > 0) a.coup -= dt; const T = a.T, arc = T.famille === 'arc'; let tx, tz, vv = T.vit * (b.bonus > 0 ? 1.15 : 1), cv = null, e = a.cible;
    if (b.peur > 0) { a.cible = e = null; const h = this.heros?.membres[0]; if (h) { const dx = a.x - h.x, dz = a.z - h.z, l = Math.hypot(dx, dz) || 1; tx = a.x + dx / l * 5; tz = a.z + dz / l * 5; } else { tx = a.x; tz = a.z; } }
    else if (b.melee && b.cible) {
      a.chx = (a.chx || 0) - dt; if (!e || e.etat !== 'vif' || e.pv <= 0 || e.mort || a.chx <= 0) { a.chx = .5 + R() * .3; e = null; let m = 1e9; if (!b.cible.membres) { this.autour(a.x, a.z, arc ? 16 : 6.5, (q, d) => { if (q.camp !== a.camp && d < m) { m = d; e = q; } }); e ??= b.cible; } else { for (const q of b.cible.membres) { if (q.etat !== 'vif') continue; const d = (q.x - a.x) ** 2 + (q.z - a.z) ** 2 + (arc ? R() * 200 : 0); if (d < m) { m = d; e = q; } } if (!arc) this.autour(a.x, a.z, 5, (q, d) => { if (q.camp !== a.camp && d < m) { m = d; e = q; } }); } a.cible = e; }
      if (e) { const ex = e.x - a.x, ez = e.z - a.z, d = Math.hypot(ex, ez), rr = (e.r || (e.T?.geant ? 1.4 : e.bat?.cav ? .8 : 0)), po = T.portee * a.ech ** .0; cv = Math.atan2(ex, ez);
        if (d - rr < po) { tx = a.x; tz = a.z; vv = 0; if (a.rech <= 0 && a.v < 1.5) { a.rech = T.cad * (.85 + R() * .3); const A = MVT[b.type].att, [cl, du, im] = A[R() * A.length | 0]; a.coup = a.duree = du; a.clB = ''; this.anim(a, cl, .12); if (arc) a.fleche = { e, t: im }; else { a.frappe = { m: e, t: im, d: T.deg }; if (R() < .5) this.son.jouer('souffle', a.x, a.z); } } }
        else { tx = a.x + ex / d * 3; tz = a.z + ez / d * 3; } }
    } else a.cible = null;
    if (tx === undefined) { const [ox, oz] = b.place(a.i), s = Math.sin(b.cap), c = Math.cos(b.cap); tx = b.x + ox * c + oz * s; tz = b.z - ox * s + oz * c; if (!estLibre(tx, tz)) { tx = b.x; tz = b.z; } }
    let dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz); if (d < .25) vv = 0; else if (!a.cible) vv = Math.min(vv * (d > 4 ? 1.25 : 1), d * 2.4);
    let wx = d > .01 ? dx / d * vv : 0, wz = d > .01 ? dz / d * vv : 0; const rs = T.geant ? 1.9 : 1.12; let px = 0, pz = 0; this.autour(a.x, a.z, rs + .5, (m, q) => { if (m === a) return; const l = Math.sqrt(q) + .01, r = m.bat.cav ? 1.25 : m.T.geant ? 1.9 : rs; if (l < r) { const f = (r - l) / l * (m.camp === a.camp ? 2.6 : 4); px += (a.x - m.x) * f; pz += (a.z - m.z) * f; } });
    a.vx += (wx + px - a.vx) * Math.min(1, dt * 9); a.vz += (wz + pz - a.vz) * Math.min(1, dt * 9); if (Math.abs(a.vx) + Math.abs(a.vz) < .12) a.vx = a.vz = 0; this.bouger(a, a.vx * dt, a.vz * dt); a.v = Math.hypot(a.vx, a.vz); a.y += (hauteur(a.x, a.z) - a.y) * Math.min(1, dt * 16);
    if (cv === null) cv = a.v > .7 ? Math.atan2(a.vx, a.vz) : b.cap; a.cap += borne(angle(cv - a.cap), -9 * dt, 9 * dt);
    if (a.fleche) { a.fleche.t -= dt; if (a.fleche.t <= 0) { const m = a.fleche.e; a.fleche = null; if (m && !m.mort && m.etat !== 'mort') m.genre ? this.tirerBati(a, m) : this.tirer(a.x + Math.sin(a.cap) * .7, a.y + 1.5, a.z + Math.cos(a.cap) * .7, m, T.deg, a); } } this.frapper(a, dt);
    if (!(a.coup > 0)) { const M = MVT[b.type]; this.anim(a, a.cri > 0 ? 'cri' : a.touche > 0 ? 'touche' : a.v > 2.6 ? M.course : a.v > .4 ? M.marche : b.melee || T.pique && b.garnison ? M.garde : M.repos, .2, a.v > .4 && PAS[a.clB] ? a.phB % 1 : R()); }; if (a.cri > 0) a.cri -= dt;
    a.touche = Math.max(0, (a.touche || 0) - dt); const c = a.clB; if (PAS[c]) a.phB += a.v * dt / PAS[c]; else if (a.coup > 0) a.phB = Math.min(.999, a.phB + dt / a.duree); else if (c === 'touche') a.phB = Math.min(.999, a.phB + dt / .33); else a.phB += dt / (c === 'cri' ? 1 : 2.5);
  }
  tirerBati(a, b) { const an = Math.atan2(a.x - b.x, a.z - b.z), x = b.x + Math.sin(an) * b.r * .8, z = b.z + Math.cos(an) * b.r * .8; this.son.jouer('arc', a.x, a.z); this.fx.fleche([a.x, a.y + 1.5, a.z], [x, hauteur(x, z) + 2 + R() * 3, z], .5 + Math.hypot(x - a.x, z - a.z) / 34, false, () => { if (!b.mort) this.frapperBati(b, a.T.deg * .5, a); }); }
  envol(a, dt) {
    if (a.etat === 'vol') { a.vy -= 15 * dt; a.ty += a.vy * dt; const x = a.x + a.vx * dt, z = a.z + a.vz * dt; if (!bloque(x, z)) { a.x = x; a.z = z; } a.y = hauteur(a.x, a.z); a.tang += a.spin * dt; a.phB += dt * 1.4; a.v = 0; if (a.ty <= 0 && a.vy < 0) { a.ty = 0; a.tang = 0; a.etat = a.pv > 0 ? 'terre' : 'mort'; a.t = 0; a.clB = a.pv > 0 ? 'releve' : 'mortB'; a.phB = a.pv > 0 ? 0 : .999; a.mx = 1; a.cap += Math.PI * 0; this.fx.poussiere(a.x, a.y, a.z, a.vx, a.vz, 1); a.vx = a.vz = 0; } }
    else if (a.etat === 'terre') { a.t += dt; if (a.t > .6) { a.phB += dt / 1.15; if (a.phB >= .97) { a.etat = 'vif'; a.phB = .97; this.anim(a, MVT[a.bat.type]?.garde || 'repos', .2); } } }
  }
  commun(a, dt) { a.eclat = Math.max(0, a.eclat - dt); if (a.mx < 1) a.mx = Math.min(1, a.mx + dt * (a.mvt || 6)); if (a.chM < 1) a.chM = Math.min(1, a.chM + dt * (a.cvt || 3)); if (a.etat === 'mort') { if (a.al === 'death') a.chB = Math.min(.999, a.chB + dt / 1.7); if (a.clB.startsWith('mort')) a.phB = Math.min(.999, a.phB + dt / (a.clB === 'mortA' ? 1.9 : 1.0) / (a.T.geant ? 1.5 : 1)); } }
  couleur(a) { return a.camp ? (a.T === TYPES.ysoline ? COUL.ysoline : a.T === TYPES.aube ? COUL.aube : COUL.joueur) : COUL.ennemi; }
}

/* ---------- mise en image ---------- */
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const CAPE = { epee: 0, lance: 0, arc: 3, cavalier: 1, ysoline: 2, pillard: 4, archerNoir: 4, colosse: 5 }; // piquiers : sans cape
export class Rendu {
  constructor(sc, ch, so, Troupe, q) {
    this.ch = ch; this.so = so; this.q = q; const n = q.chevaux; this.corpsC = ch.geos.map((g, i) => new Troupe(g, ch.mats[i], i ? n : 14, sc, i === 2)); const inv = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); this.ombres = new Troupe(ch.geos[2], [inv, ch.mats[2][1]], n, sc); this.ombres.mesh.receiveShadow = false; this.crins = new Troupe(ch.crins.geo, ch.crins.mats, n, sc);
    this.sol = {}; this.solO = {}; for (const k in so.geos) { const N = { ysoline: 2, colosse: 8, cavalier: 130 }[k] || 150; this.sol[k] = so.geos[k].map((g, i) => new Troupe(g, so.mats[k], i ? N : Math.min(N, q.detail < 1 ? 10 : 26), sc, i === 2)); this.solO[k] = new Troupe(so.geos[k][2], [inv, so.mats[k][1]], N, sc); this.solO[k].mesh.receiveShadow = false; }
    this.capes = { h: new Troupe(so.capes.h.geo, so.capes.h.mats, 260, sc), f: new Troupe(so.capes.f.geo, so.capes.f.mats, 2, sc) };
    this.toutes = [...this.corpsC, this.ombres, this.crins, ...Object.values(this.sol).flat(), ...Object.values(this.solO), this.capes.h, this.capes.f]; this.r = [0, 0, 0];
  }
  // image courante et suivante : entre deux poses, le mouvement est lissé
  img(C, cl, ph) { const c = C[cl]; if (!c) return 0; const p = c.loop ? ph - Math.floor(ph) : Math.min(.999, Math.max(0, ph)); return c.start + Math.min(c.n - 1, Math.floor(p * c.n)); }
  paire(C, clA, phA, clB, phB, mx) { const o = this.r; if (mx < 1) { o[0] = this.img(C, clA, phA); o[1] = this.img(C, clB, phB); o[2] = mx; return o; } const c = C[clB]; if (!c) { o[0] = o[1] = 0; o[2] = 1; return o; } const p = (c.loop ? phB - Math.floor(phB) : Math.min(.999, Math.max(0, phB))) * (c.loop ? c.n : c.n - 1), i = Math.floor(p); o[0] = c.start + i % c.n; o[1] = c.start + (c.loop ? (i + 1) % c.n : Math.min(c.n - 1, i + 1)); o[2] = p - i; return o; }
  dessiner(jeu, cam, fr) {
    for (const t of this.toutes) t.vider(); const C = this.ch.clips, As = this.ch.assise, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z; this.sph ??= new THREE.Sphere(); const zoom = Math.tan(cam.fov * Math.PI / 360) / .364;
    const un = a => {
      const m = ((a.x - cx) ** 2 + (a.y - cy) ** 2 + (a.z - cz) ** 2) * zoom * zoom; if (m < (a.T.geant ? 70 : 6) * zoom * zoom && !jeu.demo) return; if (m > 900) { V.set(a.x, a.y + 1, a.z); if (!fr.intersectsSphere(this.sph.set(V, 5))) return; }
      const co = jeu.couleur(a), g = Math.floor(co[1] * 255) + borne(co[2], .02, .97), has = a.id % 997, elan = borne((a.v || 0) / 12, .02, .97), vol = a.etat === 'vol' ? .6 : 0; let y = a.y + a.ty, x = a.x, z = a.z, tang = a.tang, cap = a.cap, roul = 0;
      if (a.T.cheval && !a.seul) {
        let cb = 0; if (a.cabre > 0) { const t = 1 - a.cabre / 1.9; cb = lisse(t, 0, .28) * (1 - lisse(t, .62, 1)); } const te = tang - cb * .82; let ax = x, ay = y, az = z; if (cb) { const p = -.72, r = p - Math.cos(te) * p; ax += Math.sin(cap) * r; az += Math.cos(cap) * r; ay += Math.sin(te) * p; }
        let [fa, fb, mx] = this.paire(C, a.alA, a.chA, a.al, a.chB, a.chM); if (cb > .02) { fa = fb; fb = C.jump.start + 5; mx = Math.max(cb * .8, 0); }
        const l = m < 500 * this.q.detail && this.corpsC[0].n < 14 ? 0 : m < 3800 * this.q.detail ? 1 : 2; if (l < 2) this.ombres.mettre(ax, ay, az, cap, te, a.roul, a.ech, 0, fa, fb, mx, has / 997, 0, 0, 0, has); this.corpsC[l].mettre(ax, ay, az, cap, te, a.roul, a.ech, a.eclat, fa, fb, mx, has / 997, a.robe, g, co[0], has + elan); if (m < 22000) this.crins.mettre(ax, ay, az, cap, te, a.roul, a.ech, 0, fa, fb, mx, has / 997, a.robe, g, co[0], has + elan);
        if (a.sansCavalier) return;
        const s = (k) => mel(As[fa * 4 + k], As[fb * 4 + k], mx); tang = te * .7 + s(2) * .55; roul = a.roul * .8; // assise du cavalier, dans le repère du cheval
        V.set(0, (s(0) + .02) * a.ech, (s(1) + .10) * a.ech).applyEuler(E.set(te, cap, a.roul, 'YXZ')); x = ax + V.x; y = ay + V.y; z = az + V.z;
        V.set(0, .95 * a.ech, 0).applyEuler(E.set(tang, cap, roul, 'YXZ')); x -= V.x; y -= V.y; z -= V.z;
      } else if (a.etat === 'vol') { const p = .95; x += -Math.sin(tang) * p * Math.sin(cap); z += -Math.sin(tang) * p * Math.cos(cap); y += p - Math.cos(tang) * p; }
      const k = a.T.geo, rg = this.so.rig(k), [f0, f1, mx] = this.paire(this.so.clips[k], a.clA, a.phA, a.clB, a.phB, a.mx), T = this.sol[k], gd = (a.T.geant ? 6 : 1) * this.q.detail, l = m < 190 * gd && T[0].n < T[0].max ? 0 : m < 1700 * gd ? 1 : 2, el = has + Math.max(elan, vol);
      T[l].mettre(x, y, z, cap, tang, roul, a.ech, a.eclat, f0, f1, mx, has / 997, 0, g, co[0], el); if (l < 2) this.solO[k].mettre(x, y, z, cap, tang, roul, a.ech, 0, f0, f1, mx, has / 997, 0, g, co[0], el);
      let cp = CAPE[k]; if (a.seul) cp = 0; if (cp !== undefined && m < 9000) this.capes[rg].mettre(x, y, z, cap, tang, roul, a.ech, 0, f0, f1, mx, has / 997, cp, g, co[0], el);
    };
    for (const b of jeu.bats) for (const a of b.membres) un(a); for (const a of jeu.corps) un(a); for (const d of jeu.figurants || []) un(d); for (const t of this.toutes) t.envoyer();
  }
}
