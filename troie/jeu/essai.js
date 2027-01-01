// Le mode test : une cité déjà grande, et une armée qui se bat devant ses murs dès la première image. Rien n'y est sauvegardé.
import { brume } from './brume.js'; import { dansEnceinte } from './monde.js'; import { PALIERS } from './vie.js'; import { rangs, TYPE, GENRES, nbTroupes, MONSTRES, maj } from './mission.js';

const R = Math.random, vit = b => !b.mort && b.membres.length > 0, hommes = L => L.reduce((s, b) => s + b.membres.length, 0);
// le champ de bataille, au pied de la grande porte ; le fort en garde le flanc droit, tout près de la porte
const PRE = { x: -20, z: 112, r: 46 };
// [troupe, x, z, hommes] : les nôtres devant la porte, les leurs en face, à quelques pas
const NOUS = [['hoplite', -59, 123, 24], ['hoplite', -41, 125, 24], ['hoplite', -2, 125, 24], ['hoplite', -52, 139, 24], ['myrmidon', -36, 140, 20], ['myrmidon', -2, 139, 20], ['cavalier', -77, 116, 12]], SORTIE = ['cavalier', 12];
const MURS = [['archer', -34, 162, 12], ['archer', -17, 159, 12], ['archer', 17, 159, 12], ['archer', 34, 162, 12]];
const DEDANS = [['hoplite', 9, 204, 18], ['archer', -9, 204, 14]];
const EUX = [['garde', -59, 111, 24], ['garde', -41, 113, 24], ['garde', -21, 108, 24], ['garde', -2, 113, 24], ['dardanien', -32, 98, 22], ['dardanien', -8, 98, 22], ['archerTroyen', -20, 86, 16], ['amazone', -77, 100, 10], ['charT', 2, 82, 8], ['cyclope', -46, 74, 1]];
// ceux qui arrivent derrière, sans fin apparente : une colonne dès que la ligne s'éclaircit
const COLONNES = [[['garde', -14, 0, 24], ['dardanien', 14, 0, 24], ['archerTroyen', 0, -14, 16]], [['dardanien', -14, 0, 24], ['garde', 14, 0, 24], ['amazone', 34, -4, 12]], [['garde', 0, 0, 24], ['cyclope', 22, -8, 1], ['archerTroyen', -16, -12, 16]], [['charT', -30, 0, 10], ['garde', -8, 0, 24], ['dardanien', 14, 0, 24]]];
const RESERVE = [190, 270, 430], SEUIL = [130, 150, 190], TREVE = 75;
// notre colosse à nous est une machine, l'hélépole, au milieu de la ligne ; détruite, elle est rebâtie près de la porte au bout de CHANTIER secondes
const TOUR = [-21, 129], CHANTIER = 110;

export const Essai = {
  // une mission composée : les deux armées que le joueur a choisies, rangées devant la grande porte
  lignes_(c, camp) { const s = camp ? 1 : -1, e = camp && c.helepole ? 11 : 0; return rangs(c, 'phalange').map(([g, n, u, v]) => [TYPE[camp][g], PRE.x + u + (e ? Math.sign(u || 1) * e : 0), camp ? 125 + Math.min(v, 24) : 111 + s * Math.min(v, 46), n]); },
  monstresDe_(c) { const L = []; for (const k of ['cyclope', 'minotaure', 'polypheme']) for (let i = 0; i < (c[k] || 0); i++) L.push(k); return L.map((k, i) => [k, PRE.x + (i - (L.length - 1) / 2) * 24, 66, 1]); },
  assaut_() { const mi = this.mi; return [...this.lignes_(mi.eux, 0), ...(this.siege.n ? [] : mi.chefs.map((k, i) => [k, PRE.x + [0, 20, -20][i], 106, 1])), ...this.monstresDe_(mi.eux)]; },
  // la cité a déjà vécu : quartiers, temples, fontaines, et de quoi bâtir encore
  dresserEssai() {
    const poser = (k, x, z, max = 30) => { const q = this.pres(k, x, z, max); return q && dansEnceinte(q[0], q[1], 1) && this.construire(k, ...q, this.orienter(k, ...q), true); };
    this.garnirPort_(); for (const [k, x, z] of [['temple', -20, 198], ['theatre', -44, 216], ['fontaine', 13, 190], ['vigie', -13, 178], ['jardin', -6, 217], ['tholos', 80, 212], ['taverne', -62, 196], ['autel', 14, 176], ['hospice', 48, 176], ['atelier', 30, 178]]) poser(k, x, z);
    for (const [x, z] of [[44, 206], [84, 196], [-66, 184], [-80, 212], [46, 188], [88, 226], [-84, 226], [30, 244], [-32, 246], [58, 246], [-58, 246]]) poser('maison', x, z);
    const f = this.forts[0]; if (f) { this.installer(f, 3, 'forge', true); this.installer(f, 4, 'hospice', true); this.agrandir(f, true, 2); this.relierFort(f); }
    this.bois = this.pierre = this.nour = this.fer = 2400; this.or = 900; this.gloire = 100; this.proch = 9e9; this.carnet_ = 99; this.irriguer(); this.recenser();
    for (const b of this.bats.filter(b => b.camp && !b.civ && !b.haut)) this.retirer(b); this.degagerPre_(); this.heros = this.creer(this.ch.hero, 1, 0, 137, Math.PI);
    const mi = this.mi; if (mi) mi.amis.forEach((k, i) => this.creer(k, 1, i ? 30 : -40, 138, Math.PI)); for (const [t, x, z, n] of [...(mi ? this.lignes_(mi.nous, 1) : NOUS), ...DEDANS]) this.creer(t, 1, x, z, Math.PI, n); if (f) this.creer(SORTIE[0], 1, f.x, f.z + 4, f.ry, SORTIE[1]); /* une cavalerie attend dans la cour du fort */ for (const [t, x, z, n] of MURS) this.garnirMur_(this.creer(t, 1, x, z + 8, Math.PI, n), x, z);
    this.creer('macon', 1, 26, 168, Math.PI); for (let k = 0; k < 2; k++) { const b = this.creer('soigneur', 1, 40, 170, Math.PI), [x, z] = this.abri_(b); for (const a of b.membres) { a.x += x - b.x; a.z += z - b.z; } b.x = x; b.z = z; b.poste = [x, z]; } // les soigneurs attendent devant l'hôpital la fin de la bataille
    if (!mi || mi.nous.helepole) this.tour_ = this.dresserH(...TOUR, Math.PI, true); if (mi?.nous.minotaure) this.monstre_('minotaure', 1, 26, 126, Math.PI);
    // pas de cerfs dans les rues : seules les hardes de la plaine restent
    this.hardes = this.hardes.filter(h => !dansEnceinte(h.x, h.z, 1)); this.betes = this.betes.filter(b => this.hardes.includes(b.h));
    // un toit a déjà pris feu, et les pompiers y courent
    { const v = this.batis.find(b => b.genre === 'vigie'); if (v) this.armerVigie_(v, 2); }
    { const b = this.batis.filter(b => b.genre === 'maison').sort((a, b) => Math.hypot(a.x - 28, a.z - 198) - Math.hypot(b.x - 28, b.z - 198))[0]; if (b) this.allumer(b, .3); }
    this.siege = { n: 0, L: [], n0: 0, t: 0, reste: 0, k: 0 }; this.ouvrirSiege_(mi ? this.assaut_() : EUX);
  },
  // l'herbe haute reste, les arbres du pré s'en vont : on doit voir la mêlée
  degagerPre_() {
    const { x: X, z: Z, r } = PRE, ici = a => Math.hypot((a.x - X) / 1.7, a.z - Z) < r && a.z < 156; for (const a of [...this.M.arbres]) if (ici(a)) this.effacer(a);
    const F = this.M.foret.liste; for (let i = F.length - 1; i >= 0; i--) if (!F[i].ras && ici(F[i])) F.splice(i, 1); this.M.ancrage?.degarnir(F); if (this.M.ombres) this.M.ombres.sale = 'tout';
  },
  // des archers déjà en haut du mur, chacun à son créneau, sans passer par l'escalier
  garnirMur_(b, x, z) {
    const ro = this.rondeProche(x, z); if (!ro) return; const I = ro.P.map((p, i) => [Math.hypot(p[0] - x, p[1] - z), i]).filter(q => ro.P[q[1]][5] && !ro.occ[q[1]]).sort((p, q) => p[0] - q[0]).map(q => q[1]); if (I.length < b.membres.length || !ro.marches[0]) return;
    b.ordre = 'rempart'; b.ro = ro; b.haut = true; b.route = []; b.postes = []; b.esc = ro.marches[0]; b.membres.forEach((a, i) => { const j = I[i], p = ro.P[j]; ro.occ[j] = b; a.sur = true; a.etat = 'vif'; a.ty = 0; a.post = a.ri = j; a.rail = null; a.bas = false; [a.x, a.z, a.y] = p; a.cap = Math.atan2(p[3], p[4]); }); [b.x, b.z] = b.esc.pied; b.poste = [b.x, b.z];
  },
  lancer_(t, x, z, n, i = 0) { const b = MONSTRES[t] ? this.monstre_(t, 0, x, z, 0) : this.creer(t, 0, x, z, 0, n); b.but = this.donjon; b.ordre = 'assaut'; b.dec = [((i % 3) - 1) * 9, 0]; b.route = []; this.siege.L.push(b); return b; },
  ouvrirSiege_(L) {
    const S = this.siege; S.n++; S.k = 0; S.t = 0; S.treve = 0; S.L = []; const mi = this.mi; S.reste = Math.round((mi ? [90, 140, 200][this.niv] * nbTroupes(mi.eux) / 9 : RESERVE[this.niv]) * Math.min(1.8, .8 + .2 * S.n)) /* chaque assaut est plus gros que le précédent */; L.forEach(([t, x, z, n], i) => this.lancer_(t, x, z, n, i)); S.n1 = hommes(S.L); S.n0 = S.n1 + S.reste; brume.zone((x, z) => Math.hypot((x - PRE.x) / 1.8, z - PRE.z) < 76); if (S.n < 2) brume.net(); // au premier regard, tout le champ est déjà clair
   
    this.ouvrirForce(hommes(this.bats.filter(b => b.camp && !b.civ && !b.decor)), hommes(S.L)); this.bat_.tout = 1; this.bat_.x = PRE.x; this.bat_.z = PRE.z + 10; this.obj(['La cité assiégée', !mi ? 'Toute une armée est sous tes murs. L’hélépole, la tour géante, est à tes ordres !' : mi.assauts > 1 ? `Assaut ${S.n} sur ${mi.assauts}. Tiens tes murs !` : 'Un seul assaut, mais tout s’y joue.'], 0, 0);
  },
  colonneDe_(k) { const c = this.mi.eux, K = Object.keys(GENRES).flatMap(g => Array(c[g] || 0).fill(g)); return [-16, 0, 16].map((u, i) => { const g = K[(k * 3 + i) % K.length]; return [TYPE[0][g], u, i === 1 ? -4 : 0, GENRES[g].n]; }); },
  // une colonne de renfort monte de la plaine, d'un même pas
  colonne_() {
    const S = this.siege, C = this.mi ? this.colonneDe_(S.k++) : COLONNES[S.k++ % COLONNES.length], x = (R() - .5) * 36 + PRE.x, seul = S.L.some(b => b.type === 'cyclope' && vit(b)), L = C.filter(q => !(seul && q[0] === 'cyclope')).map(([t, u, v, n], i) => this.lancer_(t, x + u, 6 + v, n, i)); S.reste -= hommes(L); const f = this.forts.find(f => f.douves), v = f && S.k % 2 && L.find(b => b.type === 'garde' || b.type === 'dardanien'); if (v) { v.but = f; v.dec = [0, 0]; v.route = []; } /* une troupe sur deux colonnes s'en prend au fort */ (this.osts ??= []).push({ L: v ? L.filter(b => b !== v) : L, but: this.donjon, etat: 'marche', t: 0, x, z: 6 }); this.son.jouer('cor', x, 6); this.dire('ping', [x, 40]); if (S.k % 2) this.dire('alerte', 'Une autre colonne troyenne monte de la plaine !');
  },
  menerEssai(dt) {
    const S = this.siege; if (!S || this.acte || (S.pT = (S.pT || 0) - dt) > 0) return; S.pT = .5; S.t += .5; this.gloire = Math.max(this.gloire, 40); S.L = S.L.filter(vit); this.rebatirH_();
    if (S.treve > 0) { S.treve -= .5; const q = Math.ceil(S.treve / 15) * 15; if (q !== S.dit && q > 0) { S.dit = q; this.obj(['La cité a tenu', `Relève tes murs et tes troupes : ${this.mi ? `l’assaut ${S.n + 1} sur ${this.mi.assauts}` : 'le prochain assaut'} vient dans ${q} secondes.`], 0, 0); } if (S.treve <= 0) { const z = -112; this.son.jouer('tambour'); this.ouvrirSiege_((this.mi ? this.assaut_() : EUX).map(([t, x, q, n]) => [t, x * .8, q + z, n])); this.osts = [{ L: S.L, but: this.donjon, etat: 'marche', t: 0, x: 0, z: 0 }]; this.dire('alerte', 'Les Troyens reviennent !'); } return; }
    const n = hommes(S.L.filter(b => !b.deroute)); this.objectif.p = Math.min(1, 1 - (n + S.reste) / S.n0);
    if (S.reste > 0 && n < (this.mi ? Math.min(SEUIL[this.niv], S.n1 * .62) : SEUIL[this.niv]) && S.t > 6) return this.colonne_();
    if (S.reste <= 0 && n < S.n0 * (this.mi ? .12 : .07) && !(this.mi && S.L.some(b => b.T.geant && vit(b)))) { this.deroute(S.L); this.finirForce(true); this.gloire = 100; if (this.mi && S.n >= this.mi.assauts) return this.finir(true); S.treve = this.mi ? 45 : TREVE; S.dit = 0; }
  },
  // la tour est tombée : on en monte une autre, à l'abri des murs
  rebatirH_() {
    const b = this.tour_; if (!b || vit(b)) return; this.refaitH_ = (this.refaitH_ ?? CHANTIER) - .5; if (this.refaitH_ > 0) return; this.refaitH_ = undefined; this.tour_ = this.dresserH(...this.placeH_({ camp: 0 }, -24, 146), Math.PI); this.dire('info', 'On dresse une nouvelle hélépole, étage par étage. Protège le chantier !');
  },
  // la cité tient déjà son rang : sinon elle le prenait six secondes après le début, rue, statues et ombres refaites d'un coup en pleine mêlée
  murirEssai_() { for (let p; (p = PALIERS[this.palier || 0]) && p.buts.every(([, f, n]) => f(this) >= n);) { this.palier = (this.palier || 0) + 1; p.don(this); } if (this.palier) this.embellir(this.palier, true); this.irriguer(); this.recenser(); },
  // la bataille est déjà engagée quand le voile se lève : quelques secondes jouées en silence
  chaufferEssai(n = 110) { const son = this.son; this.son = Object.assign(Object.create(son), { jouer() { }, unite() { }, batiment() { }, lyre() { } }); try { for (let i = 0; i < n; i++) { this.pas(.033); this.fx.maj(.033); } } finally { this.son = son; } this.murirEssai_(); this.evts = this.evts.filter(e => e[0] === 'bataille' || e[0] === 'objectif'); },
};
