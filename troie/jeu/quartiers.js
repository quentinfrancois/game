// La cité a un plan : deux boulevards qui se croisent, le quartier des vivres et son moulin, le quartier des armes et son terrain d'exercice.
import { ILE } from './chapitre.js'; import * as THREE from '../lib/three.module.min.js';
import { hauteur, sol, cote, plan, BASE, LX, LZ, ENCEINTES } from './monde.js';
import { PLANS, Bati, matBati, amphore, PIERRE2, CALC2, MARBRE, BLANC, BOIS, BOISC, CHAUME, TOILE, TOILE2, BLEU, OR, TERRE } from './bati.js';
import { motifRue } from './modeles.js';
import { BATIS } from './cite.js';
import { surRoute, PAVE } from './reseau.js'; import { plaque, BORNES } from './panneaux.js'; import { routes, chemin, pointLibre } from './bataille.js';

const TAU = Math.PI * 2, S = Math.sin, C = Math.cos, R = Math.random;
Object.assign(BATIS, {
  meule: { nom: 'Moulin', cout: { bois: 90, pierre: 50 }, pv: 1500, temps: 18, r: 4.8, h: 9, forme: [], garde: 'nour', role: 'Huit champs rayonnent autour de lui et rendent un quart de plus. On y dépose le grain', cat: 'vivres' },
  champ: { nom: 'Champ du moulin', cout: { bois: 40 }, pv: 500, temps: 8, r: 5.4, h: 2, forme: [], role: 'Semé au pied du moulin, moissonné par deux habitants', cat: 'vivres' },
});
export const RAYON = 14.3, NB = 8;

/* ----- le moulin des îles : une tour chaulée, huit voiles ----- */
PLANS.meule = (B = new Bati()) => {
  B.fut(0, -.6, 0, 3.5, 3.3, 1.2, PIERRE2, 0, 22).fut(0, .6, 0, 2.75, 2.25, 5.6, BLANC, 8, 24).fut(0, 6.1, 0, 2.42, 2.42, .22, BOIS, 1, 22).fut(0, 6.3, 0, 2.75, .10, 2.5, CHAUME, 6, 20); for (let i = 0; i < 3; i++) B.boite(0, -.45 + i * .3, 4.1 - i * .34, 1.9, .3, .9, PIERRE2, 0);
  B.boite(0, .6, 2.62, 1.35, 2.15, .30, CALC2, 7).boite(0, .6, 2.72, 1.05, 1.95, .20, BOIS, 1); for (const a of [-1.15, 1.25, Math.PI]) { B.repere(S(a) * 2.42, 3.5, C(a) * 2.42, a).boite(0, 0, 0, .8, 1.0, .24, BLEU, 1).boite(0, .12, .08, .5, .74, .16, [.05, .04, .03], 3).boite(0, -.14, .06, 1.0, .14, .30, MARBRE, 3).fin(); }
  // les meules de rechange, le grain et les jarres
  B.repere(2.9, .72, 2.3, .5, 1.25).fut(0, 0, 0, .75, .75, .28, PIERRE2, 0, 16).fin(); B.repere(-2.7, .18, 2.9).fut(0, 0, 0, .78, .78, .30, PIERRE2, 0, 16).fut(0, .3, 0, .16, .16, .30, BOIS, 1, 8).fin(); for (const [x, z, k] of [[-3.5, 1.6, 1], [-3.9, 2.1, .9], [-3.4, 2.4, .8], [3.7, 1.2, 1], [3.4, .6, .9]]) B.fut(x, 0, z, .34 * k, .40 * k, .34, TOILE, 10, 9).fut(x, .34, z, .40 * k, .12 * k, .32, TOILE, 10, 9); amphore(B, 3.9, 0, 2.0, 1.1); amphore(B, 4.3, 0, 1.5, .9, TERRE);
  B.repere(0, 6.55, 1.6, 0, Math.PI / 2).fut(0, 0, 0, .20, .16, 1.55, BOIS, 1, 9).fin(); return B;
};
PLANS.voiles = (B = new Bati()) => {
  B.repere(0, 0, 0, 0, Math.PI / 2).fut(0, -.16, 0, .34, .26, .44, BOIS, 1, 12).fut(0, .28, 0, .14, .03, .5, OR, 3, 10).fin(); for (let k = 0; k < 8; k++) { B.repere(0, 0, 0, 0, 0, -k * TAU / 8).fut(0, .2, 0, .075, .045, 4.5, BOIS, 1, 6); const c = k % 2 ? TOILE : BLANC, a = [0, 4.35, .05], b = [0, 1.15, .05], d = [1.75, 3.35, .34], e = [.55, 1.30, .22]; B.quad(b, e, d, a, c, 10).quad(a, d, e, b, c, 10).fin(); }
  // le cordage qui tient les pointes
  for (let k = 0; k < 8; k++) { const a = k * TAU / 8, l = 2 * 4.6 * S(TAU / 16); B.repere(S(a + TAU / 16) * 4.6 * C(TAU / 16), C(a + TAU / 16) * 4.6 * C(TAU / 16), .02, 0, 0, -(a + TAU / 16)).boite(0, -.018, 0, l, .036, .036, BOISC, 3).fin(); } return B;
};
// un champ en éventail : murets bas, bornes, et selon la chance une meule de paille ou un épouvantail
PLANS.champ = (B = new Bati(), va = 0) => {
  const l = 3.55, L = 5.1; for (const s of [-1, 1]) for (let k = 0; k < 5; k++) B.boite(s * l, -.12, -L + 1.0 + k * 2.05, .34, .50 + .10 * S(k * 3 + s + va), 1.7, PIERRE2, 0, .9); for (let k = 0; k < 4; k++) B.boite(-l + .95 + k * 1.75, -.12, L, 1.5, .48 + .1 * C(k * 2 + va), .34, PIERRE2, 0, .9);
  if (va % 3 === 0) B.fut(l - .2, 0, L - .4, .85, .75, 1.1, CHAUME, 6, 10).fut(l - .2, 1.1, L - .4, .75, .05, .9, CHAUME, 6, 10); else if (va % 3 === 1) { B.fut(.8, 0, 1.4, .06, .05, 2.3, BOIS, 1, 6).boite(.8, 1.55, 1.4, 1.7, .08, .08, BOIS, 1).fut(.8, 1.0, 1.4, .34, .26, .75, TOILE2, 10, 8).fut(.8, 1.95, 1.4, .16, .18, .30, TERRE, 3, 9).fut(.8, 2.20, 1.4, .42, .04, .34, CHAUME, 6, 10); } else { for (const x of [-.9, -.3]) amphore(B, x, 0, L - .7, .9); B.fut(-l + .3, 0, L - .5, .42, .36, .5, BOISC, 1, 10); }
  return B;
};
// le terrain d'exercice : mannequins, cibles et râteliers
function exercice() {
  const B = new Bati(); for (const [x, z] of [[-5, -3.6], [-1.6, -4.6], [2, -4.4], [5.4, -3.2]]) B.repere(x, 0, z, x * .05).fut(0, 0, 0, .09, .08, 1.9, BOIS, 1, 6).boite(0, 1.35, 0, 1.3, .1, .1, BOIS, 1).fut(0, .75, 0, .30, .36, .85, CHAUME, 6, 9).fut(0, 1.72, 0, .17, .19, .34, TOILE2, 10, 9).boite(0, 1.0, .34, .62, .62, .07, BLEU, 3).fin();
  for (const s of [-1, 1]) B.repere(s * 7.6, 0, 1.2, -s * Math.PI / 2, -.10).fut(0, 0, 0, .06, .06, 1.6, BOIS, 1, 6).repere(0, 1.45, .1, 0, Math.PI / 2).fut(0, 0, 0, .72, .72, .16, CHAUME, 6, 16).fut(0, .16, 0, .46, .46, .03, BLANC, 3, 16).fut(0, .19, 0, .20, .20, .03, [.55, .10, .05], 3, 14).fin().fin();
  for (const s of [-1, 1]) { B.repere(s * 4.4, 0, 5.4); for (const x of [-1, 1]) B.boite(x, 0, 0, .12, 1.2, .12, BOIS, 1); B.boite(0, 1.0, 0, 2.3, .1, .12, BOIS, 1); for (let i = 0; i < 6; i++) B.repere(-.85 + i * .34, 0, .12, 0, -.10).fut(0, 0, 0, .028, .028, 2.5, BOISC, 1, 5).fut(0, 2.5, 0, .07, .005, .30, [.72, .62, .42], 3, 5).fin(); B.fin(); }
  return B;
}
// la borne d'un quartier : une stèle de marbre
function borne() { const B = new Bati(); B.boite(0, -.4, 0, 3.0, .72, 1.1, CALC2, 7).boite(0, .3, 0, 2.5, 1.25, .46, MARBRE, 3).boite(0, 1.55, 0, 2.75, .16, .62, MARBRE, 3); for (const s of [-1, 0, 1]) B.repere(s * 1.05, 1.7, 0, 0, 0, -s * .45).fut(0, 0, 0, .06, .15, .34, s ? MARBRE : OR, 3, 7).fin(); return B; }

export const Quartiers = {
  /* ----- fonder la cité selon le plan ----- */
  fonderQuartiers() {
    this.plan = 1; const P = plan(this), g = this.grec;
    const poser = (k, x, z, ry, max = 26) => { const q = this.pres(k, x, z, max); return q && this.construire(k, ...q, ry ?? this.orienter(k, ...q), true); };
    this.embellir(0); const m = this.construire('meule', ...P.moulin, 0, true); for (const k of [0, 3, 4, 7]) this.semerChamp(m, k, true);
    // le quartier des armes borde le boulevard ; de l'autre côté du croisement, le peuple
    const front = P.vz + (g ? -12.6 : 12.6); if (g) { this.fonderFort(['caserne', 'archerie', 'haras']); poser('maison', 28, front); poser('maison', 66, front - .5); poser('entrepot', -75, 234, -.9); poser('entrepot', -88, 200, Math.PI / 2); poser('ecole', -31, 228, Math.PI); poser('maison', 30, 226); poser('maison', 50, 230); poser('maison', -53, 227); poser('maison', 72, 228); poser('statue', 13, 201.5); }
    else { this.fonderFort(['caserne', 'archerie', 'haras']); poser('maison', 26, front); poser('maison', 58, front + .5); poser('entrepot', -66, -112, .9); poser('entrepot', -82, -88, Math.PI / 2); poser('ecole', -44, -114, 0); poser('maison', 28, -114); poser('maison', 50, -112); poser('maison', -20, -108); poser('statue', 13, -89.5); }
    this.eclaircir(); this.ceindre(); this.embellir(this.palier || 0);
  },
  // les boulevards, le terrain d'exercice et les bornes : refaits à l'identique à chaque reprise
  tracerPlan(palier = 0) {
    if (!this.plan) return; const P = plan(this), M = this.M, W = 4.3, rues = [[P.vz, ...P.x, 9.5], ...(P.rues || []).map(z => [z, ...P.xr, 13.5])]; for (const [z, a, b, r] of rues) { M.paver([a, z], [-3, z], W); M.paver([3, z], [b, z], W); M.placette(0, z, r); } const D = this.donjon, bord = this.grec ? Math.ceil(ENCEINTES[1].portes[0][1]) : -53, pave = (x0, x1, z0, z1) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const k = (z + LZ) * (LX * 2 + 1) + x + LX; if (!PAVE[k]) { PAVE[k] = 1; routes.noter(x, z); } } }; if (!this.bvd_) { for (const [z, a, b] of rues) pave(a, b, z - 3, z + 3); pave(-4, 4, Math.min(D.z + BASE.face * 14, bord), Math.max(D.z + BASE.face * 14, bord)); } if (this.bvd_) { this.M.detacher(this.bvd_); this.sc.remove(this.bvd_); this.bvd_.geometry.dispose(); }
    const B = new Bati(), T = [['cypres', 'cratere', 'fleurs', 'laurier'], ['cypres', 'cratere', 'laurier', 'banc'], ['cypres', 'fleurs', 'cratere', 'cypres', 'banc'], ['colonne', 'cypres', 'dieu', 'fleurs'], ['colonne', 'dieu', 'cypres', 'colonne', 'fleurs']][Math.min(4, palier)], libre = (x, z) => !this.batis.some(q => q.camp && (q.trace ? Math.hypot(q.x - x, q.z - z) < 3.6 || q.a && q.b && [q.a, q.b].some(p => Math.hypot(p[0] - x, p[1] - z) < 3) : !q.tourDe && Math.hypot(q.x - x, q.z - z) < q.r + 1.0)) && sol(x, z) > 1;
    let n = 0; for (const [vz, a, b] of rues) for (let x = vz === P.vz ? 15 : 19; x < 96; x += 9.2, n++) for (const e of [-1, 1]) for (const s of [-1, 1]) { const X = e * x, Z = vz + s * (W + .15); const mo = T[(n + (s > 0 ? 1 : 0)) % T.length]; if (X > a + 5 && X < b - 5 && libre(X, Z)) { motifRue(B, mo, X, hauteur(X, Z), Z, s > 0 ? Math.PI / 2 : -Math.PI / 2, n + (s > 0 ? 2 : 0)); } }
    const m = this.bvd_ = new THREE.Mesh(B.geo(), matBati); m.castShadow = m.receiveShadow = true; this.sc.add(m); M.fixer(m); if (this.camp_) return;
    // une allée vers le moulin et vers le terrain, un verger d'oliviers sous le rempart
    const [mx, mz] = P.moulin, [ex, ez] = P.place, s = Math.sign(mz - P.vz); M.venelle([mx, P.vz + s * 4], [mx, mz - s * 5], 2.0); { const s = Math.sign(ez - P.vz); M.venelle([ex, P.vz + s * 4], [ex, ez - s * 7], 2.2); }
    { const L = []; for (let i = 0; i < 9; i++) for (let k = 0; k < 2; k++) { const x = P.vivres[0] + 6 + i * 3.4 + (k ? 1.7 : 0), z = P.vz + s * (14 + k * 5.4 + i % 2 * .8); if (Math.hypot(x - mx, z - mz) > 21 && x < mx) L.push([x, z, i % 3 ? 'olivier1' : 'olivier2', ((i * 7 + k * 3) % 10) / 10]); } for (const [x, z, e, t] of L) if (!this.batis.some(b => !b.trace && Math.hypot(b.x - x, b.z - z) < b.r + 2)) (this.verger ??= []).push({ x, z, t: this.semerArbres([[0, 0, e, t]], x, hauteur(x, z), z, 0, .72) }); } M.preparer(ex, ez, 9); const c = this.camp_ = new THREE.Mesh(exercice().geo(), matBati); c.position.set(ex, hauteur(ex, ez), ez); c.castShadow = c.receiveShadow = true; this.sc.add(c); M.fixer(c);
    const g = borne().geo(); this.bornes = [['vivres', -9.6], ['armes', 9.6]].map(([k, x]) => { const z = P.vz - 7.4, q = new THREE.Mesh(g, matBati); q.position.set(x, hauteur(x, z), z); q.castShadow = q.receiveShadow = true; this.sc.add(q); M.fixer(q); const t = plaque('q' + k, BORNES[k]); t.scale.set(.76, .92, .5); t.position.set(x, q.position.y + .92, z + .23); t.userData.mobile = true; this.sc.add(t); return { k, x, z, y: q.position.y }; });
  },
  essarter(x, z, r) { if (this.verger) this.verger = this.verger.filter(v => Math.hypot(v.x - x, v.z - z) > r || (this.oterArbres(v.t), false)); },
  // ces terres restent libres pour le grain et pour les armes
  horsPlan(rect) { if (!this.plan) return; const P = plan(this); rect(...P.vivres); rect(...P.armes); },

  /* ----- huit champs autour d'un moulin ----- */
  places(m) {
    return Array.from({ length: NB }, (_, k) => { const a = m.ry + (k + .5) * TAU / NB, x = m.x + S(a) * RAYON, z = m.z + C(a) * RAYON, pris = this.batis.find(b => b.genre === 'champ' && !b.mort && Math.hypot(b.x - x, b.z - z) < 2.5); let no = ''; if (!pris) {
      if (z > cote(x) - 13) no = 'Trop près de la mer'; for (const b of this.batis) if (b !== m && b.genre !== 'champ' && Math.hypot(b.x - x, b.z - z) < (b.trace ? 5.6 : b.genre === 'donjon' ? 18 : b.r + 5)) { no = 'La place est prise'; break; } if (!no) for (const q of [...this.M.mines, ...this.M.carrieres]) if (Math.hypot(q.x - x, q.z - z) < 9) no = 'Un gisement gêne'; if (!no) { let u = 99, v = -99; for (let i = 0; i < 8; i++) { const h = sol(x + S(i) * 4, z + C(i) * 4); u = Math.min(u, h); v = Math.max(v, h); } if (u < .8) no = 'Trop près de l’eau'; else if (v - u > 3.6) no = 'Trop en pente'; } } return { k, x, z, a, b: pris, no }; });
  },
  semerChamp(m, k, gratuit) { const q = m && this.places(m)[k]; if (!q || q.b || q.no && !gratuit) return null; if (!gratuit && this.manque(BATIS.champ.cout)) return null; if (!gratuit) this.payer(BATIS.champ.cout); return this.construire('champ', Math.round(q.x * 10) / 10, Math.round(q.z * 10) / 10, q.a, gratuit ? true : 'chantier'); },
  moulinPres(x, z, d = RAYON + 9) { let r = null; for (const b of this.batis) if (b.genre === 'meule' && b.camp && b.pret && !b.mort) { const l = Math.hypot(b.x - x, b.z - z); if (l < d) { d = l; r = b; } } return r; },
  // au doigt, un champ posé près d'un moulin vient se ranger autour de lui
  aimanter(x, z) { const m = this.moulinPres(x, z); if (!m) return null; let r = null, d = 12; for (const q of this.places(m)) if (!q.b && !q.no) { const l = Math.hypot(q.x - x, q.z - z); if (l < d) { d = l; r = q; } } return r && [m, r]; },
  tournerVoiles(dt) { const v = .35 + .65 * (1 - (this.veille || 0)); for (const b of this.batis) if (b.voiles) b.voiles.rotation.z -= dt * v * (.8 + .25 * S(this.t * .3 + b.x)); },

  // un ouvrier coincé contre un mur ou une porte : on refait sa route, puis on change d'arbre, puis on le sort de là
  degripper(b, a, dt) {
    if (this.tisFige || (b.tB = (b.tB || 0) + dt) < 2.2) return; b.tB = 0; const [x, z] = b.pA || [a.x + 9, a.z], d = Math.hypot(a.x - x, a.z - z), e = Math.hypot(b.x - a.x, b.z - a.z); b.pA = [a.x, a.z]; if (d > 1.1 || e < 2.2) { b.coi = 0; return; }
    b.coi = (b.coi || 0) + 1; if (b.coi > 2) { [a.x, a.z] = pointLibre(b.x, b.z); a.y = hauteur(a.x, a.z); a.det = a.suite = null; b.coi = 0; return; } const s = b.tache?.src; if (b.coi > 1 && s && b.phase === 'va' && s.esp) { s.hors = this.t + 150; b.tache.src = null; } const f = b.route.length ? b.route[b.route.length - 1] : null; [b.x, b.z] = pointLibre(a.x, a.z); a.det = a.suite = null; b.but_ = null; b.essai = 0; b.route = f && b.ordre === 'aller' ? chemin(b.x, b.z, ...f, 1) : [];
  },
  /* ----- les habitants à cheval ----- */
  // sur un boulevard et pour un long trajet, l'ouvrier prend un cheval des écuries
  monture(b, dt) {
    const a = b.membres[0]; if (!a) return; if (a.monte) this.trotter_(a, dt); if ((b.tM = (b.tM ?? R()) - dt) > 0) return; b.tM = .4; if (this.nEc_ === undefined || this.t - this.tEc_ > 3) { this.tEc_ = this.t; this.nEc_ = this.batis.some(q => q.genre === 'haras' && q.camp && q.pret); }
    let l = 0, x = a.x, z = a.z; for (const [u, v] of b.route) { l += Math.hypot(u - x, v - z); x = u; z = v; if (l > 60) break; } const peut = this.nEc_ && !a.panique && !a.sur && !(b.fuite > 0) && a.etat === 'vif'; if (a.monte ? !peut || l < 4.5 : peut && l > 38 && surRoute(a.x, a.z) && a.v > 1) { a.monte = !a.monte; if (a.monte) { a.al = a.alA = 'walk'; a.chB = 0; a.robe = 1 + (b.id * 7) % 5; a.robe = [1, 2, 4, 0, 6][b.id % 5]; if (R() < .3) this.son.jouer('hennir', a.x, a.z); } else { a.tang = a.roul = 0; a.clB = ''; } for (let i = 0; i < 4; i++) this.fx.poussiere(a.x, a.y, a.z, 0, 0, .7); }
  },
  trotter_(a, dt) {
    const v = a.v, al = a.al, n = v < .15 ? 'idle' : v < (al === 'walk' ? 2.7 : 2.2) ? 'walk' : v < (al === 'trot' ? 5.4 : 4.8) ? 'trot' : v < (al === 'canter' ? 8.6 : 7.8) ? 'canter' : 'gallop'; if (n !== al) this.allure(a, n); const fl = { walk: 1.95, trot: 2.75, canter: 4.1, gallop: 6.9 }[a.al]; if (fl) { a.chB += v * dt / fl; a.chA += v * dt / fl; } else a.chB += dt / 3.33; const h1 = hauteur(a.x + S(a.cap) * 1.1, a.z + C(a.cap) * 1.1), h0 = hauteur(a.x - S(a.cap) * .9, a.z - C(a.cap) * .9); a.tang += (-Math.atan2(h1 - h0, 2) * .85 - a.tang) * Math.min(1, dt * 9); this.anim(a, v > 2.6 ? 'selleGalop' : 'selleRepos', .28, a.chB % 1); if (a.clB === 'selleGalop') a.phB = a.chB; else a.phB += dt / 3;
    a.foul = (a.foul || 0) + v * dt; if (v > 4.5 && a.foul > 3) { a.foul = 0; this.fx.sillage(a.x - S(a.cap) * .9, a.y, a.z - C(a.cap) * .9, a.vx, a.vz, .5, 1); }
  },
};

/* ----- la fiche du moulin ----- */
export const Meunier = {
  ficheMoulin(j, b, ligne) {
    const L = j.places(b), n = L.filter(q => q.b).length, li = L.filter(q => !q.b && !q.no).length, m = j.manque(BATIS.champ.cout), pris = j.pris(), tr = L.reduce((s, q) => s + (q.b ? pris.get(q.b) || 0 : 0), 0);
    const part = (q, i) => { const a = q.a - Math.PI / 8 + .07, z = q.a + Math.PI / 8 - .07, p = (t, r) => `${(60 + S(t) * r).toFixed(1)} ${(60 + C(t) * r).toFixed(1)}`, w = q.b ? Math.min(2, pris.get(q.b) || 0) : 0; return `<path d="M${p(a, 20)}L${p(a, 54)}A54 54 0 0 0 ${p(z, 54)}L${p(z, 20)}Z" class="${q.b ? q.b.pret ? 'ble' : 'seme' : q.no ? 'non' : 'libre'}"/>` + (w ? Array.from({ length: w }, (_, k) => `<circle cx="${(60 + S(q.a + (k - (w - 1) / 2) * .26) * 39).toFixed(1)}" cy="${(60 + C(q.a + (k - (w - 1) / 2) * .26) * 39).toFixed(1)}" r="3.6"/>`).join('') : '') + (i < 0 ? '' : ''); };
    return `<div class="meunier"><svg viewBox="0 0 120 120" aria-hidden="true">${L.map(part).join('')}<circle cx="60" cy="60" r="13" class="tour"/></svg><div><b>${n} champ${n > 1 ? 's' : ''} sur ${NB}</b><small>${tr} moissonneur${tr > 1 ? 's' : ''}, deux par champ. Le grain rend un quart de plus.</small></div></div>` + (li ? ligne('ble', 'Semer un champ', 'À la prochaine place libre autour du moulin', BATIS.champ.cout, 'semer', m) + (li > 1 ? ligne('ble', `Semer les ${li} places libres`, 'Les habitants libres s’en chargent un à un', { bois: BATIS.champ.cout.bois * li }, 'semerTout', j.manque({ bois: BATIS.champ.cout.bois * li })) : '') : '<p>Toutes les places sont prises.</p>');
  },
  semerAutour(b, tout) { const j = this.jeu, L = j.places(b).filter(q => !q.b && !q.no).sort((p, q) => Math.abs(p.k - 3.5) - Math.abs(q.k - 3.5)); let n = 0; for (const q of tout ? L : L.slice(0, 1)) { const c = j.semerChamp(b, q.k); if (!c) break; this.batisseurs(c.x, c.z, 1).forEach(v => { v.ordre = 'garder'; v.route = []; j.batir(v, c); }); n++; } this.son.jouer(n ? 'chantier' : 'non'); return n; },
};
