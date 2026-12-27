// Pégase : il marche, s'envole, plane et pique. Seul, ou avec le héros sur son dos.
import { hauteur, sol, bloque, BASE, TROIE, BX } from './monde.js';
import { pointLibre } from './bataille.js';

const R = Math.random, S = Math.sin, C = Math.cos, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v, loin = (a, b, x, z) => Math.hypot(a - x, b - z), angle = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
const vivante = b => b && !b.mort && b.membres?.length;
const aile0 = () => ({ o: 0, a: 0, b: 0, ph: R() });

export const Envol = {
  // il fuit les troupes, mais laisse venir un héros qui se présente seul
  farouche(b, a, dt) {
    if (b.faible > 0 || a.vole || (b.gT = (b.gT || 0) - dt) > 0) return; b.gT = .35; let pres = 0, h = null; for (const e of this.bats) { if (!e.camp || e.cache || !e.membres.length) continue; const [x, z] = e.centre(), d = loin(x, z, a.x, a.z); if (e === this.heros) { if (d < 19) h = e; } else if (!e.civ && d < 30) pres++; }
    if (h && !pres) { this.dire('creature', [b.crea, 'seul']); return this.faiblir(b); } if (!pres) return;
    for (let k = 0; k < 60; k++) { const t = R() * TAU, r = 60 + R() * 60, x = borne(a.x + S(t) * r, -BX + 26, BX - 26), z = borne(a.z + C(t) * r, -230, 236); if (bloque(x, z) || sol(x, z) < 1.2 || loin(x, z, BASE.x, BASE.z) < 112 || loin(x, z, TROIE.x, TROIE.z) < 112) continue; let g = 0; for (let i = 0; i < 8; i++) if (bloque(x + S(i) * 5, z + C(i) * 5)) g++; if (g > 1) continue; const c = this.creatures[b.crea]; c.x = x; c.z = z; b.poste = [x, z]; b.route = [[x, z]]; if (!b.ditFuite) { b.ditFuite = 1; this.dire('creature', [b.crea, 'fuit']); } this.son.jouer('hennir', a.x, a.z); return; }
  },
  menerAile(b, a, dt) {
    const seul = b.type === 'pegase', c = seul ? this.creatures[b.crea] : this.creatures?.find(q => q.monte), w = a.aile ??= aile0(); a.rech = Math.max(0, a.rech - dt); if (!seul) this.lieuChute_ = [a.x, a.z]; b.cle = 0;
    if (b.bond) { const k = b.bond; k.t += dt; const u = Math.min(1, k.t / k.d); a.x = k.x0 + (k.x1 - k.x0) * u; a.z = k.z0 + (k.z1 - k.z0) * u; a.ty = S(u * Math.PI) * 1.6; a.y = hauteur(a.x, a.z); if (u === 0 || !k.c) { k.c = 1; a.cabre = 1.2; this.son.jouer('hennir', a.x, a.z); } if (u >= 1) { b.bond = null; a.ty = 0; } w.o += (1 - w.o) * Math.min(1, dt * 7); this.battre(a, w, dt, 1.4, .8); this.pasAile(b, a, dt); return; }
    if (seul && b.sauvage) { b.cible = null; this.farouche(b, a, dt); }
    if (b.faible > 0) { b.faible -= dt; b.cible = null; b.route = []; const h = this.heros?.membres[0]; if (h) a.cap += angle(Math.atan2(h.x - a.x, h.z - a.z) - a.cap) * Math.min(1, dt * 1.6); if (b.faible <= 0) { b.faible = 0; this.dire('creature', [b.crea, 'reprise']); b.gT = 9; } }
    if (c?.veut && seul) { const h = this.heros, q = vivante(h) && h.membres[0]; if (!q || h.cache) c.veut = false; else if (loin(q.x, q.z, a.x, a.z) < (h.main ? 9 : 5) && (!a.vole || h.main && a.ty < 6)) { c.veut = false; return this.enfourcher(c, true); } else if ((c.vT = (c.vT || 0) - dt) < 0) { c.vT = .5; b.cible = null; b.route = [[q.x - S(q.cap + 1.4) * 3, q.z - C(q.cap + 1.4) * 3]]; b.ordre = 'aller'; } }
    else if (seul && !b.sauvage && b.suit && b.ordre === 'garder' && !b.cible && !b.route.length) this.suivreHeros(b, a, dt);
    // où va-t-il ?
    const m = b.cible && !b.cible.mort && !(b.cible.membres && !b.cible.membres.length) ? b.cible.membres ? b.cible.membres.reduce((r, q) => loin(q.x, q.z, a.x, a.z) < loin(r.x, r.z, a.x, a.z) ? q : r) : b.cible : null; let but = b.route.length ? b.route.at(-1) : null, bas = 0, pique = false;
    if (b.ressource) { b.ressource.t -= dt; but = b.ressource.p; if (b.ressource.t <= 0) b.ressource = null; } else if (m && b.ordre !== 'aller') { but = [m.x, m.z]; pique = true; }
    const d = but ? loin(but[0], but[1], a.x, a.z) : 0; if (but && !a.vole && (d > 13 || pique && d > 5 || bloque(a.x, a.z) || b.ressource)) this.decoller(b, a);
    if (pique && d < 5.2 && a.ty < 4.6) { if (a.rech <= 0) { a.rech = 1.4; this.sabrer(b, a, m, seul); if (a.vole) { const t = a.cap + (R() - .5) * .5; b.ressource = { t: 1.7, p: [a.x + S(t) * 30, a.z + C(t) * 30] }; } } else if (!a.vole) but = null; }
    let v1 = 0, h1 = 0; if (a.vole) {
      if (!but) { but = b.pause_ ??= pointLibre(a.x + S(a.cap) * 7, a.z + C(a.cap) * 7); } else if (b.pause_ && but !== b.pause_) b.pause_ = null;
      const D = loin(but[0], but[1], a.x, a.z), e = Math.abs(angle(Math.atan2(but[0] - a.x, but[1] - a.z) - a.cap)); v1 = (pique ? 19 : 16.5) * (pique || b.ressource ? 1 : borne(D / 15, .22, 1)) * (D < 16 && !pique ? borne(1.2 - e * .55, .3, 1) : 1); h1 = b.ressource ? 11 : pique ? borne((D - 5) * .5, 1.9, 11) : D > 20 ? 12 : borne(D * .55 - .6, 0, 11);
      if (bloque(a.x, a.z) && !pique) h1 = Math.max(h1, 6); if (!pique && !b.ressource && D < 3 && a.ty < .25 && !bloque(a.x, a.z)) this.atterrir(b, a);
    } else if (but && !(pique && d < 5)) { v1 = borne(d * .8, 1.2, d > 6 ? 5 : 2.2); if (d < 1.2) { b.route = []; if (b.ordre === 'aller') { b.ordre = 'garder'; b.poste = [a.x, a.z]; b.suit &&= seul; } v1 = 0; } }
    if (but && (a.vole || v1)) { const an = angle(Math.atan2(but[0] - a.x, but[1] - a.z) - a.cap), r = a.vole ? 1.9 + (pique ? .8 : 0) + (d < 14 ? 1.2 : 0) : 3, t = borne(an * 3 * dt, -r * dt, r * dt); a.cap += t; a.roul += (borne(-t / Math.max(dt, .001) * .24, -.55, .55) * (a.vole ? 1 : .15) - a.roul) * Math.min(1, dt * 4); } else a.roul *= 1 - Math.min(1, dt * 4);
    a.v += borne(v1 - a.v, -dt * 13, dt * 9); if (a.v < .05) a.v = 0; let x = a.x + S(a.cap) * a.v * dt, z = a.z + C(a.cap) * a.v * dt; if (!a.vole && bloque(x, z)) { x = a.x; z = a.z; b.bute = (b.bute || 0) + dt; if (b.bute > .5) { b.bute = 0; this.decoller(b, a); } } a.x = borne(x, -BX - 8, BX + 8); a.z = z; a.vx = S(a.cap) * a.v; a.vz = C(a.cap) * a.v;
    const y = Math.max(0, hauteur(a.x, a.z)); if (a.vole) { const y1 = Math.max(y, hauteur(a.x + S(a.cap) * 8, a.z + C(a.cap) * 8)); const abs = a.y + a.ty, vise = y1 + (b.main?.bas ? 4.2 : h1); a.vy2 = (a.vy2 || 0) + (borne((vise - abs) * 1.1, pique ? -13 : -6, 8) - (a.vy2 || 0)) * Math.min(1, dt * 2.6); const n = Math.max(y, abs + a.vy2 * dt); a.y = y; a.ty = n - y; a.tang += (borne(-a.vy2 * .055, -.42, .50) - a.tang) * Math.min(1, dt * 3.4); } else { a.y += (y - a.y) * Math.min(1, dt * 14); a.ty = 0; a.vy2 = 0; a.tang *= 1 - Math.min(1, dt * 5); }
    w.o += ((a.vole ? 1 : a.fete > 0 || b.faible > 0 && b.faible % 6 < 1.4 ? .75 : 0) - w.o) * Math.min(1, dt * (a.vole ? 5 : 2.4)); if (a.fete > 0) a.fete -= dt; const plane = a.vole && !pique && a.vy2 < 1 && a.v > 13 && S(this.t * .9 + a.id) > .15; this.battre(a, w, dt, a.vole ? plane ? .55 : 1.5 + Math.max(0, a.vy2) * .10 : .5, a.vole ? plane ? .10 : pique && a.vy2 < -2 ? .22 : .62 : .12);
    a.cabre = Math.max(0, (a.cabre || 0) - dt); this.pasAile(b, a, dt); b.x = a.x; b.z = a.z; b.cap = a.cap; b.v = a.v; b.enAir = a.vole && a.ty > 3;
    if (c?.pose && !a.vole) { c.pose = false; this.descendre(c); }
  },
  battre(a, w, dt, f, am) { w.am = (w.am ?? 0) + (am - (w.am ?? 0)) * Math.min(1, dt * 3); const p = Math.floor(w.ph); w.ph += f * dt; const u = w.ph * TAU; w.a = S(u) * w.am + .16 * w.o; w.b = -C(u) * w.am * .75; if (Math.floor(w.ph) !== p && a.vole && am > .3) { this.son.creature?.('ailes', .5, a.x, a.z); if (a.ty < 4) for (let i = 0; i < 4; i++) this.fx.poussiere(a.x + (R() - .5) * 4, a.y, a.z + (R() - .5) * 4, (R() - .5) * 14, (R() - .5) * 14, .8); } },
  // les jambes galopent dans le ciel, plus lentement qu'au sol ; le cavalier suit
  pasAile(b, a, dt) { const v = a.v, al = a.vole ? 'gallop' : v < .15 ? 'idle' : v < 2.4 ? 'walk' : v < 5.2 ? 'trot' : 'canter'; if (al !== a.al) this.allure(a, al, a.vole ? .5 : .3); a.chB += dt * (a.vole ? 1.05 : al === 'idle' ? .3 : v / ({ walk: 1.9, trot: 2.9, canter: 4.4 }[al] * 1.3)); if (b.type !== 'pegase') { if (a.taille_ > 0) { a.taille_ -= dt; a.phB = Math.min(.999, a.phB + dt / .8); } else { const g = a.cri > 0 ? 'selleCri' : a.vole ? 'selleGalop' : 'selleRepos'; this.anim(a, g, .25); a.phB += dt * (a.vole ? 1.05 : .3); } if (a.cri > 0) a.cri -= dt; } },
  decoller(b, a) { if (a.vole) return; a.vole = true; a.vy2 = 5; a.cabre = 1.0; b.pause_ = null; this.son.jouer('hennir', a.x, a.z); this.son.creature?.('ailes', 1, a.x, a.z); for (let i = 0; i < 14; i++) this.fx.poussiere(a.x + (R() - .5) * 3, a.y, a.z + (R() - .5) * 3, (R() - .5) * 18, (R() - .5) * 18, 1.1); },
  atterrir(b, a) { a.vole = false; a.ty = 0; b.enAir = false; b.pause_ = null; if (b.ordre === 'aller') { b.ordre = 'garder'; } b.poste = [a.x, a.z]; b.route = []; this.son.jouer('sabots', a.x, a.z); for (let i = 0; i < 10; i++) this.fx.poussiere(a.x + (R() - .5) * 3, a.y, a.z + (R() - .5) * 3, a.vx, a.vz, 1); },
  sabrer(b, a, m, seul) {
    if (!seul) { a.taille_ = .8; this.anim(a, 'selleFrappe', .08); a.phB = .15; } this.secousse = Math.max(this.secousse, .22); this.son.jouer(seul ? 'choc' : 'fer', a.x, a.z); const f = seul ? this.forceC(b) : 1.7; if (m.genre) { this.frapperBati(m, b.T.deg * 2.2, a); this.fx.boum(m.x, a.y + 2, m.z, 12); return; } this.fx.boum(m.x, m.y, m.z, 8);
    this.autour(m.x, m.z, 3.6, (q, l) => { if (q.camp === b.camp) return; const e = Math.sqrt(l) + .3; if (!q.bat.cav && !q.T.geant && R() < .8) this.projeter(q, S(a.cap) + (q.x - m.x) / e * .5, C(a.cap) + (q.z - m.z) / e * .5, 5.5); this.blesser(q, b.T.deg * f, a, S(a.cap) * 4, C(a.cap) * 4); if (q.pv <= 0 && seul) this.nourrir(b); });
  },
  // le héros monte ; s'il est loin, Pégase vient d'abord le chercher
  enfourcher(c, tout) {
    const h = this.heros; if (!vivante(h) || h.cache || c.monte || c.etat !== 2) return; const b = c.b; if (!tout) { c.veut = true; if (b) { b.suit = true; b.cible = null; } return; } const a = h.membres[0]; if (b) { const i = this.bats.indexOf(b); if (i >= 0) this.bats.splice(i, 1); b.membres.length = 0; b.mort = true; } c.b = null; c.monte = true; c.veut = false; if (h.haut) this.quitterMur?.(h);
    this.oterPied(a); if (h.main) { h.main.coup = null; h.main.esq = 0; a.coup = 0; } h.aileC = c.n; h.route = []; h.cible = null; h.ordre = 'garder'; h.poste = [a.x, a.z]; a.monte = true; a.robe = 5; a.nu = false; a.aile = aile0(); a.al = a.alA = 'idle'; a.chB = 0; a.roul = 0; a.tang = 0; a.sou ??= [0, 0, 0, 0]; a.clA = a.clB; a.clB = 'selleRepos'; a.mx = 0; a.cabre = 1.4; this.son.jouer('hennir', a.x, a.z); this.dire('creature', [c.n, 'monte']);
  },
  descendre(c) {
    const h = this.heros, a = h?.membres?.[0]; if (!c.monte || !a) return; if (a.vole) { c.pose = true; h.cible = null; const p = pointLibre(a.x + S(a.cap) * 12, a.z + C(a.cap) * 12); h.route = [p]; h.ordre = 'aller'; h.poste = p; return; }
    c.monte = false; delete h.aileC; h.enAir = false; a.monte = false; a.aile = null; a.vole = false; a.ty = a.tang = a.roul = 0; a.clA = a.clB; a.clB = h.cav ? 'selleRepos' : 'repos'; a.mx = 0; if (h.main) this.mettrePied(a); const [x, z] = pointLibre(a.x, a.z); a.x = x; a.z = z; if (a.ax !== undefined) { a.ax = x - S(a.cap) * 2.9; a.az = z - C(a.cap) * 2.9; } h.x = x; h.z = z; h.route = []; h.ordre = 'garder'; h.poste = [x, z]; const b = this.placerAmie(c, ...pointLibre(x + C(a.cap) * 3.4, z - S(a.cap) * 3.4)); b.membres[0].cap = a.cap;
  },
};
