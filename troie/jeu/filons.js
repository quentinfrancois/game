// La mine : un seul bâtiment, au pied de la falaise. Il en sort toujours de la pierre, souvent du fer, et parfois, tout au bout d'une galerie, de l'or.
import { BATIS } from './cite.js'; import { brume } from './brume.js';
import { PLANS, sol, lisse, bloque, fleuve, cote, SOURCES, TROIE, PONT, GUES, BASE, BX, BZ } from './monde.js';
import { ILE } from './chapitre.js'; import { auRocher, semer, filonner, partFer, assezHaut, peindreRoche, eboulerRoche, teindreRochers, PORTEE } from './roche.js';
import './mines.js';

const R = Math.random, r1 = v => Math.round(v * 10) / 10, borne = (v, a, b) => v < a ? a : v > b ? b : v, local = (b, u, v) => [r1(b.x + u * Math.cos(b.ry) + v * Math.sin(b.ry)), r1(b.z - u * Math.sin(b.ry) + v * Math.cos(b.ry))];
export const VENTS = ['au nord', 'au nord-est', 'à l’est', 'au sud-est', 'au sud', 'au sud-ouest', 'à l’ouest', 'au nord-ouest'], vent = (x, z) => VENTS[Math.round(Math.atan2(x, -z) / (Math.PI / 4) + 8) % 8];
export const MINERAI = ['pierre', 'fer', 'or'], PRIX_OR = { bois: 90, fer: 40 }, CHARGE_M = 15, PLACES = 6, PLACES_OR = 8, ECART = 13;
const COUP = 1.35, FIEVRE = 60;
// où chacun travaille : autour de l'entrée, le long de la roche
const POSTES = [[-1.0, -1.5], [1.0, -1.7], [-3.2, -2.2], [3.3, -2.2], [-.1, -.4], [-4.8, -2.3], [4.9, -2.3], [2.0, -.7]];
// chaque filon porte le nom d'une mine de l'Antiquité, et dit ce que l'on en sait : ce que racontent les auteurs anciens, sans rien ajouter
export const FILONS = [
  ['Astyra', 'Strabon l’écrit : la richesse de Priam venait des mines d’or d’Astyra, près d’Abydos, ici même en Troade.'],
  ['Colchide', 'En Colchide, dit Strabon, on couchait des toisons dans les torrents pour y prendre la poussière d’or. De là viendrait la Toison d’or.'],
  ['Thasos', 'Hérodote a vu les mines de Thasos : une grande montagne, toute retournée par ceux qui cherchaient l’or.'],
  ['Pactole', 'Le Pactole roulait des paillettes d’or arrachées au mont Tmolos. De là venait, disait-on, la fortune de Crésus, roi de Lydie.'],
  ['Siphnos', 'Les gens de Siphnos offraient à Apollon la dîme de leur or. Le jour où ils cessèrent, dit Pausanias, la mer noya leurs mines.'],
  ['Skaptè Hylè', 'À Skaptè Hylè, « la forêt creusée », en Thrace, les mines d’or rapportaient quatre-vingts talents par an, selon Hérodote.'],
  ['Pangée', 'Au pied du mont Pangée, en Thrace, Philippe de Macédoine tira plus tard de ses mines d’or plus de mille talents par an, dit Diodore. Il en paya ses mercenaires.'],
  ['Mycènes', 'Homère nomme Mycènes « riche en or ». Dans ses tombes, on a retrouvé des masques d’or encore brillants : l’or ne rouille jamais.'],
];

export const Filons = {
  /* ----- le pays et ce qu'il cache ----- */
  semerFilons(o) {
    this.gites = o ? o.map(([x, z, k, or, max, prof, lx, lz, vu, pris, nom]) => { const q = auRocher(x, z) || [x, z, 0], l = !ILE && auRocher(lx, lz); if (l) [lx, lz] = l; return { x: q[0], z: q[1], ry: q[2], k: ['', 'fer', 'quartz'][k], or, max, prof, lx, lz, vu, pris, nom }; }) : semer(1 + R() * 1e9 | 0, BASE.donjon); this.filV = (this.filV || 0) + 1; this.montrerRoche();
  },
  montrerRoche() { peindreRoche(this.gites); if (ILE) teindreRochers(this.M.rochers, this.gites); eboulerRoche(this.sc, this.gites, this.batis.filter(b => b.genre === 'mine' && !b.mort)); this.rocV = this.nMines_(); },
  nMines_() { let n = this.filV * 100; for (const b of this.batis) if (b.genre === 'mine') n++; return n; },
  photoFilons() { return (this.gites || []).map(q => [r1(q.x), r1(q.z), { fer: 1, quartz: 2 }[q.k] || 0, Math.round(q.or), q.max, q.prof, q.lx, q.lz, q.vu, q.pris, q.nom]); },
  gitePres(x, z, d = 16) { let r = null; for (const q of this.gites || []) if (q.k) { const l = Math.hypot(q.x - x, q.z - z); if (l < d) { d = l; r = q; } } return r; },
  // ce que l'œil d'un mineur lit sur la paroi, sans creuser
  lireRoche(x, z) { const q = this.gitePres(x, z); return !q ? ['pierre', 'Roche grise', 'De la pierre surtout, et un peu de fer.'] : q.k === 'fer' ? ['fer', 'Roche rouillée', 'Du fer en quantité, et de la pierre.'] : ['or', 'Veines de quartz blanc', 'L’or aime le quartz. Il y en a peut-être, au fond.']; },

  /* ----- où ouvrir une mine ----- */
  peutMine(x, z) {
    const q = auRocher(x, z), r = BATIS.mine.r; if (!q || Math.hypot(q[0] - x, q[1] - z) > 3) return ILE ? 'Une mine s’ouvre contre un rocher' : 'Une mine s’ouvre au pied d’une falaise'; [x, z] = q; if (!assezHaut(x, z)) return 'Ici, la roche est trop basse pour y creuser'; if (Math.abs(x) > BX - 1 || z < -BZ + 6) return 'Hors du territoire'; if (z > cote(x) - 14) return 'Trop près de la mer'; if (Math.hypot(x - TROIE.x, z - TROIE.z) < TROIE.r + (this.grec ? 28 : 10)) return this.grec ? 'Trop près de Troie' : 'Trop près des murs'; if (fleuve(x, z) < 11 || SOURCES.some(q => Math.hypot(q[0] - x, q[1] - z) < 11)) return 'Trop près de l’eau'; if (Math.hypot(x - PONT.x, z - PONT.z) < 28 || GUES.some(g => Math.hypot(x - g.x, z - g.z) < 22)) return 'Il faut laisser le passage libre';
    for (const f of this.forts) { const no = f.camp && this.presDuFort_(f, x, z, r, 'mine'); if (no) return no; } for (const b of this.batis) { if (b.genre === 'fort') continue; const d = Math.hypot(b.x - x, b.z - z); if (b.genre === 'mine' ? d < ECART : d < (b.genre === 'donjon' ? 13.5 : b.genre === 'hutte' ? 16 : b.genre === 'aqueduc' ? 1.2 : b.trace ? 2.2 : b.r) + r + (b.trace ? .4 : 1)) return b.genre === 'mine' ? 'Une autre mine creuse déjà ici' : b.camp ? 'Trop près d’un bâtiment' : 'Trop près de l’ennemi'; }
    const b = { x, z, ry: q[2] }, A = this.arbresSous(x, z, r + 3); for (let u = -3; u <= 3; u++) for (let v = -1; v <= 6; v++) { const [a, c] = local(b, u, v); if (bloque(a, c) && !A.some(t => Math.hypot(t.x - a, t.z - c) < 2) && !this.auTissu(a, c)) return 'Un obstacle gêne'; } return '';
  },
  // la meilleure place connue près d'un point
  lieuMine(x, z, loin = 1e9) { let m = loin, r = null; for (const g of this.gites || []) { const d = Math.hypot(g.x - x, g.z - z); if (d < m && brume.connu(g.x, g.z) && !this.peutMine(g.x, g.z)) { m = d; r = [g.x, g.z]; } } if (r || ILE) return r; const q = auRocher(x, z); return q && !this.peutMine(q[0], q[1]) ? [q[0], q[1]] : null; },
  ouvrirMine_(b) { b.mi = { p: 0, f: R() * .5, q: 0, e: 0, v: -1, ch: 0, dit: 0, part: partFer(this.gites, b.x, b.z), tot: 0 }; this.adosser_(b); },
  // la terre remonte sur les blocs de l'entrée : la galerie s'enfonce vraiment sous la falaise
  adosser_(b) { if (ILE) return; const s = Math.sin(b.ry), c = Math.cos(b.ry); this.M.terrasser((x, z) => { const u = Math.abs((x - b.x) * c - (z - b.z) * s), v = (x - b.x) * s + (z - b.z) * c, k = lisse(-v, 4.9, 6.6) * (1 - lisse(-v, 13, 18)) * (1 - lisse(u, 4.4, 9.5)); return k > 0 ? [Math.max(sol(x, z), b.y + 4.1 - .5 * lisse(u, 0, 5)), k] : null; }, b.x - s * 9, b.z - c * 9, 13); this.M.herbe?.replanter(b.x, b.z, 18); },
  // une mine déjà ouverte : au premier jour d'une cité bâtie, et pour les parties d'avant, dont les carrières ont disparu
  premiereMine_(L = 1) {
    const D = this.donjon, G = [...this.gites].sort((a, b) => Math.hypot(a.x - D.x, a.z - D.z) - Math.hypot(b.x - D.x, b.z - D.z)); let n = 0, b = null; for (const g of G) { if (n >= L) break; if (this.peutMine(g.x, g.z)) continue; b = this.construire('mine', g.x, g.z, g.ry, true); if (!b) continue; n++; brume.zone((x, z) => Math.hypot(x - b.x, z - b.z) < 30); for (const v of this.bats) if (v.civ && v.camp && v.spec === 'mine') { v.route = []; v.avant = null; this.recolter(v, 'mine', b); } } return b;
  },
  // au débarquement, les éclaireurs ont déjà repéré la falaise la plus proche : le premier but se voit de loin
  montrerFalaise_() { const D = this.donjon, q = this.gites.filter(q => !this.peutMine(q.x, q.z)).sort((a, b) => Math.hypot(a.x - D.x, a.z - D.z) - Math.hypot(b.x - D.x, b.z - D.z))[0]; if (q) brume.zone((x, z) => Math.hypot(x - q.x, z - q.z) < 34); },
  // les parties d'avant : le fer n'existait pas, et l'on extrayait l'or et la pierre chacun de son côté
  vieillePartie_(o) { if (o.filons) return; o.vieille = 1; if (o.carnet) o.carnet++; const f = s => s === 'or' || s === 'pierre' ? 'mine' : s; o.fer ??= Math.round(borne((o.or || 0) * .6 + 160, 200, 900)); for (const u of o.bats || []) if (u.s) u.s = f(u.s); for (const b of o.batis || []) for (const q of b.file || []) if (q.spec) q.spec = f(q.spec); },

  /* ----- le travail ----- */
  placesMine(b) { return b.mi?.e === 2 ? PLACES_OR : PLACES; },
  mineurs(b) { return this.bats.filter(v => v.civ && !v.mort && v.tache?.type === 'mine' && v.tache.src === b); },
  // un mineur de plus, un mineur de moins, dans cette mine-là
  affecterMine(b, d) {
    if (!b?.pret || b.genre !== 'mine') return false; const L = this.mineurs(b); if (d < 0) { const v = L.sort((p, q) => (p.spec === 'mine') - (q.spec === 'mine'))[0]; if (!v) return false; v.part = null; v.ordre = 'garder'; v.route = []; v.tache = v.avant = null; this.auto(v, 'mine'); return true; }
    if (L.length >= this.placesMine(b)) return false; const n = this.bras(), note = v => (v.tache ? 0 : 1000) - (v.tache?.k === 'batir' ? 400 : 0) + (v.spec === 'mine' ? 300 : v.spec ? -80 : 0) + (v.tache?.k === 'recolte' && n[v.tache.type] > 3 ? 20 : 0) - Math.hypot(v.x - b.x, v.z - b.z) * .5, v = this.bats.filter(v => v.civ && !v.mort && !v.cache && !L.includes(v) && v.tache?.k !== 'seau' && v.tache?.k !== 'fuit' && !(v.tache?.type === 'mine' && v.tache.src?.mi?.e)).sort((p, q) => note(q) - note(p))[0]; if (!v) return false; v.part = 'mine'; v.ordre = 'garder'; v.route = []; v.avant = null; this.recolter(v, 'mine', b); return true;
  },
  // la mine s'écroule : le filon, lui, attend toujours dans la roche
  perdreMine_(b) { const Z = this.gites[b.mi.v]; if (Z) { Z.pris = 0; Z.prof = Math.min(Z.prof, 5); this.filV++; } b.mi.e = 0; b.mi.v = -1; },
  // une mine d'or attire de plus loin qu'une autre
  mineLibre(x, z, excl) { const P = this.pris(); let m = 1e9, r = null; for (const b of this.batis) if (b.genre === 'mine' && b.camp && b.pret && b !== excl && (P.get(b) || 0) < this.placesMine(b)) { const d = Math.hypot(b.x - x, b.z - z) - (b.mi.e ? 90 : 0) + (P.get(b) || 0) * 4; if (d < m) { m = d; r = b; } } return r; },
  // ce que rend le prochain coup de pic : la roche mêle le fer à la pierre toujours dans la même proportion, sans jamais jouer aux dés
  minerai_(b) { const m = b.mi, Z = this.gites[m.v]; if (m.e === 2 && Z?.or > 0) return 'or'; if (m.e === 1 && Z?.or > 0) { m.q += .34; if (m.q >= 1) { m.q -= 1; return 'or'; } } m.f += m.part; if (m.f >= 1) { m.f -= 1; return 'fer'; } return 'pierre'; },
  mineur(b, a, dt, t, joindre, neuf, face) {
    let s = t.src; if (!s?.mi || s.mort || !s.pret) { neuf(); b.pk = undefined; if (a.charge > 0) { b.phase = 'rentre'; return; } s = t.src = this.mineLibre(a.x, a.z, s); if (!s) { b.tache = null; this.auto(b, 'mine'); return; } }
    if (b.pm !== s || b.pk === undefined) { const V = new Set(this.mineurs(s).filter(v => v !== b && v.pm === s).map(v => v.pk)); b.pm = s; b.pk = [...POSTES.keys()].find(k => !V.has(k)) ?? (R() * POSTES.length | 0); neuf(); }
    const [u, v] = POSTES[b.pk], p = local(s, u, v), ok = joindre(p[0], p[1], 0, .8, p); if (ok === 'non') { neuf(); b.pk = (b.pk + 1 + (R() * 3 | 0)) % POSTES.length; return; } if (!ok) { b.phase = 'va'; b.tps = 0; b.cp = -1; return; }
    if (s.mi.hip > this.t) { const [ix, iz] = local(s, u * .5, 12); a.phGeste = undefined; face(ix, iz, 'cri'); return; } // on jette les pics et on crie de joie
    if (b.phase !== 'travaille' || !(a.charge > 0)) { if (!(a.charge > 0)) { a.quoi = this.minerai_(s); a.charge = .01; } b.phase = 'travaille'; } const or = a.quoi === 'or', m = s.mi, Z = this.gites[m.v], [fx, fz] = local(s, u * .72, -5.5); face(fx, fz, 'vMiner');
    b.tps = (b.tps || 0) + dt * (this.fievre > this.t ? 1.5 : 1); const ph = b.tps / COUP; a.phGeste = ph % 1; if (Math.floor(ph - .6) > (b.cp ?? -1)) { b.cp = Math.floor(ph - .6); if (b.cp >= 0) {
      const n = 1.25, X = a.x + Math.sin(a.cap) * .9, W = a.z + Math.cos(a.cap) * .9; a.charge += n; this.son.jouer(or ? 'piocheOr' : 'pioche', a.x, a.z); if (or) { this.fx.eclat(X, a.y + 1.1, W); if (R() < .4) this.fx.reflet(X, a.y + 1.2, W, .7); } else { this.fx.gravats(X, a.y + 1.1, W); if (a.quoi === 'fer' && R() < .5) this.fx.eclat(X, a.y + 1.1, W); }
      if (or && Z && !this.tisFige) { Z.or = Math.max(0, Z.or - n); m.tot += n; if (Z.or <= 0) this.epuiser_(s); } } }
    if (a.charge >= CHARGE_M) { a.charge = CHARGE_M; b.phase = 'rentre'; b.tps = 0; b.cp = -1; neuf(); b.dep = null; if (!this.tisFige) this.fouiller_(s); }
  },

  /* ----- la galerie avance, et la roche parle ----- */
  // le filon à portée de cette galerie, trouvé ou non
  aPortee_(b) { let m = PORTEE, i = -1; this.gites.forEach((q, k) => { if (q.or <= 0 || q.pris) return; const d = Math.hypot(q.lx - b.x, q.lz - b.z); if (d < m) { m = d; i = k; } }); return i; },
  fouiller_(b) {
    const m = b.mi; m.p++; if (m.e) return; const i = this.aPortee_(b), Z = this.gites[i], q = this.gitePres(b.x, b.z, 19), dire = (k, t, c = 'info') => { if (m.dit >= k) return; m.dit = k; this.dire(c, t); };
    if (Z) { const k = m.p / Z.prof; if (k >= 1) return this.trouver_(b, i); if (k >= .72) dire(2, 'Des paillettes brillent dans les gravats ! La mine approche de quelque chose…'); else if (k >= .36) dire(1, 'Du quartz blanc au fond de la galerie. Les mineurs creusent de ce côté.'); return; }
    if (q?.k === 'quartz' && m.p >= 9) { if (q.or > 0 && !q.pris) dire(3, `Les veines de quartz partent ${vent(q.lx - b.x, q.lz - b.z)}. Le filon est hors de portée : ouvre une autre mine de ce côté.`); else if (!q.max && m.p >= 16) dire(3, 'Tout ce quartz est vide : pas une paillette. Cherche une autre veine blanche.'); }
    else if (m.p === 12 && !this.ditGris_) { this.ditGris_ = 1; this.dire('info', m.part > .4 ? 'Cette mine rend beaucoup de fer. Pour l’or, cherche les veines blanches dans la roche.' : 'De la bonne pierre, un peu de fer. Là où la roche rouille, le fer abonde ; là où elle blanchit, l’or se cache parfois.'); }
  },
  trouver_(b, i) {
    const m = b.mi, Z = this.gites[i]; m.v = i; m.e = 1; m.q = .7; m.tot = 0; m.hip = this.t + 3.4; Z.pris = 1; if (!Z.nom) { Z.nom = this.nFil = (this.nFil || 0) + 1; this.or += 40; this.gloire = Math.min(100, this.gloire + 12); } this.fievre = this.t + FIEVRE; for (const v of this.mineurs(b)) { v.membres[0].charge = 0; v.phase = 'va'; } this.filV++; this.dire('filon', [b.x, b.z, i, 'trouve', Z.nom, Z.max]); },
  nomFilon(Z) { return FILONS[((Z?.nom || 1) - 1) % FILONS.length]; },
  // le joueur décide : une vraie mine d'or, avec son lavoir et ses toisons
  bloqueOr(b) { return b.mi.ch ? 'Les mineurs y travaillent' : this.manque(PRIX_OR); },
  ouvrirOr(b) { if (b?.mi?.e !== 1 || this.bloqueOr(b)) return false; this.payer(PRIX_OR); b.mi.ch = .001; this.son.jouer('chantier', b.x, b.z); return true; },
  veillerMines(dt) {
    if ((this.mineT = (this.mineT || 0) - dt) > 0) return; const d = .25 - this.mineT; this.mineT = .25; if (this.gites && this.rocV !== this.nMines_()) this.montrerRoche(); for (const b of this.batis) if (b.genre === 'mine' && b.pret && b.mi) {
      if (b.mi.e && R() < .4) { const [x, z] = local(b, (R() - .5) * 8, R() * 6 - 1); this.fx.reflet(x, b.y + .3 + R() * 1.3, z, .7 + R() * .6); } // l'or luit dans les paniers
      if (b.mi.ch > 0) { if (!this.tisFige) b.mi.ch += d / 11 * (.5 + .14 * Math.min(6, this.mineurs(b).length)); if (R() < .8) { const [x, z] = local(b, (R() - .5) * 6, -2 + R() * 3); this.fx.poussiere(x, b.y, z, 0, 0, .9); this.fx.copeaux(x, b.y + 1.4, z); } if (R() < .5) this.son.jouer('marteau', b.x, b.z); if (b.mi.ch >= 1 && !this.tisFige) { b.mi.ch = 0; b.mi.e = 2; this.habillerMine(b); this.fievre = Math.max(this.fievre || 0, this.t + 25); const Z = this.gites[b.mi.v]; this.dire('filon', [b.x, b.z, b.mi.v, 'ouverte', Z.nom, Z.max]); } }
    }
    if (this.tremble && !this.tisFige && this.t > this.tremble) this.ebranler_();
  },
  // la même mine change de visage quand l'or coule, et le perd quand il s'épuise
  habillerMine(b) { const k = b.mi.e === 2 ? 'mineOr' : 'mine'; b.nom = b.mi.e === 2 ? 'Mine d’or' : BATIS.mine.nom; if (b.peau === k || !b.pret) return; b.peau = k; this.M.detacher(b.mesh); b.mesh.geometry = this.geos[k] ??= PLANS[k]().geo(); this.M.fixer(b.mesh); this.M.ombres.salir(b, 9); },
  epuiser_(b) {
    const m = b.mi, Z = this.gites[m.v], n = this.nomFilon(Z), t = m.tot; Object.assign(m, { e: 0, v: -1, ch: 0, p: 0, dit: 0, tot: 0 }); this.habillerMine(b); for (const v of this.mineurs(b)) if (v.membres[0].quoi === 'or' && v.membres[0].charge > 0) v.phase = 'rentre'; this.filV++; this.dire('filon', [b.x, b.z, this.gites.indexOf(Z), 'epuise', Z.nom, Math.round(t)]);
    if (this.gites.filter(q => q.or > 0 && !q.pris).length < 4) this.tremble = this.t + 70 + R() * 60;
  },
  // Poséidon, l'« ébranleur de la terre » d'Homère : quand l'or se fait trop rare, la falaise s'ouvre ailleurs et montre une veine neuve
  ebranler_() {
    this.tremble = 0; const L = this.gites.filter(q => q.or <= 0 && !this.batis.some(b => b.genre === 'mine' && Math.hypot(b.x - q.x, b.z - q.z) < 26)), q = L[R() * L.length | 0]; if (!q) return; q.k = 'quartz'; q.nom = 0; q.vu = 0; filonner(q, .25 + R() * .75); this.filV++; this.secousse = 1; this.dire('filon', [q.x, q.z, this.gites.indexOf(q), 'seisme', 0, 0]);
  },
  // d'où viennent les rumeurs : la veine blanche la plus proche que nul n'a encore creusée
  rumeur() { const D = this.donjon; let m = 1e9, r = null; for (const q of this.gites) if (q.k === 'quartz' && q.or > 0 && !q.pris) { const d = Math.hypot(q.x - D.x, q.z - D.z); if (d < m) { m = d; r = q; } } return r && { x: r.x, z: r.z, vent: vent(r.x - D.x, r.z - D.z) }; },

  /* ----- à plusieurs, et d'un jour à l'autre ----- */
  photoMine(b) { const m = b.mi, Z = this.gites[m.v]; return [m.p, r1(m.f), m.e, r1(m.ch), m.v, m.dit, Math.round(m.tot), Math.round(Z?.or || 0)]; },
  rendreMine(b, q) { if (!b.mi) return; const m = b.mi; [m.p, m.f, m.e, m.ch, m.v, m.dit, m.tot] = q; const Z = this.gites[m.v]; if (Z && q[7] !== undefined) Z.or = q[7]; if (m.e && !Z) m.e = 0; if (b.pret) this.habillerMine(b); },
};
