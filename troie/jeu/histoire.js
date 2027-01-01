// L'histoire : la plage, les alliés, Hector, la ruse d'Ulysse, la nuit et la chute de Troie. Et les dieux.
import { hauteur, obstacle, sol, FORT, TROIE, ALLIES, lisse, mel } from './monde.js';
import { TYPES, ville, majPassages, pointLibre } from './bataille.js';

const R = Math.random, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v;
import { HEROS } from './heros.js';
import { BATIS } from './cite.js';
export const DIEUX = {
  zeus: { nom: 'Zeus', pouvoir: 'La foudre', role: 'La foudre court le long de l’éclair que tu dessines', phrase: 'Zeus tonne !' },
  poseidon: { camp: 1, nom: 'Poséidon', pouvoir: 'Le séisme', role: 'La terre s’ouvre sous le trait que tu dessines', phrase: 'Poséidon ébranle la terre !' },
  apollon: { camp: 0, nom: 'Apollon', pouvoir: 'La pluie d’argent', role: 'Une averse de flèches suit le geste que tu dessines', phrase: 'Apollon descend, pareil à la nuit !' },
  aphrodite: { camp: 0, nom: 'Aphrodite', pouvoir: 'Le charme', role: 'Les ennemis que tu entoures baissent les armes', phrase: 'Aphrodite étend son charme !' },
  athena: { camp: 1, nom: 'Athéna', pouvoir: 'L’égide', role: 'Les troupes que tu entoures deviennent invulnérables et guérissent', phrase: 'Athéna étend son égide !' },
};
const JOUR = 0, HECTOR = 1, RUSE = 2, EMBARQUER = 3, OFFRANDE = 4, NUIT = 5, ASSAUT = 6;

export const Histoire = {
  /* ----- les archers des murs ----- */
  gardesDesMurs() {
    const P = this.M.rondeT, n = P.length, cum = [0]; for (let i = 0; i < n; i++) { const q = P[(i + 1) % n]; cum.push(cum[i] + Math.hypot(q[0] - P[i][0], q[1] - P[i][1])); } this.roT = { P, cum, total: cum[n], occ: new Array(n).fill(null), marches: [], bati: null };
    const L = P.map((p, i) => [i, p]).filter(([, p]) => p[5] && Math.abs(p[6]) < 1.5 && Math.abs(p[6]) > .22), G = [L.filter(q => q[1][6] < -.75), L.filter(q => q[1][6] < 0 && q[1][6] >= -.75), L.filter(q => q[1][6] > 0 && q[1][6] <= .75), L.filter(q => q[1][6] > .75)]; for (const g of G) this.posterMur(g);
  },
  posterMur(g) { const n = Math.min(7, g.length); if (!n) return; const b = this.creer('archerTroyen', this.grec ? 0 : 1, TROIE.x, TROIE.z + 20, 0, n); b.membres.forEach((a, i) => { const [k, p] = g[Math.floor((i + .5) * g.length / n)]; a.x = p[0]; a.z = p[1]; a.y = p[2]; a.sur = true; a.post = k; a.rail = null; a.bas = false; a.ri = k; }); b.ro = this.roT; b.haut = true; b.ordre = 'rempart'; b.garnison = true; b.decor = !this.grec; b.mur_ = g; b.esc = { pied: [0, -120], pts: [], k: 0 }; b.postes = []; return b; },

  /* ----- le fil du récit ----- */
  debuter(charge) { if (this.ouvrirRecit_(charge?.recit)) return; if (this.gb) return; if (!this.grec) return this.obj(['Défends Troie', 'Détruis les trois avant-postes achéens'], 0, 3); this.obj(['Tiens la plage', 'Détruis les trois camps alliés de Troie'], 0, 3); },
  obj(t, n, max) { this.objectif = { titre: t[0], texte: t[1], n, max }; this.dire('objectif'); },
  allieTombe(b) { this.gloire = Math.min(100, this.gloire + 30); const n = this.batis.filter(q => q.genre === 'hutte').length; this.dire('info', b.nom + ' : pris ! Les dieux applaudissent.'); if (this.acte === JOUR) this.obj(this.grec ? ['Tiens la plage', 'Détruis les trois camps alliés de Troie'] : ['Défends Troie', 'Détruis les trois avant-postes achéens'], 3 - n, 3); },
  histoire(dt) {
    if (this.recit) return this.menerRecit_(dt); if (this.gb) return this.menerBataille(dt); if (!this.grec) return this.histoireT(dt);
    this.t0 += dt; this.sortie_ = Math.max(0, (this.sortie_ || 0) - dt); if (this.acte < OFFRANDE) this.fleches_d_Apollon(dt); this.traitsDivins(dt); this.foudroyer(dt);
    if (this.acte === JOUR) { const n = this.batis.filter(b => b.genre === 'hutte').length; const mq = this.manqueRang('chef'); if (n <= 1 && mq && this.hT === undefined && !this.guette_) { this.guette_ = true; this.dire('alerte', 'Hector t’observe du haut des murs.'); this.obj(['Hector attend', 'Il sortira t’affronter quand ton camp sera devenu ' + mq + '. Bâtis !'], 0, 0); } if (this.hT === undefined && (n <= 1 && !mq || this.vague >= [10, 9, 8][this.niv])) { this.hT = 14; this.dire('alerte', 'Les cors de Troie résonnent… Hector s’arme.'); this.son.jouer('tambour'); } if (this.hT !== undefined && (this.hT -= dt) <= 0) this.sortirHector(); }
    if (this.acte === RUSE || this.acte === EMBARQUER) { this.surveillerCheval(dt); this.escarmouches(dt); }
    if (this.acte === OFFRANDE) this.jouerCine(dt);
    if (this.acte === NUIT) this.infiltration(dt);
    if (this.acte === ASSAUT) this.sac(dt);
  },
  sortirHector() {
    this.acte = HECTOR; this.t0 = 0; this.proch = 9e9; this.sortie_ = 14; const z = TROIE.porte[1] + 9, S = (t, x, d) => { const b = this.creer(t, 0, x, z + d, 0); b.but = this.donjon; b.ordre = 'assaut'; b.dec = [borne(x, -9, 9), -d]; b.route = []; return b; }; this.hector = S('hector', 0, 12);
    const L = [[['garde', -5, 4], ['dardanien', 5, 4], ['archerTroyen', 0, 0]], [['charT', 0, 5], ['garde', -8, 2], ['dardanien', 8, 2], ['archerTroyen', 0, -1]], [['charT', -7, 6], ['charT', 7, 6], ['garde', -8, 0], ['garde', 8, 0], ['dardanien', 0, 1], ['archerTroyen', 0, -2]]][this.niv]; for (const q of L) S(...q);
    this.dire('alerte', 'Hector sort de Troie à cheval !'); this.dire('camera', [0, z + 14, 40]); this.son.jouer('cor'); this.obj(['Hector', 'Le plus grand des Troyens marche sur tes nefs : arrête-le'], 0, 0);
  },
  apresMort(b) {
    if (this.recit) return this.recit.m.mort?.(this, this.recit, b); if (!this.grec) return this.apresMortT(b);
    if (b === this.hector && this.acte === HECTOR) { this.gloire = 100; this.acte = RUSE; this.t0 = 0; this.or += 150; this.fer += 200; this.dire('info', 'Hector est tombé. Troie pleure et s’enferme derrière ses murs.'); this.son.jouer('hourra', b.x, b.z); this.arriverUlysse(); }
    if (b === this.ulysse && this.ch.hero !== 'ulysse' && this.acte < OFFRANDE) { this.ulysse = null; this.ulT = 35; this.dire('alerte', 'Ulysse est blessé. Il reviendra au palais.'); }
    if (this.acte === NUIT && !this.bats.some(q => q.camp && q.commando)) this.finir(false);
    if (this.acte === ASSAUT && !this.bats.some(q => q.camp && !q.civ)) this.finir(false);
  },
  arriverUlysse() { this.ulysse = this.heros?.type === 'ulysse' ? this.heros : this.bats.find(b => b.camp && b.type === 'ulysse') || this.creer('ulysse', 1, this.donjon.x + 5, this.donjon.z - this.donjon.r - 9, Math.PI); this.dire('recit', ['Ulysse', 'Neuf ans que ces murs nous résistent : un dieu les a bâtis. Offrons aux Troyens un cheval de bois… et cachons-nous dedans.']); this.objRuse(); },
  objRuse() { const m = this.manqueRang('ruse'); this.obj(['La ruse d’Ulysse', m ? 'Un tel cheval demande des maîtres charpentiers. Fais d’abord de ton camp ' + m + '.' : `Bâtis le cheval de Troie avec le marteau (${BATIS.cheval.cout.bois} bois, ${BATIS.cheval.cout.or} or)`], 0, 0); },
  rangPasse() { if (this.acte === 2 && !this.manqueRang('ruse')) { if (this.grec) { if (this.cheval_) return; this.objRuse(); this.dire('recit', ['Ulysse', 'Voilà la cité qu’il me fallait. Au travail : le cheval nous attend !']); } else if (!this.nefs) { this.poserNefs([]); this.dire('recit', ['Hector', 'Nos forges ont donné les torches. Aux nefs, maintenant : apportez le feu !']); } } },
  get cheval_() { return this.batis.find(b => b.genre === 'cheval'); },
  chevalPret(b) { this.acte = EMBARQUER; this.dedans ??= []; this.obj(['Dans le ventre du cheval', 'Touche le cheval et fais-y monter jusqu’à trois troupes à pied'], this.dedans.length, 3); this.dire('recit', ['Ulysse', 'Il est magnifique. Choisis tes meilleurs hommes à pied : ils se cacheront dans son ventre.']); this.dire('camera', [b.x, b.z, 38]); },
  chevalPerdu() { if (this.acte === EMBARQUER) { this.acte = RUSE; this.obj(['La ruse d’Ulysse', 'Rebâtis le cheval de Troie avec le marteau'], 0, 0); } },
  peutMonter(b) { return b.camp && !b.civ && !b.cav && !b.T.hero && !b.haut && !b.mort; },
  embarquerDans(b) { const c = this.cheval_; if (!c || !this.peutMonter(b) || this.dedans.length + this.bats.filter(q => q.versCheval).length >= 3) return false; const [x, z] = b.centre(), l = Math.hypot(x - c.x, z - c.z) || 1; b.aller(c.x + (x - c.x) / l * (c.r + 2), c.z + (z - c.z) / l * (c.r + 2)); b.versCheval = 1; return true; },
  surveillerCheval(dt) {
    if (this.ulT > 0 && (this.ulT -= dt) <= 0) this.ulysse = this.creer('ulysse', 1, this.donjon.x + 5, this.donjon.z - this.donjon.r - 9, Math.PI); if (this.acte !== EMBARQUER) return; const c = this.cheval_; if (!c) return;
    for (const b of [...this.bats]) if (b.versCheval) { const [x, z] = b.centre(); if (b.ordre === 'attaquer') { b.versCheval = 0; continue; } if (Math.hypot(x - c.x, z - c.z) < c.r + 6.5 && (b.vT = (b.vT || 0) + dt) > .8) { this.dedans.push({ type: b.type, n: b.membres.length, pv: b.pv * b.N / b.membres.length }); this.retirer(b); this.son.jouer('depose', c.x, c.z); this.dire('info', b.T.nom + ' : cachés dans le cheval (' + this.dedans.length + ' sur 3).'); this.fx.poussiere(c.x + 3, c.y, c.z, 0, 0, 1); this.obj(this.dedans.length < 3 ? ['Dans le ventre du cheval', 'Fais monter d’autres hommes ou offre le cheval aux Troyens'] : ['Le cheval est plein', 'Touche le cheval et offre-le aux Troyens'], this.dedans.length, 3); this.dire('panneau'); } }
  },
  // pendant le chantier, Troie lance encore de petites sorties
  escarmouches(dt) {
    this.escT = (this.escT ?? [80, 62, 48][this.niv]) - dt; if (this.escT > 0) return; this.escT = [95, 74, 58][this.niv]; if (this.bats.filter(b => !b.camp && !b.haut).length > 4) return; const L = [['dardanien', 'archerTroyen'], ['garde', 'dardanien', 'archerTroyen'], ['charT', 'garde', 'dardanien', 'archerTroyen']][this.niv], but = this.cheval_ || this.donjon; this.sortie_ = 7;
    L.forEach((t, i) => { const b = this.creer(t, 0, ((i % 3) - 1) * 4.5, TROIE.porte[1] + 9 + (i / 3 | 0) * 5, 0); b.but = but; b.ordre = 'assaut'; b.dec = [((i % 3) - 1) * 9, 0]; b.route = []; }); this.dire('alerte', but === this.donjon ? 'Une troupe troyenne sort vers le camp.' : 'Des Troyens veulent brûler le cheval !'); this.son.jouer('tambour');
  },
  retirer(b) { this.liberer(b); if (b.T.cata && b.membres[0]) this.oterCataR_(b.membres[0]); const i = this.bats.indexOf(b); if (i >= 0) this.bats.splice(i, 1); b.mort = true; b.membres.length = 0; },

  /* ----- l'offrande : le cheval entre dans Troie ----- */
  offrir() {
    if (this.acte !== EMBARQUER || !this.dedans.length) return false; this.acte = OFFRANDE; const c = this.cheval_; for (const b of this.bats) b.versCheval = 0;
    this.reserve = []; for (const b of [...this.bats]) if (b.camp && !b.civ) { if (b.type !== 'ulysse') this.reserve.push({ type: b.type, ar: b.armee?.id, n: b.membres.length, pv: Math.max(.6, b.pv * b.N / b.membres.length) }); this.retirer(b); } this.chef = this.ch.hero === 'ulysse' ? 'achille' : this.ch.hero; if (!this.reserve.some(q => q.type === this.chef)) this.reserve.unshift({ type: this.chef, n: 1, pv: 1 }); this.heros = this.ulysse = null; this.herosT = 0;
    for (const b of [...this.bats]) if (!b.camp) this.retirer(b); for (const [x, z, r] of c.occ) obstacle(x, z, r, -1); c.occ = []; majPassages(c.x, c.z, c.r + 6); this.M.detacher(c.mesh); this.batis = this.batis.filter(b => b !== c); this.colosse = c.mesh; this.colosse.traverse(e => { if (e.isMesh) e.material = this.matCheval ??= e.material; }); this.cine = { t: 0, k: 0, fig: [] }; this.M.nefs.forEach(n => { n.visible = false; this.M.detacher(n); }); this.placerCheval(-74); this.foule(); this.dire('cine', true); this.son.jouer('depose'); return true;
  },
  placerCheval(z) { const h = this.colosse; h.position.set(0, Math.max(hauteur(0, z), hauteur(0, z - 4) * .5 + hauteur(0, z + 4) * .5), z); h.rotation.set(Math.atan2(hauteur(0, z - 4) - hauteur(0, z + 4), 8) * -1, Math.PI, 0, 'YXZ'); this.zC = z; },
  foule() { // des Troyens poussent, tirent et acclament
    const F = this.cine.fig, un = (geo, x, z, cl, cap, role, k) => { const T = TYPES[geo] || TYPES.villageois; if (T.famille === 'civ') cl = { cri: 'vCri', repos: 'vRepos', marche: 'vMarche' }[cl] || cl; const C = [[.62, .18, .08], [.66, .42, .14], [.20, .26, .46], [.70, .62, .46], [.36, .14, .28]][k % 5]; F.push({ T, geo, camp: 0, x, z, y: hauteur(x, z), cap, role, u: x, w: z, etat: 'vif', pv: 1, ty: 0, tang: 0, roul: 0, ech: 1.42 * (.95 + R() * .1), eclat: 0, v: 0, id: k * 7 + 3, clA: cl, clB: cl, phA: 0, phB: R(), mx: 1, seul: false, teinte: T.famille === 'civ' ? C : null, sou: [R() * 6, 0, 0, 0], al: 'idle', alA: 'idle', chA: 0, chB: 0, chM: 1, vit: .85 + R() * .3 }); };
    let k = 0; for (let i = 0; i < 10; i++) un(i % 3 ? 'dardanien' : 'garde', (i % 5 - 2) * .92, 6.0 + (i / 5 | 0) * 1.3, 'pousser', Math.PI, 'pousse', k++); for (let i = 0; i < 12; i++) un(i % 2 ? 'villageois' : 'dardanien', (i % 2 ? 1 : -1) * (1.7 + .1 * (i % 3)), -8.4 - (i / 2 | 0) * 1.25, 'marche', Math.PI, 'tire', k++);
    for (let i = 0; i < 44; i++) { const s = i % 2 ? 1 : -1, z = -153 - (i / 2 | 0) * 2.6, x = s * (z > -161 ? 9 + R() * 4 : z > -186 ? 5.6 + R() * 1.4 : 9 + R() * 8); if (z > -173 && z < -160) continue; un(['villageois', 'villageoise', 'villageoise', 'dardanien', 'villageois'][i % 5], x, z, i % 5 === 3 ? 'cri' : i % 3 ? 'cri' : 'repos', -s * Math.PI / 2, 'foule', k++); } this.figurants = F;
  },
  jouerCine(dt) {
    const c = this.cine; c.t += dt; const t = c.t, dire = (k, a, b) => { if (c.k < k) { c.k = k; this.dire('legende', b ? [a, b] : [a]); } };
    if (t > .2) dire(1, 'Au matin, la plage est vide. Les nefs ont disparu.'); if (t > 5.2) dire(2, 'Devant les portes Scées, il ne reste qu’un cheval, offrande à Athéna.'); if (t > 9.5 && c.k < 3) { dire(3, 'Les Troyens ouvrent leur ville. « Tirez-le jusqu’au temple ! »'); this.son.jouer('hourra'); }
    this.M.porte.vers = t > 8 && t < 33 ? 1 : 0; const p = lisse(t, 9.5, 30), z = mel(-143, TROIE.place[1], p); this.placerCheval(z); const av = t > 9.5 && t < 30 ? 1 : 0; if (av && R() < dt * 14) for (const s of [-1, 1]) this.fx.poussiere(s * 2.4, hauteur(0, z), z + 3, 0, 1, 1); if (av && (c.gr = (c.gr || 0) - dt) < 0) { c.gr = 2.4 + R(); this.son.jouer('arbre', 0, z); }
    for (const f of c.fig) { if (f.role !== 'foule') { f.x = f.u; f.z = z + f.w; f.y = hauteur(f.x, f.z); if (!av && t > 30) { if (!/cri$/i.test(f.clB)) { f.clA = f.clB; f.phA = f.phB; f.clB = f.T.famille === 'civ' ? 'vCri' : 'cri'; f.mx = 0; } } f.phB += dt * (f.role === 'pousse' ? .55 : /cri$/i.test(f.clB) ? f.vit : .62) * (av || t > 30 ? 1 : .0); } else f.phB += dt * f.vit * (/cri$/i.test(f.clB) ? .9 : .35); f.mx = Math.min(1, f.mx + dt * 4); this.souffler(f, dt); }
    // la caméra du récit
    const K = [[0, [26, 14, 322], [0, 5, 262], 34], [5, [-14, 10, 306], [-6, 5, 262], 38], [5.01, [-9, 2.9, -120], [0, 9.5, -145], 42], [9.6, [-11.5, 3.6, -122], [0, 8.6, -146], 38], [9.61, [-2.3, 2.7, 0], [.4, 3.0, 0], 30], [14, [-3.0, 2.9, 0], [.2, 3.2, 0], 27], [14.01, [-1.2, 2.8, -171], [7.4, 2.5, -181], 30], [18.4, [.8, 2.9, -174], [8.4, 2.7, -186], 26], [18.41, [7, 21, -241], [0, 14, -176], 40], [30, [10, 20.5, -241], [0, 15.5, -204], 40], [30.01, [8.5, 2.9, -229], [0, 8.5, -210], 44], [36, [5.5, 3.2, -231], [0, 10, -209], 40], [36.01, [13, 18, -238], [0, 16, -208], 40], [44, [18, 27, -242], [0, 15, -208], 42]];
    let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [a, b] = [K[i], K[i + 1]], q = lisse(t, a[0], b[0]) * .6 + borne((t - a[0]) / (b[0] - a[0]), 0, 1) * .4; c.cam = [0, 1].map(j => a[1 + j].map((v, n) => mel(v, b[1 + j][n], q))); c.cam[2] = mel(a[3], b[3], q);
    if (a[0] === 9.61) { c.cam[0][2] = z - 24 + q * 1.5; c.cam[1][2] = z - 8; } if (c.cam[0][1] < 5) { c.cam[0][0] += .03 * Math.sin(t * 1.7); c.cam[0][1] += .025 * Math.sin(t * 2.3 + 1); for (const p of [c.cam[0], c.cam[1]]) p[1] += Math.max(0, hauteur(p[0], p[2])); }
    this.nuitVers = t > 33 ? 1 : 0; if (t > 34) dire(4, 'Toute la soirée, Troie danse et boit. Puis la ville s’endort.'); if (t > 39.5) dire(5, 'Dans le ventre du cheval, Ulysse retient son souffle.'); if (t > 44) this.debutNuit();
  },
  passerCine() { if (this.cine?.passer) return this.cine.passer(); if (this.cine?.mer) return this.finArrivee(); if (this.acte === OFFRANDE) this.debutNuit(); },

  /* ----- la nuit : ouvrir les portes de l'intérieur ----- */
  debutNuit() {
    this.acte = NUIT; this.t0 = 0; this.figurants = []; this.cine = null; this.nuitVers = 1; this.nuitNoire = true; this.M.porte.vers = 0; this.M.porte.ouvre = .001; ville.fermee = true; this.placerCheval(TROIE.place[1]); if (!this.chevalOcc) { this.chevalOcc = true; obstacle(0, TROIE.place[1], 3.6, 1); majPassages(0, TROIE.place[1], 8); this.M.fixer(this.colosse); } this.M.nefs.forEach((n, i) => { if (!n.visible && !n.userData.port && (!this.debarque || this.navires.some(q => q.m === n))) { n.visible = true; this.M.fixer(n); } });
    this.dire('cine', false); this.dire('nuit'); const z = TROIE.place[1], C = [{ type: 'ulysse', n: 1, pv: 1 }, ...this.dedans]; C.forEach((q, i) => { const b = this.creer(q.type, 1, [5.5, -6, 6.5, -5.5][i], z + [5.5, 5, -1.5, -3][i], 0, q.n); for (const a of b.membres) a.pv = a.T.pv * Math.min(1, q.pv); b.commando = true; if (q.type === 'ulysse') { this.ulysse = b; if (this.ch.hero === 'ulysse') this.heros = b; } const P = b.centre(); this.fx.poussiere(P[0], hauteur(...P), P[1], 0, 0, 1); });
    // quelques gardes à la porte, d'autres endormis près des feux
    const n = [4, 6, 8][this.niv]; for (const s of [-1, 1]) this.creer('garde', 0, s * 4.6, TROIE.porte[1] - 9, Math.PI, n); if (this.niv > 0) this.creer('archerTroyen', 0, 0, TROIE.porte[1] - 13, Math.PI, 5); const D = [[-22, -193, 'dardanien'], [22, -222, 'dardanien'], [-20, -227, 'garde'], [23, -191, 'garde']]; for (const [x, w, t] of D) { const b = this.creer(t, 0, x, w, R() * TAU, 7); b.dort = true; for (const a of b.membres) { a.cap = R() * TAU; a.phB = R(); a.clA = a.clB = 'dort'; } }
    this.porteT = 0; this.obj(['Ouvre les portes', 'Mène tes hommes à la porte Scée et tiens-la'], 0, 0); this.dire('camera', [0, z + 15, 40, Math.PI, 1]); this.dire('choisir', this.bats.filter(b => b.commando)); this.dire('recit', ['Ulysse', 'Silence. Les gardes de la porte d’abord. Dès qu’elle s’ouvre, ' + HEROS[this.chef].nom + ' et toute l’armée entrent.']);
  },
  reveiller(b) { if (!b.dort) return; b.dort = false; for (const a of b.membres) { a.clB = ''; this.anim(a, 'releve', .2); a.etat = 'terre'; a.t = .7; } },
  infiltration(dt) {
    const Z = TROIE.porte[1]; for (const b of this.bats) if (b.dort) { const [x, z] = b.centre(); if (this.bats.some(q => q.commando && q.membres.some(a => Math.hypot(a.x - x, a.z - z) < 6.5))) this.reveiller(b); }
    const pres = this.bats.filter(b => b.commando && b.membres.some(a => Math.abs(a.x) < 8 && a.z > Z - 12 && a.z < Z)), eux = this.bats.some(b => !b.camp && !b.dort && b.membres.some(a => Math.abs(a.x) < 12 && a.z > Z - 17 && a.z < Z + 2)); this.porteT = borne(this.porteT + (pres.length && !eux ? dt / 6 : -dt / 12), 0, 1); this.objectif.p = this.porteT; if (this.porteT >= 1) this.ouvrirPorte(); else if (pres.length && !eux && (this.grT = (this.grT || 0) - dt) < 0) { this.grT = 1.6; this.son.jouer('chantier', 0, Z); }
  },
  ouvrirPorte() {
    this.acte = ASSAUT; this.t0 = 0; this.M.porte.basculer(true); ville.fermee = false; majPassages(0, TROIE.porte[1], 9); this.tourN.pv = this.tourN.max; if (!this.batis.includes(this.tourN)) this.batis.push(this.tourN); this.son.jouer('cor'); this.son.jouer('chute', 0, TROIE.porte[1]); this.secousse = .4;
    let i = 0; for (const q of this.reserve.slice(0, 14)) { const b = this.creer(q.type, 1, ((i % 5) - 2) * 8.5, TROIE.porte[1] + 26 + (i / 5 | 0) * 9, Math.PI, q.n); for (const a of b.membres) a.pv = a.T.pv * Math.min(1, q.pv); if (q.type === this.ch.hero) this.heros = b; if (q.ar) { const a = this.armees?.find(a => a.id === q.ar); if (a) { b.armee = a; b.forme = a.forme; a.retour = 0; } } b.bonus = 14; b.ordre = 'aller'; b.route = [[((i % 3) - 1) * 2, TROIE.porte[1] + 6], [((i % 3) - 1) * 3, TROIE.porte[1] - 12 - (i / 3 | 0) * 4]]; b.poste = b.route[1]; if (!b.cav) { b.marche = false; } i++; }
    for (const b of this.bats) if (b.dort) this.reveiller(b); // la garde de Priam tient l'acropole
    [['garde', -9, 15], ['garde', 9, 15], ['archerTroyen', 0, 11], ['dardanien', -16, 14], ['charT', 16, 14], ['garde', 0, 20]].slice(0, [3, 5, 6][this.niv]).forEach(([t, x, d]) => { const b = this.creer(t, 0, x, TROIE.palais[1] + d, 0); b.ordre = 'garder'; b.poste = [x, TROIE.palais[1] + d]; }); this.renfT = 8; this.incendies = []; this.feuT = 4; this.dire('camera', [0, TROIE.porte[1] - 1, 44, Math.PI]); this.vue_ = 7; this.dire('recit', [HEROS[this.chef].nom, 'Les portes sont ouvertes ! À moi, Achéens : au palais de Priam !']); this.obj(['Prends Troie', 'Détruis le palais de Priam, sur l’acropole'], 0, 0);
  },
  sac(dt) {
    this.objectif.p = 1 - this.tourN.pv / this.tourN.max; if (this.vue_ > 0 && (this.vue_ -= dt) <= 0) this.dire('camera', [0, TROIE.place[1] - 14, 62, 0]); this.renfT -= dt; if (this.renfT <= 0 && !this.tourN.mort) { this.renfT = [22, 17, 13][this.niv]; if (this.bats.filter(b => !b.camp).length < [6, 9, 12][this.niv]) { const L = ['garde', 'dardanien', 'archerTroyen', 'garde', 'dardanien'], t = L[(this.kR = (this.kR || 0) + 1) % L.length], m = this.M.maisons[R() * this.M.maisons.length | 0], b = this.kR % 2 ? this.creer(t, 0, (R() - .5) * 20, TROIE.palais[1] + 24, 0) : this.creer(t, 0, m[0], m[2] + 5, 0); b.ordre = 'assaut'; b.but = { x: 0, z: TROIE.place[1] + 6, camp: 1, genre: 'place' }; b.dec = [0, 0]; } }
    this.feuT -= dt; if (this.feuT <= 0 && this.incendies.length < 9) { this.feuT = 7; const M = this.M.maisons.filter(m => !this.incendies.includes(m)); if (M.length) { const m = M[R() * M.length | 0]; this.incendies.push(m); this.son.jouer('feu', m[0], m[2]); } }
  },
  reprendreNuit() { for (const b of [...this.bats]) if (!b.civ) this.retirer(b); this.corps = []; this.fin = null; if (!this.M.porte.fermee) this.M.porte.basculer(false); this.batis = this.batis.filter(b => b !== this.tourN); this.incendies = []; this.heros = null; ville.fermee = true; majPassages(0, TROIE.porte[1], 9); this.essais = (this.essais || 0) + 1; this.reserve.splice(1, 0, { type: 'char', n: 4, pv: 1 }, { type: 'myrmidon', n: 10, pv: 1 }); this.debutNuit(); this.gloire = 100; },

  /* ----- les dieux ----- */
  pouvoir(x, z) {
    if (this.gloire < 100 || this.fin) return false; this.gloire = 0; const d = this.dieu || 'zeus'; this.son.jouer(d === 'athena' ? 'egide' : 'tonnerre'); this.dire('info', DIEUX[d].phrase);
    if (d === 'zeus') { this.foudres = Array.from({ length: 9 }, (_, i) => { const a = R() * TAU, r = i ? 3 + R() * 9 : 0; return { t: .25 + i * .26, x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }; }); }
    else if (d === 'poseidon') { this.seisme = { t: 0, k: 0, x, z }; this.fx.onde(x, z, 24, [.35, .75, 1], 2.2); }
    else if (d === 'apollon') { this.pluie = Array.from({ length: 46 }, (_, i) => { const a = R() * TAU, r = Math.sqrt(R()) * 13; return { t: .2 + i * .075, x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }; }); this.fx.onde(x, z, 14, [1, .86, .45], 3.2); }
    else if (d === 'aphrodite') { for (const b of this.bats) { const [u, v] = b.centre(); if (Math.hypot(u - x, v - z) > 26 || b.haut) continue; if (!b.camp) { b.egare = 10; b.cible = null; b.route = []; b.but && (b.route = []); } else for (const a of b.membres) { a.pv = Math.min(a.T.pv, a.pv + a.T.pv * .6); this.fx.soin(a.x, a.y + 1.2, a.z); } } this.fx.onde(x, z, 26, [1, .55, .72], 2.4); }
    else { for (const b of this.bats) if (b.camp) { const [u, v] = b.centre(); if (Math.hypot(u - x, v - z) < 24) { b.egide = 16; for (const a of b.membres) { a.pv = Math.min(a.T.pv, a.pv + a.T.pv * .5); this.fx.soin(a.x, a.y + 1.2, a.z); } } } this.fx.dome(x, z, 22, 16); this.fx.onde(x, z, 24, [1, .84, .4], 1.6); }
    return true;
  },
  foudroyer(dt) {
    if (this.pluie?.length) this.pluie = this.pluie.filter(f => { if ((f.t -= dt) > 0) return true; const y = hauteur(f.x, f.z); this.fx.fleche([f.x - 16, y + 46, f.z - 24], [f.x, y + .2, f.z], .55, 2, () => { this.fx.boum(f.x, y, f.z, 5, true); this.son.jouer('impact', f.x, f.z); this.autour(f.x, f.z, 2.3, (a, q) => { if (!a.camp === !!f.e) return; a.parQui = 'dieu'; this.blesser(a, a.T.hero ? 34 : a.T.geant ? 60 : 62, null, 0, 0); }); this.ebranler(f.x, f.z, 1.5, 60); }); if (R() < .35) this.son.jouer('arc', f.x, f.z); return false; });
    if (this.foudres?.length) this.foudres = this.foudres.filter(f => { if ((f.t -= dt) > 0) return true; const y = hauteur(f.x, f.z); this.fx.eclair(f.x, y, f.z); this.fx.boum(f.x, y, f.z, 16, true); this.son.jouer('foudre', f.x, f.z); this.secousse = Math.max(this.secousse, .45); this.autour(f.x, f.z, 4.4, (a, q) => { if (!a.camp === !!f.e) return; const l = Math.sqrt(q) + .2, u = (a.x - f.x) / l, v = (a.z - f.z) / l; if (!a.bat.cav && !a.T.geant) this.projeter(a, u, v, 5); a.parQui = 'dieu'; this.blesser(a, (a.T.hero ? 150 : a.T.geant ? 230 : 210) * (f.f || 1), null, u * 3, v * 3); }); this.ebranler(f.x, f.z, 5, 420 * (f.f || 1)); if (f.feu) this.embraser(f.x, f.z); return false; });
    const s = this.seisme; if (s) { s.t += dt; this.secousse = Math.max(this.secousse, .7 * (1 - s.t / 3)); if (R() < dt * 40) { const a = R() * TAU, r = Math.sqrt(R()) * 22, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; this.fx.boum(x, hauteur(x, z), z, 3); } if (s.t > .3 + s.k * .8 && s.k < 3) { s.k++; this.son.jouer('chute', s.x, s.z); this.autour(s.x, s.z, 22, (a, q) => { if (!a.camp === !!s.e) return; const l = Math.sqrt(q) + .2; if (!a.bat.cav && !a.T.geant) this.projeter(a, (a.x - s.x) / l * .6, (a.z - s.z) / l * .6, 3 + R() * 2); else if (a.bat.cav && a.al !== 'hit') this.allure(a, 'hit', .1); a.parQui = 'dieu'; this.blesser(a, a.T.hero ? 90 : 48, null, 0, 0); }); this.ebranler(s.x, s.z, 24, 620); } if (s.t > 3) this.seisme = null; }
  },
  ebranler(x, z, r, d) { for (const b of [...this.batis]) if (!b.camp && Math.hypot(b.x - x, b.z - z) < r + b.r) this.frapperBati(b, d, { bat: null, x: b.x, z: b.z, y: hauteur(b.x, b.z), cap: 0 }); },
};
