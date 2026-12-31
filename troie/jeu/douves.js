// Les douves : dès qu'un grand fort est relié à une source, un fossé d'eau vive en fait le tour, entre deux quais de pierre, et un pont-levis s'abaisse devant chaque porte.
// Là où quelque chose occupe déjà le terrain (une maison, un rocher, le mur de la cité), le fossé s'interrompt : il ne chasse personne et n'interdit rien.
import * as THREE from '../lib/three.module.min.js'; import { NIVEAUX, monde, versLocal, ecart, portesDe } from './fort.js'; import { BATIS } from './cite.js'; import { PLANS, Bati, maille, matBati, MARBRE, CALC, CALC2, BOIS, BOISC, BRONZE, OR } from './bati.js';
import { sol, bloque, mur, EAUX, TABLIERS, NAPPES, DALLES, LX, LZ, BX, BZ, cote, fleuve, auRu, pres_, dansEnceinte, PONT, GUES, SOURCES, MOULINS, TROIE } from './monde.js'; import { plein, percer } from './empreintes.js'; import { majPassages, pointLibre } from './bataille.js'; import { Jaillir } from './vives.js'; import { fort as plan3D } from './forts.js';

const S = Math.sin, C = Math.cos, PI = Math.PI, NX = LX * 2 + 1, mel = (a, b, t) => a + (b - a) * t, borne = (v, a, b) => Math.max(a, Math.min(b, v)), lisse = (v, a, b) => { const t = borne((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const E0 = 6.6, E1 = 12, QUAI = 15.6, FOND = 2.4, NIV = .78, MI = 9.3; // du mur au bord de l'eau, à l'autre rive, au bout du quai ; la profondeur, le niveau sous la cour, le milieu du fossé
export const rectD = f => { const { w, d, z0 } = NIVEAUX[f.nf || 1]; return { w, d, z0: f.nf > 2 ? z0 - 5.6 : z0 }; }; // le donjon avance : le fossé en fait le tour
const Q_ = PI / 2 * MI, idx = (x, z) => (z + LZ) * NX + x + LX;

/* ----- le tour du fort : un point tous les mètres et demi, sa normale et sa distance au départ ----- */
const tour = (g, portes) => {
  const P = [], { w, d, z0 } = g, mets = (u, v, a, s) => P.push({ u, v, a, nu: S(a), nv: C(a), s }); let s = 0;
  const bord = (u0, v0, u1, v1, a, k) => { const l = Math.hypot(u1 - u0, v1 - v0), T = [0, l]; for (const [u, v, c, e] of portes) if (Math.abs(S(c - a)) < .1 && C(c - a) > 0) { const m = Math.abs(u1 - u0) > 1 ? Math.abs(u - u0) : Math.abs(v - v0); T.push(m - e - .5, m + e + .5); } T.sort((p, q) => p - q); for (let i = 0; i + 1 < T.length; i++) { const n = Math.max(1, Math.round((T[i + 1] - T[i]) / 1.7)); for (let j = 0; j < n; j++) { const t = mel(T[i], T[i + 1], j / n); mets(u0 + (u1 - u0) * t / l, v0 + (v1 - v0) * t / l, a, s + t); } } s += l; void k; };
  const coin = (u, v, a) => { for (let i = 0; i < 9; i++) mets(u, v, a + i / 9 * PI / 2, s + Q_ * i / 9); s += Q_; };
  bord(-w, d, w, d, 0); coin(w, d, 0); bord(w, d, w, z0, PI / 2); coin(w, z0, PI / 2); bord(w, z0, -w, z0, PI); coin(-w, z0, PI); bord(-w, z0, -w, d, PI * 1.5); coin(-w, d, PI * 1.5); mets(-w, d, PI * 2, s); P.L = s; return P;
};
// où l'on en est du tour, vu d'un point quelconque
const sDe = (u, v, g) => {
  const { w, d, z0 } = g, H = d - z0, a = Math.abs(u) - w, b = v > (d + z0) / 2 ? v - d : z0 - v, h = v > (d + z0) / 2;
  if (a > 0 && b > 0) { let A = Math.atan2(u - Math.sign(u) * w, v - (h ? d : z0)); if (A < 0) A += PI * 2; return u > 0 ? h ? 2 * w + A * MI : 2 * w + Q_ + H + (A - PI / 2) * MI : h ? 4 * w + 3 * Q_ + 2 * H + (A - PI * 1.5) * MI : 4 * w + 2 * Q_ + H + (A - PI) * MI; }
  return b >= a ? h ? u + w : 2 * w + 2 * Q_ + H + w - u : u > 0 ? 2 * w + Q_ + d - v : 4 * w + 3 * Q_ + H + v - z0;
};
const pos = (p, o) => [p.u + p.nu * o, p.v + p.nv * o];
const ecartD = (f, x, z) => { const [u, v] = versLocal(f, x, z); return ecart(u, v, rectD(f)); };
// l'arc libre où l'on se trouve, et la distance à son bout le plus proche (négative : hors du fossé)
const dansArc = (D, s) => { if (D.plein) return 1e3; let m = -1e9; for (const [a, b] of D.arcs) for (const q of [s, s + D.L]) m = Math.max(m, Math.min(q - a, b - q)); return m; };
// ce que les assaillants ont jeté dans l'eau : 0 rien, 1 un passage à pied sec
const comble = (D, s) => { let k = 0; for (const c of D.combles) { let e = Math.abs(s - c.s); e = Math.min(e, D.L - e); k = Math.max(k, c.p * (1 - lisse(e, 2.6, 5))); } return k; };
const creux = (D, e, s) => { if (e < 5.5 || e > 13.1) return 0; const l = dansArc(D, s); return l <= .3 ? 0 : lisse(e, 5.5, 6.5) * (1 - lisse(e, 12.1, 13.1)) * lisse(l, .3, 1.8) * (1 - comble(D, s)); };

export const Douves = {
  // la distance d'un point aux murs d'un fort, en tenant compte du donjon
  ecartFort(f, x, z) { return ecartD(f, x, z); },
  /* ----- où peut-on creuser ? ----- */
  // [les segments libres du tour, la part du tour que l'eau peut faire] ; vite : un point sur trois, pour comparer des emplacements
  terrainDouves(f, vite) {
    const g = rectD(f), T = tour(g, portesDe(f.nf || 2)), n = T.length - 1, ok = new Array(n).fill(true), pret = [], rg = 62; for (const b of this.batis) { if (b === f || b.fo === f || b.mort || Math.hypot(b.x - f.x, b.z - f.z) > rg + 40) continue; if (b.trace) { if (b.genre !== 'aqueduc' && b.trace.type !== 'route' && b.a && b.b) pret.push([b.a, b.b, 2.4]); } else if (!b.tourDe) pret.push([[b.x, b.z], [b.x, b.z], b.genre === 'fort' ? 40 : b.genre === 'hutte' ? 14 : b.r * .92 + .8]); }
    const arbres = this.arbresFort(f, { ...g }, QUAI + 1), piles = this.batis.filter(b => b.genre === 'aqueduc' && !b.mort && Math.hypot(b.x - f.x, b.z - f.z) < rg + 40), seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = borne(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
    const gene = (x, z) => {
      if (Math.abs(x) > BX - 5 || z < -BZ + 8 || z > cote(x) - 7 || fleuve(x, z) < 12 || auRu(x, z) < 3 || sol(x, z) < 1.6 || pres_(x, z, 1)) return true; if (SOURCES.some(q => Math.hypot(q[0] - x, q[1] - z) < 7) || MOULINS.some(q => Math.hypot(q[0] - x, q[1] - z) < 9) || this.M.mines.some(m => Math.hypot(m.x - x, m.z - z) < 6) || this.M.carrieres.some(m => Math.hypot(m.x - x, m.z - z) < 7) || Math.hypot(x - TROIE.x, z - TROIE.z) < TROIE.r + 6 || Math.hypot(x - PONT.x, z - PONT.z) < 26 || GUES.some(q => Math.hypot(q.x - x, q.z - z) < 16)) return true;
      if (pret.some(([a, b, r]) => seg(x, z, a, b) < r)) return true; if (!f.y) return bloque(x, z) && !arbres.some(a => Math.hypot(a.x - x, a.z - z) < 2.4) && !this.auRoc_(x, z) && !this.auTissu(x, z); if (Math.abs(sol(x, z) - f.y) > 5.5) return true; if (!bloque(x, z) && !plein(x, z)) return false; if (f.douves && f.douves.pris?.has(idx(Math.round(x), Math.round(z)))) return false; return !arbres.some(a => Math.hypot(a.x - x, a.z - z) < 2.4) && !this.auRoc_(x, z) && !this.auTissu(x, z) && !piles.some(s => seg(x, z, s.a, s.b) < 3.6);
    };
    for (let i = 0; i < n; i++) { if (vite && i % 3) { ok[i] = ok[i - 1]; continue; } const p = T[i], q = T[i + 1], m = { u: (p.u + q.u) / 2, v: (p.v + q.v) / 2, nu: S((p.a + q.a) / 2), nv: C((p.a + q.a) / 2) }; for (const o of vite ? [7, 10.5, 14] : [6.6, 8, 9.5, 11, 12.5, 14]) if (gene(...monde(f, ...pos(m, o)))) { ok[i] = false; break; } }
    let l = 0; for (let i = 0; i < n; i++) if (ok[i]) l += T[i + 1].s - T[i].s; if (vite) return [ok, l / T.L]; const coupe = (a, b) => { for (let i = 0; i < n; i++) { const m = (T[i].s + T[i + 1].s) / 2; if (m > a && m < b || m + T.L < b) ok[i] = false; } };
    // une porte que l'eau n'atteint qu'à moitié garde son chemin de terre
    const g0 = portesDe(f.nf || 2).map(([u, v, , e]) => [sDe(...this.devantPorte_(f, u, v), g), e]); for (const [s, e] of g0) if (T.slice(0, n).some((p, i) => !ok[i] && T[i + 1].s > s - e - 1.6 && p.s < s + e + 1.6)) coupe(s - e - 3, s + e + 3);
    // les bouts de fossé trop courts ne valent pas la peine
    const arcs = []; if (ok.every(Boolean)) return [ok, 1, T, arcs, true]; const i0 = ok.findIndex(v => !v); let a = null; for (let k = 1; k <= n; k++) { const i = (i0 + k) % n, s = T[i].s + (i0 + k >= n ? T.L : 0); if (ok[i]) a ??= [s, s, [i]]; if (ok[i]) { a[1] = s + T[i + 1].s - T[i].s; if (a[2].at(-1) !== i) a[2].push(i); } if (a && (!ok[i] || k === n)) { if (a[1] - a[0] > 24) arcs.push([a[0], a[1]]); else for (const j of a[2]) ok[j] = false; a = null; } }
    l = 0; for (let i = 0; i < n; i++) if (ok[i]) l += T[i + 1].s - T[i].s; return [ok, l / T.L, T, arcs, false];
  },
  // un point devant une porte, au milieu du fossé
  devantPorte_(f, u, v) { const g = rectD(f); return Math.abs(u) > g.w - 1 ? [Math.sign(u) * (g.w + MI), v] : [u, v > 0 ? g.d + MI : g.z0 - MI]; },

  /* ----- creuser, remblayer ----- */
  creuserDouves(f, net) {
    if (f.douves || f.nf < 2 || !f.pret || f.mort || f.sansDouves === this.batis.length) return false; this.robeFort_(f, true); const [ok, part, T, arcs, tout] = this.terrainDouves(f); if (part < .3) { if (!net && !f.sansDouves) this.dire('info', 'Pas la place de creuser des douves : trop de choses entourent le fort.'); f.sansDouves = this.batis.length; this.robeFort_(f, false); return false; }
    f.sansDouves = 0; const g = rectD(f), D = f.douves = { g, ok, part, T, arcs, plein: tout, L: T.L, combles: [], n: net ? 1 : 0, pris: new Set(), ponts: [] };
    for (const a of this.arbresFort(f, g, QUAI + 1.2)) if (dansArc(D, sDe(...versLocal(f, a.x, a.z), g)) > -2) net ? this.effacer(a) : this.abattre(a, true); this.debroussailler(f, g, QUAI + .5, (u, v) => dansArc(D, sDe(u, v, g)) > -1); for (const q of [...this.tissu || []]) if (ecartD(f, q.x, q.z) < QUAI + Math.max(q.w, q.d) / 2 && dansArc(D, sDe(...versLocal(f, q.x, q.z), g)) > -3) this.oterTissu(q, net);
    this.terrasserDouves(f, true); this.barrerDouves(f, 1); this.habillerDouves(f); this.poserPonts(f); this.dallerFort_(f); this.reTracer_(f); majPassages(f.x, f.z, 84); this.sortirDesMurs_();
    if (!net) { for (let i = 0; i < T.length - 1; i += 2) if (ok[i]) { const [x, z] = monde(f, ...pos(T[i], MI)); this.fx.poussiere(x, f.y, z, 0, 0, 1.6); } this.son.jouer('chute', f.x, f.z); this.son.jouer('plouf', f.x, f.z); this.dire('info', 'Les douves sont creusées : l’eau de la source entoure le fort, et ' + (D.ponts.length > 1 ? D.ponts.length + ' ponts-levis gardent les portes.' : 'un pont-levis garde la porte.')); }
    return true;
  },
  comblerDouves(f) {
    const D = f.douves; if (!D) return; this.mirerDouves_(f); for (const p of D.ponts) this.oterPont_(p); D.ponts = []; f.douves = null; this.barrerDouves_(D, -1); for (const m of D.objets || []) { if (m.userData.pose) this.M.detacher(m); this.sc.remove(m); m.geometry.dispose(); } for (const c of D.combles) if (c.m) { this.sc.remove(c.m); c.m.geometry.dispose(); } this.M.vives?.oter('dv' + f.id_); const vide = { ...D, combles: [] };
    this.M.terrasser((x, z) => { const [u, v] = versLocal(f, x, z), e = ecart(u, v, D.g); return e > 5 && e < 13.6 && creux(vide, e, sDe(u, v, D.g)) > 0 ? [f.y, 1] : null; }, ...this.zoneDouves_(f, D)); this.reTracer_(f); majPassages(f.x, f.z, 84);
  },
  zoneDouves_(f, D) { const { w, d, z0 } = D.g, [x, z] = monde(f, 0, (d + z0) / 2); return [x, z, Math.max(w, (d - z0) / 2) + 24]; },
  // la terre : à plat jusqu'au quai, creusée entre les deux rives, puis fondue dans la pente d'alentour sans toucher à ce qui est bâti
  terrasserDouves(f, tout, zone) {
    const D = f.douves, Y = f.y, voisins = tout ? this.batis.filter(b => b !== f && b.fo !== f && !b.mort && !b.trace && Math.hypot(b.x - f.x, b.z - f.z) < 110) : [], forme = (x, z) => {
      const [u, v] = versLocal(f, x, z), e = ecart(u, v, D.g); if (e < 0 || e > 22.5) return null; const s = sDe(u, v, D.g), l = dansArc(D, s), c = creux(D, e, s); if (!tout) return e > 5 && e < 13.6 && l > 0 ? [Y - FOND * c, 1] : null;
      let k = (1 - lisse(e, 16, 22)) * lisse(l, -6, 0); if (k && (e > 13.2 || l < 0)) { for (const b of voisins) { const q = Math.hypot(b.x - x, b.z - z) - b.r; if (q < 4) k *= lisse(q, .5, 4); } for (const [a, b] of SOURCES) k *= lisse(Math.hypot(a - x, b - z), 5, 9); k *= lisse(fleuve(x, z), 9, 13); if (k && dansEnceinte(x, z, this.grec ? 1 : 0) && bloque(x, z)) k = 0; } return k > 0 ? [Y - FOND * c, k] : null;
    };
    const [x, z, r] = zone || this.zoneDouves_(f, D); this.M.terrasser(forme, x, z, r, tout ? (a, b, n) => { const [u, v] = versLocal(f, a, b), e = ecart(u, v, D.g); return e < -1 || e > 20 ? 0 : (e < 15.9 ? 1 : (1 - lisse(e + n, 16.4, 19)) * .92) * lisse(dansArc(D, sDe(u, v, D.g)), -4, 0); } : null);
  },
  // l'eau arrête les hommes : la grille des obstacles, et celle des noyades
  barrerDouves(f) {
    const D = f.douves, [x, z, r] = this.zoneDouves_(f, D); for (let j = Math.floor(z - r); j <= z + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) { if (i < 1 - LX || j < 1 - LZ || i >= LX || j >= LZ) continue; const [u, v] = versLocal(f, i, j), e = ecart(u, v, D.g); if (e < 5.9 || e > 12.8 || dansArc(D, sDe(u, v, D.g)) < .6) continue; const o = idx(i, j); D.pris.add(o); mur[o]++; if (e > E0 && e < E1) { EAUX[o]++; NAPPES.set(o, f.y - NIV); } }
  },
  barrerDouves_(D, k) { for (const o of D.pris) { mur[o] = Math.max(0, mur[o] + k); if (EAUX[o] && NAPPES.has(o)) { EAUX[o]--; NAPPES.delete(o); } } D.pris.clear(); },
  // sans pieux ni statues dans l'eau
  robeFort_(f, eau) { const k = 'fort' + f.nf + (eau ? 'e' : ''); if (f.robe_ === k || f.nf < 2) return; f.robe_ = k; this.M.detacher(f.mesh); f.mesh.geometry = this.geos[k] ??= PLANS[k]().geo(); this.M.fixer(f.mesh); },
  // les aqueducs du voisinage reposent leurs piles sur le nouveau sol, et l'eau change de bassin
  reTracer_(f) { for (const c of this.traces || []) if (c.type === 'aqueduc' && c.pas.some(s => !s.mort && ecartD(f, s.x, s.z) < 26)) c.sale = true; },
  sortirDesMurs_() { for (const u of this.bats) for (const a of u.membres) if (!a.sur && bloque(a.x, a.z)) { const [p, q] = pointLibre(a.x, a.z); a.x = p; a.z = q; if (u.membres.length === 1) { u.x = p; u.z = q; } } },

  /* ----- la pierre et l'eau ----- */
  habillerDouves(f) {
    const D = f.douves, { T, ok, g } = D, n = T.length - 1, nv = f.nf > 2 ? 1 : 0, B = new Bati(), W = { p: [], c: [], n: [], i: [], s: [] }, Y = f.y, PO = portesDe(f.nf).map(([u, v, , e]) => [sDe(...this.devantPorte_(f, u, v), g), e]), aPorte = s => PO.some(([q, e]) => Math.abs(s - q) < e + .55), PAVE = nv ? [.86, .82, .73] : [.66, .58, .45], HAUTE = nv ? [1.06, 1.01, .92] : CALC, BASSE = nv ? [.50, .50, .42] : [.40, .37, .28], LIS = nv ? MARBRE : CALC2;
    const bande = (p, q, a, b, col, m, no, ny) => { const V = (r, [o, y], k) => B.v([r.u + r.nu * o, y, r.v + r.nv * o], [r.nu * no, ny, r.nv * no], [r.s * (1 + (o - MI) / 60), k], col, m), l = Math.hypot(b[0] - a[0], b[1] - a[1]), i = V(p, a, 0); V(q, a, 0); V(q, b, l); V(p, b, l); (b[0] - a[0]) * ny - (b[1] - a[1]) * no > 0 ? B.i.push(i, i + 2, i + 1, i, i + 3, i + 2) : B.i.push(i, i + 1, i + 2, i, i + 2, i + 3); }; // la face du bon côté
    B.graine(); for (let i = 0; i < n; i++) { if (!ok[i]) continue; const p = T[i], q = T[i + 1], po = aPorte((p.s + q.s) / 2), h = po ? .13 : .46, G = i % 3 ? 1 : .94, pave = PAVE.map(v => v * [1, .95, 1.03, .98][i % 4]);
      B.q = .74; bande(p, q, [E0, -FOND - .3], [E0, -.52], BASSE, 7, 1, 0); bande(p, q, [E0, -.52], [E0, .04], HAUTE, 7, 1, 0); bande(p, q, [E1, -FOND - .3], [E1, -.52], BASSE, 7, -1, 0); bande(p, q, [E1, -.52], [E1, .04], HAUTE, 7, -1, 0); B.q = 1;
      for (const [a, b, s] of [[6.0, E0 + .12, 1], [E1 + .72, E1 - .12, -1]]) { bande(p, q, [b, .04], [b, h], LIS, 7, s, 0); bande(p, q, [b, h], [a, h], LIS.map(v => v * G), 7, 0, 1); bande(p, q, [a, h], [a, -.1], LIS, 7, -s, 0); }
      bande(p, q, [6.0, .075], [4.4, .075], pave, 3, 0, 1); bande(p, q, [4.4, .075], [2.8, .06], pave.map(v => v * .93), 3, 0, 1); bande(p, q, [E1 + .72, .075], [14.2, .075], pave, 3, 0, 1); bande(p, q, [14.2, .075], [QUAI, .02], pave.map(v => v * .90), 3, 0, 1);
      // l'eau : cinq fils en travers
      const j = W.p.length / 3; for (const r of [p, q]) for (const o of [E0 - .1, 8, MI, 10.6, E1 + .1]) { const [x, z] = monde(f, ...pos(r, o)); W.p.push(x, 0, z); W.n.push(0); W.c.push(0, 0, r.a + f.ry + PI / 2, (o - MI) / 2.8); W.s.push(r.s, (p.s + q.s) / 2, r.a + f.ry); } for (let k = 0; k < 4; k++) W.i.push(j + k, j + k + 1, j + k + 6, j + k, j + k + 6, j + k + 5); }
    // des bornes de pierre sur le parapet ; plus hautes, coiffées de bronze, à l'entrée de chaque pont
    B.petit?.(true); let der = -9; const borne_ = (p, o, h, or) => { const [u, v] = pos(p, o); B.repere(u, 0, v, p.a); B.boite(0, -.2, 0, or ? .95 : .62, h, or ? .95 : .62, HAUTE, 7, .92).boite(0, h - .2, 0, or ? 1.15 : .78, .16, or ? 1.15 : .78, LIS, 3); if (or) B.fut(0, h - .04, 0, .16, .36, .30, nv ? OR : BRONZE, 3, 12).fut(0, h + .26, 0, .36, .10, .34, nv ? OR : BRONZE, 3, 12); B.fin(); };
    for (let i = 0; i < n; i++) { if (!ok[i] || aPorte(T[i].s) || T[i].s - der < 6.5 || PO.some(([s, e]) => Math.abs(T[i].s - s) < e + 3)) continue; der = T[i].s; borne_(T[i], 6.35, 1.0); borne_(T[i], E1 + .3, 1.0); } B.petit?.(false);
    for (const [s, e] of PO) for (const q of [-1, 1]) { let m = null; for (const p of T) if (!m || Math.abs(p.s - s - q * (e + .5)) < Math.abs(m.s - s - q * (e + .5))) m = p; const i = T.indexOf(m); if (!ok[Math.min(i, n - 1)] || !ok[Math.max(0, i - 1)]) continue; const p = { ...m, u: m.u + C(m.a) * q * .55, v: m.v - S(m.a) * q * .55 }; borne_(p, 5.95, 1.7, true); borne_(p, E1 + .75, 1.7, true); }
    const G = B.geo(); G.userData.bords = []; const m = new THREE.Mesh(G, matBati); m.castShadow = m.receiveShadow = true; m.position.set(f.x, Y, f.z); m.rotation.y = f.ry; m.userData.pose = true; this.sc.add(m); this.M.fixer(m);
    const E = new THREE.BufferGeometry(); E.setAttribute('position', new THREE.Float32BufferAttribute(W.p, 3)); E.setAttribute('aN', new THREE.Float32BufferAttribute(W.n, 1)); E.setAttribute('aC', new THREE.Float32BufferAttribute(W.c, 4)); E.setIndex(W.i); const eau = D.eau = new THREE.Mesh(E, this.M.matDouve()); eau.renderOrder = 2; eau.userData.mobile = true; eau.position.y = this.niveauD_(f); this.sc.add(eau); this.M.sansReflet?.(eau); D.objets = [m, eau]; D.fil = W.s; this.mirerDouves_(f, D); this.verserDouves(f);
  },
  niveauD_(f) { return f.y - NIV - (1 - f.douves.n) * (FOND - NIV - .1); },
  // le miroir ne travaille que si l'on est assez près pour y lire les murs
  mirerDouves_(f, D) { const S_ = this.M.miroir?.S; if (!S_) return; if (!D) { for (let i = S_.length - 1; i >= 0; i--) if (S_[i].fort === f) S_.splice(i, 1); return; } this.mirerDouves_(f); D.T.forEach((p, i) => { if (i % 9 || !D.ok[Math.min(i, D.ok.length - 1)]) return; const [x, z] = monde(f, ...pos(p, MI)), s = new THREE.Sphere(new THREE.Vector3(x, f.y - NIV, z), 7); s.fort = f; s.loin = 92; S_.push(s); }); },
  // par où l'eau arrive : les ronds, l'écume et le bruit partent de là
  verserDouves(f) {
    const D = f.douves; if (!D) return; f.id_ ??= Math.round(f.x * 7 + f.z * 13); const V = this.M.vives, A = (f.venues || []).map(p => this.chuteFort_(f, p)), a = D.eau.geometry.attributes.aC, n = D.eau.geometry.attributes.aN, F = D.fil, H = A.map(c => [c.g, sDe(...versLocal(f, ...c.g), D.g)]); // le courant part de la chute la plus proche, des deux côtés, et se rejoint derrière les murs
    for (let i = 0; i < a.count; i++) { const s = F[i * 3], sm = F[i * 3 + 1]; let m = 1e9, q = [f.x, f.z - 900], d = sm; for (const [g, s0] of H) { const e = ((sm - s0 + D.L * 1.5) % D.L) - D.L / 2; if (Math.abs(e) < m) { m = Math.abs(e); q = g; d = e; } } const k = d < 0 ? -1 : 1; n.setX(i, k * (d + s - sm)); a.setXYZ(i, q[0], q[1], F[i * 3 + 2] + k * PI / 2); } n.needsUpdate = a.needsUpdate = true;
    V?.oter('dv' + f.id_); if (!V || D.n < .2 || !f.eauD) return; let k = 0; const y = f.y - NIV; for (let i = 6; i < D.T.length - 1; i += 14) { if (!D.ok[i]) continue; const [x, z] = monde(f, ...pos(D.T[i], MI)), L = []; Jaillir.ronds(L, x, y + .03, z, 4, { t: .7, r: 2.4, vie: 2.6, op: .20 }); V.poser('dv' + f.id_ + '_' + k++, x, z, 6, L, 1.6); if (i % 28 === 6) V.sons.push({ x, z, f: .46, r: 38, cle: 'dv' + f.id_ }); }
  },
  // du dernier pilier de l'aqueduc jusqu'au-dessus de l'eau
  chuteFort_(f, p) { const g = rectD(f), [u, v] = versLocal(f, p[0], p[1]), U = borne(u, -g.w, g.w), V = borne(v, g.z0, g.d), l0 = Math.hypot(u - U, v - V) || 1, o = E1 - .95, q = monde(f, U + (u - U) / l0 * o, V + (v - V) / l0 * o), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return { g: q, l, ux: (q[0] - p[0]) / l, uz: (q[1] - p[1]) / l, y: f.y - NIV }; },

  /* ----- les ponts-levis ----- */
  poserPonts(f) {
    const D = f.douves; if (!D || !f.portes) return; for (const p of D.ponts) this.oterPont_(p); D.ponts = []; const nv = f.nf > 2 ? 1 : 0;
    portesDe(f.nf).forEach(([u, v, c, e], i) => {
      const s = f.portes.find(q => Math.abs(q.ry - f.ry - c) < .01); if (!s) return; const q = sDe(...this.devantPorte_(f, u, v), D.g); if (dansArc(D, q) < e + 1) return; const dv = i && f.nf > 2 ? 2.5 : 0, a = E0 - dv - .22, b = E1 - dv + .5, l = b - a, k = 'pont' + e.toFixed(1) + nv, g = new THREE.Group(), m = maille(this.geos[k] ??= tablier(e + .3, l, nv).geo(), 0, .15, a); m.userData.mobile = true; g.add(m); const ch = [], ay = i ? 6.9 : 8.6, az = i ? (dv ? 1.3 : 2.7) : 2.9; for (const w of [-1, 1]) { const x = maille(this.geos.chaine_ ??= chaine().geo(), 0, 0, 0); x.userData.mobile = true; x.geometry = x.geometry.clone(); g.add(x); ch.push([x, w * (e + .12), ay, az]); }
      g.position.set(s.x, f.y, s.z); g.rotation.y = s.ry; g.traverse(o => o.userData.mobile = true); this.sc.add(g); const p = s.pont = { g, m, ch, a, b, l, e, s, f, t: 1, ouvert: true, cases: [], sol: [] }; s.prof = b + 2.4; D.ponts.push(p);
      const X = s.x, Z = s.z, sn = S(s.ry), cs = C(s.ry); for (let z = Math.floor(Z - b - 9); z <= Z + b + 9; z++) for (let x = Math.floor(X - b - 9); x <= X + b + 9; x++) { const lu = (x - X) * cs - (z - Z) * sn, lv = (x - X) * sn + (z - Z) * cs; if (lv < a - 1.7 || lv > b + 1.6 || Math.abs(lu) > e + .9) continue; const o = idx(x, z); p.sol.push([o, lv > a - .2 && lv < b + .2 ? f.y + .35 : f.y + .14]); if (Math.abs(lu) < e + .15 && D.pris.has(o)) p.cases.push(o); }
      this.ouvrirParapet_(p);
      this.passerPont_(p, true); if (s.ferme) { this.passerPont_(p, false); p.t = 0; } this.bougerPont_(p);
    });
  },
  // le parapet s'ouvre au passage du pont, et là où l'ennemi a comblé
  ouvrirParapet_(p) { const { s, a, b, e, f } = p, sn = S(s.ry), cs = C(s.ry); percer(f.douves.objets[0], (x, z) => { const lu = (x - s.x) * cs - (z - s.z) * sn, lv = (x - s.x) * sn + (z - s.z) * cs; return lv > a - 3 && lv < b + 3 && Math.abs(lu) < e + .2; }); },
  enjamber_(f, D, c) { percer(D.objets[0], (x, z) => { const [u, v] = versLocal(f, x, z), w = ecart(u, v, D.g); let e = Math.abs(sDe(u, v, D.g) - c.s); e = Math.min(e, D.L - e); return w > 4 && w < 14.5 && e < 3.2; }); },
  // baissé, on marche dessus ; levé, l'eau reprend sa place
  passerPont_(p, ok) { if (p.passe === ok) return; p.passe = ok; const D = p.f.douves; for (const o of p.cases) { mur[o] = Math.max(0, mur[o] + (ok ? -1 : 1)); if (ok) D?.pris.delete(o); else D?.pris.add(o); if (ok && NAPPES.has(o)) { EAUX[o]--; NAPPES.delete(o); (p.eaux ??= new Set()).add(o); } else if (!ok && p.eaux?.has(o)) { EAUX[o]++; NAPPES.set(o, p.f.y - NIV); } } for (const [o, y] of p.sol) ok ? TABLIERS.set(o, y) : TABLIERS.delete(o); majPassages(p.s.x + S(p.s.ry) * (p.a + p.b) / 2, p.s.z + C(p.s.ry) * (p.a + p.b) / 2, 11); },
  oterPont_(p) { this.passerPont_(p, false); this.sc.remove(p.g); for (const [x] of p.ch) x.geometry.dispose(); p.s.pont = null; p.s.prof = undefined; },
  // la porte est tombée : les chaînes cassent, le pont s'abat et reste en travers de l'eau
  tomberPont_(s) { const p = s.pont; p.t = 1; this.passerPont_(p, true); this.bougerPont_(p); for (const [m] of p.ch) m.visible = false; this.son.jouer('chute', s.x, s.z); },
  bougerPont_(p) {
    const k = p.t * p.t * (3 - 2 * p.t), a = (1 - k) * 1.44, L = p.l - .5; p.m.rotation.x = -a; for (const [m, x, y, z] of p.ch) { const v = p.a + C(a) * L - S(a) * .1, h = .15 + S(a) * L + C(a) * .25, dy = y - h, dz = z - v, l = Math.hypot(dy, dz); m.position.set(x, h, v); m.rotation.set(-Math.atan2(dy, dz), 0, 0, 'XYZ'); m.geometry.setDrawRange(0, Math.min(MAILLONS, Math.floor(l / PAS_C)) * m.geometry.index.count / MAILLONS); }
  },
  // la porte commande le pont : il descend dès qu'un ami approche, il remonte quand l'ennemi vient et que personne n'est dessus
  tenirPont(s, dt) {
    const p = s.pont, but = s.ferme ? 0 : 1; if (p.t === but) return; if (!but && p.passe) this.passerPont_(p, false); if (p.t === 0 || p.t === 1) this.son.jouer('chantier', s.x, s.z); p.t = but ? Math.min(1, p.t + dt / 1.7) : Math.max(0, p.t - dt / 2.8); if (but && p.t > .93 && !p.passe) this.passerPont_(p, true); if (p.t === 1) { this.son.jouer('corps', s.x, s.z); for (let i = -2; i <= 2; i++) { const v = p.b, u = i * p.e * .45; this.fx.poussiere(s.x + u * C(s.ry) + v * S(s.ry), p.f.y + .2, s.z - u * S(s.ry) + v * C(s.ry), 0, 0, .8); } } this.bougerPont_(p);
  },
  // quelqu'un sur le tablier, ou qui y met le pied ?
  surPont_(s, a) { const p = s.pont, x = a.x - s.x, z = a.z - s.z, u = x * C(s.ry) - z * S(s.ry), v = x * S(s.ry) + z * C(s.ry); return Math.abs(u) < p.e + 1.2 && v > p.a - 2.2 && v < p.b + 1.6; },
  boutPont_(s) { const v = s.pont.b + 1; return [s.x + v * S(s.ry), s.z + v * C(s.ry)]; },

  /* ----- l'assaut : on comble le fossé de fagots et de terre, puis on passe ----- */
  menerDouves(f, dt) {
    const D = f.douves; if (!D) return; const but = f.eauD ? 1 : .3; if (D.n !== but) { const n = D.n; D.n = but > n ? Math.min(but, n + dt / 16) : Math.max(but, n - dt / 90); D.eau.position.y = this.niveauD_(f); if ((n < .2) !== (D.n < .2) || D.n === but) this.verserDouves(f); } this.avancerCombles_(f, D, dt);
  },
  avancerCombles_(f, D, dt) {
    D.tC = (D.tC || 0) - dt; if (D.tC > 0) return; D.tC = .5; const V = []; for (const b of this.bats) { if (b.camp || b.cache || !b.membres.length) continue; const c = b.cible; for (const a of b.membres) { if (a.etat !== 'vif') continue; const q = a.cible, vise = c === f || c?.fo === f || q === f || q?.fo === f; if (!vise && !(q || c || b.but)) continue; const [u, v] = versLocal(f, a.x, a.z), e = ecart(u, v, D.g); if (e < E1 || e > 23) continue; if (!vise) { const t = q || c || b.but, y = t && this.dansFort(f, t.x ?? t[0], t.z ?? t[1], E0); if (!y) continue; } V.push([sDe(u, v, D.g), b.T.geant ? 9 : 1]); } }
    for (const c of D.combles) c.n = 0; for (const [s, k] of V) { let c = D.combles.find(c => { const e = Math.abs(s - c.s); return Math.min(e, D.L - e) < 8; }); if (!c && D.combles.length < 4) { const s1 = this.bonComble_(f, D, s); if (s1 !== null) D.combles.push(c = { s: s1, p: 0, n: 0, vu: 0 }); } if (c) c.n += k; }
    for (const c of D.combles) { if (c.n) { c.calme = 0; if (c.p < 1) c.p = Math.min(1, c.p + .5 * Math.min(26, c.n) / 900); } else { c.calme = (c.calme || 0) + .5; if (c.calme > 25 && c.p > 0 && !this.surComble_(f, D, c)) c.p = Math.max(0, c.p - .5 / 45); } if (c.p >= 1 !== !!c.ouvert || Math.abs(c.p - c.vu) > .09 || c.p === 0 && c.vu) this.majComble_(f, D, c); } D.combles = D.combles.filter(c => c.p > 0 || c.n);
  },
  // chez un ami invité, c'est l'hôte qui dit où l'on comble
  recevoirCombles_(f, L) { const D = f.douves; if (!D) return; for (const [s, p] of L) { let c = D.combles.find(c => Math.abs(c.s - s) < 2); if (!c) D.combles.push(c = { s, p: 0, n: 0, vu: 0 }); c.p = p; } for (const c of D.combles) { if (!L.some(([s]) => Math.abs(c.s - s) < 2)) c.p = 0; if (c.p >= 1 !== !!c.ouvert || Math.abs(c.p - c.vu) > .09 || c.p === 0 && c.vu) this.majComble_(f, D, c); } D.combles = D.combles.filter(c => c.p > 0); },
  // jamais sous un pont-levis ni au bout du fossé
  bonComble_(f, D, s) { for (const e of [0, 5, -5, 9, -9, 13, -13]) { const q = ((s + e) % D.L + D.L) % D.L; if (dansArc(D, q) < 4) continue; if (portesDe(f.nf).some(([u, v, , w]) => { const g = Math.abs(sDe(...this.devantPorte_(f, u, v), D.g) - q); return Math.min(g, D.L - g) < w + 5.2; })) continue; if (D.combles.some(c => { const g = Math.abs(c.s - q); return Math.min(g, D.L - g) < 9; })) continue; return q; } return null; },
  lieuComble_(f, D, c, o = MI) { let m = D.T[0]; for (const p of D.T) if (Math.abs(p.s - c.s) < Math.abs(m.s - c.s)) m = p; return [monde(f, ...pos(m, o)), m]; },
  surComble_(f, D, c) { const [[x, z]] = this.lieuComble_(f, D, c); return this.bats.some(b => b.membres.some(a => Math.hypot(a.x - x, a.z - z) < 6.5)); },
  majComble_(f, D, c) {
    const [[x, z], m] = this.lieuComble_(f, D, c); c.vu = c.p; this.terrasserDouves(f, false, [x, z, 11]); const ouvert = c.p >= 1; if (ouvert !== !!c.ouvert) { c.ouvert = ouvert; if (ouvert) { c.cases = []; for (let j = Math.floor(z - 9); j <= z + 9; j++) for (let i = Math.floor(x - 9); i <= x + 9; i++) { const o = idx(i, j); if (!D.pris.has(o)) continue; const [u, v] = versLocal(f, i, j); let e = Math.abs(sDe(u, v, D.g) - c.s); e = Math.min(e, D.L - e); if (e > 2.9) continue; D.pris.delete(o); mur[o]--; const n = NAPPES.has(o); if (n) { EAUX[o]--; NAPPES.delete(o); } c.cases.push([o, n]); } this.enjamber_(f, D, c); this.dire('alerte', f.nom + ' : l’ennemi a comblé les douves !'); this.dire('ping', [x, z]); } else { for (const [o, n] of c.cases || []) { D.pris.add(o); mur[o]++; if (n) { EAUX[o]++; NAPPES.set(o, f.y - NIV); } } c.cases = null; this.M.detacher(D.objets[0]); this.M.fixer(D.objets[0]); for (const p of D.ponts) this.ouvrirParapet_(p); for (const q of D.combles) if (q.ouvert) this.enjamber_(f, D, q); } majPassages(x, z, 12); }
    if (c.m) { this.sc.remove(c.m); c.m.geometry.dispose(); c.m = null; } if (c.p <= .02) return; const B = new Bati(); let g = Math.round(c.s * 91) + 7; const A = () => (g = (g * 16807) % 2147483647) / 2147483647, n = Math.round(46 * c.p); B.repere(0, 0, 0, m.a); for (let i = 0; i < n; i++) { const o = E0 + .5 + A() * (E1 - E0 - 1), k = (A() + A() - 1) * 3.0, h = -FOND + (FOND - .02) * Math.min(1, c.p * 1.02) * (1 - Math.abs(k) / 9) - .12; B.repere(k, h, o, (A() - .5) * 1.1, 0, PI / 2 + (A() - .5) * .3); for (let q = 0; q < 3; q++) B.fut((q - 1) * .15, -1.1, (q % 2) * .13, .10, .08, 2.2, q % 2 ? BOISC : BOIS, 1, 5, false); B.fut(0, -.5, 0, .27, .27, .12, [.55, .42, .22], 1, 7, false).fin(); } B.fin(); c.m = new THREE.Mesh(B.geo(), matBati); c.m.receiveShadow = true; c.m.userData.mobile = true; const [mx, mz] = monde(f, m.u, m.v); c.m.position.set(mx, f.y, mz); c.m.rotation.y = f.ry; this.sc.add(c.m); if (c.n) { this.fx.gerbe(x, z, .7); this.son.jouer('plouf', x, z); }
  },

  /* ----- le lien avec la source ----- */
  dallerFort_(f, fin) {
    for (const o of f.dalles || []) DALLES.delete(o); f.dalles = []; if (fin || !f.pret || (f.nf || 1) < 2) return; const g = rectD(f), D = f.douves, R = 72; for (let j = Math.floor(f.z - R); j <= f.z + R; j++) for (let i = Math.floor(f.x - R); i <= f.x + R; i++) { if (Math.abs(i) >= LX || Math.abs(j) >= LZ) continue; const [u, v] = versLocal(f, i, j), e = ecart(u, v, g); if (e < 0 || D && e < QUAI - .3 && dansArc(D, sDe(u, v, D.g)) > 0) { const o = idx(i, j); if (!DALLES.has(o)) { DALLES.add(o); f.dalles.push(o); } } }
  },
  // l'aqueduc touche-t-il ce fort ? par son dernier pilier, ou parce qu'il enjambe le fossé
  presFort(K, f) { const L = []; for (const s of K) for (const q of [s.a, s.b]) { if (ecartD(f, ...q) > 20.5 || ecartD(f, ...q) < 0) continue; if (K.filter(t => [t.a, t.b].some(u => Math.hypot(u[0] - q[0], u[1] - q[1]) < 1.2)).length > 1) continue; L.push(q); } if (!L.length) for (const s of K) { const m = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2], e = ecartD(f, ...m); if (e > 0 && e < 13) { L.push(m); break; } } return L; }, // ou il longe les murs
  arroserForts(R_) { // R_ : fort → les points où l'eau arrive
    for (const f of this.forts) { if (!f.pret) continue; const V = R_.get(f) || [], avant = !!f.eauD, cle = V.map(p => p.map(Math.round).join()).join(';'), neuf = this.nIrr !== undefined; f.eauD = V.length > 0; if (cle !== f.cleV) { f.cleV = cle; f.venues = V; if (f.douves) { this.verserDouves(f); this.reTracer_(f); } }
      if (f.eauD && !f.douves && f.nf > 1) this.creuserDouves(f, !neuf || this.muet_ || this.t < 3); else if (f.eauD && !avant && f.nf < 2 && neuf) this.dire('info', 'L’eau de la source arrive au fort. Passe-le au niveau 2 : des douves l’entoureront.'); else if (!f.eauD && avant && f.douves && neuf) this.dire('alerte', 'L’eau n’arrive plus aux douves : l’aqueduc est coupé !'); }
  },
  // où faire arriver l'aqueduc : sur un côté, loin des portes, au plus près de la source
  arriveeFort(f, x0, z0) {
    const L = [], { w, d } = NIVEAUX[2]; for (const [a, c, k] of [[0, 0, w], [PI / 2, 1, d], [-PI / 2, 1, d]]) for (let t = -k + 3; t <= k - 3; t += 2) { const v = c ? t : d, u = c ? Math.sign(a) * w : t; if (portesDe(2).some(([p, q, r, e]) => Math.abs(r - a) < .1 && Math.abs(c ? q - v : p - u) < e + 6.5)) continue; const [x, z] = monde(f, u + S(a) * 17, v + C(a) * 17); if (bloque(x, z) && !this.M.arbres.some(q => Math.hypot(q.x - x, q.z - z) < 2.4)) continue; const [e, h] = monde(f, u + S(a) * MI, v + C(a) * MI); if (f.douves && dansArc(f.douves, sDe(...versLocal(f, e, h), f.douves.g)) < 3) continue; L.push([Math.hypot(x - x0, z - z0), x, z]); } return L.sort((p, q) => p[0] - q[0]).map(q => [q[1], q[2]]);
  },
  // un fort relié d'avance : la prise d'eau, l'aqueduc, tout est déjà bâti
  relierFort(f) {
    const L = SOURCES.map((q, i) => [Math.hypot(q[0] - f.x, q[1] - f.z), i]).sort((p, q) => p[0] - q[0]); for (const [d, i] of L.slice(0, 5)) { if (d > 190) break; const q = this.autourSource(i, f); if (!q) continue;
      for (const b of this.arriveeFort(f, ...q).filter((p, k) => k % 3 === 0).slice(0, 6)) { const l = Math.hypot(b[0] - q[0], b[1] - q[1]) || 1, P = this.tracerEntre('aqueduc', [q[0] + (b[0] - q[0]) / l * 6.4, q[1] + (b[1] - q[1]) / l * 6.4], b); if (!this.passe('aqueduc', P)) continue; this.construire('captage', ...q, this.orienter('captage', ...q), true); this.poserTrace('aqueduc', this.piliers('aqueduc', P), true); this.irriguer(); return true; } } return false;
  },
  // les petites maisons de la ville ne se serrent pas contre les murs du fort : la place des douves et des portes reste libre
  degagerFort_(f) { const g = rectD({ nf: Math.max(2, f.nf || 1) }), [x, z] = monde(f, 0, (g.d + g.z0) / 2); this.faireplace(x, z, 0, g.w * 2 + QUAI * 2, g.d - g.z0 + QUAI * 2, f.ry); },
  reserverFort_(f, x0, z0, n, O) {
    const g = rectD({ nf: Math.max(2, f.nf || 1) }), P = portesDe(Math.max(2, f.nf || 1)).map(([p, q, c, w]) => [...monde(f, p, q), f.ry + c, w]), R = 72; for (let j = Math.max(0, Math.floor(f.z - R - z0)); j <= Math.min(n - 1, f.z + R - z0); j++) for (let i = Math.max(0, Math.floor(f.x - R - x0)); i <= Math.min(n - 1, f.x + R - x0); i++) { const x = x0 + i, z = z0 + j, [u, v] = versLocal(f, x, z); if (ecart(u, v, g) < QUAI + 1.2 || P.some(([a, b, k, w]) => { const lv = (x - a) * S(k) + (z - b) * C(k); return lv > 0 && lv < 27 && Math.abs((x - a) * C(k) - (z - b) * S(k)) < w + 3; })) O[j * n + i] = 1; }
  },
  // bâtir près d'un fort : on garde la largeur d'une troupe le long des murs et devant les portes ; en rase campagne, la place des douves
  presDuFort_(f, x, z, r, genre) {
    const [u, v] = versLocal(f, x, z), n = Math.max(2, f.nf || 1), e = ecart(u, v, rectD({ nf: n })); if (e > r + QUAI + 8) return ''; if (e < r + 5) return 'Trop près d’un bâtiment'; const L = r + 3.5, dedans = dansEnceinte(x, z, this.grec ? 1 : 0);
    for (const [p, q, c, w] of portesDe(n)) { const [gx, gz] = monde(f, p, q), k = f.ry + c, lu = (x - gx) * C(k) - (z - gz) * S(k), lv = (x - gx) * S(k) + (z - gz) * C(k); if (lv > 0 && lv < (dedans ? 9 : 19) + r && Math.abs(lu) < w + (dedans ? r * .8 : L)) return 'Il faut laisser la porte du fort libre'; }
    return !dedans && !BATIS[genre].debit && e < QUAI + .4 + r && !(f.douves && dansArc(f.douves, sDe(u, v, f.douves.g)) < -r - 2) ? 'Garde cette place pour les douves du fort' : '';
  },
  // ce que dit la fiche du fort
  ditDouves(f) {
    if (f.nf < 2) return f.eauD ? 'L’eau de la source arrive déjà. Au niveau 2, des douves et des ponts-levis entoureront le fort.' : 'Au niveau 2, relié à une source par un aqueduc, le fort s’entoure de douves et de ponts-levis.'; if (f.sansDouves) return 'Pas la place de creuser des douves ici : trop de choses entourent le fort.'; if (!f.douves) return 'Relie le fort à une source par un aqueduc : des douves et des ponts-levis l’entoureront.'; if (!f.eauD) return 'L’eau n’arrive plus : les douves baissent. Répare l’aqueduc.'; const n = f.douves.ponts.length; return f.douves.combles.some(c => c.p > .1) ? 'L’ennemi comble les douves !' : `Douves en eau, ${n} pont${n > 1 ? 's' : ''}-levis. Les ponts se lèvent seuls à l’approche de l’ennemi.`;
  },
};

/* ----- le tablier : des madriers sur deux longerons, cerclés de bronze ; la charnière est en z = 0 ----- */
const tablier = (e, l, nv) => { const B = new Bati(), n = Math.round(l / .42); for (let i = 0; i < n; i++) { const k = .90 + .12 * S(i * 2.7), c = (i % 2 ? BOIS : [.31, .20, .11]).map(v => v * k); B.boite(0, 0, (i + .5) * l / n, e * 2, .17, l / n - .03, c, 1); } for (const s of [-1, -.34, .34, 1]) B.boite(s * (e - .28), -.20, l / 2, .26, .22, l - .1, BOISC, 1); for (const s of [-1, 1]) B.boite(s * (e - .08), .17, l / 2, .20, .20, l - .06, BOISC, 1); for (const t of [.06, .5, .94]) B.boite(0, .165, l * t, e * 2 + .06, .035, .24, nv ? OR : BRONZE, 3).boite(0, -.03, l * t, e * 2 + .06, .03, .24, nv ? OR : BRONZE, 3); for (const s of [-1, 1]) B.repere(s * (e - .18), .2, l - .5, 0, 0, PI / 2).fut(0, -.12, 0, .16, .16, .24, nv ? OR : BRONZE, 3, 10).fin(); B.repere(-e, .02, 0, 0, 0, -PI / 2).fut(0, 0, 0, .15, .15, e * 2, BRONZE, 3, 9).fin(); return B; };
const PAS_C = .34, MAILLONS = 40, chaine = () => { const B = new Bati(), F = [.30, .27, .22]; B.vif = true; for (let i = 0; i < MAILLONS; i++) { const z = (i + .5) * PAS_C; for (const s of [-1, 1]) i % 2 ? B.boite(0, s * .075 - .02, z, .04, .04, .40, F, 3) : B.boite(s * .075, -.02, z, .04, .04, .40, F, 3); for (const s of [-1, 1]) i % 2 ? B.boite(0, -.075, z + s * .18, .04, .15, .04, F, 3) : B.boite(0, -.02, z + s * .18, .15, .04, .04, F, 3); } return B; };
PLANS.fort2e = () => plan3D(2, true); PLANS.fort3e = () => { const g = plan3D(3, true).geo(), dz = NIVEAUX[3].z0 + (NIVEAUX[3].d - NIVEAUX[3].z0) / 2; g.translate(0, 0, dz); g.userData.feux = g.userData.feux?.map(([x, y, z, t]) => [x, y, z + dz, t]); g.userData.drapeaux = g.userData.drapeaux?.map(([x, y, z, ...r]) => [x, y, z + dz, ...r]); return { geo: () => g }; };
