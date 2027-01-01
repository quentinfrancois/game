// Les créatures de légende : elles vivent au loin, chacune dans son repaire. Le héros les affaiblit, les calme d'un geste, et elles le suivent.
import { hauteur, sol, bloque, fleuve, bois, BASE, TROIE, MOULINS, CARRIERES, MINES, SOURCES, LIEUX, MYSTERES, ALLIES, HAUTEURS, PONT, large, BX, BZ } from './monde.js';
import { chemin, droit, separes } from './bataille.js';
import { ILE } from './chapitre.js';
import { brume } from './brume.js';

const R = Math.random, S = Math.sin, C = Math.cos, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v, mel = (a, b, t) => a + (b - a) * t, loin = (a, b, x, z) => Math.hypot(a - x, b - z), angle = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
export const CREATURES = {
  pegase: { nom: 'Pégase', titre: 'Le cheval ailé', dit: 'Né du sang de Méduse, il porte la foudre de Zeus. Bellérophon l’approcha seul, une bride d’or à la main.', indice: 'Il s’envole devant les armées. Approche avec ton héros, seul.', gain: 'Ton héros peut le monter et voler par-dessus les murs et les fleuves.', don: 'Monter Pégase', repos: 0 },
  lion: { nom: 'Le lion de Némée', titre: 'La bête à la peau d’airain', dit: 'Nul fer n’entame son cuir. Héraclès brisa sa massue sur lui avant d’en venir aux mains.', indice: 'Viens avec ton héros et quelques troupes solides : il faut l’épuiser avant de le calmer.', gain: 'Presque rien ne le blesse, et son rugissement met les rangs ennemis en fuite.', don: 'Rugir', repos: 34 },
  cerbere: { nom: 'Cerbère', titre: 'Le chien des Enfers', dit: 'Trois têtes gardent la porte d’Hadès. Orphée l’endormit d’une chanson, Psyché d’un gâteau de miel.', indice: 'Viens avec ton héros et quelques troupes solides : il faut l’épuiser avant de le calmer.', gain: 'Ses trois gueules mordent ensemble et crachent le feu.', don: 'Flammes', repos: 30 },
  minotaure: { nom: 'Le Minotaure', titre: 'Le fils du taureau de Crète', dit: 'On l’enferma dans un labyrinthe pour ne plus voir sa peine. Thésée retrouva la sortie grâce au fil d’Ariane.', indice: 'Bats-le, et il combattra pour toi.', gain: 'Il charge tête baissée et enfonce portes et murailles.', don: 'Charger', repos: 26 },
};
export const ORDRE_C = Object.keys(CREATURES);
export const TYPES_C = {
  pegase:    { nom: 'Pégase', famille: 'cav', geo: 'cavalier', n: 1, pv: 2600, deg: 120, vit: 13, portee: 4, cad: 2, cheval: 1, echelle: 1.52, creature: 'pegase', pop: 3, cmd: 0, cout: 0 },
  lion:      { nom: 'Le lion de Némée', famille: 'inf', geo: 'cyclope', n: 1, pv: 7800, deg: 130, vit: 9.5, portee: 5.2, cad: 2.1, echelle: 3.3, geant: 1, creature: 'lion', pop: 6, cmd: 0, cout: 0 },
  cerbere:   { nom: 'Cerbère', famille: 'inf', geo: 'cyclope', n: 1, pv: 10500, deg: 120, vit: 8.2, portee: 5.6, cad: 1.9, echelle: 3.9, geant: 1, creature: 'cerbere', pop: 7, cmd: 0, cout: 0 },
  minotaure: { nom: 'Le Minotaure', famille: 'inf', geo: 'minotaure', n: 1, pv: 11000, deg: 165, vit: 4.4, portee: 13.5, cad: 1.7, echelle: 9.4, geant: 1, creature: 'minotaure', pop: 7, cmd: 0, cout: 0 },
};
// longueur d'une foulée, pour une bête haute d'un mètre
const FOULEE_C = { lion: { pas: 1.15, course: 2.9 }, cerbere: { pas: 1.5, course: 2.05 } }, GENE = b => 2.2;
const vivante = b => b && !b.mort && b.membres?.length;

/* ---------- où vivent-elles ? ---------- */
function repaires(jeu) {
  const P = [[TROIE.x, TROIE.z, ILE ? 112 : 124], [BASE.x, BASE.z, 122], ...ALLIES.map(a => [a.x, a.z, 46]), ...MYSTERES.map(m => [m.x, m.z, m.r + 20]), ...MOULINS.map(m => [m[0], m[1], 26]), ...SOURCES.map(m => [m[0], m[1], 24]), ...MINES.map(m => [m[0], m[1], 22]), ...CARRIERES.map(m => [m[0], m[1], 20]), ...LIEUX.map(m => [m.x, m.z, 24]), [PONT.x, PONT.z, 34]], L = [];
  const juste = (x, z) => { if (P.some(([a, b, r]) => loin(a, b, x, z) < r) || fleuve(x, z) < 16 || Math.max(bois(x, z), bois(x + 6, z), bois(x - 6, z), bois(x, z + 6)) > .42 || sol(x, z) < 1.2 || ILE && -large(x, z) < 22) return -1; let g = 0; for (let r = 3; r <= 11; r += 4) for (let i = 0; i < 10; i++) if (bloque(x + C(i / 10 * TAU) * r, z + S(i / 10 * TAU) * r)) g++; const h = hauteur(x, z); for (let i = 0; i < 6; i++) if (Math.abs(hauteur(x + C(i) * 7, z + S(i) * 7) - h) > 2.2) g += 3; return g > 8 || separes(BASE.donjon[0], BASE.donjon[1] - 14 * (BASE.face < 0 ? 1 : -1), x, z, 1) && !ILE && false ? -1 : g; };
  const T = []; for (let x = -BX + 22; x < BX - 20; x += 9) for (let z = -BZ + 70; z < BZ - 60; z += 9) { const g = juste(x, z); if (g >= 0) T.push([x, z, g]); }
  // le plus dégagé d'abord, puis toujours loin des précédents
  for (let k = 0; k < 4 && T.length; k++) { let m = -1e9, r = null; for (const q of T) { const d = L.length ? Math.min(...L.map(p => loin(p[0], p[1], q[0], q[1]))) : 120, v = Math.min(d, 170) - q[2] * 5 - Math.abs(loin(q[0], q[1], BASE.x, BASE.z) - [185, 215, 300, 260][k]) * .45; if (v > m) { m = v; r = q; } } L.push(r); }
  return L;
}

export const Betail = {
  /* ----- naissance, sauvegarde ----- */
  preparerCreatures(o) {
    this.creatures = []; if (this.tisFige) return; const L = ILE ? [] : (o || repaires(this).slice(0, 1).map(([x, z]) => ({ k: 'minotaure', x, z, etat: 0, xp: 0 }))).filter(q => q.k === 'minotaure'); // une seule créature : le Minotaure, à Troie. L'île a Polyphème
    L.forEach((q, n) => { const c = { ...q, n, att: q.att || 0, monte: false }; this.creatures.push(c); if (c.etat < 2) { if (!(c.att > 0)) this.lacherSauvage(c); } else { const p = q.p || [c.x, c.z, 1]; if (q.monte && this.heros) { c.b = null; this.enfourcher(c, true); } else this.placerAmie(c, p[0], p[1], p[2]); } });
  },
  photoCreatures() { return (this.creatures || []).map(c => { const a = c.b?.membres?.[0], q = { k: c.k, x: Math.round(c.x), z: Math.round(c.z), etat: c.etat, xp: c.xp || 0 }; if (c.att > 0) q.att = Math.round(c.att); if (c.etat === 2) { if (c.monte) q.monte = 1; else if (a) q.p = [Math.round(a.x), Math.round(a.z), +(a.pv / a.T.pv).toFixed(2)]; } return q; }); },
  lacherSauvage(c) { const b = this.creer(c.k, 0, c.x, c.z, R() * TAU); b.crea = c.n; b.sauvage = true; b.garnison = false; b.ordre = 'garder'; b.poste = [c.x, c.z]; b.paix = c.k === 'pegase'; b.muet = 1; c.b = b; this.vetir(b); return b; },
  placerAmie(c, x, z, pv = 1) { const b = this.creer(c.k, 1, x, z, 0); b.crea = c.n; b.ordre = 'garder'; b.poste = [b.x, b.z]; b.mode = ''; b.suit = true; b.membres[0].pv = b.T.pv * borne(pv, .1, 1); c.b = b; this.vetir(b); return b; },
  // l'allure de départ de chacune, et sa taille selon l'âge
  vetir(b) { const a = b.membres[0], c = this.creatures[b.crea], g = this.rangC(c); a.ech = b.T.echelle * (b.sauvage ? 1 : [.94, 1.06, 1.18][g]); a.sou = [R() * 6, 0, 0, 0]; if (b.type === 'pegase') { a.robe = 5; a.nu = true; a.sansCavalier = true; a.aile = { o: 0, a: 0, b: 0, ph: 0 }; a.al = a.alA = 'idle'; } else if (b.type === 'minotaure') a.clA = a.clB = 'gRepos'; else a.clA = a.clB = 'repos'; },
  rangC(c) { const x = c?.xp || 0; return x >= 45 ? 2 : x >= 14 ? 1 : 0; },
  creatureDe(b) { return b?.crea !== undefined ? this.creatures?.[b.crea] : null; },

  /* ----- à chaque instant ----- */
  veillerCreatures(dt) {
    if (!this.creatures) return;
    // un berger rapporte la première trace ; les autres se découvrent en explorant
    if (!this.berger_ && this.t > (ILE ? 40 : 150)) { this.berger_ = true; if (!this.creatures.some(c => c.etat)) { const c = [...this.creatures].sort((a, b) => loin(a.x, a.z, BASE.x, BASE.z) - loin(b.x, b.z, BASE.x, BASE.z))[0]; if (c) brume.devoiler(c.x, c.z, 24); } }
    for (const c of this.creatures) {
      if (!c.etat && brume.connu(c.x, c.z)) { c.etat = 1; if (this.t > 2) { this.dire('creature', [c.n, 'trace']); this.gloire = Math.min(100, this.gloire + 5); } }
      if (c.etat < 2 && vivante(c.b) && c.b.faible > 0 && !this.tisFige) { if ((c.plie = (c.plie || 0) + dt) > 2.4) { c.plie = 0; this.apprivoiser_(c.n); } } if (c.att > 0 && !this.gb) { c.att -= dt; if (c.att <= 0 && c.etat < 2 && !vivante(c.b)) this.lacherSauvage(c); } if (c.repos > 0) c.repos -= dt; if (c.k === 'pegase' && c.monte && !vivante(this.heros)) { c.monte = false; const h = this.lieuChute_ || [c.x, c.z]; this.placerAmie(c, ...h, .8); }
    }
  },
  // celle que le héros peut calmer maintenant
  aCalmer() { return null; const h = this.heros; if (!vivante(h) || !this.creatures) return null; const q = h.membres[0]; for (const c of this.creatures) { const b = c.b; if (c.etat < 2 && vivante(b) && b.faible > 0) { const a = b.membres[0]; if (loin(a.x, a.z, q.x, q.z) < 24) return b; } } return null; },
  // elle n'en peut plus : elle ne meurt pas, elle attend
  faiblir(b) { if (b.faible > 0) return; b.faible = 20; b.paix = true; b.cible = null; b.route = []; b.coup_ = null; for (const e of this.bats) if (e.cible === b) { e.cible = null; e.riposte = null; for (const a of e.membres) a.cible = null; } const a = b.membres[0]; this.fx.onde(a.x, a.z, 12, [1, .84, .42], 1.4); this.secousse = Math.max(this.secousse, .3); this.dire('creature', [b.crea, 'faible']); },
  // un tour de bride : elle se cabre, recule, et il faut la suivre
  regimber(b) { const a = b.membres[0]; if (!a) return; const t = R() * TAU; b.bond = { t: 0, d: .55, x0: a.x, z0: a.z, x1: a.x, z1: a.z }; for (let k = 0; k < 8; k++) { const x = a.x + S(t + k * .8) * 5, z = a.z + C(t + k * .8) * 5; if (!bloque(x, z) && droit(a.x, a.z, x, z)) { b.bond.x1 = x; b.bond.z1 = z; break; } } b.faible = Math.max(b.faible, 9); this.fx.boum(a.x, a.y, a.z, 8); },
  apprivoiser_(n) {
    const c = this.creatures?.[n], b = c?.b; if (!b || c.etat === 2 || !vivante(b)) return; c.etat = 2; c.xp = 0; b.sauvage = b.paix = false; b.faible = 0; b.camp = 1; b.suit = true; b.bond = b.cible = b.coup_ = null; b.mode = ''; b.ordre = 'garder'; b.route = []; const a = b.membres[0]; a.camp = 1; a.pv = b.T.pv * .7; b.poste = [a.x, a.z]; b.egide = 4; this.vetir(b); a.fete = 2.4;
    this.gloire = Math.min(100, this.gloire + 25); this.fx.onde(a.x, a.z, 26, [1, .86, .45], 2.2); for (let i = 0; i < 26; i++) this.fx.soin(a.x + (R() - .5) * 5, a.y + R() * 4, a.z + (R() - .5) * 5); this.dire('creature', [n, 'amie']); this.son.jouer('victoire');
  },
  // blessée à mort, elle rentre dans son repaire ; il faudra la retrouver
  perdreCreature(b) {
    const c = this.creatureDe(b), a = b.membres[0]; if (!c || !a) return; this.fx.boum(a.x, a.y, a.z, 26); this.fx.onde(a.x, a.z, 16, [.7, .6, 1], 1.6); const i = this.bats.indexOf(b); if (i >= 0) this.bats.splice(i, 1); b.membres.length = 0; if (b.type === 'minotaure') { a.acte = null; a.pv = 0; a.etat = 'mort'; a.t = 0; this.corps.push(a); this.abattreG(a); } /* un géant s'abat de tout son long */ b.mort = true; c.b = null; c.etat = 1; c.xp = Math.round((c.xp || 0) * .5); c.att = 80; if (this.gb || this.siege) { this.dire('info', `${CREATURES[c.k].nom} est à terre !`); if (!b.camp) { this.tues++; this.gloire = Math.min(100, this.gloire + 18); } return; } this.dire('creature', [c.n, 'perdue']);
  },

  /* ----- vivre, marcher, frapper ----- */
  menerCreature(b, dt) {
    const a = b.membres[0]; if (!a) return; if (b.type === 'pegase') return this.menerAile(b, a, dt); const T = b.T, c0 = this.creatureDe(b), av = [a.x, a.z]; a.rech = Math.max(0, a.rech - dt); b.x = a.x; b.z = a.z; a.rage = b.faible > 0 ? 0 : b.cible ? 1 : .25;
    if (!b.bond) this.ecarterC(b, a, dt); if (b.bond) { const k = b.bond; if (b.faible > 0) b.cible = null; k.t += dt; const u = Math.min(1, k.t / k.d); a.x = mel(k.x0, k.x1, u); a.z = mel(k.z0, k.z1, u); a.ty = S(u * Math.PI) * k.h || S(u * Math.PI) * 1.2; a.tang = (k.h ? -.42 : -.16) * C(u * Math.PI); a.y = hauteur(a.x, a.z); if (u >= 1) { b.bond = null; a.ty = a.tang = 0; this.fx.boum(a.x, a.y, a.z, 9); if (k.fin) k.fin(); } this.allureC(b, a, k.h ? 12 : 3, dt, k.h ? 'course' : 0); return; }
    if (b.faible > 0) { b.faible -= dt; b.cible = null; b.egide = 0; b.route = []; const h = this.heros?.membres[0]; if (h && loin(h.x, h.z, a.x, a.z) < 26) a.cap += angle(Math.atan2(h.x - a.x, h.z - a.z) - a.cap) * Math.min(1, dt * 2); if (b.faible <= 0) { b.faible = 0; b.paix = false; a.pv = b.T.pv * .62; this.dire('creature', [b.crea, 'reprise']); } a.v = 0; this.allureC(b, a, 0, dt, 0, .4); return; }
    if (b.charge_) return this.chargerC(b, a, dt); if (a.acte) { this.jouerActe(a, b, dt); b.x = a.x; b.z = a.z; return; }
    let but = null, vit = 0, face = null; const c = b.cible;
    if (b.coup_) { const k = b.coup_; k.t += dt; if (!k.fait && k.t > k.im) { k.fait = true; this.mordre(b, a, k.m); } if (k.t > k.d) b.coup_ = null; face = k.m; }
    else if (c && !c.mort && (!c.membres || c.membres.length)) {
      let m = c, d = 1e9; if (c.membres) for (const q of c.membres) { const l = loin(q.x, q.z, a.x, a.z); if (l < d) { d = l; m = q; } } else d = loin(c.x, c.z, a.x, a.z) - (c.r || 2);
      if (b.type === 'minotaure' ? d < T.portee * .62 + (m.T?.corps || 0) : d < T.portee + (m.T?.corps || 0)) { face = m; if (a.rech <= 0) { this.assener(b, a, m, d); if (a.acte) return; } } else if (b.type === 'lion' && d < 15 && a.rech <= 0 && m.T && droit(a.x, a.z, m.x, m.z)) { face = m; this.bondir(b, a, m, d); } else { b.cT = (b.cT || 0) - dt; if (b.cT <= 0 || !b.route.length) { b.cT = .55; b.route = droit(a.x, a.z, m.x, m.z) ? [[m.x, m.z]] : chemin(a.x, a.z, m.x, m.z, b.camp); } but = b.route[0]; vit = T.vit; }
    } else if (b.route.length) { but = b.route[0]; vit = b.flane ? T.vit * .26 : T.vit; }
    else { if (b.ordre === 'aller') { b.ordre = 'garder'; b.poste = [a.x, a.z]; } b.flane = false; if (b.sauvage) { b.fT = (b.fT ?? R() * 9) - dt; if (b.fT <= 0) { b.fT = 7 + R() * 10; const t = R() * TAU, r = 3 + R() * 8, x = c0.x + C(t) * r, z = c0.z + S(t) * r; if (!bloque(x, z) && droit(a.x, a.z, x, z)) { b.route = [[x, z]]; b.flane = true; } } } else if (b.suit) this.suivreHeros(b, a, dt); }
    if (!b.sauvage && !c && a.pv < T.pv) a.pv = Math.min(T.pv, a.pv + T.pv * .012 * dt); if (b.sauvage && !c && a.pv < T.pv) a.pv = Math.min(T.pv, a.pv + T.pv * .02 * dt);
    if (b.type === 'minotaure') { a.tang = a.pr = 0; if (but && loin(but[0], but[1], a.x, a.z) < 3.4 && b.route.length > 1) b.route.shift(); else if (but && b.route.length === 1 && loin(but[0], but[1], a.x, a.z) < 1.8) b.route.shift(); this.marcherG(a, b, but ? but[0] : a.x, but ? but[1] : a.z, .9, vit, face, dt); b.x = a.x; b.z = a.z; b.v = a.v; return; }
    this.avancerC(b, a, but, vit, face, dt); this.allureC(b, a, loin(av[0], av[1], a.x, a.z) / Math.max(dt, .001), dt);
  },
  // on ne traverse pas une créature : les hommes à pied s'écartent d'elle
  ecarterC(b, a, dt) { const r = a.T.corps; this.autour(a.x, a.z, r + .6, (q, l) => { if (q === a || q.vole || q.T.geant || q.T.char || q.etat !== 'vif' || q.sur) return; const d = Math.sqrt(l) + .01, k = Math.min(r + .6 - d, dt * 5), x = q.x + (q.x - a.x) / d * k, z = q.z + (q.z - a.z) / d * k; if (!bloque(x, z)) { q.x = x; q.z = z; } }); },
  // il marche à la hauteur du héros, un peu en retrait
  suivreHeros(b, a, dt) { const h = this.heros, q = vivante(h) && !h.cache && h.membres[0]; if (!q || q.vole) return; b.sT = (b.sT || 0) - dt; const d = loin(q.x, q.z, a.x, a.z); if (b.sT > 0 || d < 13) return; b.sT = .9; const t = q.cap + Math.PI + (b.crea % 2 ? .7 : -.7), x = q.x + S(t) * 7.5, z = q.z + C(t) * 7.5, [u, v] = bloque(x, z) ? [q.x, q.z] : [x, z]; b.route = droit(a.x, a.z, u, v) ? [[u, v]] : chemin(a.x, a.z, u, v, b.camp); b.poste = [u, v]; },
  avancerC(b, a, but, vit, face, dt) {
    let v1 = 0, cap = a.cap; if (but) { const dx = but[0] - a.x, dz = but[1] - a.z, d = Math.hypot(dx, dz); cap = Math.atan2(dx, dz); if (d < (b.route.length > 1 ? 3.2 : 1.1)) { b.route.shift(); if (!b.route.length && !b.cible) v1 = 0; } else { const e = Math.abs(angle(cap - a.cap)); v1 = vit * borne(1.25 - e * .8, .12, 1) * (b.route.length === 1 && !b.cible ? borne(d / 6, .25, 1) : 1); } } else if (face) cap = Math.atan2(face.x - a.x, face.z - a.z);
    a.v += borne(v1 - a.v, -dt * 16, dt * 9); if (a.v < .05) a.v = 0; const w = borne(angle(cap - a.cap) * Math.min(1, dt * 6), -dt * 3.4, dt * 3.4); a.cap += w; a.pr = (a.pr || 0) + (borne(-w / Math.max(dt, .001) * a.v * .010, -.12, .12) - (a.pr || 0)) * Math.min(1, dt * 6);
    if (a.v) { let x = a.x + S(a.cap) * a.v * dt, z = a.z + C(a.cap) * a.v * dt; const g = 1.3; if (bloque(x + S(a.cap) * g, z + C(a.cap) * g) || bloque(x, z)) { let ok = false; for (const e of [.7, -.7, 1.4, -1.4]) { const u = a.x + S(a.cap + e) * a.v * dt, w = a.z + C(a.cap + e) * a.v * dt; if (!bloque(u, w) && !bloque(u + S(a.cap + e) * g, w + C(a.cap + e) * g)) { x = u; z = w; ok = true; break; } } if (!ok) { x = a.x; z = a.z; a.v *= .5; b.cle = (b.cle || 0) + dt; if (b.cle > 1.2) { b.cle = 0; const q = this.pointSur(a.x, a.z); a.x = x = q[0]; a.z = z = q[1]; b.route = []; } } } a.x = x; a.z = z; }
    a.vx = S(a.cap) * a.v; a.vz = C(a.cap) * a.v; const y = hauteur(a.x, a.z); a.y += (y - a.y) * Math.min(1, dt * 14); const p = Math.atan2(hauteur(a.x - S(a.cap) * 1.6, a.z - C(a.cap) * 1.6) - hauteur(a.x + S(a.cap) * 1.6, a.z + C(a.cap) * 1.6), 3.2); a.tang += (borne(p, -.35, .35) * .8 - a.tang) * Math.min(1, dt * 6); b.x = a.x; b.z = a.z; b.cap = a.cap; b.v = a.v;
  },
  pointSur(x, z) { for (let r = 1; r < 14; r++) for (let i = 0; i < 10; i++) { const u = x + C(i / 10 * TAU) * r, v = z + S(i / 10 * TAU) * r; if (!bloque(u, v)) return [u, v]; } return [x, z]; },
  // le bon mouvement, au bon rythme : la patte posée ne glisse pas
  allureC(b, a, v, dt, force, lent = 1) {
    if (b.type === 'minotaure') { a.wG = 0; a.tang = 0; this.animerG(a, v * dt, dt, !!b.charge_); return; }
    const F = FOULEE_C[b.type]; let k = force || (b.coup_ && b.type === 'cerbere' ? 'attaque' : v > (b.type === 'lion' ? 3.2 : .5) ? 'course' : v > .3 && b.type === 'lion' ? 'pas' : a.clB === 'repos2' || a.clB === 'repos' ? a.clB : 'repos');
    if (k.startsWith('repos')) { a.rT = (a.rT ?? 4 + R() * 6) - dt; if (a.rT < 0) { a.rT = 7 + R() * 8; k = k === 'repos' ? 'repos2' : 'repos'; } }
    this.gesteB(a, k, k === 'attaque' ? .16 : .32); if (k === 'attaque') a.phB = Math.min(.999, .18 + b.coup_.t / b.coup_.d * .62); else if (k === 'course' || k === 'pas') { const n = v / (F[k] * a.ech), p = Math.floor(a.phB * 4); a.phB += Math.min(3, n) * dt; if (Math.floor(a.phB * 4) !== p && v > 1) this.fx.sillage(a.x, a.y, a.z, a.vx || 0, a.vz || 0, .5); } else a.phB += dt / (b.type === 'lion' ? 4.2 : k === 'repos' ? 9 : 6.5) * lent;
  },
  assener(b, a, m, d) { const k = b.type; a.rech = b.T.cad * (.9 + R() * .25); if (k === 'minotaure') { const V = m.genre ? null : this.viserG(a); V ? this.choisirG(a, V) : this.agirG(a, m.genre && R() < .6 ? 'gMasse' : 'gBalaie', Math.atan2(m.x - a.x, m.z - a.z), m); } else if (k === 'cerbere') { b.coup_ = { t: 0, d: 1.25, im: .52, m }; this.crier(b, a, .5); } else this.bondir(b, a, m, d); },
  // le lion bondit sur sa proie
  bondir(b, a, m, d) { a.rech = b.T.cad * (.9 + R() * .3); const l = Math.max(0, d - 2.2) + .4, an = Math.atan2(m.x - a.x, m.z - a.z); let x = a.x + S(an) * l, z = a.z + C(an) * l; if (bloque(x, z)) { x = a.x + S(an) * l * .4; z = a.z + C(an) * l * .4; if (bloque(x, z)) { x = a.x; z = a.z; } } a.cap = an; b.bond = { t: 0, d: .42 + l * .022, h: .9 + l * .13, x0: a.x, z0: a.z, x1: x, z1: z, fin: () => this.mordre(b, a, m) }; this.crier(b, a, .4); },
  forceC(b) { return [1, 1.25, 1.55][this.rangC(this.creatureDe(b))] * (b.sauvage ? [.55, .8, 1][this.niv] : 1.15); },
  mordre(b, a, m) {
    const T = b.T, f = this.forceC(b), camp = b.camp; if (m.genre) { if (!m.mort) { const x = a.x + S(a.cap) * 3, z = a.z + C(a.cap) * 3; this.fx.boum(x, a.y + 1, z, 14); this.son.jouer('chute', x, z); this.frapperBati(m, T.deg * f * (b.type === 'minotaure' ? 5.5 : 1.6), a); } return; }
    const [av, r] = b.type === 'cerbere' ? [3.4, 3.6] : b.type === 'minotaure' ? [3.4, 3.4] : [1.6, 3.0], x = a.x + S(a.cap) * av, z = a.z + C(a.cap) * av; let n = 0; this.fx.boum(x, a.y, z, b.type === 'minotaure' ? 14 : 6); this.son.jouer(b.type === 'minotaure' ? 'choc' : 'corps', x, z);
    this.autour(x, z, r, (q, l) => { if (q.camp === camp || q.etat === 'mort' || q.vole || n > 6) return; n++; const e = Math.sqrt(l) + .2, ux = (q.x - a.x) / (e + 2), uz = (q.z - a.z) / (e + 2), v = q.bat; if (!q.bat.cav && !q.T.geant && R() < .7) this.projeter(q, ux, uz, 4.5); this.blesser(q, T.deg * f * (l < 2 ? 1 : .7), a, ux * 3, uz * 3); if (q.pv <= 0 && !b.sauvage && v.camp !== camp) this.nourrir(b); });
  },
  nourrir(b) { const c = this.creatureDe(b); if (!c) return; const g = this.rangC(c); c.xp = (c.xp || 0) + 1; if (this.rangC(c) > g) { this.vetir2(b); this.dire('creature', [c.n, 'grandit']); } },
  vetir2(b) { const a = b.membres[0]; if (!a) return; a.ech = b.T.echelle * [.94, 1.06, 1.18][this.rangC(this.creatureDe(b))]; a.pv = b.T.pv; this.fx.onde(a.x, a.z, 18, [1, .82, .4], 1.8); for (let i = 0; i < 16; i++) this.fx.soin(a.x + (R() - .5) * 4, a.y + R() * 3, a.z + (R() - .5) * 4); },
  crier(b, a, f = 1) { this.son.creature?.(b.type, f, a.x, a.z); },
  // ce que vaut un coup reçu
  cuirC(a, d) { const b = a.bat, c = this.creatureDe(b), g = b.sauvage ? 1 : 1 / [1, 1.3, 1.7][this.rangC(c)]; return d * g * (b.type === 'lion' ? b.sauvage ? .62 : .34 : b.sauvage ? .85 : .6); },

  /* ----- leur don ----- */
  donC(n) {
    const c = this.creatures?.[n], b = c?.b; if (!c || c.etat !== 2 || c.repos > 0) return; if (c.k === 'pegase') return c.monte ? this.descendre(c) : this.enfourcher(c); if (!vivante(b)) return; const a = b.membres[0]; c.repos = CREATURES[c.k].repos;
    if (c.k === 'lion') { this.crier(b, a, 1.4); this.secousse = Math.max(this.secousse, .5); this.fx.onde(a.x, a.z, 30, [1, .72, .3], 1.4); for (const e of this.bats) if (!e.camp && !e.paix && !e.T.titan && !e.T.boss && loin(...e.centre(), a.x, a.z) < 30) { e.egare = 6; e.cible = null; const [x, z] = e.centre(), l = loin(x, z, a.x, a.z) || 1; e.route = []; const u = x + (x - a.x) / l * 26, v = z + (z - a.z) / l * 26; if (!bloque(u, v)) e.route = chemin(e.x, e.z, u, v, 0); } }
    else if (c.k === 'cerbere') { this.crier(b, a, 1.3); b.feu_ = 2.2; if (b.cible) { const m = b.cible.membres ? b.cible.membres[0] : b.cible; a.cap = Math.atan2(m.x - a.x, m.z - a.z); } }
    else { this.crier(b, a, 1.3); const m = b.cible && (b.cible.membres ? b.cible.membres[0] : b.cible); if (m) a.cap = Math.atan2(m.x - a.x, m.z - a.z); b.charge_ = { t: 0, cap: a.cap, vus: new Set() }; }
  },
  // le Minotaure fonce droit devant : les rangs volent, les murs cèdent
  chargerC(b, a, dt) {
    const k = b.charge_; k.t += dt; a.acte = null; a.cap = k.cap; a.v = mel(a.v || 0, 15, Math.min(1, dt * 1.6)); const x = a.x + S(k.cap) * a.v * dt, z = a.z + C(k.cap) * a.v * dt; a.y += (hauteur(a.x, a.z) - a.y) * Math.min(1, dt * 6); this.allureC(b, a, a.v, dt); this.fx.poussiere(a.x, a.y, a.z, 0, 0, 1.8);
    this.autour(a.x + S(k.cap) * a.ech * .34, a.z + C(k.cap) * a.ech * .34, a.ech * .40, q => { if (q.camp === b.camp || k.vus.has(q) || q.vole) return; k.vus.add(q); const l = (q.x - a.x) * C(k.cap) - (q.z - a.z) * S(k.cap) > 0 ? 1 : -1; this.emporter(a, q, S(k.cap) + C(k.cap) * l * (.25 + R() * .6), C(k.cap) - S(k.cap) * l * (.25 + R() * .6), 9 + R() * 6, 4 + R() * 6, b.T.deg * this.forceC(b) * .75); });
    const mur = bloque(x + S(k.cap) * 2.6, z + C(k.cap) * 2.6); if (mur) this.coucherArbres(x + S(k.cap) * 2.6, z + C(k.cap) * 2.6, 3.2, k.cap); if (mur && bloque(x + S(k.cap) * 2.6, z + C(k.cap) * 2.6)) { let m = 1e9, r = null; for (const q of this.batis) if (q.camp !== b.camp && !q.mort) { const d = loin(q.x, q.z, x, z) - (q.r || 2); if (d < m) { m = d; r = q; } } if (r && m < 5) { this.frapperBati(r, b.T.deg * 14, a); this.son.jouer('chute', x, z); this.fx.boum(x, a.y + 2, z, 40); this.secousse = 1; } k.t = 9; } else { a.x = x; a.z = z; a.y = hauteur(x, z); }
    b.x = a.x; b.z = a.z; if (k.t > 2.8) { b.charge_ = null; b.poste = [a.x, a.z]; b.route = []; a.v = 0; }
  },
  souffleC(b, a, dt) { // trois jets de feu, une gueule chacun
    b.feu_ -= dt; b.fT2 = (b.fT2 || 0) - dt; if (b.fT2 > 0) return; b.fT2 = .09; const f = this.forceC(b); for (const s of [-.42, 0, .42]) { const c = a.cap + s + (R() - .5) * .12, r = 4 + R() * 10, x = a.x + S(c) * r, z = a.z + C(c) * r, y = hauteur(x, z), g = a.ech * .82; for (let i = 0; i < 4; i++) { const v = 13 + R() * 9, e = c + (R() - .5) * .16; this.fx.un(a.x + S(c) * 2.4, a.y + g + (R() - .5) * .3, a.z + C(c) * 2.4, S(e) * v, -2.2 - R() * 2.4, C(e) * v, .50 + R() * .25, 1.5, .55, 1.9 + R(), 3.2, .46, .03, .85); } this.fx.fleche([a.x + S(c) * 2.6, a.y + a.ech * .82, a.z + C(c) * 2.6], [x, y + .4, z], .34, 2, () => { this.fx.boum(x, y, z, 5, true); this.autour(x, z, 2.4, q => { if (q.camp !== b.camp && !q.vole) { this.blesser(q, 26 * f, a, 0, 0); if (q.pv <= 0) this.nourrir(b); } }); for (const q of this.batis) if (q.camp !== b.camp && !q.mort && loin(q.x, q.z, x, z) < (q.r || 2) + 1) { this.frapperBati(q, 34 * f, a); break; } }); }
  },
};
