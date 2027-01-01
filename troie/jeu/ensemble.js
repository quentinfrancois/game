// Jouer ensemble : un même camp, une même cité, chacun sur son écran.
// L'hôte fait vivre la partie ; les invités voient la même, et leurs ordres lui sont envoyés.
import { fanion, hisser, reprendreFanion } from './fanion.js'; import { styleNom, ecrireStyle, reprendreStyle } from './nomcite.js';
import { BATIS } from './cite.js';
import { TYPES } from './bataille.js';
import { hauteur } from './monde.js'; import { PartiesFort } from './partiesfort.js';

const VER = 25, PREF = 'kleos-ensemble-v' + VER + '-', r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, LOT = 11000, NT = Object.keys(TYPES), ORD = ['garder', 'aller', 'attaquer', 'assaut', 'rempart', 'defile'];
const DITS = ['recit', 'info', 'alerte', 'vague', 'camera', 'moulin', 'geste', 'oeil', 'geant', 'chanson', 'palais', 'brule', 'eteint', 'creature', 'bataille', 'oeuvre', 'filon'], COULEURS = ['#ffd98a', '#8fd0ff', '#ffa07a', '#b7e08a'];

/* les ordres qu'un joueur peut donner ; tout le reste vient de l'hôte */
const ORDRES = ['construire', 'poserTrace', 'relever', 'batir', 'recolter', 'former', 'formerMetier', 'forger', 'rapatrier', 'pouvoir', 'ouvrirPorte_', 'orner', 'leverSeaux', 'embarquerDans', 'offrir', 'dresserTour', 'demolir', 'monter', 'quitterMur', 'prendrePosture', 'proteger', 'lancerElan', 'seReplier', 'paverTrait', 'former_', 'fonderArmee', 'dissoudre', 'sonnerCor', 'passerCine', 'rallier', 'tracerMarche', 'semerChamp', 'ornerIci', 'raserLot', 'affecter', 'repartirTout', 'tirerDuLit', 'percer', 'gagnerNymphes', 'gagnerSage', 'raterSage', 'donSage', 'eleverPalais', 'agrandir', 'installer', 'donC', 'apprivoiser_', 'tracerPouvoir', 'pilonner', 'cesserFeu', 'pilonnerTour', 'cesserTour', 'tirerCata', 'garderCata', 'cesserCata', 'mander', 'ouvrirOr', 'affecterMine', 'ordonnerPompiers', 'alerterPompiers', 'hausserVigie', 'formerNef', 'ordreFlotte', 'routeNef', 'rentrerNef', 'debarquerNef', 'embarquerNef'];

export class Ensemble {
  constructor(o) { this.o = o; this.mode = 0; this.liens = []; this.code = ''; this.rang = 0; this.n = 1; this.jeu = null; this.dedans = false; this.prof = 0; this.t = 0; this.tB = 0; this.dits = []; this.curseurs = new Map(); setInterval(() => this.veiller(), 3000); }
  get invite() { return this.mode === 2; }

  /* ----- la liaison ----- */
  async charger() { if (window.Peer) return; await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = new URL('../lib/peerjs.min.js', import.meta.url).href; s.onload = ok; s.onerror = ko; document.head.append(s); }); }
  courtier() { return window.__broker || { debug: 0 }; }
  envoyer(c, m) { try { if (!c?.open) return; const s = JSON.stringify(m); if (s.length < LOT) return c.send(s); const n = Math.ceil(s.length / LOT), id = this.lot = (this.lot || 0) + 1; for (let i = 0; i < n; i++) c.send(JSON.stringify({ L: [id, i, n, s.slice(i * LOT, (i + 1) * LOT)] })); } catch { } }
  diffuser(m) { for (const c of this.liens) if (this.mode === 2 || c.pret) this.envoyer(c, m); }
  lire(c, d) { let m; try { m = typeof d === 'string' ? JSON.parse(d) : d; } catch { return null; } if (!m?.L) return m; const [id, i, n, s] = m.L, P = (c.lots ??= new Map()), q = P.get(id) || []; q[i] = s; P.set(id, q); if (q.filter(v => v !== undefined).length < n) return null; P.delete(id); try { return JSON.parse(q.join('')); } catch { return null; } }
  async creer() {
    await this.charger(); return new Promise((ok, ko) => { const essai = k => { const code = String(1000 + Math.floor(Math.random() * 9000)), p = new window.Peer(PREF + code, this.courtier()); this.peer = p;
      p.on('open', () => { this.mode = 1; this.code = code; this.rang = 0; this.liens = []; this.n = 1; ok(code); }); p.on('error', e => { if (e.type === 'unavailable-id' && k < 8) { try { p.destroy(); } catch { } essai(k + 1); } else if (this.mode !== 1) ko(e); }); p.on('disconnected', () => { if (this.peer === p && !p.destroyed) try { p.reconnect(); } catch { } });
      p.on('connection', c => { c.on('data', d => { const m = this.lire(c, d); if (m) this.recuHote(c, m); }); const adieu = () => { c.fini = true; this.perdu(c); }; c.on('close', adieu); c.on('error', adieu); }); }; essai(0); setTimeout(() => { if (this.mode !== 1) ko(new Error('delai')); }, 15000); });
  }
  async rejoindre(code) {
    await this.charger(); return new Promise((ok, ko) => { let fini = false; const rate = t => { if (fini) return; fini = true; this.quitter(true); ko(new Error(t)); }, p = this.peer = new window.Peer(undefined, this.courtier()); setTimeout(() => rate(`Pas de réponse pour le code ${code}. Vérifie le code et internet.`), 15000);
      p.on('open', () => { const c = p.connect(PREF + code, { reliable: true, serialization: 'raw' }); this.liens = [c]; c.on('open', () => this.envoyer(c, { salut: 1, ver: VER })); c.on('data', d => { if (this.muet >= 3) this.o.silence?.(false); this.muet = 0; const m = this.lire(c, d); if (!m) return; if (m.non) return rate(m.non); if (m.rang) { this.mode = 2; this.code = code; this.rang = m.rang; this.n = m.n; if (!fini) { fini = true; ok(); } } this.recuInvite(m); }); c.on('close', () => { if (this.mode === 2 && this.liens[0] === c) this.o.coupure?.('La partie est terminée : l’autre joueur est parti.'); }); });
      p.on('error', e => rate(e.type === 'peer-unavailable' ? `Aucune partie avec le code ${code}.` : 'Connexion impossible. Vérifie internet et réessaie.')); });
  }
  quitter(muet) { if (this.fanAmi) { this.fanAmi = false; reprendreFanion(); reprendreStyle(); } if (!muet) this.diffuser({ bye: 1 }); const p = this.peer; this.mode = 0; this.liens = []; this.peer = null; this.n = 1; this.curseurs.clear(); if (p) setTimeout(() => { try { p.destroy(); } catch { } }, 200); }
  // on compte les silences en battements plutôt qu'en secondes : un appareil mis en veille ne croit pas les autres partis
  veiller() {
    if (!this.mode) return; for (const c of this.liens) this.envoyer(c, { ping: 1 }); if (this.mode === 1) { for (const c of [...this.liens]) if ((c.muet = (c.muet || 0) + 1) > 9) this.perdu(c); return; }
    this.muet = (this.muet || 0) + 1; if (this.muet === 3) this.o.silence?.(true); if (this.muet > 25) { this.muet = 0; this.o.coupure?.('La liaison avec l’autre joueur est perdue.'); }
  }
  compter() { this.n = this.liens.length + 1; this.liens.forEach((c, i) => { c.rang = i + 1; this.envoyer(c, { rang: i + 1, n: this.n }); }); this.o.change?.(); }
  perdu(c) { const i = this.liens.indexOf(c); if (i < 0) return; this.liens.splice(i, 1); this.curseurs.delete(c.rang); this.compter(); this.jeu && !this.jeu.demo && this.jeu.dire('info', 'Un joueur a quitté la partie.'); }

  /* ----- côté hôte ----- */
  recuHote(c, m) {
    c.muet = 0; if (m.salut) { if (m.ver !== VER) return this.envoyer(c, { non: 'Rechargez la page sur les deux appareils : ils n’ont pas la même version du jeu.' }); if (this.liens.length >= 3) return this.envoyer(c, { non: 'La partie est déjà complète.' }); this.liens.push(c); this.compter(); this.o.arrivee?.(); return this.accueillir(c); }
    if (m.bye) return this.perdu(c); if (!this.liens.includes(c)) { if (!c.rang || c.fini || this.liens.length >= 3) return; this.liens.push(c); if (c.vusT) { c.vusT = new Map(); c.nT = -1; } if (!c.pret) c.attend = true; this.compter(); this.jeu && !this.jeu.demo && this.jeu.dire('info', 'Un joueur est de retour.'); } if (m.revoir) { c.pret = false; return this.accueillir(c); } if (m.cur) { this.curseurs.set(c.rang, m.cur); for (const d of this.liens) if (d !== c && d.pret) this.envoyer(d, { cur: m.cur, de: c.rang }); return; } if (m.c && this.jeu && !this.jeu.fin) this.executer(m.c);
  }
  // un invité arrive, même en pleine partie : on lui donne une photo complète, puis la suite au fil de l'eau
  accueillir(c) { const j = this.jeu; if (!j || j.demo || j.fin) return; const p = j.photo?.(); if (!p) { c.attend = true; return this.envoyer(c, { patience: 1 }); } c.attend = false; c.vusT = new Map(); c.coupes = (j.coupes || []).length; c.nP = (j.paves || []).length; this.envoyer(c, { photo: p }); c.pret = true; this.tB = 0; j.dire('info', 'Un ami entre dans la partie.'); }
  // l'ordre d'un invité, traduit puis exécuté comme s'il venait d'ici
  executer([nom, args]) {
    const j = this.jeu; if (!ORDRES.includes(nom) && !['aller', 'attaquer'].includes(nom)) return; let A; try { A = args.map(a => this.decoder(a)); } catch { return; } if (A.some((a, i) => a === undefined && args[i] !== null)) return; this.prof++;
    try { if (nom === 'aller' || nom === 'attaquer') { const b = A.shift(); if (!b || b.mort || !b.camp) return; if (b.civ) { b.tache = b.avant = null; b.neuf = false; } b[nom](...A); } else { if ((nom === 'batir' || nom === 'recolter') && A[0]) { if (A[0].mort) return; A[0].ordre = 'garder'; A[0].route = []; } j[nom](...A); } } catch (e) { console.warn('ordre', nom, e); } finally { this.prof--; }
  }

  /* ----- désigner la même chose des deux côtés ----- */
  coder(v) {
    if (v === null || v === undefined || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') return v ?? null; if (Array.isArray(v)) return v.map(q => this.coder(q)); const j = this.jeu;
    if (v.membres) return { b: this.invite ? v.nid ?? -1 : v.id }; if (v.trace && v.genre) return { p: [v.genre, r1(v.x), r1(v.z)] }; if (v.pas && v.P) return { t: [v.type, ...v.P[0].map(r1), ...v.P.at(-1).map(r1)] }; if (v.genre && v.x !== undefined) return { d: [v.genre, r1(v.x), r1(v.z)] }; if (v.bats && v.chef) return { a: v.id }; if (v.occ && v.P) return { r: [r1(v.P[0][0]), r1(v.P[0][1])] };
    if (v.x !== undefined && v.z !== undefined) return { s: [r1(v.x), r1(v.z), v.bete ? 'bete' : 'arbre'] }; return null;
  }
  decoder(v) {
    if (v === null || typeof v !== 'object') return v; if (Array.isArray(v)) return v.map(q => this.decoder(q)).filter(q => q !== undefined); const j = this.jeu, pres = (L, x, z, m = 2.4) => { let r; for (const q of L) { const d = Math.hypot(q.x - x, q.z - z); if (d < m) { m = d; r = q; } } return r; };
    if (v.b !== undefined) return j.bats.find(b => (this.invite ? b.nid : b.id) === v.b); if (v.d) return pres(j.batis.filter(b => b.genre === v.d[0] && !b.trace), v.d[1], v.d[2]); if (v.p) return pres(j.batis.filter(b => b.trace && b.genre === v.p[0]), v.p[1], v.p[2], 3) || pres((j.traces || []).flatMap(c => c.pas).filter(s => s && s.genre === v.p[0]), v.p[1], v.p[2], 3);
    if (v.t) return (j.traces || []).find(c => c.type === v.t[0] && Math.hypot(c.P[0][0] - v.t[1], c.P[0][1] - v.t[2]) < 2 && Math.hypot(c.P.at(-1)[0] - v.t[3], c.P.at(-1)[1] - v.t[4]) < 2); if (v.a !== undefined) return (j.armees || []).find(a => a.id === v.a); if (v.r) return (j.rondes || []).find(o => Math.hypot(o.P[0][0] - v.r[0], o.P[0][1] - v.r[1]) < 3);
    if (v.s) { const [x, z, k] = v.s; return k === 'bete' ? j.source('gibier', x, z) : pres(j.M.arbres, x, z, 4) || j.source('bois', x, z); } return undefined;
  }

  /* ----- brancher une partie ----- */
  // chaque ordre donné hors du pas de jeu vient du joueur : l'invité l'essaie chez lui et l'envoie à l'hôte
  brancher(j) {
    this.jeu = j; this.t = this.tB = 0; this.dits = []; if (!this.mode || j.demo) return; const E = this;
    for (const n of ORDRES) { const f = j[n]; if (typeof f !== 'function') continue; j[n] = function (...a) { if (!E.invite || E.dedans || E.prof) return f.apply(j, a); E.prof++; try { E.diffuser({ c: [n, a.map(q => E.coder(q))] }); return f.apply(j, a); } finally { E.prof--; } }; }
    const c0 = j.creer.bind(j); j.creer = (...a) => { const b = c0(...a); E.habiller(b); return b; }; for (const b of j.bats) this.habiller(b);
    if (this.invite) this.apprivoiser(j); else { const d = j.dire.bind(j); j.dire = (k, o) => { if (DITS.includes(k) && E.liens.length) E.dits.push([k, k === 'moulin' ? j.moulins.indexOf(o) : k === 'vague' ? { cyclope: o.cyclope ? 1 : 0, chef: o.chef, but: typeof o.but === 'string' ? o.but : o.but ? 1 : 0, x: o.x, z: o.z } : o]); d(k, o); }; }
    if (!this.invite) for (const c of this.liens) this.accueillir(c);
  }
  habiller(b) { if (!this.invite) return; const E = this; for (const n of ['aller', 'attaquer']) { const f = b[n]; b[n] = function (...a) { if (!E.dedans && !E.prof && b.camp) E.diffuser({ c: [n, [E.coder(b), ...a.map(q => E.coder(q))]] }); E.prof++; try { return f.apply(b, a); } finally { E.prof--; } }; } }
  // chez l'invité, le jeu bouge tout seul mais ne décide de rien : ni coups, ni vagues, ni richesses
  apprivoiser(j) { j.tisFige = true; for (const c of j.creatures || []) if (c.b) j.retirer(c.b); j.creatures = [];
    const rien = () => { }; for (const n of ['veillerCreatures', 'ennemi', 'ennemiT', 'penser', 'apresMort', 'grandir', 'incendies_', 'noyer', 'escarmouches', 'surveillerCheval', 'infiltration', 'sac', 'majPostures', 'tenirTerres', 'degager', 'boire', 'frapperBati', 'finir', 'avancerCombles_']) if (j[n]) j[n] = rien; const E = this;
    j.photo = () => null; j.blesser = (a, d) => { if (a.etat !== 'vif') return; a.eclat = a.T.geant ? .05 : .16; if (!a.bat?.cav && !a.T.geant && Math.random() < .4) a.touche = .33; }; j.projeter = rien; j.herosT = 0;
    j.histoire = dt => { j.t0 += dt; j.sortie_ = Math.max(0, (j.sortie_ || 0) - dt); if (j.acte === 4) j.jouerCine?.(dt); }; j.debutNuit = function () { E.passe = 5; }; j.economie = dt => { j.tomber(dt); j.veillerMines(dt); for (const b of j.batis) { b.ouvriers?.clear(); if (b.file?.[0]?.am && Math.random() < dt * 1.4) j.son.jouer('enclume', b.x, b.z); } };
    j.majCite = dt => { j.recT -= dt; if (j.recT <= 0) { j.recT = 1; j.recenser(); } j.coulerCite?.(dt); for (const b of j.batis) if (b.roue && !b.voiles) b.roue.rotation.x -= dt * (b.sert ? .9 : .35); j.tournerVoiles(dt); }; const ab = j.abattre.bind(j); j.abattre = (a, net) => { if (net || E.prof || E.syn) ab(a, net); };
    const d = j.dire.bind(j); j.dire = (k, o) => { if (E.dedans && !E.syn && (DITS.includes(k) || k === 'gain')) return; d(k, o); };
  }
  avant() { this.dedans = true; }
  apres() { this.dedans = false; }

  /* ----- au fil de l'eau ----- */
  battre(dt, cam) {
    if (!this.mode || !this.jeu || this.jeu.demo) return; this.tC = (this.tC || 0) - dt; if (this.tC <= 0) { this.tC = .5; if (this.liens.length) { const cur = [Math.round(cam.x), Math.round(cam.z), Math.round(cam.d)]; if (this.invite) this.diffuser({ cur }); else this.diffuser({ cur, de: 0 }); } } if (this.invite || !this.liens.length) return; this.t -= dt; if (this.t > 0) return; this.t = .28;
    for (const c of this.liens) if (c.attend) this.accueillir(c); if (!this.liens.some(c => c.pret)) return; const j = this.jeu; if (j.fin) { if (!this.fini) { this.fini = true; this.diffuser({ fin: j.fin.victoire ? 1 : 0, bilan: [j.bilan, j.tues, j.pertes, j.nFil || 0] }); } return; } this.fini = false;
    const m = { e: this.etat(j), u: j.bats.filter(b => !b.decor && b.membres.length).map(b => this.unite(j, b)) }; if (this.dits.length) { m.d = this.dits; this.dits = []; } if (j.flotte?.length || j.nefsDites_) { m.f = j.etatFlotte_(); j.nefsDites_ = m.f.length; } if (j.chocs_?.length) m.h = j.chocs_; j.chocs_ = []; this.tB -= .28; const gros = this.tB <= 0; if (gros) { this.tB = 1.1; m.b = j.batis.filter(b => !b.trace && !b.tourDe && b.genre !== 'donjon').map(b => this.bati(b)); m.w = (j.brasiers || []).length; m.dj = r2(j.donjon.pv / j.donjon.max); m.k = (j.armees || []).map(a => { const p = a.photo(); p.u = a.bats.map(b => b.id); return p; }); }
    this.diffuser(m); if (gros) for (const c of this.liens) if (c.pret) this.differences(c, j);
  }
  etat(j) { return [j.or, j.bois, j.nour, j.pierre, j.eau, j.gloire].map(v => Math.round(v)).concat([j.acte, j.palier || 0, j.vague, Math.min(9999, Math.round(j.proch)), r1(j.t), j.corT | 0, j.objectif ? [j.objectif.titre, j.objectif.texte, j.objectif.n || 0, j.objectif.max || 0, r2(j.objectif.p || 0)] : 0, Object.values(j.am), r2(j.debitEau), (j.dedans || []).length, j.tues, j.pertes, r1(j.sortie_ || 0), r2(j.porteT || 0), r2(j.tourN ? j.tourN.pv / j.tourN.max : 1), j.moulins.map(q => q.camp), r1(j.cycle || 0), j.etatMysteres(), j.nomC || 0, Math.round(j.fer), Math.max(0, Math.round((j.fievre || 0) - j.t))]); }
  unite(j, b) { const c = b.cible, t = b.tache, R_ = b.route.length ? b.route.slice(0, 3).concat(b.route.length > 3 ? [b.route.at(-1)] : []).flatMap(q => q.map(Math.round)) : 0; return [b.id, NT.indexOf(b.type), b.camp ? 1 : 0, r1(b.x), r1(b.z), r2(b.cap), b.membres.length, r2(b.pv * b.N / b.membres.length), ORD.indexOf(b.ordre), c ? c.membres ? c.id : [c.genre, r1(c.x), r1(c.z)] : 0, R_, b.T.equipe ? j.photoMission_(b) : b.civ ? (t ? t.k === 'batir' ? ['b', t.bati.genre, r1(t.bati.x), r1(t.bati.z)] : [t.k === 'recolte' ? 'r' : t.k, t.type || 0, r1(t.src?.x || 0), r1(t.src?.z || 0)] : 0) : b.mode || 0, (b.haut ? 1 : 0) + (b.cache ? 2 : 0) + (b.dort ? 4 : 0) + (b.fougue > 0 ? 8 : 0) + (b.commando ? 16 : 0), b.N, b.spec || 0, b.forme_ || 0]; }
  bati(b) { return [b.genre, r1(b.x), r1(b.z), r2(b.ry || 0), b.pret ? 1 : r2(b.avance || 0), r2(b.pv / b.max), b.orne ? 1 : 0, r2(b.jarre ?? 1), b.feu > 0 ? r2(b.feu) : 0, b.file?.length ? b.file.map(f => ({ ...f, t: r2(f.t) })) : 0, b.camp ? 1 : 0, b.va || 0, b.ral ? b.ral.map(Math.round) : 0, b.fo ? b.fi + 1 : 0, b.nf || 0, b.douves?.combles.length ? b.douves.combles.map(c => [r1(c.s), r2(c.p)]) : 0, b.genre === 'fort' && PartiesFort.photoPans(b) || 0, b.mi ? this.jeu.photoMine(b) : 0, b.niv || 0, b.cale?.length ? b.cale.map(f => [f.k, r2(f.t), f.n || 0]) : 0]; }
  // les tracés et les arbres : seulement ce qui a changé
  differences(c, j) {
    if (c.fanV !== (j.fanV || 0)) { c.fanV = j.fanV || 0; this.envoyer(c, { F: [fanion, styleNom()] }); } // le fanion et l'écriture du nom : ceux de l'hôte
    if (c.filV !== j.filV) { c.filV = j.filV; this.envoyer(c, { gites: j.photoFilons() }); } if (c.tisV !== j.tisV) { c.tisV = j.tisV; this.envoyer(c, { V: j.photoTissu() }); } if ((c.nP || 0) < (j.paves || []).length) { const L = j.paves.slice(c.nP || 0, (c.nP || 0) + 40); c.nP = (c.nP || 0) + L.length; this.envoyer(c, { Y: L }); }
    const T = (j.traces || []).map(q => ({ type: q.type, P: q.P.map(p => p.map(r2)), pas: q.pas.map(s => s.mort ? 0 : [s.porte_ ? 2 : 1, r2(s.pv / s.max), s.pret ? 1 : 0]), tours: j.batis.filter(b => b.tourDe === q && !b.mort).map(b => [b.arme, r2(b.x), r2(b.z), b.pret ? 1 : 0, b.orne ? 1 : 0]), id: q.id })), N = []; for (const q of T) { const k = JSON.stringify([q.pas.map(s => s && [s[0], s[2]]), q.tours]); if (c.vusT.get(q.id) !== k) { c.vusT.set(q.id, k); N.push(q); } } const A = (j.coupes || []).slice(c.coupes); c.coupes += A.length; const Z = (j.traces || []).length; if (N.length || A.length || c.nT !== Z) { c.nT = Z; this.envoyer(c, { T: N, A, Z: T.map(q => [q.type, r1(q.P[0][0]), r1(q.P[0][1]), r1(q.P.at(-1)[0]), r1(q.P.at(-1)[1])]) }); }
  }

  /* ----- côté invité : se recaler sur l'hôte ----- */
  recuInvite(m) {
    if (m.ping) return; if (m.bye) return this.o.coupure?.('La partie est terminée : l’autre joueur est parti.'); if (m.n) { this.n = m.n; this.o.change?.(); } if (m.patience) return this.o.patience?.(); if (m.photo) return this.o.photo?.(m.photo); if (m.cur) return void this.curseurs.set(m.de ?? 0, m.cur); if (m.pause !== undefined) return this.o.pause?.(m.pause); const j = this.jeu; if (!j || j.demo || !this.invite) return; if (m.fin !== undefined) { if (m.bilan) [j.bilan, j.tues, j.pertes, j.nFil] = m.bilan; Object.getPrototypeOf(j).finir.call(j, !!m.fin); return; }
    this.syn = true; const de = this.dedans; this.dedans = true; try { if (m.F) { hisser(m.F[0]); ecrireStyle(m.F[1]); this.fanAmi = true; if (j.nomC && j.arche) j.nommer(j.nomC, true); } if (m.gites) j.semerFilons(m.gites); if (m.V) j.recevoirTissu(m.V); if (m.Y) for (const T of m.Y) if (!(j.paves ??= []).some(q => q.id === T.id)) { j.paves.push(T); j.rejouerTrait(T, 1); } if (m.T) this.recevoirTraces(j, m); if (m.b) this.recevoirBatis(j, m.b); if (m.e) this.recevoirEtat(j, m.e); if (m.u) this.recevoirUnites(j, m.u); if (m.f) j.lireFlotte_(m.f); if (m.h) for (const [id, x, z, vx, vy, vz] of m.h) { const b = j.bats.find(q => q.nid === id); let a = null, d = 64; for (const q of b?.membres || []) if (q.etat === 'vif' && !q.sur) { const e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < d) { d = e; a = q; } } if (a) j.chuter(a, vx, vy, vz, .4, 0); } if (m.k) this.recevoirArmees(j, m.k); if (m.dj !== undefined) j.donjon.pv = j.donjon.max * m.dj; for (const [k, o] of m.d || []) { if (k === 'moulin') { const q = j.moulins[o]; if (q) j.dire('moulin', q); } else j.dire(k, o); } } catch (e) { console.warn('recalage', e); } finally { this.syn = false; this.dedans = de; }
  }
  recevoirEtat(j, e) {
    [j.or, j.bois, j.nour, j.pierre, j.eau, j.gloire] = e; const [acte, pal, vague, proch, t, corT, obj, am, , ded, tues, pertes, sortie, porteT, tn, mou, cy, mys, nomC, fer, fie] = e.slice(6); j.fer = fer; j.fievre = fie ? t + fie : 0; if (nomC && nomC !== j.nomC) j.nommer(nomC, true); if (mys) j.suivreMysteres(mys); if (cy !== undefined && Math.abs(cy - (j.cycle || 0)) > 1.5) j.cycle = cy; j.vague = vague; j.proch = proch; j.t = t; j.corT = corT; Object.keys(j.am).forEach((k, i) => j.am[k] = am[i]); j.tues = tues; j.pertes = pertes; if (sortie > (j.sortie_ || 0)) j.sortie_ = sortie; j.porteT = porteT; mou.forEach((c, i) => { const q = j.moulins[i]; if (q && q.camp !== c) { q.camp = c; q.prise = c ? 1 : -1; j.dire('moulin', q); } });
    if (j.eau > 0 === !!j.aSec_) { j.aSec_ = j.eau <= 0; j.eauSale = true; } if (pal !== (j.palier || 0)) { j.palier = pal; j.embellir(pal); } if (obj) { const o = j.objectif || {}; if (o.titre !== obj[0] || o.texte !== obj[1] || o.n !== obj[2]) j.obj([obj[0], obj[1]], obj[2], obj[3]); if (j.objectif) j.objectif.p = obj[4]; }
    while ((j.dedans ??= []).length < ded) j.dedans.push({ type: 'hoplite', n: 1, pv: 1 }); if (j.tourN && acte >= 5) j.tourN.pv = j.tourN.max * tn; if (acte !== j.acte) this.changerActe(j, acte);
  }
  // l'histoire avance chez l'hôte : on rejoue la même scène ici
  changerActe(j, a) {
    const P = Object.getPrototypeOf(j); if (a === 4 && j.acte === 3) { P.offrir.call(j); if (j.acte !== 4) j.acte = 4; } else if (a === 5) P.debutNuit.call(j); else if (a === 6 && j.grec) P.ouvrirPorte.call(j); else { if (a === 2 && !j.grec && !j.nefs) { const h = j.creer; j.creer = () => ({ garnison: true, membres: [] }); try { P.preparerFeu.call(j, []); } finally { j.creer = h; } } j.acte = a; j.t0 = 0; } j.dire('objectif');
  }
  recevoirUnites(j, L) {
    const M = new Map(); for (const b of j.bats) if (b.nid !== undefined) M.set(b.nid, b); const vus = new Set();
    for (const u of L) { const [id, ty, camp, x, z, cap, n, pv, od, cb, ro, ta, fl, N, spec, forme] = u, type = NT[ty]; let b = M.get(id);
      if (!b) { let m = 60; for (const q of j.bats) if (q.nid === undefined && q.type === type && !!q.camp === !!camp && !q.decor) { const d = Math.hypot(q.x - x, q.z - z); if (d < m) { m = d; b = q; } } if (!b) { b = j.creer(type, camp, x, z, cap, Math.max(1, N)); if (spec) b.spec = spec; } b.nid = id; if (type === j.ch.hero && camp) j.heros = b; else if (type === 'ulysse' && camp) j.ulysse = b; if (!camp && (type === 'hector' && j.grec || type === 'patrocle')) j.hector = b; }
      vus.add(b); while (b.membres.length > n) Object.getPrototypeOf(j).tuer.call(j, b.membres[b.membres.length - 1], 0, 0); if (b.mort) continue; while (b.membres.length < n) { const a = b.agent(b.membres.length); a.robe = b.membres[0]?.robe ?? 1; if (b.T.char) { a.ax = a.x; a.az = a.z - 2.9; } b.membres.push(a); } for (const a of b.membres) a.pv = b.T.pv * pv;
      const haut = !!(fl & 1); if (haut !== !!b.haut) { const P = Object.getPrototypeOf(j); if (haut) { const ro_ = j.rondeProche(x, z); if (ro_) P.monter.call(j, b, ro_, x, z); } else P.quitterMur.call(j, b); } b.cache = !!(fl & 2); if (!!b.dort !== !!(fl & 4)) { if (fl & 4) b.dort = true; else j.reveiller?.(b); } b.fougue = fl & 8 ? 1 : 0; b.commando = !!(fl & 16);
      if (!haut) { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), k = d > 16 ? 1 : d > (b.v > 3 ? 4.5 : 1.6) ? .34 : 0; if (k) { b.x += dx * k; b.z += dz * k; for (const a of b.membres) { a.x += dx * k; a.z += dz * k; if (a.ax !== undefined) { a.ax += dx * k; a.az += dz * k; } if (k === 1) a.y = hauteur(a.x, a.z); } if (k === 1) b.trace.length = 0; } }
      const o = ORD[od] || 'garder'; if (o !== 'rempart') { b.ordre = o; if (!ro) { if (b.route.length && !b.hab) b.route = []; } else { const f = ro.slice(-2), g = b.route.at(-1); if (!g || Math.hypot(g[0] - f[0], g[1] - f[1]) > 3 || !b.hab && b.route.length > ro.length / 2 + 6) { b.route = []; for (let i = 0; i < ro.length; i += 2) b.route.push([ro[i], ro[i + 1]]); } } }
      b.cible_ = cb; if (b.civ) b.T.soutien && !b.T.equipe || this.tacher(j, b, ta); else if (ta && b.mode !== ta) b.mode = ta; if (forme && b.forme_ !== forme) b.forme_ = b.forme = forme; }
    for (const b of [...vus]) { const c = b.cible_; b.cible = !c ? null : typeof c === 'number' ? j.bats.find(q => q.nid === c) || null : this.decoder({ d: c }) || null; }
    for (const b of [...j.bats]) if (!vus.has(b) && !b.decor && (b.nid !== undefined || (b.orph = (b.orph || 0) + 1) > 9)) { if (b.nid !== undefined && b.pv < .5) for (const a of [...b.membres]) Object.getPrototypeOf(j).tuer.call(j, a, 0, 0); else j.retirer(b); }
  }
  tacher(j, b, t) {
    if (b.T.equipe) return j.suivreMission_(b, t);
    const a = b.tache; if (!t) { if (a && a.k !== 'seau') b.tache = null; return; } if (t[0] === 'b') { if (a?.k === 'batir' && a.bati.genre === t[1] && Math.hypot(a.bati.x - t[2], a.bati.z - t[3]) < 3) return; const c = this.decoder({ d: [t[1], t[2], t[3]] }) || this.decoder({ p: [t[1], t[2], t[3]] }); if (c) Object.getPrototypeOf(j).batir.call(j, b, c); return; }
    if (t[0] === 'r') { if (a?.k === 'recolte' && a.type === t[1] && (!a.src || Math.hypot(a.src.x - t[2], a.src.z - t[3]) < 9)) return; const s = t[1] === 'mine' ? this.decoder({ d: ['mine', t[2], t[3]] }) : this.decoder({ s: [t[2], t[3], t[1] === 'gibier' ? 'bete' : 'arbre'] }), f = t[1] === 'champ' ? this.decoder({ d: ['ferme', t[2], t[3]] }) || this.decoder({ d: ['champ', t[2], t[3]] }) : s; Object.getPrototypeOf(j).recolter.call(j, b, t[1], f || undefined); }
  }
  recevoirBatis(j, L) {
    const P = Object.getPrototypeOf(j), vus = new Set([j.donjon]); for (const q of L) { const [g, x, z, ry, av, pv, orne, jarre, feu, file, camp, va, ral, fi, nf, cb, pa, mi, niv, ca] = q; let m = 3, b = null; for (const c of j.batis) if (c.genre === g && !c.trace && !c.tourDe && !vus.has(c)) { const d = Math.hypot(c.x - x, c.z - z); if (d < m) { m = d; b = c; } }
      if (!b) { if (!camp || !BATIS[g]) continue; if (g === 'maison') j.nMais = va - 1; if (g === 'statue') j.nStat = va - 1; const F = fi && j.forts.reduce((r, f) => !r || Math.hypot(f.x - x, f.z - z) < Math.hypot(r.x - x, r.z - z) ? f : r, null); b = F ? P.installer.call(j, F, fi - 1, g, 'sauve') : P.construire.call(j, g, x, z, ry, 'chantier'); if (!b) continue; } if (nf > (b.nf || 9)) P.agrandir.call(j, b, true, nf); if (b.douves && (cb || b.douves.combles.length)) j.recevoirCombles_(b, cb || []); vus.add(b); if (!b.pret) { b.avance = Math.min(.99, av); if (av >= 1) P.finirBati.call(j, b, true); else if (g === 'cheval') j.M.coupe.constant = b.y + .4 + 12.2 * av; else if (b.mesh) b.mesh.scale.y = .02 + .98 * av * av * (3 - 2 * av); }
      if (mi) P.rendreMine.call(j, b, mi); b.pv = b.max * pv; if (g === 'fort' && b.pret && (pa || b.pans)) P.reprendrePans.call(j, b, pa || null, false); b.jarre = jarre; b.feu = feu; b.file = file || []; if (g === 'port') b.cale = (ca || []).map(([k, t, n]) => ({ k, t, n })); if (niv !== undefined && niv !== (b.niv || 0)) P.eleverVigie_.call(j, b, niv); if (ral) b.ral = ral; else if (b.ral) b.ral = null; if (orne && !b.orne) P.orner.call(j, b, true); }
    for (const b of [...j.batis]) if (!b.trace && !b.tourDe && !vus.has(b) && b.genre !== 'donjon' && b.genre !== 'tour' && (b.orph = (b.orph || 0) + 1) > (b.camp ? 3 : 0)) P.detruire.call(j, b); j.brasiers = [...j.batis.filter(b => b.feu > 0), ...j.partsEnFeu()]; j.auFeu = j.brasiers.length > 0 || j.enFeu.length > 0;
  }
  recevoirTraces(j, m) {
    const P = Object.getPrototypeOf(j), meme = (c, q) => c.type === q.type && Math.hypot(c.P[0][0] - q.P[0][0], c.P[0][1] - q.P[0][1]) < 1.2 && Math.hypot(c.P.at(-1)[0] - q.P.at(-1)[0], c.P.at(-1)[1] - q.P.at(-1)[1]) < 1.2 && c.pas.length === q.pas.length;
    for (const q of m.T) { let c = (j.traces || []).find(c => meme(c, q)); if (!c) c = P.poserTrace.call(j, q.type, q.P, 'chantier'); if (!c) continue; q.pas.forEach((e, k) => { const s = c.pas[k]; if (!s) return; if (!e) { if (!s.mort) { P.perdrePas.call(j, s); j.batis = j.batis.filter(b => b !== s); } return; } if (s.mort) P.dresserPas.call(j, c, k); const s2 = c.pas[k]; if (e[2] && !s2.pret) { s2.pv = s2.max; P.finirPas.call(j, s2, true); c.sale = true; } if (e[0] === 2 && !s2.porte_) P.ouvrirPorte_.call(j, s2, true); }); for (const [arme, x, z, pret, or] of q.tours) { let b = j.batis.find(b => b.tourDe && Math.hypot(b.x - x, b.z - z) < 1.5); if (!b) { const s = c.pas.filter(s => !s.mort).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; b = s && P.dresserTour.call(j, s, arme, x, z, !!pret); } else if (pret && !b.pret) P.finirTour.call(j, b, true); if (b && or && !b.orne) P.orner.call(j, b, true); } if (c.sale) P.refaire.call(j, c); j.eauSale = true; }
    if (m.A?.length) { const M = new Map(j.M.arbres.map(a => [Math.round(a.x * 10) + ',' + Math.round(a.z * 10), a])); for (const k of m.A) { const a = M.get(k); if (a) P.abattre.call(j, a); } }
  }
  recevoirArmees(j, L) { for (const o of L) { const a = (j.armees || []).find(a => a.id === o.id), B = o.u.map(i => j.bats.find(b => b.nid === i)).filter(Boolean); if (!a) { if (B.length) { for (const b of B) b.arId = o.id; Object.getPrototypeOf(j).reformer.call(j, o); j.dire('armees'); } } else { a.xp = o.xp; a.forme = o.forme; if (a.nom !== o.nom) { a.nom = o.nom; } } } for (const a of [...(j.armees || [])]) if (!L.some(o => o.id === a.id) && (a.orph = (a.orph || 0) + 1) > 2) { Object.getPrototypeOf(j).dissoudre.call(j, a); j.dire('armees'); } }
}
export { COULEURS };
