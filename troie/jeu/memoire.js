// La mémoire du jeu : photographier une partie, la ranger dans l'appareil, la rebâtir à l'identique.
import { BATIS } from './cite.js'; import { brume } from './brume.js';
import { hauteur, obstacle, decouvrir } from './monde.js';

const CLES = { partie: 'kleos-partie', etape: 'kleos-etape' }, r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const TITRES = ['La plage de Troie', 'Hector', 'La ruse d’Ulysse', 'Dans le ventre du cheval'], NIV = ['Récit', 'Aventure', 'Épopée'];
export const lirePartie = k => { try { const o = JSON.parse(localStorage.getItem(CLES[k])); return o?.v === 2 ? o : null; } catch { return null; } };
export const ecrirePartie = (k, o) => { try { localStorage.setItem(CLES[k], JSON.stringify(o)); return true; } catch { return false; } };
export const oublierPartie = (...L) => { for (const k of L.length ? L : Object.keys(CLES)) try { localStorage.removeItem(CLES[k]); } catch { } };
// ce que le menu en dit
export const resumer = o => { if (!o) return null; const d = new Date(o.quand), j = new Date(), h = `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`, m = Math.floor(o.t / 60); return { hero: o.ch.hero, titre: (o.ch.camp === 0 ? ['Les murs de Troie', '', 'Brûle les nefs'] : TITRES)[o.acte] + `, ${m} min de jeu`, quand: d.toDateString() === j.toDateString() ? 'Aujourd’hui à ' + h : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + ' à ' + h }; };

export const Memoire = {
  // Hector en marche, l'offrande et l'assaut se jouent d'une traite : on garde alors la photo d'avant
  photographiable() { return !this.demo && !this.fin && [0, 2, 3].includes(this.acte); },
  photo() {
    if (!this.photographiable()) return null; const o = { v: 2, quand: Date.now(), ch: { ...this.ch }, t: r1(this.t), t0: r1(this.t0), acte: this.acte }; for (const k of ['or', 'bois', 'nour', 'pierre', 'eau', 'gloire', 'vague', 'proch', 'tues', 'pertes', 'faim', 'corT', 'herosT', 'renfort', 'hT', 'ulT', 'escT', 'palier', 'plan', 'cycle', 'mai1', 'campe', 'debarque']) if (typeof this[k] === 'number' && isFinite(this[k])) o[k] = r2(this[k]); o.brume = brume.photo(); o.mys = this.photoMysteres(); o.am = { ...this.am }; o.carnet = this.carnet_ || 0; o.dedans = this.dedans || []; o.coupes = this.coupes || []; o.suies = this.photoForet(); o.moulins = this.moulins.map(m => [m.camp, r2(m.prise)]); o.huttes = {}; for (const b of this.batis) if (b.genre === 'hutte') o.huttes[b.peuple] = r2(b.pv / b.max);
    o.donjon = r2(this.donjon.pv / this.donjon.max); o.donjonOr = !!this.donjon.orne; o.gis = [...this.M.mines.map(m => r1(m.or)), ...this.M.carrieres.map(m => r1(m.pierre))];
    o.batis = this.batis.filter(b => b.camp && !b.trace && !b.tourDe && b.genre !== 'donjon' && !b.mort).map(b => ({ g: b.genre, x: b.x, z: b.z, ry: r2(b.ry), pv: r2(b.pv / b.max), av: b.pret ? 1 : r2(b.avance), or: b.orne ? 1 : 0, va: b.va || 0, ja: b.jarre === undefined ? undefined : r2(b.jarre), file: b.file?.length ? b.file.map(f => ({ ...f })) : undefined, ral: b.ral, feu: b.feu > 0 ? r2(b.feu) : undefined, nf: b.nf, fo: b.fo ? [b.fo.x, b.fo.z, b.fi] : undefined }));
    o.paves = this.paves || []; o.tissu = this.photoTissu(); o.traces = (this.traces || []).map(c => ({ type: c.type, P: c.P.map(p => p.map(r2)), pas: c.pas.map(s => s.mort ? 0 : [s.porte_ ? 2 : 1, r2(s.pv / s.max), s.pret ? 1 : r2(s.avance)]), tours: this.batis.filter(b => b.tourDe === c && !b.mort).map(b => [b.arme, r2(b.x), r2(b.z), r2(b.pv / b.max), b.orne ? 1 : 0]) }));
    o.bats = this.bats.filter(b => !b.mort && b.membres.length && !(b.haut && !b.camp) && !b.decor && !b.T.titan).map(b => { const [x, z] = b.centre(); return { t: b.type, c: b.camp, x: r1(x), z: r1(z), cap: r2(b.cap || 0), n: b.membres.length, N: b.N, pv: r2(b.membres.reduce((s, a) => s + a.pv, 0) / b.membres.length / b.T.pv), s: b.spec, m: b.ordre === 'rempart' ? 1 : 0, g: b.garnison ? 1 : 0, mo: b.mode, ar: b.armee?.id }; });
    if (!this.grec && this.acte === 2) { o.nefs = (this.nefs || []).filter(b => b.mort).map(b => b.i); o.ach = [this.achVu || 0, this.achT || 0]; } if (this.armees?.length) o.armees = this.armees.map(a => a.photo()); return o;
  },
  restaurer(o) {
    for (const k of ['t', 't0', 'or', 'bois', 'nour', 'pierre', 'eau', 'gloire', 'vague', 'proch', 'tues', 'pertes', 'faim', 'corT', 'herosT', 'renfort', 'hT', 'ulT', 'escT', 'palier', 'plan', 'cycle', 'mai1', 'campe', 'debarque']) if (o[k] !== undefined) this[k] = o[k]; Object.assign(this.am, o.am); this.carnet_ = o.carnet; if (o.palier > 1) this.dons = { ...this.dons, batir: (this.dons.batir || 1) * 1.5 }; this.merveille = o.palier > 3; this.muet_ = true; this.dedans = o.dedans || []; const sous = { or: o.or, bois: o.bois, nour: o.nour, pierre: o.pierre };
    // la forêt déjà coupée, les gisements entamés
    this.coupes = []; { const M = new Map(this.M.arbres.map(a => [Math.round(a.x * 10) + ',' + Math.round(a.z * 10), a])); for (const k of o.coupes || []) { const a = M.get(k); if (a) this.effacer(a); } this.restaurerForet(o.suies); this.defricher(); } o.gis?.forEach((v, i) => { const m = i < this.M.mines.length ? this.M.mines[i] : this.M.carrieres[i - this.M.mines.length]; if (m) m[i < this.M.mines.length ? 'or' : 'pierre'] = v; });
    // les peuples alliés de Troie déjà vaincus
    for (const b of [...this.batis]) if (b.genre === 'hutte') { const v = o.huttes[b.peuple]; if (v !== undefined) { b.pv = b.max * v; continue; } b.mort = true; this.batis = this.batis.filter(q => q !== b); decouvrir(b.x, b.z); obstacle(b.x, b.z, 5.2, -1); this.M.detacher(b.mesh); b.mesh.visible = false; }
    o.moulins.forEach(([c, p], i) => { const m = this.moulins[i]; if (m.camp !== c) { m.camp = c; this.dire('moulin', m); } m.prise = p; });
    this.donjon.pv = this.donjon.max * o.donjon; const pendant = [];
    for (const q of o.batis) { if (q.g === 'maison') this.nMais = q.va - 1; if (q.g === 'statue') this.nStat = q.va - 1; if (!BATIS[q.g]) continue; const F = q.fo && this.forts.find(f => f.x === q.fo[0] && f.z === q.fo[1]), b = F ? this.installer(F, q.fo[2], q.g, q.av >= 1 ? true : 'sauve') : this.construire(q.g, q.x, q.z, q.ry, q.av >= 1 ? true : 'chantier'); if (!b) continue; if (q.g === 'fort') this.agrandir(b, true, q.nf ?? (q.n9 ? 3 : q.av >= 1 ? 2 : 1)); /* une partie d'avant garde un fort à la hauteur du sien */ if (q.av < 1) b.avance = q.av; b.pv = b.max * q.pv; if (q.ja !== undefined) b.jarre = q.ja; if (q.file) b.file = q.file; if (q.ral) b.ral = q.ral; if (q.or) pendant.push(b); if (q.feu) b.feu = q.feu; }
    if (o.donjonOr) pendant.push(this.donjon);
    for (const q of o.traces) {
      const ty = q.type === 'canal' ? 'route' : q.type; if (ty === 'route' || ty === 'place') { // ce qui n'était pas encore pavé reste à paver
        const c = this.poserTrace(ty, q.P, 'chantier'); if (c) q.pas.forEach((e, k) => { const s = c.pas[k]; if (!s || s.mort) return; if (!e) { this.perdrePas(s); this.batis = this.batis.filter(b => b !== s); } else if (e[2] >= 1) { s.pv = s.max; this.finirPas(s, true); } else s.avance = e[2]; }); continue; }
      const c = this.poserTrace(ty, q.P, true); if (!c) continue; q.pas.forEach((e, k) => { const s = c.pas[k]; if (!s) return; if (!e || e[2] < 1) { this.perdrePas(s); this.batis = this.batis.filter(b => b !== s); if (e) { const n = this.dresserPas(c, k); n.avance = e[2]; n.pv = n.max * e[1]; } } else { if (e[0] === 2) this.ouvrirPorte_(s, true); s.pv = s.max * e[1]; } });
      for (const [arme, x, z, pv, or] of q.tours) { const s = c.pas.filter(s => !s.mort).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0], b = s && this.dresserTour(s, arme, x, z, true); if (b) { b.pv = b.max * pv; if (or) pendant.push(b); } } this.refaire(c);
    }
    for (const T of o.paves || []) { this.paves.push(T); this.rejouerTrait(T, 'net'); }
    if (o.tissu) { this.recevoirTissu(o.tissu, true); this.tisDebut = o.t > 6; this.eclaircir(); } for (const b of this.batis) this.relierVille(b);
    for (const b of pendant) this.orner(b, true);
    for (const q of o.bats) {
      const b = this.creer(q.t, q.c, q.x, q.z, q.cap, q.N || q.n); while (b.membres.length > q.n) b.membres.pop(); for (const a of b.membres) a.pv = b.T.pv * Math.min(1.5, q.pv); if (q.t === this.ch.hero && q.c) this.heros = b; else if (q.t === 'ulysse' && q.c) this.ulysse = b; if (q.mo) this.prendrePosture?.(b, q.mo, true); if (q.s) { b.spec = q.s; this.teindre(b); } if (b.civ) { this.auto(b); continue; }
      if (!q.c) { if (q.g) b.garnison = true; else { b.but = this.donjon; b.ordre = 'assaut'; b.dec = [0, 0]; b.route = []; } } else if (q.m) { const ro = this.rondeProche(q.x, q.z); if (ro?.bati?.genre === 'fort') this.surLeMur(ro.bati, b); else if (ro) this.monter(b, ro, q.x, q.z); } b.arId = q.ar;
    }
    if (this.heros === undefined || this.heros?.mort) this.heros = null; if (!this.heros && !(this.herosT > 0)) this.herosT = 5; if (this.ch.hero === 'ulysse' && o.acte >= 2) this.ulysse = this.heros; for (const a of o.armees || []) this.reformer?.(a); this.irriguer(); this.recenser(); this.tenirTerres(1.1); this.embellir(this.palier || 0); this.muet_ = false; this.evts.length = 0; if (o.brume) { brume.relire(o.brume); for (const b of this.batis) if (b.camp && b.pret) b.vuB = true; } else this.premierRegard(); this.relireMysteres(o.mys);
    this.acte = o.acte; if (!this.grec) { const n = this.batis.filter(q => q.genre === 'hutte').length; if (o.acte === 2) { [this.achVu, this.achT] = o.ach || [0, 0]; this.preparerFeu(o.nefs || []); } else this.obj(['Défends Troie', 'Fais grandir le faubourg et détruis les avant-postes achéens'], 3 - n, 3); } else if (o.acte === 0) { const n = this.batis.filter(q => q.genre === 'hutte').length; this.obj(['Tiens la plage', 'Fais grandir le camp et détruis les alliés de Troie'], 3 - n, 3); } if (this.grec && o.acte === 2) this.objRuse(); if (o.acte === 3) this.obj(['Dans le ventre du cheval', 'Touche le cheval et fais-y monter jusqu’à trois troupes à pied'], this.dedans.length, 3);
    this.moulins.forEach(m => m.camp && this.dire('moulin', m)); this.dire('info', 'Te revoilà. Rien n’a bougé.');
  },
};
