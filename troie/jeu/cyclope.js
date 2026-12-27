// Chapitre II : l'île du Cyclope. Trois camps à détruire, Polyphème qui descend de sa montagne, l'épieu d'Ulysse, puis la fureur d'un géant aveugle.
import { sol, hauteur, SOURCES, ALLIES, TROIE, BASE, CRATERE } from './monde.js';
import { pointLibre } from './bataille.js';
import { Memoire } from './memoire.js';

const R = Math.random, S = Math.sin, C = Math.cos, borne = (v, a, b) => v < a ? a : v > b ? b : v;
const FRERES = ['Les trois camps', 'Détruis l’antre de Brontès, celui de Stéropès et le camp des Cicones'], SEUIL = [TROIE.porte[0], TROIE.porte[1] - 2];
// sur l'île, les pillards viennent de Thrace : Ulysse a brûlé leur ville, ils ont suivi ses voiles
export const NOMS_ILE = { garde: 'Lanciers cicones', dardanien: 'Pillards cicones', archerTroyen: 'Archers cicones', charT: 'Chars cicones', amazone: 'Cavalières thraces', cyclope: 'Cyclope' };

export const Ile = {
  // la cité est déjà grande : la première grande armée arrive dès le deuxième assaut
  grande(k) { return k % 3 === 2; },
  gardesDesMurs() { this.roT = { P: [], cum: [0], total: 0, occ: [], marches: [], bati: null }; },
  debuter() { this.dedans = []; this.obj(FRERES, 0, 3); },
  fleches_d_Apollon() { },
  rangPasse() { },
  // les gardiens de l'île au premier jour
  peuplerIle() {
    const n = this.niv, G = (t, i, dx, dz, k) => { const a = ALLIES[i]; this.creer(t, 0, a.x + dx, a.z + dz, 0, k); };
    G('cyclope', 0, 4, 17); G('cyclope', 1, -4, 17); G('dardanien', 2, -8, 16); G('archerTroyen', 2, 6, 15); G('garde', 2, 0, 22); if (n > 0) { G('dardanien', 0, 14, 12); G('archerTroyen', 1, 12, 14); G('charT', 2, 0, 28); } if (n > 1) { G('cyclope', 0, -12, 18); G('garde', 1, -14, 14); }
    for (const s of [-1, 1]) this.creer('cyclope', 0, TROIE.palais[0] + s * 14, TROIE.palais[1] + 24, 0);
  },
  // une cité déjà grande : on peut tout essayer dès la première minute
  doterCite() {
    const poser = (k, x, z, ry, max = 30) => { const q = this.pres(k, x, z, max); return q && this.construire(k, ...q, ry ?? this.orienter(k, ...q), true); };
    for (const [x, z] of [[46, 246], [-34, 246], [66, 190], [84, 196], [28, 190], [-64, 190]]) poser('maison', x, z); poser('temple', 58, 178); poser('agora', -22, 192); poser('taverne', 26, 178); poser('citerne', 34, 176); this.amenerEau(); for (const [x, z] of [[-78, 238], [80, 236], [-62, 214]]) poser('champ', x, z);
    const f = this.forts[0]; if (f) { this.installer(f, 3, 'forge', true); this.installer(f, 4, 'hospice', true); }
    for (const [t, x, z] of [['archer', -9, 226], ['myrmidon', 10, 226], ['hoplite', 0, 232]]) this.creer(t, 1, x, z, Math.PI);
    this.bois = this.pierre = this.nour = [2600, 2200, 1800][this.niv]; this.or = [2200, 1800, 1400][this.niv]; this.eau = Math.max(this.eau || 0, 200); this.proch *= .75; this.gloire = 60;
  },

  // une source déjà captée : l'aqueduc passe les murs et remplit la citerne
  amenerEau() {
    const d = this.batis.find(b => b.genre === 'citerne'); if (!d) return; for (const [x, z] of [...SOURCES].sort((a, b) => Math.hypot(a[0] - d.x, a[1] - d.z) - Math.hypot(b[0] - d.x, b[1] - d.z)).slice(0, 3)) {
      const q = this.pres('captage', x, z, 14); if (!q) continue; const l = Math.hypot(d.x - q[0], d.z - q[1]), ux = (d.x - q[0]) / l, uz = (d.z - q[1]) / l, P = this.tracerEntre('aqueduc', [q[0] + ux * 6.4, q[1] + uz * 6.4], [d.x - ux * (d.r + 3), d.z - uz * (d.r + 3)]); if (!this.passe('aqueduc', P)) continue;
      this.construire('captage', ...q, this.orienter('captage', ...q), true); this.poserTrace('aqueduc', P, true); this.irriguer(); return;
    }
  },

  /* ----- le fil du récit ----- */
  get polypheme() { return this.bats.find(b => b.type === 'polypheme'); },
  allieTombe(b) {
    this.gloire = Math.min(100, this.gloire + 30); const n = this.batis.filter(q => q.genre === 'hutte').length; this.dire('info', b.nom + ' : détruit !'); if (this.acte) return; this.obj(FRERES, 3 - n, 3);
    if (n === 2) this.dire('recit', ['Ulysse', 'La terre a grondé. Là-haut, quelque chose a compté ses frères, et il en manque un.']);
  },
  histoire(dt) {
    this.t0 += dt; this.traitsDivins(dt); this.foudroyer(dt); this.fumer(dt); const p = this.polypheme;
    if (this.acte === 0) { if (this.batis.some(b => b.genre === 'hutte')) return; if (this.eveil === undefined) { this.eveil = 9; this.secousse = .8; this.son.jouer('chute', ...TROIE.palais); this.dire('alerte', 'La montagne tremble. Polyphème se réveille !'); this.obj(['Polyphème s’éveille', 'Ramène tes troupes devant la cité'], 0, 0); } else if ((this.eveil -= dt) <= 0) this.sortirPolypheme(); return; }
    if (this.acte === 1 && p) { this.objectif.p = p.membres[0].pv / p.T.pv; if (p.fuit) this.rentrer(p); else { this.lancerRoc(p, dt); this.suivreChemin(p); if (p.membres[0].pv < p.T.pv * .45) this.fairefuir(p); } }
    if (this.acte === 2) this.guetterAntre(dt);
    if (this.acte === 3 && p) { this.objectif.p = p.membres[0].pv / p.T.pv; this.suivreChemin(p); this.tatonner(p, dt); }
  },
  // des fumerolles et des braises au bord du cratère, et la terre qui gronde de temps en temps
  fumer(dt) { const o = this.son.oreille || [0, 0, 60]; if (Math.hypot(o[0] - TROIE.x, o[1] - TROIE.z) < 170 && R() < dt * 7) { const a = R() * 6.28, r = 6 + R() * 7, x = CRATERE.x + S(a) * r, z = CRATERE.z + C(a) * r; this.fx.braise(x, hauteur(x, z) + 1, z, 1.6); } this.gronde = (this.gronde ?? 70) - dt; if (this.gronde < 0) { this.gronde = 90 + R() * 80; this.secousse = Math.max(this.secousse, .22); this.son.jouer('chute', CRATERE.x, CRATERE.z); } },
  appelerPolypheme(k) { const b = this.creer('polypheme', 0, SEUIL[0], SEUIL[1] + 6, 0); b.membres[0].pv = b.T.pv * k; b.but = b.visee = this.surSonChemin(b); b.ordre = 'assaut'; b.dec = [0, 0]; b.route = []; b.rocT = 6; return b; },
  // le fort lui barre la route : il s'en prend à lui d'abord, puis à la porte du nord, puis au palais
  surSonChemin(p) { const plusAuNord = L => L.sort((a, b) => a.z - b.z)[0], f = plusAuNord(this.forts.filter(f => f.pret && f.z < BASE.z)); if (f) return f; if (!p.brise) { p.brise = 1; const g = plusAuNord(this.batis.filter(b => b.genre === 'porte' && b.camp && b.pret && !b.mort)); if (g) return g; } return this.donjon; },
  suivreChemin(p) { if (!p.visee || p.visee.mort) { p.but = p.visee = this.surSonChemin(p); p.route = []; } },
  sortirPolypheme() {
    this.acte = 1; this.t0 = 0; this.proch = 9e9; this.appelerPolypheme(1); this.secousse = 1; this.son.jouer('tonnerre', ...SEUIL); this.dire('camera', [0, TROIE.porte[1] + 6, 62]); this.dire('alerte', `Polyphème sort de son antre et marche sur ${this.cite_} !`); this.obj(['Polyphème', 'Le fils de Poséidon descend vers la mer : repousse-le'], 0, 0);
  },
  // un roc arraché au sol, lancé de loin sur ce qui serre les rangs
  lancerRoc(p, dt, hasard) {
    const hors = p.membres[0].rech < -6 && p.cible?.membres?.length ? p.cible.membres[R() * p.cible.membres.length | 0] : null; if (hors) { p.rocT = Math.min(p.rocT, 0); p.membres[0].rech = 0; } // hors d'atteinte de la massue : un roc
    p.rocT = (p.rocT ?? 6) - dt; if (p.rocT > 0) return; const a = p.membres[0]; let c = null, m = 0; if (hors) c = { x: hors.x, z: hors.z }; else if (hasard) { const t = R() * 6.28, r = 16 + R() * 34; c = { x: a.x + S(t) * r, z: a.z + C(t) * r }; } else for (const b of this.bats) if (b.camp && !b.cache && !b.civ) { const [x, z] = b.centre(), d = Math.hypot(x - a.x, z - a.z); if (d < 15 || d > 74) continue; const v = b.membres.length + R() * 6; if (v > m) { m = v; c = { x, z }; } }
    p.rocT = c ? [9, 7.5, 6][this.niv] * (hasard ? .55 : 1) : 1.5; if (!c) return; const x = c.x + (R() - .5) * 5, z = c.z + (R() - .5) * 5, d = Math.hypot(x - a.x, z - a.z), T = .9 + d / 34; this.anim(a, 'geantFrappe', .14); a.coup = 1.6; this.son.jouer('lourd', a.x, a.z);
    (this.projectiles ??= []).push({ a: [a.x, a.y + 11, a.z], b: [x, hauteur(x, z), z], t: 0, T, h: 8 + d * .20, gros: 3.2, fini: (u, v) => { const y = hauteur(u, v); this.fx.boum(u, y, v, 34); this.son.jouer('chute', u, v); this.secousse = Math.max(this.secousse, .45); this.autour(u, v, 5.4, (q, e) => { if (!q.camp) return; const l = Math.sqrt(e) + .2, k = 1 - .5 * l / 5.4; if (!q.bat.cav && !q.T.geant) this.projeter(q, (q.x - u) / l, (q.z - v) / l, 5); this.blesser(q, 92 * k, null, 0, 0); }); for (const b of [...this.batis]) if (b.camp && !b.mort && Math.hypot(b.x - u, b.z - v) < (b.r || 2) + 2) this.frapperBati(b, 260, { bat: null, x: u, z: v, y, cap: 0 }); } });
  },
  fairefuir(p) { p.fuit = 1; p.egide = 999; p.cible = null; p.ordre = 'aller'; p.aller(...SEUIL); this.dire('info', 'Polyphème saigne ! Il remonte vers son antre.'); this.dire('recit', ['Ulysse', 'Laissez-le rentrer. On n’abat pas une montagne à coups de lance. Celui-là, il faut lui prendre son œil.']); this.son.jouer('tonnerre', p.x, p.z); this.t0 = 0; },
  rentrer(p) { const a = p.membres[0]; p.egide = 999; if (p.ordre !== 'aller' && Math.hypot(a.x - SEUIL[0], a.z - SEUIL[1]) > 13) p.aller(...SEUIL); if (Math.hypot(a.x - SEUIL[0], a.z - SEUIL[1]) > 13 && this.t0 < 75) return; this.retirer(p); this.acte = 2; this.t0 = 0; this.pieuT = 0; this.son.jouer('chute', ...TROIE.palais); this.secousse = .5; this.objPieu(); for (const s of [-1, 1]) { const b = this.creer('cyclope', 0, s * 13, TROIE.porte[1] + 4, 0); b.garnison = true; } this.dire('camera', [0, TROIE.porte[1] + 4, 56]); this.dire('recit', ['Ulysse', 'Il dort, repu et furieux. Taillons un épieu dans son propre olivier, durcissons-le au feu. Que ton héros et une troupe à pied me rejoignent à l’entrée de l’antre.']); },
  objPieu() { this.obj(['L’épieu d’Ulysse', 'Mène ton héros et une troupe à pied devant l’antre, et tiens l’entrée'], 0, 0); },
  guetterAntre(dt) {
    const pres = b => b.membres.some(a => Math.hypot(a.x - TROIE.porte[0], a.z - TROIE.porte[1]) < 17), M = this.bats.filter(b => b.camp && !b.civ && !b.cache && pres(b)), h = M.some(b => b.T.hero), t = M.some(b => !b.T.hero && !b.cav), eux = this.bats.some(b => !b.camp && !b.cache && pres(b)); this.pieuT = borne((this.pieuT || 0) + (h && t && !eux ? dt / 9 : -dt / 16), 0, 1); this.objectif.p = this.pieuT;
    if (h && t && !eux) { if (!this.ditPieu) { this.ditPieu = 1; this.dire('info', 'L’épieu rougit au feu. Tiens l’entrée !'); } if ((this.grT = (this.grT || 0) - dt) < 0) { this.grT = 1.4; this.son.jouer('chantier', ...TROIE.porte); const [u, v] = [TROIE.palais[0] + 9.5, TROIE.palais[1] + 14.5]; this.fx.braise(u, sol(u, v) + 2, v, 1.4); } }
    if (this.pieuT >= 1) this.aveugler();
  },
  aveugler() {
    this.acte = 3; this.t0 = 0; const p = this.appelerPolypheme(.72); p.rocT = 3; this.secousse = 1.2; this.son.jouer('tonnerre', ...SEUIL); this.fx.boum(SEUIL[0], hauteur(...SEUIL) + 3, SEUIL[1], 60, true); this.dire('camera', [0, TROIE.porte[1] + 10, 66]); this.autour(...SEUIL, 13, a => { if (a.camp && !a.bat.cav) this.projeter(a, (a.x - SEUIL[0]) / 13, 1, 4); });
    this.dire('alerte', 'Polyphème est aveugle ! « Qui m’a fait cela ? Personne ! »'); this.dire('recit', ['Ulysse', 'Il frappe au hasard : écarte tes rangs, et abats-le avant qu’il ne trouve la mer et nos nefs !']); this.obj(['Le géant aveugle', 'Abats Polyphème avant qu’il n’atteigne ta cité'], 0, 0);
  },
  // il avance à tâtons : tantôt vers la mer, tantôt vers un bruit
  tatonner(p, dt) { this.lancerRoc(p, dt, R() < .6); p.tat = (p.tat ?? 5) - dt; if (p.tat < 0) { p.tat = 6 + R() * 5; const a = p.membres[0], t = (R() - .5) * 2.2; p.cible = null; p.route = [pointLibre(borne(a.x + S(t) * 20, -90, 90), a.z + C(t) * 22)]; this.secousse = Math.max(this.secousse, .2); if (R() < .4) this.son.jouer('tonnerre', a.x, a.z); } },
  apresMort(b) {
    if (b.type === 'polypheme') { if (this.acte === 3) return this.finir(true); this.acte = 2; this.t0 = 0; this.objPieu(); return; }
    if (b.type === 'ulysse' && b.camp && b !== this.heros) this.dire('alerte', 'Ulysse est blessé.');
  },

  /* ----- les razzias : les Cicones par la plaine, un Cyclope de temps en temps ----- */
  ennemi(dt) {
    if (this.acte > 0 || this.eveil !== undefined) return; const hut = this.batis.filter(b => b.genre === 'hutte'), cic = hut.find(h => h.peuple === 'lyciens'), cyc = hut.filter(h => h.peuple !== 'lyciens');
    this.renfort -= dt; if (this.renfort <= 0) { this.renfort = [100, 70, 55][this.niv]; if (hut.length && this.bats.filter(b => b.garnison && !b.haut).length < [6, 9, 12][this.niv]) { const h = hut[R() * hut.length | 0], L = h === cic ? ['archerTroyen', 'garde', 'dardanien'] : ['dardanien', 'archerTroyen'], b = this.creer(L[R() * L.length | 0], 0, h.x + (R() - .5) * 8, h.z + 15, 0); b.garnison = true; } }
    if (this.proch > 42 && this.proch - dt <= 42) this.guet(); this.proch -= dt; if (this.proch > 0) return;
    this.vague++; const k = this.vague, n = this.niv, comp = []; let bud = (1.6 + k * [.56, .78, .92][n]) * [.8, 1, 1.15][n] * (cic ? 1 : .55) * this.ampleur(k); if (cyc.length && this.grande(k)) { comp.push('cyclope'); bud -= 1.2; } const L = ['dardanien', 'archerTroyen', 'garde', 'dardanien', 'amazone', 'garde', 'charT']; let i = 0; while (bud > .6 && comp.length < this.plusGrand(k)) { const t = L[(i++ + (k > 2 ? k : 0)) % L.length]; if (t === 'charT' && k < 4 || t === 'amazone' && k < 2) continue; comp.push(t); bud -= t === 'charT' ? 1.6 : t === 'amazone' ? 1.2 : 1; }
    const libres = this.moulins.filter(m => m.camp), dehors = this.batis.filter(b => b.camp && !b.trace && !b.fo && b.genre !== 'donjon' && Math.hypot(b.x - BASE.x, b.z - BASE.z) > BASE.r + 4), de = R(), but = libres.length && de < .28 ? libres[R() * libres.length | 0] : dehors.length && de < .6 && k > 1 ? dehors[R() * dehors.length | 0] : this.donjon, actifs = this.bats.filter(b => !b.camp).length;
    const ost = comp.slice(0, Math.max(1, this.place_(k) - actifs)).map((t, i) => { const d = t === 'cyclope' ? cyc[k % cyc.length] : cic || hut[i % hut.length], b = this.creer(t, 0, d.x + (R() - .5) * 9, d.z + 15 + (i % 3) * 3, 0); b.but = but; b.ordre = 'assaut'; b.dec = [((i % 3) - 1) * 9, -(i / 3 | 0) * 8]; b.route = []; return b; }); if (this.grande(k)) this.rassembler(ost, but);
    this.proch = this.repit(k); this.dire('vague', { k, cyclope: comp.includes('cyclope'), but: but.genre ? (but === this.donjon ? '' : but.nom) : 'sanctuaire' }); this.son.jouer('tambour');
  },

  /* ----- reprendre une partie ----- */
  restaurer(o) {
    this.dedans = []; Memoire.restaurer.call(this, o); if (this.acte === 0) this.obj(FRERES, 3 - this.batis.filter(q => q.genre === 'hutte').length, 3); else if (this.acte === 2) this.objPieu(); else if (this.acte === 3) { if (!this.polypheme) this.appelerPolypheme(.72); this.obj(['Le géant aveugle', 'Abats Polyphème avant qu’il n’atteigne ta cité'], 0, 0); }
  },
};
