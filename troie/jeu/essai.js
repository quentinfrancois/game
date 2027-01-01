// Le mode test : une cité déjà grande, et une armée qui se bat devant ses murs dès la première image. Rien n'y est sauvegardé.
import { brume } from './brume.js'; import { dansEnceinte, hauteur, AVANCE } from './monde.js'; import { PALIERS } from './vie.js'; import { rangs, TYPE, GENRES, nbTroupes, MONSTRES, maj } from './mission.js';

const R = Math.random, vit = b => !b.mort && b.membres.length > 0, hommes = L => L.reduce((s, b) => s + b.membres.length, 0), NOTRE = b => b.camp && !b.civ && !b.decor && !b.T.soutien && vit(b);
// le champ de bataille, au pied de la grande porte ; le fort en garde le flanc droit, tout près de la porte. Tout suit la porte quand elle avance
const PRE = { x: -20, z: 112 - AVANCE, r: 46 }, suivre = L => L.map(([t, x, z, n]) => [t, x, z - AVANCE, n]);
// [troupe, x, z, hommes] : les nôtres devant la porte, les leurs en face, à quelques pas
const NOUS = suivre([['hoplite', -59, 123, 24], ['hoplite', -41, 125, 24], ['hoplite', -2, 125, 24], ['hoplite', -52, 139, 24], ['myrmidon', -36, 140, 20], ['myrmidon', -2, 139, 20], ['cavalier', -77, 116, 12]]), SORTIE = ['cavalier', 12];
const MURS = suivre([['archer', -34, 162, 12], ['archer', -17, 159, 12], ['archer', 17, 159, 12], ['archer', 34, 162, 12]]);
const DEDANS = [['hoplite', 6.5, 161, 18], ['archer', -6.5, 161, 14]]; // la garde, sur la place de la porte
const EUX = suivre([['garde', -59, 111, 24], ['garde', -41, 113, 24], ['garde', -21, 108, 24], ['garde', -2, 113, 24], ['dardanien', -32, 98, 22], ['dardanien', -8, 98, 22], ['archerTroyen', -20, 86, 16], ['amazone', -77, 100, 10], ['charT', 2, 82, 8], ['cyclope', -46, 74, 1]]);
// ceux qui arrivent derrière, sans fin : une colonne dès que la ligne s'éclaircit
const COLONNES = [[['garde', -14, 0, 24], ['dardanien', 14, 0, 24], ['archerTroyen', 0, -14, 16]], [['dardanien', -14, 0, 24], ['garde', 14, 0, 24], ['amazone', 34, -4, 12]], [['garde', 0, 0, 24], ['cyclope', 22, -8, 1], ['archerTroyen', -16, -12, 16]], [['charT', -30, 0, 10], ['garde', -8, 0, 24], ['dardanien', 14, 0, 24]]];
// Le siège ne s'arrête jamais : aucune trêve. SEUIL, PLANCHER : le nombre d'ennemis au-dessous duquel une colonne part, au plus et au moins ; PART : entre les deux, il suit nos forces, pour que la mêlée reste serrée sans nous noyer.
// ASSAUT : les hommes à abattre pour briser un assaut ; le suivant monte déjà. ECART : secondes entre deux colonnes, puis quand le front se vide
const SEUIL = [130, 150, 190], PLANCHER = [60, 75, 95], PART = [.62, .78, .98], ASSAUT = [260, 330, 420], ECART = [9, 3], GALOP = [['charT', -16, 0, 10], ['amazone', 16, 0, 12]], RELEVE = 215, SECOURS = 75; // GALOP : la cavalerie, envoyée quand plus personne ne se bat ; RELEVE : nos hommes après un assaut brisé ; SECOURS : au-dessous, une relève sort sans attendre, une fois par assaut
const ORDINAL = ['Premier', 'Deuxième', 'Troisième', 'Quatrième', 'Cinquième', 'Sixième', 'Septième', 'Huitième', 'Neuvième', 'Dixième'];
// notre colosse à nous est une machine, l'hélépole, au milieu de la ligne ; détruite, elle est rebâtie près de la porte au bout de CHANTIER secondes
const TOUR = [-21, 129 - AVANCE], CHANTIER = 110, ROULANTES = [[-46, 150 - AVANCE], [10, 149 - AVANCE]], ARRIVEE = 6 - AVANCE; // ROULANTES : deux catapultes sur roues, derrière les rangs ; ARRIVEE : d'où montent les renforts
// la cité : le long des deux rues, autour de la place de la porte et au pied du rempart. Le reste, ce sont les maisons du peuple, qui poussent d'elles-mêmes entre les monuments
const MONUMENTS = [['temple', -20, 198], ['statue', -11, 151.5], ['statue', 11, 151.5], ['statue', -11, 173], ['statue', 11, 173], ['theatre', -44, 216], ['fontaine', 13, 190], ['vigie', -22, 179], ['jardin', -6, 217], ['stade', 74, 179], ['tholos', -25, 149], ['tholos', 80, 212], ['jardin', -39, 151], ['jardin', 50, 151], ['taverne', -62, 196], ['autel', 23, 176], ['hospice', 48, 176], ['atelier', 45, 195], ['siege', 0, 230], ['fontaine', -74, 172], ['jardin', -84, 178], ['solaire', 29, 155]];
const DEMEURES = [[44, 206], [84, 196], [-80, 212], [88, 226], [-84, 226], [30, 244], [-32, 246]], OLIVIERS = [[-49, 151], [-54, 153.5], [-60, 155], [-66, 156.5], [59, 152], [64, 154.5], [70, 156.5], [-55, 170], [-57, 177], [-55, 184]], TOURS = [[-37, 139], [37, 139], [-62, 147], [62, 147], [-84, 159], [84, 159]];

export const Essai = {
  // une mission composée : les deux armées que le joueur a choisies, rangées devant la grande porte
  lignes_(c, camp) { const s = camp ? 1 : -1, e = camp && c.helepole ? 11 : 0; return rangs(c, 'phalange').map(([g, n, u, v]) => [TYPE[camp][g], PRE.x + u + (e ? Math.sign(u || 1) * e : 0), (camp ? 125 + Math.min(v, 24) : 111 + s * Math.min(v, 46)) - AVANCE, n]); },
  monstresDe_(c) { const L = []; for (const k of ['cyclope', 'minotaure', 'polypheme']) for (let i = 0; i < (c[k] || 0); i++) L.push(k); return L.map((k, i) => [k, PRE.x + (i - (L.length - 1) / 2) * 24, 66 - AVANCE, 1]); },
  assaut_() { const mi = this.mi; return [...this.lignes_(mi.eux, 0), ...(this.siege.n ? [] : mi.chefs.map((k, i) => [k, PRE.x + [0, 20, -20][i], 106 - AVANCE, 1])), ...this.monstresDe_(mi.eux)]; },
  // la cité a déjà vécu : quartiers, temples, fontaines, et de quoi bâtir encore
  dresserEssai() {
    const poser = (k, x, z, max = 30) => { const q = this.pres(k, x, z, max); return q && dansEnceinte(q[0], q[1], 1) && this.construire(k, ...q, this.orienter(k, ...q), true); };
    // les vieux cyprès de l'allée laissent la place et les deux rues dégagées
    for (const a of [...this.M.arbres]) if (dansEnceinte(a.x, a.z, 1) && (Math.abs(a.x) < 8 || Math.hypot(a.x, a.z - 162) < 17 || Math.abs(a.z - 162) < 6)) this.effacer(a);
    this.garnirPort_(); for (const [k, x, z] of MONUMENTS) poser(k, x, z); for (const [x, z] of DEMEURES) poser('maison', x, z);
    { const c = this.traces.find(c => c.type === 'rempart'); for (const [x, z] of c ? TOURS : []) { const s = c.pas.filter(s => !s.mort && !s.porte_).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; if (s) this.dresserTour(s, 'guet', x, z, true); } this.refaire(c); }
    for (const [i, [x, z]] of OLIVIERS.entries()) if (!this.batis.some(b => Math.hypot(b.x - x, b.z - z) < (b.trace ? 4 : b.r + 2.4))) this.semerArbres([[0, 0, i % 3 ? 'olivier1' : 'olivier2', (i * 7 % 10) / 10]], x, hauteur(x, z), z, 0, .72);
    const f = this.forts[0]; if (f) { this.installer(f, 3, 'forge', true); this.installer(f, 4, 'hospice', true); this.agrandir(f, true, 2); this.relierFort(f); }
    this.bois = this.pierre = this.nour = this.fer = 2400; this.or = 900; this.gloire = 100; this.proch = 9e9; this.carnet_ = 99; this.irriguer(); this.recenser();
    // aucune branche dans les murs ni dans l'aqueduc
    { const P = this.batis.filter(b => b.genre === 'rempart' || b.genre === 'aqueduc' || b.genre === 'porte'), E = this.M.foret.esp; for (const a of [...this.M.arbres]) { const r = 2.4 + E[a.esp].l * (a.ech || 1) * .6; if (P.some(b => Math.hypot(b.x - a.x, b.z - a.z) < r + 1.6)) this.effacer(a); } }
    for (const b of this.bats.filter(b => b.camp && !b.civ && !b.haut)) this.retirer(b); this.degagerPre_(); this.heros = this.creer(this.ch.hero, 1, 0, 137 - AVANCE, Math.PI);
    const mi = this.mi; if (mi) mi.amis.forEach((k, i) => this.creer(k, 1, i ? 30 : -40, 138 - AVANCE, Math.PI)); for (const [t, x, z, n] of [...(mi ? this.lignes_(mi.nous, 1) : this.balade_ ? [] : NOUS), ...DEDANS]) this.creer(t, 1, x, z, Math.PI, n); if (f) this.creer(SORTIE[0], 1, f.x, f.z + 4, f.ry, SORTIE[1]); /* une cavalerie attend dans la cour du fort */ for (const [t, x, z, n] of MURS) this.garnirMur_(this.creer(t, 1, x, z + 8, Math.PI, n), x, z);
    this.creer('macon', 1, 26, 168, Math.PI); for (let k = 0; k < 2; k++) { const b = this.creer('soigneur', 1, 40, 170, Math.PI), [x, z] = this.abri_(b); for (const a of b.membres) { a.x += x - b.x; a.z += z - b.z; } b.x = x; b.z = z; b.poste = [x, z]; } // les soigneurs attendent devant l'hôpital la fin de la bataille
    if (!this.balade_ && (!mi || mi.nous.helepole)) { this.tour_ = this.dresserH(...TOUR, Math.PI, true); for (const [x, z] of ROULANTES) this.creer('catapulte', 1, x, z, Math.PI); } if (mi?.nous.minotaure) this.monstre_('minotaure', 1, 26, 126 - AVANCE, Math.PI);
    // pas de cerfs dans les rues : seules les hardes de la plaine restent
    this.hardes = this.hardes.filter(h => !dansEnceinte(h.x, h.z, 1)); this.betes = this.betes.filter(b => this.hardes.includes(b.h));
    // un toit a déjà pris feu, et les pompiers y courent
    { const v = this.batis.find(b => b.genre === 'vigie'); if (v) this.armerVigie_(v, 2); }
    if (this.balade_) return this.ouvrirBalade_();
    { const b = this.batis.filter(b => b.genre === 'maison').sort((a, b) => Math.hypot(a.x - 28, a.z - 198) - Math.hypot(b.x - 28, b.z - 198))[0]; if (b) this.allumer(b, .3); }
    this.siege = { n: 0, L: [], t: 0, tC: 0, k: 0, vide: 0 }; if (mi) this.ouvrirMission_(this.assaut_()); else { this.ouvrirSiege_(); EUX.forEach(([t, x, z, n], i) => this.lancer_(t, x, z, n, i)); } this.bat_.e = this.bat_.e0 = hommes(this.siege.L); brume.zone((x, z) => Math.hypot((x - PRE.x) / 1.8, z - PRE.z) < 76); brume.net(); // au premier regard, tout le champ est déjà clair
  },
  // l'herbe haute reste, les arbres du pré s'en vont : on doit voir la mêlée
  degagerPre_() {
    const { x: X, z: Z, r } = PRE, ici = a => Math.hypot((a.x - X) / 1.7, a.z - Z) < r && a.z < 156 - AVANCE; for (const a of [...this.M.arbres]) if (ici(a)) this.effacer(a);
    const F = this.M.foret.liste; for (let i = F.length - 1; i >= 0; i--) if (!F[i].ras && ici(F[i])) F.splice(i, 1); this.M.ancrage?.degarnir(F); if (this.M.ombres) this.M.ombres.sale = 'tout';
  },
  // des archers déjà en haut du mur, chacun à son créneau, sans passer par l'escalier
  garnirMur_(b, x, z) {
    const ro = this.rondeProche(x, z); if (!ro) return; const I = ro.P.map((p, i) => [Math.hypot(p[0] - x, p[1] - z), i]).filter(q => ro.P[q[1]][5] && !ro.occ[q[1]]).sort((p, q) => p[0] - q[0]).map(q => q[1]); if (I.length < b.membres.length || !ro.marches[0]) return;
    b.ordre = 'rempart'; b.ro = ro; b.haut = true; b.route = []; b.postes = []; b.esc = ro.marches[0]; b.membres.forEach((a, i) => { const j = I[i], p = ro.P[j]; ro.occ[j] = b; a.sur = true; a.etat = 'vif'; a.ty = 0; a.post = a.ri = j; a.rail = null; a.bas = false; [a.x, a.z, a.y] = p; a.cap = Math.atan2(p[3], p[4]); }); [b.x, b.z] = b.esc.pied; b.poste = [b.x, b.z];
  },
  lancer_(t, x, z, n, i = 0) { const b = MONSTRES[t] ? this.monstre_(t, 0, x, z, 0) : this.creer(t, 0, x, z, 0, n); b.but = this.donjon; b.ordre = 'assaut'; b.dec = [((i % 3) - 1) * 9, 0]; b.route = []; b.entier = n; this.siege.L.push(b); return b; },
  // un nouvel assaut : chacun demande un peu plus d'hommes à abattre que le précédent
  ouvrirSiege_() {
    const S = this.siege; S.n++; S.aide = 0; S.tues0 = this.tues; S.but = Math.round(ASSAUT[this.niv] * Math.min(1.6, .9 + .1 * S.n)); this.ouvrirForce(hommes(this.bats.filter(NOTRE)), hommes(S.L)); this.bat_.tout = 1; this.bat_.x = PRE.x; this.bat_.z = PRE.z + 10;
    this.obj(S.n < 2 ? ['La cité assiégée', 'Toute une armée est sous tes murs. L’hélépole, la tour géante, est à tes ordres !'] : [`${ORDINAL[S.n - 1] || S.n + 'e'} assaut`, 'Les Troyens reviennent sans attendre, plus nombreux. Des renforts sortent de ta cité !'], 0, 0);
  },
  // une mission composée a un nombre d'assauts choisi, une courte trêve entre deux, et une victoire au bout
  ouvrirMission_(L) {
    const S = this.siege, mi = this.mi; S.n++; S.k = 0; S.t = 0; S.treve = 0; S.L = []; S.reste = Math.round([90, 140, 200][this.niv] * nbTroupes(mi.eux) / 9 * Math.min(1.8, .8 + .2 * S.n)); L.forEach(([t, x, z, n], i) => this.lancer_(t, x, z, n, i)); S.n1 = hommes(S.L); S.n0 = S.n1 + S.reste;
    this.ouvrirForce(hommes(this.bats.filter(NOTRE)), S.n1); this.bat_.tout = 1; this.bat_.x = PRE.x; this.bat_.z = PRE.z + 10; this.obj(['La cité assiégée', mi.assauts > 1 ? `Assaut ${S.n} sur ${mi.assauts}. Tiens tes murs !` : 'Un seul assaut, mais tout s’y joue.'], 0, 0);
  },
  colonneDe_(k) { const c = this.mi.eux, K = Object.keys(GENRES).flatMap(g => Array(c[g] || 0).fill(g)); return [-16, 0, 16].map((u, i) => { const g = K[(k * 3 + i) % K.length]; return [TYPE[0][g], u, i === 1 ? -4 : 0, GENRES[g].n]; }); },
  menerMission_() {
    const S = this.siege, mi = this.mi;
    if (S.treve > 0) { S.treve -= .5; const q = Math.ceil(S.treve / 15) * 15; if (q !== S.dit && q > 0) { S.dit = q; this.obj(['La cité a tenu', `Relève tes murs et tes troupes : l’assaut ${S.n + 1} sur ${mi.assauts} vient dans ${q} secondes.`], 0, 0); } if (S.treve <= 0) { this.son.jouer('tambour'); this.ouvrirMission_(this.assaut_().map(([t, x, q, n]) => [t, x * .8, q - 112, n])); this.osts = [{ L: S.L, but: this.donjon, etat: 'marche', t: 0, x: 0, z: 0 }]; this.dire('alerte', 'Les Troyens reviennent !'); } return; }
    const n = hommes(S.L.filter(b => !b.deroute)); this.objectif.p = Math.min(1, 1 - (n + S.reste) / S.n0);
    if (S.reste > 0 && n < Math.min(SEUIL[this.niv], S.n1 * .62) && S.t > 6) { const a = S.L.length; S.dit = S.k % 2 ? S.t : -99; this.colonne_(this.colonneDe_(S.k++)); S.reste -= hommes(S.L.slice(a)); return; }
    if (S.reste <= 0 && n < S.n0 * .12 && !S.L.some(b => b.T.geant && vit(b))) { this.deroute(S.L); this.finirForce(true); this.gloire = 100; if (S.n >= mi.assauts) return this.finir(true); S.treve = 45; S.dit = 0; }
  },
  // une colonne de renfort monte de la plaine, d'un même pas
  colonne_(C = COLONNES[this.siege.k++ % COLONNES.length]) {
    const S = this.siege, x = (R() - .5) * 36 + PRE.x, seul = S.L.some(b => b.type === 'cyclope' && vit(b)), L = C.filter(q => !(seul && q[0] === 'cyclope')).map(([t, u, v, n], i) => this.lancer_(t, x + u, ARRIVEE + v, n, i)); S.tC = S.vide = 0; const f = this.forts.find(f => f.douves), v = f && S.k % 2 && L.find(b => b.type === 'garde' || b.type === 'dardanien'); if (v) { v.but = f; v.dec = [0, 0]; v.route = []; } /* une troupe sur deux colonnes s'en prend au fort */ if (S.k && S.k % 2 === 0) { const c = this.flancMur_(S.k % 4 ? -1 : 1), m = c && L.find(b => b.type === 'garde' || b.type === 'dardanien'); if (m) { m.but = c; m.dec = [0, 0]; m.route = []; m.aMur_ = 1; } } /* dans les autres, une troupe contourne la mêlée et frappe le rempart */ (this.osts ??= []).push({ L: L.filter(b => b !== v && !b.aMur_), but: this.donjon, etat: 'marche', t: 0, x, z: ARRIVEE }); this.son.jouer('cor', x, ARRIVEE); this.dire('ping', [x, 40 - AVANCE]); if (S.t - (S.dit ?? -99) > 40) { S.dit = S.t; this.dire('alerte', C === GALOP ? 'La cavalerie troyenne charge !' : 'Une autre colonne troyenne monte de la plaine !'); }
  },
  // un pan du rempart, sur le côté, là où la mêlée ne va pas
  flancMur_(k) { let m = 1e9, r = null; for (const q of this.batis) { if (q.genre !== 'rempart' || q.mort || !q.pret) continue; const d = Math.hypot(q.x - k * 62, q.z - 147); if (d < m) { m = d; r = q; } } return r; },
  menerEssai(dt) {
    const S = this.siege; if (!S || this.acte || this.fin || (S.pT = (S.pT || 0) - dt) > 0) return; S.pT = .5; S.t += .5; S.tC += .5; this.gloire = Math.max(this.gloire, 40); S.L = S.L.filter(vit); this.rebatirH_(); if (this.mi) return this.menerMission_(); this.sortir_();
    const E = S.L.filter(b => !b.deroute), n = hommes(E), seuil = Math.max(PLANCHER[this.niv], Math.min(SEUIL[this.niv], hommes(this.bats.filter(NOTRE)) * PART[this.niv])); this.objectif.p = Math.min(1, (this.tues - S.tues0) / S.but); if (this.objectif.p >= 1) return this.briser_();
    S.vide = E.some(b => b.melee || b.cible) ? 0 : S.vide + .5; if (S.t < 6) return; if (!S.aide && hommes(this.bats.filter(b => NOTRE(b) && !b.haut)) < SECOURS) { S.aide = 1; this.renforts_(); this.dire('info', 'Des renforts sortent de ta cité !'); } if (S.vide > 2 && S.tC >= ECART[1]) return this.colonne_(GALOP); if (n < seuil && S.tC >= ECART[n < seuil * .55 ? 1 : 0]) this.colonne_();
  },
  // l'assaut est brisé : les troupes les plus entamées jettent leurs armes, pendant que le suivant monte déjà de la plaine
  briser_() {
    const S = this.siege; this.deroute(S.L.filter(b => b.membres.length < b.entier * .5)); this.finirForce(true); this.gloire = 100; this.ouvrirSiege_(); this.renforts_(); S.dit = S.t; this.dire('alerte', 'Les Troyens reviennent déjà, plus nombreux !'); this.colonne_();
  },
  // la relève : les troupes perdues devant la porte sont remplacées par d'autres, qui sortent une à une de la cité et vont reprendre la place
  renforts_() {
    const L = this.bats.filter(NOTRE); let n = hommes(L); const A = this.releve_ = []; for (const q of [...NOUS].sort((a, b) => Math.abs(a[1] - PRE.x) - Math.abs(b[1] - PRE.x))) { const k = L.findIndex(b => b.type === q[0] && b.membres.length > q[3] * .4); if (k >= 0) { L.splice(k, 1); continue; } if (n + q[3] > RELEVE) continue; n += q[3]; A.push(q); } this.releveT = 1;
  },
  sortir_() {
    if (!this.releve_?.length || (this.releveT -= .5) > 0) return; this.releveT = 7; const [t, x, z, n] = this.releve_.shift(), b = this.creer(t, 1, 0, 186, Math.PI, n); b.aller(x, z, Math.PI); this.son.jouer('cor', 0, 186);
  },
  // la tour est tombée : on en monte une autre, à l'abri des murs
  rebatirH_() {
    const b = this.tour_; if (!b || vit(b)) return; this.refaitH_ = (this.refaitH_ ?? CHANTIER) - .5; if (this.refaitH_ > 0) return; this.refaitH_ = undefined; this.tour_ = this.dresserH(...this.placeH_({ camp: 0 }, -24, 146 - AVANCE), Math.PI); this.dire('info', 'On dresse une nouvelle hélépole, étage par étage. Protège le chantier !');
  },
  // la cité tient déjà son rang : sinon elle le prenait six secondes après le début, rue, statues et ombres refaites d'un coup en pleine mêlée
  murirEssai_() { for (let p; (p = PALIERS[this.palier || 0]) && p.buts.every(([, f, n]) => f(this) >= n);) { this.palier = (this.palier || 0) + 1; p.don(this); } if (this.palier) this.embellir(this.palier, true); this.irriguer(); this.recenser(); },
  // la bataille est déjà engagée quand le voile se lève : quelques secondes jouées en silence
  chaufferEssai(n = 110) { const son = this.son; this.son = Object.assign(Object.create(son), { jouer() { }, unite() { }, batiment() { }, lyre() { } }); try { for (let i = 0; i < n; i++) { this.pas(.033); this.fx.maj(.033); } } finally { this.son = son; } { const F = this.M.foret.liste; for (const a of this.chutes || []) { const i = F.indexOf(a); if (i >= 0) F.splice(i, 1); this.M.ombres?.salir(a, 18); } this.chutes = []; } /* aucun arbre ne tombe encore dans les rues au lever du voile */ this.murirEssai_(); this.evts = this.evts.filter(e => e[0] === 'bataille' || e[0] === 'objectif'); },
};
