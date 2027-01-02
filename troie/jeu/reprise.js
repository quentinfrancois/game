// Reprendre là où l'on s'est arrêté, même au milieu d'une mêlée : chaque homme à sa place, chaque ordre en cours, l'assaut ou la bataille au même point.
// memoire.js garde la cité ; ici, ce qui se bat : les rangs, les colonnes en marche, le siège du mode test et les grandes batailles.
import { bloque, hauteur, dansEnceinte } from './monde.js';
import { PLAINE } from './grandebataille.js';
import { brume } from './brume.js';

const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, ent = Math.round, vit = b => !b.mort && b.membres.length > 0;
const SIEGE = ['n', 't', 'tC', 'k', 'vide', 'aide', 'tues0', 'but', 'dit', 'reste', 'n0', 'n1', 'treve'], COMBAT = ['gbP', 'gbF', 'resE', 'resN', 'resD', 'pretN'], COMPTES = ['t', 't0', 'gloire', 'gloireE', 'vague', 'tues', 'pertes', 'corT', 'corE', 'cycle'];
const mettre = (de, vers, K) => { for (const k of K) if (typeof de[k] === 'number' && isFinite(de[k])) vers[k] = r2(de[k]); return vers; };
// une machine ou une bête de mission ne se crée pas comme une troupe : chacune a sa façon d'entrer en scène
const aPart = (j, b) => b.T.tour && !b.T.cata || !!b.T.creature && !!j.creatureDe(b)?.jm;

export const Reprise = {
  // ce que « Sauvegarder » peut garder : tout, sauf une scène en cours (on reprend alors juste avant elle)
  gardable_() { return !this.demo && !this.fin && !this.cine && !this.tisFige && (!!this.gb || !!this.essai || this.photographiable()); },

  /* ----- désigner une troupe, un bâtiment ou un sanctuaire, d'une partie à l'autre ----- */
  nommer_(v, B) { if (!v) return undefined; if (v.membres) { const i = B.indexOf(v); return i < 0 ? undefined : i; } if (v.genre) return [v.genre, r1(v.x), r1(v.z)]; const i = this.moulins.indexOf(v); return i < 0 ? undefined : ['', i]; },
  retrouver_(q, B) { if (q === undefined || q === null) return null; if (typeof q === 'number') return B[q] || null; if (!q[0]) return this.moulins[q[1]] || null; let m = 4, r = null; for (const b of this.batis) if (b.genre === q[0] && !b.mort) { const d = Math.hypot(b.x - q[1], b.z - q[2]); if (d < m) { m = d; r = b; } } return r; },

  /* ----- les troupes, homme par homme ----- */
  // B : les troupes gardées, dans l'ordre de o.bats
  photoRangs_(o, B) {
    B.forEach((b, i) => {
      const q = o.bats[i]; if (b.civ || b.cache) return; if (!b.haut) { q.h = b.membres.flatMap(a => [ent(a.x * 10), ent(a.z * 10), ent(a.cap * 100), ent(a.pv / b.T.pv * 100), a.i]); q.p = [r1(b.x), r1(b.z), b.col]; }
      const c = this.nommer_(b.cible, B); if (c !== undefined) { q.ci = c; if (b.ordre === 'attaquer') q.at = 1; } if (b.ordre === 'aller' && b.poste && !b.deroute) q.va = [r1(b.poste[0]), r1(b.poste[1]), b.capFin === undefined ? undefined : r2(b.capFin)];
      if (b.deroute > this.t) { q.de = r1(b.deroute - this.t); q.va = b.poste && b.poste.map(r1); } if (!b.camp) { q.bu = this.nommer_(b.but, B); if (b.dec) q.dc = b.dec.map(r1); if (b.ordre === 'garder' && !b.garnison) q.ga = 1; }
      if (b.bonus) q.bo = b.bonus; if (b.entier) q.en = b.entier; if (b.aMur_) q.mu = 1; if (b.gbg) q.gg = b.gbg; if (b.gb) q.gb = 1; if (b.fige) q.fi = 1; if (b.mien_) q.mn = 1; if (b.attR) { q.ar_ = b.attR.map(p => p.map(r1)); q.dp = r1(b.depart || 0); }
    });
    if (this.osts?.length) o.osts = this.osts.filter(G => !G.fini && G.L.some(vit)).map(G => ({ L: G.L.map(b => B.indexOf(b)).filter(i => i >= 0), b: this.nommer_(G.but, B), e: G.etat, t: r1(G.t), x: r1(G.x), z: r1(G.z), n0: G.n0 }));
  },
  rendreRangs_(o, B) {
    B.forEach((b, i) => {
      const q = o.bats[i]; if (!b || b.mort || b.civ) return; const P = q.p, h = q.h;
      if (h && h.length === b.membres.length * 5 && !b.haut) { [b.x, b.z] = P; b.col = P[2] || b.col; b.trace = []; b.membres.forEach((a, k) => { const [x, z, c, pv, n] = h.slice(k * 5, k * 5 + 5); a.pv = b.T.pv * pv / 100; a.i = n; if (bloque(x / 10, z / 10)) return; a.x = x / 10; a.z = z / 10; a.y = hauteur(a.x, a.z); a.cap = c / 100; if (b.T.char) { a.ax = a.x - Math.sin(a.cap) * 2.9; a.az = a.z - Math.cos(a.cap) * 2.9; a.acap = a.cap; } }); if (!q.va) b.poste = [b.x, b.z]; }
      if (q.bo) b.bonus = q.bo; if (q.en) b.entier = q.en; if (q.mu) b.aMur_ = 1; if (q.gg) b.gbg = q.gg; if (q.gb) b.gb = 1; if (q.fi) b.fige = true; if (q.mn) b.mien_ = true; if (q.ar_) { b.attR = q.ar_; b.depart = q.dp; }
      if (q.bu !== undefined && !q.g) { b.but = this.retrouver_(q.bu, B) || this.donjon; if (q.dc) b.dec = q.dc; } if (q.ga) { b.ordre = 'garder'; b.poste = [b.x, b.z]; b.route = []; } if (q.va) { b.aller(...q.va); if (q.de) { b.deroute = this.t + q.de; b.mode = b.camp ? 'explore' : ''; } }
      const c = this.retrouver_(q.ci, B); if (c && (c.membres ? vit(c) : !c.mort)) q.at ? b.attaquer(c) : b.cible = c;
    });
    if (o.osts) { this.osts = o.osts.map(G => ({ L: G.L.map(i => B[i]).filter(b => b && vit(b)), but: this.retrouver_(G.b, B) || this.donjon, etat: G.e, t: G.t, x: G.x, z: G.z, n0: G.n0 })).filter(G => G.L.length); for (const G of this.osts) if (!this.gb && !this.essai) (this.armeesE ??= []).push({ L: [...G.L], n0: G.L.reduce((s, b) => s + b.N, 0) }); }
  },

  /* ----- les machines, et les bêtes des missions composées ----- */
  photoBetes_() { return this.bats.filter(b => vit(b) && !b.decor && aPart(this, b)).map(b => { const a = b.membres[0], [x, z] = b.centre(); return [b.type, b.camp, r1(x), r1(z), r2(a.cap), r2(a.pv / b.T.pv), a.batir_ ? 1 : 0, this.creatureDe(b)?.xp || 0]; }); },
  rendreBetes_(L) { return (L || []).map(([k, c, x, z, cap, pv, chantier, xp]) => { const b = k === 'helepole' ? this.dresserH(x, z, cap, !chantier) : this.monstre_(k, c, x, z, cap); b.membres[0].pv = b.T.pv * pv; const q = this.creatureDe(b); if (q) { q.xp = xp; this.vetir(b); } if (!c) { b.but = this.donjon; b.ordre = 'assaut'; b.dec = [0, 0]; b.route = []; } return b; }); },
  photoForce_() { const B = this.bat_; return B && mettre(B, {}, ['n', 'e', 'n0', 'e0', 'tues0', 'pertes0', 't', 'calme', 'x', 'z', 'tout']); },
  photoBut_() { const q = this.objectif; return q && [q.titre, q.texte, q.n, q.max, q.p]; },
  rendreBut_(q) { if (!q) return; this.obj([q[0], q[1]], q[2], q[3]); if (q[4] !== null) this.objectif.p = q[4]; },

  /* ----- le mode test, et la cité assiégée d'une mission composée ----- */
  photoEssai_(o, B) {
    const S = this.siege; o.essai = 1; o.siege = { ...mettre(S, {}, SIEGE), L: S.L.map(b => B.indexOf(b)).filter(i => i >= 0) }; o.betes = this.photoBetes_(); o.force = this.photoForce_(); o.but = this.photoBut_(); if (this.releve_?.length) o.releve = [this.releve_, this.releveT]; if (this.refaitH_ !== undefined) o.refaitH = this.refaitH_; o.crea = this.photoCreatures().filter((_, i) => !this.creatures[i].jm); if (S.L.some(b => aPart(this, b))) o.siege.betes = 1;
  },
  rendreEssai_(o, B) {
    this.proch = 9e9; this.carnet_ = 99; const M = this.rendreBetes_(o.betes), S = o.siege; this.siege = { ...S, L: [...S.L.map(i => B[i]).filter(b => b && vit(b)), ...M.filter(b => !b.camp)], pT: 0 }; delete this.siege.betes; if (!this.mi || this.mi.nous.helepole) { this.tour_ = M.find(b => b.type === 'helepole') || { mort: true, membres: [] }; if (o.refaitH !== undefined) this.refaitH_ = o.refaitH; }
    if (o.releve) [this.releve_, this.releveT] = o.releve; this.degagerPre_(); this.hardes = this.hardes.filter(h => !dansEnceinte(h.x, h.z, 1)); this.betes = this.betes.filter(b => this.hardes.includes(b.h)); this.rendreBut_(o.but); if (o.force) { this.ouvrirForce(o.force.n, o.force.e); Object.assign(this.bat_, o.force); }
  },

  /* ----- une grande bataille, avant ou après le signal ----- */
  photoBataille_(o) {
    const B = this.bats.filter(b => vit(b) && !b.decor && !b.haut && !aPart(this, b)); o.gb = 1; o.campe = this.campe; mettre(this, o, COMPTES); o.bilan = this.bilan; o.combat = { ...mettre(this, {}, COMBAT), planE: this.planE, planN: this.planN, gbN: this.gbN, chefs: this.chefs_ };
    o.bats = B.map(b => { const [x, z] = b.centre(); return { t: b.type, c: b.camp, x: r1(x), z: r1(z), cap: r2(b.cap || 0), n: b.membres.length, N: b.N, mo: b.mode }; }); this.photoRangs_(o, B); o.betes = this.photoBetes_(); o.force = this.photoForce_(); o.but = this.photoBut_(); return o;
  },
  rendreBataille_(o) {
    const C = o.combat; this.muet_ = true; for (const k of COMPTES) if (o[k] !== undefined) this[k] = o[k]; if (o.bilan) this.bilan = { ...this.bilan, ...o.bilan }; for (const k of COMBAT) this[k] = C[k]; this.gbP ||= 0; Object.assign(this, { planE: C.planE, planN: C.planN, gbN: C.gbN, chefs_: C.chefs, introV: 1, nour: 0, bois: 0, pierre: 0, fer: 0, or: 0 });
    const B = o.bats.map(q => { const b = this.creer(q.t, q.c, q.x, q.z, q.cap, q.N || q.n); while (b.membres.length > q.n) b.membres.pop(); b.mode = q.mo || ''; b.dec = [q.x - PLAINE.x, 0]; b.ordre = q.c || !this.gbP ? 'garder' : 'assaut'; if (!q.c) b.but = this.donjon; return b; }), M = this.rendreBetes_(o.betes); for (const b of M) { b.poste = [b.x, b.z]; if (!b.camp) { b.gb = 1; if (!this.gbP) { b.ordre = 'garder'; b.fige = true; } } }
    this.heros = B.find(b => b.camp && b.type === this.ch.hero) || null; this.rendreRangs_(o, B); this.gbE = this.bats.filter(b => b.gb); this.monstres_ = this.gbE.filter(b => b.T.geant); this.chef_ = B.find(b => !b.camp && b.type === C.chefs?.[0]); this.rendreBut_(o.but); if (o.force) { this.ouvrirForce(o.force.n, o.force.e); Object.assign(this.bat_, o.force); }
    this.muet_ = false; this.evts = this.evts.filter(e => e[0] === 'objectif'); brume.zone?.((x, z) => Math.hypot(x - PLAINE.x, z - PLAINE.z) < PLAINE.r + 50); if (this.M.ombres) this.M.ombres.sale = 'tout'; this.dire('info', this.gbP ? 'Te revoilà, au cœur de la bataille.' : 'Te revoilà. Les deux armées t’attendent.');
  },
};
